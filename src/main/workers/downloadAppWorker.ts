import { parentPort, workerData } from 'node:worker_threads'

async function run() {
  try {
    const fs = await import('fs');
    const path = await import('path');
    const https = await import('https');
    const http = await import('http');
    const os = await import('os');
    const tar = await import('tar');
    const AdmZipMod: any = await import('adm-zip');
    const AdmZipCtor = AdmZipMod.default || AdmZipMod;

    const { downloadUrl, targetPath } = workerData as { downloadUrl: string; targetPath: string };

    const tmpDownloadPath = path.join(os.tmpdir(), `fast_ops_pkg_${Date.now()}.tar.gz`);
    const tmpExtractDir = path.join(os.tmpdir(), `fast_ops_extract_${Date.now()}`);
    const tmpZipPath = path.join(os.tmpdir(), `fast_ops_zip_${Date.now()}.zip`);

    const ensureDir = (p: string) => {
      const dir = path.dirname(p);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    };

    const post = (type: string, payload: any = {}) => {
      parentPort?.postMessage({ type, ...payload });
    };

    post('start', { targetPath });

    ensureDir(tmpDownloadPath);
    fs.mkdirSync(tmpExtractDir, { recursive: true });

    // 下载（处理一次重定向）
    await new Promise<void>((resolve, reject) => {
      const fileStream = fs.createWriteStream(tmpDownloadPath);
      
      // 根据 URL 协议选择合适的模块
      const isHttps = downloadUrl.startsWith('https:');
      const httpModule = isHttps ? https : http;

      const handleResponse = (res: any) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          // 重定向时也要根据新 URL 的协议选择模块
          const redirectIsHttps = res.headers.location.startsWith('https:');
          const redirectModule = redirectIsHttps ? https : http;
          redirectModule.get(res.headers.location, handleResponse).on('error', err => {
            fileStream.close();
            fs.unlink(tmpDownloadPath, () => reject(err));
          });
          return;
        }

        if (res.statusCode !== 200) {
          fileStream.close();
          fs.unlink(tmpDownloadPath, () => reject(new Error(`Download failed: HTTP ${res.statusCode}`)));
          return;
        }

        res.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close(() => resolve());
        });
      };

      const req = httpModule.get(downloadUrl, handleResponse);
      req.on('error', err => {
        fileStream.close();
        fs.unlink(tmpDownloadPath, () => reject(err));
      });
    });

    post('downloaded', { tmpDownloadPath });

    // 解压
    await tar.x({ file: tmpDownloadPath, cwd: tmpExtractDir });
    post('extracted', { tmpExtractDir });

    // 压缩为 zip
    const zip = new AdmZipCtor();
    zip.addLocalFolder(tmpExtractDir);
    zip.writeZip(tmpZipPath);
    post('zipped', { tmpZipPath });

    // 安全移动（处理 EXDEV/EPERM/EACCES 回退复制）
    const moveFileSafe = (src: string, dest: string) => {
      try {
        fs.renameSync(src, dest);
      } catch (err: any) {
        const code = err?.code;
        if (code === 'EXDEV' || code === 'EPERM' || code === 'EACCES') {
          fs.copyFileSync(src, dest);
          try { fs.unlinkSync(src); } catch {}
        } else {
          throw err;
        }
      }
    };

    try {
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
    } catch {}

    ensureDir(targetPath);
    moveFileSafe(tmpZipPath, targetPath);

    // 清理
    try { fs.unlinkSync(tmpDownloadPath); } catch {}
    try { fs.rmSync(tmpExtractDir, { recursive: true, force: true }); } catch {}

    post('done', { success: true, path: targetPath });
  } catch (error) {
    parentPort?.postMessage({ type: 'error', error: (error as Error).message });
  }
}

run();