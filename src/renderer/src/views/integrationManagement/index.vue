<template>
  <div class="page_client_config cloud-host-container">
    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="服务名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入服务名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
            <el-button size="small" @click="handleNestedReset()">重置</el-button>
          </el-form-item>
        </el-form>
      </div>
      <!-- <div class="create_btn host-actions">
        <div class="action-flex">
          <el-button id="create-host-btn" type="primary" @click="createIntegrationHandler"
            style="text-align: right;">创建集成服务</el-button>
        </div>
      </div> -->
      <div>
        <el-row :gutter="20">
          <el-col :span="12" v-for="item in listData" :key="item.id">
            <div class="card-wrap">
              <div class="card-header">
                <div class="card-flex">
                  <span class="card-title">
                    <img src="@/assets/icon/integration/email.png" v-if="item.isc_type === 'email'" />
                    <img src="@/assets/icon/integration/message.png" v-if="item.isc_type === 'sms'" />
                    <img
                      src="@/assets/icon/integration/link.png"
                      v-if="item.isc_type === 'webhook' || item.isc_type === 'feishu_webhook'"
                    />
                    <img src="@/assets/icon/integration/telegram.png" v-if="item.isc_type === 'telegram'" />
                  </span>
                  <el-switch
                    active-text="激活"
                    v-model="item.isc_enabled"
                    @change="(e: any) => handleSwitchChange(item, e)"
                  />
                </div>
                <div class="server-name">
                  <span>{{ item.isc_name }}</span>
                </div>
                <span class="server-desc">{{ item.isc_description }}</span>
              </div>
              <div class="card-content">
                <div class="item-warp">
                  <div class="content-item" v-for="(value, key) in item.isc_config" :key="key">
                    <span class="content-label">{{ key }}</span>
                    <span class="content-value">{{ value }}</span>
                  </div>
                </div>
                <div class="content-bottom">
                  <span class="edit-btn" @click="editIntegrationHandler(item)">
                    <el-icon size="14">
                      <Edit />
                    </el-icon>
                    <span>编辑</span>
                  </span>
                </div>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>
      <!-- 分页器 -->
    </div>
  </div>
  <editIntegration ref="editRef" @close="getCloseCallBack" />
</template>
<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import { integration } from '@/api';
import editIntegration from './edit.vue';
import { Edit } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import type { Param } from '@/types/indexApi';
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size: 10,
});
const editRef = ref();
const listData = ref<any>([]);
const createIntegrationHandler = () => {
  editRef.value.open();
};
const handleSwitchChange = async (item: any, e: any) => {
  // item.isc_enabled = e
  // item.isc_enabled = !item.isc_enabled
  console.log(e, item);
  try {
    await integration.update(item);
    ElMessage.success('操作成功');
    getData();
  } catch {}
};
const editIntegrationHandler = (item: any) => {
  editRef.value.open(item);
};
//默认查询
const getData = async () => {
  tableLoading.value = true;
  const params: Param.integrationGetListReq = {
    // ...searchForm,
    keyword: searchForm.name,
  };
  Object.keys(params).forEach(key => {
    if (params[key] === '' || params[key]?.length === 0) {
      delete params[key];
    }
  });
  await integration.getList(params).then(res => {
    listData.value = res.data;
    total.value = res.total;
  });
  tableLoading.value = false;
};
// 创建项目回调
const getCloseCallBack = () => {
  getData();
};

onMounted(async () => {
  getData();
});

const searchForm = reactive({
  name: '',
  email: '',
  key: '',
  tags: [],
  type: '',
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};

const handleNestedReset = () => {
  searchForm.name = '';
  // searchForm.email = '';
  // searchForm.key = '';
  // searchForm.tags = [];
  // searchForm.type = '';
  getData();
};
</script>
<style lang="scss" scoped>
.log-warp {
  height: 380px;
  margin-top: 20px;

  .log-box {
    height: 285px;
    overflow: auto;
    background: #1e1e1e;
  }
}

.page_client_config {
  .page_search {
    display: flex;
  }
}

.table_date {
  .create_btn {
    // text-align: right;
    display: flex;
    // justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    .left_buttons {
      margin-left: 10px;
      display: flex;
      align-items: center;
      // gap: 10px;

      .selected_count {
        color: #409eff;
        font-size: 14px;
        font-weight: 500;
        margin-left: 10px;
      }
    }
  }

  .action-flex {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
}

.card-wrap {
  background: #ffffff;
  box-shadow: 0px 2px 16px 0px rgba(0, 0, 0, 0.06);
  border-radius: 4px 4px 4px 4px;
  border: 1px solid #e5e5e5;
  padding: 20px;
  margin-bottom: 20px;

  .card-header {
    padding-bottom: 20px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    min-height: 135px;
  }

  .card-flex {
    display: flex;
    justify-content: space-between;
  }

  .card-title {
    width: 30px;
    height: 30px;
    background: #d9d9d9;
    border-radius: 2px 2px 2px 2px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .server-name {
    font-weight: 800;
    font-size: 18px;
    color: #000000;
    line-height: 18px;
    margin: 10px 0;
  }

  .server-desc {
    font-weight: 500;
    font-size: 14px;
    color: rgba(0, 0, 0, 0.5);
  }

  .card-content {
    padding: 20px 0;

    .item-warp {
      height: 120px;
      overflow: auto;
    }

    .content-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;

      .content-label {
        font-weight: 500;
        font-size: 14px;
        color: rgba(0, 0, 0, 0.5);
      }

      .content-value {
        font-weight: 500;
        font-size: 14px;
        color: rgba(0, 0, 0, 0.8);
      }
    }

    .content-bottom {
      display: flex;
      justify-content: end;
      align-items: center;
      color: var(--el-color-primary);
      font-size: 14px;

      .edit-btn {
        display: flex;
        cursor: pointer;
        align-items: center;

        & > span {
          margin-left: 4px;
        }
      }
    }
  }
}
</style>
