      
#!/bin/bash

# Ubuntu 环境初始化及 Docker 部署脚本
# 部署 Redis、PostgreSQL、RustFS 和 OpenObserve
# 所有服务密码统一为: QwEr12.3df

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 配置参数
PASSWORD="QwEr12.3df"
COMPOSE_DIR="/home/ubuntu/docker-apps"
BACKEND_DIR="/home/ubuntu/fast_operations_backend"
FRONTEND_DIR="/home/ubuntu/fast_operations_frontend"
FRONTEND_DIST="$BACKEND_DIR/static"
CURRENT_USER=$(whoami)
SUDO_PASSWORD="123456"  # 内置的sudo密码

# sudo免密标志
SUDO_NOPASSWD_SET=false

# 日志函数
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 安全执行命令，遇到错误不退出
safe_exec() {
    if ! "$@"; then
        log_warning "命令执行失败: $*"
        return 1
    fi
    return 0
}


# 安全的sudo执行函数
run_sudo() {
    if [ "$SUDO_NOPASSWD_SET" = true ]; then
        sudo "$@" 2>/dev/null
    else
        echo "$SUDO_PASSWORD" | sudo -S "$@" 2>/dev/null
    fi
}

# 检查用户是否已经设置sudo免密（优化版）
is_sudo_nopasswd_set() {
    local user=$1
    local sudoers_files=(/etc/sudoers /etc/sudoers.d/*)
    local pattern="^$user ALL=(ALL) NOPASSWD: ALL"
    
    for file in "${sudoers_files[@]}"; do
        # 先检查文件是否存在且可访问（使用run_sudo处理权限）
        if run_sudo test -f "$file"; then
            # 使用run_sudo执行grep，避免权限不足导致的交互
            if run_sudo grep -q "$pattern" "$file" 2>/dev/null; then
                SUDO_NOPASSWD_SET=true
                return 0
            fi
        fi
    done
    
    SUDO_NOPASSWD_SET=false
    return 1
}


# 重试函数（遇到错误不退出脚本）
retry_command() {
    local max_attempts=3
    local attempt=1
    local delay=5
    
    while [ $attempt -le $max_attempts ]; do
        if safe_exec "$@"; then
            return 0
        else
            log_warning "命令执行失败 (尝试 $attempt/$max_attempts)，等待 ${delay}秒后重试..."
            sleep $delay
            ((attempt++))
        fi
    done
    
    log_error "命令在 $max_attempts 次尝试后仍然失败: $*"
    return 1
}

# 安全下载函数（遇到错误不退出）
safe_download() {
    local url="$1"
    local output="$2"
    local max_attempts=3
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -fsSL "$url" -o "$output" 2>/dev/null; then
            return 0
        else
            log_warning "下载失败 (尝试 $attempt/$max_attempts): $url"
            sleep 5
            ((attempt++))
        fi
    done
    
    log_error "无法下载文件: $url"
    return 1
}

# 设置普通用户sudo免密
set_sudo_nopasswd() {
    local user=$CURRENT_USER
    log_info "检查用户 $user 是否已经设置sudo免密..."
    
    if is_sudo_nopasswd_set "$user"; then
        log_info "用户 $user 的sudo免密已经设置，跳过设置"
        return 0
    fi
    
    log_info "为用户 $user 设置sudo免密..."
    
    # 使用echo管道到sudo tee来写入文件
    echo "$SUDO_PASSWORD" | sudo -S bash -c "echo '$user ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/$user" 2>/dev/null
    
    if [ $? -eq 0 ]; then
        echo "$SUDO_PASSWORD" | sudo -S chmod 0440 "/etc/sudoers.d/$user" 2>/dev/null
        log_info "用户 $user 的sudo免密设置完成"
        SUDO_NOPASSWD_SET=true
        return 0
    else
        log_error "sudo免密设置失败，尝试备用方法..."
        
        # 备用方法：使用sudo sh -c
        echo "$SUDO_PASSWORD" | sudo -S sh -c "echo '$user ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/$user" 2>/dev/null
        
        if [ $? -eq 0 ]; then
            echo "$SUDO_PASSWORD" | sudo -S chmod 0440 "/etc/sudoers.d/$user" 2>/dev/null
            log_info "用户 $user 的sudo免密设置完成（备用方法）"
            SUDO_NOPASSWD_SET=true
            return 0
        else
            log_error "sudo免密设置完全失败，脚本可能无法继续执行"
            return 1
        fi
    fi
}

# 优化sudo权限验证步骤，避免交互提示
verify_sudo_access() {
    echo "[INFO] 验证sudo权限..."
    # 使用-n参数测试sudo权限，不提示密码
    if run_sudo -n true 2>/dev/null; then
        echo "[INFO] sudo权限验证通过"
        return 0
    else
        echo "[WARN] sudo权限验证需要密码，尝试自动处理..."
        # 尝试使用内置机制获取权限
        if run_sudo true; then
            echo "[INFO] sudo权限验证通过"
            return 0
        else
            echo "[ERROR] sudo权限验证失败，请检查密码或权限设置"
            return 1
        fi
    fi
}

# 更新系统
update_system() {
    log_info "更新系统包列表..."
    run_sudo apt-get update -y
    
    log_info "安装基础工具..."
    run_sudo apt-get install -y curl wget git vim net-tools gnupg2 software-properties-common ansible golang-go unzip
}

# 安装 Docker Compose
install_docker_compose() {
    log_info "安装 Docker Compose..."
    
    # 方法1: 使用官方 GitHub 发布版本
    local compose_version="v2.39.2"
    local compose_url="https://github.com/docker/compose/releases/download/${compose_version}/docker-compose-linux-x86_64"
    
    # 尝试使用国内镜像
    local mirror_urls=(
        "https://ghfast.top/${compose_url}"
        "https://download.fastgit.org/docker/compose/releases/download/${compose_version}/docker-compose-$(uname -s)-$(uname -m)"
        "${compose_url}"
    )
    
    for url in "${mirror_urls[@]}"; do
        log_info "尝试从 ${url} 下载 Docker Compose..."
        if safe_download "$url" "/tmp/docker-compose"; then
            run_sudo mv /tmp/docker-compose /usr/local/bin/docker-compose
            run_sudo chmod +x /usr/local/bin/docker-compose
            
            if docker-compose --version >/dev/null 2>&1; then
                log_info "Docker Compose 安装成功: $(docker-compose --version)"
                return 0
            fi
        fi
    done
    
    # 方法2: 使用 pip 安装（备用方案）
    log_info "尝试使用 pip 安装 Docker Compose..."
    if command -v pip3 >/dev/null 2>&1; then
        run_sudo pip3 install docker-compose
        if docker-compose --version >/dev/null 2>&1; then
            log_info "Docker Compose (pip) 安装成功: $(docker-compose --version)"
            return 0
        fi
    fi
    
    log_error "Docker Compose 安装失败"
    return 1
}

# 安装 Docker
install_docker() {
    log_info "安装 Docker..."
    
    # 方法1: 使用 Ubuntu 官方仓库的 Docker
    log_info "尝试使用 Ubuntu 官方仓库安装 Docker..."
    
    run_sudo apt-get install -y docker.io
    
    # 方法2: 如果官方仓库没有，使用 convenience script
    if ! command -v docker >/dev/null 2>&1; then
        log_info "使用 Docker 官方安装脚本..."
        if safe_download "https://get.docker.com" "/tmp/get-docker.sh"; then
            run_sudo sh /tmp/get-docker.sh
        else
            log_warning "无法下载 Docker 安装脚本"
        fi
    fi
    
    # 方法3: 如果还是失败，尝试手动安装
    if ! command -v docker >/dev/null 2>&1; then
        log_info "尝试手动安装 Docker..."
        
        # 安装基础依赖
        run_sudo apt-get install -y \
            ca-certificates \
            curl \
            gnupg \
            lsb-release
        
        # 尝试添加 Docker 仓库（但不强制）
        if safe_download "https://download.docker.com/linux/ubuntu/gpg" "/tmp/docker.gpg"; then
            run_sudo mkdir -p /etc/apt/keyrings
            run_sudo mv /tmp/docker.gpg /etc/apt/keyrings/docker.gpg
            run_sudo chmod a+r /etc/apt/keyrings/docker.gpg
            
            echo \
              "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
              $(lsb_release -cs) stable" | run_sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
              
            run_sudo apt-get update -y
            run_sudo apt-get install -y docker-ce docker-ce-cli containerd.io
        fi
    fi
    
    # 最终检查 Docker 是否安装成功
    if command -v docker >/dev/null 2>&1; then
        # 启动 Docker 并设置开机自启
        run_sudo systemctl start docker
        run_sudo systemctl enable docker
        
        # 安装 Docker Compose
        install_docker_compose
        
        # 将当前用户添加到 docker 组
        log_info "将用户 $CURRENT_USER 添加到 docker 组..."
        run_sudo usermod -aG docker $CURRENT_USER
        
        # 验证安装
        log_info "Docker 版本: $(docker --version 2>/dev/null || echo '未安装')"
        
        if command -v docker-compose >/dev/null 2>&1; then
            log_info "Docker Compose 版本: $(docker-compose --version)"
        else
            log_warning "Docker Compose 未安装"
        fi
        
        if command -v docker >/dev/null 2>&1; then
            log_info "Docker 安装完成"
        else
            log_error "Docker 安装失败，但脚本将继续执行"
        fi
    else
        log_error "Docker 安装失败，但脚本将继续执行"
    fi
}

# 创建 Docker Compose 配置
create_docker_compose() {
    log_info "创建 Docker Compose 配置..."
    
    run_sudo mkdir -p "$COMPOSE_DIR"
    run_sudo chown $CURRENT_USER:$CURRENT_USER "$COMPOSE_DIR"
    cd "$COMPOSE_DIR"
    
    # 定义统一的镜像加速前缀变量（默认为空）
    local IMAGE_PREFIX="${IMAGE_PREFIX:-docker.1ms.run/}"
    
    # 创建 docker-compose.yml
    cat > docker-compose.yml << EOF
services:
  postgres:
    image: ${IMAGE_PREFIX}postgres:15
    container_name: postgres_db
    restart: unless-stopped
    environment:
      POSTGRES_DB: fast_op
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: $PASSWORD
      PGDATA: /var/lib/postgresql/data/pgdata
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - app-network

  redis:
    image: ${IMAGE_PREFIX}redis:7-alpine
    container_name: redis_cache
    restart: unless-stopped
    command: redis-server --requirepass $PASSWORD --appendonly yes
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    networks:
      - app-network

  rustfs:
    image: ${IMAGE_PREFIX}rustfs/rustfs:latest
    container_name: rustfs
    restart: unless-stopped
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - rustfs_data:/data
    environment:
      RUSTFS_ACCESS_KEY: "rustfsadmin"
      RUSTFS_SECRET_KEY: "rustfsadmin"
    networks:
      - app-network

  openobserve:
    image: public.ecr.aws/zinclabs/openobserve-enterprise:latest
    container_name: openobserve
    restart: unless-stopped
    ports:
      - "5080:5080"
    volumes:
      - openobserve_data:/data
    environment:
      ZO_ROOT_USER_EMAIL: "root@example.com"
      ZO_ROOT_USER_PASSWORD: $PASSWORD
      ZO_DATA_DIR: "/data"
      ZO_TELEMETRY: "false"
      ZO_APP_NAME: "observe"
      ZO_COMPACT_DATA_RETENTION_DAYS: 14
    networks:
      - app-network

networks:
  app-network:
    driver: bridge

volumes:
  postgres_data:
    driver: local
  redis_data:
    driver: local
  rustfs_data:
    driver: local
  openobserve_data:
    driver: local
EOF

    log_info "Docker Compose 配置创建完成"
}

create_docker_daemon() {
    log_info "创建docker镜像源"    
    run_sudo mkdir -p /etc/docker
    cat > /tmp/daemon.json << EOF
{
  "max-concurrent-downloads": 10,
  "log-driver": "json-file",
  "log-level": "warn",
  "log-home/ubuntus": {
    "max-size": "10m",
    "max-file": "5"
    },
  "bip": "172.17.0.1/16",
  "data-root": "/var/lib/docker",
  "exec-home/ubuntus": ["native.cgroupdriver=systemd"],
  "storage-driver": "overlay2",
  "registry-mirrors": [
    "https://docker.m.daocloud.io",
    "https://ccr.ccs.tencentyun.com",
    "https://docker.1ms.run",
    "https://hub.xdark.top",
    "https://dhub.kubesre.xyz",
    "https://docker.kejilion.pro",
    "https://docker.xuanyuan.me",
    "https://docker.hlmirror.com",
    "https://run-docker.cn",
    "https://docker.sunzishaokao.com",
    "https://image.cloudlayer.icu",
    "https://docker-0.unsee.tech",
    "https://docker.tbedu.top",
    "https://hub.crdz.gq",
    "https://docker.melikeme.cn"
  ]
}
EOF
    run_sudo mv /tmp/daemon.json /etc/docker/

    log_info "加载镜像源配置"
    run_sudo systemctl reload docker
}

# 启动 Docker 服务
start_docker_services() {
    # 检查 Docker 是否可用
    if ! command -v docker >/dev/null 2>&1; then
        log_error "Docker 不可用，跳过服务启动"
        return 1
    fi
    
    # 检查 Docker Compose 是否可用
    if ! command -v docker-compose >/dev/null 2>&1; then
        log_error "Docker Compose 不可用，跳过服务启动"
        return 1
    fi
    
    log_info "启动 Docker 服务..."
    cd "$COMPOSE_DIR"
    
    # 启动服务（在前台运行，等待完成）
    log_info "启动docker-compose.yml配置"
    sudo docker-compose up -d > /dev/null 2>&1 &
    
    # 等待服务启动
    log_info "等待服务启动..."
    sleep 10
}

# 检查 Docker 服务状态
check_docker_services() {
    if ! command -v docker >/dev/null 2>&1 || ! command -v docker-compose >/dev/null 2>&1; then
        return 1
    fi
    
    log_info "检查 Docker 服务状态..."
    cd "$COMPOSE_DIR"
    
    # 等待一下让服务完全启动
    sleep 5
    
    # 检查服务状态
    local services_status=$(sudo docker-compose ps 2>/dev/null)
    
    # 检查 PostgreSQL
    if echo "$services_status" | grep -q "postgres.*Up"; then
        log_info "PostgreSQL 服务运行正常"
    else
        log_error "PostgreSQL 服务未正常运行"
    fi
    
    # 检查 Redis
    if echo "$services_status" | grep -q "redis.*Up"; then
        log_info "Redis 服务运行正常"
    else
        log_error "Redis 服务未正常运行"
    fi
    
    # 检查 RustFS
    if echo "$services_status" | grep -q "rustfs.*Up"; then
        log_info "RustFS 服务运行正常"
    else
        log_error "RustFS 服务未正常运行"
    fi
    
    # 检查 OpenObserve
    if echo "$services_status" | grep -q "openobserve.*Up"; then
        log_info "OpenObserve 服务运行正常"
    else
        log_error "OpenObserve 服务未正常运行"
    fi
}

# 安装 Node.js 和相关工具
install_nodejs() {
    log_info "安装 Node.js..."
    
    # 方法1: 使用 NodeSource
    if safe_download "https://deb.nodesource.com/setup_24.x" "/tmp/nodesource_setup.sh"; then
        run_sudo bash /tmp/nodesource_setup.sh
        run_sudo apt-get install -y nodejs
    else
        # 方法2: 使用 Ubuntu 官方仓库
        log_info "使用系统仓库安装 Node.js..."
        if run_sudo apt-get install -y nodejs npm; then
            log_info "Node.js 安装成功"
        else
            log_error "Node.js 安装失败"
            return 1
        fi
    fi
    
    log_info "安装 Yarn 和 PM2..."
    run_sudo npm install -g pm2
    npm -v

    log_info "启用 corepack..."
    run_sudo corepack enable

    log_info "准备 pnpm..."
    corepack prepare pnpm@latest --activate

    log_info "准备 yarn..."
    run_sudo corepack prepare yarn

    log_info "配置 npm 和 yarn 使用国内镜像..."
    yarn config set npmRegistryServer https://registry.npmmirror.com -H
    yarn config set nodeLinker node-modules -H
    
    log_info "Node.js 版本: $(node -v 2>/dev/null || echo '未安装')"
    log_info "NPM 版本: $(npm -v 2>/dev/null || echo '未安装')"
}

start_backend() {
    local zip_file="dist.zip"
    local extract_dir="dist"

    cd ~/

    # 检查解压目录是否存在
    if [ -d "$extract_dir" ]; then
        echo "目录已经在，删除'$extract_dir' "
        find . -mindepth 1 -maxdepth 1 \( ! -name 'dist.zip' -a ! -name 'docker-apps' -a ! -name '.*' \) -exec sudo rm -rf {} +
    fi

    if [ ! -f "$zip_file" ]; then
        echo "Error: $zip_file not found in current directory."
        return 1
    fi

    # 解压
    if ! unzip "$zip_file"; then
        echo "Error: Failed to extract $zip_file."
        return 1
    fi

    # 检查解压目录是否存在
    if [ ! -d "$extract_dir" ]; then
        echo "Error: Expected directory '$extract_dir' not found after extraction."
        return 1
    fi

    cd "$extract_dir"
    
    # 移动 package.json 如果存在
    if [ -f "../package.json" ]; then
        mv ../package.json ./
    fi
    
    log_info "安装 yarn 依赖..."
    corepack enable
    corepack prepare yarn@4.9.2
    run_sudo npm pkg set packageManager="yarn@4.9.2"
    
    log_info "配置镜像..."
    yarn config set npmRegistryServer https://registry.npmmirror.com -H
    yarn config set nodeLinker node-modules -H
    
    log_info "安装依赖..."
    yarn install
    
    log_info "启动后端服务..."
    NODE_ENV=production npx pm2 start -i max ./main.js --name ansible-ctl
    
    # 保存 PM2 配置
    log_info "保存 PM2 配置-------------------------------"
    pm2 save

    log_info "pm2 startup---------------------------------"
    startup_cmd=$(pm2 startup 2>/dev/null | grep -oP 'sudo \K.*' || true)
    if [ -n "$startup_cmd" ]; then
        log_info "执行 PM2 开机自启配置命令: $startup_cmd"
        run_sudo $startup_cmd  # 使用脚本中的 run_sudo 函数执行
    else
        log_error "未能获取 PM2 开机自启配置命令，可能导致服务无法开机启动"
        # 若不希望脚本退出，可注释下面的 return 1
        # return 1
    fi

    log_info "查看启动日志---------------------------------"
    tail -n 2  ~/.pm2/logs/*-out.log
    echo "-------------------------------------------------"

}

# 显示部署信息
show_deployment_info() {
    echo ""
    echo "================================================"
    echo "           部署完成！服务信息如下："
    echo "================================================"
    echo "PostgreSQL:"
    echo "  Host: localhost:5432"
    echo "  Database: fast_op"
    echo "  Username: postgres"
    echo "  Password: $PASSWORD"
    echo ""
    echo "Redis:"
    echo "  Host: localhost:6379"
    echo "  Password: $PASSWORD"
    echo ""
    echo "RustFS:"
    echo "  Host: localhost:9000"
    echo "  Access Key: admin"
    echo "  Secret Key: $PASSWORD"
    echo ""
    echo "OpenObserve:"
    echo "  Host: localhost:5080"
    echo "  Email: root@example.com"
    echo "  Password: $PASSWORD"
    echo ""
    echo "数据存储:"
    echo "  Docker 数据卷位置: $COMPOSE_DIR"
    echo ""
    echo "当前用户: $CURRENT_USER"
    echo "Docker 状态: $(command -v docker >/dev/null 2>&1 && echo '已安装' || echo '未安装')"
    echo "Docker Compose 状态: $(command -v docker-compose >/dev/null 2>&1 && echo '已安装' || echo '未安装')"
    echo "================================================"
}

# 主函数
main() {
    log_info "开始系统初始化和部署..."
    log_info "当前用户: $CURRENT_USER"
    
    # 首先设置sudo免密
    set_sudo_nopasswd
    verify_sudo_access
    
    # 然后执行其他操作
    update_system
    install_docker
    create_docker_daemon
    create_docker_compose
    start_docker_services
    install_nodejs
    check_docker_services
    start_backend
    show_deployment_info
    
    log_info "所有部署操作完成！"
    log_info "OpenObserve 访问地址: http://localhost:5080"
    log_info "RustFS 访问地址: http://localhost:9000"
    
    if command -v docker >/dev/null 2>&1; then
        log_warning "请执行以下命令使 docker 组权限生效:"
        log_warning "1. 重新登录系统"
        log_warning "2. 或者执行: newgrp docker"
        log_warning "3. 然后可以不用 sudo 直接使用 docker 命令"
    fi
}

# 执行主函数
main "$@"

    