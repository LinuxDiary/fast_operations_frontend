<template>
  <el-dialog v-model="visible" title="新建域名" width="640px" :close-on-click-modal="false" append-to-body>
    <el-form :model="form" label-width="100px">
      <el-form-item label="选择账号" required>
        <el-select v-model="accountIdModel" placeholder="请选择 Cloudflare 账号" style="width: 100%">
          <el-option
            v-for="acc in selectedCfAccounts"
            :key="acc.id"
            :label="`${acc.name} (${acc.email})`"
            :value="acc.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="域名" required>
        <div class="create-domain-list">
          <div v-for="(item, idx) in form.domains" :key="idx" class="create-domain-row">
            <el-button :icon="Plus" circle plain type="primary" @click="emit('add-row')" />
            <el-input
              :model-value="item.name"
              placeholder="例如：example.com"
              style="flex: 1"
              @update:model-value="updateDomainRow(idx, { name: String($event) })"
            />
            <el-select
              :model-value="item.bind_target"
              clearable
              placeholder="绑定应用（可选）"
              style="width: 220px"
              @update:model-value="updateDomainRow(idx, { bind_target: String($event || '') })"
            >
              <el-option
                v-for="option in amplifyBindOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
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

type CfAccountOption = { id: number; name: string; email: string };
type AmplifyBindOption = { label: string; value: string };
type CreateDomainBindTarget = string;
type CreateDomainItem = { name: string; bind_target: CreateDomainBindTarget };
type CreateDomainForm = {
  account_id?: number;
  domains: CreateDomainItem[];
};

const props = defineProps<{
  modelValue: boolean;
  form: CreateDomainForm;
  selectedCfAccounts: CfAccountOption[];
  amplifyBindOptions: AmplifyBindOption[];
  creating: boolean;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'update:form', value: CreateDomainForm): void;
  (event: 'add-row'): void;
  (event: 'submit'): void;
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const accountIdModel = computed({
  get: () => props.form.account_id,
  set: (value: number | undefined) => emit('update:form', { ...props.form, account_id: value }),
});

const updateDomainRow = (index: number, patch: Partial<CreateDomainItem>) => {
  const domains = props.form.domains.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
  emit('update:form', { ...props.form, domains });
};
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
