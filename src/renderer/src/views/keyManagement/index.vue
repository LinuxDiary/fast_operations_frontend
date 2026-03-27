<template>
  <div class="page_client_config">
    <div class="table_date">
      <div class="host-search">
        <el-form :inline="true" :model="query" class="demo-form-inline">
          <el-form-item label="账号">
            <!-- <SelectAccount v-model="query.aws_account_name" @change="handleAccountChange" /> -->
            <selectAwsAccount
              v-model:objValue="query.account_id"
              default-first
              @change="handleAccountChange"
              placeholder="请选择AWS账户"
              accountType="aws"
              width="200px"
            />
          </el-form-item>
          <el-form-item label="地区">
            <el-select
              v-model="query.region"
              placeholder="请选择区域"
              style="width: 200px"
              :disabled="!query.account_id"
              :loading="loadRegion"
              @visible-change="handleRegionVisibleChange"
            >
              <el-option
                v-for="region in regionList"
                :key="region.value"
                :label="region.label"
                :value="region.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
    </div>

    <div>
      <el-table
        style="height: calc(100vh - 250px); overflow: auto"
        :data="listData"
        ref="tableRef"
        row-key="id"
        v-loading="tableLoading"
        class="host-table"
        @selection-change="handleSelectionChange"
      >
        <!-- <el-table-column type="selection" width="55"></el-table-column> -->
        <el-table-column prop="key_id" label="ID" width="180">
          <template #default="{ row }">
            <el-tag
              style="cursor: pointer"
              size="small"
              @click="handleCopyInstanceId(row.instance_id)"
              title="点击复制实例ID"
            >
              {{ row.key_id }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="Name"> </el-table-column>
        <el-table-column prop="region" label="地区" width="140">
          <template #default="{ row }">
            {{ getRegionDisplayName(row.region) }}
          </template>
        </el-table-column>

        <el-table-column prop="key_pair_info.KeyPairId" label="key_pair_id">
          <template #default="{ row }">
            <el-tag
              style="cursor: pointer"
              size="small"
              @click="handleCopyInstanceId(row.key_pair_info.KeyPairId)"
              title="点击复制实例ID"
            >
              {{ row.key_pair_info.KeyPairId }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="aws_account_name" label="账号名"></el-table-column>
        <el-table-column prop="has_secret" label="是否有密钥">
          <template #default="{ row }">
            <el-tag :type="row.has_secret ? 'success' : 'danger'">
              {{ row.has_secret ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" :width="220" fixed="right">
          <template #default="{ row }">
            <div class="project-operation-buttons">
              <el-button type="primary" plain size="small" @click="handleKey(row)">上传</el-button>
              <el-button type="default" size="small" plain @click="handleExport(row)">导出</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <!-- 分页器 -->
    <el-pagination
      class="host-pagination"
      style="margin-top: 10px"
      v-model:currentPage="query.page"
      v-model:page-size="query.size"
      :total="total"
      background
      layout="->,total, sizes, prev, pager, next, jumper"
      :page-sizes="[10, 20, 30, 50]"
      @change="getData"
    />
  </div>

  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getkeyList, uploadSecretKeyManagement, downloadSecretKeyManagement, ec2instance } from '@/api';
import { ElMessage } from 'element-plus';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
import { downloadBinaryFile } from '@/utils';
import { getRegionDisplayName, convertRegionsToOptions } from '@/utils/aws-regions';
import type { Param } from '@/types/indexApi';
const total = ref(0);
const query = ref({
  page: 1,
  size: 10,
  account_id: '',
  region: '',
});
// const aws_account_id = ref<number>();
const tableRef = ref();
const tableLoading = ref(false);
const listData = ref<any>([]);
const regionList = ref<UI.Option[]>([]);
const loadRegion = ref(false);
const regionCache = ref<Record<string, UI.Option[]>>({});

//默认查询
const getData = () => {
  getList();
};
const getRegionList = async (withLoading = false) => {
  if (!query.value.account_id) return;
  const id = String(query.value.account_id);
  const cached = regionCache.value[id];
  if (cached && cached.length > 0) {
    regionList.value = cached;
    return;
  }
  if (withLoading) loadRegion.value = true;
  try {
    const res = await ec2instance.regionList(id);
    const opts = convertRegionsToOptions(res.regions);
    regionCache.value[id] = opts;
    regionList.value = opts;
  } finally {
    if (withLoading) loadRegion.value = false;
  }
};
const handleRegionVisibleChange = async (visible: boolean) => {
  if (visible) {
    if (!regionList.value || regionList.value.length === 0) {
      await getRegionList(true);
    }
  }
};
const getList = async () => {
  tableLoading.value = true;
  if (!query.value.account_id) {
    // ElMessage.error('请选择AWS账户');
    return;
  }
  const params: Param.GetkeyPageParams = {
    // aws_account_id: aws_account_id.value,
    page: query.value.page,
    pageSize: query.value.size,
    account_id: query.value.account_id,
    region: query.value.region,
  };
  Object.keys(params).forEach(key => {
    if (params[key] === '' || params[key]?.length === 0) {
      delete params[key];
    }
  });
  try {
    
    await getkeyList(params).then(res => {
      listData.value = res.list;
      total.value = res.total;
    });
  } catch (error) {
    
  }finally {
    tableLoading.value = false;
  }
};
// 处理账号选择变化
const handleAccountChange = (selectedAccount: any) => {
  if (selectedAccount) {
    console.log('选中的账号:', selectedAccount);
    query.value.region = '';
    getRegionList(false);
    getList();
  }
};
// const searchForm = reactive({
//   cloub_key: '',
//   cloub_token: '',
//   cloub_mark:''
// })
// const handleResetClick=()=>{
//   query.value.page = 1
//   searchForm.cloub_key = ''
//   searchForm.cloub_token = ''
//   searchForm.cloub_mark = ''
//   // getData()
// }
const handleSearchClick = () => {
  query.value.page = 1;
  getList();
};
const handleResetClick = () => {
  query.value.page = 1;
  query.value.region = '';
  getList();
};

const selectedKey = ref<any[]>([]);
const handleSelectionChange = (selection: any[]) => {
  selectedKey.value = selection;
  console.log('选中的密钥', selectedKey.value);
};
/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('实例ID已复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('实例ID已复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};
// 上传密钥
const importCodeDialogRef = ref();
const importCodeSubmit = async (formData: FormData) => {
  formData.append('aws_account_id', currentRow.value.account_id);
  formData.append('key_id', currentRow.value.key_id);

  await uploadSecretKeyManagement(formData);
  ElMessage.success('密钥上传成功');
  importCodeDialogRef.value.close();
  getData();
};
const currentRow = ref();
const handleKey = (row: any) => {
  currentRow.value = row;

  importCodeDialogRef.value.open();
};
/**
 * 导出模板配置为JSON文件
 * @param {any} item - 模板项数据
 */
const handleExport = async (item: any) => {
  try {
    const res = await downloadSecretKeyManagement({ key_id: item.key_id });

    if (res) {
      // 使用模板名称作为文件名，如果没有则使用默认名称
      const filename = item.name ? `project_${item.name}_${item.key_id}.pem` : `project_${item.key_id}.pem`;

      // 检查是否返回了有效的二进制数据
      if (res instanceof Blob || res instanceof ArrayBuffer) {
        if (res.size > 0) {
          await downloadBinaryFile(res, filename, 'application/x-pem-file');
          // 下载二进制文件
          ElMessage.success('密钥导出成功');
        } else {
          ElMessage.error('密钥导出失败: 无效的文件数据');
        }
      } else {
        ElMessage.error('密钥导出失败: 无效的文件数据');
      }
    } else {
      ElMessage.error('密钥导出失败: 未收到数据');
    }
  } catch (error) {
    console.error('导出密钥失败:', error);
    ElMessage.error('导出密钥失败');
  }
};
onMounted(async () => {
  getData();
});
</script>

<style lang="scss" scoped>
.page_client_config {
  .page_search {
    display: flex;
    // margin: 2.86rem 0;

    .search_div {
      display: flex;
      margin-right: 1.43rem;
      white-space: nowrap;

      > span {
        line-height: 2.29rem;
        margin-right: 0.36rem;
        font-size: 1rem;
      }

      .el-select {
        width: 14.29rem;
        vertical-align: middle;
      }

      .el-input {
        width: 14.29rem;
      }
    }
  }

  .table_date {
    .create_btn {
      // text-align: right;
      display: flex;
      // justify-content: space-between;
      align-items: center;
      margin-bottom: 1.43rem;

      .left_buttons {
        margin-left: 0.71rem;
        display: flex;
        align-items: center;
        // gap: .71rem;

        .selected_count {
          color: #409eff;
          font-size: 1rem;
          font-weight: 500;
          margin-left: 0.71rem;
        }
      }
    }
  }
}
</style>
