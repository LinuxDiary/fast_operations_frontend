<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  raw: string;
  fileName?: string;
}>();

// 对 YAML 文本逐行染色，返回带 HTML 标签的行数组
// 着色规则与原型 HTML 一致：key 绿 / value 蓝 / 数字紫 / bool 红 / 注释灰 / 列表符号橙
const highlightedLines = computed(() => {
  if (!props.raw) return [];
  return props.raw.split('\n').map((line, i) => {
    let h = line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    if (/^\s*#/.test(h)) {
      // 注释行
      h = `<span class="yc">${h}</span>`;
    } else {
      // 列表 "-" 前缀橙色
      h = h.replace(/^(\s*- )/, '<span class="yd">$1</span>');
      // key: 绿色（仅匹配行首或缩进后的键）
      h = h.replace(/^(<span[^>]*>[^<]*<\/span>)?(\s*)([\w.\-/]+)(:)/, (_m, p1, p2, key, colon) => {
        const prefix = p1 ?? '';
        return `${prefix}${p2}<span class="yk">${key}</span>${colon}`;
      });
      // 字符串值 蓝色
      h = h.replace(/:\s+"([^"]*)"/, ': <span class="yv">"$1"</span>');
      h = h.replace(/:\s+'([^']*)'/, ": <span class=\"yv\">'$1'</span>");
      // 数字/资源量 紫色
      h = h.replace(/:\s+(\d[\w.]*)\s*$/, ': <span class="yn">$1</span>');
      // boolean 红色
      h = h.replace(/:\s+(true|false)\s*$/, ': <span class="yb">$1</span>');
      // 块标量 | 橙色
      h = h.replace(/:\s+(\|[-+]?)\s*$/, ': <span class="yd">$1</span>');
    }

    return { lineNum: i + 1, html: h };
  });
});
</script>

<template>
  <div class="yaml-pane">
    <div class="yaml-head">
      <span class="dot"></span>
      <span class="yaml-file">{{ fileName || '-' }}</span>
    </div>
    <div class="yaml-body">
      <pre v-if="raw">
        <span
          v-for="line in highlightedLines"
          :key="line.lineNum"
          class="yl"
          :data-n="line.lineNum"
          v-html="line.html"
        ></span>
      </pre>
      <div v-else class="yaml-empty">加载 YAML 文件后此处显示原始内容</div>
    </div>
  </div>
</template>

<style scoped>
.yaml-pane {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #0b0e14;
}

.yaml-head {
  height: 32px;
  background: #161b22;
  border-bottom: 1px solid #2a3040;
  display: flex;
  align-items: center;
  padding: 0 10px;
  font-size: 11px;
  color: #8b95a8;
  gap: 6px;
  flex-shrink: 0;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #3fb950;
  flex-shrink: 0;
}

.yaml-file {
  font-size: 11px;
  color: #8b95a8;
}

.yaml-body {
  flex: 1;
  overflow: auto;
}

pre {
  margin: 0;
  padding: 8px 0;
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  color: #e2e8f0;
}

/* 行容器：行号用伪元素渲染，避免被选中 */
:deep(.yl) {
  display: block;
  padding: 0 12px 0 50px;
  position: relative;
  min-height: 19.2px;
  white-space: pre;
}

:deep(.yl)::before {
  content: attr(data-n);
  position: absolute;
  left: 0;
  width: 38px;
  text-align: right;
  color: #5c6578;
  font-size: 11px;
  user-select: none;
}

:deep(.yl):hover {
  background: rgba(88, 166, 255, 0.05);
}

/* 语法着色类 */
:deep(.yk) { color: #7ee787; }     /* key：绿 */
:deep(.yv) { color: #a5d6ff; }     /* string value：蓝 */
:deep(.yn) { color: #d2a8ff; }     /* number/resource：紫 */
:deep(.yb) { color: #ff7b72; }     /* boolean：红 */
:deep(.yc) { color: #5c6578; font-style: italic; }  /* comment：灰 */
:deep(.yd) { color: #e3b341; }     /* - / |：橙 */

.yaml-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #5c6578;
  font-size: 13px;
}
</style>
