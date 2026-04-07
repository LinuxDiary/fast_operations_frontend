<template>
  <el-dialog
    v-model="visible"
    :title="`Pull 对比 — ${fileName}`"
    width="90%"
    top="4vh"
    :close-on-click-modal="false"
    destroy-on-close
    @opened="initDiff"
    @close="destroyDiff"
  >
    <div class="diff-meta">
      <span class="diff-side left-label">本地内容</span>
      <span class="diff-badge" :class="hasDiff ? 'has-diff' : 'no-diff'">
        {{ hasDiff ? '存在差异' : '内容一致' }}
      </span>
      <span class="diff-side right-label">仓库最新内容（{{ branchLabel }}）</span>
    </div>
    <div ref="diffContainer" class="diff-editor-wrap" />

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :disabled="!hasDiff" @click="handleAccept">
        使用仓库内容覆盖本地
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';

self.MonacoEnvironment = {
  getWorker(_: string, label: string) {
    if (label === 'json') return new jsonWorker();
    if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker();
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker();
    if (label === 'typescript' || label === 'javascript') return new tsWorker();
    return new editorWorker();
  },
};

const emit = defineEmits<{ accept: [newContent: string] }>();

const visible = ref(false);
const fileName = ref('');
const branchLabel = ref('');
const hasDiff = ref(false);

let originalContent = '';
let newContent = '';
let language = 'plaintext';

const diffContainer = ref<HTMLElement>();
let diffEditor: monaco.editor.IStandaloneDiffEditor | null = null;

// 检测语言
function detectLang(name: string): string {
  if (/\.(ya?ml)$/i.test(name)) return 'yaml';
  if (/\.json$/i.test(name)) return 'json';
  if (/\.(toml|ini|conf|config|properties)$/i.test(name)) return 'ini';
  return 'plaintext';
}

const initDiff = () => {
  if (!diffContainer.value) return;

  diffEditor = monaco.editor.createDiffEditor(diffContainer.value, {
    theme: 'vs-dark',
    renderSideBySide: true,
    readOnly: true,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 13,
    lineHeight: 20,
    diffAlgorithm: 'advanced',
  });

  const originalModel = monaco.editor.createModel(originalContent, language);
  const modifiedModel = monaco.editor.createModel(newContent, language);

  diffEditor.setModel({ original: originalModel, modified: modifiedModel });

  // 判断是否有差异
  diffEditor.onDidUpdateDiff(() => {
    const changes = diffEditor?.getLineChanges();
    hasDiff.value = (changes?.length ?? 0) > 0;
  });
};

const destroyDiff = () => {
  diffEditor?.dispose();
  diffEditor = null;
};

const handleAccept = () => {
  emit('accept', newContent);
  visible.value = false;
};

// 对外暴露：打开 diff 对话框
const open = (opts: {
  fileName: string;
  original: string;
  modified: string;
  branch?: string;
}) => {
  fileName.value = opts.fileName;
  originalContent = opts.original;
  newContent = opts.modified;
  branchLabel.value = opts.branch || 'default';
  language = detectLang(opts.fileName);
  // 初始预估差异（dialog opened 后 initDiff 再精确更新）
  hasDiff.value = opts.original !== opts.modified;
  visible.value = true;
};

onUnmounted(destroyDiff);

defineExpose({ open });
</script>

<style scoped>
.diff-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 0 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.diff-side {
  flex: 1;
  font-weight: 600;
}
.left-label  { text-align: left; }
.right-label { text-align: right; }

.diff-badge {
  padding: 2px 10px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}
.diff-badge.has-diff {
  background: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fab6b6;
}
.diff-badge.no-diff {
  background: #f0f9eb;
  color: #67c23a;
  border: 1px solid #b3e19d;
}

.diff-editor-wrap {
  height: 70vh;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  overflow: hidden;
}
</style>
