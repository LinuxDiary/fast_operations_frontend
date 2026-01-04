import { ref } from 'vue';
import { ElMessage } from 'element-plus';

// 服务器类型枚举
export enum ServerType {
  SERVER = 'server',
  CLOUD_HOST = 'host',
  K8S = 'k8s',
}

// 服务器信息接口
export interface ServerInfo {
  id: string;
  name: string;
  ip?: string;
  host?: string;
  port?: number;
  sshport?: number;
  username?: string;
  instance_id?: string;
  instance?: {
    PublicIpAddress?: string;
    PrivateIpAddress?: string;
  };
}

// 批量命令数据接口
export interface BatchCommandData {
  servers: ServerInfo[];
  command: string;
}

// K8s Shell 参数
export interface K8sShellParams {
  clusterId: string;
  namespace: string;
  podName: string;
  containerName?: string;
}

// 用于存储已打开的shell窗口（仅在web环境下使用）
const openedShellWindows = ref<Map<string, Window>>(new Map());

/**
 * Shell管理器类
 */
export class ShellManager {
  private serverType: ServerType;

  constructor(serverType: ServerType) {
    this.serverType = serverType;
  }

  /**
   * 打开单个服务器的Shell
   */
  handleShell(server: ServerInfo | any) {
    // 检测是否在Electron环境
    // if (isElectron) {
    // Electron环境：使用Electron API创建新窗口
    this.openShellInElectronWindow(server);
    // } else {
    //   // Web环境：使用新窗口和窗口间通信
    //   this.openShellInBrowserWindow(server);
    // }
  }

  /**
   * 批量发送命令
   */
  async handleSendCommand(data: BatchCommandData) {
    console.log('批量发送命令:', data);

    const entityName = this.serverType === ServerType.SERVER ? '服务器' : '云主机';

    if (!data.servers || data.servers.length === 0) {
      ElMessage.warning(`请先选择要发送命令的${entityName}`);
      return;
    }

    if (!data.command || !data.command.trim()) {
      ElMessage.warning('请输入要发送的命令');
      return;
    }

    try {
      // const isElectron =
      //   this.serverType === ServerType.SERVER ? (window as any).__IS_ELECTRON__ : !!(window as any).electronAPI;

      // if (isElectron) {
      // Electron环境：为每个服务器打开独立窗口
      await this.handleElectronBatchCommand(data);
      // } else {
      //   // Web环境：打开统一窗口，批量插入tab
      //   await this.handleWebBatchCommand(data);
      // }
    } catch (error) {
      console.error('批量发送命令时出错:', error);
      ElMessage.error('批量发送命令失败，请重试');
    }
  }

  /**
   * 在Electron新窗口中打开Shell
   */
  private openShellInElectronWindow(server: ServerInfo) {
    if ((window as any).electronAPI && (window as any).electronAPI.openShellWindow) {
      const serverId = this.getServerId(server);
      const serverName = server.name;
      const { host, port } = this.getConnectionInfo(server);

      // 提取instance_id、ssh_user和username参数
      const instanceId = (server as any).instance_id || '';
      const sshUser = (server as any).ssh_user || '';
      const username = server.username || '';
      const cloud_host_id = server.id || '';

      console.log('Shell管理器接收到的server数据:', server);
      console.log('提取的instanceId:', instanceId);
      console.log('提取的sshUser:', sshUser);
      console.log('提取的username:', username);

      // 监听窗口聚焦事件
      const handleWindowFocused = (data: { serverId: string; serverName: string }) => {
        if (data.serverId === serverId) {
          // 移除监听器
          if ((window as any).electronAPI.removeShellWindowFocusedListener) {
            (window as any).electronAPI.removeShellWindowFocusedListener();
          }
        }
      };

      // 添加监听器
      if ((window as any).electronAPI.onShellWindowFocused) {
        (window as any).electronAPI.onShellWindowFocused(handleWindowFocused);
      }

      // 构建URL参数，包含instance_id、ssh_user和username
      const urlParams = new URLSearchParams({
        serverId,
        serverName,
        host,
        port: port.toString(),
        ...(instanceId && { instance_id: instanceId }),
        ...(sshUser && { ssh_user: sshUser }),
        ...(username && { username: username }),
        ...(cloud_host_id && { cloud_host_id: cloud_host_id }),
      });

      // 使用Electron API创建新窗口或聚焦现有窗口
      (window as any).electronAPI.openShellWindow({
        serverId,
        serverName,
        host,
        port,
        url: `#/shell?${urlParams.toString()}`,
      });
    } else {
      ElMessage.error('Electron API不可用，请更新应用版本');
    }
  }

  /**
   * 在浏览器新窗口中打开Shell（支持多tab）
   */
  private openShellInBrowserWindow(server: ServerInfo | any) {
    const shellWindowKey = 'shell_main_window';
    let shellWindow = openedShellWindows.value.get(shellWindowKey) as any;

    // 检查窗口是否还存在
    if (shellWindow && shellWindow.closed) {
      openedShellWindows.value.delete(shellWindowKey);
      shellWindow = null;
    }

    if (!shellWindow) {
      const serverId = this.getServerId(server);
      const serverName = server.name;
      const { host, port } = this.getConnectionInfo(server);

      // 将完整的server数据编码为URL参数
      const serverDataParam = encodeURIComponent(JSON.stringify(server));

      // 创建新的shell窗口，传递完整的server数据
      const shellUrl = `#/shell?mode=multi&serverId=${serverId}&serverName=${encodeURIComponent(serverName)}&host=${host}&port=${port}&serverData=${serverDataParam}`;
      shellWindow = window.open(shellUrl, shellWindowKey, 'width=1200,height=800,resizable=yes,scrollbars=yes');

      if (shellWindow) {
        openedShellWindows.value.set(shellWindowKey, shellWindow);
        shellWindow.focus();

        // 监听窗口关闭事件
        const checkClosed = setInterval(() => {
          if (shellWindow!.closed) {
            openedShellWindows.value.delete(shellWindowKey);
            clearInterval(checkClosed);
          }
        }, 1000);
      } else {
        ElMessage.error('无法打开新窗口，请检查浏览器弹窗设置');
        return;
      }
    } else {
      // 窗口已存在，通过postMessage发送新tab信息
      const serverId = this.getServerId(server);
      const serverName = server.name;
      const { host, port } = this.getConnectionInfo(server);

      shellWindow.focus();
      shellWindow.postMessage(
        {
          type: 'ADD_SHELL_TAB',
          data: {
            id: serverId,
            name: serverName,
            host,
            port,
            serverData: server, // 传递完整的server数据
          },
        },
        '*'
      );
    }
  }

  /**
   * Electron环境下的批量命令处理
   */
  private async handleElectronBatchCommand(data: BatchCommandData) {
    console.log('Electron环境：批量打开新窗口');

    const entityName = this.serverType === ServerType.SERVER ? '服务器' : '云主机';

    // 命令执行结果统计
    const commandResults = ref({
      total: data.servers.length,
      completed: 0,
      success: 0,
      failed: 0,
    });

    // 监听窗口聚焦事件
    const handleWindowFocused = (focusData: { serverId: string; serverName: string }) => {
      const server = data.servers.find(s => this.getServerId(s) === focusData.serverId);
      if (server) {
        ElMessage.success(`已聚焦到现有的SSH终端: ${focusData.serverName}`);
      }
    };

    // 监听命令执行结果
    const handleCommandResult = (resultData: { serverId: string; success: boolean; error?: string }) => {
      const server = data.servers.find(s => this.getServerId(s) === resultData.serverId);
      commandResults.value.completed++;

      if (resultData.success) {
        commandResults.value.success++;
        console.log(`✓ 命令已成功发送到${entityName} ${server?.name || resultData.serverId}`);
      } else {
        commandResults.value.failed++;
        console.error(`✗ ${entityName} ${server?.name || resultData.serverId} 命令执行失败:`, resultData.error);
      }

      // 检查是否所有命令都已完成
      if (commandResults.value.completed === commandResults.value.total) {
        const { success, failed } = commandResults.value;
        if (success > 0 && failed === 0) {
          ElMessage.success(`命令已成功发送到 ${success} 台${entityName}`);
        } else if (success > 0 && failed > 0) {
          ElMessage.warning(`命令发送完成：成功 ${success} 台，失败 ${failed} 台`);
        } else {
          ElMessage.error(`命令发送失败，请检查${entityName}连接状态`);
        }
      }
    };

    if ((window as any).electronAPI.onShellWindowFocused) {
      (window as any).electronAPI.onShellWindowFocused(handleWindowFocused);
    }

    // 监听命令执行结果（需要先移除之前的监听器）
    if ((window as any).electronAPI.removeCommandListener) {
      (window as any).electronAPI.removeCommandListener();
    }

    // 添加新的监听器
    window.addEventListener('command-execution-result', (event: any) => {
      handleCommandResult(event.detail);
    });

    // 为每个服务器打开独立的Electron窗口
    data.servers.forEach(server => {
      const serverId = this.getServerId(server);
      const serverName = server.name;
      const { host, port } = this.getConnectionInfo(server);

      (window as any).electronAPI.openShellWindow({
        serverId,
        serverName,
        host,
        port,
        command: data.command, // 传递要执行的命令
        url: `#/shell?serverId=${serverId}&serverName=${encodeURIComponent(serverName)}&host=${host}&port=${port}`,
      });
    });

    ElMessage.success(`已为 ${data.servers.length} 台${entityName}打开独立窗口并发送命令`);
  }

  /**
   * Web环境下的批量命令处理
   */
  private async handleWebBatchCommand(data: BatchCommandData) {
    console.log('Web环境：打开统一窗口，批量插入tab');

    const entityName = this.serverType === ServerType.SERVER ? '服务器' : '云主机';
    const shellWindowKey = 'shell_main_window';
    let shellWindow = openedShellWindows.value.get(shellWindowKey) as any;

    // 检查窗口是否还存在
    if (shellWindow && shellWindow.closed) {
      openedShellWindows.value.delete(shellWindowKey);
      shellWindow = null;
    }

    // 统一的消息处理函数
    const handleShellWindowMessage = (event: MessageEvent) => {
      console.log('收到shell窗口消息', event);
      if (event.source !== shellWindow) return;

      switch (event.data.type) {
        case 'SHELL_WINDOW_READY':
          // 第一个窗口准备完成，开始添加其他tab
          console.log('Shell窗口已准备完成，开始添加其他tab');
          addRemainingTabs();
          break;

        case 'TAB_CONNECTION_READY':
          // 某个tab连接已建立，发送命令
          const { serverId } = event.data;
          console.log(data, event.data);
          if (data.servers.find(find => this.getServerId(find) === serverId)) {
            console.log(`${entityName} ${serverId} 连接已建立，发送命令${data.command}`);
            shellWindow.postMessage(
              {
                type: 'SEND_COMMAND_TO_TAB',
                data: {
                  serverId,
                  command: data.command,
                },
              },
              '*'
            );
          }
          break;

        case 'COMMAND_EXECUTION_RESULT':
          // 命令执行结果
          const { serverId: resultServerId, success, error } = event.data;
          const server = data.servers.find(s => this.getServerId(s) === resultServerId);
          if (success) {
            console.log(`✓ 命令已成功发送到${entityName} ${server?.name || resultServerId}`);
          } else {
            console.error(`✗ ${entityName} ${server?.name || resultServerId} 命令执行失败:`, error);
          }
          break;
      }
    };

    // 添加剩余的tab
    const addRemainingTabs = () => {
      data.servers.slice(1).forEach((server, index) => {
        setTimeout(() => {
          const serverId = this.getServerId(server);
          const { host, port } = this.getConnectionInfo(server);
          shellWindow.postMessage(
            {
              type: 'ADD_SHELL_TAB',
              data: {
                id: serverId,
                name: server.name,
                host,
                port,
              },
            },
            '*'
          );
        }, index * 100); // 间隔100ms添加，避免并发问题
      });
    };

    if (!shellWindow) {
      // 创建新的shell窗口
      const firstServer = data.servers[0];
      const firstServerId = this.getServerId(firstServer);
      const { host, port } = this.getConnectionInfo(firstServer);
      const shellUrl = `#/shell?mode=multi&serverId=${firstServerId}&serverName=${encodeURIComponent(firstServer.name)}&host=${host}&port=${port}`;

      shellWindow = window.open(shellUrl, shellWindowKey, 'width=1200,height=800,resizable=yes,scrollbars=yes');

      if (!shellWindow) {
        ElMessage.error('无法打开新窗口，请检查浏览器弹窗设置');
        return;
      }

      openedShellWindows.value.set(shellWindowKey, shellWindow);
      shellWindow.focus();

      // 监听窗口关闭事件
      const checkClosed = setInterval(() => {
        if (shellWindow!.closed) {
          openedShellWindows.value.delete(shellWindowKey);
          clearInterval(checkClosed);
          // 移除消息监听
          window.removeEventListener('message', handleShellWindowMessage);
        }
      }, 1000);
      window.removeEventListener('message', handleShellWindowMessage);
      // 添加消息监听器
      window.addEventListener('message', handleShellWindowMessage);

      // 为第一个服务器发送命令（当连接建立后）
      shellWindow.postMessage(
        {
          type: 'SET_INITIAL_COMMAND',
          data: {
            command: data.command,
          },
        },
        '*'
      );

      ElMessage.success(`已打开统一窗口，将为 ${data.servers.length} 台${entityName}创建tab页并执行命令`);
    } else {
      // 复用现有窗口，为所有服务器添加tab
      shellWindow.focus();

      // 先移除之前的监听器，避免重复监听
      window.removeEventListener('message', handleShellWindowMessage);
      // 重新添加监听器
      window.addEventListener('message', handleShellWindowMessage);

      // 为所有服务器添加tab并发送命令
      data.servers.forEach((server, index) => {
        setTimeout(() => {
          const serverId = this.getServerId(server);
          const { host, port } = this.getConnectionInfo(server);
          shellWindow.postMessage(
            {
              type: 'ADD_SHELL_TAB',
              data: {
                id: serverId,
                name: server.name,
                host,
                port,
                command: data.command, // 直接传递命令
              },
            },
            '*'
          );
        }, index * 100);
      });

      ElMessage.success(`已为 ${data.servers.length} 台${entityName}添加tab页并执行命令`);
    }
  }

  /**
   * 获取服务器ID
   */
  private getServerId(server: ServerInfo): string {
    if (this.serverType === ServerType.SERVER) {
      return `server_${server.id}`;
    } else if (this.serverType === ServerType.CLOUD_HOST) {
      return `host_${server.instance_id || server.id}`;
    } else {
      // K8s：由调用方保证传入的 id 已包含 k8s_ 前缀
      return String(server.id || '');
    }
  }

  /**
   * 获取连接信息
   */
  private getConnectionInfo(server: ServerInfo): { host: string; port: number } {
    if (this.serverType === ServerType.SERVER) {
      return {
        host: server.ip || server.host || '',
        port: server.sshport || server.port || 22,
      };
    } else if (this.serverType === ServerType.CLOUD_HOST) {
      return {
        host: server.instance?.PublicIpAddress || server.instance?.PrivateIpAddress || server.host || '',
        port: 22,
      };
    } else {
      return {
        host: 'k8s',
        port: 0,
      };
    }
  }
}

/**
 * 创建服务器Shell管理器
 */
export function createServerShellManager() {
  return new ShellManager(ServerType.SERVER);
}

/**
 * 创建云主机Shell管理器
 */
export function createCloudHostShellManager() {
  return new ShellManager(ServerType.CLOUD_HOST);
}

/**
 * 创建 K8s Shell 管理器
 * 通过 /k8s socket namespace 连接（由 TerminalShell 判定并使用）
 */
export function createK8sShellManager() {
  return {
    handlePodShell: (params: K8sShellParams) => {
      if (!(window as any).electronAPI?.openShellWindow) {
        ElMessage.error('Electron API不可用，请更新应用版本');
        return;
      }
      const clusterId = String(params.clusterId || '').trim();
      const namespace = String(params.namespace || '').trim();
      const podName = String(params.podName || '').trim();
      const containerName = String(params.containerName || '').trim();
      if (!clusterId || !namespace || !podName) {
        ElMessage.warning('缺少必要参数：clusterId / namespace / podName');
        return;
      }

      const serverId = `k8s_${clusterId}__${namespace}__${podName}${containerName ? `__${containerName}` : ''}`;
      const serverName = containerName ? `${namespace}/${podName} (${containerName})` : `${namespace}/${podName}`;

      const urlParams = new URLSearchParams({
        serverId,
        serverName,
        host: 'k8s',
        port: '0',
        type: 'k8s',
        clusterId,
        namespace,
        podName,
        containerName,
      });

      (window as any).electronAPI.openShellWindow({
        serverId,
        serverName,
        host: 'k8s',
        port: 0,
        url: `#/shell?${urlParams.toString()}`,
      });
    },
  };
}
