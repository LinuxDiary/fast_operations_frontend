      
#!/bin/bash

# Ubuntu / Amazon Linux 环境初始化及 Docker 部署脚本
# 部署 Redis、PostgreSQL、RustFS 和 OpenObserve
# 所有服务密码统一为: QwEr12.3df

set -e

# ---------------------------
# 包管理器检测 (仅支持 apt-get / dnf)
# ---------------------------
if command -v apt-get &>/dev/null; then
  PKG_UPDATE="sudo apt-get update -y"
  PKG_INSTALL="sudo apt-get install -y"
elif command -v dnf &>/dev/null; then
  PKG_UPDATE="sudo dnf makecache -y"
  PKG_INSTALL="sudo dnf install -y"
else
  echo "[ERROR] 未检测到受支持的包管理器 (apt-get 或 dnf)，请手动安装依赖。"
  exit 1
fi

# ---------------------------
# 检查并安装 curl（兼容 Amazon Linux 的 curl-minimal）
# ---------------------------
if ! command -v curl &>/dev/null; then
  echo "[INFO] 安装 curl..."
  if command -v dnf &>/dev/null; then
    sudo dnf install -y curl || sudo dnf install -y curl-minimal
  else
    $PKG_UPDATE
    $PKG_INSTALL curl
  fi
else
  echo "[INFO] curl 已存在，跳过安装"
fi

# 颜色定义
# RED='\033[0;31m'
# GREEN='\033[0;32m'
# YELLOW='\033[1;33m'
# NC='\033[0m' # No Color

# 配置参数
PASSWORD="QwEr12.3df"
COMPOSE_DIR="/home/$(whoami)/docker-apps"
CURRENT_USER=$(whoami)
SUDO_PASSWORD="123456"  # 内置的sudo密码
# rainbond获取必要参数
EIP=$(ip -4 a | egrep -v "docker0|flannel|cni|calico|kube|127.0.0.1" | grep inet | awk '{print $2}' | awk -F '/' '{print $1}' | tr '\n' ' ' | awk '{print $1}')

UUID=$(echo $(uname -a) | md5sum | cut -b 1-32)

# sudo免密标志
SUDO_NOPASSWD_SET=false

# 日志函数
log_info() {
    echo -e " [INFO]  $1"
}

log_warning() {
    echo -e " [WARNING]  $1"
}

log_error() {
    echo -e " [ERROR]  $1"
}

# 安全执行命令，遇到错误不退出
safe_exec() {
    if ! "$@"; then
        log_warning "命令执行失败: $*"
        return 1
    fi
    return 0
}

# 安全的sudo执行函数（仅用于需要密码处理的场景）
run_sudo() {
    if [ "$SUDO_NOPASSWD_SET" = true ]; then
        sudo "$@" 2>/dev/null
    else
        echo "$SUDO_PASSWORD" | sudo -S "$@" 2>/dev/null
    fi
}

# 检查用户是否已经设置sudo免密
is_sudo_nopasswd_set() {
    local user=$1
    local sudoers_files=(/etc/sudoers /etc/sudoers.d/*)
    local pattern="^$user ALL=(ALL) NOPASSWD: ALL"

    for file in "${sudoers_files[@]}"; do
        if sudo test -f "$file"; then
            if sudo grep -q "$pattern" "$file" 2>/dev/null; then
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

    # 仅此处使用run_sudo处理密码输入
    echo "$SUDO_PASSWORD" | sudo -S bash -c "echo '$user ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/$user" 2>/dev/null

    if [ $? -eq 0 ]; then
        echo "$SUDO_PASSWORD" | sudo -S chmod 0440 "/etc/sudoers.d/$user" 2>/dev/null
        log_info "用户 $user 的sudo免密设置完成"
        SUDO_NOPASSWD_SET=true
        return 0
    else
        log_error "sudo免密设置失败，尝试备用方法..."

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

# 优化sudo权限验证步骤
verify_sudo_access() {
    echo "[INFO] 验证sudo权限..."
    if sudo -n true 2>/dev/null; then
        echo "[INFO] sudo权限验证通过"
        return 0
    else
        echo "[WARN] sudo权限验证需要密码，尝试自动处理..."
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
    $PKG_UPDATE

    log_info "安装基础工具..."
    if command -v apt-get &>/dev/null; then
        $PKG_INSTALL curl wget git vim net-tools gnupg2 software-properties-common ansible golang-go unzip sshpass
    elif command -v dnf &>/dev/null; then
        # Amazon Linux 2023 dnf 没有 software-properties-common
        $PKG_INSTALL wget git vim net-tools ansible golang unzip sshpass || true
    fi
}

# 安装 Docker Compose
install_docker_compose() {
    log_info "安装 Docker Compose..."

    local compose_version="v2.39.2"
    local compose_url="https://github.com/docker/compose/releases/download/${compose_version}/docker-compose-linux-x86_64"

    local mirror_urls=(
        "https://ghfast.top/${compose_url}"
        "https://download.fastgit.org/docker/compose/releases/download/${compose_version}/docker-compose-$(uname -s)-$(uname -m)"
        "${compose_url}"
    )

    for url in "${mirror_urls[@]}"; do
        log_info "尝试从 ${url} 下载 Docker Compose..."
        if safe_download "$url" "/tmp/docker-compose"; then
            sudo mv /tmp/docker-compose /usr/local/bin/docker-compose
            sudo chmod +x /usr/local/bin/docker-compose

            if docker-compose --version >/dev/null 2>&1; then
                log_info "Docker Compose 安装成功: $(docker-compose --version)"
                return 0
            fi
        fi
    done

    log_info "尝试使用 pip 安装 Docker Compose..."
    if command -v pip3 >/dev/null 2>&1; then
        sudo pip3 install docker-compose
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

    if command -v dnf &>/dev/null; then
        $PKG_INSTALL docker
    else
        log_info "尝试使用 Ubuntu 官方仓库安装 Docker..."
        $PKG_INSTALL docker.io
    fi

    if ! command -v docker >/dev/null 2>&1; then
        log_info "使用 Docker 官方安装脚本..."
        if safe_download "https://get.docker.com" "/tmp/get-docker.sh"; then
            sudo sh /tmp/get-docker.sh
        else
            log_warning "无法下载 Docker 安装脚本"
        fi
    fi

    if command -v docker >/dev/null 2>&1; then
        sudo systemctl start docker
        sudo systemctl enable docker

        install_docker_compose

        log_info "将用户 $CURRENT_USER 添加到 docker 组..."
        sudo usermod -aG docker $CURRENT_USER

        log_info "Docker 版本: $(docker --version 2>/dev/null || echo '未安装')"

        if command -v docker-compose >/dev/null 2>&1; then
            log_info "Docker Compose 版本: $(docker-compose --version)"
        else
            log_warning "Docker Compose 未安装"
        fi

        log_info "Docker 安装完成"
    else
        log_error "Docker 安装失败，但脚本将继续执行"
    fi
}


# 创建 Docker Compose 配置
create_docker_compose() {
    log_info "创建 Docker Compose 配置..."

    sudo mkdir -p "$COMPOSE_DIR"
    sudo chown $CURRENT_USER:$CURRENT_USER "$COMPOSE_DIR"
    cd "$COMPOSE_DIR"

    #local IMAGE_PREFIX="${IMAGE_PREFIX:-docker.1ms.run/}"

    cat > docker-compose.yml << EOF
services:
  postgres:
    image: postgres:15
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
    image: redis:7-alpine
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
    image:  rustfs/rustfs:latest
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

  rainbond:
    image: rainbond/rainbond:v6.3.4-release-k3s
    container_name: rainbond
    restart: always
    privileged: true
    ports:
      - "7070:7070"
      - "80:80"
      - "443:443"
      - "6060:6060"
      - "30000-30010:30000-30010"
    volumes:
      - rainbond_data:/opt/rainbond
    environment:
      EIP: "${EIP}"
      UUID: "${UUID}"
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
  rainbond_data:
    driver: local
EOF

    log_info "Docker Compose 配置创建完成"
}

create_docker_daemon() {
    log_info "创建docker镜像源"
    sudo mkdir -p /etc/docker
    cat > /tmp/daemon.json << EOF
{
  "max-concurrent-downloads": 10,
  "log-driver": "json-file",
  "log-level": "warn",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
    },
  "bip": "172.17.0.1/16",
  "data-root": "/var/lib/docker",
  "exec-opts": ["native.cgroupdriver=systemd"],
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
    sudo mv /tmp/daemon.json /etc/docker/

    log_info "加载镜像源配置"
    sudo systemctl reload docker
}

# 启动 Docker 服务
start_docker_services() {
    if ! command -v docker >/dev/null 2>&1; then
        log_error "Docker 不可用，跳过服务启动"
        return 1
    fi

    if ! command -v docker-compose >/dev/null 2>&1; then
        log_error "Docker Compose 不可用，跳过服务启动"
        return 1
    fi

    log_info "启动 Docker 服务..."
    cd "$COMPOSE_DIR"

    log_info "启动docker-compose.yml配置"
    sudo docker-compose up -d > /dev/null 2>&1 &

    log_info "等待服务启动..."
    #sleep 10
}

check_docker_services() {
    if ! command -v docker >/dev/null 2>&1 || ! command -v docker-compose >/dev/null 2>&1; then
        return 1
    fi

    log_info "检查 Docker 服务状态...是否启动"
    cd "$COMPOSE_DIR" || { log_error "无法进入目录 $COMPOSE_DIR"; return 1; }

    local max_retries=6       # 重试次数
    local wait_seconds=10     # 每次等待秒数
    local attempt=1
    local all_up=false

    while [ $attempt -le $max_retries ]; do
        log_info "第 $attempt 次检查 Docker 服务状态..."
        local services_status
        services_status=$(sudo docker-compose ps 2>/dev/null)

        local postgres_up=false
        local redis_up=false
        local rustfs_up=false
        local openobserve_up=false
        local rainbond_up=false

        echo "$services_status" | grep -q "postgres.*Up" && postgres_up=true
        echo "$services_status" | grep -q "redis.*Up" && redis_up=true
        echo "$services_status" | grep -q "rustfs.*Up" && rustfs_up=true
        echo "$services_status" | grep -q "openobserve.*Up" && openobserve_up=true
        echo "$services_status" | grep -q "rainbond.*Up" && rainbond_up=true

        if $postgres_up && $redis_up && $rustfs_up && $openobserve_up && $rainbond_up; then
            all_up=true
            break
        else
            log_warning "有服务未启动完成，等待 $wait_seconds 秒后重试..."
            sleep $wait_seconds
            ((attempt++))
        fi
    done

    if [ "$all_up" = true ]; then
        log_info "所有 Docker 服务均已启动"
        return 0
    else
        [ "$postgres_up" = false ] && log_error "PostgreSQL 服务未正常运行"
        [ "$redis_up" = false ] && log_error "Redis 服务未正常运行"
        [ "$rustfs_up" = false ] && log_error "RustFS 服务未正常运行"
        [ "$openobserve_up" = false ] && log_error "OpenObserve 服务未正常运行"
        [ "$rainbond_up" = false ] && log_error "rainbond 服务未正常运行"
        exit 1
    fi
}




# 安装 Node.js 和相关工具
install_nodejs() {
    log_info "安装 Node.js..."

    if command -v apt-get &>/dev/null; then
        curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
        $PKG_INSTALL nodejs build-essential
    elif command -v dnf &>/dev/null; then
        curl -fsSL https://rpm.nodesource.com/setup_24.x | sudo bash -
        $PKG_INSTALL nodejs make gcc-c++
    fi


    log_info "安装 Yarn 和 PM2..."
    sudo npm install -g pm2
    npm -v

    log_info "启用 corepack..."
    sudo corepack enable

    log_info "准备 pnpm..."
    corepack prepare pnpm@latest --activate

    log_info "准备 yarn..."
    sudo corepack prepare yarn


    # 自动判断是否在国内并配置国内镜像
    if [ "$(curl -fsSL --max-time 5 https://ipinfo.io/country 2>/dev/null || echo "XX")" = "CN" ]; then
        log_info "检测到国内，配置国内 Yarn/NPM 镜像"
        yarn config set npmRegistryServer https://registry.npmmirror.com -H
    else
        log_info "未在国内，不使用国内镜像"
    fi


    log_info "设置 node-modules"
    yarn config set nodeLinker node-modules -H

    log_info "Node.js 版本: $(node -v 2>/dev/null || echo '未安装')"
    log_info "NPM 版本: $(npm -v 2>/dev/null || echo '未安装')"
}

start_backend() {
    local zip_file="dist.zip"
    local extract_dir="dist"

    cd ~/

    if [ -d "$extract_dir" ]; then
        echo "目录已经在，删除'$extract_dir' "
        pm2 delete all || true
        find . -mindepth 1 -maxdepth 1 \( ! -name 'dist.zip' -a ! -name 'docker-apps' -a ! -name 'node_modules' -a ! -name '.*' \) -exec sudo rm -rf {} +
    fi

    if [ ! -f "$zip_file" ]; then
        echo "Error: $zip_file not found in current directory."
        exit 1
    fi

    if ! unzip "$zip_file"; then
        echo "Error: Failed to extract $zip_file."
        exit 1
    fi

    if [ ! -d "$extract_dir" ]; then
        echo "Error: Expected directory '$extract_dir' not found after extraction."
        exit 1
    fi


    log_info "安装 yarn 依赖..."
    corepack enable
    corepack prepare yarn@4.9.2
    sudo npm pkg set packageManager="yarn@4.9.2"

    # log_info "配置镜像..."
    # yarn config set npmRegistryServer https://registry.npmmirror.com -H
    # yarn config set nodeLinker node-modules -H

    log_info "安装依赖..."
    yarn install

    yarn start
   

}

# 显示部署信息
show_deployment_info() {
    echo ""
    echo "================================================"
    echo "           部署完成！服务信息如下："
    echo "================================================"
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

    set_sudo_nopasswd
    verify_sudo_access

    update_system
    install_docker
    create_docker_daemon
    create_docker_compose
    start_docker_services
    install_nodejs


    start_backend
    check_docker_services
    #show_deployment_info

    log_info "所有部署操作完成！"
    log_info "访问地址: https://localhost:40003"

    if command -v docker >/dev/null 2>&1; then
        log_warning "请执行以下命令使 docker 组权限生效:"
        log_warning "1. 重新登录系统"
        log_warning "2. 或者执行: newgrp docker"
        log_warning "3. 然后可以不用 sudo 直接使用 docker 命令"
    fi
}

main "$@"

    