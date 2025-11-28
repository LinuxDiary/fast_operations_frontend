import { app } from 'electron';
import path from 'path';
import { spawnSync } from 'node:child_process';

// 开发模式下尝试多种方式注册 fastops 协议的默认处理程序
export function ensureDevProtocolRegistration(): void {
  if (!process.defaultApp) {
    return;
  }

  try {
    try {
      app.removeAsDefaultProtocolClient('fastops');
    } catch {}

    const outMain = path.join(process.cwd(), 'out', 'main', 'index.js');
    app.setAsDefaultProtocolClient('fastops', process.execPath, [outMain]);

    if (!app.isDefaultProtocolClient('fastops')) {
      const arg1 = path.resolve(process.argv[1] ?? '');
      app.setAsDefaultProtocolClient('fastops', process.execPath, [arg1]);
    }

    const registered = app.isDefaultProtocolClient('fastops');
    console.log('[fastops] dev 注册结果:', registered);

    // 在 Windows 上，如果仍未注册成功，尝试通过注册表进行当前用户级别的手动注册
    if (!registered && process.platform === 'win32') {
      const electronPath = process.execPath;
      const scriptPath = outMain;
      const baseKey = 'HKCU\\Software\\Classes\\fastops';

      // 默认值：描述
      spawnSync('reg', ['add', baseKey, '/f', '/ve', '/d', 'URL:fastops Protocol']);
      // URL Protocol 空值，标记为协议处理器
      spawnSync('reg', ['add', baseKey, '/f', '/v', 'URL Protocol', '/t', 'REG_SZ', '/d', '']);
      // 打开命令：electron 路径 + 主进程入口 + "%1" 参数
      spawnSync('reg', [
        'add',
        `${baseKey}\\shell\\open\\command`,
        '/f',
        '/ve',
        '/d',
        `"${electronPath}" "${scriptPath}" "%1"`,
      ]);

      // 设置友好应用名称，影响浏览器外部协议弹窗显示
      const exeName = path.basename(electronPath);
      const appKey = `HKCU\\Software\\Classes\\Applications\\${exeName}`;
      try {
        spawnSync('reg', ['add', appKey, '/f']);
        spawnSync('reg', ['add', appKey, '/f', '/v', 'FriendlyAppName', '/t', 'REG_SZ', '/d', '快速运维']);
      } catch {}

      console.log('[fastops] 尝试通过注册表手动注册完成');
    }
  } catch (e) {
    console.error('[fastops] 开发模式协议注册失败:', e);
  }
}
