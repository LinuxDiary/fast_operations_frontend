<template>
  <div class="step-host">
    <div class="step-section-title">选择云主机方式</div>

    <!-- 模式选项卡 -->
    <div class="host-mode-cards">
      <div
        v-for="mode in hostModes"
        :key="mode.value"
        class="host-mode-card"
        :class="{ 'is-active': config.hostMode === mode.value }"
        @click="config.hostMode = mode.value"
      >
        <el-icon size="22" class="host-mode-card__icon"><component :is="mode.icon" /></el-icon>
        <div class="host-mode-card__title">{{ mode.label }}</div>
        <div class="host-mode-card__desc">{{ mode.desc }}</div>
      </div>
    </div>

    <!-- 绑定现有云主机 -->
    <template v-if="config.hostMode === 'existing'">
      <div class="panel">
        <div class="panel__toolbar">
          <el-input v-model="hostKeyword" placeholder="搜索主机名称 / IP" clearable style="width: 260px" @input="debouncedSearch" />
          <el-button :loading="hostLoading" @click="loadHosts">
            <el-icon><Refresh /></el-icon>
          </el-button>
        </div>
        <el-table
          :data="hostList"
          v-loading="hostLoading"
          border
          highlight-current-row
          @current-change="onHostSelect"
          max-height="300"
        >
          <el-table-column width="40" align="center">
            <template #default="{ row }">
              <el-radio :model-value="config.selectedHost?.id" :label="row.id" @change="onHostSelect(row)" />
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称" min-width="140" show-overflow-tooltip />
          <el-table-column prop="region" label="区域" width="110" />
          <el-table-column label="IP" width="140">
            <template #default="{ row }">{{ row.public_ip || row.private_ip || '-' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.instance_state === 'running' ? 'success' : 'info'" size="small">{{ row.instance_state || '-' }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
        <div v-if="config.selectedHost" class="selected-hint">
          <el-icon color="var(--el-color-success)"><CircleCheckFilled /></el-icon>
          已选：{{ config.selectedHost.name }}
        </div>
      </div>
    </template>

    <!-- 使用开机模版 -->
    <template v-else-if="config.hostMode === 'template'">
      <div class="panel">
        <div v-if="templateLoading" class="template-loading">
          <el-icon class="is-loading"><Loading /></el-icon> 加载模版中...
        </div>
        <div v-else-if="templates.length === 0" class="template-empty">
          <el-empty description="暂无开机模版" :image-size="50" />
        </div>
        <div v-else class="template-grid">
          <div
            v-for="t in templates"
            :key="t.id"
            class="template-card"
            :class="{ 'is-active': config.selectedTemplate?.id === t.id }"
            @click="config.selectedTemplate = t"
          >
            <div class="template-card__name">{{ t.name }}</div>
            <div class="template-card__meta">
              <el-tag size="small" type="info">{{ t.instance_type || '-' }}</el-tag>
              <span class="template-card__region">{{ t.region || '-' }}</span>
            </div>
            <div class="template-card__desc">{{ t.description || '无描述' }}</div>
          </div>
        </div>
      </div>
    </template>

    <!-- 新建云主机 -->
    <template v-else>
      <div class="panel">
        <el-alert type="info" :closable="false" style="margin-bottom: 16px">
          将在部署时自动按以下配置创建云主机
        </el-alert>
        <el-form :model="config.newHostForm" label-width="100px" label-position="left">
          <el-form-item label="AWS 账号">
            <selectAwsAccount v-model="config.newHostForm.aws_account_id" style="width: 100%" />
          </el-form-item>
          <el-form-item label="区域">
            <el-select v-model="config.newHostForm.region" placeholder="请选择区域" filterable style="width: 100%">
              <el-option v-for="r in awsRegions" :key="r.value" :label="`${r.label}（${r.value}）`" :value="r.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="实例类型">
            <el-input v-model="config.newHostForm.instance_type" placeholder="例如：t3.micro" />
          </el-form-item>
        </el-form>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Refresh, CircleCheckFilled, Loading } from '@element-plus/icons-vue';
import selectAwsAccount from '@/components/selectAwsAccount/index.vue';
import { getCloudHost, hostTemplate } from '@/api/index';
import { AWS_REGION_MAP } from '@/utils/aws-regions';

const props = defineProps<{ modelValue: Record<string, any> }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

const config = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

// ── 模式定义 ──────────────────────────────────────────────
const hostModes = [
  { value: 'existing', label: '绑定现有主机', desc: '从已有云主机中选择绑定', icon: 'Server' },
  { value: 'template', label: '使用开机模版', desc: '按模版配置自动启动主机', icon: 'CopyDocument' },
  { value: 'new', label: '新建云主机', desc: '在部署时自动创建新主机', icon: 'CirclePlus' },
];

// ── AWS 区域 ──────────────────────────────────────────────
const awsRegions = Object.entries(AWS_REGION_MAP).map(([value, label]) => ({ value, label }));

// ── 现有云主机 ─────────────────────────────────────────────
const hostList = ref<any[]>([]);
const hostLoading = ref(false);
const hostKeyword = ref('');
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const loadHosts = async () => {
  hostLoading.value = true;
  try {
    const res = await getCloudHost({ page: 1, size: 50, name: hostKeyword.value });
    hostList.value = Array.isArray(res?.list) ? res.list : (Array.isArray(res) ? res : []);
  } finally {
    hostLoading.value = false;
  }
};

const debouncedSearch = () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(loadHosts, 400);
};

const onHostSelect = (row: any) => {
  if (!row) return;
  config.value.selectedHost = row;
};

// ── 开机模版 ──────────────────────────────────────────────
const templates = ref<any[]>([]);
const templateLoading = ref(false);

const loadTemplates = async () => {
  templateLoading.value = true;
  try {
    const res = await hostTemplate.getList({ page: 1, size: 50 });
    templates.value = Array.isArray(res?.list) ? res.list : (Array.isArray(res) ? res : []);
  } finally {
    templateLoading.value = false;
  }
};

onMounted(() => {
  loadHosts();
  loadTemplates();
});
</script>

<style scoped lang="scss">
.step-host {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.step-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.host-mode-cards {
  display: flex;
  gap: 12px;
}

.host-mode-card {
  flex: 1;
  padding: 14px 16px;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  text-align: center;
  transition: border-color 0.2s, background 0.2s;

  &:hover { border-color: var(--el-color-primary-light-3); }

  &.is-active {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &__icon {
    color: var(--el-color-primary);
    margin-bottom: 6px;
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-bottom: 4px;
  }

  &__desc {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }
}

.panel {
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 16px;

  &__toolbar {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
  }
}

.selected-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 13px;
  color: var(--el-color-success);
}

.template-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 24px;
  justify-content: center;
  color: var(--el-text-color-secondary);
}

.template-empty {
  display: flex;
  justify-content: center;
  padding: 16px;
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}

.template-card {
  padding: 12px 14px;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;

  &:hover { border-color: var(--el-color-primary-light-3); }

  &.is-active {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &__name {
    font-size: 13px;
    font-weight: 500;
    color: var(--el-text-color-primary);
    margin-bottom: 6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
  }

  &__region {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }

  &__desc {
    font-size: 11px;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
