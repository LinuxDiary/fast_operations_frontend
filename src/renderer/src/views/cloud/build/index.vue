<template>
  <div class="page_client_config build-container">
    <!-- 客户端列表页面 -->
    <div class="table_date" v-if="!showTaskList">
      <div class="create_btn build-search">
        <el-input
          id="build-search-input"
          placeholder="按名称搜索"
          v-model="searchName"
          suffix-icon="Search"
          clearable
          style="width: 300px"
        >
        </el-input>
      </div>
      <div class="build-warp build-servers" v-loading="tableLoading">
        <el-row :gutter="20" v-if="listData.length > 0">
          <el-col :span="12" v-for="item in listData" :key="item.id">
            <div
              class="build-list build-server-card"
              :class="activeItem === item.id ? 'active' : ''"
              @click="hanldeActiveClick(item)"
            >
              <div class="build-title">
                <span> {{ item.hostname }}</span>
                <component v-if="getSystemIcon(item.os)" :is="getSystemIcon(item.os)" class="system-icon" />
              </div>
              <div class="build-info">
                <div class="info-box">
                  <span class="info-label">IP：</span>
                  <span class="info-value">{{ item.ip }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">系统：</span>
                  <span class="info-value">{{ item.os }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">CPU：</span>
                  <span class="info-value">{{ item.cpu }}%</span>
                </div>
                <div class="info-box">
                  <span class="info-label">内存：</span>
                  <span class="info-value">{{ formatMemory(item.memory) }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">核心数：</span>
                  <span class="info-value">{{ item.cpuCores }}</span>
                </div>
                <div class="info-box">
                  <span class="info-label">磁盘：</span>
                  <span class="info-value">{{ formatMemory(item.disk) }}</span>
                </div>
                <!-- <div class="info-box">
                  <span class="info-label">备注：</span>
                  <span class="info-value">{{ item.remark }}</span>
                </div> -->
              </div>
              <!-- <div class="build-actions">
                <el-button type="primary" size="small" @click.stop="viewTaskList(item)">任务列表</el-button>
              </div> -->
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
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getTaskList } from '@/api';
import taskList from './taskList.vue';
const loading = ref(false);
// 导入系统图标组件
import AmazonIcon from '@/components/svgIcon/amazon.vue';
import DebianIcon from '@/components/svgIcon/debian.vue';
import MacosIcon from '@/components/svgIcon/macos.vue';
import RedhatIcon from '@/components/svgIcon/redhat.vue';
import SuseLinuxIcon from '@/components/svgIcon/suse linux.vue';
import UbuntuIcon from '@/components/svgIcon/ubuntu.vue';
import WindowsIcon from '@/components/svgIcon/windows.vue';
const tableLoading = ref(false);
const searchName = ref('');
const listData = ref<any>([]);

// 任务列表相关状态
const showTaskList = ref(false);
const selectedClient = ref<any>(null);

//默认查询
const getData = () => {
  getList();
};
const getList = async () => {
  tableLoading.value = true;
  try {
    const res = await getTaskList();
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
  selectedClient.value = row;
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

onMounted(async () => {
  getData();
});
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

    .build-title {
      border-radius: 4px 4px 0px 0px;
      padding: 16px 30px;
      background: #d2f2e7;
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
        background: #03bf8a;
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

    .build-info {
      display: flex;
      // margin-top: 20px;
      border-left: 1px solid #dedede;
      border-right: 1px solid #dedede;
      border-bottom: 1px solid #dedede;
      flex-wrap: wrap;
      padding: 16px 30px;
      height: 114px;

      .info-box {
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
