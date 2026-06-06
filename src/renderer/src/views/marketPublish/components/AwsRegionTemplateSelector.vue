<template>
  <div class="aws-region-template-selector">
    <el-form :inline="true">
      <el-form-item label="模板选择">
        <el-select
          v-model="selectedTemplateKey"
          placeholder="请选择模板"
          clearable
          style="width: 320px"
          @change="handleTemplateChange"
        >
          <el-option
            v-for="item in templates"
            :key="item.key"
            :label="item.label"
            :value="item.key"
          >
            
            <div class="template-option">
              <div class="template-title">{{ item.accountName || '未命名账号' }}</div>
              <div class="template-sub">{{ getRegionLabel(item.region) }}</div>
            </div>
          </el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="AWS 账号" required>
        <SelectAwsAccount
          v-model:objValue="localAwsAccountId"
          accountType="aws"
          placeholder="请选择 AWS 账号"
          style="width: 220px"
          @change="handleAccountChange"
        />
      </el-form-item>
      <el-form-item label="区域" required>
        <el-select
          v-model="localRegion"
          placeholder="请选择区域"
          style="width: 240px"
          :loading="regionLoading"
          filterable
          @change="handleRegionChange"
        >
          <el-option
            v-for="item in regionList"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ec2instance } from '@/api';
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';

interface RegionOption {
  label: string;
  value: string;
}

interface TemplateItem {
  key: string;
  awsAccountId: string;
  accountName: string;
  region: string;
  label: string;
}

interface Props {
  awsAccountId?: string;
  region?: string;
}

const props = withDefaults(defineProps<Props>(), {
  awsAccountId: '',
  region: '',
});

const emit = defineEmits<{
  (event: 'update:awsAccountId', value: string): void;
  (event: 'update:region', value: string): void;
  (event: 'change', value: { awsAccountId: string; region: string }): void;
}>();

const STORAGE_KEY = 'market_publish_aws_region_templates';

const regionNameMap: Record<string, string> = {
  'ap-south-1': '亚太地区（孟买）',
  'ap-southeast-1': '亚太地区（新加坡）',
  'ap-southeast-2': '亚太地区（悉尼）',
  'ap-northeast-1': '亚太地区（东京）',
  'ap-northeast-2': '亚太地区（首尔）',
  'ap-east-1': '亚太地区（香港）',
  'cn-north-1': '中国（北京）',
  'cn-northwest-1': '中国（宁夏）',
  'us-east-1': '美国东部（弗吉尼亚北部）',
  'us-east-2': '美国东部（俄亥俄）',
  'us-west-1': '美国西部（加利福尼亚北部）',
  'us-west-2': '美国西部（俄勒冈）',
  'eu-west-1': '欧洲（爱尔兰）',
  'eu-central-1': '欧洲（法兰克福）',
};

const getRegionLabel = (region: string) => `${regionNameMap[region] || region} (${region})`;

const localAwsAccountId = ref(props.awsAccountId || undefined);
const localAwsAccountName = ref('');
const localRegion = ref(props.region || '');
const regionList = ref<RegionOption[]>([]);
const regionLoading = ref(false);
const templates = ref<TemplateItem[]>([]);
const selectedTemplateKey = ref('');

const activeTemplate = computed(() => templates.value.find((item) => item.key === selectedTemplateKey.value));

const buildTemplateKey = (awsAccountId: string, region: string) => `${awsAccountId}::${region}`;

type RegionCacheEntry = {
  regions: string[];
  fetchedAt: number;
  pending?: Promise<string[]>;
};

const REGION_CACHE_TTL_MS = 5 * 60 * 1000;
const regionCache = new Map<string, RegionCacheEntry>();

const loadTemplates = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    templates.value = raw ? JSON.parse(raw) : [];
  } catch {
    templates.value = [];
  }
};

const persistTemplates = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates.value));
};

const emitValue = () => {
  emit('update:awsAccountId', localAwsAccountId.value);
  emit('update:region', localRegion.value);
  emit('change', { awsAccountId: localAwsAccountId.value, region: localRegion.value });
};

const toRegionOptions = (regions: string[]): RegionOption[] =>
  regions.map((item) => ({
    label: getRegionLabel(item),
    value: item,
  }));

const ensureRegionOption = (region: string) => {
  if (!region) return;
  if (regionList.value.some((item) => item.value === region)) return;
  regionList.value = [{ label: getRegionLabel(region), value: region }, ...regionList.value];
};

const loadRegions = async (accountId: string) => {
  if (!accountId) {
    regionList.value = [];
    return;
  }
  try {
    const cached = regionCache.get(accountId);
    const now = Date.now();
    if (Array.isArray(cached?.regions) && now - cached.fetchedAt < REGION_CACHE_TTL_MS) {
      regionList.value = toRegionOptions(cached.regions);
      return;
    }

    regionLoading.value = true;
    if (cached?.pending) {
      const regions = await cached.pending;
      regionList.value = toRegionOptions(regions);
      return;
    }

    const pending = (async () => {
      const res = await ec2instance.regionList(String(accountId));
      return Array.isArray(res?.regions) ? (res.regions as string[]) : [];
    })();

    regionCache.set(accountId, { regions: [], fetchedAt: now, pending });
    const regions = await pending;
    regionCache.set(accountId, { regions, fetchedAt: Date.now() });
    regionList.value = toRegionOptions(regions);
  } finally {
    regionLoading.value = false;
  }
};

const saveCurrentTemplate = () => {
  if (!localAwsAccountId.value || !localRegion.value) return;
  const accountName = localAwsAccountName.value || activeTemplate.value?.accountName || localAwsAccountId.value;
  const key = buildTemplateKey(localAwsAccountId.value, localRegion.value);
  const nextItem: TemplateItem = {
    key,
    awsAccountId: localAwsAccountId.value,
    accountName,
    region: localRegion.value,
    label: `${accountName} ${getRegionLabel(localRegion.value)}`,
  };
  templates.value = [
    nextItem,
    ...templates.value.filter((item) => item.key !== key),
  ];
  selectedTemplateKey.value = key;
  persistTemplates();
};

const handleAccountChange = async (value?: string | Record<string, unknown>) => {
  if (!value) {
    localAwsAccountId.value = '';
    localAwsAccountName.value = '';
    localRegion.value = '';
    regionList.value = [];
    emitValue();
    return;
  }

  if (typeof value === 'object') {
    localAwsAccountId.value = value.id ;
    localAwsAccountName.value = typeof value.name === 'string' ? value.name : '';
    console.log('value', value,localAwsAccountName.value );
  } else {
    localAwsAccountId.value = String(value);
    const matched = templates.value.find((item) => item.awsAccountId === localAwsAccountId.value);
    localAwsAccountName.value = matched?.accountName || '';
  }

  localRegion.value = '';
  emitValue();
  await loadRegions(localAwsAccountId.value);
};

const handleRegionChange = () => {
  emitValue();
  saveCurrentTemplate();
};

const handleTemplateChange = async (key: string) => {
  const item = templates.value.find((template) => template.key === key);
  if (!item) return;
  localAwsAccountId.value = item.awsAccountId;
  localAwsAccountName.value = item.accountName;
  localRegion.value = item.region;
  ensureRegionOption(item.region);
  emitValue();
  void loadRegions(item.awsAccountId);
};

watch(
  () => props.awsAccountId,
  (value) => {
    if (value !== localAwsAccountId.value) localAwsAccountId.value = value || '';
  },
);

watch(
  () => props.region,
  (value) => {
    if (value !== localRegion.value) localRegion.value = value || '';
  },
);

onMounted(async () => {
  loadTemplates();
  if (props.awsAccountId && props.region) {
    const key = buildTemplateKey(props.awsAccountId, props.region);
    selectedTemplateKey.value = templates.value.some((t) => t.key === key) ? key : '';
    ensureRegionOption(props.region);
    if (props.awsAccountId) void loadRegions(props.awsAccountId);
    return;
  }
  if (templates.value.length) {
    selectedTemplateKey.value = templates.value[0].key;
    await handleTemplateChange(selectedTemplateKey.value);
    return;
  }
  if (localAwsAccountId.value) void loadRegions(localAwsAccountId.value);
});
</script>

<style scoped lang="scss">

.el-select-dropdown__item {
  height: auto;
  padding: 8px 12px;
  .template-option {
    line-height: 1.4;
    padding: 2px 0;
  }

  .template-title {
    font-weight: 600;
    color: #303133;
  }

  .template-sub {
    font-size: 12px;
    color: #909399;
  }
}
.aws-region-template-selector {

}
</style>
