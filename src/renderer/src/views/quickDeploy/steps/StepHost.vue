<template>
  <div class="step-host">

    <!-- 加载中 -->
    <div v-if="servicesLoading" class="services-loading">
      <el-icon class="is-loading" size="24"><Loading /></el-icon>
      <span>正在扫描项目服务，请稍候…</span>
    </div>

    <!-- 服务卡片列表 -->
    <template v-else-if="services.length > 0">
      <div v-for="svc in services" :key="svc.id" class="svc-card">

        <!-- 服务头（点击收起/展开） -->
        <div class="svc-card__header" @click="toggleCollapse(svc.id)">
          <el-tag
            :type="svc.service_type === 'frontend' ? 'success' : 'primary'"
            size="small"
            style="flex-shrink:0"
          >{{ svc.service_type === 'frontend' ? '前端' : '后端' }}</el-tag>
          <span class="svc-card__name">{{ svc.service_name }}</span>
          <span class="svc-card__url">{{ svc.resource_url }}</span>
          <el-tag v-if="svc.config_status?.ready" type="success" size="small" style="flex-shrink:0">已就绪</el-tag>
          <el-tooltip
            v-else
            :content="'缺少配置：' + (svc.config_status?.missing ?? []).join('、')"
            placement="top"
          >
            <el-tag type="warning" size="small" style="flex-shrink:0;cursor:default">待配置</el-tag>
          </el-tooltip>
          <el-icon class="collapse-icon" :class="{ 'is-collapsed': collapsedIds.has(svc.id) }">
            <ArrowDown />
          </el-icon>
        </div>

        <!-- 资源列表（可折叠） -->
        <div v-if="svc.resources?.length" v-show="!collapsedIds.has(svc.id)" class="res-list">
          <div v-for="res in svc.resources" :key="res.id" class="res-item">

            <!-- 资源类型标题 -->
            <div class="res-item__title">
              <el-tag size="small" effect="plain" type="info">{{ RESOURCE_LABELS[res.resource_type] || res.resource_type }}</el-tag>
            </div>

            <!-- config_json 字段编辑 -->
            <el-form label-width="140px" label-position="left" size="small" class="res-form">
              <template v-for="(val, key) in res.config_json" :key="key">
                <el-form-item v-if="!HIDDEN_KEYS.includes(String(key))" :label="String(key)">
                  <el-input
                    :model-value="getField(res.id, String(key), val)"
                    :placeholder="val !== null && val !== '' ? String(val) : ''"
                    clearable
                    @update:model-value="setField(res.id, String(key), $event)"
                  />
                </el-form-item>
              </template>
            </el-form>

            <div class="res-item__footer">
              <span class="res-item__id">ID: {{ res.id }}</span>
              <el-button
                type="primary"
                size="small"
                :loading="savingIds.has(res.id)"
                :disabled="!hasChanges(res.id)"
                @click="saveResource(svc, res)"
              >保存修改</el-button>
            </div>

          </div>
        </div>

        <div v-else v-show="!collapsedIds.has(svc.id)" class="res-empty">该服务暂无资源配置</div>

      </div>
    </template>

    <!-- 无服务 -->
    <div v-else class="no-services">
      <el-empty description="请先在第一步完成项目配置，系统将自动扫描服务列表" :image-size="60" />
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { Loading, ArrowDown } from '@element-plus/icons-vue';
import { releaseApi } from '@/api/index';

// ── 折叠状态 ─────────────────────────────────────────────
const collapsedIds = reactive(new Set<string>());
const toggleCollapse = (id: string) => {
  if (collapsedIds.has(id)) collapsedIds.delete(id);
  else collapsedIds.add(id);
};

// 不展示的内部字段（系统自动生成，无需用户编辑）
const HIDDEN_KEYS = ['placeholder', 'run_id'];

const RESOURCE_LABELS: Record<string, string> = {
  cloudflare_domain: 'Cloudflare 域名',
  cloudflare_worker: 'Cloudflare Worker',
  amplify:           'AWS Amplify',
  host:              '云主机',
  ssl_cert:          'SSL 证书',
  registry:          '镜像仓库',
};

const props = defineProps<{
  modelValue: Record<string, any>;
  services: any[];
  servicesLoading?: boolean;
  /** 已创建的项目 ID，保存资源时需要 */
  projectId?: number | null;
}>();

const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

// ── 字段编辑缓存 ─────────────────────────────────────────
// 结构：{ [resourceId]: { [field]: newValue } }
const editingData = reactive<Record<string, Record<string, string>>>({});

const getField = (resId: string, key: string, original: any): string => {
  if (editingData[resId] && key in editingData[resId]) return editingData[resId][key];
  return original !== null && original !== undefined ? String(original) : '';
};

const setField = (resId: string, key: string, value: string) => {
  if (!editingData[resId]) editingData[resId] = {};
  editingData[resId][key] = value;
};

const hasChanges = (resId: string) => !!editingData[resId] && Object.keys(editingData[resId]).length > 0;

// ── 保存资源 config_json ──────────────────────────────────
const savingIds = ref(new Set<string>());

const saveResource = async (svc: any, res: any) => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建，无法保存'); return; }
  const changes = editingData[res.id];
  if (!changes || Object.keys(changes).length === 0) { ElMessage.info('未作任何修改'); return; }

  // 将编辑后的字段合并回原始 config_json
  const newConfigJson = { ...res.config_json };
  for (const [k, v] of Object.entries(changes)) {
    // 尽量保持原始类型（数字/布尔值）
    const original = res.config_json[k];
    if (typeof original === 'number') newConfigJson[k] = Number(v);
    else if (typeof original === 'boolean') newConfigJson[k] = v === 'true';
    else newConfigJson[k] = v;
  }

  savingIds.value.add(res.id);
  try {
    await releaseApi.addResource(props.projectId, svc.id, {
      resource_type: res.resource_type,
      name: res.resource_type,
      config_json: newConfigJson,
    });
    ElMessage.success('保存成功');
    // 本地更新，清除编辑缓存
    res.config_json = newConfigJson;
    delete editingData[res.id];
  } catch (err: any) {
    ElMessage.error(err?.message ?? '保存失败');
  } finally {
    savingIds.value.delete(res.id);
  }
};
</script>

<style scoped lang="scss">
.step-host {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.services-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 120px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.no-services {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}

// ── 服务卡片 ──────────────────────────────────────────────
.svc-card {
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    background: var(--el-fill-color-extra-light);
    border-bottom: 1px solid var(--el-border-color-lighter);
    flex-wrap: wrap;
    cursor: pointer;
    user-select: none;

    &:hover { background: var(--el-fill-color-light); }
  }

  &__name {
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  &__url {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// ── 资源列表 ──────────────────────────────────────────────
.res-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.res-item {
  padding: 14px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &:last-child { border-bottom: none; }

  &__title {
    margin-bottom: 10px;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
  }

  &__id {
    font-size: 11px;
    color: var(--el-text-color-placeholder);
    font-family: monospace;
  }
}

.res-form {
  :deep(.el-form-item) {
    margin-bottom: 8px;
  }
  :deep(.el-form-item__label) {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    font-family: monospace;
  }
}

.collapse-icon {
  margin-left: auto;
  color: var(--el-text-color-secondary);
  transition: transform 0.25s;
  flex-shrink: 0;

  &.is-collapsed { transform: rotate(-90deg); }
}

.res-empty {
  padding: 16px;
  font-size: 13px;
  color: var(--el-text-color-placeholder);
  text-align: center;
}
</style>
