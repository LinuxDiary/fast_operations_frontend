<template>
  <el-popover v-model:visible="visible" placement="bottom-start" :width="360" trigger="click"
    popper-class="route-manager-popover">
    <template #reference>
      <div class="route-indicator" @mouseenter="showPopover" @mouseleave="hidePopover">
        <div class="status-dot" :class="getStatusColor(activeRoute?.delayTime || 0)"></div>
        <span class="route-name">{{ activeRoute ? getRouteName(activeRoute) : '未连接' }}</span>
        <span v-if="activeRoute && activeRoute.delayTime > 0" class="delay-time">
          {{ activeRoute.delayTime }}ms
        </span>
        <el-icon class="arrow-icon">
          <ArrowDown v-if="!visible" />
          <ArrowUp v-else />
        </el-icon>
      </div>
    </template>

    <div class="route-manager" @mouseenter="showPopover" @mouseleave="hidePopover">
      <!-- 头部 -->
      <div class="header">
        <h4 class="title">线路管理</h4>
        <el-button type="primary" size="small" @click="showAddDialog = true" class="add-btn">
          添加线路
        </el-button>
      </div>

      <!-- 线路列表 -->
      <div class="route-list">
        <div v-for="route in routes" :key="route.id" class="route-item" :class="{
          'active': route.isActive,
          'inactive': !route.isActive
        }" @click="handleSwitchRoute(route.id)">
          <div class="route-content">
            <div class="route-info">
              <div class="status-dot" :class="getStatusColor(route.delayTime)"></div>
              <div class="route-details">
                <div class="route-title" :title="getRouteName(route)">{{ getRouteName(route) }}</div>
                <div class="route-url" :title="route.baseUrl">{{ route.baseUrl }}</div>
              </div>
              <div class="route-status">
                <div v-if="refreshingRoutes.has(route.id)" class="loading-status">
                  <el-icon class="is-loading loading-icon">
                    <Loading />
                  </el-icon>
                  <span class="loading-text">测试中</span>
                </div>
                <div v-else class="delay-status">
                  <div>{{ route.delayTime > 0 ? `${route.delayTime}ms` : '--' }}</div>
                  <div v-if="route.delayTime > 0" class="last-checked">
                    {{ formatConnectionTime(route.lastChecked) }}
                  </div>
                </div>
              </div>
            </div>
            <div class="route-actions" @click.stop>
              <el-button type="text" size="small" @click="editRoute(route)" class="action-btn">
                <el-icon>
                  <Edit />
                </el-icon>
              </el-button>
              <el-button v-if="routes.length > 1" type="text" size="small" @click="deleteRoute(route.id)"
                class="action-btn delete-btn">
                <el-icon>
                  <Delete />
                </el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作 -->
      <div class="footer">
        <div class="footer-content">
          <span>当前线路: {{ activeRoute ? getRouteName(activeRoute) : '--' }}</span>
          <el-button type="text" size="small" @click="refreshAllRoutes" class="refresh-btn">
            刷新状态
          </el-button>
        </div>
      </div>
    </div>
  </el-popover>

  <!-- 添加/编辑线路对话框 -->
  <el-dialog v-model="showAddDialog" :title="editingRoute ? '编辑线路' : '添加线路'" width="400px" @close="resetForm">
    <el-form :model="routeForm" :rules="formRules" ref="formRef" label-width="100px">
      <el-form-item label="线路名称" prop="name">
        <el-input v-model="routeForm.name" placeholder="请输入线路名称" />
      </el-form-item>
      <el-form-item label="API地址" prop="baseUrl">
        <el-input v-model="routeForm.baseUrl" placeholder="https://api.example.com" />
      </el-form-item>
      <el-form-item label="WebSocket" prop="wsUrl">
        <el-input v-model="routeForm.wsUrl" placeholder="wss://ws.example.com" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSaveRoute" :loading="saving">
          {{ editingRoute ? '保存' : '添加' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, ArrowUp, Edit, Delete, Loading } from '@element-plus/icons-vue'
import { useRoutesStore, type RouteItem } from '@/stores/routes'

const visible = ref(false)
const showAddDialog = ref(false)
const editingRoute = ref<RouteItem | null>(null)
const saving = ref(false)
const formRef = ref()
const refreshingRoutes = ref(new Set<string>())
let hoverTimer: ReturnType<typeof setTimeout> | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null

// 使用routes store
const routesStore = useRoutesStore()

// 表单数据
const routeForm = ref({
  name: '',
  baseUrl: '',
  wsUrl: ''
})

// 表单验证规则
const formRules = computed(() => ({
  name: [{ required: true, message: '请输入线路名称', trigger: 'blur' }],
  baseUrl: [
    { required: true, message: '请输入API地址', trigger: 'blur' },
    { type: 'url', message: '请输入有效的URL地址', trigger: 'blur' }
  ],
  wsUrl: [
    { required: true, message: '请输入WebSocket地址', trigger: 'blur' },
    {
      pattern: /^wss?:\/\/.+/,
      message: '请输入有效的WebSocket地址',
      trigger: 'blur'
    }
  ]
}))

// 计算属性
const routes = computed(() => routesStore.routes)
const activeRoute = computed(() => routesStore.activeRoute)

// 获取线路显示名称
const getRouteName = (route: RouteItem) => {
  return routesStore.getRouteName(route)
}

// 获取状态颜色
const getStatusColor = (delayTime: number) => {
  if (delayTime === 0) return 'bg-gray-400' // 未连接
  if (delayTime < 100) return 'bg-green-500' // 良好
  if (delayTime < 500) return 'bg-yellow-500' // 一般
  return 'bg-red-500' // 较差
}

// 格式化连接时长
const formatConnectionTime = (lastChecked: number) => {
  if (!lastChecked) return ''
  const now = Date.now()
  const diff = Math.floor((now - lastChecked) / 1000) // 秒

  if (diff < 60) {
    return `${diff}秒前`
  } else if (diff < 3600) {
    const minutes = Math.floor(diff / 60)
    return `${minutes}分钟前`
  } else if (diff < 86400) {
    const hours = Math.floor(diff / 3600)
    return `${hours}小时前`
  } else {
    const days = Math.floor(diff / 86400)
    return `${days}天前`
  }
}

// 鼠标进入时显示弹窗
const showPopover = () => {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }

  if (!visible.value) {
    hoverTimer = setTimeout(() => {
      visible.value = true
    }, 200) // 200ms延迟显示
  }
}

// 鼠标离开时隐藏弹窗
const hidePopover = () => {
  if (hoverTimer) {
    clearTimeout(hoverTimer)
    hoverTimer = null
  }

  hideTimer = setTimeout(() => {
    visible.value = false
  }, 300) // 300ms延迟隐藏
}

// 切换线路
const handleSwitchRoute = async (id: string) => {
  // 使用store切换线路
  const targetRoute = routesStore.switchRoute(id)

  if (targetRoute) {
    ElMessage.success(`已切换到线路: ${getRouteName(targetRoute)}`)

    // 更新全局线路配置
    await updateGlobalRoute(targetRoute)

    // 检测是否在Electron环境中，如果是则刷新页面
    const isElectron = !!(window as any).electronAPI
    if (isElectron) {
      // 延迟刷新，让用户看到切换成功的提示
      setTimeout(() => {
        window.location.reload()
      }, 1000)
    }
  }

  visible.value = false
}

// 更新全局线路配置
const updateGlobalRoute = async (route: RouteItem) => {
  console.log('切换到线路:', route)

  // 检测是否在Electron环境中
  const isElectron = !!(window as any).electronAPI
  if (isElectron) {
    // 在Electron环境中使用路由拦截器设置当前路由
    const { routeInterceptor } = await import('@/utils/routeInterceptor')
    routeInterceptor.setCurrentRoute(route)
  } else {
    // 浏览器环境中只保存到localStorage（不影响API请求）
    localStorage.setItem('activeRoute', JSON.stringify(route))
  }
}

// 编辑线路
const editRoute = (route: RouteItem) => {
  editingRoute.value = route
  routeForm.value = {
    name: route.name,
    baseUrl: route.baseUrl,
    wsUrl: route.wsUrl
  }
  showAddDialog.value = true
}

// 删除线路
const deleteRoute = async (id: string) => {
  try {
    await ElMessageBox.confirm('确定要删除这个线路吗？', '确认删除', {
      type: 'warning'
    })

    const success = routesStore.removeRoute(id)
    if (success) {
      ElMessage.success('线路删除成功')

      // 如果删除后有新的激活线路，更新全局配置
      if (activeRoute.value) {
        await updateGlobalRoute(activeRoute.value)
      }
    } else {
      ElMessage.error('删除失败，至少需要保留一个线路')
    }
  } catch {
    // 用户取消删除
  }
}

// 保存线路
const handleSaveRoute = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
    saving.value = true

    if (editingRoute.value) {
      // 编辑现有线路
      const success = routesStore.updateRoute(editingRoute.value.id, {
        name: routeForm.value.name,
        baseUrl: routeForm.value.baseUrl,
        wsUrl: routeForm.value.wsUrl
      })

      if (success) {
        ElMessage.success('线路更新成功')
      } else {
        ElMessage.error('线路更新失败')
      }
    } else {
      // 添加新线路
      routesStore.addRoute({
        name: routeForm.value.name,
        baseUrl: routeForm.value.baseUrl,
        wsUrl: routeForm.value.wsUrl
      })
      ElMessage.success('线路添加成功')
    }

    showAddDialog.value = false
    resetForm()
  } catch (error) {
    console.error('保存线路失败:', error)
  } finally {
    saving.value = false
  }
}

// 重置表单
const resetForm = () => {
  editingRoute.value = null
  routeForm.value = {
    name: '',
    baseUrl: '',
    wsUrl: ''
  }
  if (formRef.value) {
    formRef.value.resetFields()
  }
}

// 刷新所有线路状态
const refreshAllRoutes = async () => {
  // 清空之前的loading状态
  refreshingRoutes.value.clear()

  const testPromises = routes.value.map(async (route) => {
    // 添加loading状态
    refreshingRoutes.value.add(route.id)

    try {
      const delay = await testRouteConnection(route.baseUrl)
      routesStore.updateRouteDelay(route.id, delay)
    } catch {
      routesStore.updateRouteDelay(route.id, 0)
    } finally {
      // 移除loading状态
      refreshingRoutes.value.delete(route.id)
    }
  })

  await Promise.all(testPromises)
}

// 测试线路连接
const testRouteConnection = async (baseUrl: string): Promise<number> => {
  try {
    // 使用路由拦截器的测试连接功能
    const { testRouteConnection: testConnection } = await import('@/utils/routeInterceptor')
    return await testConnection(baseUrl)
  } catch {
    return 0
  }
}



// 点击外部关闭弹窗
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as Element
  if (!target.closest('.route-manager-popover') && !target.closest('.route-indicator')) {
    visible.value = false
  }
}

onMounted(() => {
  // 初始化routes store
  routesStore.initRoutes()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)

  // 清理定时器
  if (hoverTimer) {
    clearTimeout(hoverTimer)
  }
  if (hideTimer) {
    clearTimeout(hideTimer)
  }
})
</script>

<style scoped lang="scss">
.route-indicator {
  margin-left: 10px;

  -webkit-app-region: no-drag;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px;
  border-radius: 4px;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: #f5f5f5;
  }

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;

    &.bg-gray-400 {
      background-color: #9ca3af;
    }

    &.bg-green-500 {
      background-color: #10b981;
    }

    &.bg-yellow-500 {
      background-color: #f59e0b;
    }

    &.bg-red-500 {
      background-color: #ef4444;
    }
  }

  .route-name {
    font-size: 14px;
    color: #6b7280;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 96px;
  }

  .delay-time {
    font-size: 12px;
    color: #9ca3af;
    margin-left: 4px;
    flex-shrink: 0;
  }

  .arrow-icon {
    font-size: 12px;
    color: #9ca3af;
    flex-shrink: 0;
  }
}

.route-manager {
  padding: 4px;
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid #e5e7eb;

    .title {
      font-size: 14px;
      font-weight: 500;
      color: #1f2937;
      margin: 0;
    }

    .add-btn {
      font-size: 12px;
    }
  }

  .route-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 240px;
    overflow-y: auto;
  }

  .route-item {
    padding: 8px;
    border-radius: 4px;
    border: 1px solid #e5e7eb;
    cursor: pointer;
    transition: all 0.2s ease;

    &.active {
      border-color: #3b82f6;
      background-color: #eff6ff;
    }

    &.inactive:hover {
      border-color: #d1d5db;
    }

    .route-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .route-info {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 0;

      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;

        &.bg-gray-400 {
          background-color: #9ca3af;
        }

        &.bg-green-500 {
          background-color: #10b981;
        }

        &.bg-yellow-500 {
          background-color: #f59e0b;
        }

        &.bg-red-500 {
          background-color: #ef4444;
        }
      }

      .route-details {
        flex: 1;
        min-width: 0;
        overflow: hidden;

        .route-title {
          font-size: 14px;
          font-weight: 500;
          color: #1f2937;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .route-url {
          font-size: 12px;
          color: #6b7280;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }

      .route-status {
        font-size: 12px;
        color: #9ca3af;
        flex-shrink: 0;
        text-align: right;
        min-width: 64px;

        .loading-status {
          display: flex;
          align-items: center;
          justify-content: flex-end;

          .loading-icon {
            margin-right: 4px;
          }

          .loading-text {
            @media (max-width: 640px) {
              display: none;
            }
          }
        }

        .delay-status {
          text-align: right;

          .last-checked {
            font-size: 12px;
            color: #d1d5db;
          }
        }
      }
    }

    .route-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-left: 8px;

      .action-btn {
        font-size: 12px;
        padding: 4px;

        &.delete-btn {
          color: #ef4444;
        }
      }
    }
  }

  .footer {
    margin-top: 12px;
    padding-top: 8px;
    border-top: 1px solid #e5e7eb;
    font-size: 12px;
    color: #6b7280;

    .footer-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .refresh-btn {
      font-size: 12px;
    }
  }
}
</style>

<style>
.route-manager-popover {
  padding: 8px !important;
}
</style>
