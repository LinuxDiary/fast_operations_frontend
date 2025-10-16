<template>
  <div class="page_client_config build-container">
    <!-- 客户端列表页面 -->
    <div class="table_date" v-if="!showTaskList">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn build-search" style="margin-top: 10px">
        <el-button type="primary" @click="handleAddClick">添加云打包机器</el-button>
      </div>
      <div class="build-warp build-servers" v-loading="tableLoading">
        <el-row :gutter="20" v-if="listData.length > 0">
          <el-col :span="12" v-for="item in listData" :key="item.id">
            <div
              class="build-list build-server-card"
              :class="{ active: activeItem === item.id, online: item.online }"
              @click="hanldeActiveClick(item)"
            >
              <div class="build-title">
                <span> {{ item.online ? item.meta.hostname : '离线' }}</span>
                <component v-if="getSystemIcon(item.meta.os)" :is="getSystemIcon(item.meta.os)" class="system-icon" />
              </div>
              <div class="build-info">
                <div class="info-box">
                  <span class="info-label">IP：</span>
                  <span class="info-value">{{ item.meta.ip }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">系统：</span>
                  <span class="info-value">{{ item.meta.os }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">CPU：</span>
                  <span class="info-value">{{ item.meta.cpu }}%</span>
                </div>
                <div class="info-box">
                  <span class="info-label">内存：</span>
                  <span class="info-value">{{ formatMemory(item.meta.memory) }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">核心数：</span>
                  <span class="info-value">{{ item.meta.cpuCores }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">磁盘：</span>
                  <span class="info-value">{{ formatMemory(item.meta.disk) }}</span>
                </div>
                <!-- <div class="info-box">
                  <span class="info-label">备注：</span>
                  <span class="info-value">{{ item.remark }}</span>
                </div> -->
              </div>
              <div class="info-warp">
                <div class="info-box">
                  <span class="info-label">名称：</span>
                  <span class="info-value">{{ item.name }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">描述：</span>
                  <span class="info-value">{{ item.description }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">api_key：</span>
                  <span class="info-value">{{ item.api_key }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">url：</span>
                  <span class="info-value">{{ item.url }}</span>
                </div>
              </div>
              <div class="build-actions">
                <el-button type="danger" size="small" @click.stop="handleDeleteClick(item)">删除</el-button>
                <!-- <el-button type="success" size="small" @click.stop="handleEditClick(item)">编辑</el-button> -->
                <el-button type="primary" size="small" @click.stop="viewTaskList(item)">任务列表</el-button>
              </div>
            </div>
          </el-col>
        </el-row>
        <el-empty v-else description="暂无数据" style="margin-top: 100px" />
      </div>
    </div>

    <!-- 任务列表页面 -->
    <div class="build-task-container" v-if="showTaskList">
      <div class="task-list-header build-task-header">
        <el-button id="back-to-list-btn" type="default" @click="backToClientList" icon="ArrowLeft"
          >返回客户端列表</el-button
        >
        <span class="client-info">{{ selectedClient?.hostname }} - 任务列表</span>
      </div>
      <taskList :client="selectedClient" />
    </div>
  </div>
  <el-dialog
    v-model="createVisible"
    title="添加云打包机器"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    width="500"
  >
    <el-form :model="formData" :rules="rules" ref="formRef" :label-width="130">
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名称" />
      </el-form-item>
      <el-form-item label="云打包服务地址" prop="url">
        <el-input v-model="formData.url" placeholder="请输入云打包服务地址" />
      </el-form-item>
      <el-form-item label="本服务地址" prop="self_url">
        <el-input v-model="formData.self_url" placeholder="请输入本服务地址" />
      </el-form-item>
      <el-form-item label="密钥" prop="api_key">
        <el-input v-model="formData.api_key" placeholder="请输入API Key" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input v-model="formData.description" placeholder="请输入描述" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="default" @click="createVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm"  :loading="createLoading">确定</el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { ref, onMounted, useTemplateRef } from 'vue';
import { builder, getTaskList } from '@/api';
import taskList from './taskList.vue';
const loading = ref(false);
const formRef = useTemplateRef('formRef');
// 导入系统图标组件
import AmazonIcon from '@/components/svgIcon/amazon.vue';
import DebianIcon from '@/components/svgIcon/debian.vue';
import MacosIcon from '@/components/svgIcon/macos.vue';
import RedhatIcon from '@/components/svgIcon/redhat.vue';
import SuseLinuxIcon from '@/components/svgIcon/suse linux.vue';
import UbuntuIcon from '@/components/svgIcon/ubuntu.vue';
import WindowsIcon from '@/components/svgIcon/windows.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { routeInterceptor } from '@renderer/utils/routeInterceptor';
const tableLoading = ref(false);
const searchName = ref('');
const listData = ref<any>([]);

// 任务列表相关状态
const showTaskList = ref(false);
const selectedClient = ref<any>(null);
const query = ref({
  pageSize: 10,
  page: 1,
});
//默认查询
const getData = () => {
  getList();
};
const getList = async () => {
  tableLoading.value = true;
  try {
    const res = await builder.getList({
      ...query.value,
      ...searchForm.value,
    });
    listData.value = res;
    // listData.value = [{clintId:1}];
  } catch (error) {
  } finally {
    tableLoading.value = false;
  }
};
// 注意：getCloseCallBack函数已在上面重新定义
const activeItem = ref();
const hanldeActiveClick = (row: any) => {
  selectedClient.value = { id: row.id, ...row.meta, clientId: row.clientId };
  showTaskList.value = true;
};

/**
 * 查看任务列表
 * @param client 客户端数据
 */
const viewTaskList = (client: any) => {
  selectedClient.value = client;
  showTaskList.value = true;
};

/**
 * 返回客户端列表
 */
const backToClientList = () => {
  showTaskList.value = false;
  selectedClient.value = null;
};

/**
 * 格式化内存显示
 * @param memory 内存值
 * @returns 格式化后的内存字符串
 */
const formatMemory = (memory: any) => {
  if (!memory && memory !== 0) return '-';

  const memoryNum = parseFloat(memory);
  if (isNaN(memoryNum)) return memory;

  // 如果数值大于等于1024，显示为GB，否则显示为MB
  if (memoryNum >= 1024) {
    return `${(memoryNum / 1024).toFixed(1)}GB`;
  } else {
    return `${memoryNum}MB`;
  }
};

/**
 * 格式化磁盘显示
 * @param disk 磁盘值
 * @returns 格式化后的磁盘字符串
 */
const formatDisk = (disk: any) => {
  if (!disk && disk !== 0) return '-';

  const diskNum = parseFloat(disk);
  if (isNaN(diskNum)) return disk;

  // 如果数值大于等于1024，显示为TB，否则显示为GB
  if (diskNum >= 1024) {
    return `${(diskNum / 1024).toFixed(1)}TB`;
  } else {
    return `${diskNum}GB`;
  }
};

/**
 * 根据系统名称获取对应的图标组件
 * @param osName 系统名称
 * @returns 对应的图标组件
 */
const getSystemIcon = (osName: string) => {
  if (!osName) return null;

  const osLower = osName.toLowerCase();
  console.log('osName', osLower.includes('windows'));

  if (osLower.includes('ubuntu')) return UbuntuIcon;
  if (osLower.includes('debian')) return DebianIcon;
  if (
    osLower.includes('redhat') ||
    osLower.includes('red hat') ||
    osLower.includes('centos') ||
    osLower.includes('rhel')
  )
    return RedhatIcon;
  if (osLower.includes('suse') || osLower.includes('opensuse')) return SuseLinuxIcon;
  if (osLower.includes('windows')) return WindowsIcon;
  if (osLower.includes('macos') || osLower.includes('mac os') || osLower.includes('darwin')) return MacosIcon;
  if (osLower.includes('amazon') || osLower.includes('aws')) return AmazonIcon;

  // 默认返回 null，不显示图标
  return null;
};
const handleSearchClick = () => {
  getList();
};
onMounted(async () => {
  getData();
});

const createVisible = ref(false);
const handleAddClick = () => {
  formData.value.self_url = routeInterceptor.getBaseURL().replace('/api', '');
  isEdit.value = false;
  createVisible.value = true;
};
interface FormData {
  name: string;
  url: string;
  self_url: string;
  description: string;
  api_key: string;
  id?: number;
}
const formData = ref<FormData>({
  name: '',
  url: '',
  self_url: '',
  description: '',
  api_key: '',
});
const rules = ref({
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  url: [{ required: true, message: '请输入URL', trigger: 'blur' }],
  self_url: [{ required: true, message: '请输入Self URL', trigger: 'blur' }],
  description: [{ required: false, message: '请输入描述', trigger: 'blur' }],
  api_key: [{ required: true, message: '请输入API Key', trigger: 'blur' }],
});
const createLoading = ref(false);
const submitForm = async () => {
  if (!formRef.value) return;
  await formRef.value.validate();

  try {
    createLoading.value = true;
    if (isEdit.value) {
      // const params = {
      //   builder_id: formData.value.id,
      //   api_key: formData.value.api_key,
      //   report_url: formData.value.url,
      // };
      await builder.update(formData.value);
    } else {
      await builder.create(formData.value);
    }
    ElMessage.success('创建成功');
    createVisible.value = false;
    getData();
  } catch (error) {
    ElMessage.error('创建失败');
  } finally {
    createLoading.value = false;
  }
};
const handleDeleteClick = async (client: any) => {
  try {
    await ElMessageBox.confirm('确定删除该客户端吗？', '删除确认', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await builder.delete({ id: client.id });
    ElMessage.success('删除成功');
    getData();
  } catch (error) {}
};
const isEdit = ref(false);

const handleEditClick = (client: any) => {
  isEdit.value = true;
  formData.value = {
    ...client,
  };
  createVisible.value = true;
};
const searchForm = ref({
  name: '',
});
const handleResetClick = () => {
  searchForm.value = {
    name: '',
  };
  getList();
};
</script>
<style lang="scss" scoped>
.task-list-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  padding: 16px;
  background: #f5f5f5;
  border-radius: 4px;

  .client-info {
    margin-left: 16px;
    font-size: 16px;
    font-weight: 600;
    color: #333;
  }
}

.build-warp {
  margin-top: 30px;
  min-height: 300px;
  .build-list {
    margin-bottom: 20px;
    // padding: 16px;
    cursor: pointer;

    // border: 1px solid transparent;
    &.active {
      // background: rgba(3, 191, 138, 0.1);
      // box-shadow: 0px 4px 14px 0px rgba(0, 0, 0, 0.08);
      // border: 1px solid #03BF8A;
      border-radius: 4px;
    }

    &:hover {
      // background: rgba(3, 191, 138, 0.1);
      box-shadow: 0px 4px 14px 0px rgba(0, 0, 0, 0.08);
    }
    &.online {
      .build-title {
        background: #d2f2e7;
        &::before {
          content: ' ';
          background: #03bf8a;
        }
      }
    }
    .build-title {
      border-radius: 4px 4px 0px 0px;
      padding: 16px 30px;
      background: #97a19e;
      font-weight: 800;
      font-size: 18px;
      color: rgba(0, 0, 0, 0.8);
      line-height: 18px;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;

      // padding-left: 12px;
      &::before {
        content: ' ';
        width: 6px;
        height: 6px;
        background: #333;
        position: absolute;
        top: 45%;
        left: 16px;
        border-radius: 50%;
      }
      .system-icon {
        width: auto !important;
        height: 20px;
        flex-shrink: 0;
        margin-left: 8px;
      }
    }
    .info-warp {
      border-left: 1px solid #dedede;
      border-right: 1px solid #dedede;
      border-bottom: 1px solid #dedede;
      padding: 6px 30px;
      height: 80px;
      display: flex;
      flex-wrap: wrap;
      .info-box {
        display: flex;
        align-items: center;
        .info-label {
          font-weight: 500;
          font-size: 16px;
          color: #000000;
          margin-right: 6px;
        }

        .info-value {
          font-weight: 500;
          font-size: 16px;
          color: rgba(0, 0, 0, 0.3);
          margin-right: 38px;
        }
      }
    }
    .build-info {
      display: flex;
      // margin-top: 20px;
      border-left: 1px solid #dedede;
      border-right: 1px solid #dedede;
      // border-bottom: 1px solid #dedede;
      flex-wrap: wrap;
      padding: 6px 30px;
      height: 80px;

      .info-box {
        display: flex;
        align-items: center;
        .info-label {
          font-weight: 500;
          font-size: 16px;
          color: #000000;
          margin-right: 6px;
        }

        .info-value {
          font-weight: 500;
          font-size: 16px;
          color: rgba(0, 0, 0, 0.3);
          margin-right: 38px;
        }
      }
    }

    .build-actions {
      padding: 16px 30px;
      border-top: 1px solid #dedede;
      text-align: right;
      background: #fafafa;
      border-radius: 0px 0px 4px 4px;
    }
  }
}
</style>
