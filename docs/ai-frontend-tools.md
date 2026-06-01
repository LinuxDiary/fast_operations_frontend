# 前端 AI 工具说明

本文档说明 Fast Operations 前端可由 AI 执行的本地工具。前端工具只控制界面、窗口、AI 面板、刷新和设置，不直接调用业务数据 API。

## 执行边界

- 前端工具：页面跳转、打开详情窗口、打开创建窗口、打开日志/下载窗口、控制 AI 面板、切换调试模式、发送前端刷新事件、查看和切换前端 API 线路。
- 后端工具：查询项目、主机、镜像、安全组等数据，以及创建、修改、删除、部署、构建、推送镜像等数据层操作。
- 混合场景：先用后端工具处理数据，再用前端工具跳转或刷新页面。

## 页面导航

| 工具 | 用途 | 参数 |
| --- | --- | --- |
| `frontend_navigate_page` | 按页面路径或组件 key 跳转 | `path`、`componentKey` |
| `frontend_open_home` | 打开首页 | 无 |
| `frontend_open_project_manage` | 打开项目管理 | 无 |
| `frontend_open_project_v2_manage` | 打开项目管理 v2 | 无 |
| `frontend_open_cloud_build` | 打开云打包/云端构建页面 | 无 |
| `frontend_open_quick_deploy` | 打开快速部署 | 无 |
| `frontend_open_cloud_host` | 打开云主机管理 | 无 |
| `frontend_open_security_group` | 打开安全组管理 | 无 |
| `frontend_open_registry_management` | 打开镜像仓库 | 无 |
| `frontend_open_script_manage` | 打开脚本管理 | 无 |
| `frontend_open_task_manage` | 打开脚本任务管理 | 无 |
| `frontend_open_audit_log` | 打开审计日志 | 无 |
| `frontend_open_log_manage` | 打开日志管理 | 无 |

## 详情窗口

| 工具 | 用途 | 参数 |
| --- | --- | --- |
| `frontend_open_detail_window` | 打开指定组件详情窗口 | `component`、`windowId`、`title`、`params` |
| `frontend_open_project_create_window` | 打开创建项目窗口 | `params` |
| `frontend_open_project_v2_create_window` | 打开项目 v2 创建窗口 | `params` |
| `frontend_open_script_create_window` | 只打开脚本创建窗口，不创建脚本数据；新建脚本应调用后端 `create_script` | `params` |
| `frontend_open_script_edit_window` | 打开脚本编辑窗口 | `id`、`params` |
| `frontend_open_cloud_host_create_window` | 打开云主机创建窗口 | `params` |
| `frontend_open_quick_deploy_create_window` | 打开快速部署创建窗口 | `params` |
| `frontend_open_log_window` | 打开日志窗口 | `params` |
| `frontend_open_download_window` | 打开下载窗口 | `params` |
| `frontend_reopen_recent_window` | 重新打开最近窗口 | `index` |
| `frontend_focus_or_open_component_window` | 复用指定窗口或打开组件窗口 | `component`、`windowId`、`title`、`params` |

## AI 面板

| 工具 | 用途 | 参数 |
| --- | --- | --- |
| `frontend_open_ai_panel` | 打开 AI 面板 | 无 |
| `frontend_close_ai_panel` | 关闭 AI 面板 | 无 |
| `frontend_new_ai_conversation` | 新建 AI 会话 | 无 |
| `frontend_switch_ai_conversation` | 切换 AI 会话 | `id` |
| `frontend_delete_ai_conversation` | 删除 AI 会话 | `id` |
| `frontend_set_ai_debug_mode` | 开启或关闭调试模式 | `enabled` |
| `frontend_cancel_ai_execution` | 中止当前 AI 执行 | 无 |

## 通信、刷新和线路

| 工具 | 用途 | 参数 |
| --- | --- | --- |
| `frontend_refresh_component` | 通知指定组件刷新列表 | `operation`、`targetWindowId`、`data` |
| `frontend_send_operation_complete` | 广播操作完成事件 | `targetWindowId`、`operation`、`success`、`data` |
| `frontend_list_routes` | 查看前端 API 线路 | 无 |
| `frontend_switch_route` | 切换前端 API 线路 | `routeId` |
| `frontend_open_settings` | 打开设置入口提示 | `tab` |
