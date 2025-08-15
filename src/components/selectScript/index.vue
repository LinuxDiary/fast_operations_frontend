<template>
  <el-select v-model="value" placeholder="请选择脚本" :loading="loading" @visible-change="handleVisibleChange"
    @scroll="handleScroll" class="script-select" @change="handleChange">
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-input v-model="searchKeyword" placeholder="搜索脚本名称或备注" clearable @input="handleSearchInput"
          @keyup.enter="handleSearchClick" style="width: 200px;">
        </el-input>
        <el-button type="primary" @click="handleSearchClick" class="search-btn">
          搜索
        </el-button>
      </div>
    </template>

    <!-- 脚本选项 -->
    <el-option v-for="item in scriptList" :key="item.id" :label="item.name" :value="item.id" class="script-option">
      <div class="option-content">
        <div class="option-main">
          <continue class="script-warp">
            <div class="script-name">
              <span class="option-name">{{ item.name }}</span>
              <el-tooltip effect="light" placement="top">
                <template #content>
                  <div v-for="tag in item.tags" :key="tag">
                    <el-tag size="small" class="option-tag">
                      {{ tag }}
                    </el-tag>
                  </div>
                </template>
                <el-tag v-if="item.tags && item.tags.length > 0" size="small" class="option-tag">
                  {{ item.tags[0] }}
                </el-tag>
              </el-tooltip>

            </div>

            <div class="script-type">
              <el-tag class="script-tag" size="small" type="info">{{ item.script_type }}</el-tag>
              <span class="script-desc">{{ item.description }}</span>
            </div>
          </continue>
        </div>
        <div v-if="item.remark" class="option-remark">
          {{ item.remark }}
        </div>
      </div>
    </el-option>

    <!-- 空状态 -->
    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty
          :description="searchKeyword ? '未找到匹配的脚本' : '暂无脚本数据'"
          :image-size="80"
        >
          <template v-if="!searchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh">
              刷新数据
            </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer  v-if="loading && scriptList.length > 0 && pagination.page > 1">
      <div class="loading-more">
        <el-icon class="is-loading">
          <Loading />
        </el-icon>
        <span>加载中...</span>
      </div>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { script } from '@/api'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import { debounce } from 'lodash-es'

interface ScriptItem {
  id: string
  name: string
  remark?: string
  cfid?: string
  create_time?: string
  update_time?: string
  tags?: string[]
  description?: string
}

interface Props {
  placeholder?: string
  disabled?: boolean
}

withDefaults(defineProps<Props>(), {
  placeholder: '请选择脚本',
  disabled: false
})

const value = defineModel<string>({
  default: ''
})

const scriptList = ref<ScriptItem[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const hasMore = ref(true)
const total = ref(0)

const pagination = ref({
  page: 1,
  size: 20
})

const getScriptList = async (reset = false) => {
  if (loading.value) return

  try {
    loading.value = true

    if (reset) {
      pagination.value.page = 1
      // scriptList.value = []
    }

    const params = {
      page: pagination.value.page,
      size: pagination.value.size,
      name: searchKeyword.value || undefined,
      remark: searchKeyword.value || undefined
    }

    const res = await script.getList(params)

    if (reset) {
      scriptList.value = res.list || []
    } else {
      scriptList.value.push(...(res.list || []))
    }

    total.value = res.total || 0
    hasMore.value = scriptList.value.length < total.value

  } catch (error) {
    console.error('获取脚本列表失败:', error)
    ElMessage.error('获取脚本列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearchInput = debounce(() => {
  getScriptList(true)
}, 300)

const handleSearchClick = () => {
  getScriptList(true)
}



const handleVisibleChange = (visible: boolean) => {
  if (visible && scriptList.value.length === 0) {
    getScriptList(true)
  }
}

const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement
  const { scrollTop, scrollHeight, clientHeight } = target

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++
    getScriptList(false)
  }
}
const emit = defineEmits(['change'])
const handleChange = (val: string) => {
  const find =scriptList.value.find(item => item.id === val)
  emit('change', find)
}

const handleRefresh = () => {
  searchKeyword.value = ''
  getScriptList(true)
}

onMounted(() => {
  getScriptList(true)
})

watch(searchKeyword, (newVal) => {
  if (!newVal) {
    getScriptList(true)
  }
})
</script>

<style scoped lang="scss">
.script-select {
  width: 100%;
}

.search-header {
  /* padding: 8px 12px; */
  // border-bottom: 1px solid #e4e7ed;
  background-color: #fafafa;
}

.search-btn {
  margin-left: 8px;
  padding: 4px 8px;
  font-size: 12px;
}

.script-option {
  height: auto;
  padding: 8px 12px;
}

.option-content {
  width: 100%;
}

.option-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  .script-warp {
    width: 100%;
    // display: flex;
    // align-items: center;
    line-height: 14px;
    .script-name{
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 16px;
    }
    .script-desc{
      font-size: 12px;
      color: #666;
    }
    .script-type{
      margin: 2px 0;
    }
  }
}

.option-name {
  font-weight: 500;
  // color: #303133;
  font-size: 16px;
}

.option-tag {
  font-size: 11px;
  padding: 2px 6px;
}

.option-remark {
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
  margin-top: 2px;
}

.empty-state {
  padding: 20px;
  text-align: center;
}

.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid #e4e7ed;
  color: #909399;
  font-size: 12px;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 0;
}

:deep(.el-select-dropdown__item.hover) {
  background-color: #f5f7fa;
}

:deep(.el-select-dropdown__item.selected) {
  background-color: #ecf5ff;
  color: #409eff;
}

:deep(.el-input__suffix) {
  display: flex;
  align-items: center;
}
</style>
