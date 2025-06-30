<template>
  <div class="test-array-field">
    <h2>数组字段测试页面</h2>
    
    <div class="test-section">
      <h3>CustomFieldBuilder - 构建器测试</h3>
      <div class="builder-container">
        <CustomFieldBuilder 
          v-model="builderConfig" 
          :show-validation="true"
          :show-config="true"
        />
      </div>
      
      <h4>当前配置：</h4>
      <pre>{{ JSON.stringify(builderConfig, null, 2) }}</pre>
    </div>
    
    <div class="test-section">
      <h3>CustomFieldRenderer - 渲染器测试</h3>
      <div class="renderer-container">
        <CustomFieldRenderer 
          v-model="rendererData" 
          :config="testConfig"
          :show-actions="true"
        />
      </div>
      
      <h4>当前数据：</h4>
      <pre>{{ JSON.stringify(rendererData, null, 2) }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import CustomFieldBuilder from '@/components/CustomFieldBuilder/index.vue'
import CustomFieldRenderer from '@/components/CustomFieldRenderer/index.vue'

// 构建器配置
const builderConfig = ref([])

// 渲染器测试配置
const testConfig = ref([
  {
    id: '1',
    key: 'basic_info',
    label: '基本信息',
    type: 'string',
    required: true,
    placeholder: '请输入基本信息'
  },
  {
    id: '2',
    key: 'contact_list',
    label: '联系人列表',
    type: 'array',
    required: false,
    description: '可以添加多个联系人',
    defaultValue: [
      {
        id: '2-1',
        key: 'name',
        label: '姓名',
        type: 'string',
        required: true,
        placeholder: '请输入姓名'
      },
      {
        id: '2-2',
        key: 'phone',
        label: '电话',
        type: 'string',
        required: true,
        placeholder: '请输入电话号码'
      },
      {
        id: '2-3',
        key: 'email',
        label: '邮箱',
        type: 'string',
        required: false,
        placeholder: '请输入邮箱地址'
      }
    ]
  },
  {
    id: '3',
    key: 'remarks',
    label: '备注',
    type: 'textarea',
    required: false,
    placeholder: '请输入备注信息'
  }
])

// 渲染器数据
const rendererData = ref({})
</script>

<style scoped>
.test-array-field {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.test-section {
  margin-bottom: 40px;
  padding: 20px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background-color: #fff;
}

.builder-container,
.renderer-container {
  margin-bottom: 20px;
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background-color: #fafafa;
}

h2 {
  color: #303133;
  margin-bottom: 20px;
}

h3 {
  color: #606266;
  margin-bottom: 16px;
}

h4 {
  color: #909399;
  margin-bottom: 12px;
}

pre {
  background-color: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  font-size: 12px;
  overflow-x: auto;
  max-height: 300px;
  overflow-y: auto;
}
</style>