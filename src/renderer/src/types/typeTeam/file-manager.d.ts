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

  /** Cloud host instance identifier used by EC2 operations */
  type InstanceId = number | string;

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

  /** EC2 read file request payload */
  interface Ec2ReadFileRequest {
    instanceId: InstanceId;
    filePath: string;
  }

  /** EC2 write file request payload */
  interface Ec2WriteFileRequest {
    instanceId: InstanceId;
    filePath: string;
    content: string;
    overwrite?: boolean;
  }

  /** Delete paths request payload for server */
  interface DeletePathsRequest {
    host_id: HostId;
    paths: string[];
    recursive?: boolean;
  }

  /** Delete paths request payload for cloud host */
  interface Ec2DeletePathsRequest {
    instanceId: InstanceId;
    paths: string[];
    recursive?: boolean;
  }

  /** Make paths request payload (create file or directory on server) */
  interface MkPathsRequest {
    host_id: HostId;
    remotePath: string;
    dir: boolean;
  }

  /** EC2 make paths request payload (create file or directory on cloud host) */
  interface Ec2MkPathsRequest {
    instanceId: InstanceId;
    remotePath: string;
    dir?: boolean;
  }

  /** Rename file or directory request payload (server) */
  interface RenameRequest {
    host_id: HostId;
    oldPath: string;
    newPath: string;
  }

  /** Rename file or directory request payload (cloud host) */
  interface Ec2RenameRequest {
    instanceId: InstanceId;
    oldPath: string;
    newPath: string;
  }

  /** Byte array payload returned by readFile */
  type ByteArray = number[];
}

export { FileManagerTypes }; // ensure this file is treated as a module
