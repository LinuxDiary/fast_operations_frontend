/**
 * 终端快捷键类型与配置
 */
import type { Socket } from 'socket.io-client';
import type { Terminal } from 'xterm';

/** 支持的终端快捷键 */
type TerminalKey = 'Home' | 'End' | 'PageUp' | 'PageDown' | 'Delete';

/** 快捷键到转义序列的映射 */
interface KeySequenceMap {
  Home: string;
  End: string;
  PageUp: string;
  PageDown: string;
  Delete: string;
}

/** 绑定快捷键处理的入参 */
interface AttachKeyHandlerOptions {
  terminal: Terminal;
  getSocket: () => Socket | null;
  isConnected: () => boolean;
  keyMap?: Partial<KeySequenceMap>;
}

export { TerminalKey, KeySequenceMap, AttachKeyHandlerOptions };