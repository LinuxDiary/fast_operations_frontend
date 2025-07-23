<template>
  <el-drawer v-model="projectDetail.drawerVisible" title="项目详情" size="80%">
    <template #header>
      <div>
        <span>项目详情</span>
      </div>
    </template>
    <div class="table-warp">
      <div class="tabel-top">
        <el-container style="height: 100%">
          <el-aside width="300px" v-loading="projectDetail.drawerLoading">
            <p>分组列表</p>
            <el-menu class="project-menu" active-text-color="#000" :default-active="projectDetail.currentMenuIndex">
              <el-menu-item @click="handleMenuSelect(item, index)"
                v-for="(item, index) in projectDetail.formData.action_groups" :key="index" :index="index">
                <!-- {{ item.name }} -->
                <div class="menu-item">
                  <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
                </div>
              </el-menu-item>
            </el-menu>
          </el-aside>
          <el-main style="padding: 16px;border-left: 1px solid #eee;">
            <template v-if="projectDetail.rightGroup">
              <p>指令</p>
              <el-button :loading="projectDetail.loadingButton === item.id" size="large" style="margin-bottom: 8px;"
                plain v-for="item in projectDetail.buttonList" @click="handleButtonClick(item)" :key="item.id">
                {{ item.name }}
              </el-button>
            </template>
            <el-empty v-else description="请选择分组"></el-empty>
          </el-main>
        </el-container>
      </div>
      <div class="tabel-bottom">
        <el-card>
          <template #header>
            <div class="header-flex">
              <div>
                <el-tag v-if="projectDetail.currentButton.name">{{ projectDetail.currentButton.name }} </el-tag>日志
              </div>
              <el-button type="primary" size="small" @click="handleRefresh">刷新</el-button>
            </div>
          </template>
          <el-table :data="projectDetail.logList" v-loading="projectDetail.logLoading" height="440px"
            @cell-dblclick="handleDetail" show-overflow-tooltip>
            <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
            <el-table-column prop="id" label="ID" fixed="left">
              <template #default="{ row }">
                <el-tag type="primary">{{ row.id }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="cmd" label="cmd" show-overflow-tooltip></el-table-column>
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
          <el-pagination style="margin-top: 10px;" v-model:currentPage="projectDetail.query.page"
            v-model:page-size="projectDetail.query.size" :total="projectDetail.query.total" background
            layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[10, 20, 30, 50]" @change="getLogList" />
        </el-card>
      </div>
    </div>
  </el-drawer>

  <el-dialog v-model="projectDetail.dialogVisible" title="按钮执行日志" width="900px" align-center>
    <template #header>

      <el-tag v-if="projectDetail.currentButton.name">{{ projectDetail.currentButton.name }} </el-tag> 按钮执行日志详情

    </template>
    <el-descriptions :column="1" :border="true" label-width="100px" style="width: 100%">
      <el-descriptions-item label="cmd">
        <!-- {{ projectDetail.rowDetail.cmd || '' }} -->
        <pre style="width: 750px;" class="stdout-pre">
        {{ projectDetail.rowDetail.cmd }}</pre>
      </el-descriptions-item>
      <el-descriptions-item label="开始时间">
        {{ formatTime(projectDetail.rowDetail.start_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="结束时间">
        {{ formatTime(projectDetail.rowDetail.end_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="更新时间">
        {{ formatTime(projectDetail.rowDetail.update_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="errout">
        <pre style="width: 750px;" class="stdout-pre">
        {{ projectDetail.rowDetail.errout }}
      </pre>

      </el-descriptions-item>
      <el-descriptions-item label="stdout">
        <pre style="width: 750px;" class="stdout-pre">
        {{ projectDetail.rowDetail.stdout }}
      </pre>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>

  <!-- 上传弹窗 -->
  <UploadDialog v-model="projectDetail.uploadDialogVisible" :upload-id="projectDetail.currentUploadId"
    @success="handleUploadSuccess" @error="handleUploadError" />

  <!-- 实时日志抽屉 -->
  <!-- <LogDrawer /> -->
</template>
<script setup lang="ts">
import { onMounted, reactive } from 'vue';
import UploadDialog from "./UploadDialog.vue"
import { ProjectDetail } from '@/business/project/projectDetail'

// 初始化log store
const projectDetail = reactive(new ProjectDetail())

const open = async (row: any) => {
  // drawer.value = true
  await projectDetail.open(row)
}
const handleButtonClick = async (item: any) => {
  await projectDetail.handleButtonClick(item)
}



onMounted(async () => {
  await projectDetail.init()
})
const getLogList = async () => {
  await projectDetail.getLogList()
}

const handleDetail = async (row: any) => {
  await projectDetail.handleDetail(row)
}
defineExpose({ open })


const formatTime = (time: any) => {
  return projectDetail.formatTime(time)
}

const handleRefresh = () => {
  projectDetail.handleRefresh()
}
/**
 * 上传成功回调
 */
const handleUploadSuccess = () => {
  projectDetail.handleUploadSuccess()
};

/**
 * 上传失败回调
 */
const handleUploadError = (error: any) => {
  projectDetail.handleUploadError(error)
};

const handleMenuSelect = (item: any, index: any) => {
  projectDetail.handleMenuSelect(item, index)
}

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
      color: #FF4D4F;
    }
  }

}
</style>
