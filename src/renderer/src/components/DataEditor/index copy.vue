<template>
  <div class="data-editor" @click.stop>
    <div class="fields-container">
      <div v-for="(field, index) in fields" :key="field.id" class="field-item" :class="{ displayModel: displayModel }">
        <!-- 字段行 -->
        <div class="field-row" @click.stop="toggleEdit(index)">
          <div class="field-info" :class="{ 'max-width': displayModel }">
            <span class="field-key">{{ field.key || '未命名字段' }}</span>
            <el-tag
              size="small"
              :type="getTypeTagType(field.type)"
              style="color: #2495ff; transform: translateY(2px); transition: none"
              >{{ getTypeLabel(field.type) }}</el-tag
            >
            <span class="field-key" style="cursor: pointer" @click.stop="copyFieldContent(index)"
              ><el-icon size="14" style="margin-right: 4px; transform: translateY(2px)"> <DocumentCopy /> </el-icon
              >{{ field.content || '未命名值' }}</span
            >
            <el-tooltip v-if="field.description" :content="field.description" placement="top">
              <span class="field-desc"> 描述：{{ field.description || '' }} </span>
            </el-tooltip>
          </div>
          <div class="field-actions" @click.stop v-if="!displayModel">
            <el-button size="small" text @click="copyFieldJson(index)"
              ><el-icon size="14"> <DocumentCopy /> </el-icon
              ><span style="transform: translateY(1px)">复制</span></el-button
            >
            <el-button type="primary" size="small" text @click="toggleEdit(index)">
              <el-icon color="#03bf8a" size="14"> <Edit /> </el-icon
              ><span> {{ field.isEditing ? '收起' : '编辑' }}</span>
            </el-button>
            <el-button type="danger" size="small" text @click="removeField(index)">
              <el-icon color="#ff4949" size="14"> <Delete /> </el-icon
              ><span style="transform: translateY(1px)">删除</span></el-button
            >
          </div>
        </div>

        <!-- 编辑区域 -->
        <div v-if="field.isEditing" class="field-edit-area">
          <el-form label-width="100px" size="small">
            <!-- 字段名 -->
            <el-form-item label="字段名" required>
              <el-input v-model="field.key" placeholder="请输入字段名" clearable @input="syncToParent" />
            </el-form-item>
            <!-- 字段名 -->
            <el-form-item label="描述">
              <el-input v-model="field.description" placeholder="请输入描述" clearable @input="syncToParent" />
            </el-form-item>

            <!-- 类型选择 -->
            <el-form-item label="类型" required>
              <!-- <el-radio-group v-model="field.type" @change="handleTypeChange(field)">
                <el-radio value="constant">常量</el-radio>
                <el-radio value="variable">变量</el-radio>
                <el-radio value="function">函数</el-radio>

              </el-radio-group> -->
              <customFieldBuilder
                v-model="field.form_str"
                style="width: 100%; max-height: calc(100vh - 380px)"
                @change="typeObjChangeed(field)"
              />
            </el-form-item>

            <!-- 常量类型内容 -->
            <!-- <template v-if="field.type === 'constant'"> -->
            <el-form-item label="常量值">
              <!-- <el-input
                  v-model="field.content"
                  type="textarea"
                  :rows="3"
                  placeholder="请输入常量值（支持JSON格式）"
                  @blur="validateJSON(field)"
                  @input="syncToParent"
                />
                <div v-if="field.jsonError" class="error-text">{{ field.jsonError }}</div> -->

              <!-- <customFieldBuilder v-model="field.content" style="width: 100%; max-height: calc(100vh - 380px)" /> -->
              <anylysisScript
                v-if="checkFieldContent(field)"
                v-model="field.content"
                :typeObj="TypeParser.parseType(field.form_str)"
                style="width: 100%"
              />
            </el-form-item>
            <!-- </template> -->

            <!-- 变量类型内容 -->
            <template v-if="field.type === 'variable'">
              <el-form-item label="变量表达式">
                <el-input v-model="field.content" placeholder="例如: ppp.c[1]" clearable @input="syncToParent" />
              </el-form-item>
            </template>

            <!-- 函数类型内容 -->
            <template v-if="field.type === 'function'">
              <el-form-item label="函数参数">
                <div class="params-container">
                  <div v-for="(param, paramIndex) in field.params" :key="paramIndex" class="param-item">
                    <el-input
                      v-model="field.params[paramIndex]"
                      placeholder="参数名"
                      size="small"
                      @input="syncToParent"
                    />
                    <el-button type="danger" size="small" text @click="removeParam(field, paramIndex)">
                      <el-icon>
                        <Close />
                      </el-icon>
                    </el-button>
                  </div>
                  <el-button type="primary" size="small" text @click="addParam(field)">
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加参数
                  </el-button>
                </div>
              </el-form-item>

              <el-form-item label="函数体">
                <el-input
                  v-model="field.body"
                  type="textarea"
                  :rows="3"
                  placeholder="请输入函数体，例如: return x + y"
                  @input="syncToParent"
                />
              </el-form-item>
            </template>

            <!-- 资源类型内容 -->
            <template v-if="field.type === 'resource'">
              <el-form-item label="选择资源">
                <el-select v-model="field.content" placeholder="请选择资源" filterable @change="syncToParent">
                  <el-option
                    v-for="resource in resourceOptions"
                    :key="resource.value"
                    :label="resource.label"
                    :value="resource.value"
                  />
                </el-select>
              </el-form-item>
            </template>
          </el-form>
        </div>
      </div>
    </div>
    <div class="editor-header" v-if="!displayModel">
      <el-button type="primary" @click="addField" size="small">
        <!-- <el-icon>
          <Plus />
        </el-icon> -->
        添加字段
      </el-button>
      <selectField ref="selectFieldRef" @confirm="handleFieldConfirm" />
    </div>
    <!-- 预览结果 -->
    <!-- <div class="preview-section">
      <el-divider>生成结果预览</el-divider>
      <el-input
        v-model="previewJson"
        type="textarea"
        :rows="8"
        readonly
        placeholder="生成的JSON数据将在这里显示"
      />
    </div> -->
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { Plus, Close, Edit, Delete, DocumentCopy } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import selectField from '@/views/cloud/build/components/selectField.vue';
import customFieldBuilder from '@/components/fast-form/builder/index.vue';
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
import TypeParser from '@/components/fast-form/utils/analysis';
const handleFieldConfirm = (field: any) => {
  if (field) {
    Object.keys(field).forEach(key => {
      const _index = fields.value.findIndex(item => item.key === key);
      if (_index !== -1) {
        fields.value[_index].content = field[key];
      } else {
        const newField: FieldItem = {
          id: generateId(),
          key: key,
          type: 'constant',
          content: field[key],
          params: [],
          body: '',
          isEditing: false,
          form_str:''
        };
        fields.value.push(newField);
      }
    });
  }
  const data = generateData();
  console.log(data);
  syncToParent();
};

const checkFieldContent = (field: FieldItem) => {
  // console.log(Object.prototype.toString.call(field.content) === '[object Object]');
  return Object.prototype.toString.call(field.content) === '[object Object]';
};

const typeObjChangeed = (field: FieldItem) => {
  if (field.content === '' || !field.content) {
    field.content = {};
  }
  if (Object.prototype.toString.call(field.content) === '[object Object]') {
    Object.assign(TypeParser.typeChange(field.form_str), field.content);
    syncToParent()
  }
  console.log('typeObjChangeed', field);
};
interface FieldItem {
  id: string;
  key: string;
  type: 'constant' | 'variable' | 'function' | 'resource';
  content: any;
  params?: string[];
  body?: string;
  jsonError?: string;
  isEditing?: boolean;
  description?: string;
  form_str: string;
}

interface Props {
  modelValue?: Record<string, any>;
  displayModel?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => ({}),
  displayModel: false,
});

// 资源选项列表（组件内部管理）
const resourceOptions = ref([
  { label: '资源1', value: 'resource1' },
  { label: '资源2', value: 'resource2' },
  { label: '资源3', value: 'resource3' },
]);

// 获取资源列表的方法（后续可以替换为API调用）
const loadResourceOptions = async () => {
  // TODO: 这里后续可以替换为实际的API调用
  // const res = await getResourceList()
  // resourceOptions.value = res.list
  console.log('加载资源列表');
};

const emit = defineEmits<{
  'update:modelValue': [value: Record<string, any>];
}>();

const fields = ref<FieldItem[]>([]);
watch(
  () => fields.value,
  newFields => {
    console.log(1111, newFields);
    newFields.forEach(field => {
      console.log(222, field);
      // field.jsonError = checkFieldContent(field) ? '' : '内容格式错误';
    });
    // newFields.forEach(field => {
    //   field.jsonError = checkFieldContent(field) ? '' : '内容格式错误';
    // });
  }
);
// 生成唯一ID
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 11);
};

// 添加字段
const addField = () => {
  const newField: FieldItem = {
    id: generateId(),
    key: '',
    type: 'constant',
    content: '',
    params: [],
    body: '',
    isEditing: true,
    form_str: '',
  };
  fields.value.push(newField);
  syncToParent();
};

// 切换编辑状态
const toggleEdit = (index: number) => {
  if (props.displayModel) return;
  fields.value[index].isEditing = !fields.value[index].isEditing;
};

const copyFieldContent = async (index: number) => {
  const content = fields.value[index]?.content;
  const text = typeof content === 'string' ? content : content ? JSON.stringify(content) : '';
  if (!text || text.trim().length === 0) {
    ElMessage.error('内容为空，无法复制');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('内容已复制');
  } catch {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('内容已复制');
    } catch {
      ElMessage.error('复制失败，请手动复制');
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

const copyFieldJson = async (index: number) => {
  const field = fields.value[index];
  const key = field?.key?.trim();
  if (!key) {
    ElMessage.error('字段名为空，无法复制');
    return;
  }
  const data = generateData();
  const fieldData = data[key];
  if (!fieldData) {
    ElMessage.error('字段数据为空，无法复制');
    return;
  }
  const jsonStr = JSON.stringify({ [key]: fieldData }, null, 2);
  try {
    await navigator.clipboard.writeText(jsonStr);
    ElMessage.success('已复制字段JSON');
  } catch {
    const textArea = document.createElement('textarea');
    textArea.value = jsonStr;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('已复制字段JSON');
    } catch {
      ElMessage.error('复制失败，请手动复制');
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

// 获取类型标签类型
const getTypeTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    constant: 'info',
    variable: 'warning',
    function: 'success',
    resource: 'danger',
  };
  return typeMap[type] || 'info';
};

// 获取类型标签文本
const getTypeLabel = (type: string) => {
  const labelMap: Record<string, string> = {
    constant: '常量',
    variable: '变量',
    function: '函数',
    resource: '资源',
  };
  return labelMap[type] || '未知';
};

// 删除字段
const removeField = (index: number) => {
  fields.value.splice(index, 1);
  syncToParent();
};

// 处理类型变化
const handleTypeChange = (field: FieldItem) => {
  field.content = '';
  field.jsonError = '';

  if (field.type === 'function') {
    field.params = [];
    field.body = '';
  }
  syncToParent();
};

// 添加函数参数
const addParam = (field: FieldItem) => {
  if (!field.params) field.params = [];
  field.params.push('');
  syncToParent();
};

// 删除函数参数
const removeParam = (field: FieldItem, index: number) => {
  if (field.params) {
    field.params.splice(index, 1);
  }
  syncToParent();
};

// 验证JSON格式
const validateJSON = (field: FieldItem) => {
  if (field.type === 'constant' && field.content) {
    try {
      JSON.parse(field.content);
      field.jsonError = '';
    } catch (error) {
      // 如果不是JSON格式，尝试作为普通字符串处理
      field.jsonError = '';
    }
  }
};

// 生成最终数据
const generateData = () => {
  const result: Record<string, any> = {};

  fields.value.forEach(field => {
    if (!field.key.trim()) return;

    const fieldData: any = {
      type: field.type,
      description: field.description,
    };

    switch (field.type) {
      case 'constant':
        try {
          fieldData.content = JSON.parse(field.content);
        } catch {
          fieldData.content = field.content;
        }
        break;

      case 'variable':
        fieldData.content = field.content;
        break;

      case 'function':
        if (field.params && field.params.length > 0) {
          fieldData.content = {
            params: field.params.filter(p => p.trim()),
            body: field.body || '',
          };
        } else {
          fieldData.content = field.body || '';
        }
        break;

      case 'resource':
        fieldData.content = field.content;
        break;
    }

    result[field.key] = fieldData;
  });

  return result;
};

// 预览JSON
const previewJson = computed(() => {
  const data = generateData();
  return JSON.stringify(data, null, 2);
});

// 从外部数据初始化
const initFromData = (data: Record<string, any>) => {
  fields.value = [];

  Object.entries(data).forEach(([key, value]) => {
    const field: FieldItem = {
      id: generateId(),
      key,
      type: value.type || 'constant',
      content: '',
      params: [],
      body: '',
      description: value.description,
    };

    switch (value.type) {
      case 'constant':
      case 'variable':
      case 'resource':
        field.content = typeof value.content === 'object' ? JSON.stringify(value.content, null, 2) : value.content;
        break;

      case 'function':
        if (typeof value.content === 'object' && value.content.params) {
          field.params = [...value.content.params];
          field.body = value.content.body || '';
        } else {
          field.body = value.content || '';
          field.params = [];
        }
        break;
    }

    fields.value.push(field);
  });
};

// 手动同步数据到外部
const syncToParent = () => {
  isInternalUpdate.value = true;
  const data = generateData();
  emit('update:modelValue', data);
  // 使用nextTick确保DOM更新完成后再重置标记
  nextTick(() => {
    isInternalUpdate.value = false;
  });
};

// 从外部数据初始化
const initializeFromProps = () => {
  if (props.modelValue && Object.keys(props.modelValue).length > 0) {
    initFromData(props.modelValue);
  }
};

// 标记是否正在内部更新，避免循环
const isInternalUpdate = ref(false);

// 监听外部数据变化
watch(
  () => props.modelValue,
  newValue => {
    if (!isInternalUpdate.value) {
      if (newValue && Object.keys(newValue).length > 0) {
        initFromData(newValue);
      } else {
        // 如果外部数据为空，清空字段列表
        fields.value = [];
      }
    }
  },
  { immediate: true, deep: true }
);

// 组件挂载时加载资源列表
onMounted(() => {
  loadResourceOptions();
});

// 暴露方法
defineExpose({
  addField,
  generateData,
  initFromData,
  loadResourceOptions,
  syncToParent,
  toggleEdit,
});
</script>

<style scoped lang="scss">
.data-editor {
  width: 100%;

  //padding-right: 20px;
  .editor-header {
    margin-bottom: 16px;
    display: flex;
    justify-content: flex-start;
  }

  .fields-container {
    .field-item {
      margin-bottom: 12px;

      border: 1px solid #e4e7ed;
      border-radius: 8px;
      background: #fff;
      &.displayModel {
        margin-bottom: 0;
      }
      .field-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px;
        cursor: pointer;
        transition: background-color 0.2s;
        width: 100%;
        &:hover {
          background-color: #f5f7fa;
        }

        .field-info {
          max-width: 65%;
          display: flex;
          align-items: center;
          gap: 12px;
          &.max-width {
            max-width: 100%;
          }
          .field-key {
            font-weight: 500;
            color: #303133;
            font-size: 14px;
            min-width: 50px;
            max-width: 180px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .field-desc {
            font-size: 12px;
            color: #909399;
            max-width: 200px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
        }

        .field-actions {
          display: flex;
        }
      }

      .field-edit-area {
        border-top: 1px solid #f0f0f0;
        padding: 16px;
        background-color: #fafafa;

        :deep(.el-form-item) {
          margin-bottom: 12px;

          .el-form-item__label {
            font-size: 14px;
            line-height: 1.4;
          }
        }

        .params-container {
          .param-item {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 8px;

            .el-input {
              flex: 1;
            }
          }
        }

        .error-text {
          color: #f56c6c;
          font-size: 12px;
          margin-top: 4px;
        }
      }
    }
  }

  .preview-section {
    margin-top: 20px;

    .el-divider {
      margin: 16px 0;
    }

    :deep(.el-textarea) {
      .el-textarea__inner {
        font-size: 12px;
        font-family: 'Courier New', monospace;
      }
    }
  }
}
</style>
