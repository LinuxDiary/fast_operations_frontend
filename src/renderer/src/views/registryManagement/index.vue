<template>
  <div class="registry-management">

    <!-- ===== 仓库列表视图 ===== -->
    <template v-if="view === 'catalog'">
      <el-form :inline="true" :model="catalogQuery" class="search-form">
        <el-form-item label="仓库名称">
          <el-input
            v-model="catalogQuery.keyword"
            style="width: 240px"
            placeholder="搜索仓库名称"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadCatalog(true)">查询</el-button>
          <el-button @click="resetCatalog">重置</el-button>
        </el-form-item>
      </el-form>

      <div class="table-toolbar">
        <span class="total-text">共 {{ allRepositories.length }} 个仓库</span>
        <el-button :loading="catalogLoading" @click="loadCatalog(true)">刷新</el-button>
      </div>

      <el-table
        :data="filteredRepositories"
        v-loading="catalogLoading"
        style="height: calc(100vh - 300px); overflow: auto"
        row-class-name="clickable-row"
        @row-click="openRepository"
      >
        <el-table-column label="仓库名称" prop="name" min-width="260">
          <template #default="{ row }">
            <el-button type="primary" link @click.stop="openRepository(row)">{{ row.name }}</el-button>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link class="but-operation" @click.stop="openRepository(row)">
              查看标签
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 游标分页：加载更多 -->
      <div v-if="catalogNextCursor" class="load-more">
        <el-button :loading="catalogLoading" @click="loadCatalog(false)">加载更多</el-button>
      </div>
    </template>

    <!-- ===== 标签列表视图 ===== -->
    <template v-else-if="view === 'tags'">
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item>
          <el-button type="primary" link @click="backToCatalog">仓库列表</el-button>
        </el-breadcrumb-item>
        <el-breadcrumb-item>{{ currentRepository }}</el-breadcrumb-item>
      </el-breadcrumb>

      <el-form :inline="true" :model="tagsQuery" class="search-form">
        <el-form-item label="标签名称">
          <el-input
            v-model="tagsQuery.keyword"
            style="width: 240px"
            placeholder="搜索标签名称"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="filterTags">查询</el-button>
          <el-button @click="resetTags">重置</el-button>
        </el-form-item>
      </el-form>

      <div class="table-toolbar">
        <span class="total-text">共 {{ allTags.length }} 个标签</span>
        <el-button :loading="tagsLoading" @click="loadTags(true)">刷新</el-button>
      </div>

      <el-table
        :data="filteredTags"
        v-loading="tagsLoading"
        style="height: calc(100vh - 340px); overflow: auto"
      >
        <el-table-column label="标签名称" min-width="260">
          <template #default="{ row }">
            <div class="tag-name-cell">
              <el-tag size="small" type="info" class="tag-label">{{ row.name }}</el-tag>
              <el-tooltip
                :content="copiedTag === row.name ? '已复制！' : `复制 docker pull 命令`"
                placement="top"
                :hide-after="copiedTag === row.name ? 1500 : 0"
              >
                <el-button
                  size="small"
                  class="copy-btn"
                  :class="{ copied: copiedTag === row.name }"
                  @click="copyTag(row.name)"
                >
                  <el-icon v-if="copiedTag !== row.name"><CopyDocument /></el-icon>
                  <el-icon v-else><Check /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              link
              class="but-operation"
              @click="openManifest(row.name)"
            >
              查看详情
            </el-button>
            <el-button
              type="success"
              link
              class="but-operation"
              @click="openPushDialog(row.name)"
            >
              推送
            </el-button>
            <el-button
              type="danger"
              link
              class="but-operation"
              style="border-color: #f5414f"
              @click="handleDeleteTag(row.name)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 游标分页：加载更多 -->
      <div v-if="tagsNextCursor" class="load-more">
        <el-button :loading="tagsLoading" @click="loadTags(false)">加载更多</el-button>
      </div>
    </template>

    <!-- ===== 推送到远端仓库弹窗 ===== -->
    <el-dialog
      v-model="pushDialogVisible"
      :title="`推送镜像 — ${currentRepository}:${pushTag}`"
      width="560px"
      :close-on-click-modal="false"
      destroy-on-close
      @close="handlePushClose"
    >
      <!-- 参数表单 -->
      <el-form
        v-if="!pushing && pushLogs.length === 0"
        ref="pushFormRef"
        :model="pushForm"
        :rules="pushRules"
        label-width="100px"
      >
        <el-form-item label="远端仓库地址" prop="remote_pointer">
          <el-input
            v-model="pushForm.remote_pointer"
            placeholder="如：https://registry.example.com"
            clearable
          />
        </el-form-item>
        <el-form-item label="账号" prop="remote_username">
          <el-input v-model="pushForm.remote_username" placeholder="远端仓库账号" clearable />
        </el-form-item>
        <el-form-item label="密码" prop="remote_password">
          <el-input
            v-model="pushForm.remote_password"
            placeholder="远端仓库密码或 Token"
            type="password"
            show-password
            clearable
          />
        </el-form-item>

        <!-- 高级选项折叠区 -->
        <div class="advanced-toggle" @click="pushShowAdvanced = !pushShowAdvanced">
          <el-icon class="advanced-icon" :class="{ 'is-open': pushShowAdvanced }">
            <ArrowRight />
          </el-icon>
          <span>高级选项</span>
        </div>

        <template v-if="pushShowAdvanced">
          <el-form-item label="远端仓库名" prop="remote_repository">
            <el-input
              v-model="pushForm.remote_repository"
              :placeholder="`默认与源仓库名一致（${currentRepository}）`"
              clearable
            />
          </el-form-item>
          <el-form-item label="远端标签" prop="remote_tag">
            <el-input
              v-model="pushForm.remote_tag"
              :placeholder="`默认与源标签一致（${pushTag}）`"
              clearable
            />
          </el-form-item>
        </template>
      </el-form>

      <!-- 推送日志 -->
      <div v-if="pushing || pushLogs.length > 0" class="log-container">
        <div class="log-header">
          <span class="log-title">推送日志</span>
          <el-tag v-if="pushing" type="warning" size="small" effect="light">推送中…</el-tag>
          <el-tag v-else-if="pushResult === 'done'" type="success" size="small" effect="light">推送完成</el-tag>
          <el-tag v-else-if="pushResult === 'error'" type="danger" size="small" effect="light">推送失败</el-tag>
          <el-button link size="small" style="margin-left: auto" @click="copyPushLogs">复制日志</el-button>
        </div>
        <div ref="pushLogBoxRef" class="log-box">
          <div
            v-for="(line, i) in pushLogs"
            :key="i"
            :class="['log-line', line.type]"
          >{{ line.text }}</div>
        </div>
      </div>

      <template #footer>
        <template v-if="!pushing && pushLogs.length === 0">
          <el-button @click="pushDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="startPush">推送</el-button>
        </template>
        <template v-else-if="pushing">
          <el-button type="danger" plain @click="cancelPush">中止</el-button>
        </template>
        <template v-else>
          <el-button @click="resetPushForm">重新配置</el-button>
          <el-button type="primary" @click="pushDialogVisible = false">关闭</el-button>
        </template>
      </template>
    </el-dialog>

    <!-- ===== Manifest 详情弹窗 ===== -->
    <el-dialog
      v-model="manifestDialogVisible"
      :title="`镜像详情 — ${currentRepository}:${currentTag}`"
      width="760px"
      top="6vh"
      destroy-on-close
    >
      <div v-loading="manifestLoading">
        <template v-if="manifestData">
          <!-- 基本信息 -->
          <el-descriptions :column="1" border class="manifest-desc">
            <el-descriptions-item label="仓库">{{ manifestData.repository }}</el-descriptions-item>
            <el-descriptions-item label="引用">{{ manifestData.reference }}</el-descriptions-item>
            <el-descriptions-item label="Digest">
              <span class="mono-text">{{ manifestData.digest ?? '-' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="Media Type">
              <el-tag size="small" type="info">{{ manifestData.mediaType ?? '-' }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="Schema Version">
              {{ manifestData.schemaVersion ?? '-' }}
            </el-descriptions-item>
          </el-descriptions>

          <!-- 层信息 -->
          <el-collapse v-model="manifestCollapse" class="manifest-collapse">
            <el-collapse-item
              v-if="manifestData.layers?.length"
              :title="`Layers（${manifestData.layers.length} 层）`"
              name="layers"
            >
              <el-table :data="manifestData.layers" size="small">
                <el-table-column label="Digest" prop="digest" min-width="300">
                  <template #default="{ row }">
                    <span class="mono-text small">{{ row.digest }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="大小" prop="size" width="120">
                  <template #default="{ row }">{{ formatSize(row.size) }}</template>
                </el-table-column>
                <el-table-column label="Media Type" prop="mediaType" min-width="180" />
              </el-table>
            </el-collapse-item>

            <el-collapse-item
              v-if="manifestData.manifests?.length"
              :title="`Manifests（${manifestData.manifests.length} 项）`"
              name="manifests"
            >
              <el-table :data="manifestData.manifests" size="small">
                <el-table-column label="Digest" prop="digest" min-width="300">
                  <template #default="{ row }">
                    <span class="mono-text small">{{ row.digest }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="Platform" min-width="180">
                  <template #default="{ row }">
                    {{ row.platform ? `${row.platform.os}/${row.platform.architecture}` : '-' }}
                  </template>
                </el-table-column>
                <el-table-column label="大小" prop="size" width="120">
                  <template #default="{ row }">{{ formatSize(row.size) }}</template>
                </el-table-column>
              </el-table>
            </el-collapse-item>

            <!-- 原始 JSON -->
            <el-collapse-item title="原始 JSON" name="raw">
              <pre class="raw-json">{{ JSON.stringify(manifestData.raw, null, 2) }}</pre>
            </el-collapse-item>
          </el-collapse>
        </template>
      </div>

      <template #footer>
        <el-button
          type="danger"
          :loading="deleteManifestLoading"
          :disabled="!manifestData?.digest"
          @click="handleDeleteManifest"
        >
          删除 Manifest
        </el-button>
        <el-button @click="manifestDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CopyDocument, Check, ArrowRight } from '@element-plus/icons-vue';
import { registry } from '@/api';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';
import { windowCommunication } from '@/utils/windowCommunication';

// ─── 视图状态 ──────────────────────────────────────────────────
type View = 'catalog' | 'tags';
const view = ref<View>('catalog');
const currentRepository = ref('');

// ─── 仓库列表 ─────────────────────────────────────────────────
const allRepositories = ref<{ name: string }[]>([]);
const catalogLoading = ref(false);
const catalogNextCursor = ref<string | null>(null);
const catalogQuery = ref({ keyword: '' });

const filteredRepositories = computed(() => {
  const kw = catalogQuery.value.keyword.trim().toLowerCase();
  if (!kw) return allRepositories.value;
  return allRepositories.value.filter(r => r.name.toLowerCase().includes(kw));
});

const loadCatalog = async (reset: boolean) => {
  if (catalogLoading.value) return;
  try {
    catalogLoading.value = true;
    const last = reset ? undefined : catalogNextCursor.value ?? undefined;
    const res = await registry.catalog({ limit: 100, last });
    const repos: { name: string }[] = (res.repositories ?? []).map((name: string) => ({ name }));
    allRepositories.value = reset ? repos : [...allRepositories.value, ...repos];
    catalogNextCursor.value = res.pagination?.next ?? null;
  } catch {
    ElMessage.error('获取仓库列表失败');
  } finally {
    catalogLoading.value = false;
  }
};

const resetCatalog = () => {
  catalogQuery.value.keyword = '';
};

// ─── 进入仓库 → 标签视图 ──────────────────────────────────────
const openRepository = (row: { name: string }) => {
  currentRepository.value = row.name;
  view.value = 'tags';
  loadTags(true);
};

const backToCatalog = () => {
  view.value = 'catalog';
  currentTag.value = '';
};

// ─── 标签列表 ─────────────────────────────────────────────────
const allTags = ref<{ name: string }[]>([]);
const filteredTags = ref<{ name: string }[]>([]);
const tagsLoading = ref(false);
const tagsNextCursor = ref<string | null>(null);
const tagsQuery = ref({ keyword: '' });

const filterTags = () => {
  const kw = tagsQuery.value.keyword.trim().toLowerCase();
  filteredTags.value = kw
    ? allTags.value.filter(t => t.name.toLowerCase().includes(kw))
    : [...allTags.value];
};

const resetTags = () => {
  tagsQuery.value.keyword = '';
  filteredTags.value = [...allTags.value];
};

const loadTags = async (reset: boolean) => {
  if (tagsLoading.value) return;
  try {
    tagsLoading.value = true;
    const last = reset ? undefined : tagsNextCursor.value ?? undefined;
    const res = await registry.tags({ repository: currentRepository.value, limit: 100, last });
    const tags: { name: string }[] = (res.tags ?? []).map((t: string) => ({ name: t }));
    allTags.value = reset ? tags : [...allTags.value, ...tags];
    tagsNextCursor.value = res.pagination?.next ?? null;
    filterTags();
  } catch {
    ElMessage.error('获取标签列表失败');
  } finally {
    tagsLoading.value = false;
  }
};

// ─── 删除标签 ─────────────────────────────────────────────────
const handleDeleteTag = async (tag: string) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除标签 "${tag}" 吗？此操作将删除对应的 manifest，不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    );
    await registry.deleteTag({ repository: currentRepository.value, tag });
    ElMessage.success('标签删除成功');
    loadTags(true);
  } catch (err: any) {
    if (err !== 'cancel') ElMessage.error('删除失败');
  }
};

// ─── Manifest 详情弹窗 ────────────────────────────────────────
const manifestDialogVisible = ref(false);
const manifestLoading = ref(false);
const manifestData = ref<any>(null);
const currentTag = ref('');
const manifestCollapse = ref(['layers']);
const deleteManifestLoading = ref(false);

const openManifest = async (tag: string) => {
  currentTag.value = tag;
  manifestData.value = null;
  manifestDialogVisible.value = true;
  manifestLoading.value = true;
  try {
    const res = await registry.manifest({ repository: currentRepository.value, reference: tag });
    manifestData.value = res;
    // 有 layers 就展开 layers，否则展开 manifests
    if (res.layers?.length) {
      manifestCollapse.value = ['layers'];
    } else if (res.manifests?.length) {
      manifestCollapse.value = ['manifests'];
    } else {
      manifestCollapse.value = ['raw'];
    }
  } catch {
    ElMessage.error('获取 manifest 详情失败');
    manifestDialogVisible.value = false;
  } finally {
    manifestLoading.value = false;
  }
};

const handleDeleteManifest = async () => {
  if (!manifestData.value?.digest) return;
  try {
    await ElMessageBox.confirm(
      `确定要删除 manifest（digest: ${manifestData.value.digest.slice(0, 20)}...）吗？`,
      '删除确认',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    );
    deleteManifestLoading.value = true;
    await registry.deleteManifest({
      repository: currentRepository.value,
      reference: manifestData.value.digest,
    });
    ElMessage.success('manifest 删除成功');
    manifestDialogVisible.value = false;
    loadTags(true);
  } catch (err: any) {
    if (err !== 'cancel') ElMessage.error('删除失败');
  } finally {
    deleteManifestLoading.value = false;
  }
};

// ─── 复制标签 pull 命令 ───────────────────────────────────────
const copiedTag = ref('');

const copyTag = async (tag: string) => {
  const pullCmd = `docker pull ${currentRepository.value}:${tag}`;
  try {
    await navigator.clipboard.writeText(pullCmd);
    copiedTag.value = tag;
    setTimeout(() => {
      if (copiedTag.value === tag) copiedTag.value = '';
    }, 2000);
  } catch {
    ElMessage.error('复制失败，请手动复制');
  }
};

// ─── 推送到远端仓库 ──────────────────────────────────────────
interface PushLogLine {
  text: string;
  type: 'info' | 'done' | 'error';
}

const pushDialogVisible = ref(false);
const pushTag = ref('');
const pushing = ref(false);
const pushResult = ref<'done' | 'error' | ''>('');
const pushLogs = ref<PushLogLine[]>([]);
const pushFormRef = ref();
const pushLogBoxRef = ref<HTMLElement>();
let pushAbortController: AbortController | null = null;

const pushShowAdvanced = ref(false);
const pushForm = reactive({
  remote_pointer:    '',
  remote_username:   '',
  remote_password:   '',
  remote_repository: '',
  remote_tag:        '',
});
const pushRules = {
  remote_pointer:  [{ required: true, message: '请填写远端仓库地址', trigger: 'blur' }],
  remote_username: [{ required: true, message: '请填写账号',         trigger: 'blur' }],
  remote_password: [{ required: true, message: '请填写密码',         trigger: 'blur' }],
};

const openPushDialog = (tag: string) => {
  pushTag.value = tag;
  pushLogs.value = [];
  pushResult.value = '';
  pushShowAdvanced.value = false;
  pushForm.remote_pointer    = '';
  pushForm.remote_username   = '';
  pushForm.remote_password   = '';
  pushForm.remote_repository = '';
  pushForm.remote_tag        = '';
  pushDialogVisible.value = true;
};

const appendPushLog = (text: string, type: PushLogLine['type'] = 'info') => {
  pushLogs.value.push({ text, type });
  nextTick(() => {
    if (pushLogBoxRef.value) {
      pushLogBoxRef.value.scrollTop = pushLogBoxRef.value.scrollHeight;
    }
  });
};

const startPush = async () => {
  await pushFormRef.value?.validate();

  pushing.value = true;
  pushResult.value = '';
  pushLogs.value = [];
  pushAbortController = new AbortController();

  const store = useUserStore();
  const baseUrl = routeInterceptor.getBaseURL();

  try {
    const response = await fetch(`${baseUrl}/registry/remote-push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: store.token },
      body: JSON.stringify({
        repository: currentRepository.value,
        reference: pushTag.value,
        remote_endpoint: pushForm.remote_pointer,
        remote_username: pushForm.remote_username,
        remote_password: pushForm.remote_password,
        ...(pushForm.remote_repository ? { remote_repository: pushForm.remote_repository } : {}),
        ...(pushForm.remote_tag        ? { remote_tag:        pushForm.remote_tag }        : {}),
        stream: true,
      }),
      signal: pushAbortController.signal,
    });

    if (!response.ok) {
      appendPushLog(`HTTP 错误: ${response.status} ${response.statusText}`, 'error');
      pushResult.value = 'error';
      return;
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      // SSE 每条消息以 \n\n 结尾
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        for (const line of part.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'done') {
              appendPushLog('✓ 推送成功完成', 'done');
              if (data.message) appendPushLog(data.message, 'done');
              pushResult.value = 'done';
            } else if (data.type === 'error') {
              appendPushLog(`✗ ${data.message ?? '未知错误'}`, 'error');
              pushResult.value = 'error';
            } else if (data.message) {
              appendPushLog(data.message, 'info');
            }
          } catch {
            // 非 JSON 行忽略
          }
        }
      }
    }

    if (!pushResult.value) pushResult.value = 'done';
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      appendPushLog('⚠ 推送已手动中止', 'error');
      pushResult.value = 'error';
    } else {
      appendPushLog(`连接失败: ${e?.message ?? e}`, 'error');
      pushResult.value = 'error';
    }
  } finally {
    pushing.value = false;
    pushAbortController = null;
  }
};

const cancelPush = () => {
  pushAbortController?.abort();
};

const resetPushForm = () => {
  pushLogs.value = [];
  pushResult.value = '';
};

const handlePushClose = () => {
  if (pushing.value) cancelPush();
};

const copyPushLogs = () => {
  const text = pushLogs.value.map(l => l.text).join('\n');
  navigator.clipboard.writeText(text).then(() => ElMessage.success('已复制'));
};

// ─── 工具函数 ─────────────────────────────────────────────────
const formatSize = (bytes?: number): string => {
  if (bytes === undefined || bytes === null) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
};

// ─── 初始化 ───────────────────────────────────────────────────
let unsubscribeOperationComplete: (() => void) | null = null;

onMounted(() => {
  loadCatalog(true);
  unsubscribeOperationComplete = windowCommunication.onOperationComplete((operation, success) => {
    if (!success) return;
    if (operation === 'registry-refresh' || operation === 'registry-save') {
      loadCatalog(true);
      if (view.value === 'tags' && currentRepository.value) loadTags(true);
    }
  });
});

onUnmounted(() => {
  unsubscribeOperationComplete?.();
  unsubscribeOperationComplete = null;
});
</script>

<style scoped>
.registry-management {
  padding: 0;
}

.search-form {
  margin-bottom: 0;
}

.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  margin-top: 12px;
}

.total-text {
  font-size: 13px;
  color: #909399;
}

.but-operation {
  margin-right: 6px;
}

.breadcrumb {
  margin-bottom: 16px;
  font-size: 14px;
}

.load-more {
  text-align: center;
  margin-top: 16px;
}

/* 弹窗内样式 */
.manifest-desc {
  margin-bottom: 16px;
}

.manifest-collapse {
  margin-top: 4px;
}

.mono-text {
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}

.mono-text.small {
  font-size: 11px;
}

.raw-json {
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
  font-size: 12px;
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px;
  max-height: 300px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
}

:deep(.clickable-row) {
  cursor: pointer;
}

:deep(.el-table__row:hover) {
  background-color: #f0f9ff;
}

.tag-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tag-label {
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
  font-size: 12px;
}

.copy-btn {
  padding: 3px 6px;
  height: 22px;
  border-radius: 4px;
  opacity: 0;
  transition: opacity 0.15s, color 0.15s;
  flex-shrink: 0;
}

.copy-btn.copied {
  opacity: 1;
  color: #67c23a;
}

:deep(.el-table__row:hover .copy-btn) {
  opacity: 1;
}

/* 高级选项折叠触发器 */
.advanced-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 12px;
  cursor: pointer;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  user-select: none;

  &:hover { color: var(--el-color-primary); }

  .advanced-icon {
    transition: transform 0.2s;
    &.is-open { transform: rotate(90deg); }
  }
}

/* 推送日志面板（与 DeployDialog 保持统一） */
.log-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.log-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 2px;
}
.log-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.log-box {
  background: #1e1e1e;
  border-radius: 6px;
  padding: 12px 14px;
  height: 340px;
  overflow-y: auto;
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 12.5px;
  line-height: 1.7;
}
.log-line {
  white-space: pre-wrap;
  word-break: break-all;
}
.log-line.info  { color: #d4d4d4; }
.log-line.done  { color: #4ec9b0; }
.log-line.error { color: #f48771; }
</style>
