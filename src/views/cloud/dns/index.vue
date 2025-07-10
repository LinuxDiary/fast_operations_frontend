<template>
  <div class="page_client_config">
    <div class="table_date">
      <div class="create_btn">
        <el-button type="primary" @click="createDnsHandler">创建域名解析</el-button>
      </div>
      <div style="height: calc(100vh - 250px);overflow: auto;">
        <el-table :data="listData" ref="tableRef" row-key="id" v-loading="tableLoading">
          <el-table-column prop="domain" label="名称" show-overflow-tooltip></el-table-column>
          <el-table-column prop="domain" label="域名DNS" show-overflow-tooltip></el-table-column>
          <el-table-column prop="domain" label="注册时间" show-overflow-tooltip></el-table-column>
          <el-table-column prop="domain" label="到期时间" show-overflow-tooltip></el-table-column>
          <el-table-column prop="domain" label="注册商" show-overflow-tooltip></el-table-column>
          <el-table-column prop="domain" label="域名状态" show-overflow-tooltip></el-table-column>
          <el-table-column prop="domain" label="域名分组" show-overflow-tooltip></el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" @confirm="handleDelete(row.id)">删除</el-button>
              <el-button type="primary" plain size="small" @click="updateDnsHandler(row)">修改</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[10, 20, 30, 50]"
        @change="getData" />
    </div>
  </div>
  <editDns ref="editDnsRef" @close="getCloseCallBack" />
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue';
import { formatTime } from '@/utils';
import editDns from './edit.vue'
import { ElMessage, ElMessageBox } from 'element-plus';
import { getDnsList, deleteDns } from '@/api';

const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const searchName = ref('');
const query = ref({
  page: 1,
  size: 10
});
const editDnsRef = ref();
const listData = ref<any>([]);

/**
 * 获取记录类型对应的颜色
 * @param type 记录类型
 * @returns 颜色类型
 */
const getRecordTypeColor = (type: string) => {
  const colorMap: Record<string, string> = {
    'A': 'primary',
    'AAAA': 'success',
    'CNAME': 'warning',
    'MX': 'info',
    'TXT': 'danger',
    'NS': 'primary',
    'PTR': 'warning'
  };
  return colorMap[type] || 'info';
};

/**
 * 获取域名解析列表数据
 */
const getData = () => {
  getList();
};

/**
 * 获取域名解析列表
 */
const getList = async () => {
  tableLoading.value = true;
  try {
    const params = {
      page: query.value.page,
      size: query.value.size,
      domain: searchName.value || undefined
    };
    // listData.value = [{}]

    // const response = await getDnsList(params);

    // if (response.code === 200) {
    // listData.value = response.data.list || [];
    // total.value = response.data.total || 0;
    // } else {
    //   ElMessage.error(response.message || '获取域名解析列表失败');
    // }
  } catch (error) {
    console.error('获取域名解析列表失败:', error);
    ElMessage.error('获取域名解析列表失败');
  } finally {
    tableLoading.value = false;
  }
};

/**
 * 创建域名解析
 */
const createDnsHandler = () => {
  editDnsRef.value.open();
};

/**
 * 修改域名解析
 * @param row 域名解析记录
 */
const updateDnsHandler = (row: any) => {
  editDnsRef.value.open(row);
};

/**
 * 删除域名解析记录
 * @param id 记录ID
 */
const handleDelete = async (id: number) => {
  try {
    await ElMessageBox.confirm('确定要删除吗?', '删除提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    const response = await deleteDns(id);

    if (response.code === 200) {
      ElMessage.success('删除成功');
      getData();
    } else {
      ElMessage.error(response.message || '删除失败');
    }
  } catch (error) {
    console.error('删除域名解析失败:', error);
    ElMessage.error('删除失败');
  }
};

/**
 * 编辑页面关闭回调
 */
const getCloseCallBack = () => {
  getData();
};

// 监听搜索条件变化
watch(searchName, () => {
  getData();
});

onMounted(async () => {
  getData();
});
</script>

<style lang="scss" scoped>
.page_client_config {
  .table_date {
    .create_btn {
      display: flex;
      align-items: center;
      margin-bottom: 20px;
    }
  }
}
</style>