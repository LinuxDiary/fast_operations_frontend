import { useUserStore } from '@/stores/user';
import { routeInterceptor } from '@/utils/routeInterceptor';
import type { UploaderTypes } from '@/types/upload.d.ts';

const FILE_SIZE_THRESHOLD = 50 * 1024 * 1024; // 50MB

// 组装URL（附带查询参数）
const buildUploadURL = (
  isServer: boolean,
  path: string,
  ids: { hostId?: string; instanceId?: string }
): string => {
  const baseURL = routeInterceptor.getBaseURL();
  const url = isServer ? `${baseURL}/host/uploadFiles` : `${baseURL}/ec2instance/ec2instance/uploadFiles`;
  return url;
};

// 流式上传（XMLHttpRequest，支持进度与取消）
export const uploadFileWithProgressToEc2 = async (
  file: File,
  path: string,
  isServer: boolean,
  ids: { hostId?: string; instanceId?: string },
  options?: UploaderTypes.UploadOptions
): Promise<unknown> => {
  return new Promise((resolve, reject) => {
    const store = useUserStore();
    const xhr = new XMLHttpRequest();
    const uploadURL = buildUploadURL(isServer, path, ids);

    let lastTime = Date.now();
    let lastLoaded = 0;

    // 进度监听
    xhr.upload.addEventListener('progress', event => {
      if (event.lengthComputable && options?.onProgress) {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastTime;
        const loadedDiff = event.loaded - lastLoaded;
        const speed = timeDiff > 0 ? (loadedDiff / timeDiff) * 1000 : 0;
        options.onProgress(event.loaded, event.total, speed);
        lastLoaded = event.loaded;
        lastTime = currentTime;
      }
    });

    // 完成
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText);
          resolve(result);
        } catch {
          resolve(xhr.responseText);
        }
      } else {
        reject(new Error(`上传失败: ${xhr.status} ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('网络错误'));
    });

    xhr.addEventListener('abort', () => {
      const error = new Error('上传已取消');
      (error as Error).name = 'AbortError';
      reject(error);
    });

    // 取消支持
    if (options?.abortController) {
      options.abortController.signal.addEventListener('abort', () => {
        xhr.abort();
      });
    }

    xhr.open('POST', uploadURL, true);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('Authorization', store.token);
    xhr.setRequestHeader('X-Filename', encodeURIComponent(file.name));
    xhr.setRequestHeader('X-Filesize', String(file.size));
    // 后端期望完整文件路径（目录+文件名），避免仅目录导致拼接错误
    const fullPath = path.endsWith('/') ? `${path}${file.name}` : `${path}/${file.name}`;
    xhr.setRequestHeader('X-Filepath', encodeURIComponent(fullPath));
    xhr.setRequestHeader('X-Mimetype', file.type || 'application/octet-stream');
    if (isServer && ids.hostId) xhr.setRequestHeader('X-Host-Id', ids.hostId);
    if (!isServer && ids.instanceId) xhr.setRequestHeader('X-Instance-Id', ids.instanceId);
    xhr.setRequestHeader('X-Overwrite', 'true');

    // 发送二进制
    xhr.send(file);
  });
};

// FormData上传（XMLHttpRequest，支持进度与取消）
export const uploadFormDataWithProgressToEc2 = async (
  formData: FormData,
  path: string,
  isServer: boolean,
  ids: { hostId?: string; instanceId?: string },
  options?: UploaderTypes.UploadOptions
): Promise<unknown> => {
  return new Promise((resolve, reject) => {
    const store = useUserStore();
    const xhr = new XMLHttpRequest();
    const uploadURL = buildUploadURL(isServer, path, ids);

    let lastTime = Date.now();
    let lastLoaded = 0;
    const total = (formData.get('file') as File)?.size || 0;

    // 进度监听
    xhr.upload.addEventListener('progress', event => {
      if (event.lengthComputable && options?.onProgress) {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastTime;
        const loadedDiff = event.loaded - lastLoaded;
        const speed = timeDiff > 0 ? (loadedDiff / timeDiff) * 1000 : 0;
        options.onProgress(event.loaded, total || event.total, speed);
        lastLoaded = event.loaded;
        lastTime = currentTime;
      }
    });

    // 完成
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText);
          resolve(result);
        } catch {
          resolve(xhr.responseText);
        }
      } else {
        reject(new Error(`上传失败: ${xhr.status} ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('网络错误'));
    });

    xhr.addEventListener('abort', () => {
      const error = new Error('上传已取消');
      (error as Error).name = 'AbortError';
      reject(error);
    });

    // 取消支持
    if (options?.abortController) {
      options.abortController.signal.addEventListener('abort', () => {
        xhr.abort();
      });
    }

    xhr.open('POST', uploadURL, true);
    xhr.setRequestHeader('Authorization', store.token);
    // 附加非文件字段到FormData，符合后端接口约定
    if (isServer && ids.hostId) {
      formData.append('host_id', ids.hostId);
    } else if (!isServer && ids.instanceId) {
      formData.append('instanceId', ids.instanceId);
    }
    formData.append('path', path);
    formData.append('overwrite', 'true');
    // Content-Type 让浏览器自动设置（包含multipart边界）
    xhr.send(formData);
  });
};

// 工具方法：将 ReadableStream 转换为 File
export const readableStreamToFile = async (
  stream: ReadableStream,
  fileName: string,
  mimeType: string
): Promise<File> => {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let done = false;
  while (!done) {
    const { value, done: readerDone } = await reader.read();
    done = readerDone;
    if (value) chunks.push(value);
  }
  const blob = new Blob(chunks, { type: mimeType });
  return new File([blob], fileName, { type: mimeType });
};

export const shouldUseStreamUpload = (size: number): boolean => size >= FILE_SIZE_THRESHOLD;