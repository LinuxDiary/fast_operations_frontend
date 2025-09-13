/**
 * 窗口通信管理器
 * 用于管理Electron窗口间的消息传递
 */

export interface WindowMessage {
  type: string;
  data?: any;
  timestamp?: number;
  source?: string;
}

export interface WindowCommunicationOptions {
  windowId?: string;
  timeout?: number;
}

class WindowCommunicationManager {
  private messageHandlers: Map<string, Array<(message: WindowMessage) => void>> = new Map();
  private windowId: string;
  private pendingRequests: Map<string, { resolve: Function; reject: Function; timeout: NodeJS.Timeout }> = new Map();

  constructor(windowId?: string) {
    this.windowId = windowId || `window-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.initializeMessageListener();
  }

  /**
   * 初始化消息监听器
   */
  private initializeMessageListener() {
    if (window.electronAPI) {
      window.electronAPI.onDetailWindowMessage((message: WindowMessage) => {
        this.handleIncomingMessage(message);
      });
    }
  }

  /**
   * 处理接收到的消息
   */
  private handleIncomingMessage(message: WindowMessage) {
    const handlers = this.messageHandlers.get(message.type);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(message);
        } catch (error) {
          console.error('消息处理器执行失败:', error);
        }
      });
    }

    // 处理请求-响应模式
    if (message.type.endsWith('_response')) {
      const requestId = message.data?.requestId;
      if (requestId && this.pendingRequests.has(requestId)) {
        const { resolve, timeout } = this.pendingRequests.get(requestId)!;
        clearTimeout(timeout);
        this.pendingRequests.delete(requestId);
        resolve(message.data?.result);
      }
    }
  }

  /**
   * 发送消息到指定窗口
   */
  sendMessage(targetWindowId: string, message: WindowMessage): void {
    if (!window.electronAPI) {
      console.warn('Electron API 不可用，无法发送消息');
      return;
    }

    const messageWithMeta: WindowMessage = {
      ...message,
      timestamp: Date.now(),
      source: this.windowId
    };

    window.electronAPI.sendDetailWindowMessage({
      targetWindowId,
      message: messageWithMeta
    });
  }

  /**
   * 发送消息到主窗口
   */
  sendToMainWindow(message: WindowMessage): void {
    this.sendMessage('main', message);
  }

  /**
   * 发送请求并等待响应
   */
  async sendRequest<T = any>(targetWindowId: string, message: WindowMessage, timeout = 5000): Promise<T> {
    const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    return new Promise((resolve, reject) => {
      const timeoutHandle = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new Error('请求超时'));
      }, timeout);

      this.pendingRequests.set(requestId, { resolve, reject, timeout: timeoutHandle });

      this.sendMessage(targetWindowId, {
        ...message,
        data: {
          ...message.data,
          requestId,
          expectResponse: true
        }
      });
    });
  }

  /**
   * 发送响应消息
   */
  sendResponse(targetWindowId: string, requestId: string, result: any): void {
    this.sendMessage(targetWindowId, {
      type: `${requestId}_response`,
      data: {
        requestId,
        result
      }
    });
  }

  /**
   * 监听特定类型的消息
   */
  onMessage(messageType: string, handler: (message: WindowMessage) => void): () => void {
    if (!this.messageHandlers.has(messageType)) {
      this.messageHandlers.set(messageType, []);
    }
    
    this.messageHandlers.get(messageType)!.push(handler);

    // 返回取消监听的函数
    return () => {
      const handlers = this.messageHandlers.get(messageType);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index > -1) {
          handlers.splice(index, 1);
        }
      }
    };
  }

  /**
   * 移除所有消息监听器
   */
  removeAllListeners(): void {
    this.messageHandlers.clear();
    // 清理待处理的请求
    this.pendingRequests.forEach(({ timeout }) => clearTimeout(timeout));
    this.pendingRequests.clear();
  }

  /**
   * 获取当前窗口ID
   */
  getWindowId(): string {
    return this.windowId;
  }
}

// 创建全局实例
let globalWindowCommunication: WindowCommunicationManager | null = null;

/**
 * 获取窗口通信管理器实例
 */
export function useWindowCommunication(windowId?: string): WindowCommunicationManager {
  if (!globalWindowCommunication) {
    globalWindowCommunication = new WindowCommunicationManager(windowId);
  }
  return globalWindowCommunication;
}

/**
 * 窗口通信工具函数
 */
export const windowCommunication = {
  /**
   * 发送刷新列表消息
   */
  sendRefreshList(targetWindowId: string, listType: string) {
    const comm = useWindowCommunication();
    comm.sendMessage(targetWindowId, {
      type: 'refresh-list',
      data: { listType }
    });
  },

  /**
   * 发送数据更新消息
   */
  sendDataUpdate(targetWindowId: string, dataType: string, data: any) {
    const comm = useWindowCommunication();
    comm.sendMessage(targetWindowId, {
      type: 'data-update',
      data: { dataType, data }
    });
  },

  /**
   * 发送操作完成消息
   */
  sendOperationComplete(targetWindowId: string, operation: string, success: boolean, data?: any) {
    const comm = useWindowCommunication();
    comm.sendMessage(targetWindowId, {
      type: 'operation-complete',
      data: { operation, success, data }
    });
  },

  /**
   * 监听刷新列表消息
   */
  onRefreshList(handler: (listType: string) => void): () => void {
    const comm = useWindowCommunication();
    return comm.onMessage('refresh-list', (message) => {
      handler(message.data?.listType);
    });
  },

  /**
   * 监听数据更新消息
   */
  onDataUpdate(handler: (dataType: string, data: any) => void): () => void {
    const comm = useWindowCommunication();
    return comm.onMessage('data-update', (message) => {
      handler(message.data?.dataType, message.data?.data);
    });
  },

  /**
   * 监听操作完成消息
   */
  onOperationComplete(handler: (operation: string, success: boolean, data?: any) => void): () => void {
    const comm = useWindowCommunication();
    return comm.onMessage('operation-complete', (message) => {
      const { operation, success, data } = message.data || {};
      handler(operation, success, data);
    });
  }
};

export default WindowCommunicationManager;