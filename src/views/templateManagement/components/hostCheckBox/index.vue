<template>
  <div class="host-check-box">
    <el-form-item label="服务器:" v-if="hosts.length > 0" prop="hosts">
      <template #label>
        <div class="label-box">
          服务器
          <el-tooltip content="分组和脚本的服务器云主机都不选则本地运行" placement="top">
            <el-icon><Warning /></el-icon>
          </el-tooltip>
        </div>
      </template>
      <el-checkbox-group v-model="checkedHosts" @change="handleHostChange">
        <el-checkbox v-for="host in hostCheckList" :label="host.id" :key="host.id">{{ host.name }}</el-checkbox>
      </el-checkbox-group>
    </el-form-item>
    <el-form-item label="云主机:" v-if="cloudHosts.length > 0" prop="cloudHosts">
      <template #label>
        <div class="label-box">
          云主机
          <el-tooltip content="分组和脚本的服务器云主机都不选则本地运行" placement="top">
            <el-icon><Warning /></el-icon>
          </el-tooltip>
        </div>
      </template>
      <el-checkbox-group v-model="checkedCloudHosts" @change="handleCloudHostChange">
        <el-checkbox v-for="host in CloudCheckList" :label="host.id" :key="host.id">{{ host.name || host.instance_id }}</el-checkbox>
      </el-checkbox-group>
    </el-form-item>
  </div>
</template>
<script setup lang="ts">
import { ec2instance, getServerList, host } from '@/api'
import { computed, onMounted, ref } from 'vue'

const props = defineProps({
  hosts: {
    type: Array,
    default: () => []
  },
  cloudHosts: {
    type: Array,
    default: () => []
  }
})
const checkedHosts = defineModel('checkedHosts', {
  type: Array,
  default: () => []
})
const checkedCloudHosts = defineModel('checkedCloudHosts', {
  type: Array,
  default: () => []
})
const hostList = ref<any[]>([])
const CloudList = ref<any[]>([])
const hostCheckList = computed(()=>{
  return hostList.value.filter((item:any)=>{
    return props.hosts.includes(item.id)
  })
})
const CloudCheckList = computed(()=>{
  return CloudList.value.filter((item:any)=>{
    return props.cloudHosts.includes(item.id)
  })
})
const getAllList = async () => {
  hostList.value = (await host.getList({ all: false, tags: [] })).list
  CloudList.value = (await ec2instance.getList({ page: 1, size: 999 })).list
}
onMounted(() => {
  getAllList()
})

// 处理服务器选择变化
const handleHostChange = (val: string[]) => {
  checkedHosts.value = val
}

// 处理云主机选择变化
const handleCloudHostChange = (val: string[]) => {
  checkedCloudHosts.value = val
}
</script>
<style scoped lang="scss">
.label-box{
  display: flex;
  align-items: center;
  .el-icon{margin-left: 4px;}
}
.host-check-box{
  max-height: 300px;
  overflow: auto;
}
</style>
