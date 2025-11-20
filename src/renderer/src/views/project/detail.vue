<template>
  <div class="table-warp">
    <div class="tabel-top">
      <el-container style="height: 100%">
        <el-aside width="300px" v-loading="loadingButtion">
          <p>
            分组列表
            <el-button style="margin-left: 8px" size="small" type="warning" @click="handleButtonClick('all')"
              >执行项目所有任务</el-button
            >
          </p>
          <el-menu class="project-menu" active-text-color="#000" :default-active="currentMenuIndex">
            <el-menu-item
              @click="handleMenuSelect(item, index)"
              v-for="(item, index) in formData.script_groups"
              :key="index"
              :index="index"
            >
              <!-- {{ item.name }} -->
              <div class="menu-item">
                <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
              </div>
            </el-menu-item>
          </el-menu>
        </el-aside>
        <el-main style="padding: 16px; border-left: 1px solid #eee" @click="poppverId = ''">
          <template v-if="rightGroup">
            <p>
              指令<el-button style="margin-left: 8px" size="small" type="warning" @click="handleButtonClick('group')"
                >执行分组所有脚本</el-button
              >
            </p>
            <template v-for="item in buttonList" :key="item.id">
              <!-- <el-tooltip :content="item.remark" placement="top" v-if="item.remark">
                <el-button
                  :loading="loadingButtion === item.id"
                  size="large"
                  style="margin-bottom: 8px"
                  plain
                  @click="handleButtonClick('script', item)"
                >
                  {{ item.name || item.remark || item.script_entity.name }}
                </el-button>
              </el-tooltip> -->
              <el-popover width="500" :visible="poppverId === item.index">
                <template #default>
                  <el-form label-width="90px" class="item-form">
                    <el-form-item label="脚本">
                      <SelectScript style="width: 100%" v-model="item.script_id" placeholder="选择脚本" disabled />
                    </el-form-item>
                    <el-form-item label="名称">
                      <!-- <el-input v-model="item.name" clearable /> -->
                      {{ item.name || '-' }}
                    </el-form-item>
                    <el-form-item label="备注">
                      <!-- <el-input v-model="item.remark" clearable /> -->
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
                      <!-- {{ item.parameters }} -->
                      <!-- {{ updateParameters(item.parameters, item.form_str) }} -->

                      <anylysisScript
                        :typeObj="TypeParser.parseType(item.script_entity.form_str)"
                        v-model="item.params"
                        style="width: 100%"
                        disabled
                      />
                      <!-- <div>
                  <el-button type="primary">保存并执行</el-button>
                </div> -->
                    </el-form-item>
                  </el-form>
                </template>
                <template #reference>
                  <el-button-group style="margin-bottom: 8px; margin-left: 10px">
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
                        :checkedHosts="item.hosts.length > 0 ? item.hosts : rightGroup.hosts"
                        :checkedCloudHosts="item.cloud_hosts.length > 0 ? item.cloud_hosts : rightGroup.cloud_hosts"
                      />
                    </el-button>

                    <el-button icon="edit" size="large" @click="handleEditClick(item)"></el-button>
                    <el-button icon="view" size="large" @click.stop="handleViewClick(item)"></el-button>
                  </el-button-group>
                </template>
              </el-popover>
              <!-- <div class="script-item">
                {{ item.name || item.remark || item.script_entity.name }}
              </div> -->
            </template>
          </template>
          <el-empty v-else description="请选择分组"></el-empty>
        </el-main>
      </el-container>
    </div>
    <div class="tabel-bottom">
      <el-card style="height: 100%">
        <template #header>
          <div class="header-flex">
            <div>
              <el-tag v-if="currentButton.name">{{ currentButton.name }} </el-tag>日志
            </div>
            <el-button type="primary" size="small" @click="handleRefesh">刷新</el-button>
          </div>
        </template>
        <el-table :data="logList" v-loading="loading" height="100%" @cell-dblclick="handleDetail" show-overflow-tooltip>
          <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
          <el-table-column prop="id" label="ID" fixed="left">
            <template #default="{ row }">
              <el-tag type="primary">{{ row.id }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="script_name" label="脚本名称" show-overflow-tooltip></el-table-column>
          <!-- <el-table-column prop="cmd" label="cmd" show-overflow-tooltip></el-table-column> -->
          <el-table-column prop="start_time" label="开始时间">
            <template #default="{ row }">
              {{ formatTime(row.start_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="end_time" label="结束时间">
            <template #default="{ row }">
              {{ formatTime(row.end_time) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="100" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" plain size="small" @click="handleDetail(row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>
        <!-- 分页器 -->
        <el-pagination
          style="margin-top: 10px"
          v-model:currentPage="query.page"
          v-model:page-size="query.size"
          :total="query.total"
          background
          layout="->,total, sizes, prev, pager, next, jumper"
          :page-sizes="[10, 20, 30, 50]"
          @change="getLogList"
        />
      </el-card>
    </div>
  </div>

  <el-dialog v-model="dialogVisible" title="按钮执行日志" width="900px" align-center>
    <template #header>
      <el-tag v-if="currentButton.name">{{ currentButton.name }} </el-tag> 按钮执行日志详情
    </template>
    <el-descriptions :column="1" :border="true" label-width="100px" style="width: 100%">
      <el-descriptions-item label="cmd">
        <template #label>
          <span>cmd</span>
          <el-button size="small" @click="handleCopyClick(rowDetail.cmd)">复制</el-button>
        </template>
        <!-- {{ rowDetail.cmd || '' }} -->
        <pre style="width: 750px" class="stdout-pre"> {{ rowDetail.cmd }}</pre>
      </el-descriptions-item>
      <el-descriptions-item label="开始时间">
        {{ formatTime(rowDetail.start_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="结束时间">
        {{ formatTime(rowDetail.end_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="更新时间">
        {{ formatTime(rowDetail.update_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="errout">
        <template #label>
          <span>errout</span>
          <el-button size="small" @click="handleCopyClick(rowDetail.errout)">复制</el-button>
        </template>
        <pre style="width: 750px" class="stdout-pre">
        {{ rowDetail.errout }}
      </pre
        >
      </el-descriptions-item>
      <el-descriptions-item label="stdout">
        <template #label>
          <span>stdout</span>
          <el-button size="small" @click="handleCopyClick(rowDetail.stdout)">复制</el-button>
        </template>
        <pre style="width: 750px" class="stdout-pre">
        {{ rowDetail.stdout }}
      </pre
        >
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>

  <!-- 实时日志抽屉 -->
  <!-- <LogDrawer /> -->
</template>
<script setup lang="ts">
import {
  deleteProjectFile,
  getCommandDetail,
  getCommandLogs,
  getProjectFileList,
  getServerList,
  project,
  runProject,
} from '@/api';
import { dayjs, ElMessage, ElMessageBox } from 'element-plus';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute } from 'vue-router';
// import LogDrawer from '@/components/logDrawer/index.vue'
import { useLogStore } from '@/stores/log';
import { useWindowManagerStore } from '@/stores/windowManager';
import TypeParser from '@/components/fast-form/utils/analysis';
import SelectScript from '@/components/selectScript/index.vue';
import hostCheckBox from '@/views/templateManagement/components/hostCheckBox/index.vue';
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
import { windowCommunication } from '@/utils/windowCommunication';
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
  console.log(item)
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

// 初始化项目详情
const initProjectDetail = async () => {
  const projectId = getProjectId();
  if (!projectId) {
    ElMessage.error('项目ID不能为空');
    return;
  }

  try {
    const res = await project.detail(projectId);
    formData.value = res;
    if (res.script_groups && res.script_groups.length > 0) {
      rightGroup.value = res.script_groups[0];
      currentMenuIndex.value = 0;
    }
    getLogList();
  } catch (error) {
    console.error('获取项目详情失败:', error);
    ElMessage.error('获取项目详情失败');
  }
};

// 兼容原有的open方法
const open = async (row: any) => {
  rightGroup.value = undefined;
  hostId.value = [];
  logList.value = [];
  fileList.value = [];
  currentButton.value = {};
  drawer.value = true;

  // 初始化Socket连接
  logStore.initSocket();

  const res = await project.detail(row.id);
  formData.value = res;
  if (res.script_groups && res.script_groups.length > 0) {
    rightGroup.value = res.script_groups[0];
    currentMenuIndex.value = 0;
  }
  getLogList();
};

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
  console.log(item, rightGroup.value);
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
      runProjectLog(params, rightGroup.value.name);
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
        getLogList();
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
        ElMessage.success('执行成功，日志窗口已打开');
      } else {
        ElMessage.warning('执行成功，但日志连接失败');
      }
    } else {
      ElMessage.success('执行成功');
    }

    // 刷新日志列表
    getLogList();
  } catch (error) {
    console.error('执行失败:', error);
    ElMessage.error('执行失败');
  } finally {
    loadingButtion.value = false;
  }
};
/**
 * 处理服务器选择变化 - 实现单选行为
 * 选中新项时取消其他勾选，重复点击取消勾选
 */
const handleHostChange = (value: any[]) => {
  if (value.length === 0) {
    // 如果没有选中任何项，保持空数组
    hostId.value = [];
  } else if (value.length === 1) {
    // 如果只选中一项，保持该项
    hostId.value = value;
  } else {
    // 如果选中多项，只保留最新选中的项
    const lastSelected = value[value.length - 1];
    hostId.value = [lastSelected];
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
const projectHostList = computed(() => {
  console.log(formData.value, hostList.value);
  const res = hostList.value.filter((filter: { id: any }) =>
    formData.value.hosts?.find((item: any) => item === filter.id)
  );
  return res;
});
const hostList = ref<any>([]);
const getHostList = async () => {
  const res = await getServerList({ tags: [], all: false });
  hostList.value = res.list;
};
onMounted(() => {
  getHostList();
});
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

const handleDetail = async (row: any) => {
  currentRow.value = row;
  const res = await getCommandDetail(row.id);
  rowDetail.value = res;
  dialogVisible.value = true;
};
defineExpose({ open });

const formatTime = (time: string) => {
  if (!time || time === '0') return '';
  return dayjs(Number(time)).format('YYYY-MM-DD HH:mm:ss');
};
const handleRefesh = () => {
  getLogList();
};
const rowDetail = ref<any>({});
const dialogVisible = ref(false);
const loading = ref(false);
const currentRow = ref<any>({});

// 上传弹窗相关状态
const uploadDialogVisible = ref(false);
const currentUploadId = ref('');
/**
 * 上传成功回调
 * @param files - 上传成功的文件列表
 */
const handleUploadSuccess = () => {
  // ElMessage.success('文件上传成功');
  uploadDialogVisible.value = false;
  // 可以在这里刷新列表或执行其他操作
  // getData();
  getFileListData(formData.value.id);
};
const getFileListData = async (id: any) => {
  const res = await getProjectFileList(id);
  fileList.value = res;
};
/**
 * 上传失败回调
 * @param error - 错误信息
 */
const handleUploadError = (error: any) => {
  console.error('上传失败:', error);
  ElMessage.error('文件上传失败');
};

/**
 * 打开上传弹窗
 * @param id - 关联的模板ID
 */
const uploadFile = () => {
  currentUploadId.value = formData.value.id;
  uploadDialogVisible.value = true;
};
const currentMenuIndex = ref();
const handleMenuSelect = (item: any, index: any) => {
  console.log(item);
  poppverId.value=''
  rightGroup.value = item;
  currentMenuIndex.value = index;
};
const rightGroup = ref<any>({});
const fileList = ref<any>([]);
const handleDeleteFile = (row: any) => {
  ElMessageBox.confirm('确认删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const params = {
        id: formData.value.id,
        path: row.path,
      };
      await deleteProjectFile(params);
      fileList.value = fileList.value.filter((item: any) => item.path !== row.path);
      ElMessage.success('删除成功');
    } catch (error) {
      ElMessage.error('删除失败');
    }
  });
};
</script>
<style lang="scss">
.stdout-pre {
  white-space: pre-wrap;
  height: 200px;
  overflow: auto;
}

.table-warp {
  // display: flex;
  // flex-direction: column;
  height: 100%;
  .tabel-top {
    height: 50%;
  }

  .tabel-bottom {
    height: 50%;
    .el-card__body {
      height: calc(100% - 94px);
    }
  }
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
