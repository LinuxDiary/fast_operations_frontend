<template>
  <!-- 展示模式 -->
  <div v-if="displayMode" class="display-mode">
    <el-tooltip effect="light" placement="top" :disabled="totalCount === 0">
      <template #content>
        <div class="tooltip-content">
          <div v-if="selectedHostList.length > 0" class="host-section">
            <div class="section-title">服务器 ({{ selectedHostList.length }})</div>
            <div class="host-list">
              <div v-for="host in selectedHostList" :key="host.id" class="host-item">
                <el-tag>{{ host.name }}</el-tag>
              </div>
            </div>
          </div>
          <div v-if="selectedCloudHostList.length > 0" class="host-section">
            <div class="section-title">云主机 ({{ selectedCloudHostList.length }})</div>
            <div class="host-list">
              <div v-for="host in selectedCloudHostList" :key="host.id" class="host-item">
                <el-tag>{{ host.name || host.instance_id }}</el-tag>
              </div>
            </div>
          </div>
          <div v-if="totalCount === 0" class="empty-tip">暂无选择的主机</div>
        </div>
      </template>
      <div class="display-icon" @click.stop="handleDisplayModeClick">
        <el-icon>
          <Monitor />
        </el-icon>
        <span class="count">({{ totalCount }})</span>
      </div>
    </el-tooltip>
  </div>
  <!-- 编辑模式 -->
  <div class="host-check-box" v-else>
    <el-form-item label="服务器:" prop="hosts">
      <template #label>
        <div class="label-box">
          服务器
          <el-tooltip content="分组和脚本的服务器云主机都不选则本地运行" placement="top">
            <el-icon>
              <Warning />
            </el-icon>
          </el-tooltip>
        </div>
      </template>
      <el-checkbox-group
        :disabled="disabled"
        v-model="checkedHosts"
        @change="handleHostChange"
        v-if="hostCheckList.length > 0"
      >
        <el-checkbox v-for="host in hostCheckList" :label="host.id" :key="host.id">{{ host.name }}</el-checkbox>
      </el-checkbox-group>
      <div v-else class="empty-tip">暂无选择的服务器</div>
    </el-form-item>
    <el-form-item label="云主机:" prop="cloudHosts">
      <template #label>
        <div class="label-box">
          云主机
          <el-tooltip content="分组和脚本的服务器云主机都不选则本地运行" placement="top">
            <el-icon>
              <Warning />
            </el-icon>
          </el-tooltip>
        </div>
      </template>
      <el-checkbox-group
        :disabled="disabled"
        v-model="checkedCloudHosts"
        @change="handleCloudHostChange"
        v-if="CloudCheckList.length > 0"
      >
        <el-checkbox v-for="host in CloudCheckList" :label="host.id" :key="host.id">{{
          host.name || host.instance_id
        }}</el-checkbox>
      </el-checkbox-group>
      <div v-else class="empty-tip">暂无选择的云主机</div>
    </el-form-item>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Monitor, Warning } from '@element-plus/icons-vue';
import { useHostCacheStore } from '@/stores/hostCache';

const props = defineProps({
  hosts: {
    type: Array,
    default: () => [],
  },
  cloudHosts: {
    type: Array,
    default: () => [],
  },
  displayMode: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});
const checkedHosts = defineModel('checkedHosts', {
  type: Array,
  default: () => [],
});
const checkedCloudHosts = defineModel('checkedCloudHosts', {
  type: Array,
  default: () => [],
});

// 使用缓存store
const hostCacheStore = useHostCacheStore();
const hostList = ref<any[]>([]);
const CloudList = ref<any[]>([]);
const hostCheckList = computed(() => {
  return hostList.value.filter((item: any) => {
    return props.hosts.includes(item.id);
  });
});
const CloudCheckList = computed(() => {
  return CloudList.value.filter((item: any) => {
    return props.cloudHosts.includes(item.id);
  });
});

// 已选择的主机列表
const selectedHostList = computed(() => {
  // return hostList.value.filter((item: any) => {
  //   return checkedHosts.value.includes(item.id);
  // });
  return hostCheckList.value.filter((item: any) => {
    return checkedHosts.value.includes(item.id);
  });
});
const selectedCloudHostList = computed(() => {
  // return CloudList.value.filter((item: any) => {
  //   return checkedCloudHosts.value.includes(item.id);
  // });
  return CloudCheckList.value.filter((item: any) => {
    return checkedCloudHosts.value.includes(item.id);
  });
});

// 计算总数量
const totalCount = computed(() => {
  return selectedHostList.value.length + selectedCloudHostList.value.length;
});
const getAllList = async () => {
  try {
    const { hostList: hosts, cloudHostList: cloudHosts } = await hostCacheStore.getAllHostData();
    hostList.value = hosts;
    CloudList.value = cloudHosts;
  } catch (error) {
    console.error('获取主机数据失败:', error);
  }
};
onMounted(() => {
  getAllList();
});
const emit = defineEmits(['modeClick']);
const handleDisplayModeClick = () => {
  emit('modeClick');
};
// 处理服务器选择变化
const handleHostChange = (val: string[]) => {
  checkedHosts.value = val;
};

// 处理云主机选择变化
const handleCloudHostChange = (val: string[]) => {
  checkedCloudHosts.value = val;
};
</script>
<style scoped lang="scss">
.label-box {
  display: flex;
  align-items: center;

  .el-icon {
    margin-left: 4px;
  }
}

.host-check-box {
  max-height: 300px;
  overflow: auto;
}

// 展示模式样式
.display-mode {
  .display-icon {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 8px;
    height: 30px;
    box-sizing: border-box;
    // background-color: #f5f7fa;
    color: #2193ff;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.3s;

    &:hover {
      background-color: #e4e7ed;
    }

    .el-icon {
      color: #2193ff;
      font-size: 16px;
    }

    .count {
      color: #2193ff;
      font-size: 16px;
      line-height: 18px;
      font-weight: 500;
    }
  }
}

// 气泡内容样式
.tooltip-content {
  max-width: 300px;

  .host-section {
    margin-bottom: 12px;

    &:last-child {
      margin-bottom: 0;
    }

    .section-title {
      text-align: center;
      font-weight: 600;
      color: #303133;
      margin-bottom: 6px;
      font-size: 14px;
    }

    .host-list {
      .host-item {
        padding: 2px 0;
        color: #606266;
        font-size: 13px;
        line-height: 1.4;
      }
    }
  }

  .empty-tip {
    color: #909399;
    font-size: 13px;
    text-align: center;
    padding: 8px 0;
  }
}
</style>
