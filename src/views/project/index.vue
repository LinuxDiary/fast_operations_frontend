<template>
  <div class="page_client_config page-container">

    <div class="table_date project-list">
      <div class="create_btn project-actions">
        <el-button id="create-project-btn" type="primary" @click="createClientHandler"
          style="text-align: right;">创建项目</el-button>
        <el-button id="import-project-btn" type="default" @click="handleImport" plain
          style="text-align: right;">导入</el-button>

      </div>

      <div style="height: calc(100vh - 250px);">
        <el-table :data="project.tableList" ref="tableRef" row-key="key" v-loading="project.tableLoading"
          class="project-table" @cell-dblclick="handleOpenDetail">
          <el-table-column type="index" label="序号" width="100"></el-table-column>
          <el-table-column prop="id" label="ID">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" type="primary" @dbclick.stop
                @click.stop="copyProjectId(row)">{{ row.id
                }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="项目名称"></el-table-column>
          <!-- <el-table-column prop="desc" label="项目描述"></el-table-column> -->
          <el-table-column label="操作" :width="380" fixed="right">
            <template #default="{ row }">
              <div class="project-operation-buttons">
                <el-button type="danger" plain size="small" @click="handleDelete(row.id)">删除</el-button>
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="default" size="small" plain @click="handleCloneClick(row)">克隆</el-button>
                <el-button type="default" size="small" plain @click="handleExport(row)">导出</el-button>
                <el-button type="default" plain size="small" @click="handleOpenDetail(row)">详情</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination class="project-pagination" style="margin-top: 10px;" v-model:currentPage="project.query.page"
        v-model:page-size="project.query.size" :total="project.total" background
        layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]" @change="getData" />
    </div>
  </div>
  <!-- 创建项目 -->
  <editClient ref="editClientConfigRef" @close="getCloseCallBack" />

  <PrrojectDetail ref="detailRef" />
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />

</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import editClient from './project-edit.vue'
import PrrojectDetail from './detail.vue'
import importCodeDialog from '@/components/importCodeDialog/index.vue'
import { Project } from '@/business/project/project'
const project = reactive(new Project())
import { useClipboard } from '@vueuse/core'

const { copy } = useClipboard({ legacy: true });    // 复制
const tableRef = ref();
const editClientConfigRef = ref();
const detailRef = ref()
const importCodeDialogRef = ref()

//默认查询
const getData = async () => {
  await project.getList();
};

const handleOpenDetail = (row: any) => {
  detailRef.value.open(row)
}



//创建项目
const createClientHandler = () => {
  editClientConfigRef.value.open()
};
//修改项目项目
const updateClientConfigHandler = (row: any) => {
  editClientConfigRef.value.open(row)

};
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};


const handleDelete = async (key: string) => {
  await ElMessageBox.confirm('确认删除该项目吗？', '删除项目', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
  await project.deleteProject(key);
};

//复制项目ID
const copyProjectId = async (row: any) => {
  await project.copyProjectId(row, copy);
};

onMounted(async () => {
  project.init();
  // await getData();
});

//导出项目
const handleExport = async (row: any) => {
  await project.exportProject(row);
};

const importCodeSubmit = async (formData: FormData) => {
  await project.importProject(formData)
  importCodeDialogRef.value.close()
  getData()
}
//导入项目
const handleImport = () => {
  importCodeDialogRef.value.open();
};
const handleCloneClick = async (row: any) => {
  try {

    await ElMessageBox.confirm('确认克隆该项目吗？', '克隆项目', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    project.cloneProject(row.id);
  } catch {

  }
}
</script>
<style lang="scss" scoped>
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
      //justify-content: space-between;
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
