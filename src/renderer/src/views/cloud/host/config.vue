<template>
  <el-drawer title="主机配置" v-model="drawerVisible" size="900px">
    <div class="host-config">
      <div class="config-card">
        <div class="card-title">安全门</div>
        <div class="card-body">
          <el-switch
            v-model="formData.has_22"
            :active-text="formData.has_22 ? '开启' : '关闭'"
            @change="handleSecurityGroupsChange(formData)"
          />
        </div>
      </div>
      <!-- <div class="config-card">
        <div class="card-title">
          开机任务
        </div>
        <div class="card-body">
          <SelectStartupTask v-model="formData.startTask" />
        </div>
      </div> -->
      <div class="config-card">
        <div class="card-title">挂载硬盘管理</div>
        <div class="card-body">
          <el-table :data="formData.mountDisks" style="width: 100%; margin-top: 10px">
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="volumeId" label="卷" />
            <el-table-column prop="volumeType" label="类型" />
            <el-table-column prop="volumeSize" label="大小">
              <template #default="scope">
                <div class="volume-size">
                  <span>{{ scope.row.volumeSize }}</span>
                  <el-icon size="16" color="#03bf8a" v-if="formData.has_22" @click="handleEditDisksSize(scope.row)">
                    <Edit />
                  </el-icon>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="iops" label="IOPS" />
            <el-table-column prop="throughput" label="吞吐量" />
            <el-table-column prop="snapshotId" label="快照ID" />
            <el-table-column prop="sourceVolumeId" label="原卷ID" />
          </el-table>
        </div>
      </div>
      <div class="config-card">
        <div class="card-title">任务操作</div>
        <div class="card-body" v-loading="pathLoading">
          <el-row :gutter="20" style="width: 100%">
            <el-col :span="8">
              <el-input v-model="formData.path" style="width: 258px" @keyup.enter="handleShowPathClick">
                <template #suffix>
                  <el-icon style="cursor: pointer" @click="handleShowPathClick">
                    <View />
                  </el-icon>
                  <span style="margin-left: 5px; cursor: pointer" @click="handleShowPathClick">路径显示</span>
                </template>
              </el-input>
            </el-col>
            <el-col :span="8">
              <SelectHost v-model:objValue="formData.host" style="width: 258px" />
            </el-col>
            <el-col :span="8">
              <el-button type="primary" @click="handleUploadClick">文件上传</el-button>
              <el-button link type="primary" plain @click="handleSyncClick">
                <el-icon>
                  <Refresh />
                </el-icon>
                <span>路径同步</span>
              </el-button>
            </el-col>
          </el-row>
          <el-table :data="formData.pathList" style="width: 100%; margin-top: 10px">
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="type" label="类型" />
            <el-table-column prop="name" label="上传时间">
              <template #default="scope">
                <EasyTime :time="scope.row.modifyTime" />
              </template>
            </el-table-column>
            <el-table-column prop="size" label="大小" />
          </el-table>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="drawerVisible = false">取消</el-button>
      <!-- <el-button type="primary" @click="handleConfirm" :loading="updateLoading">确定</el-button> -->
    </template>
  </el-drawer>
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
</template>

<script setup lang="ts">
import EasyTime from '@/components/tooltipEasyTime/index.vue';

import { ref } from 'vue';
import SelectHost from '@/components/selectHost/index.vue';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
import { ec2instance } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

const drawerVisible = ref(false);
const open = async (row: any) => {
  formData.value = {
    // ...row,
    region:row.region,
    id: row.id,
    aws_account_id: row.account_id,
    instance_id: row.instance_id,
    has_22: row.has_22,
  };
  getDiskList(row);
  formData.value.path = `/home/${row.ssh_user}`;
  getFileList();
  drawerVisible.value = true;
};
const getDiskList = async (row: any) => {
  // 处理挂载磁盘数据
  const VolumeIds =
    row.instance?.BlockDeviceMappings?.map((device: any) => {
      const ebs = device.Ebs || {};
      return ebs.VolumeId;
    }) || [];

  let mountDisks: any[] = [];

  if (VolumeIds.length > 0) {
    try {
      const res = await ec2instance.getDiskDetail({
        account_id: row.account_id,
        volumeIds: VolumeIds,
        region: row.region,
      });
      // 将卷详情数据转换为表格显示格式
      mountDisks = res.map((volume: any, index: number) => {
        const attachment = volume.Attachments?.[0] || {};
        return {
          name: attachment.Device || `卷${index + 1}`,
          volumeId: volume.VolumeId || '-',
          volumeType: volume.VolumeType || '-',
          volumeSize: volume.Size ? `${volume.Size}GB` : '-',
          iops: volume.Iops || '-',
          throughput: volume.Throughput || '-',
          snapshotId: volume.SnapshotId || '-',
          sourceVolumeId: volume.SourceVolumeId || '-',
        };
      });
    } catch (error) {
      console.error('获取卷详情失败:', error);
      // 如果获取详情失败，使用原来的BlockDeviceMappings数据
      mountDisks =
        row.instance?.BlockDeviceMappings?.map((device: any, index: number) => {
          const ebs = device.Ebs || {};
          return {
            name: device.DeviceName || `设备${index + 1}`,
            volumeId: ebs.VolumeId || '-',
            volumeType: ebs.VolumeType || '-',
            volumeSize: ebs.VolumeSize ? `${ebs.VolumeSize}GB` : '-',
            iops: ebs.Iops || '-',
            throughput: ebs.Throughput || '-',
            snapshotId: ebs.SnapshotId || '-',
            sourceVolumeId: ebs.SourceVolumeId || '-',
          };
        }) || [];
    }
  }

  formData.value.mountDisks = mountDisks;
};

const handleEditDisksSize = async (row: any) => {
  try {
    const { value } = await ElMessageBox.prompt('请输入新的磁盘大小', '调整磁盘大小', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      inputPattern: /^\d+$/,
      inputErrorMessage: '请输入有效的数字',
      inputPlaceholder: '请输入大小（GB）',
      inputValue: row.volumeSize ? row.volumeSize.replace('GB', '') : '',
    });

    if (value) {
      const newSize = parseInt(value);

      // 调用API调整磁盘大小
      await ec2instance.adjustVolumeSize({
        volumeId: row.volumeId,
        newSize: newSize,
        aws_account_id: formData.value.aws_account_id,
        region: formData.value.region,
        instanceId: formData.value.instance_id,
      });

      ElMessage.success('磁盘大小调整成功');

      // 更新本地数据
      row.volumeSize = `${newSize}GB`;
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('调整磁盘大小失败:', error);
      ElMessage.error('调整磁盘大小失败');
    }
  }
};

const formData = ref<any>({});

const importCodeDialogRef = ref();
const importCodeSubmit = async (form: FormData) => {
  form.append('path', formData.value.path);
  form.append('instanceId', formData.value.instance_id);
  form.append('overwrite', 'true');

  console.log(formData);
  try {
    importCodeDialogRef.value.startLoading();
    await ec2instance.uploadFiles(form);
    ElMessage.success('上传成功');
    getFileList();
    importCodeDialogRef.value.close();
  } catch (error) {
    // ElMessage.error('上传失败')
  }
};
const pathLoading = ref(false);
const handleUploadClick = () => {
  importCodeDialogRef.value.open();
};
const handleSyncClick = async () => {
  if (!formData.value.host) {
    ElMessage.error('请选择主机');
    return;
  }
  try {
    pathLoading.value = true;
    await ec2instance.syncFiles({
      instanceId: formData.value.instance_id,
      hostIds: formData.value.host,
      overwrite: true,
      sourcePath: formData.value.path,
      targetPath: formData.value.path,
    });
    ElMessage.success('同步成功');
  } catch {
  } finally {
    pathLoading.value = false;
    getFileList();
  }
};
const handleShowPathClick = async () => {
  getFileList();
};
const getFileList = async () => {
  try {
    pathLoading.value = true;
    const res = await ec2instance.listFiles({
      instanceId: formData.value.instance_id,
      path: formData.value.path,
    });
    formData.value.pathList = res;
  } catch {
    formData.value.pathList = [];
  } finally {
    pathLoading.value = false;
  }
};
defineExpose({
  open,
});

const handleSecurityGroupsChange = async (formData: any) => {
  try {
    if (formData.has_22) {
      await ec2instance.enableSsh({ instanceIds: [formData.id] });
      ElMessage.success('开启成功');
    } else {
      await ec2instance.disableSsh({ instanceIds: [formData.id] });
      ElMessage.success('关闭成功');
    }
  } catch (error) {
    console.log(error);
  } finally {
    // getList()
  }
};
</script>
<style scoped lang="scss">
.volume-size {
  display: flex;
  align-items: center;
  gap: 8px;

  .el-icon {
    margin-left: 5px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      transform: scale(1.1);
      color: #03bf8a !important;
    }
  }
}
.host-config {
  .config-card {
    margin-bottom: 30px;
    padding: 16px;
    background: #ffffff;
    box-shadow: 0px 2px 16px 0px rgba(0, 0, 0, 0.06);
    border-radius: 8px 8px 8px 8px;
    border: 1px solid #e5e5e5;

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
        background: #03bf8a;
        position: absolute;
        top: 3px;
        left: 0;
      }
    }

    .card-body {
      padding-top: 16px;
    }
  }

  .volume-size {
    display: flex;
    align-items: center;
    gap: 8px;

    .el-icon {
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        transform: scale(1.1);
        color: #03bf8a !important;
      }
    }
  }
}
</style>
