<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { FolderOpened, Download } from '@element-plus/icons-vue';
import jsyaml from 'js-yaml';
import ResourceNavigator from './yaml-editor/ResourceNavigator.vue';
import YamlPane from './yaml-editor/YamlPane.vue';
import VisualPane from './yaml-editor/VisualPane.vue';

export interface ParsedDoc {
  raw: string;
  parsed: any;
  index: number;
}

const docs = ref<ParsedDoc[]>([]);
const activeIdx = ref(-1);
const fileName = ref('');
const fileInputRef = ref<HTMLInputElement>();

const currentDoc = computed(() => (activeIdx.value >= 0 ? docs.value[activeIdx.value] : null));

// 解析多文档 YAML 文件，按 --- 分割后逐段 parse
const parseYamlFile = (text: string, name: string) => {
  const rawDocs = text.split(/\n---(?:\s*\n|$)/);
  const result: ParsedDoc[] = [];
  rawDocs.forEach(raw => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    try {
      const parsed = jsyaml.load(raw) as any;
      if (parsed && parsed.kind) {
        result.push({ raw, parsed, index: result.length });
      }
    } catch {
      // 跳过无法解析的段
    }
  });

  if (result.length === 0) {
    ElMessage.warning('未在文件中找到有效的 K8s 资源');
    return;
  }

  docs.value = result;
  fileName.value = name;
  activeIdx.value = 0;
  ElMessage.success(`已加载 ${result.length} 个资源`);
};

const handleFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    parseYamlFile(ev.target?.result as string, file.name);
  };
  reader.readAsText(file);
  // 清空 input，允许重复选同一文件
  (e.target as HTMLInputElement).value = '';
};

const triggerUpload = () => {
  fileInputRef.value?.click();
};

// 将所有文档重新序列化为 YAML，触发浏览器下载
const handleExport = () => {
  if (docs.value.length === 0) {
    ElMessage.warning('没有可导出的内容');
    return;
  }
  const content = docs.value.map(d => jsyaml.dump(d.parsed, { lineWidth: 120 })).join('\n---\n');
  const blob = new Blob([content], { type: 'text/yaml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.value || 'exported.yaml';
  a.click();
  URL.revokeObjectURL(url);
};

const selectDoc = (idx: number) => {
  activeIdx.value = idx;
};
</script>

<template>
  <div class="yaml-editor-panel">
    <!-- 顶部工具栏 -->
    <div class="editor-topbar">
      <input ref="fileInputRef" type="file" accept=".yaml,.yml" style="display: none" @change="handleFileChange" />
      <el-button type="primary" size="small" @click="triggerUpload">
        <el-icon style="margin-right: 4px"><FolderOpened /></el-icon>
        加载 YAML
      </el-button>
      <span class="file-info">
        {{ fileName ? `${fileName} · ${docs.length} 个资源` : '未加载文件' }}
      </span>
      <el-button size="small" :disabled="docs.length === 0" @click="handleExport">
        <el-icon style="margin-right: 4px"><Download /></el-icon>
        导出
      </el-button>
    </div>

    <!-- 三栏布局主体 -->
    <div class="editor-body">
      <!-- 左侧资源导航 -->
      <div class="sidebar">
        <ResourceNavigator :docs="docs" :active-idx="activeIdx" @select="selectDoc" />
      </div>

      <!-- 中间 YAML 文本 -->
      <div class="yaml-col">
        <YamlPane :raw="currentDoc?.raw ?? ''" :file-name="fileName" />
      </div>

      <!-- 右侧可视化表单 -->
      <div class="visual-col">
        <VisualPane v-if="currentDoc" :doc="currentDoc" />
        <div v-else class="empty-tip">← 选择左侧资源查看配置</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.yaml-editor-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #0b0e14;
  overflow: hidden;
}

.editor-topbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  background: #161b22;
  border-bottom: 1px solid #2a3040;
  flex-shrink: 0;
}

.file-info {
  flex: 1;
  font-size: 12px;
  color: #8b95a8;
}

.editor-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 260px;
  min-width: 260px;
  border-right: 1px solid #2a3040;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.yaml-col {
  width: 45%;
  border-right: 1px solid #2a3040;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.visual-col {
  flex: 1;
  overflow-y: auto;
  background: #0b0e14;
}

.empty-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #5c6578;
  font-size: 14px;
}
</style>
