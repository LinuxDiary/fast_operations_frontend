<template>
  <div class="script-detail-card">
    <div class="script-header">
      <el-tag v-if="script.script_entity.name" type="success">{{ script.script_entity.name }}</el-tag>
      <el-tag v-else type="info">未选择脚本</el-tag>
    </div>
    <el-form :model="script" label-width="90px" class="script-form">
      <el-form-item label="脚本">
        <SelectScript disabled style="width: 100%" :model-value="script.script_id" placeholder="选择脚本" />
      </el-form-item>
      <el-form-item label="名称">
        <el-input disabled :model-value="script.name" clearable />
      </el-form-item>
      <el-form-item label="备注">
        <el-input disabled :model-value="script.remark" clearable />
      </el-form-item>
      <el-form-item label="运行环境" prop="run_env">
        <template #label>
          <div class="label-box">
            运行环境
            <el-tooltip content="如果选择本地执行，如果该分组选择了线上执行，则以分组的配置为准" placement="top">
              <el-icon>
                <Warning />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        {{ script.run_env == 1 ? '本地执行/继承分组配置' : '线上执行' }}
        <!-- <el-radio-group v-model="script.run_env">
          <el-radio :label="1">本地执行/继承分组配置</el-radio>
          <el-radio :label="2">线上执行</el-radio>
        </el-radio-group> -->
      </el-form-item>
      <!-- <hostCheckBox
        :hosts="hosts"
        v-if="script.run_env === 2"
        :cloudHosts="cloudHosts"
        v-model:checkedHosts="script.hosts"
        v-model:checkedCloudHosts="script.cloudHosts"
      /> -->
      <el-form-item label="脚本类型" v-if="script.script_entity.script_type">
        {{ script.script_entity.script_type }}
      </el-form-item>
      <el-form-item label="标签" v-if="script.script_entity.tags && script.script_entity.tags.length > 0">
        <el-tag v-for="tag in script.script_entity.tags" :key="tag" style="margin-right: 8px">{{ tag }}</el-tag>
      </el-form-item>

      <el-form-item label="描述" v-if="script.script_entity.description">
        <div class="description-text">{{ script.script_entity.description }}</div>
      </el-form-item>
      <el-form-item label="参数" v-if="script.script_entity.form_str && script.script_entity.form_str !== '{}'">
        <!-- {{ script.parameters }} -->
        <!-- {{ updateParameters(script.parameters, script.form_str) }} -->

        <anylysisScript
          :typeObj="TypeParser.parseType(script.script_entity.form_str)"
          :model-value="script.params"
          style="width: 100%"
          disabled
        />
        <!-- <div>
                  <el-button type="primary">保存并执行</el-button>
                </div> -->
      </el-form-item>
    </el-form>
    <template v-if="!script.script_id">
      <el-empty description="请先选择脚本" :image-size="80" />
    </template>
  </div>
</template>
<script lang="ts" setup>
import TypeParser from '@/components/fast-form/utils/analysis';
import SelectScript from '@/components/selectScript/index.vue';
import hostCheckBox from '@/views/templateManagement/components/hostCheckBox/index.vue';

// import anylysisScript
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
import { watch } from 'vue';

const props = defineProps({
  script: {
    type: Object,
    default: () => ({}),
  },
});
</script>
<style scoped lang="scss">
.label-box {
  display: flex;
  align-items: center;

  .el-icon {
    margin-left: 4px;
  }
}

.action-header {
  padding-left: 20px;
  height: 60px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #eee;
}

.script-detail-card {
  width: 100%;
  padding: 20px;
  border: 1px solid #e9ecef;
  border-radius: 12px;
  background: #fff;
  transition: all 0.3s ease;

  //   border-color: #03bf8a;
  box-shadow: 0 4px 12px rgba(3, 191, 138, 0.15);
  &.active {
    .script-header h3 {
      color: #03bf8a;
    }
  }

  .script-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding-bottom: 15px;
    border-bottom: 1px solid #f0f0f0;

    h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      color: #303133;
      transition: color 0.3s ease;
    }
  }

  .script-form {
    .description-text {
      color: #606266;
    }
  }
}
</style>
