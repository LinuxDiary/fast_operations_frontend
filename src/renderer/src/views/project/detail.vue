<template>
  <div class="table-warp">
    <div class="tabel-top">
      <el-card style="width: 100%">
        <div class="top-content">
          <div class="top-left">
            <!-- <div class="workflow-runs" v-loading="initWorkLoading">
              <template v-if="workflowRuns.length > 0">
                <div v-for="run in workflowRuns" :key="run.runId" class="run-card">
                  <div class="run-header">
                    <div class="left">
                      <el-icon class="status" :class="wfStatusClass(run.status)">
                        <component :is="wfStatusIcon(run.status)" />
                      </el-icon>
                      <el-link @click="handleWorkflowClick(run)" underline="always" type="primary">
                        <span class="run-title">名称：{{ run.runName }}</span>
                      </el-link>
                      <el-tag size="small">{{ run.status }}</el-tag>
                    </div>
                    <div class="right">
                      <span class="meta">创建：{{ formatTime(run.createdAt) }}</span>
                      <span class="meta">更新：{{ formatTime(run.updatedAt) }}</span>
                      <span class="meta">完成：{{ run.completedSteps }}/{{ run.totalSteps }}</span>
                      <span class="meta error">失败：{{ run.failedSteps }}</span>
                    </div>
                  </div>
                  <div class="steps-flow">
                    <template v-for="(step, sidx) in run.steps" :key="step.stepId">
                      <div class="flow-node">
                        <div class="node-header">
                          {{ step.stepName }}
                        </div>

                        <div class="node-content">
                          <el-icon class="status" :class="wfStatusClass(step.status)">
                            <component :is="wfStatusIcon(step.status)" />
                          </el-icon>
                          <span class="node-label">{{ step.stepId }}</span>
                          <el-tooltip v-if="step.error" :content="`错误：${step.error}`" placement="top">
                            <el-icon class="action"><Warning /></el-icon>
                          </el-tooltip>
                        </div>
                      </div>
                      <div v-if="sidx < run.steps.length - 1" class="flow-connector"></div>
                    </template>
                  </div>
                </div>
              </template>
              <el-empty v-else description="暂无运行任务" />
            </div> -->
          </div>
          <div class="top-right">
            <!-- <el-button type="primary" @click="() => initWorkflowRuns(true)" icon="refresh">刷新工作流</el-button> -->
            <el-button type="primary" @click="handleLogClick" icon="document">执行日志</el-button>
            <!-- <el-form-item label="当前正在执行任务："></el-form-item> -->
            <el-button type="primary" icon="scaleToOriginal" @click="openIpDialog">查看绑定IP</el-button>
          </div>
        </div>
      </el-card>
    </div>
    <div class="tabel-bottom">
      <el-card>
        <template #header>
          <div style="display: flex; justify-content: space-between; align-items: center">
            <span>项目参数配置</span>
            <el-button type="primary" size="small" :loading="submitLoading" @click="handleConfirmParams"
              >保存</el-button
            >
          </div>
        </template>
        <fieldGruop ref="filedGruopRef" v-model="fieldGroups" />
      </el-card>
      <el-card header="项目执行按钮">
        <el-container style="height: 100%">
          <el-aside width="300px" v-loading="loadingButtion">
            <p>
              分组列表
              <!-- <el-button style="margin-left: 8px" size="small" type="warning" @click="handleButtonClick('all')"
                >执行项目所有任务</el-button
              > -->
            </p>
            <el-menu class="project-menu" active-text-color="#000" :default-active="currentMenuIndex">
              <el-menu-item
                @click="handleMenuSelect(item, index)"
                v-for="(item, index) in formData.script_groups"
                :key="index"
                :index="index"
              >
                <div class="menu-item">
                  <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
                </div>
              </el-menu-item>
            </el-menu>
          </el-aside>
          <el-main style="padding: 16px; border-left: 1px solid #eee" @click="poppverId = ''">
            <template v-if="rightGroup">
              <p>
                指令<el-button style="margin-left: 8px" size="" type="primary" @click="handleButtonClick('group')"
                  >执行分组所有脚本</el-button
                >
              </p>
              <template v-for="item in buttonList" :key="item.id">
                <el-popover width="500" :visible="poppverId === item.index">
                  <template #default>
                    <el-form label-width="90px" class="item-form">
                      <el-form-item label="脚本">
                        <SelectScript style="width: 100%" v-model="item.script_id" placeholder="选择脚本" disabled />
                      </el-form-item>
                      <el-form-item label="名称">
                        {{ item.name || '-' }}
                      </el-form-item>
                      <el-form-item label="备注">
                        {{ item.remark || '-' }}
                      </el-form-item>
                      <el-form-item label="运行环境" prop="run_env">
                        <template #label>
                          <div class="label-box">
                            运行环境
                            <el-tooltip
                              content="如果选择本地执行，如果该分组选择了线上执行，则以分组的配置为准"
                              placement="top"
                            >
                              <el-icon>
                                <Warning />
                              </el-icon>
                            </el-tooltip>
                          </div>
                        </template>
                        {{ item.run_env == 1 ? '本地执行/继承分组配置' : '线上执行' }}
                      </el-form-item>
                      <hostCheckBox
                        :hosts="formData.hosts"
                        v-if="item.run_env === 2"
                        :cloudHosts="formData.cloud_hosts"
                        v-model:checkedHosts="item.hosts"
                        v-model:checkedCloudHosts="item.cloud_hosts"
                        disabled
                      />
                      <el-form-item label="脚本类型" v-if="item.script_type">
                        {{ item.script_type }}
                      </el-form-item>
                      <el-form-item label="标签" v-if="item.tags && item.tags.length > 0">
                        <el-tag v-for="tag in item.tags" :key="tag" style="margin-right: 8px">{{ tag }}</el-tag>
                      </el-form-item>

                      <el-form-item label="描述" v-if="item.description">
                        <div class="description-text">{{ item.description }}</div>
                      </el-form-item>
                      <el-form-item
                        label="参数"
                        v-if="item.script_entity.form_str && item.script_entity.form_str !== '{}'"
                      >
                        <anylysisScript
                          :typeObj="TypeParser.parseType(item.script_entity.form_str)"
                          v-model="item.params"
                          style="width: 100%"
                          disabled
                        />
                      </el-form-item>
                    </el-form>
                  </template>
                  <template #reference>
                    <el-button-group style="margin-bottom: 12px; margin-left: 12px">
                      <el-button
                        :loading="loadingButtion === item.id"
                        size="large"
                        plain
                        @click="handleButtonClick('script', item)"
                      >
                        {{ item.name || item.remark || item.script_entity.name }}
                        <hostCheckBox
                          displayMode
                          :hosts="formData.hosts"
                          :cloudHosts="formData.cloud_hosts"
                          :checkedHosts="
                            item.hosts.length > 0 && item.cloud_hosts.length > 0 ? item.hosts : rightGroup.hosts
                          "
                          :checkedCloudHosts="
                            item.cloud_hosts.length > 0 && item.hosts.length > 0
                              ? item.cloud_hosts
                              : rightGroup.cloud_hosts
                          "
                        />
                      </el-button>

                      <el-button icon="edit" size="large" @click="handleEditClick(item)"></el-button>
                      <el-button icon="view" size="large" @click.stop="handleViewClick(item)"></el-button>
                    </el-button-group>
                  </template>
                </el-popover>
              </template>
            </template>
            <el-empty v-else description="请选择分组"></el-empty>
          </el-main>
        </el-container>
      </el-card>
    </div>
  </div>

  <!-- 实时日志抽屉 -->
  <!-- <LogDrawer /> -->
  <IpBindingsDialog
    v-model="ipDialogVisible"
    :server-ids="Array.isArray(formData.hosts) ? formData.hosts : []"
    :cloud-host-ids="Array.isArray(formData.cloud_hosts) ? formData.cloud_hosts : []"
  />
</template>
<script setup lang="ts">
import { getCommandLogs, getServerList, project, runProject, workflows } from '@/api';
import { dayjs, ElMessage, ElMessageBox } from 'element-plus';
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { useRoute } from 'vue-router';
// import LogDrawer from '@/components/logDrawer/index.vue'
import { useLogStore } from '@/stores/log';
import { useWindowManagerStore } from '@/stores/windowManager';
import TypeParser from '@/components/fast-form/utils/analysis';
import SelectScript from '@/components/selectScript/index.vue';
import hostCheckBox from '@/views/templateManagement/components/hostCheckBox/index.vue';
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
import { windowCommunication } from '@/utils/windowCommunication';
import fieldGruop from '@renderer/views/project/components/fieldGruop.vue';
import IpBindingsDialog from '@renderer/views/project/components/IpBindingsDialog.vue';
import type { Param } from '@/types/indexApi';
const fieldGroups = ref<any>([]);
// 定义Props
interface Props {
  projectId?: string;
  windowId?: string;
}

const props = withDefaults(defineProps<Props>(), {
  projectId: '',
  windowId: '',
});
const handleViewClick = item => {
  console.log(item);
  if (poppverId.value === item.script_id) {
    poppverId.value = '';
  } else {
    poppverId.value = item.index;
  }
};
const handleEditClick = item => {
  console.log(rightGroup.value, item);
  try {
    windowManagerStore.openDetailWindow({
      windowId: `project-create-${formData.value.id}`,
      title: `${formData.value.name}-修改项目`,
      component: 'project-create',
      params: {
        id: formData.value.id,
        isProject: true,
        groupId: rightGroup.value._uuid,
        scriptId: item.script_id,
      },
    });
  } catch (error) {
    console.error('打开详情窗口异常:', error);
    ElMessage.error('打开详情窗口异常');
  }
};
const poppverId = ref('');
const ipDialogVisible = ref(false);
const openIpDialog = (): void => {
  ipDialogVisible.value = true;
};
// 定义Emits
interface Emits {
  (e: 'send-message', message: any): void;
}

const emit = defineEmits<Emits>();

const route = useRoute();

// 初始化log store
const logStore = useLogStore();
const windowManagerStore = useWindowManagerStore();

const formData = ref<any>({});
const drawer = ref(false);
const filedGruopRef = useTemplateRef('filedGruopRef');
type WorkflowRun = Param.workflowsSearchRunsResp['runs'][number];
type WorkflowStep = WorkflowRun['steps'][number];
const workflowRuns = ref<ReadonlyArray<WorkflowRun>>([]);
const statusIcon = (s: string): string => {
  const v = String(s).toLowerCase();
  if (v === 'success') return 'CircleCheckFilled';
  if (v === 'running') return 'Loading';
  if (v === 'failed') return 'CircleCloseFilled';
  if (v === 'pending') return 'Clock';
  if (v === 'cancelled') return 'CloseBold';
  if (v === 'skipped') return 'Minus';
  return 'Minus';
};
const statusClass = (s: string): string => {
  const v = String(s).toLowerCase();
  if (v === 'success') return 'success';
  if (v === 'running') return 'running';
  if (v === 'failed') return 'error';
  if (v === 'pending') return 'pending';
  if (v === 'cancelled') return 'cancelled';
  if (v === 'skipped') return 'skipped';
  return 'cancelled';
};
const wfStatusIcon = (s: WorkflowStep['status'] | WorkflowRun['status']): string => statusIcon(String(s));
const wfStatusClass = (s: WorkflowStep['status'] | WorkflowRun['status']): string => statusClass(String(s));
// 获取项目ID的函数
const getProjectId = (): string => {
  // 优先使用props中的projectId
  if (props.projectId) {
    return props.projectId;
  }
  // 其次从URL参数获取
  if (route.query.id) {
    return route.query.id as string;
  }
  return '';
};
const project_id = ref('');
// 初始化项目详情
const initProjectDetail = async () => {
  project_id.value = getProjectId();
  if (!project_id.value) {
    ElMessage.error('项目ID不能为空');
    return;
  }

  try {
    const res = await project.detail(project_id.value);
    formData.value = res;
    // formData.value.config=convertToPageFormat(res.config)
    if (res.script_groups && res.script_groups.length > 0) {
      rightGroup.value = res.script_groups[0];
      currentMenuIndex.value = 0;
    }
    filedGruopRef.value?.initFieldGroups(res.params);
    // 注释掉工作流逻辑
    // await initWorkflowRuns();
    // startWorkflowPoll();

    // initFieldGroups();

    // getLogList();
  } catch (error) {
    console.error('获取项目详情失败:', error);
    ElMessage.error('获取项目详情失败');
  }
};
const initWorkLoading = ref(false);
const initWorkflowRuns = async (showLoading = false) => {
  if (!project_id.value) {
    ElMessage.error('项目ID不能为空');
    return;
  }

  try {
    if (showLoading) initWorkLoading.value = true;
    const runsResp = await workflows.searchRuns({
      projectId: Number(project_id.value),
    });
    workflowRuns.value = runsResp?.runs ?? [];
    console.log('workflow runs', runsResp);
  } catch (error) {
    console.error('获取工作流运行记录失败:', error);
    ElMessage.error('获取工作流运行记录失败');
  } finally {
    if (showLoading) initWorkLoading.value = false;
  }
};
// 轮询工作流：使用 setTimeout，每次完成后再计划下一次
const workflowPollTimer = ref<number | null>(null);
const startWorkflowPoll = () => {
  if (workflowPollTimer.value !== null) {
    clearTimeout(workflowPollTimer.value);
    workflowPollTimer.value = null;
  }
  workflowPollTimer.value = window.setTimeout(async () => {
    await initWorkflowRuns();
    startWorkflowPoll();
  }, 3000);
};
const stopWorkflowPoll = () => {
  if (workflowPollTimer.value !== null) {
    clearTimeout(workflowPollTimer.value);
    workflowPollTimer.value = null;
  }
};
const handleWorkflowClick = (run: WorkflowRun) => {
  console.log('点击了运行:', run);
  // 切换到当前日志标签页
  logStore.switchToLog(run.runId);
  // 打开日志独立窗口
  windowManagerStore.openDetailWindow({
    windowId: `log-window`,
    component: 'log-window',
    title: `操作日志 - ${run.runName}`,
    params: {
      logId: run.runId,
    },
  });
  setTimeout(() => {
    logStore.switchToLog(run.runId);
  }, 200);
  // 这里可以添加点击运行后的逻辑，比如展开详情、滚动到位置等
};
const submitLoading = ref(false);
const handleConfirmParams = async () => {
  if (submitLoading.value) return;
  const id = Number(formData.value?.id);
  if (!id) {
    ElMessage.error('项目ID缺失');
    return;
  }
  const raw = filedGruopRef.value?.getBackendFormat() ?? [];
  if (raw.length === 0) {
    ElMessage.warning('请配置项目参数');
    return;
  }
  try {
    submitLoading.value = true;

    const params: Param.projectParam[] = raw.map(
      (item: {
        param_key: string;
        param_value: unknown;
        param_group: string;
        description?: string;
        param_type?: string;
        security_level: string;
        sort: number;
      }) => ({
        param_key: item.param_key,
        param_value: typeof item.param_value === 'string' ? item.param_value : JSON.stringify(item.param_value),
        param_group: item.param_group,
        description: typeof item.description === 'string' ? item.description : undefined,
        param_type: item.param_type,
        security_level: item.security_level,
        sort: item.sort,
      })
    );
    await project.setProjectParams({ project_id: id, params });
    ElMessage.success('参数已保存');
    await initProjectDetail();
    windowCommunication.sendOperationComplete(`project-create-${id}`, 'project-save', true, {
      operation: 'update',
    });
  } catch (error) {
    ElMessage.error('保存失败');
  } finally {
    submitLoading.value = false;
  }
};

// // 兼容原有的open方法
// const open = async (row: any) => {
//   rightGroup.value = undefined;
//   hostId.value = [];
//   logList.value = [];
//   fileList.value = [];
//   currentButton.value = {};
//   drawer.value = true;

//   // 初始化Socket连接
//   logStore.initSocket();

//   const res = await project.detail(row.id);
//   formData.value = { ...res, config: convertToPageFormat(res.params) };
//   if (res.script_groups && res.script_groups.length > 0) {
//     rightGroup.value = res.script_groups[0];
//     currentMenuIndex.value = 0;
//   }

//   // getLogList();
// };
/**
 * 处理来自日志窗口的消息
 */
const handleLogWindowMessage = (message: any) => {
  console.log('主窗口收到日志窗口消息:', message);

  switch (message.type) {
    case 'DELETE_LOG':
      if (message.data?.log_id) {
        // 删除指定日志
        logStore.removeLog(message.data.log_id);
      }
      break;

    case 'CLEAR_ALL_LOGS':
      // 清空所有日志
      logStore.clearAllLogs();
      break;
  }
};

/**
 * 处理历史日志数据请求
 */
const handleLogHistoryRequest = async (data: { logId: string }) => {
  console.log('收到历史日志数据请求:', data);

  try {
    // 从store加载历史数据
    const historyLogs = await logStore.loadHistoryFromDatabase();

    // 如果指定了logId，只返回该日志的数据
    let responseData = historyLogs;
    if (data.logId) {
      const targetLog = historyLogs.find(log => log.log_id === data.logId);
      responseData = targetLog ? [targetLog] : [];
    }

    // 发送响应给主进程
    if (window.electronAPI) {
      window.electronAPI.sendLogHistoryResponse({
        requestId: data.logId,
        logs: responseData,
      });
    }

    console.log('已发送历史日志数据响应:', responseData.length, '条记录');
  } catch (error) {
    console.error('处理历史日志请求失败:', error);

    // 发送空响应
    if (window.electronAPI) {
      window.electronAPI.sendLogHistoryResponse({
        requestId: data.logId,
        logs: [],
      });
    }
  }
};
let unsubscribeOperationComplete: (() => void) | null = null;
const getCloseCallBack = () => {
  // 监听脚本操作完成事件
  unsubscribeOperationComplete = windowCommunication.onOperationComplete((operation, success, data) => {
    console.log('收到消息', operation, success, data);
    if (operation === 'project-save' && success) {
      ElMessage.success('项目已更新');
      initProjectDetail();
      // getData(); // 刷新项目列表
    }
  });
};
// 在独立窗口模式下，组件挂载时自动初始化
onMounted(() => {
  getHostList();
  getCloseCallBack();
  // 如果是在独立窗口中（有projectId或URL参数），则自动初始化
  if (props.projectId || route.query.id) {
    drawer.value = true;
    initProjectDetail();
    // 初始化Socket连接
    logStore.initSocket();
  }

  // 设置窗口间通信监听
  if (window.electronAPI) {
    // 监听来自详情窗口的消息
    window.electronAPI.onDetailWindowMessage(handleLogWindowMessage);

    // 监听历史日志数据请求
    window.electronAPI.onLoadLogHistoryRequest(handleLogHistoryRequest);

    console.log('已设置主窗口通信监听');
  }
});

// 组件卸载时清理
onUnmounted(() => {
  console.log('项目详情组件卸载');

  if (unsubscribeOperationComplete) {
    unsubscribeOperationComplete();
  }

  // 移除窗口间通信监听
  if (window.electronAPI) {
    window.electronAPI.removeDetailWindowMessageListener();
    window.electronAPI.removeLogHistoryListeners();
    console.log('已移除主窗口通信监听');
  }

  // 断开日志store连接
  logStore.disconnect();
  // 停止工作流轮询
  stopWorkflowPoll();
});
const buttonList = computed(() => {
  if (rightGroup.value) {
    return rightGroup.value.scripts?.map((script: any) => ({
      ...script,
      run_env: script.hosts?.length === 0 && script.cloud_hosts?.length === 0 ? 1 : 2,
    }));
  } else {
    return [];
  }
});

const hostId = ref<any>([]);
const loadingButtion = ref<any>(false);
const handleButtonClick = async (type: string, item?: any) => {
  // return
  // if (!hostId.value) {
  //     ElMessage.error('请选择关联服务器')
  //     return
  // }
  if (type === 'all') {
    ElMessageBox.confirm('确定执行项目所有任务吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(async () => {
      loadingButtion.value = true;
      const params = {
        id: formData.value.id,
      };
      // currentButton.value = item
      runProjectLog(params, formData.value.name);
    });
  } else if (type === 'group') {
    ElMessageBox.confirm('确定执行任务组所有任务吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(async () => {
      loadingButtion.value = true;

      const params = {
        id: formData.value.id,
        group_uuid: rightGroup.value._uuid,
      };
      currentButton.value = item;
      if (!rightGroup.value._uuid) {
        await ElMessageBox.confirm('分组的uuid为空，继续执行会执行项目所有任务，是否继续', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        });
      }
      runProjectLog(params, '分组（' + rightGroup.value.name + '）');
    });
  } else {
    loadingButtion.value = true;
    const params = {
      // button_id: item.id,
      group_uuid: rightGroup.value._uuid,
      id: formData.value.id,
      script_uuid: item._uuid,
      // host_id: hostId.value[0],
    };
    currentButton.value = item;
    if (!rightGroup.value._uuid) {
      await ElMessageBox.confirm('分组的uuid为空，继续执行会默认执行项目所有任务，是否继续', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      });
    }
    if (!item._uuid) {
      await ElMessageBox.confirm('脚本的uuid为空，继续执行会默认执行分组所有任务，是否继续', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      });
    }
    runProjectLog(params, item.name || item.script_entity.name);
  }
};
const runProjectLog = async (params: any, name: any) => {
  try {
    const result = await runProject(params);
    console.log(result);
    // 如果返回了log_id，则添加到log store并打开日志抽屉
    if (result && result.runId) {
      // 确保Socket连接已建立
      logStore.initSocket();

      // 如果是在独立窗口中，发送消息给主窗口
      if (props.windowId && window.electronAPI) {
        emit('send-message', {
          type: 'open-log',
          data: {
            runId: result.runId,
            buttonInfo: {
              name: name,
              id: params.id,
            },
          },
        });
        ElMessage.success('执行成功，日志将在主窗口显示');
        // 刷新日志列表
        // getLogList();
        return;
      }

      // 添加日志监听，传递按钮信息
      const buttonInfo = {
        name: name,
        id: params.id,
      };
      const success = logStore.addLog(result.runId, buttonInfo);
      if (success) {
        // 切换到当前日志标签页
        logStore.switchToLog(result.runId);

        // 打开日志独立窗口
        windowManagerStore.openDetailWindow({
          windowId: `log-window`,
          component: 'log-window',
          title: `操作日志 - ${name}`,
          params: {
            logId: result.runId,
          },
        });
        setTimeout(() => {
          logStore.switchToLog(result.runId);
        }, 200);

        ElMessage.success('执行成功，日志窗口已打开');
      } else {
        ElMessage.warning('执行成功，但日志连接失败');
      }
      await initWorkflowRuns();
    } else {
      ElMessage.success('执行成功');
    }

    // 刷新日志列表
    // getLogList();
  } catch (error) {
    console.error('执行失败:', error);
    ElMessage.error('执行失败');
  } finally {
    loadingButtion.value = false;
  }
};

import { useClipboard } from '@vueuse/core';

const { copy } = useClipboard({ legacy: true }); // 复制
// import {useCopy}
const handleCopyClick = (item: string) => {
  copy(item);
  ElMessage.success('复制成功');
};

const currentButton = ref<any>({});

const hostList = ref<any>([]);
const getHostList = async () => {
  const res = await getServerList({ tags: [], all: false });
  hostList.value = res.list;
};

const query = ref({
  page: 1,
  size: 10,
  total: 0,
});
const logList = ref<any>([]);
const getLogList = async () => {
  loading.value = true;
  const res = await getCommandLogs({
    page: query.value.page,
    size: query.value.size,
    button_id: currentButton.value.id,
    project_id: formData.value.id,
  });
  query.value.page = res.page;
  query.value.size = res.size;
  query.value.total = res.total;
  logList.value = res.data;
  loading.value = false;
};

const formatTime = (time: string | number): string => {
  if (time === null || time === undefined) return '';
  if (typeof time === 'number') {
    const d = dayjs(time);
    return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : String(time);
  }
  const s = String(time).trim();
  if (!s || s === '0') return '';
  const d = s.includes('T') ? dayjs(s) : dayjs(Number(s));
  return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : s;
};

const rowDetail = ref<any>({});
const dialogVisible = ref(false);
const loading = ref(false);
const currentRow = ref<any>({});

const currentMenuIndex = ref();
const handleMenuSelect = (item: any, index: any) => {
  poppverId.value = '';
  rightGroup.value = item;
  currentMenuIndex.value = index;
};
const rightGroup = ref<any>({});
const fileList = ref<any>([]);

const handleLogClick = async () => {
  // 使用新的详情窗口
  try {
    const result = await windowManagerStore.openDetailWindow({
      windowId: `project-logs-${formData.value.id}`,
      title: `日志列表 - ${formData.value.name}`,
      component: 'project-logs',
      params: {
        id: formData.value.id,
      },
    });

    if (result.success) {
      console.log('详情窗口打开成功');
    } else {
      console.error('详情窗口打开失败:', result.error);
      ElMessage.error('打开详情窗口失败');
    }
  } catch (error) {
    console.error('打开详情窗口异常:', error);
    ElMessage.error('打开详情窗口异常');
  }
};
</script>

<style scoped lang="scss">
.pipeline-flow {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.workflow-runs {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-right: 12px;
}

.run-card {
  border: 1px solid #ebeef5;
  border-radius: 10px;
  padding: 10px 12px;
  background: #fff;
}

.run-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.run-header .left {
  .el-tag {
    margin-bottom: 0;
  }
  display: flex;
  align-items: center;
  gap: 8px;
}
.run-header .right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.run-header .meta {
  font-size: 12px;
  color: #606266;
}
.run-header .meta.error {
  color: #f56c6c;
}

.steps-flow {
  display: flex;
  align-items: center;
  gap: 12px;
}

.flow-node {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
}

.node-header {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.node-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.node-label {
  font-size: 13px;
  color: #606266;
}

.status.success {
  color: #67c23a;
}
.status.running {
  color: #409eff;
  animation: spin 1s linear infinite;
}
.status.error {
  color: #f56c6c;
}
.status.pending,
.status.skipped,
.status.cancelled {
  color: #909399;
}

.action {
  color: #909399;
  border: 1px solid #dcdfe6;
  border-radius: 50%;
  padding: 4px;
  cursor: pointer;
}

.flow-connector {
  width: 40px;
  height: 2px;
  background: #dcdfe6;
  border-radius: 2px;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
<style lang="scss">
.stdout-pre {
  white-space: pre-wrap;
  height: 200px;
  overflow: auto;
}

.table-warp {
  // display: flex;
  width: 100%;
  // flex-direction: column;
  height: 100%;
  .tabel-top {
    width: 100%;
    // height: calc(50vh - 60px);
    .top-content {
      display: flex;
    }
    .top-left {
      // flex: 1;
      // height: calc(50vh - 100px);
      overflow: auto;
    }
    .top-right {
      max-width: 50%;
      display: flex;
      flex-direction: row;
      gap: 20px;
      padding-left: 10px;
      .el-button {
        width: 100%;
        margin: 0;
      }
    }
  }

  .tabel-bottom {
    height: 80%;
    display: flex;
    gap: 20px;
    width: 100%;
    margin-top: 20px;
    .el-card {
      flex: 1;
    }
    .el-card__body {
      height: calc(100% - 94px);
      overflow: auto;
    }

    .fields-container {
      width: 100%;

      .custom-fields-groups {
        .group-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          // padding: 12px;
          padding-left: 12px;
          background-color: #f8f9fa;
          border-radius: 6px;

          .group-title {
            font-weight: 500;
            color: #303133;
          }
        }

        .field-groups-list {
          .field-group-item {
            margin-bottom: 20px;
            border: 1px solid #e4e7ed;
            border-radius: 8px;
            overflow: hidden;

            .field-group-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 12px 16px;
              background-color: #f5f7fa;
              border-bottom: 1px solid #e4e7ed;

              .collapse-group-icon {
                flex-shrink: 0;
                cursor: pointer;
                color: #606266;
                font-size: 16px;
                margin-right: 8px;
                transition: all 0.3s;

                &:hover {
                  color: #409eff;
                  transform: scale(1.1);
                }
              }

              .group-name-display {
                display: flex;
                align-items: center;
                flex: 1;
                margin-right: 12px;

                .group-name-text {
                  font-weight: 500;
                  color: #303133;
                  margin-right: 7px;
                  // min-width: 60px;
                }

                .edit-group-icon {
                  flex-shrink: 0;
                  cursor: pointer;
                  color: #1abf8a;
                  font-size: 16px;
                  transition: color 0.3s;

                  &:hover {
                    color: #66b1ff;
                  }
                }
              }

              .group-name-edit {
                display: flex;
                align-items: center;
                flex: 1;
                margin-right: 12px;
                gap: 8px;

                .group-name-input {
                  flex: 1;
                }

                .confirm-group-btn,
                .cancel-group-btn {
                  flex-shrink: 0;
                }
              }

              .remove-group-btn {
                flex-shrink: 0;
              }
            }

            .field-group-content {
              padding: 16px;
              background-color: #ffffff;
              transition: all 0.3s ease;
              overflow: hidden;
            }
          }
        }

        .empty-groups {
          text-align: center;
          padding: 40px 20px;
        }
      }
    }
  }
}
.log-content {
  height: calc(100vh - 220px);
  overflow: auto;
}
.header-flex {
  display: flex;
  justify-content: space-between;
}

.project-menu {
  margin-top: 10px;

  .el-menu-item {
    border-left: 2px solid transparent;

    &.is-active {
      background-color: rgba(3, 191, 138, 0.1);
      border-left: 2px solid #03bf8a;
      // --el-menu-bg-color: #ffffff !important;
      // color: #409eff !important;
      // margin-left: 54px;
      // margin-right: 10px;
      // padding-left: 16px;
      // border-radius: 8px;
    }

    &:hover {
      // background-color: rgba($color: #fff, $alpha: 0.5) !important;
    }
  }
}

.menu-item {
  display: flex;
  // flex-direction: column;
  justify-content: space-between;
  // line-height: 20px;
  width: 100%;

  .menu-item-title {
    font-size: 16px;
    width: 230px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    // color: #000000;
  }

  .menu-item-tools {
    color: var(--el-color-primary);

    &-delete {
      color: #ff4d4f;
    }
  }
}
</style>
