<template>
  <el-dialog v-model="localVisible" title="批量设置" width="1000px">
    <el-form label-width="100px" class="rule-form">
      <el-form-item label="已选域名">
        <div style="display: flex; flex-wrap: wrap; gap: 6px; max-height: 90px; overflow-y: auto">
          <el-tag v-for="d in domains" :key="d.id" size="small">{{ d.name }}</el-tag>
        </div>
      </el-form-item>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="SSL模式">
            <el-select v-model="sslMode" placeholder="选择模式" clearable style="width: 220px">
              <el-option label="灵活" value="flexible" />
              <el-option label="完全" value="full" />
              <el-option label="严格" value="strict" />
              <el-option label="源拉取" value="origin_pull" />
              <el-option label="关闭" value="off" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="HTTPS">
            <div style="display: flex; align-items: center; gap: 8px">
              <el-switch v-model="httpsOn" inline-prompt active-text="开启" inactive-text="关闭" />
            </div>
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="WAF规则集">
        <div class="rules-container">
          <div class="rules-header">
            <el-button type="primary" size="small" @click="onBuildExprClick">构建表达式</el-button>
          </div>
          <WafExpressionBuilder
            v-if="showExprBuilder"
            v-model:expression="rule!.expression"
            :visible="showExprBuilder"
          />
          <div v-if="!rule" class="empty-rules">暂无规则，点击上方按钮添加规则</div>
          <div v-else class="rules-list">
            <div class="rule-item">
              <el-card shadow="never" class="rule-card">
                <el-form :model="rule" label-width="80px" class="rule-form">
                  <el-row :gutter="16">
                    <el-col :span="18">
                      <el-form-item label="动作">
                        <el-select v-model="rule!.action" placeholder="选择动作" @change="handleActionChange">
                          <el-option label="托管查询 (managed_challenge)" value="managed_challenge" />
                          <el-option label="阻止 (block)" value="block" />
                          <el-option label="js质询 (js_challenge)" value="js_challenge" />
                          <el-option label="跳过 (skip)" value="skip" />
                          <el-option label="交互性质询 (challenge)" value="challenge" />
                        </el-select>
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="启用">
                        <el-switch v-model="rule!.enabled" />
                      </el-form-item>
                    </el-col>
                  </el-row>
                  <el-form-item v-if="rule && rule.action === 'skip'" label="跳过组件">
                    <div class="waf-components-container">
                      <div class="checkbox-item">
                        <el-checkbox
                          :model-value="isComponentSelected('http_ratelimit')"
                          @change="val => toggleComponent('http_ratelimit', val)"
                        >
                          所有速率限制规则
                        </el-checkbox>
                      </div>
                      <div class="checkbox-item">
                        <el-checkbox
                          :model-value="isComponentSelected('http_request_firewall_managed')"
                          @change="val => toggleComponent('http_request_firewall_managed', val)"
                        >
                          所有托管规则
                        </el-checkbox>
                      </div>
                      <div class="checkbox-item">
                        <el-checkbox
                          :model-value="isComponentSelected('http_request_sbfm')"
                          @change="val => toggleComponent('http_request_sbfm', val)"
                        >
                          所有超级自动程序攻击模式规则
                        </el-checkbox>
                      </div>
                      <div class="checkbox-item">
                        <el-checkbox :model-value="isCurrentSelected" @change="val => toggleComponent('current', val)">
                          所有其余自定义规则
                        </el-checkbox>
                      </div>
                    </div>
                  </el-form-item>
                  <el-form-item label="表达式" style="margin-top: 10px">
                    <el-input v-model="rule!.expression" placeholder="例如: (ip.src eq 192.0.2.1)" />
                  </el-form-item>
                  <el-form-item label="描述" style="margin-top: 10px">
                    <el-input type="textarea" :rows="2" v-model="rule!.description" placeholder="规则描述" />
                  </el-form-item>
                </el-form>
              </el-card>
            </div>
          </div>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="submit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { DnsDomain } from '@/types/dns';
import type { Param } from '@/types/indexApi';
import { ElMessage } from 'element-plus';
import { cloudflare } from '@/api/index';
import WafExpressionBuilder from './WafExpressionBuilder.vue';

const props = defineProps<{
  visible: boolean;
  domains: DnsDomain[];
}>();
const emit = defineEmits(['update:visible', 'submitted']);

const localVisible = computed({
  get: () => props.visible,
  set: (v: boolean) => emit('update:visible', v),
});

const sslMode = ref<string | undefined>(undefined);
const httpsOn = ref<boolean>(false);
const rule = ref<Param.Ruleset | null>(null);
const showExprBuilder = ref(false);

const addRule = () => {
  rule.value = {
    action: 'block',
    expression: '',
    description: '',
    enabled: true,
  };
};

const resetState = () => {
  sslMode.value = undefined;
  httpsOn.value = false;
  rule.value = null;
  showExprBuilder.value = false;
};

watch(
  () => props.visible,
  v => {
    if (v) {
      resetState();
      addRule();
      showExprBuilder.value = false;
    } else {
      resetState();
    }
  }
);

const onBuildExprClick = () => {
  showExprBuilder.value = true;
};
const handleActionChange = (action: string) => {
  if (!rule.value) return;
  rule.value.action = action;
  if (action === 'skip') {
    if (!rule.value.action_parameters) {
      rule.value.action_parameters = { phases: [], ruleset: 'current' };
    }
  } else {
    delete rule.value.action_parameters;
  }
};
const isComponentSelected = (component: 'http_ratelimit' | 'http_request_firewall_managed' | 'http_request_sbfm') => {
  const r = rule.value;
  if (!r || r.action !== 'skip' || !r.action_parameters) return false;
  return (r.action_parameters.phases || []).includes(component);
};
const toggleComponent = (
  component: 'http_ratelimit' | 'http_request_firewall_managed' | 'http_request_sbfm' | 'current',
  selected: boolean
) => {
  const r = rule.value;
  if (!r || r.action !== 'skip') return;
  if (!r.action_parameters) r.action_parameters = { phases: [], ruleset: 'current' };
  if (component === 'current') {
    r.action_parameters.ruleset = selected ? 'current' : '';
    return;
  }
  if (!r.action_parameters.phases) r.action_parameters.phases = [];
  const idx = r.action_parameters.phases.indexOf(component as any);
  if (selected && idx === -1) {
    r.action_parameters.phases.push(component as any);
  } else if (!selected && idx > -1) {
    r.action_parameters.phases.splice(idx, 1);
  }
};
const isCurrentSelected = computed(() => {
  const r = rule.value;
  if (!r || r.action !== 'skip' || !r.action_parameters) return false;
  return r.action_parameters.ruleset === 'current';
});

const accountId = computed<number | undefined>(() => {
  const ids = Array.from(new Set((props.domains || []).map(d => String(d.account_id))));
  if (ids.length === 1) return Number(ids[0]);
  return undefined;
});

const submit = async () => {
  if (!props.domains || props.domains.length === 0) return;
  if (!accountId.value) {
    ElMessage.error('请选择同一账号下的域名进行批量设置');
    return;
  }
  const zoneIds = props.domains.map(d => d.id);
  const params: Param.cloudflareSetRuleSetReq = {
    zone_ids: zoneIds,
    account_id: accountId.value,
  };
  if (sslMode.value) params.ssl_mode = sslMode.value;
  params.https_status = httpsOn.value ? 'on' : 'off';
  if (rule.value) {
    params.rule = {
      action: rule.value.action,
      expression: rule.value.expression,
      description: rule.value.description,
      enabled: !!rule.value.enabled,
      action_parameters: rule.value.action === 'skip' ? rule.value.action_parameters : undefined,
    };
  }
  try {
    await cloudflare.setRuleSet(params);
    ElMessage.success('批量设置成功');
    emit('submitted');
    localVisible.value = false;
  } catch {
    ElMessage.error('批量设置失败');
  }
};
const handleClose = () => {
  localVisible.value = false;
  showExprBuilder.value = false;
};
</script>

<style scoped>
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
.dialog-footer {
  display: flex;
  justify-content: right;
}
</style>
