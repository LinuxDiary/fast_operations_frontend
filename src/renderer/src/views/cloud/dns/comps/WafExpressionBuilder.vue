<template>
  <el-card shadow="never" class="expr-card">
    <div class="expr-header">
      <el-button type="primary" size="small" @click="addCondition">添加条件</el-button>
    </div>
    <div class="expr-body">
      <div v-for="(c, idx) in conditions" :key="c.uid || idx" class="expr-row">
        <el-select v-model="c.ruleKey" placeholder="选择字段" class="expr-field" @change="onRuleKeyChange(c)">
          <el-option v-for="d in ruleDefs" :key="d.ruleKey" :label="d.keyName" :value="d.ruleKey" />
        </el-select>
        <template v-if="isHeaderOrCookie(c)">
          <el-input
            v-model="c.headerOrCookieKey"
            :placeholder="getDef(c)?.placeholder_n || '键名，如 content-type'"
            class="expr-pre"
          />
        </template>
        <template v-if="getDef(c)?.ruleValueType !== 'boolean'">
          <el-select v-model="c.operator" placeholder="选择运算符" class="expr-operator">
            <el-option
              v-for="op in getDef(c)?.operators || []"
              :key="op.operator"
              :label="op.name"
              :value="op.operator"
            />
          </el-select>
        </template>

        <template v-if="getDef(c)?.ruleValueType === 'boolean'">
          <el-switch v-model="c.value" />
        </template>
        <template v-else-if="getDef(c)?.ruleValueType === 'select'">
          <el-select v-model="c.value" :placeholder="getDef(c)?.placeholder || '选择值'" class="expr-value">
            <el-option v-for="opt in getDef(c)?.countries || []" :key="opt.code" :label="opt.name" :value="opt.code" />
          </el-select>
        </template>
        <template v-else>
          <el-input
            v-if="getDef(c)?.ruleValueType === 'string'"
            v-model="c.valueStr"
            :placeholder="getDef(c)?.placeholder || '输入值'"
            class="expr-value"
          />
          <el-input-number
            v-else-if="getDef(c)?.ruleValueType === 'number'"
            v-model="c.value"
            class="expr-value"
          />
        </template>

        <div class="expr-joiner">
          <template v-if="!c.locked">
            <el-button size="small" type="primary" @click="finalizeRow(idx, 'and')">And</el-button>
            <el-button size="small" type="default" @click="finalizeRow(idx, 'or')">Or</el-button>
          </template>
          <template v-else>
            <el-tag size="small">{{ (c.joiner || 'and').toLowerCase() }}</el-tag>
          </template>
        </div>

        <el-button size="small" type="danger" @click="removeCondition(idx)">×</el-button>
      </div>
    </div>
    <div class="expr-preview">
      <div class="expr-title">表达式预览</div>
      <el-input v-model="expressionLocal" type="textarea" :rows="3" readonly />
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import ruleDefs from './wafRule.json';
import type { WafRuleDefItem, WafCondition, WafJoiner } from '@/types/typeTeam/waf-expression';
import { buildWafExpression, parseWafExpression } from '@/utils/waf';

const props = defineProps<{ expression?: string; visible?: boolean }>();
const emit = defineEmits<{ (e: 'update:expression', v: string): void }>();

const ruleDefsTyped = ruleDefs as unknown as WafRuleDefItem[];
const conditions = ref<WafCondition[]>([]);
// 直接使用条件自身的 value 进行双向绑定（boolean/number）

const expressionLocal = ref<string>(props.expression || '');

const getDef = (c: WafCondition | null): WafRuleDefItem | undefined => {
  if (!c) return undefined;
  return ruleDefsTyped.find(d => d.ruleKey === c.ruleKey);
};

const isHeaderOrCookie = (c: WafCondition): boolean => {
  return c.ruleKey === 'http.request.headers' || c.ruleKey === 'http.request.cookies';
};

const makeUid = (): string => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const addCondition = () => {
  const first = ruleDefsTyped[0];
  conditions.value.push({
    uid: makeUid(),
    ruleKey: first.ruleKey,
    operator: first.operators?.[0]?.operator,
    value: '',
    joiner: 'and',
    locked: false,
  });
};

const removeCondition = (idx: number) => {
  conditions.value.splice(idx, 1);
};

const setJoiner = (idx: number, j: WafJoiner) => {
  if (!conditions.value[idx]) return;
  conditions.value[idx].joiner = j;
};

const onRuleKeyChange = (c: WafCondition) => {
  const def = getDef(c);
  if (!def) return;
  if (def.ruleValueType === 'boolean') {
    c.operator = undefined;
    c.value = true;
    c.valueStr = undefined;
  } else {
    c.operator = def.operators?.[0]?.operator;
    c.value = undefined;
    c.valueStr = undefined;
  }
  c.headerOrCookieKey = undefined;
  c.locked = false;
};

// keep typed value
watch(
  conditions,
  () => {
    // normalize values
    conditions.value.forEach((c, idx) => {
      const def = getDef(c);
      if (!def) return;
      if (def.ruleValueType === 'boolean') {
        c.value = typeof c.value === 'boolean' ? c.value : true;
      } else if (def.ruleValueType === 'number') {
        c.value = typeof c.value === 'number' && Number.isFinite(c.value as number) ? c.value : undefined;
      } else {
        c.value = c.valueStr ?? (typeof c.value === 'string' ? c.value : String(c.value ?? ''));
      }
    });
    expressionLocal.value = buildWafExpression(conditions.value, ruleDefsTyped);
    emit('update:expression', expressionLocal.value);
  },
  { deep: true }
);

// 根据组件可见性和传入表达式进行初始化/重置，避免与 v-model 的循环触发
watch(
  () => props.visible,
  vis => {
    if (vis) {
      const t = (props.expression || '').trim();
      if (t) {
        conditions.value = parseWafExpression(t, ruleDefsTyped);
        conditions.value.forEach(c => {
          if (!c.uid) c.uid = makeUid();
        });
        expressionLocal.value = t;
      } else {
        conditions.value = [];
        addCondition();
        expressionLocal.value = '';
      }
    } else {
      // 隐藏时重置为初始状态
      conditions.value = [];
      addCondition();
      expressionLocal.value = '';
    }
  },
  { immediate: true }
);

const addConditionAt = (index: number) => {
  const first = ruleDefsTyped[0];
  const newC: WafCondition = {
    uid: makeUid(),
    ruleKey: first.ruleKey,
    operator: first.operators?.[0]?.operator,
    value: undefined,
    joiner: 'and',
    locked: false,
  };
  conditions.value.splice(index, 0, newC);
};

const finalizeRow = (idx: number, j: WafJoiner) => {
  const row = conditions.value[idx];
  if (!row) return;
  row.joiner = j;
  row.locked = true;
  addConditionAt(idx + 1);
};

// 不再需要映射同步，值直接绑定到条件对象
</script>

<style scoped>
.expr-card {
  border: 1px solid #e4e7ed;
  margin-bottom: 8px;
}
.expr-header {
  margin-bottom: 8px;
}
.expr-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.expr-field {
  width: 180px;
}
.expr-operator {
  width: 140px;
}
.expr-pre {
  width: 200px;
}
.expr-value {
  flex: 1;
}
.expr-preview {
  margin-top: 12px;
}
.expr-title {
  margin-bottom: 6px;
  color: #606266;
}
</style>
