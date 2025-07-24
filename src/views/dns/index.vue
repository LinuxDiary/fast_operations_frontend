<template>
  <div class="page_client_config dns-container">
    <div class="table_date dns-records">
      <div class="create_btn dns-actions">
        <el-button id="create-dns-btn" type="primary" @click="createDnsHandler">创建域名解析</el-button>
      </div>
      <div style="height: calc(100vh - 250px);overflow: auto;">
        <el-table :data="cloudDns.tabList" ref="tableRef" row-key="id" v-loading="cloudDns.tableLoading" class="dns-table">
          <el-table-column prop="ym" label="名称" show-overflow-tooltip></el-table-column>
          <el-table-column prop="dns" label="域名DNS" show-overflow-tooltip></el-table-column>
          <el-table-column prop="zcsj" label="注册时间" show-overflow-tooltip></el-table-column>
          <el-table-column prop="dqsj" label="到期时间" show-overflow-tooltip></el-table-column>
          <el-table-column prop="zcs" label="注册商" show-overflow-tooltip></el-table-column>
          <el-table-column prop="zt_txt" label="域名状态" show-overflow-tooltip></el-table-column>
          <el-table-column prop="ymfz" label="域名分组" show-overflow-tooltip></el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <div class="dns-operation-buttons">
                <el-button type="primary" plain size="small" @click="updateDnsHandler(row)">修改</el-button>
                <el-button type="default" plain size="small" @click="handleDetail(row)">详情</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination class="dns-pagination" style="margin-top: 10px;" v-model:currentPage="cloudDns.query.page" v-model:page-size="cloudDns.query.size"
        :total="cloudDns.total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[10, 20, 30, 50]"
        @change="getData" />
    </div>
  </div>
  <editDns ref="editDnsRef" @close="getCloseCallBack" />
  <detailDns ref="detailDnsRef" />
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import { CloudDns } from '@/business/cloud/cloudDns';
import { ElMessage } from 'element-plus';
import editDns from './edit.vue';
import detailDns from './detail.vue';

// 创建域名解析业务实例
const cloudDns = reactive(new CloudDns());

// Vue组件引用
const tableRef = ref();
const editDnsRef = ref();
const detailDnsRef = ref();


/**
 * 获取域名解析列表数据
 */
const getData = async () => {
  await cloudDns.getList();
};

/**
 * 创建域名解析
 */
const createDnsHandler = () => {
  ElMessage.warning('暂不支持创建');
  // editDnsRef.value.open();
};

/**
 * 修改域名解析
 * @param row 域名解析记录
 */
const updateDnsHandler = (row: any) => {
  editDnsRef.value.open(row);
};


/**
 * 编辑页面关闭回调
 */
const getCloseCallBack = () => {
  // getData();
};


/**
 * 查看域名详情
 * @param row 域名记录
 */
const handleDetail = (row: any) => {
  detailDnsRef.value.open(row);
}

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
