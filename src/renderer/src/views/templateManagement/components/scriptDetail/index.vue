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
            :ref="el => setScriptRef(el, index)"
            class="script-detail-card"
            :class="{ active: selectedIndex === index }"
          >
            <div class="script-header">
              <h3>第{{ index + 1 }}步配置</h3>
              <el-tag v-if="script.script_name" type="success">{{ script.script_name }}</el-tag>
              <el-tag v-else type="info">未选择脚本</el-tag>
            </div>
            <el-form :model="script" label-width="90px" class="script-form">
              <el-form-item label="脚本">
                <SelectScript
                  style="width: 100%"
                  v-model="script.script_id"
                  @change="value => handleScriptChange(index, value)"
                  placeholder="选择脚本"
                />
              </el-form-item>
              <el-form-item label="名称">
                <el-input v-model="script.name" clearable />
              </el-form-item>
              <el-form-item label="备注">
                <el-input v-model="script.remark" clearable />
              </el-form-item>
              <!-- <el-form-item label="运行环境" prop="run_env" v-if="isProject">
                <template #label>
                  <div class="label-box">
                    运行环境
                    <el-tooltip
                      content="如果选择本地执行，如果该分组选择了线上执行，则以分组的配置为准"
                      placement="top"
                    >
                      <el-icon>
                        <Warning />
                      </el-icon>
                    </el-tooltip>
                  </div>
                </template>
                <el-radio-group v-model="script.run_env">
                  <el-radio :label="1">本地执行/继承分组配置</el-radio>
                  <el-radio :label="2">线上执行</el-radio>
                  <el-radio :label="3">绑定字段</el-radio>
                </el-radio-group>
              </el-form-item>
              <hostCheckBox
                :hosts="hosts"
                v-if="script.run_env !== 1"
                :dataBind="script.run_env === 3"
                :cloudHosts="cloudHosts"
                v-model:checkedHosts="script.hosts"
                v-model:checkedCloudHosts="script.cloudHosts"
              />
              <el-form-item label="脚本类型" v-if="script.script_type">
                {{ script.script_type }}
              </el-form-item> -->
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

                <anylysisScript
                  :typeObj="TypeParser.parseType(script.form_str)"
                  v-model="script.parameters"
                  style="width: 100%"
                  isBindVariable
                  :fieldGroups="fieldGroups"
                />
                <!-- <div>
                  <el-button type="primary">保存并执行</el-button>
                </div> -->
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
import { ref, nextTick } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import TypeParser from '@/components/fast-form/utils/analysis';
import SelectScript from '@/components/selectScript/index.vue';
import hostCheckBox from '@/views/templateManagement/components/hostCheckBox/index.vue';
import { Edit } from '@element-plus/icons-vue';
import { useWindowManagerStore } from '@/stores/windowManager';
import type { Param } from '@/types/indexApi';

// import anylysisScript
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
defineProps({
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
  scriptList.value[index].form_str = value.form_str;
  scriptList.value[index].parameters = TypeParser.typeChange(TypeParser.parseType(value.form_str));
  // const paramster = TypeParser.typeChange(TypeParser.parseType(value.form_str));
  // scriptList.value[index].parameters = updateParameters({ ...paramster }, value.form_str);
  scriptList.value[index].script_name = value.name;
  scriptList.value[index].script_id = value.id;
  scriptList.value[index].script_type = value.script_type;
  scriptList.value[index].description = value.description;
  scriptList.value[index].tags = value.tags;
};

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
