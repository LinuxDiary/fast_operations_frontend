<template>
  <div class="random-string-input">
    <el-input
      v-model="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :clearable="clearable"
    
    >
      <template #append>
        <el-button :disabled="disabled" @click="dialogVisible = true">
          <el-icon><Setting /></el-icon>
        </el-button>
      </template>
    </el-input>

    <el-dialog v-model="dialogVisible" title="随机字符串生成设置" width="680px">
      <el-form label-width="120px" label-position="left">
        <el-form-item label="长度">
          <el-input-number v-model="rules.length" :min="1" :max="2048" :step="1" />
          <div class="help">建议：16-64（Token/密码一般不低于 32）。</div>
        </el-form-item>

        <el-form-item label="字符组成" required>
          <div class="row">
            <el-checkbox v-model="rules.lowercase">小写 a-z</el-checkbox>
            <el-checkbox v-model="rules.uppercase">大写 A-Z</el-checkbox>
            <el-checkbox v-model="rules.digits">数字 0-9</el-checkbox>
            <el-checkbox v-model="rules.symbols">符号</el-checkbox>
          </div>
          <div class="row sub">
            <el-checkbox v-model="rules.avoidAmbiguous">避免易混淆字符（0/O/1/l/I）</el-checkbox>
            <el-checkbox v-model="rules.ensureEachGroup">保证每组选至少 1 个</el-checkbox>
          </div>
        </el-form-item>

        <el-form-item v-if="rules.symbols" label="符号集合">
          <el-input
            v-model="rules.symbolSet"
            placeholder="例如: !@#$%^&*()-_=+[]{};:,.?/|~`"
            clearable
          />
          <div class="help">留空将使用默认符号集合。</div>
        </el-form-item>

        <el-form-item label="排除字符">
          <el-input v-model="rules.excludeChars" placeholder="例如: 0OIl1" clearable />
          <div class="help">这里填的字符会从最终可用字符集中移除。</div>
        </el-form-item>

        <el-form-item label="前缀 / 后缀">
          <div class="row">
            <el-input v-model="rules.prefix" placeholder="前缀（可选）" clearable />
            <el-input v-model="rules.suffix" placeholder="后缀（可选）" clearable />
          </div>
          <div class="help">最终长度 = 前缀 + 生成主体 + 后缀。长度设置只控制“生成主体”。</div>
        </el-form-item>

        <el-form-item label="预览">
          <div class="preview">
            <div class="meta">
              <el-tag size="small" type="info">可用字符：{{ charset.length }} 个</el-tag>
              <el-tag v-if="warnings.length" size="small" type="warning">注意：{{ warnings.length }} 条</el-tag>
            </div>
            <el-input :model-value="previewText" type="textarea" :rows="3" readonly />
            <div v-if="warnings.length" class="warnings">
              <div v-for="(w, i) in warnings" :key="i" class="w">{{ w }}</div>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="footer">
          <el-button @click="restoreDefaults">恢复默认</el-button>
          <el-button :disabled="!modelValue" @click="copyCurrent">复制当前值</el-button>
          <el-button type="primary" :disabled="!canGenerate" @click="generateAndApply">生成并应用</el-button>
          <el-button @click="dialogVisible = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';

defineOptions({ name: 'RandomStringInput' });
const modelValue = defineModel<string>('objValue', {required: true});
const props = defineProps<{
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  clearable?: boolean;
}>();

const emit = defineEmits<{
  generated: [val: string];
}>();

const dialogVisible = ref(false);

type Rules = {
  length: number;
  lowercase: boolean;
  uppercase: boolean;
  digits: boolean;
  symbols: boolean;
  symbolSet: string;
  avoidAmbiguous: boolean;
  ensureEachGroup: boolean;
  excludeChars: string;
  prefix: string;
  suffix: string;
};

const DEFAULT_SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/|~`';
const DEFAULT_RULES: Rules = {
  length: 32,
  lowercase: true,
  uppercase: true,
  digits: true,
  symbols: false,
  symbolSet: DEFAULT_SYMBOLS,
  avoidAmbiguous: true,
  ensureEachGroup: true,
  excludeChars: '',
  prefix: '',
  suffix: '',
};

const rules = reactive<Rules>({ ...DEFAULT_RULES });

const groups = computed(() => {
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const digits = '0123456789';
  const symbols = (rules.symbolSet || DEFAULT_SYMBOLS) as string;
  return {
    lower: rules.lowercase ? lower : '',
    upper: rules.uppercase ? upper : '',
    digits: rules.digits ? digits : '',
    symbols: rules.symbols ? symbols : '',
  };
});

const charset = computed(() => {
  let chars = `${groups.value.lower}${groups.value.upper}${groups.value.digits}${groups.value.symbols}`;
  // 去重（避免符号集合里有重复字符）
  chars = Array.from(new Set(chars.split(''))).join('');

  if (rules.avoidAmbiguous) {
    const ambiguous = new Set(['0', 'O', '1', 'l', 'I']);
    chars = chars
      .split('')
      .filter(c => !ambiguous.has(c))
      .join('');
  }

  const exclude = String(rules.excludeChars || '');
  if (exclude) {
    const set = new Set(exclude.split(''));
    chars = chars
      .split('')
      .filter(c => !set.has(c))
      .join('');
  }

  return chars;
});

const enabledGroupCount = computed(() => {
  const g = groups.value;
  return [g.lower, g.upper, g.digits, g.symbols].filter(Boolean).length;
});

const warnings = computed(() => {
  const out: string[] = [];
  if (!enabledGroupCount.value) out.push('请至少勾选一种字符类型（小写/大写/数字/符号）。');
  if (charset.value.length === 0) out.push('可用字符集为空：可能被“避免易混淆字符/排除字符”全部过滤了。');
  if (rules.ensureEachGroup && rules.length < enabledGroupCount.value) {
    out.push(`开启“保证每组选至少 1 个”时，长度至少应为 ${enabledGroupCount.value}。`);
  }
  return out;
});

const canGenerate = computed(() => warnings.value.length === 0);

const previewText = computed(() => {
  const parts: string[] = [];
  parts.push(`前缀: ${rules.prefix || '(无)'}`);
  parts.push(`后缀: ${rules.suffix || '(无)'}`);
  parts.push(`主体长度: ${rules.length}`);
  parts.push(`可用字符集预览: ${charset.value.slice(0, 120)}${charset.value.length > 120 ? '…' : ''}`);
  return parts.join('\n');
});

const restoreDefaults = () => {
  Object.assign(rules, { ...DEFAULT_RULES });
  ElMessage.success('已恢复默认规则');
};

const copyCurrent = async () => {
  const text = String(props.modelValue || '');
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('已复制');
  } catch {
    ElMessage.warning('复制失败（浏览器权限限制），请手动复制');
  }
};

const cryptoRandomUint32 = (): number => {
  const c = (globalThis as any).crypto;
  if (c?.getRandomValues) {
    const arr = new Uint32Array(1);
    c.getRandomValues(arr);
    return arr[0]!;
  }
  // fallback
  return Math.floor(Math.random() * 2 ** 32);
};

const randomInt = (maxExclusive: number): number => {
  // 0 <= x < maxExclusive
  if (maxExclusive <= 0) return 0;
  const max = Math.floor(maxExclusive);
  if (max <= 1) return 0;
  // rejection sampling to reduce modulo bias
  const range = 2 ** 32;
  const limit = Math.floor(range / max) * max;
  while (true) {
    const x = cryptoRandomUint32();
    if (x < limit) return x % max;
  }
};

const pickOne = (s: string): string => s[randomInt(s.length)] ?? '';

const shuffle = (arr: string[]): string[] => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const generateCore = (len: number, all: string, mustGroups: string[]): string => {
  const out: string[] = [];
  if (rules.ensureEachGroup) {
    for (const g of mustGroups) out.push(pickOne(g));
  }
  while (out.length < len) out.push(pickOne(all));
  shuffle(out);
  return out.join('');
};

const generateAndApply = () => {
  if (!canGenerate.value) {
    ElMessage.warning(warnings.value[0] || '规则配置不正确');
    return;
  }
  const all = charset.value;
  const mustGroups = [groups.value.lower, groups.value.upper, groups.value.digits, groups.value.symbols].filter(Boolean);
  const core = generateCore(rules.length, all, mustGroups);
  const val = `${rules.prefix || ''}${core}${rules.suffix || ''}`;
  // emit('update:modelValue', val);
  modelValue.value = val;
  dialogVisible.value = false;
  ElMessage.success('已生成并应用');
};
</script>

<style scoped>
.random-string-input {
  width: 100%;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  width: 100%;
}

.row.sub {
  margin-top: 8px;
}

.help {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.preview {
  width: 100%;
  display: grid;
  gap: 8px;
}

.preview .meta {
  display: flex;
  gap: 8px;
  align-items: center;
}

.warnings {
  font-size: 12px;
  color: #e6a23c;
}

.warnings .w {
  line-height: 18px;
}

.footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>


