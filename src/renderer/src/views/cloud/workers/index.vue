<template>
  <div class="workers-page">
    <!-- 顶部标题 -->
    <div class="page-header">
      <div class="page-title">
        <span class="cf-icon">⬡</span>
        <div>
          <h2>Workers 和 Pages</h2>
          <p class="subtitle">构建和部署无服务器功能、站点和全栈应用程序。</p>
        </div>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <SelectAccount
          v-model="selectedAccountId"
          :accountType="'cloudflare'"
          type="id"
          placeholder="请选择 Cloudflare 账号"
          style="width: 260px"
          @change="handleAccountChange"
        />
        <el-input
          v-model="keyword"
          placeholder="搜索应用程序"
          clearable
          style="width: 220px"
          @input="filterList"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
      <div class="toolbar-right">
        <el-button
          :loading="listLoading"
          @click="loadWorkers"
          :disabled="!selectedAccountId"
        >
          <el-icon><Refresh /></el-icon>
        </el-button>
        <el-button type="primary" @click="openDeployDialog()" :disabled="!selectedAccountId">
          创建应用程序
        </el-button>
      </div>
    </div>

    <!-- 空账号提示 -->
    <div v-if="!selectedAccountId" class="empty-hint">
      <el-empty description="请先选择 Cloudflare 账号" :image-size="80" />
    </div>

    <!-- Worker 列表 -->
    <div v-else v-loading="listLoading" class="worker-list">
      <div v-if="!listLoading && filteredList.length === 0" class="empty-hint">
        <el-empty description="暂无 Worker 应用" :image-size="100" />
      </div>

      <div
        v-for="item in filteredList"
        :key="item.id"
        class="worker-card"
      >
        <div class="worker-card-main">
          <div class="worker-icon">
            <span class="cf-icon small">⬡</span>
          </div>
          <div class="worker-info">
            <div class="worker-name">{{ item.id }}</div>
            <div class="worker-url">
              <a :href="getWorkerUrl(item.id)" target="_blank" class="url-link">
                {{ getWorkerUrl(item.id) }}
              </a>
            </div>
          </div>
          <div class="worker-meta">
            <span class="meta-time">{{ formatTime(item.modified_on) }}</span>
          </div>
          <div class="worker-actions">
            <el-button size="small" text @click="openDetailDialog(item)">查看详情</el-button>
            <el-button size="small" text type="primary" @click="openDeployDialog(item)">更新脚本</el-button>
            <el-button size="small" text type="danger" @click="handleDelete(item)">删除</el-button>
          </div>
        </div>

        <!-- 底部指标栏 -->
        <div class="worker-footer">
          <span class="footer-deploy" @click="openDetailDialog(item)">查看详情 ↗</span>
          <div class="footer-metrics">
            <span v-if="item.tag" class="metric-item">
              <el-icon><Key /></el-icon> 版本 {{ item.tag.slice(0, 8) }}
            </span>
            <span class="metric-item">
              <el-icon><Connection /></el-icon>
              {{ item.handlers?.join(', ') || '-' }}
            </span>
            <span class="metric-item">
              <el-icon><Calendar /></el-icon>
              兼容 {{ item.compatibility_date || '-' }}
            </span>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="filteredList.length > 0" class="list-footer">
        显示 1-{{ filteredList.length }}/{{ filteredList.length }}
      </div>
    </div>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      :title="`Worker 详情 - ${detailData?.worker_id || ''}`"
      width="800px"
      :close-on-click-modal="false"
    >
      <div v-if="detailLoading" class="dialog-loading">
        <el-skeleton :rows="6" animated />
      </div>
      <div v-else-if="detailData" class="worker-detail">
        <el-descriptions :column="2" border size="small" class="detail-desc">
          <el-descriptions-item label="Worker ID">{{ detailData.worker_id }}</el-descriptions-item>
          <el-descriptions-item label="访问地址">
            <a :href="detailData.url" target="_blank" class="url-link">{{ detailData.url }}</a>
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="请求数">
            {{ detailData.metrics.request_count ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="平均响应时间">
            {{ detailData.metrics.request_duration_ms != null ? detailData.metrics.request_duration_ms.toFixed(2) + ' ms' : '-' }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="错误数">
            {{ detailData.metrics.error_count ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="CPU 时间">
            {{ detailData.metrics.cpu_time_ms != null ? detailData.metrics.cpu_time_ms.toFixed(2) + ' ms' : '-' }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="script-section">
          <div class="script-title">脚本内容</div>
          <el-input
            type="textarea"
            v-model="detailData.content"
            readonly
            :rows="14"
            class="script-editor"
          />
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 部署对话框 -->
    <el-dialog
      v-model="deployVisible"
      :title="deployForm.isUpdate ? '更新 Worker 脚本' : '创建 Worker'"
      width="760px"
      :close-on-click-modal="false"
    >
      <el-form :model="deployForm" label-width="110px" size="default">
        <el-form-item label="Worker 名称" required>
          <el-input
            v-model="deployForm.worker_id"
            placeholder="例如: my-worker"
            :disabled="deployForm.isUpdate"
          />
        </el-form-item>
        <el-form-item label="强制更新" v-if="deployForm.isUpdate">
          <el-switch v-model="deployForm.force_update" />
          <span class="form-hint">已存在同名 Worker 时强制覆盖</span>
        </el-form-item>
        <el-form-item label="脚本内容" required>
          <el-input
            type="textarea"
            v-model="deployForm.content"
            :rows="16"
            placeholder="// 请输入 Worker 脚本内容&#10;addEventListener('fetch', event => {&#10;  event.respondWith(handleRequest(event.request))&#10;})&#10;&#10;async function handleRequest(request) {&#10;  return new Response('Hello World!')&#10;}"
            class="script-editor"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deployVisible = false">取消</el-button>
        <el-button type="primary" :loading="deployLoading" @click="handleDeploy">
          {{ deployForm.isUpdate ? '更新' : '创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Refresh, Key, Connection, Calendar } from '@element-plus/icons-vue';
import { cfWorker } from '@/api/index';
import SelectAccount from '@/components/selectAccount/index.vue';

// ====== 账号选择 ======
const selectedAccountId = ref<number | string>('');
const handleAccountChange = () => {
  workerList.value = [];
  if (selectedAccountId.value) loadWorkers();
};

// ====== Worker 列表 ======
const listLoading = ref(false);
const workerList = ref<any[]>([]);
const keyword = ref('');

const filteredList = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return workerList.value;
  return workerList.value.filter(w => (w.id || '').toLowerCase().includes(kw));
});

const loadWorkers = async () => {
  if (!selectedAccountId.value) return;
  listLoading.value = true;
  try {
    const res = await cfWorker.list(Number(selectedAccountId.value));
    workerList.value = res || [];
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败');
  } finally {
    listLoading.value = false;
  }
};

const filterList = () => { /* computed 自动响应 */ };

const getWorkerUrl = (id: string) => `https://${id}.workers.dev`;

const formatTime = (ts: string) => {
  if (!ts) return '-';
  try {
    return new Date(ts).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return ts;
  }
};

// ====== 详情对话框 ======
const detailVisible = ref(false);
const detailLoading = ref(false);
const detailData = ref<any>(null);

const openDetailDialog = async (item: any) => {
  detailData.value = null;
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const res = await cfWorker.detail(Number(selectedAccountId.value), item.id);
    detailData.value = res;
  } catch (e: any) {
    ElMessage.error(e?.message || '获取详情失败');
    detailVisible.value = false;
  } finally {
    detailLoading.value = false;
  }
};

// ====== 部署对话框 ======
const deployVisible = ref(false);
const deployLoading = ref(false);
const deployForm = reactive({
  worker_id: '',
  content: '',
  force_update: true,
  isUpdate: false,
});

const openDeployDialog = (item?: any) => {
  if (item) {
    deployForm.worker_id = item.id;
    deployForm.content = '';
    deployForm.force_update = true;
    deployForm.isUpdate = true;
  } else {
    deployForm.worker_id = '';
    deployForm.content = '';
    deployForm.force_update = false;
    deployForm.isUpdate = false;
  }
  deployVisible.value = true;
};

const handleDeploy = async () => {
  if (!deployForm.worker_id.trim()) {
    ElMessage.warning('请输入 Worker 名称');
    return;
  }
  if (!deployForm.content.trim()) {
    ElMessage.warning('请输入脚本内容');
    return;
  }
  deployLoading.value = true;
  try {
    await cfWorker.deploy({
      account_id: Number(selectedAccountId.value),
      worker_id: deployForm.worker_id,
      content: deployForm.content,
      force_update: deployForm.force_update,
    });
    ElMessage.success(deployForm.isUpdate ? '更新成功' : '创建成功');
    deployVisible.value = false;
    loadWorkers();
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败');
  } finally {
    deployLoading.value = false;
  }
};

// ====== 删除 ======
const handleDelete = (item: any) => {
  ElMessageBox.confirm(`确定删除 Worker「${item.id}」吗？`, '删除确认', {
    type: 'warning',
    confirmButtonText: '删除',
    confirmButtonClass: 'el-button--danger',
  }).then(async () => {
    try {
      await cfWorker.delete(Number(selectedAccountId.value), item.id, true);
      ElMessage.success('已删除');
      loadWorkers();
    } catch (e: any) {
      ElMessage.error(e?.message || '删除失败');
    }
  }).catch(() => {});
};
</script>

<style scoped lang="scss">
.workers-page {
  padding: 20px 24px;
  min-height: 100%;
  background: #f5f7fa;
}

.page-header {
  margin-bottom: 24px;

  .page-title {
    display: flex;
    align-items: center;
    gap: 14px;

    .cf-icon {
      font-size: 36px;
      color: #f48120;
      line-height: 1;
    }

    h2 {
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 700;
      color: #1a1a1a;
    }

    .subtitle {
      margin: 0;
      font-size: 13px;
      color: #606266;
    }
  }
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  gap: 12px;
  flex-wrap: wrap;

  .toolbar-left,
  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

.empty-hint {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 260px;
}

.worker-list {
  min-height: 100px;
}

.worker-card {
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  overflow: hidden;
  transition: box-shadow 0.2s;

  &:hover {
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }

  .worker-card-main {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px 20px;
  }

  .worker-icon {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    background: #fff4e8;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;

    .cf-icon.small {
      font-size: 20px;
      color: #f48120;
    }
  }

  .worker-info {
    flex: 1;
    min-width: 0;

    .worker-name {
      font-size: 15px;
      font-weight: 600;
      color: #1a1a1a;
      margin-bottom: 4px;
    }

    .worker-url {
      font-size: 12px;

      .url-link {
        color: #409eff;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }
  }

  .worker-meta {
    flex-shrink: 0;

    .meta-time {
      font-size: 12px;
      color: #909399;
    }
  }

  .worker-actions {
    flex-shrink: 0;
    display: flex;
    gap: 4px;
  }

  .worker-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 20px;
    background: #fafafa;
    border-top: 1px solid #f0f0f0;

    .footer-deploy {
      font-size: 12px;
      color: #409eff;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    .footer-metrics {
      display: flex;
      gap: 16px;

      .metric-item {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        color: #606266;

        .el-icon {
          font-size: 12px;
          color: #909399;
        }
      }
    }
  }
}

.list-footer {
  font-size: 12px;
  color: #909399;
  padding: 8px 0;
  text-align: center;
}

// 详情对话框
.dialog-loading {
  padding: 20px;
}

.worker-detail {
  .detail-desc {
    margin-bottom: 20px;
  }

  .script-section {
    .script-title {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 8px;
    }
  }
}

.script-editor {
  :deep(textarea) {
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 12px;
    line-height: 1.6;
  }
}

.form-hint {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.url-link {
  color: #409eff;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}
</style>
