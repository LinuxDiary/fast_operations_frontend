export namespace UploaderTypes {
  export interface UploadOptions {
    abortController?: AbortController;
    onProgress?: (loaded: number, total: number, speed: number) => void;
  }
}