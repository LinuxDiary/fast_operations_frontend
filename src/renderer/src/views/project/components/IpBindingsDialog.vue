<template>
  <el-dialog v-model="visible" title="绑定IP对照" width="700px">
    <div class="section">
      <div class="section-title">服务器名称-IP</div>
      <el-table :data="serverTable" size="small" stripe>
        <el-table-column prop="name" label="名称" min-width="180" />
        <el-table-column prop="ip" label="IP" min-width="220">
          <template #default="{ row }">
            <el-tag type="primary" style="cursor: pointer" @click="copy(row.ip)">{{ row.ip }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <!-- <el-empty v-if="serverTable.length === 0" description="暂无服务器" /> -->
    </div>
    <div class="section">
      <div class="section-title">云主机名称-IP</div>
      <el-table :data="cloudTable" size="small" stripe>
        <el-table-column prop="name" label="名称" min-width="180" />
        <el-table-column prop="ip" label="IP" min-width="220">
          <template #default="{ row }">
            <el-tag type="primary" style="cursor: pointer" @click="copy(row.ip)">{{ row.ip }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <!-- <el-empty v-if="cloudTable.length === 0" description="暂无云主机" /> -->
    </div>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { useHostCacheStore } from '@/stores/hostCache';

const visible = defineModel<boolean>({ default: false });
interface Props {
  serverIds: ReadonlyArray<number | string>;
  cloudHostIds: ReadonlyArray<number | string>;
}
const props = withDefaults(defineProps<Props>(), {
  serverIds: () => [],
  cloudHostIds: () => [],
});

type DisplayItem = { id: string; name: string; ip: string };

const hostCacheStore = useHostCacheStore();

const serverTable = computed<DisplayItem[]>(() => {
  const ids = new Set(props.serverIds.map(v => String(v)));
  return hostCacheStore.hostList
    .filter(h => ids.has(String(h.id)))
    .map(h => {
      const name = String(h.name ?? '');
      const ip = typeof (h as Record<string, unknown>).ip === 'string' ? String((h as Record<string, unknown>).ip) : '';
      return { id: String(h.id), name, ip };
    })
    .filter(item => item.ip);
});

const cloudTable = computed<DisplayItem[]>(() => {
  const ids = new Set(props.cloudHostIds.map(v => String(v)));
  return hostCacheStore.cloudHostList
    .filter(h => {
      const hid = String((h as Record<string, unknown>).id ?? '');
      const instId = String((h as Record<string, unknown>).instance_id ?? '');
      return (hid && ids.has(hid)) || (instId && ids.has(instId));
    })
    .map(h => {
      const hv = h as Record<string, unknown>;
      const instance =
        typeof hv.instance === 'object' && hv.instance ? (hv.instance as Record<string, unknown>) : undefined;
      const name = String((hv.name as string | undefined) ?? (hv.instance_id as string | undefined) ?? '');
      const ipVal =
        (hv.ip as string | undefined) ??
        (hv.private_ip as string | undefined) ??
        (instance?.PublicIpAddress as string | undefined) ??
        (instance?.PrivateIpAddress as string | undefined) ??
        '';
      const ip = typeof ipVal === 'string' ? ipVal : '';
      const idStr = String((hv.id as string | number | undefined) ?? (hv.instance_id as string | undefined) ?? '');
      return { id: idStr, name, ip };
    });
});

const copy = async (text: string): Promise<void> => {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('复制到剪贴板');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      ElMessage.success('复制到剪贴板');
    } catch {
      ElMessage.error('复制失败');
    } finally {
      document.body.removeChild(ta);
    }
  }
};

onMounted(async () => {
  if (hostCacheStore.hostList.length === 0 || hostCacheStore.cloudHostList.length === 0) {
    await hostCacheStore.getAllHostData();
  }
});
</script>
<style scoped lang="scss">
.section {
  margin-bottom: 12px;
}
.section-title {
  font-weight: 600;
  margin: 6px 0;
}
</style>
