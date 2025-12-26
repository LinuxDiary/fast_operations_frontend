<template>
  <div class="rules-container">
    <div class="rules-header">
      <el-button type="primary" size="small" @click="addRule" :disabled="disabled">添加规则</el-button>
    </div>

    <div class="rules-list">
      <template v-if="rules.length">
        <div class="rule-item" v-for="(rule, ruleIndex) in rules" :key="ruleIndex">
          <el-card shadow="never" class="rule-card">
            <div class="rule-header">
              <span class="rule-title">规则 {{ ruleIndex + 1 }}</span>
              <el-button type="danger" size="small" @click="removeRule(ruleIndex)" :disabled="disabled">删除</el-button>
            </div>
            <el-form
              :ref="el => setRuleFormRef(el, ruleIndex)"
              :model="rule"
              :rules="ruleFormRules"
              label-width="80px"
              class="rule-form"
            >
              <el-row :gutter="16">
                <el-col :span="18">
                  <el-form-item label="动作">
                    <el-select v-model="rule.action" placeholder="选择动作" @change="handleActionChange(rule)" :disabled="disabled">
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
                    <el-switch v-model="rule.enabled" :disabled="disabled" />
                  </el-form-item>
                </el-col>
              </el-row>

              <el-form-item
                label="要跳过的 WAF 组件"
                v-if="rule.action === 'skip'"
                style="margin-top: 10px; margin-bottom: 30px"
              >
                <div class="waf-components-container">
                  <div class="checkbox-item">
                    <el-checkbox
                      :model-value="isComponentSelected(rule, 'http_ratelimit')"
                      @change="(val: boolean) => toggleComponent(rule, 'http_ratelimit', val)"
                      :disabled="disabled"
                    >
                      所有速率限制规则
                    </el-checkbox>
                  </div>
                  <div class="checkbox-item">
                    <el-checkbox
                      :model-value="isComponentSelected(rule, 'http_request_firewall_managed')"
                      @change="(val: boolean) => toggleComponent(rule, 'http_request_firewall_managed', val)"
                      :disabled="disabled"
                    >
                      所有托管规则
                    </el-checkbox>
                  </div>
                  <div class="checkbox-item">
                    <el-checkbox
                      :model-value="isComponentSelected(rule, 'http_request_sbfm')"
                      @change="(val: boolean) => toggleComponent(rule, 'http_request_sbfm', val)"
                      :disabled="disabled"
                    >
                      所有超级自动程序攻击模式规则
                    </el-checkbox>
                  </div>
                  <div class="checkbox-item">
                    <el-checkbox
                      :model-value="isComponentSelected(rule, 'current')"
                      @change="(val: boolean) => toggleComponent(rule, 'current', val)"
                      :disabled="disabled"
                    >
                      所有其余自定义规则
                    </el-checkbox>
                  </div>
                </div>
              </el-form-item>

              <el-form-item label="表达式" prop="expression" required style="margin-top: 10px">
                <el-input v-model="rule.expression" placeholder="例如: (ip.src eq 192.0.2.1)" :disabled="disabled" />
              </el-form-item>
              <el-form-item label="描述" prop="description" required>
                <el-input
                  type="textarea"
                  :rows="2"
                  v-model="rule.description"
                  placeholder="规则描述"
                  :disabled="disabled"
                />
              </el-form-item>
            </el-form>
          </el-card>
        </div>
      </template>
      <template v-else>
        <div class="empty-rules">暂无规则，请点击“添加规则”</div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { WafRule } from '@/types/typeTeam/waf';
import type { FormRules } from 'element-plus';

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
  }>(),
  { disabled: false }
);

const rules = defineModel<WafRule[]>('rules', { default: () => [] });

const ruleFormRules: FormRules = {
  expression: [{ required: true, message: '请输入表达式', trigger: 'blur' }],
  description: [{ required: true, message: '请输入规则描述', trigger: 'blur' }],
};

const ruleFormRefs = ref<any[]>([]);
const setRuleFormRef = (el: any, idx: number) => {
  if (!el) return;
  ruleFormRefs.value[idx] = el;
};

// 处理动作变化时的action_parameters初始化
const handleActionChange = (rule: WafRule) => {
  if (rule.action === 'skip') {
    if (!rule.action_parameters) {
      rule.action_parameters = { phases: [], ruleset: 'current' };
    }
  } else {
    delete rule.action_parameters;
  }
};

// WAF组件多选框相关方法
const isComponentSelected = (rule: WafRule, component: string): boolean => {
  if (rule.action !== 'skip' || !rule.action_parameters) return false;
  if (component === 'current') return rule.action_parameters.ruleset === 'current';
  return rule.action_parameters.phases?.includes(component as any) || false;
};

const toggleComponent = (rule: WafRule, component: string, selected: boolean) => {
  if (rule.action !== 'skip') return;
  if (!rule.action_parameters) {
    rule.action_parameters = { phases: [], ruleset: 'current' };
  }
  if (component === 'current') {
    rule.action_parameters.ruleset = selected ? 'current' : '';
    return;
  }
  if (!rule.action_parameters.phases) rule.action_parameters.phases = [];
  const phaseComponent = component as 'http_request_sbfm' | 'http_request_firewall_managed' | 'http_ratelimit';
  const idx = rule.action_parameters.phases.indexOf(phaseComponent);
  if (selected && idx === -1) rule.action_parameters.phases.push(phaseComponent);
  else if (!selected && idx > -1) rule.action_parameters.phases.splice(idx, 1);
};

const addRule = () => {
  if (props.disabled) return;
  const newRule: WafRule = { action: 'block', expression: '', description: '', enabled: true };
  rules.value.push(newRule);
};

const removeRule = (idx: number) => {
  if (props.disabled) return;
  rules.value.splice(idx, 1);
  ruleFormRefs.value.splice(idx, 1);
};

const validate = async (): Promise<boolean> => {
  const refs = ruleFormRefs.value || [];
  try {
    for (const f of refs) {
      if (!f?.validate) continue;
      // Element Plus：不传 callback 才会返回 Promise<boolean>（或失败 reject）
      const res = await f.validate();
      if (res === false) return false;
    }
    return true;
  } catch {
    return false;
  }
};

defineExpose({ validate, addRule });
</script>

<style scoped lang="scss">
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


