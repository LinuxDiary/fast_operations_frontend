// 扩展SSH2类型声明
import { ClientChannel } from 'ssh2';

declare module 'ssh2' {
  interface Client {
    shellStream?: ClientChannel | null;
  }
}
