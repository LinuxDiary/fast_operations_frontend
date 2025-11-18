/**
 * 项目链接弹窗表单类型定义
 */
export interface ProjectLinkForm {
  /** GitLab 仓库地址 */
  gitlabUrl: string;
  /** 客户端标识 */
  clientId: string;
  /** 同步根路径 */
  syncRootPath: string;
  /** 是否记住账号 */
  remember: boolean;
}
