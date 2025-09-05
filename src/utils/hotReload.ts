import { ElMessageBox } from 'element-plus'

/**
 * 生产环境热更新检测工具
 */
class HotReloadDetector {
  private reloadWorker: Worker | null = null
  private isEnabled = false
  private hasShownDialog = false
  private userCancelled = false

  /**
   * 初始化热更新检测
   * @param interval 检测间隔（毫秒），默认20秒
   */
  init(interval: number = 20000) {
    // 只在生产环境启用
    if (!import.meta.env.PROD) {
      console.log('🔧 非生产环境，热更新检测已跳过')
      return
    }

    if (this.isEnabled) {
      console.warn('⚠️ 热更新检测已启用，无需重复初始化')
      return
    }

    try {
      // 创建Web Worker
      this.reloadWorker = new Worker('/dev-reload-worker.js')

      // 监听Worker消息
      this.reloadWorker.addEventListener('message', (event) => {
        this.handleWorkerMessage(event)
      })

      // 监听Worker错误
      this.reloadWorker.addEventListener('error', (error) => {
        console.error('🚨 Web Worker错误:', error)
      })

      // 启动监控ya
      this.reloadWorker.postMessage({
        type: 'START_MONITORING',
        interval
      })

      this.isEnabled = true
      console.log('🔧 生产环境热更新检测已启用')

      // 页面卸载时清理Worker
      this.setupCleanup()

    } catch (error) {
      console.warn('⚠️ 无法启动热更新检测:', error)
    }
  }

  /**
   * 处理Worker消息
   */
  private handleWorkerMessage(event: MessageEvent) {
    const { type, oldHashes, newHashes, message } = event.data

    if (type === 'ASSETS_CHANGED') {
      console.log('🔄 检测到资源文件更新:', {
        old: oldHashes,
        new: newHashes
      })

      // 使用Element Plus弹窗提示用户刷新页面
      this.showUpdateDialog()

    } else if (type === 'MONITORING_STARTED') {
      console.log('📡 生产环境热更新监控已启动')
    } else if (type === 'NETWORK_ERROR') {
      console.warn('🌐 网络错误，跳过更新检测:', message)
      // 网络错误时不显示更新弹窗，只记录日志
    } else if (type === 'ERROR') {
      console.error('🚨 热更新监控出错:', event.data)
    }
  }

  /**
   * 显示更新提示弹窗
   */
  private async showUpdateDialog() {
    // 如果已经显示过弹窗或用户已经取消过，则不再显示
    if (this.hasShownDialog || this.userCancelled) {
      console.log('⏭️ 已显示过更新提示或用户已取消，跳过本次提示')
      return
    }

    // 标记已显示弹窗
    this.hasShownDialog = true

    try {
      await ElMessageBox.confirm(
        '检测到前端代码已更新！是否立即刷新页面以获取最新版本？',
        '代码更新提醒',
        {
          confirmButtonText: '立即刷新',
          cancelButtonText: '稍后刷新',
          customClass: 'hot-reload-dialog',
          beforeClose: (action, instance, done) => {
            if (action === 'confirm') {
              window.location.reload()
            }
            done()
          }
        }
      )
    } catch (error) {
      // 用户点击取消或关闭弹窗
      this.userCancelled = true
      console.log('👤 用户选择稍后刷新页面，将不再提示')
    }
  }

  /**
   * 设置清理逻辑
   */
  private setupCleanup() {
    window.addEventListener('beforeunload', () => {
      this.destroy()
    })
  }

  /**
   * 销毁热更新检测
   */
  destroy() {
    if (this.reloadWorker) {
      this.reloadWorker.terminate()
      this.reloadWorker = null
      this.isEnabled = false
      // 重置弹窗状态
      this.hasShownDialog = false
      this.userCancelled = false
      console.log('🔧 热更新检测已停止')
    }
  }

  /**
   * 获取当前状态
   */
  get status() {
    return {
      isEnabled: this.isEnabled,
      hasWorker: !!this.reloadWorker,
      hasShownDialog: this.hasShownDialog,
      userCancelled: this.userCancelled,
      environment: import.meta.env.PROD ? 'production' : 'development'
    }
  }

  /**
   * 重置弹窗状态（允许重新显示弹窗）
   */
  resetDialogState() {
    this.hasShownDialog = false
    this.userCancelled = false
    console.log('🔄 弹窗状态已重置，允许重新显示更新提示')
  }
}

// 创建单例实例
const hotReloadDetector = new HotReloadDetector()

export default hotReloadDetector
export { HotReloadDetector }
