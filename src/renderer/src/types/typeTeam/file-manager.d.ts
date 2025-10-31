// Types for FileManager editing and server file operations
// Electron renderer environment types only.

declare namespace FileManagerTypes {
  /** File item from listFiles API */
  interface FileItem {
    name: string;
    type: string; // 'd' (directory) or '-' (file)
    size: number;
    modifyTime: number;
    accessTime: number;
    rights: {
      user: string;
      group: string;
      other: string;
    };
    owner: number;
    group: number;
    longname: string;
  }

  /** Host identifier used by server-side file operations */
  type HostId = number | string;

  /** Read file request payload */
  interface ReadFileRequest {
    host_id: HostId;
    filePath: string;
  }

  /** Write file request payload */
  interface WriteFileRequest {
    host_id: HostId;
    filePath: string;
    content: string;
    overwrite?: boolean;
  }

  /** Create path or file request payload */
  interface MkPathsRequest {
    host_id: HostId;
    remotePath: string;
    /** true for directory, false for file */
    dir: boolean;
  }

  /** Byte array payload returned by readFile */
  type ByteArray = number[];
}

export { FileManagerTypes }; // ensure this file is treated as a module
