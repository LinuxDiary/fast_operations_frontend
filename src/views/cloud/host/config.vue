<template>
  <el-drawer title="主机配置" v-model="drawerVisible" size="900px">
    <div class="host-config">
      <div class="config-card">
        <div class="card-title">
          安全门
        </div>
        <div class="card-body">
          <el-switch v-model="formData.security" :active-text="formData.security ? '开启' : '关闭'" />
        </div>
      </div>
      <div class="config-card">
        <div class="card-title">
          开机任务
        </div>
        <div class="card-body">
          <SelectStartupTask v-model="formData.startTask" />
        </div>
      </div>
      <div class="config-card">
        <div class="card-title">
          挂载硬盘管理
        </div>
        <div class="card-body">
          <el-button type="primary">添加</el-button>
          <el-table :data="formData.mountDisks" style="width: 100%;margin-top: 10px;">
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="name" label="卷" />
            <el-table-column prop="name" label="类型" />
            <el-table-column prop="name" label="大小" />
            <el-table-column prop="name" label="IOPS" />
            <el-table-column prop="name" label="吞吐量" />
            <el-table-column prop="name" label="快照ID" />
            <el-table-column prop="name" label="原卷ID" />
          </el-table>
        </div>
      </div>
      <div class="config-card">
        <div class="card-title">
          任务操作
        </div>
        <div class="card-body">
          <el-row :gutter="20" style="width: 100%;">
            <el-col :span="8">
              <el-input v-model="formData.path" style="width: 258px;">
                <template #suffix>
                  <el-icon>
                    <View />
                  </el-icon>
                  <span style="margin-left: 5px;">路径显示</span>
                </template>
              </el-input>
            </el-col>
            <el-col :span="8">
              <SelectHost v-model="formData.host"  style="width: 258px;"/>
            </el-col>
            <el-col :span="8">
              <el-button type="primary">文件上传</el-button>
              <el-button link type="primary" plain>
                <el-icon>
                  <Refresh />
                </el-icon>
                <span>路径同步</span>
              </el-button>
            </el-col>
          </el-row>
          <el-table :data="formData.mountDisks" style="width: 100%;margin-top: 10px;">
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="name" label="类型" />
            <el-table-column prop="name" label="上传时间" />
            <el-table-column prop="name" label="大小" />
          </el-table>
        </div>
      </div>

    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import SelectStartupTask from '@/components/selectStartupTask/index.vue'
import SelectHost from '@/components/selectHost/index.vue'
const drawerVisible = ref(false)
const open = () => {
  drawerVisible.value = true
}
const formData = ref<any>({})
defineExpose({
  open
})

</script>
<style scoped lang="scss">
.host-config {
  .config-card {
    margin-bottom: 30px;
    padding: 16px;
    background: #FFFFFF;
    box-shadow: 0px 2px 16px 0px rgba(0, 0, 0, 0.06);
    border-radius: 8px 8px 8px 8px;
    border: 1px solid #E5E5E5;

    .card-title {
      font-weight: 800;
      font-size: 16px;
      color: #000000;
      padding-left: 10px;
      position: relative;

      &::before {
        content: '';
        display: block;
        width: 3px;
        height: 16px;
        background: #03BF8A;
        position: absolute;
        top: 3px;
        left: 0;
      }
    }

    .card-body {
      padding-top: 16px;
    }
  }
}
</style>
