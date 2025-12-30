<template>
  <el-container style="height: 100%">
    <el-header style="padding: 0">
      <div class="action-header template-action-header">
        <span class="template-action-title">脚本详情</span>
      </div>
    </el-header>
    <el-container style="height: calc(100% - 64px)">
      <el-main style="padding: 16px; border-left: 1px solid #eee">
        <div class="scripts-container" ref="scriptsContainerRef" @scroll="handleScroll">
          <div
            v-for="(script, index) in scriptList"
            :key="script.index_id || index"
            :ref="el => setScriptRef(el, Number(index))"
            class="script-detail-card"
            :class="{ active: selectedIndex === Number(index) }"
          >
            <div class="script-header">
              <h3>第{{ Number(index) + 1 }}步配置</h3>
              <el-tag v-if="script.script_name" type="success">{{ script.script_name }}</el-tag>
              <el-tag v-else type="info">未选择脚本</el-tag>
            </div>
            <el-form :model="script" label-width="90px" class="script-form">
              <el-form-item label="脚本">
                <SelectScript
                  style="width: 100%"
                  v-model:objValue="script.script_id"
                  @change="value => handleScriptChange(Number(index), value)"
                  placeholder="选择脚本"
                />
              </el-form-item>
              <el-form-item label="名称">
                <el-input v-model="script.name" clearable />
              </el-form-item>
              <el-form-item label="备注">
                <el-input v-model="script.remark" clearable />
              </el-form-item>
              <el-form-item label="标签" v-if="script.tags && script.tags.length > 0">
                <el-tag v-for="tag in script.tags" :key="tag" style="margin-right: 8px">{{ tag }}</el-tag>
              </el-form-item>

              <el-form-item label="描述" v-if="script.description">
                <div class="description-text">{{ script.description }}</div>
              </el-form-item>
              <el-form-item label="参数" v-if="script.form_str && script.form_str !== '{}'">
                <!-- {{ script.parameters }} -->
                <!-- {{ updateParameters(script.parameters, script.form_str) }} -->
                <div class="param-action-buttons">
                  <el-button type="primary" size="small" @click.stop="handleEditScript(script)" text>
                    <el-icon color="#03bf8a" size="14" style="margin-right: 4px"> <Edit /> </el-icon
                    ><span style="transform: translateY(1px)">编辑脚本</span></el-button
                  >
                </div>
                <FastFormRender
                  :data="Handle.parse(script.form_str)"
                  v-model:form="script.parameters"
                  style="width: 100%"
                >
                  <template #header="{ field }">
                    <el-radio-group
                      style="margin-left: 6px"
                      v-model="bindType[buildBindTypeKey(Number(index), field.key)]"
                      @change="handleBindTypeChange(Number(index), field.key, $event)"
                    >
                      <el-radio value="component">组件</el-radio>
                      <el-radio value="bindVariable">绑定变量</el-radio>
                    </el-radio-group>
                  </template>

                  <template #content="{ field }">
                    <el-cascader
                      v-if="field&&bindType[buildBindTypeKey(Number(index), field.key)] === 'bindVariable'"
                      style="width: 100%"
                      :options="fieldGroupsCascaderOptions"
                      :model-value="getCascaderModelValue(script.parameters?.[field.key])"
                      :props="cascaderProps"
                      filterable
                      clearable
                      placeholder="请选择变量路径"
                      @update:modelValue="val => handleVariablePick(script, field.key, val)"
                    >
                    </el-cascader>
                  </template>
                </FastFormRender>
              </el-form-item>
            </el-form>
            <template v-if="!script.script_id">
              <el-empty description="请先选择脚本" :image-size="80" />
            </template>
          </div>
        </div>
      </el-main>
    </el-container>
  </el-container>
</template>
<script setup lang="ts">
import { ref, nextTick, watch } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import SelectScript from '@/components/selectScript/index.vue';
import { Edit } from '@element-plus/icons-vue';
import { useWindowManagerStore } from '@/stores/windowManager';
import type { Param } from '@/types/indexApi';
import { FastFormRender, Handle } from 'fast-form';

type CascaderOption = {
  label: string;
  value: string | number;
  children?: CascaderOption[];
};

type VariablePathSegment = string | number;
type VariablePathValue = VariablePathSegment[];

const props = defineProps({
  hosts: {
    type: Array,
    default: () => [],
  },
  cloudHosts: {
    type: Array,
    default: () => [],
  },
  isProject: {
    type: Boolean,
    default: false,
  },
  fieldGroups: {
    type: [Object, Array],
    default: () => ({}),
  },
});

const bindType = ref<Record<string, string>>({});

const buildBindTypeKey = (stepIndex: number, fieldKey: string): string => `${stepIndex}::${fieldKey}`;

const isVariableTemplateValue = (v: unknown): boolean => {
  if (typeof v !== 'string') return false;
  const s = v.trim();
  return /^\{\{[\s\S]*\}\}$/.test(s);
};

const scriptList = defineModel<any>({
  default: () => [],
});
const scriptRefs = ref<(HTMLElement | null)[]>([]);
const isScrolling = ref(false);

// 设置脚本元素ref
const setScriptRef = (el: Element | ComponentPublicInstance | null, index: number) => {
  if (el && el instanceof HTMLElement) {
    scriptRefs.value[index] = el;
  }
};
const handleScroll = () => {
  if (isScrolling.value || !scriptsContainerRef.value) return;

  const container = scriptsContainerRef.value;
  const containerTop = container.scrollTop;
  const containerRect = container.getBoundingClientRect();

  let closestIndex = 0;
  let closestDistance = Infinity;

  scriptRefs.value.forEach((el, index) => {
    if (el) {
      // 获取元素相对于容器的位置
      const elementRect = el.getBoundingClientRect();
      const relativeTop = elementRect.top - containerRect.top + containerTop;
      const relativeBottom = relativeTop + el.clientHeight;

      // 检查元素是否在可视区域内
      if (relativeBottom > containerTop && relativeTop <= containerTop + container.clientHeight) {
        // 计算元素顶部到容器顶部的距离
        const distanceToTop = Math.abs(relativeTop - containerTop);

        if (distanceToTop < closestDistance) {
          closestDistance = distanceToTop;
          closestIndex = index;
        }
      }
    }
  });

  if (closestIndex !== selectedIndex.value) {
    selectedIndex.value = closestIndex;
  }
};
const scriptsContainerRef = ref<HTMLElement>();

// 滚动到指定脚本
const scrollToScript = async (index: number) => {
  if (!scriptsContainerRef.value || !scriptRefs.value[index]) return;

  isScrolling.value = true;
  await nextTick();

  const container = scriptsContainerRef.value;
  const targetElement = scriptRefs.value[index];

  if (targetElement) {
    // 获取元素相对于容器的位置
    const containerRect = container.getBoundingClientRect();
    const elementRect = targetElement.getBoundingClientRect();
    const relativeTop = elementRect.top - containerRect.top + container.scrollTop;

    // 滚动到顶部显示选中的脚本
    container.scrollTo({
      top: relativeTop,
      behavior: 'smooth',
    });

    setTimeout(() => {
      isScrolling.value = false;
    }, 500);
  }
};
const focusField = async (index: number, key: string) => {
  await nextTick();
  const container = scriptsContainerRef.value;
  const card = scriptRefs.value[index];
  if (!container || !card) return;
  const labels = card.querySelectorAll('label');
  let target: HTMLElement | null = null;
  for (let i = 0; i < labels.length; i++) {
    const el = labels[i] as HTMLElement;
    const text = (el.textContent || '').trim();
    if (text.startsWith(key) || text.startsWith(`${key}:`)) {
      target = el;
      break;
    }
  }
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('field-highlight');
    setTimeout(() => {
      target && target.classList.remove('field-highlight');
    }, 1800);
  }
};
// 设置脚本元素ref
const selectedIndex = defineModel<number>('selectedIndex', {
  default: () => -1,
});

const handleScriptChange = (index: number, value: any) => {
  console.log(value);
  scriptList.value[index].form_str = value.form_str;
  scriptList.value[index].parameters = Handle.getDefault(Handle.parse(value.form_str));
  scriptList.value[index].script_name = value.name;
  scriptList.value[index].script_id = value.id;
  scriptList.value[index].script_type = value.script_type;
  scriptList.value[index].description = value.description;
  scriptList.value[index].tags = value.tags;
  console.log(scriptList.value[index]);
};

const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  return Object.prototype.toString.call(v) === '[object Object]';
};

const segmentsToPathString = (segments: VariablePathValue): string => {
  let out = '';
  for (const seg of segments) {
    if (typeof seg === 'number') {
      // 数组索引：按需求输出为 xxx.[0]
      out += out ? `.[${seg}]` : `[${seg}]`;
    } else {
      if (!out) out = seg;
      else out += `.${seg}`;
    }
  }
  return out;
};

const pathStringToSegments = (path: string): VariablePathValue => {
  // 支持形如：A.B[0].C
  const segments: VariablePathValue = [];
  const re = /([^.\\[\]]+)|\[(\d+)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(path))) {
    if (m[1] != null) segments.push(m[1]);
    else if (m[2] != null) segments.push(Number(m[2]));
  }
  return segments;
};

const OMIT_KEYS = new Set(['form_str', 'description']);

const toCascaderOptions = (data: unknown, depth = 0): CascaderOption[] => {
  // 支持数组：生成索引节点 [0] [1] ...（叶子或可继续展开）
  if (Array.isArray(data)) {
    // 防止数组过大导致 UI 卡顿
    const MAX = 200;
    return data.slice(0, MAX).map((item, idx) => {
      const isNested = Array.isArray(item) || isPlainObject(item);
      // 需求：存储仍按索引（用于 {{... [0] }}），但展示用实际值（便于可视化）
      // - 嵌套对象/数组：展示为 [idx]
      // - 基础类型：展示为实际值（为空时回退到 [idx]）
      const displayLabel = isNested ? `[${idx}]` : String(item ?? '');
      const node: CascaderOption = { label: displayLabel || `[${idx}]`, value: idx };
      const children = toCascaderOptions(item, depth + 1);
      if (children.length) node.children = children;
      return node;
    });
  }

  if (isPlainObject(data)) {  
    return Object.keys(data)
      .filter(k => !OMIT_KEYS.has(k))
      .map(key => {
        const v = (data as Record<string, unknown>)[key];
        const node: CascaderOption = { label: key, value: key };

        // 并且直接从第二层对象的 content 中展开
        if (depth === 0 && isPlainObject(v) && 'content' in v) {
          const content = (v as Record<string, unknown>).content;
          const children = toCascaderOptions(content, depth + 1);
          if (children.length) node.children = children;
          return node;
        }

        const children = toCascaderOptions(v, depth + 1);
        if (children.length) node.children = children;
        return node;
      });
  }

  // 基础类型：不继续展开（返回空 children，让上层成为叶子）
  return [];
};

// 级联选择器 options（由 fieldGroups 动态转换）
const fieldGroupsCascaderOptions = ref<CascaderOption[]>([]);

watch(
  () => props.fieldGroups,
  newVal => {
    fieldGroupsCascaderOptions.value = toCascaderOptions(newVal);
  },
  { immediate: true, deep: true }
);

const cascaderProps = {
  emitPath: true, // 返回完整路径数组
  checkStrictly: true,
};

const getCascaderModelValue = (currentVal: unknown): VariablePathValue => {
  // 参数里存的是 {{路径}}，这里需要解析回显
  if (typeof currentVal !== 'string') return [];
  const s = currentVal.trim();
  const m = s.match(/^\{\{\s*(.+?)\s*\}\}$/);
  if (!m) return [];
  return pathStringToSegments(m[1]);
};

const handleVariablePick = (script: any, key: string, val: unknown) => {
  const segments = (Array.isArray(val) ? (val as VariablePathValue) : []) as VariablePathValue;
  if (!segments.length) {
    // 清空
    script.parameters[key] = '';
    return;
  }
  const path = segmentsToPathString(segments);
  script.parameters[key] = `{{${path}}}`;
};

// 当 script.parameters 发生变化时，自动同步 bindType：
// - 值是 {{...}} => bindVariable
// - 否则 => component
watch(
  () => scriptList.value,
  newList => {
    if (!Array.isArray(newList)) return;
    newList.forEach((script, idx) => {
      const params = script?.parameters;
      if (!isPlainObject(params)) return;
      Object.keys(params).forEach(k => {
        const btKey = buildBindTypeKey(Number(idx), k);
        const desired: 'bindVariable' | 'component' = isVariableTemplateValue((params as Record<string, unknown>)[k])
          ? 'bindVariable'
          : 'component';
        const current = bindType.value[btKey];

        // 需求2：用户手动切到“组件”后，即使输入 {{...}} 也不要自动切回“绑定变量”
        if (current === 'component' && desired === 'bindVariable') return;

        bindType.value[btKey] = desired;
      });
    });
  },
  { immediate: true, deep: true }
);

const windowManagerStore = useWindowManagerStore();
const handleEditScript = async (item: Param.Script): Promise<void> => {
  await windowManagerStore.openDetailWindow({
    windowId: `script-edit-${item.script_id}`,
    title: `编辑脚本 - ${item.name || ''}`,
    component: 'script-edit',
    params: {
      id: item.script_id,
    },
  });
};
const handleBindTypeChange = (stepIndex: number, key: string, value: string) => {
  bindType.value[buildBindTypeKey(stepIndex, key)] = value;
};
defineExpose({
  scrollToScript,
  focusField,
});
</script>
<style scoped lang="scss">
.label-box {
  display: flex;
  align-items: center;

  .el-icon {
    margin-left: 4px;
  }
}

.action-header {
  padding-left: 20px;
  height: 60px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #eee;
}

.scripts-container {
  height: 100%;
  overflow-y: auto;
  padding-right: 10px;

  .script-detail-card {
    margin-bottom: 30px;
    padding: 20px;
    border: 1px solid #e9ecef;
    border-radius: 12px;
    background: #fff;
    transition: all 0.3s ease;

    &.active {
      border-color: #03bf8a;
      box-shadow: 0 4px 12px rgba(3, 191, 138, 0.15);

      .script-header h3 {
        color: #03bf8a;
      }
    }

    .script-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 1px solid #f0f0f0;

      h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: #303133;
        transition: color 0.3s ease;
      }
    }

    .script-form {
      .description-text {
        color: #606266;
      }
    }
  }
}
.field-highlight {
  background-color: #fff5f5;
  transition: background-color 0.8s ease;
}
.param-action-buttons {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}
</style>
