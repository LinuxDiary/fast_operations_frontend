// 定义粘贴函数
import { ElMessage } from 'element-plus';

export const onPaste = (event: ClipboardEvent) => {
  // 剪贴板没数据，则直接返回
  if (!event.clipboardData || !event.clipboardData.items) {
    return;
  }
  return new Promise((resovle, reject) => {
    for (let i = 0, len = event.clipboardData?.items.length as number; i < len; i++) {
      const item = event.clipboardData?.items[i] as DataTransferItem;
      if (item.kind === 'file') {
        const file = item.getAsFile() as File;
        if (item.type.match('^image/')) {
          // 处理图片
          handleImage(file, (data: string) => {
            resovle(data);
          });
        } else {
          // 其他文件直接返回
          resovle({
            data: file,
            type: 'file',
          });
        }
      } else if (item.kind === 'text') {
        let str = event.clipboardData?.getData('text');
        resovle({
          data: str,
          type: 'string',
        });
      } else {
        ElMessage.error(item.kind + '类型暂不支持');
        reject('不支持粘贴该类型');
      }
    }
  });
};

function handleImage(file: File, callback: any, maxWidth = 200) {
  if (!file || !/(?:png|jpg|jpeg|gif)/i.test(file.type)) {
    ElMessage.warning('图片格式不支持,支持png|jpg|jpeg|gif格式');
    return;
  }
  const reader = new FileReader();
  reader.onload = function () {
    const result = this.result as string;
    let img = new Image() as HTMLImageElement;
    img.onload = function () {
      let compressedDataUrl = compress(img, file.type, maxWidth, true);
      let url = compress(img, file.type, maxWidth, false);
      callback({
        data: file,
        compressedDataUrl,
        url,
        type: 'image',
      });
    };
    img.src = result;
  };
  reader.readAsDataURL(file);
}

export const compress = (img: HTMLImageElement, type: string, maxHeight: number, flag: boolean) => {
  let canvas = document.createElement('canvas') as HTMLCanvasElement;
  let ctx2 = canvas.getContext('2d') as CanvasRenderingContext2D;

  let ratio = img.width / img.height;
  let width = img.width,
    height = img.height;
  // 根据flag判断是否压缩图片
  if (flag) {
    // 压缩后的图片展示在输入框
    height = maxHeight;
    width = maxHeight * ratio; // 维持图片宽高比
  }
  canvas.width = width;
  canvas.height = height;

  ctx2.fillStyle = '#fff';
  ctx2.fillRect(0, 0, canvas.width, canvas.height);
  ctx2.drawImage(img, 0, 0, width, height);

  let base64Data = canvas.toDataURL(type, 0.75);

  if (type === 'image/gif') {
    let regx = /(?<=data:image).*?(?=;base64)/; // 正则表示时在用于replace时，根据浏览器的不同，有的需要为字符串
    base64Data = base64Data.replace(regx, '/gif');
  }
  return base64Data;
};
