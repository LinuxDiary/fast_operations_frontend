import { getTaskList } from '@/api';

// 导入系统图标组件
import AmazonIcon from '@/components/svgIcon/amazon.vue';
// import CentosIcon from '@/components/svgIcon/centos.vue';
import DebianIcon from '@/components/svgIcon/debian.vue';
import RedhatIcon from '@/components/svgIcon/redhat.vue';
import SuseLinuxIcon from '@/components/svgIcon/suse linux.vue';
import MacosIcon from '@/components/svgIcon/macos.vue';
import UbuntuIcon from '@/components/svgIcon/ubuntu.vue';
import WindowsIcon from '@/components/svgIcon/windows.vue';
import { BaseListBusiness } from '../base/base';

// import AmazonIcon from '@/components/svgIcon/amazon.vue';
// import DebianIcon from '@/components/svgIcon/debian.vue';
// import MacosIcon from '@/components/svgIcon/macos.vue';
// import RedhatIcon from '@/components/svgIcon/redhat.vue';
// import SuseLinuxIcon from '@/components/svgIcon/suse linux.vue';
// import UbuntuIcon from '@/components/svgIcon/ubuntu.vue';
// import WindowsIcon from '@/components/svgIcon/windows.vue';
/**
 * 客户端数据接口
 */
export interface ClientData {
  id: string;
  hostname: string;
  ip: string;
  os: string;
  cpu: number;
  memory: number;
  cpuCores: number;
  disk: number;
  remark?: string;
}

/**
 * 云打包业务类
 */
export class CloudBuild  extends BaseListBusiness{
  // 数据属性
  public listData: ClientData[] = [];
  public loading = false;
  public searchName = '';
  public showTaskList = false;
  public selectedClient: ClientData | null = null;
  public activeItem: ClientData | null = null;

  /**
   * 计算过滤后的客户端列表
   */
  public get filteredClients(): ClientData[] {
    if (!this.searchName.trim()) {
      return this.listData;
    }
    return this.listData.filter(client =>
      client.hostname?.toLowerCase().includes(this.searchName.toLowerCase())
    );
  }

  /**
   * 获取客户端列表
   */
  public async getList(): Promise<void> {
    this.tableLoading = true;
    try {
      const res = await getTaskList();
      this.listData = res || [];
    } catch (error) {
      console.error('获取客户端列表失败:', error);
    } finally {
      this.tableLoading = false;
    }
  }

  /**
   * 处理客户端点击
   * @param row 客户端数据
   */
  public handleActiveClick(row: ClientData): void {
    this.selectedClient = row;
    this.showTaskList = true;
    this.activeItem = row;
  }

  /**
   * 查看任务列表
   * @param client 客户端数据
   */
  public viewTaskList(client: ClientData): void {
    this.selectedClient = client;
    this.showTaskList = true;
  }

  /**
   * 返回客户端列表
   */
  public backToClientList(): void {
    this.showTaskList = false;
    this.selectedClient = null;
    this.activeItem = null;
  }

  /**
   * 格式化内存显示
   * @param memory 内存值
   * @returns 格式化后的内存字符串
   */
  public formatMemory(memory: any): string {
    if (!memory && memory !== 0) return '-';

    const memoryNum = parseFloat(memory);
    if (isNaN(memoryNum)) return memory;

    // 如果数值大于等于1024，显示为GB，否则显示为MB
    if (memoryNum >= 1024) {
      return `${(memoryNum / 1024).toFixed(1)}GB`;
    } else {
      return `${memoryNum}MB`;
    }
  }

  /**
   * 格式化磁盘显示
   * @param disk 磁盘值
   * @returns 格式化后的磁盘字符串
   */
  public formatDisk(disk: any): string {
    if (!disk && disk !== 0) return '-';

    const diskNum = parseFloat(disk);
    if (isNaN(diskNum)) return disk;

    // 如果数值大于等于1024，显示为TB，否则显示为GB
    if (diskNum >= 1024) {
      return `${(diskNum / 1024).toFixed(1)}TB`;
    } else {
      return `${diskNum}GB`;
    }
  }

  /**
   * 根据系统名称获取对应的图标组件
   * @param systemName 系统名称
   * @returns 图标组件
   */
  public getSystemIcon(systemName: string) {
    if (!systemName) return null;

    const osLower = systemName.toLowerCase();

      if (osLower.includes('ubuntu')) return UbuntuIcon
  if (osLower.includes('debian')) return DebianIcon
  if (osLower.includes('redhat') || osLower.includes('red hat') || osLower.includes('centos') || osLower.includes('rhel')) return RedhatIcon
  if (osLower.includes('suse') || osLower.includes('opensuse')) return SuseLinuxIcon
  if (osLower.includes('windows')) return WindowsIcon
  if (osLower.includes('macos') || osLower.includes('mac os') || osLower.includes('darwin')) return MacosIcon
  if (osLower.includes('amazon') || osLower.includes('aws')) return AmazonIcon
    // 默认返回 null，不显示图标
    return null;
  }

  /**
   * 搜索过滤客户端列表
   * @returns 过滤后的客户端列表
   */
  public getFilteredList(): ClientData[] {
    if (!this.searchName.trim()) {
      return this.listData;
    }

    return this.listData.filter(item =>
      item.hostname.toLowerCase().includes(this.searchName.toLowerCase())
    );
  }

  /**
   * 初始化数据
   */
  public async init(): Promise<void> {
    await this.getList();
  }

  /**
   * 重置状态
   */
  public reset(): void {
    this.showTaskList = false;
    this.selectedClient = null;
    this.activeItem = null;
    this.searchName = '';
  }
}
