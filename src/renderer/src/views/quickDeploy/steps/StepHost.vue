<template>
  <div class="step-host">

    <!-- 加载中 -->
    <div v-if="servicesLoading" class="services-loading">
      <el-icon class="is-loading" size="24"><Loading /></el-icon>
      <span>正在扫描项目服务，请稍候…</span>
    </div>

    <!-- 服务卡片列表 -->
    <template v-else-if="services.length > 0">
      <!-- 顶部操作：全选切换 -->
      <div class="toolbar">
        <el-checkbox
          :model-value="isAllSelected"
          :indeterminate="isIndeterminate"
          @change="toggleSelectAll"
        >全选（已选 {{ selectedIds.length }} / {{ services.length }}）</el-checkbox>
      </div>

      <div v-for="svc in services" :key="svc.id" class="svc-card">

        <!-- 服务头：勾选 + 点击收起/展开 -->
        <div class="svc-card__header">
          <el-checkbox
            :model-value="selectedIds.includes(svc.id)"
            @change="(v: boolean) => toggleService(svc.id, v)"
            @click.stop
          />
          <div class="svc-card__header-main" @click="toggleCollapse(svc.id)">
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
        </div>

        <!-- 资源列表（可折叠） -->
        <div v-show="!collapsedIds.has(svc.id)" class="svc-card__body">
          <div v-if="svc.resources?.length" class="res-list">
            <div v-for="res in svc.resources" :key="res.id" class="res-item">

              <!-- 资源类型标题 + 删除按钮 -->
              <div class="res-item__title">
                <el-tag size="small" effect="plain" type="info">
                  {{ RESOURCE_LABELS[res.resource_type] || res.resource_type }}
                </el-tag>
                <el-popconfirm
                  title="确认删除该资源？"
                  confirm-button-text="删除"
                  cancel-button-text="取消"
                  @confirm="deleteResource(svc, res)"
                >
                  <template #reference>
                    <el-button
                      type="danger"
                      size="small"
                      link
                      :loading="deletingIds.has(res.id)"
                    >
                      <el-icon><Delete /></el-icon>删除
                    </el-button>
                  </template>
                </el-popconfirm>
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

          <div v-else class="res-empty">该服务暂无资源配置</div>

          <!-- 新增资源操作 -->
          <div class="res-actions">
            <el-dropdown
              trigger="click"
              :disabled="addingServiceId === svc.id"
              @command="(type: string) => addResource(svc, type)"
            >
              <el-button size="small" :loading="addingServiceId === svc.id">
                <el-icon><Plus /></el-icon>添加资源
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="t in ADDABLE_RESOURCE_TYPES"
                    :key="t"
                    :command="t"
                  >{{ RESOURCE_LABELS[t] || t }}</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>

      </div>
    </template>

    <!-- 无服务 -->
    <div v-else class="no-services">
      <el-empty description="请先在第一步完成项目配置，系统将自动扫描服务列表" :image-size="60" />
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { Loading, ArrowDown, Delete, Plus } from '@element-plus/icons-vue';
import { releaseApi } from '@/api/index';

// 不展示的内部字段（系统自动生成，无需用户编辑）
const HIDDEN_KEYS = ['placeholder', 'run_id'];

const RESOURCE_LABELS: Record<string, string> = {
  cloudflare_domain:   'Cloudflare 域名',
  cloudflare_worker:   'Cloudflare Worker',
  amplify:             'AWS Amplify',
  host:                '云主机',
  cloud_host_template: '主机模板',
  ssl_cert:            'SSL 证书',
  registry:            '镜像仓库',
};

// 可由用户手动添加的资源类型
// 注意：后端禁止手动添加 amplify 和 cloudflare_worker（由发布流程自动生成）
const ADDABLE_RESOURCE_TYPES = [
  'cloudflare_domain',
  'registry',
  'host',
  'cloud_host_template',
  'ssl_cert',
];

// 各资源类型默认字段结构，与后端 RESOURCE_TYPE_CONFIG.placeholder_config 对齐
// 用于新增资源时预填，便于用户直接编辑
const RESOURCE_PLACEHOLDER_CONFIG: Record<string, Record<string, any>> = {
  cloudflare_domain:   { zone_id: '', domain: '' },
  registry:            { image: '', full_image: '', repository: '', tag: '', digest: '' },
  host:                { host_id: '', instance_id: '', instance_name: '', host: '', port: 22, username: '' },
  cloud_host_template: { template_id: '', aws_account_id: '', region: '' },
  ssl_cert:            { cert_id: '', cert_name: '', domain: '' },
};

const props = defineProps<{
  modelValue: Record<string, any>;
  services: any[];
  servicesLoading?: boolean;
  /** 已创建的项目 ID，保存资源时需要 */
  projectId?: number | null;
}>();

// ── 折叠状态 ─────────────────────────────────────────────
const collapsedIds = reactive(new Set<string>());
const toggleCollapse = (id: string) => {
  if (collapsedIds.has(id)) collapsedIds.delete(id);
  else collapsedIds.add(id);
};

// ── 服务勾选（与父组件 selectedServiceIds 双向同步） ────
// 父级 deployConfig 是 reactive 对象，v-model 的整体赋值不会生效；
// 这里直接在同一引用上 mutate 数组，才能让勾选/取消都被响应
const selectedIds = computed<string[]>(() => props.modelValue.selectedServiceIds ?? []);

const ensureSelectedArray = (): string[] => {
  if (!Array.isArray(props.modelValue.selectedServiceIds)) {
    props.modelValue.selectedServiceIds = [];
  }
  return props.modelValue.selectedServiceIds;
};

const toggleService = (id: string, checked: boolean) => {
  const arr = ensureSelectedArray();
  const idx = arr.indexOf(id);
  if (checked && idx === -1) arr.push(id);
  else if (!checked && idx !== -1) arr.splice(idx, 1);
};

const isAllSelected = computed(() =>
  props.services.length > 0 && selectedIds.value.length === props.services.length,
);
const isIndeterminate = computed(() =>
  selectedIds.value.length > 0 && selectedIds.value.length < props.services.length,
);

const toggleSelectAll = (v: boolean | string | number) => {
  const arr = ensureSelectedArray();
  arr.splice(0, arr.length);
  if (v) arr.push(...props.services.map((s) => s.id));
};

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

  // 将编辑后的字段合并回原始 config_json，尽量保留原类型
  const newConfigJson = { ...res.config_json };
  for (const [k, v] of Object.entries(changes)) {
    const original = res.config_json[k];
    if (typeof original === 'number') newConfigJson[k] = Number(v);
    else if (typeof original === 'boolean') newConfigJson[k] = v === 'true';
    else newConfigJson[k] = v;
  }

  savingIds.value.add(res.id);
  try {
    await releaseApi.updateResource(props.projectId, svc.id, res.id, {
      config_json: newConfigJson,
    });
    ElMessage.success('保存成功');
    res.config_json = newConfigJson;
    delete editingData[res.id];
  } catch (err: any) {
    ElMessage.error(err?.message ?? '保存失败');
  } finally {
    savingIds.value.delete(res.id);
  }
};

// ── 删除资源 ──────────────────────────────────────────────
const deletingIds = ref(new Set<string>());

const deleteResource = async (svc: any, res: any) => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建'); return; }
  deletingIds.value.add(res.id);
  try {
    await releaseApi.deleteResources(props.projectId, svc.id, [res.id]);
    // 本地更新服务的 resources 数组
    svc.resources = (svc.resources ?? []).filter((r: any) => r.id !== res.id);
    delete editingData[res.id];
    ElMessage.success('删除成功');
  } catch (err: any) {
    ElMessage.error(err?.message ?? '删除失败');
  } finally {
    deletingIds.value.delete(res.id);
  }
};

// ── 新增资源 ──────────────────────────────────────────────
const addingServiceId = ref<string | null>(null);

const addResource = async (svc: any, resourceType: string) => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建'); return; }
  addingServiceId.value = svc.id;
  try {
    // 带上 placeholder 标记 + 类型默认字段，便于用户在编辑区看到待填字段
    const configJson = {
      placeholder: true,
      ...(RESOURCE_PLACEHOLDER_CONFIG[resourceType] ?? {}),
    };
    const created = await releaseApi.addResource(props.projectId, svc.id, {
      resource_type: resourceType,
      config_json: configJson,
    });
    if (!svc.resources) svc.resources = [];
    svc.resources.push(created);
    ElMessage.success('添加成功，请填写配置后保存');
  } catch (err: any) {
    ElMessage.error(err?.message ?? '添加资源失败');
  } finally {
    addingServiceId.value = null;
  }
};
</script>

<style scoped lang="scss">
.step-host {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  padding: 0 4px;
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
    gap: 10px;
    padding: 12px 16px;
    background: var(--el-fill-color-extra-light);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  &__header-main {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    cursor: pointer;
    user-select: none;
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

  &__body {
    display: flex;
    flex-direction: column;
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
    display: flex;
    align-items: center;
    justify-content: space-between;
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

.res-actions {
  padding: 10px 16px;
  border-top: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-extra-light);
}
</style>
