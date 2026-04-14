/**
 * 项目链接弹窗表单类型定义
 */
export interface ProjectLinkForm {
  /** 导入方式：release=导入项目发布，repo=导入仓库 */
  importMode: 'release' | 'repo';
  /** GitLab 仓库域名（公共字段） */
  gitlabUrl: string;
  /** 客户端标识（公共字段） */
  clientId: string;
  /** release 模式：同步根路径 */
  syncRootPath: string;
  /** repo 模式：完整仓库地址 */
  gitlabRepo: string;
  /** repo 模式：分支，默认 main */
  gitlabBranch: string;
  /** repo 模式：仓库内路径，默认 / */
  gitlabPath: string;
  /** repo 模式：存储到资源空间的路径 */
  resourcePath: string;
  /** 是否记住账号 */
  remember: boolean;
}
