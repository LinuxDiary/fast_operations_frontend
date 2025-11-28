<template>
  <el-form>
    <el-form-item prop="script_name">
      <el-button type="primary" @click="handleRefesh">刷新</el-button>
    </el-form-item>
  </el-form>
  <el-table :data="logList" v-loading="loading" height="calc(100vh - 170px)" @cell-dblclick="handleDetail" show-overflow-tooltip>
    <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
    <el-table-column prop="id" label="ID" fixed="left">
      <template #default="{ row }">
        <el-tag type="primary">{{ row.id }}</el-tag>
      </template>
    </el-table-column>
    <el-table-column prop="script_name" label="脚本名称" show-overflow-tooltip></el-table-column>
    <el-table-column prop="admin_name" label="执行人" show-overflow-tooltip></el-table-column>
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
  <el-dialog v-model="dialogVisible" title="按钮执行日志" width="900px" align-center>
    <template #header>
      <el-tag v-if="currentButton.name">{{ currentButton.name }} </el-tag> 按钮执行日志详情
    </template>
    <div class="log-content">
      <el-card header="执行信息">
        <el-form>
          <el-form-item label="开始时间" prop="start_time">
            {{ formatTime(rowDetail.start_time) }}
          </el-form-item>
          <el-form-item label="结束时间" prop="end_time">
            {{ formatTime(rowDetail.end_time) }}
          </el-form-item>

          <el-form-item label="执行人" prop="admin_name">
            {{ rowDetail.admin_name }}
          </el-form-item>
        </el-form>
      </el-card>
      <el-card style="margin-top: 10px">
        <template #header>
          <el-form class="log-filter-form" inline>
            <el-form-item label="执行详情" prop="start_time"> </el-form-item>
            <el-radio-group v-model="status" @change="getLogList">
              <el-radio label="all">全部</el-radio>
              <el-radio label="stdout">stdout</el-radio>
              <el-radio label="errout">errout</el-radio>
              <!-- <el-radio label="normal">正常</el-radio> -->
            </el-radio-group>
          </el-form>
        </template>
        <pre style="width: 750px" class="stdout-pre" v-if="status === 'stdout' || status === 'all'">
          {{ rowDetail.stdout }}
        </pre>
        <pre style="width: 750px;color: red" class="stdout-pre" v-if="status === 'errout' || status === 'all'">
          {{ rowDetail.errout }}
        </pre>
      </el-card>
      <!-- <el-descriptions :column="1" :border="true" label-width="100px" style="width: 100%">
        <el-descriptions-item label="cmd">
          <template #label>
            <span>cmd</span>
            <el-button size="small" @click="handleCopyClick(rowDetail.cmd)">复制</el-button>
          </template>
      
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
      </el-descriptions> -->
    </div>
  </el-dialog>
</template>
<script setup lang="ts">
import { getCommandDetail, getCommandLogs } from '@renderer/api';
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
const status = ref('all');
// 定义Props
interface Props {
  projectId?: string;
  windowId?: string;
}
const props = withDefaults(defineProps<Props>(), {
  projectId: '',
  windowId: '',
});
const dialogVisible = ref(false);

const route = useRoute();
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
const rowDetail = ref<any>({});
const loading = ref(false);
const query = ref({
  page: 1,
  size: 20,
  total: 0,
});
const getLogList = async () => {
  loading.value = true;
  const res = await getCommandLogs({
    page: query.value.page,
    size: query.value.size,
    project_id: getProjectId(),
  });
  query.value.page = res.page;
  query.value.size = res.size;
  query.value.total = res.total;
  logList.value = res.data;
  loading.value = false;
};
const logList = ref<any>([]);
const currentButton = ref<any>({});

const formatTime = (time: string) => {
  if (!time || time === '0') return '';
  return dayjs(Number(time)).format('YYYY-MM-DD HH:mm:ss');
};
onMounted(() => {
  // const projectId = getProjectId();
  //   getLogList();
  getLogList();
});

import { useClipboard } from '@vueuse/core';
import { dayjs, ElMessage } from 'element-plus';

const { copy } = useClipboard({ legacy: true }); // 复制
// import {useCopy}
const handleCopyClick = (item: string) => {
  copy(item);
  ElMessage.success('复制成功');
};

const handleRefesh = () => {
  getLogList();
};
const currentRow = ref<any>({});

const handleDetail = async (row: any) => {
  currentRow.value = row;
  const res = await getCommandDetail(row.id);
  rowDetail.value = res;
  dialogVisible.value = true;
};
</script>
<style scoped lang="scss">
.log-content {
  height: calc(100vh - 220px);
  overflow: auto;
}
.stdout-pre {
  white-space: pre-wrap;
  // height: 200px;
  overflow: auto;
}
.log-filter-form {
  .el-form-item {
    margin-bottom: 0;
  }
}
</style>
