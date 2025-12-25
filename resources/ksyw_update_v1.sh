      
      
#!/bin/bash
# =========================================
# Fast Operations 后端更新启动脚本 (dist.zip)
# =========================================

set -e

# ======= 彩色日志 =======
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log_info()    { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $1"; }

start_backend() {
    local zip_file="dist.zip"
    local extract_dir="dist"

    cd ~ || { log_error "无法进入用户目录"; return 1; }

    log_info "检查并清理旧文件..."
    if [ -d "$extract_dir" ]; then
        log_warn "目录 '$extract_dir' 已存在，准备清理..."
        pm2 delete all || true
        # 保留 dist.zip、docker-apps 和隐藏文件
        find . -mindepth 1 -maxdepth 1 \
            \( ! -name 'dist.zip' -a ! -name 'docker-apps' -a ! -name 'node_modules' -a ! -name '.*' \) \
            -exec sudo rm -rf {} + || log_warn "部分文件删除失败（可忽略）"
    fi

    if [ ! -f "$zip_file" ]; then
        log_error "未找到 $zip_file"
        return 1
    fi

    log_info "解压 $zip_file ..."
    if ! unzip -qo "$zip_file"; then
        log_error "解压失败：$zip_file"
        return 1
    fi

    if [ ! -d "$extract_dir" ]; then
        log_error "解压后未找到 '$extract_dir' 目录"
        return 1
    fi

    cd "$extract_dir" || { log_error "进入 '$extract_dir' 失败"; return 1; }

    log_info "安装依赖..."
    npm i

    log_info "启动服务..."
    npm start 

    log_info "✅ 启动完成"
}

# 执行主函数
start_backend

    