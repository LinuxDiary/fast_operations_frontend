import type { Terminal } from 'xterm';
import type { Socket } from 'socket.io-client';
import type { AttachKeyHandlerOptions, KeySequenceMap, TerminalKey } from '@/typs/terminal-keys';

const DEFAULT_KEY_MAP: KeySequenceMap = {
  Home: '\x1b[H',
  End: '\x1b[F',
  // 将 Delete 默认映射为 ASCII DEL 0x7F，避免被当作 "~" 字符
  Delete: '\x7F',
  // 在 Vim 中：Ctrl+B 上翻页；Ctrl+F 下翻页
  PageUp: '\x02', // Ctrl+B
  PageDown: '\x06', // Ctrl+F
};

/**
 * 为 xterm 终端绑定 Home/End/PageUp/PageDown/Delete 快捷键，并向后端转发
 * 在 vim 等全屏程序中，避免 xterm 默认的滚动行为，将按键转换为 ANSI 序列发送。
 */
export function attachTerminalNavigationKeys(options: AttachKeyHandlerOptions): void {
  const { terminal, getSocket, isConnected, keyMap } = options;
  const map: KeySequenceMap = { ...DEFAULT_KEY_MAP, ...(keyMap || {}) } as KeySequenceMap;

  const handler = (event: KeyboardEvent): boolean => {
    // 仅处理 keydown，避免重复触发
    if (event.type !== 'keydown') return true;

    const key = event.key as TerminalKey;

    // 仅在无修饰键时处理，保留 Ctrl/Alt/Meta 的系统行为
    if (event.ctrlKey || event.altKey || event.metaKey) return true;

    // 非目标按键直接放行
    if (!(key in map)) return true;

    // SSH 已连接时，转发到后端
    if (isConnected()) {
      const socket: Socket | null = getSocket();
      if (socket) {
        const seq = map[key];
        socket.emit('ssh_input', seq);
        event.preventDefault();
        event.stopPropagation();
        return false; // 阻止 xterm 默认滚动或本地处理
      }
    }

    // 未连接时交由默认处理（或外部本地处理逻辑）
    return true;
  };

  terminal.attachCustomKeyEventHandler(handler);
}