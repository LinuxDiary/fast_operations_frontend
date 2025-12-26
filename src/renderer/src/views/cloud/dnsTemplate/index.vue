<template>
  <el-form>
    <el-form-item>
      <el-button type="primary" @click="handleAdd">添加WAF模板</el-button>
    </el-form-item>
  </el-form>
  <el-table :data="tableData" style="width: 100%; margin-top: 20px">
    <el-table-column prop="name" label="模板名称" />
    <el-table-column prop="description" label="描述" />
    <el-table-column prop="created_at" label="创建时间" />
    <el-table-column prop="updated_at" label="更新时间" />
    <el-table-column label="操作">
      <template #default="scope">
        <el-button type="primary" size="small" @click="handleEdit(scope.row)">编辑</el-button>
        <el-button type="primary" size="small" @click="handleDelete(scope.row)">删除</el-button>
      </template>
    </el-table-column>
  </el-table>
  <el-pagination
    class="host-pagination"
    style="margin-top: 10px"
    v-model:currentPage="query.page"
    v-model:page-size="query.size"
    :total="total"
    background
    layout="->,total, sizes, prev, pager, next, jumper"
    :page-sizes="[10, 20, 30, 50]"
    @change="getList"
  />
  <el-dialog v-model="dialogVisible" title="添加WAF模板" width="50%">
    <el-form :model="form" label-width="120px">
      <el-form-item label="模板名称">
        <el-input v-model="form.name" placeholder="请输入模板名称" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" placeholder="请输入描述" />
      </el-form-item>
      <el-form-item label="规则集">
        <WafRulesEditor ref="rulesEditorRef" v-model:rules="form.rules" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import WafRulesEditor from './comps/WafRulesEditor.vue';

const tableData = ref([]);
const dialogVisible = ref(false);
import type { WafRule, WafRuleSetForm } from '@/types/typeTeam/waf';
import { ElMessage, ElMessageBox } from 'element-plus';
import { createDnsTemplate, deleteDnsTemplate, getDnsTemplateList, updateDnsTemplate } from '@renderer/api';
const rulesEditorRef = ref<InstanceType<typeof WafRulesEditor> | null>(null);
const query = ref({
  page: 1,
  size: 10,
});
const total = ref(0);
type LocalWafRuleSetForm = Omit<WafRuleSetForm, 'rule'> & {
  rules: WafRule[];
  name: string;
  description: string;
  id?: string;
};

const form = ref<LocalWafRuleSetForm>({
  id: '',
  name: '',
  description: '',
  rules: [],
});

const addRule = () => {
  const newRule: WafRule = {
    action: 'block',
    expression: '',
    description: '',
    enabled: true,
  };
  form.value.rules.push(newRule);
};
const handleAdd = () => {
  form.value = {
    id: '',
    name: '',
    description: '',
    rules: [],
  };
  addRule();
  dialogVisible.value = true;
};
const isEdit = ref(false);
const handleSubmit = async () => {
  const ok = (await rulesEditorRef.value?.validate()) ?? false;
  if (!ok) {
    ElMessage.warning('请完善规则配置后再提交');
    return;
  }
  try {
    if (isEdit.value && form.value.id) {
      await updateDnsTemplate(form.value.id, form.value);
    } else {
      await createDnsTemplate(form.value);
    }
    getList();
    ElMessage.success('操作成功');
    dialogVisible.value = false;
    // getDnsTemplateList();
    console.log('确定', form.value);
  } catch (error) {
    // ElMessage.error('操作失败');
    console.error('操作失败', error);
  }
};
const getList = async () => {
  const res = await getDnsTemplateList({ page: query.value.page, size: query.value.size });
  tableData.value = res.data;
  total.value = res.total;
};
const handleEdit = (row: any) => {
  dialogVisible.value = true;
  isEdit.value = true;
  form.value = row;
};
const handleDelete = (row: any) => {
  ElMessageBox.confirm('确认删除吗？', '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    await deleteDnsTemplate(row.id);
    ElMessage.success('删除成功');
    getList();
  });
};
onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
.waf-rule-set-container {
  padding: 4px 0;
}

.rules-container {
  width: 100%;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 16px;
  background-color: #fafafa;
}

.rules-header {
  margin-bottom: 16px;
}

.empty-rules {
  text-align: center;
  color: #909399;
  padding: 32px 0;
  font-size: 14px;
}

.rules-list {
  max-height: 450px;
  overflow-y: auto;
}

.rule-item {
  margin-bottom: 16px;
}

.rule-item:last-child {
  margin-bottom: 0;
}

.rule-card {
  border: 1px solid #e4e7ed;
}

.rule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.rule-title {
  font-weight: 600;
  color: #303133;
}

.rule-form {
  margin: 0;
}

.rule-form :deep(.el-form-item) {
  margin-bottom: 12px;
}

.rule-form :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}
.dialog-footer {
  display: flex;
  justify-content: right;
}

.waf-components-container {
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background-color: #fafafa;
}

.checkbox-item {
  margin-bottom: 8px;
}

.checkbox-item:last-child {
  margin-bottom: 0;
}
</style>
