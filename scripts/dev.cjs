const { spawn } = require('child_process')
const path = require('path')

// 安全的spawn包装函数，避免DEP0190警告
const safeSpawn = (command, args, options = {}) => {
  const isWindows = process.platform === 'win32'

  if (isWindows) {
    // Windows下直接使用cmd执行，避免shell选项
    return spawn('cmd', ['/c', command, ...args], {
      ...options,
      windowsHide: true
    })
  } else {
    // Unix系统下直接执行命令
    return spawn(command, args, options)
  }
}

// 启动Vite开发服务器
const viteProcess = safeSpawn('yarn', ['dev'], {
  cwd: process.cwd(),
  stdio: 'inherit',
  env: {
    ...process.env,
    FORCE_COLOR: '1',
    PORT: '8089',
    IS_ELECTRON: 'true' // 设置Electron环境标识，防止自动打开浏览器
  }
})

// 等待Vite服务器启动
setTimeout(() => {
  console.log('\n🚀 启动Electron...')

  // 启动Electron
  const electronProcess = safeSpawn('yarn', ['electron'], {
    cwd: process.cwd(),
    stdio: 'inherit',
    env: {
      ...process.env,
      IS_ELECTRON: 'true',
      NODE_ENV: 'development'
    }
  })

  // 当Electron关闭时，也关闭Vite
  electronProcess.on('close', () => {
    console.log('\n🔴 Electron已关闭，正在停止Vite服务器...')
    viteProcess.kill()
    process.exit()
  })

}, 3000) // 等待3秒让Vite启动

// 处理进程退出
process.on('SIGINT', () => {
  console.log('\n🔴 正在停止所有进程...')
  viteProcess.kill()
  process.exit()
})

process.on('SIGTERM', () => {
  viteProcess.kill()
  process.exit()
})
