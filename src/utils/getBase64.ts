import { compress } from './paste.ts';

export const getBase64 = (file: File) => {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = function () {
      const result = reader.result;
      let img = new Image() as HTMLImageElement;
      img.onload = function () {
        let compressedDataUrl = compress(img, file.type, 90, true);
        let url = compress(img, file.type, 90, false);
        resolve({
          data: file,
          compressedDataUrl,
          url,
          type: 'image',
        });
      };
      if (typeof result === 'string') {
        img.src = result;
      }
    };
    reader.onerror = function (error) {
      reject(error);
    };
  });
};
