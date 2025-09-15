import tseslint from '@electron-toolkit/eslint-config-ts'
import eslintConfigPrettier from '@electron-toolkit/eslint-config-prettier'
import eslintPluginVue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'

export default tseslint.config(
  { ignores: ['**/node_modules', '**/dist', '**/out'] },
  tseslint.configs.recommended,
  eslintPluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        extraFileExtensions: ['.vue'],
        parser: tseslint.parser,
      },
    },
  },
  {
    files: ['**/*.{ts,mts,tsx,vue}'],
    languageOptions: {
      globals: {
        // 命名空间类型声明
        API: 'readonly',
        TaskManagement: 'readonly',
        Cloud: 'readonly',
        UI: 'readonly',
        Business: 'readonly',
        Form: 'readonly',
        Component: 'readonly',
        Utility: 'readonly',
      },
    },
    rules: {
      // Vue 相关规则
      'vue/require-default-prop': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/attributes-order': 'off', // 禁用属性顺序检查
      'vue/v-on-event-hyphenation': 'off', // 关闭事件名连字符检查
      'vue/block-lang': [
        'error',
        {
          script: {
            lang: 'ts',
          },
        },
      ],

      // 与 Prettier 兼容的规则（关闭可能冲突的格式化规则）
      semi: 'off', // 由 Prettier 处理
      quotes: 'off', // 由 Prettier 处理 - 不检查单双引号
      '@typescript-eslint/quotes': 'off', // TypeScript 引号规则也关闭
      'comma-dangle': 'off', // 由 Prettier 处理
      'max-len': 'off', // 由 Prettier 处理
      indent: 'off', // 由 Prettier 处理
      'object-curly-spacing': 'off', // 由 Prettier 处理
      'arrow-parens': 'off', // 由 Prettier 处理
      'quote-props': 'off', // 由 Prettier 处理

      // 代码质量规则（不与 Prettier 冲突）
      'no-unused-vars': 'warn', // 未使用变量警告
      'no-console': 'warn', // console 警告
      'prefer-const': 'error', // 优先使用 const
      'no-var': 'error', // 禁用 var
      
      // TypeScript 相关规则
      '@typescript-eslint/explicit-function-return-type': 'off', // 关闭函数返回类型检查

      // Vue 特定规则（不与 Prettier 冲突）
      'vue/html-self-closing': 'off', // 由 Prettier 处理
      'vue/max-attributes-per-line': 'off', // 由 Prettier 处理
      'vue/singleline-html-element-content-newline': 'off', // 由 Prettier 处理
      'vue/multiline-html-element-content-newline': 'off', // 由 Prettier 处理
      'vue/attribute-hyphenation': 'off', // 关闭属性连字符检查
    },
  },
  // 必须放在最后，用于禁用与 Prettier 冲突的规则
  eslintConfigPrettier
)
