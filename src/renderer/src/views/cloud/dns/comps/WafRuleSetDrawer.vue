<template>
  <el-drawer v-model="localVisible" title="WAF规则集管理" direction="rtl" size="70%" :before-close="handleClose">
    <div class="waf-rule-set-container">
      <div class="waf-actions" style="margin-bottom: 20px">
        <el-button type="primary" @click="openForm('add')">新增规则集</el-button>
        <el-button @click="fetchList">刷新列表</el-button>
      </div>

      <el-table v-loading="loading" :data="list" style="width: 100%" border>
        <el-table-column prop="id" label="规则集ID" width="240">
          <template #default="{ row }">
            <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.id)" title="点击复制实例ID">
              {{ row.id }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="规则集名称" width="240" />
        <el-table-column prop="description" label="描述" width="240" />
        <el-table-column prop="kind" label="类型" width="100" />
        <el-table-column prop="phase" label="阶段" width="220" />
        <el-table-column prop="version" label="版本" width="80" />
        <el-table-column prop="last_updated" label="最后更新" width="220">
          <template #default="{ row }">
            {{ formatDateTimeSlash(row.last_updated) }}
          </template>
        </el-table-column>
        <el-table-column prop="source" label="来源" width="140" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="openForm('edit', row)">编辑</el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-drawer>

  <el-dialog
    v-model="formVisible"
    :title="formMode === 'add' ? '新增规则集' : '编辑规则集'"
    width="1000px"
    :before-close="handleFormClose"
  >
    <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
      <el-form-item label="规则集名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入规则集名称" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入规则集描述" />
      </el-form-item>
      <el-form-item label="规则列表" prop="rules">
        <div class="rules-container">
          <div class="rules-header">
            <el-button type="primary" size="small" @click="addRule">添加规则</el-button>
            <!-- <el-button v-if="form.rules.length !== 0" type="primary" size="small">生成表达式</el-button> -->
          </div>
          <div v-if="form.rules.length === 0" class="empty-rules">暂无规则，点击上方按钮添加规则</div>
          <div v-else class="rules-list">
            <div v-for="(rule, index) in form.rules" :key="index" class="rule-item">
              <el-card shadow="never" class="rule-card">
                <div class="rule-header">
                  <span class="rule-title">规则 {{ index + 1 }}</span>
                  <el-button type="danger" size="small" @click="removeRule(index)">删除</el-button>
                </div>
                <el-form :model="rule" label-width="80px" class="rule-form">
                  <el-row :gutter="16">
                    <el-col :span="18">
                      <el-form-item label="动作">
                        <el-select v-model="rule.action" placeholder="选择动作" @change="handleActionChange(rule)">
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
                        <el-switch v-model="rule.enabled" />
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
                        >
                          所有速率限制规则
                        </el-checkbox>
                      </div>
                      <div class="checkbox-item">
                        <el-checkbox
                          :model-value="isComponentSelected(rule, 'http_request_firewall_managed')"
                          @change="(val: boolean) => toggleComponent(rule, 'http_request_firewall_managed', val)"
                        >
                          所有托管规则
                        </el-checkbox>
                      </div>
                      <div class="checkbox-item">
                        <el-checkbox
                          :model-value="isComponentSelected(rule, 'http_request_sbfm')"
                          @change="(val: boolean) => toggleComponent(rule, 'http_request_sbfm', val)"
                        >
                          所有超级自动程序攻击模式规则
                        </el-checkbox>
                      </div>
                      <div class="checkbox-item">
                        <el-checkbox
                          :model-value="isComponentSelected(rule, 'current')"
                          @change="(val: boolean) => toggleComponent(rule, 'current', val)"
                        >
                          所有其余自定义规则
                        </el-checkbox>
                      </div>
                    </div>
                  </el-form-item>
                  <el-form-item label="表达式" style="margin-top: 10px">
                    <el-input v-model="rule.expression" placeholder="例如: (ip.src eq 192.0.2.1)" />
                  </el-form-item>
                  <el-form-item label="描述">
                    <el-input type="textarea" :rows="2" v-model="rule.description" placeholder="规则描述" />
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
        <el-button @click="handleFormClose">取消</el-button>
        <el-button type="primary" @click="submit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { cfRules } from '@/api/index';
import type { Param } from '@/types/indexApi';
import type { DnsDomain } from '@/types/dns';
import type { CfRulesActionParameters } from '@/types/indexApi';
import { formatDateTimeSlash } from '@/utils/date';

// v-model:visible
const props = defineProps<{
  visible: boolean;
  domain: DnsDomain | null;
}>();
const emit = defineEmits(['update:visible', 'changed']);

const localVisible = computed({
  get: () => props.visible,
  set: (v: boolean) => emit('update:visible', v),
});

const loading = ref(false);
const list = ref<any[]>([]);

/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('实例ID已复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('实例ID已复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};
// "action_parameters": {
//         "phases": [
//             "http_request_sbfm",
//             "http_request_firewall_managed",
//             "http_ratelimit"
//         ],
//         "ruleset": "current"
//     }
// 规则类型定义
interface WafRule {
  action: 'managed_challenge' | 'block' | 'js_challenge' | 'skip' | 'challenge';
  expression: string;
  description: string;
  enabled: boolean;
  action_parameters?: CfRulesActionParameters;
}

// 表单数据类型
interface WafRuleSetForm {
  id?: string;
  name: string;
  description: string;
  rules: WafRule[];
}

const formVisible = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const formRef = ref();
const form = ref<WafRuleSetForm>({
  id: '',
  name: '',
  description: '',
  rules: [],
});
const formRules = {
  name: [{ required: true, message: '请输入规则集名称', trigger: 'blur' }],
  description: [{ required: true, message: '请输入规则集描述', trigger: 'blur' }],
};

watch(
  () => props.visible,
  async v => {
    if (v) {
      await fetchList();
    } else {
      list.value = [];
    }
  }
);

const handleClose = () => {
  emit('update:visible', false);
};

const fetchList = async () => {
  if (!props.domain?.id || !props.domain?.account_id) return;
  loading.value = true;
  try {
    const params: Param.cfRulesGetListReq = {
      zone_id: props.domain.id,
      account_id: props.domain.account_id,
    };
    const response = await cfRules.getList(params);
    // 根据用户提供的数据结构，结果为数组
    const data = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : [];
    list.value = data;
  } catch (error) {
    console.error('获取WAF规则集列表失败:', error);
    ElMessage.error('获取WAF规则集列表失败');
  } finally {
    loading.value = false;
  }
};

// 规则管理方法
const addRule = () => {
  const newRule: WafRule = {
    action: 'block',
    expression: '',
    description: '',
    enabled: true,
  };

  // 如果是skip动作，初始化action_parameters
  if (newRule.action === 'skip') {
    newRule.action_parameters = {
      phases: [],
      ruleset: 'current',
    };
  }

  form.value.rules.push(newRule);
};

const removeRule = (index: number) => {
  form.value.rules.splice(index, 1);
};

// WAF组件多选框相关方法
const isComponentSelected = (rule: WafRule, component: string): boolean => {
  if (rule.action !== 'skip' || !rule.action_parameters) {
    return false;
  }

  if (component === 'current') {
    return rule.action_parameters.ruleset === 'current';
  }

  return rule.action_parameters.phases?.includes(component as any) || false;
};

const toggleComponent = (rule: WafRule, component: string, selected: boolean) => {
  if (rule.action !== 'skip') {
    return;
  }

  // 确保action_parameters存在
  if (!rule.action_parameters) {
    rule.action_parameters = {
      phases: [],
      ruleset: 'current',
    };
  }

  if (component === 'current') {
    // 处理current选项
    if (selected) {
      rule.action_parameters.ruleset = 'current';
    } else {
      rule.action_parameters.ruleset = '';
    }
  } else {
    // 处理phases选项
    if (!rule.action_parameters.phases) {
      rule.action_parameters.phases = [];
    }

    const phaseComponent = component as 'http_request_sbfm' | 'http_request_firewall_managed' | 'http_ratelimit';
    const index = rule.action_parameters.phases.indexOf(phaseComponent);

    if (selected && index === -1) {
      rule.action_parameters.phases.push(phaseComponent);
    } else if (!selected && index > -1) {
      rule.action_parameters.phases.splice(index, 1);
    }
  }
};

// 处理动作变化时的action_parameters初始化
const handleActionChange = (rule: WafRule) => {
  if (rule.action === 'skip') {
    // 如果切换到skip动作，初始化action_parameters
    if (!rule.action_parameters) {
      rule.action_parameters = {
        phases: [],
        ruleset: 'current',
      };
    }
  } else {
    // 如果切换到其他动作，清除action_parameters
    delete rule.action_parameters;
  }
};

const openForm = (mode: 'add' | 'edit', row?: any) => {
  formMode.value = mode;
  if (mode === 'edit' && row) {
    const rules = (row.rules || []).map((rule: any) => {
      const wafRule: WafRule = {
        action: rule.action,
        expression: rule.expression,
        description: rule.description,
        enabled: rule.enabled,
      };

      // 如果是skip动作，确保action_parameters正确初始化
      if (rule.action === 'skip') {
        wafRule.action_parameters = rule.action_parameters || {
          phases: [],
          ruleset: 'current',
        };
      }

      return wafRule;
    });

    form.value = {
      id: row.id,
      name: row.name,
      description: row.description,
      rules,
    };
  } else {
    form.value = {
      id: '',
      name: '',
      description: '',
      rules: [],
    };
  }
  formVisible.value = true;
};

const handleFormClose = () => {
  formVisible.value = false;
  formRef.value?.resetFields?.();
};

const submit = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();

    // 验证规则列表
    if (form.value.rules.length === 0) {
      ElMessage.warning('请至少添加一条规则');
      return;
    }

    // 验证每条规则的必填字段
    for (let i = 0; i < form.value.rules.length; i++) {
      const rule = form.value.rules[i];
      if (!rule.expression.trim()) {
        ElMessage.warning(`规则 ${i + 1} 的表达式不能为空`);
        return;
      }
      if (!rule.description.trim()) {
        ElMessage.warning(`规则 ${i + 1} 的描述不能为空`);
        return;
      }
    }

    const params: Param.cfRulesSetRuleSetReq = {
      zone_id: props.domain?.id,
      account_id: props.domain?.account_id,
      rule: {
        name: form.value.name,
        description: form.value.description,
        kind: 'zone',
        phase: 'http_request_firewall_managed',
        rules: form.value.rules,
      },
    };
    if (formMode.value === 'add') {
      await cfRules.setRuleSet(params);
    } else {
      await cfRules.updateRule(params);
    }

    ElMessage.success(formMode.value === 'add' ? '添加成功' : '更新成功');
    handleFormClose();
    await fetchList();
    emit('changed');
  } catch (error) {
    console.error('提交WAF规则集失败:', error);
    ElMessage.error('提交失败');
  }
};

const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm('确定要删除这个WAF规则集吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    const params: Param.cfRulesDeleteRuleSetReq = {
      zone_id: props.domain?.id,
      account_id: props.domain?.account_id,
      rulesetId: row.id,
    };
    await cfRules.deleteRuleSet(params);
    ElMessage.success('删除成功');
    await fetchList();
    emit('changed');
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除WAF规则集失败:', error);
      ElMessage.error('删除失败');
    }
  }
};
</script>

<style scoped>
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
  max-height: 400px;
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
