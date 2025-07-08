<template>
  <div class="system-warp">
    <el-row :gutter="20">
      <el-col :span="6" v-for="item in systemOption" :key="item.ImageId">
        <el-tooltip :content="item.Description">
          <div class="system-list" :class="item.ImageId === modelValue ? 'active' : ''"
            @click="handlePickSystem(item)">
            <span>{{ item.Description }}</span>
          </div>
        </el-tooltip>

      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { searchAmiList } from '@/api'
import { ElMessage } from 'element-plus'

// 定义props和emits
interface Props {
  modelValue?: any
}
const handlePickSystem = (item: any) => {
  // serverData.value.image_id = item.ImageId
  emit('update:modelValue', item.ImageId)
  // serverData.value.systemName=item.label
}
interface Emits {
  (e: 'update:modelValue', value: any): void
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null
})

const emit = defineEmits<Emits>()

// 响应式数据
const systemOption = ref<any[]>([])

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => emit('update:modelValue', value)
})

/**
 * 获取系统镜像列表
 */
const getSystemOption = async () => {
  try {
    systemOption.value = await searchAmiList()
  } catch (error) {
    console.error('获取系统镜像列表失败:', error)
  }
}

// 组件挂载时获取数据
onMounted(() => {
  getSystemOption()
})
</script>

<style lang="scss" scoped>
// .system-selector {
//   width: 100%;
// }

// .system-option {
//   padding: 4px 0;
// }

// .system-option-title {
//   font-weight: 500;
//   color: #303133;
//   margin-bottom: 2px;
// }

// .system-option-desc {
//   font-size: 12px;
//   color: #909399;
//   // line-height: 1.4;
// }
.system-warp {
  cursor: pointer;

  .system-list {
    margin-bottom: 20px;
    // width: 180px;
    height: 76px;
    border-radius: 4px 4px 4px 4px;
    border: 1px solid #00000033;
    padding: 20px;
    display: flex;
    align-items: center;
    font-weight: 500;
    font-size: 14px;
    color: #000000;

    span {

      overflow: hidden;
      text-overflow: ellipsis;
      //文字溢出两行省略
      display: -webkit-box;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      -webkit-box-orient: vertical;
      word-break: break-all;
    }

    line-height: 1.4;

    &.active {

      border: 1px solid #03BF8A;
      background-image: url('@/assets/cloud/system-bg.png');
      background-size: 48px 52px;
      background-position: bottom right;
      background-repeat: no-repeat;
    }
  }
}
</style>