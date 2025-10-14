<template>
  <div class="page_client_config">
    <div class="table_date">
      <div class="create_btn">
        <el-button type="primary" @click="createTaskHandler">创建任务</el-button>
      </div>
      <div style="height: calc(100vh - 330px); overflow: auto">
        <el-table
          :data="taskListData"
          ref="tableRef"
          row-key="task_id"
          v-loading="tableLoading"
          @cell-dblclick="viewTaskDetail"
        >
          <el-table-column prop="task_id" label="任务ID" show-overflow-tooltip></el-table-column>
          <!-- <el-table-column prop="script" label="脚本命令" show-overflow-tooltip></el-table-column> -->
          <el-table-column prop="workDir" label="工作目录" show-overflow-tooltip></el-table-column>
          <el-table-column prop="status" label="状态" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag :type="getStatusType(row.status)">{{ getStatusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="create_time" label="创建时间" show-overflow-tooltip>
            <template #default="{ row }">
              <tooltipEasyTime :time="row.createdAt" />
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" show-overflow-tooltip>
            <template #default="{ row }">
              <tooltipEasyTime :time="row.updatedAt" />
            </template>
          </el-table-column>
          <el-table-column prop="end_time" label="完成时间" show-overflow-tooltip>
            <template #default="{ row }">
              <tooltipEasyTime :time="row.end_time" />
            </template>
          </el-table-column>
          <el-table-column prop="script" label="脚本命令" show-overflow-tooltip>
            <!-- <template #default="{ row }">
              <el-tooltip
                v-if="row.task_params && Object.keys(row.task_params).length > 0"
                :content="JSON.stringify(row.task_params, null, 2)"
                placement="top"
              >
                <el-tag size="small">{{ Object.keys(row.task_params).length }}个</el-tag>
              </el-tooltip>
              <span v-else>-</span>
            </template> -->
          </el-table-column>
          <el-table-column prop="target_full_path" label="目标路径" width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="row.targetFullPath">{{ row.targetFullPath }}</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="240">
            <template #default="{ row }">
              <el-button type="primary" size="small" @click="viewTaskDetail(row)">详情</el-button>
              <el-button type="primary" size="small" @click="handleCopyClick(row)">复制参数</el-button>
              <el-button type="danger" size="small" @click="handleStopTaskClick(row)" v-if="row.status === 1"
                >停止</el-button
              >
              <!-- <el-button type="danger" size="small" @click="deleteTask(row)" v-if="row.status !== 1">删除</el-button> -->
            </template>
          </el-table-column>
        </el-table>
      </div>
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.size"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="->,total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        background
        style="margin-top: 10px"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>

  <!-- 创建/查看任务抽屉 -->
  <editTask ref="editTaskRef" @close="getCloseCallBack" />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { builder, getClientTaskList } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';
import editTask from './edit.vue';
import tooltipEasyTime from '@/components/tooltipEasyTime/index.vue';
// 定义props接收客户端ID
const props = defineProps<{
  client: any;
}>();

const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size: 20,
  builder_id: props.client.id,
});

const taskListData = ref<any>([]);
const editTaskRef = ref();

/**
 * 获取任务列表数据
 */
const getList = async () => {
  tableLoading.value = true;
  try {
    const { tasks, total: totalCount } = await builder.taskList(query.value);
    taskListData.value = tasks.map(item => {
      let task_params: any = {};
      try {
        task_params = JSON.parse(item.task_params);
        console.log('task_params', task_params);
      } catch (error) {
        console.error('解析任务参数失败:', error);
      }
      return {
        ...item,
        workDir: task_params.workDir,
        targetFullPath: task_params.targetFullPath,
        script: task_params.script,
      };
    });
    console.log('taskListData', taskListData.value);
    total.value = totalCount;
  } catch (error) {
    console.error('获取任务列表失败:', error);
    ElMessage.error('获取任务列表失败');
    taskListData.value = [];
    total.value = 0;
  } finally {
    tableLoading.value = false;
  }
};

/**
 * 创建任务
 */
const createTaskHandler = () => {
  editTaskRef.value.open({ ...props.client });
};

/**
 * 查看任务详情
 * @param row 任务数据
 */
const viewTaskDetail = (row: any) => {
  editTaskRef.value.open({ ...row, ...props.client });
};
const handleCopyClick = (row: any) => {
  editTaskRef.value.open({ ...row, ...props.client, task_id: undefined });
};
/**
 * 停止任务
 * @param row 任务数据
 */
const handleStopTaskClick = async (row: any) => {
  try {
    await ElMessageBox.confirm(`确定要停止任务 "${row.task_id}" 吗？`, '停止确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });

    // TODO: 调用删除任务的API
    await builder.stopTask({ task_id: row.task_id, builder_id: props.client.clientId });
    ElMessage.success('停止成功');
    getList();
  } catch (error) {
    console.error('停止任务失败:', error);
  }
};

/**
 * 获取状态类型
 * @param status 状态值（数字）
 * @returns 状态类型
 */
const getStatusType = (status: number) => {
  const statusMap: Record<number, string> = {
    1: 'primary ', // 运行中
    2: 'success ', // 成功
    3: 'danger ', // 失败
    4: 'warning ', // 取消
    5: 'info ', // 中断
  };
  return statusMap[status] || 'info';
};

/**
 * 获取状态文本
 * @param status 状态值（数字）
 * @returns 状态文本
 */
const getStatusText = (status: number) => {
  const statusMap: Record<number, string> = {
    0: '排队中',
    1: '构建中',
    2: '已完成',
    3: '已失败',
    4: '已取消',
    5: '中断',
  };
  return statusMap[status] || '未知状态';
};

/**
 * 格式化时间戳
 * @param timestamp 时间戳字符串
 * @returns 格式化后的时间字符串
 */
const formatTime = (timestamp: string) => {
  if (!timestamp || timestamp === '0') return '-';

  const date = new Date(parseInt(timestamp));
  if (isNaN(date.getTime())) return '-';

  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

/**
 * 分页大小改变
 * @param size 新的分页大小
 */
const handleSizeChange = (size: number) => {
  query.value.size = size;
  query.value.page = 1;
  getList();
};

/**
 * 当前页改变
 * @param page 新的页码
 */
const handleCurrentChange = (page: number) => {
  query.value.page = page;
  getList();
};

/**
 * 关闭回调
 */
const getCloseCallBack = () => {
  getList();
};

// 组件挂载时获取数据
onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.page_client_config {
  .table_date {
    .create_btn {
      margin-bottom: 20px;
      //   text-align: right;
    }

    .pagination-wrapper {
      margin-top: 20px;
      //   display: flex;
      //   justify-content: center;
    }
  }
}
</style>
