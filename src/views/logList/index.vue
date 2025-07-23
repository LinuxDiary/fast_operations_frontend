<template>
  <div class="page_client_config log-container">

    <div class="table_date log-filters">
      <div style="height: calc(100vh - 250px);overflow: auto;">
        <el-table :data="logManage.tableList" ref="tableRef" row-key="key" v-loading="logManage.tableLoading"
          class="log-table">
          <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
          <el-table-column prop="id" label="ID" fixed="left" align="center"></el-table-column>
          <el-table-column prop="cmd" show-overflow-tooltip label="cmd"></el-table-column>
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
              <div class="log-operation-buttons">
                <el-button type="" plain size="small" @click="handleDetail(row)">详情</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination class="log-pagination" style="margin-top: 10px;" v-model:currentPage="logManage.page"
        v-model:page-size="logManage.size" :total="logManage.total" background
        layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]"
        @size-change="() => logManage.getList()" @current-change="() => logManage.getList()" />
    </div>
  </div>

  <el-dialog v-model="logManage.detailDialogVisible" title="详情" width="900px" align-center
    @close="() => logManage.closeDetail()">
    <el-descriptions :column="1" :border="true" label-width="100px" style="width: 100%">
      <el-descriptions-item label="cmd">
        <pre style="width: 750px;" class="stdout-pre">
        {{ logManage.rowDetail?.cmd || "" }}
      </pre>
      </el-descriptions-item>
      <el-descriptions-item label="开始时间">
        {{ formatTime(logManage.rowDetail?.start_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="结束时间">
        {{ formatTime(logManage.rowDetail?.end_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="更新时间">
        {{ formatTime(logManage.rowDetail?.update_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="errout">
        <pre style="width: 750px;" class="stdout-pre">
        {{ logManage.rowDetail?.errout }}
      </pre>
      </el-descriptions-item>
      <el-descriptions-item label="stdout">
        <pre style="width: 750px;" class="stdout-pre">
        {{ logManage.rowDetail?.stdout }}
      </pre>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>


</template>
<script setup lang="ts">
import { reactive, onMounted, onUnmounted } from 'vue';
import { LogPage } from '@/business/log';
import { formatTime } from '@/utils';
/**
 * 日志管理实例
 */
const logManage = reactive(new LogPage());


/**
 * 处理查看详情
 * @param row 行数据
 */
const handleDetail = async (row: any) => {
  try {
    await logManage.showDetail(row)
  } catch (error) {
    console.error('显示日志详情失败:', error)
  }
}

/**
 * 组件挂载时初始化数据
 */
onMounted(async () => {
  logManage.init()
});

/**
 * 组件卸载时清理资源
 */
onUnmounted(() => {
  // logManage.destroy()
});
</script>
<style lang="scss" scoped>
.stdout-pre {
  white-space: pre-wrap;
  height: 200px;
  overflow: auto;
}

.page_client_config {
  .page_search {
    display: flex;
    // margin: 40px 0;

    .search_div {
      display: flex;
      margin-right: 20px;
      white-space: nowrap;

      >span {
        line-height: 32px;
        margin-right: 5px;
        font-size: 14px;
      }

      .el-select {
        width: 200px;
        vertical-align: middle;
      }

      .el-input {
        width: 200px;
      }

    }

  }

  .table_date {
    .create_btn {
      // text-align: right;
      display: flex;
      justify-content: space-between;
      margin-bottom: 20px;
    }
  }
}

.el-badge {
  margin: 0 20px 0 5px;

  .el-radio {
    margin-right: 0px;
  }
}
</style>
