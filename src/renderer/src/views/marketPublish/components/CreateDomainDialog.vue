<template>
  <el-dialog v-model="visible" title="新建域名" width="640px" :close-on-click-modal="false" append-to-body>
    <el-form :model="form" label-width="100px">
      <el-form-item label="选择账号" required>
        <el-select v-model="form.account_id" placeholder="请选择 Cloudflare 账号" style="width: 100%">
          <el-option v-for="acc in selectedCfAccounts" :key="acc.id" :label="`${acc.name} (${acc.email})`" :value="acc.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="域名" required>
        <div class="create-domain-list">
          <div v-for="(item, idx) in form.domains" :key="idx" class="create-domain-row">
            <el-button :icon="Plus" circle plain type="primary" @click="emit('add-row')" />
            <el-input v-model="item.name" placeholder="例如：example.com" style="flex: 1" />
            <el-select v-model="item.bind_target" clearable placeholder="绑定应用（可选）" style="width: 160px">
              <el-option label="前端应用" value="frontend_app" />
              <el-option label="后端应用" value="backend_app" />
            </el-select>
          </div>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="creating" @click="emit('submit')">创建</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import type { AppSlotKey } from '../types';

type CfAccountOption = { id: number; name: string; email: string };
type CreateDomainBindTarget = '' | AppSlotKey;
type CreateDomainItem = { name: string; bind_target: CreateDomainBindTarget };
type CreateDomainForm = {
  account_id?: number;
  domains: CreateDomainItem[];
};

const props = defineProps<{
  modelValue: boolean;
  form: CreateDomainForm;
  selectedCfAccounts: CfAccountOption[];
  creating: boolean;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'add-row'): void;
  (event: 'submit'): void;
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});
</script>

<style scoped lang="scss">
.create-domain-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.create-domain-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
