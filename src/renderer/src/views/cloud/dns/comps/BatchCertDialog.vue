<template>
  <el-dialog v-model="localVisible" title="批量申请域名证书" width="560px" :close-on-click-modal="false">
    <el-form label-width="90px">
      <el-form-item label="已选域名">
        <div style="display: flex; flex-wrap: wrap; gap: 6px; max-height: 90px; overflow-y: auto">
          <el-tag v-for="d in domains" :key="d.id" size="small">{{ d.name }}</el-tag>
        </div>
      </el-form-item>
      <el-form-item label="是否启用">
        <el-switch v-model="enabled" inline-prompt active-text="启用" inactive-text="禁用" />
        <span style="margin-left: 12px; font-size: 13px; color: #909399">控制申请后证书是否立即生效</span>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="localVisible = false">取消</el-button>
      <el-button type="primary" :loading="loading" @click="submit">申请</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { cloudflare } from '@/api/index';
import type { DnsDomain } from '@/types/dns';

const props = defineProps<{
  visible: boolean;
  domains: DnsDomain[];
}>();
const emit = defineEmits(['update:visible', 'submitted']);

const localVisible = computed({
  get: () => props.visible,
  set: (v: boolean) => emit('update:visible', v),
});

const enabled = ref(true);
const loading = ref(false);

watch(
  () => props.visible,
  v => { if (v) enabled.value = true; }
);

const accountId = computed<number | undefined>(() => {
  const ids = Array.from(new Set((props.domains || []).map(d => String(d.account_id))));
  if (ids.length === 1) return Number(ids[0]);
  return undefined;
});

const submit = async () => {
  if (!props.domains || props.domains.length === 0) return;
  if (!accountId.value) {
    ElMessage.error('请选择同一账号下的域名');
    return;
  }
  loading.value = true;
  try {
    await cloudflare.batchApplyCertificate({
      account_id: accountId.value,
      enabled: enabled.value,
      zone_ids: props.domains.map(d => d.id),
    });
    ElMessage.success('批量申请证书成功');
    emit('submitted');
    localVisible.value = false;
  } catch {
    ElMessage.error('批量申请证书失败');
  } finally {
    loading.value = false;
  }
};
</script>
