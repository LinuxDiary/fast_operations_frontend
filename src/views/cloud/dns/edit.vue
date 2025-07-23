<script setup lang="ts">
import { ref,  nextTick } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { deepClone } from '@/utils';
import { useGuide } from '@/composables/useGuide';
import { useGuideStore } from '@/stores/guide';
import { getDomainRecords, createDnsRecord, deleteDnsRecord, updateDnsRecord, toggleDnsRecordStatus } from '@/api';

const drawer = ref(false);
const title = ref('修改');
const formRef = ref();

// 域名解析数据
const dnsData = ref<any>({
  domain: '',
  type: 'A',
  value: '',
  ttl: 300,
  priority: 10,
  status: 'active'
});



// 表单验证规则
const rules = {
  domain: [
    { required: true, message: '请输入域名', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/,
      message: '请输入有效的域名格式',
      trigger: 'blur'
    }
  ],
  lx: [
    { required: true, message: '请选择记录类型', trigger: 'change' }
  ],
  ip: [
    { required: true, message: '请输入IPv4地址', trigger: 'blur' }
  ],
};
const domainRecords = ref<any>([])
const filteredDomainRecords = ref<any>([])
const recordLoading = ref<boolean>(false)
const getDomainRecordList = async () => {
  recordLoading.value = true
  const res = await getDomainRecords(dnsData.value.ym)
  domainRecords.value = res.data
  filteredDomainRecords.value = res.data
  recordLoading.value = false
}
const isEdit = ref(false)
/**
 * 开启抽屉方法
 * @param row 编辑的域名解析记录
 */
const open = async (row: any) => {
  drawer.value = true;

  isEdit.value = !!row
  if (row) {
    // 编辑模式
    dnsData.value = { ...deepClone(row) };
    getDomainRecordList()
    title.value = '修改';
  } else {
    // 新建模式
    dnsData.value = {
      domain: '',
      type: 'A',
      value: '',
      ttl: 300,
      priority: 10,
      status: 'active'
    };
    title.value = '创建';
  }

  // 检查是否是第一次打开抽屉，如果是则启动指引
  const guideKey = 'dns_edit_drawer_guide_visited';
  if (!localStorage.getItem(guideKey)) {
    nextTick(() => {
      startDnsEditGuide();
      localStorage.setItem(guideKey, 'true');
    })
  }
};

/**
 * 确认提交
 */
const handleConfirm = async () => {
  emit('close');
  drawer.value = false;
};
const handleDelete = async (row: any) => {
  await ElMessageBox.confirm('确定要删除吗?', '删除提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  const res = await deleteDnsRecord(dnsData.value.ym, row.id)
  if (res.success) {
    ElMessage.success('删除成功');
    getDomainRecordList();
  } else {
    ElMessage.error(res.message);
  }

}
const isEditRecord = ref(false)
const handleEditRecords = (row: any) => {
  isEditRecord.value = true
  console.log(row)
  dnsFormData.value = { ...row, ip: row.jxz };
  showAddBox.value = true;
}
/**
 * 启动DNS编辑指引
 */
const startDnsEditGuide = () => {
  const { createDriver } = useGuide();
  const guideStore = useGuideStore();

  // 检查全局指引开关
  if (!guideStore.getGuideEnabled()) {
    return;
  }

  const driverObj = createDriver({
    steps: [
      {
        element: '.dns-edit-drawer',
        popover: {
          title: '欢迎使用域名解析编辑',
          description: '这里是域名解析编辑界面，您可以配置域名的DNS解析记录，包括A记录、CNAME记录等各种解析类型。'
        }
      },
      {
        element: '.dns-edit-drawer .form-warp:nth-child(1)',
        popover: {
          title: '域名配置',
          description: '输入要配置DNS解析的域名，创建模式下可以输入新域名，编辑模式下域名不可修改。'
        }
      },
      {
        element: '.dns-edit-drawer .form-warp:nth-child(2) .form-flex .flex-left',
        popover: {
          title: '记录搜索',
          description: '可以通过记录类型、名称或IP地址搜索现有的DNS记录，方便快速定位需要管理的记录。'
        }
      },
      {
        element: '.dns-edit-drawer .form-warp:nth-child(2) .form-flex .flex-right',
        popover: {
          title: '记录操作',
          description: '提供搜索和添加记录功能，点击"添加记录"可以为域名创建新的DNS解析记录。'
        }
      },
      {
        element: '.dns-edit-drawer .form-warp:nth-child(2) .el-table',
        popover: {
          title: 'DNS记录列表',
          description: '显示当前域名的所有DNS记录，包括记录类型、名称、IP地址和状态，支持编辑、删除和状态切换操作。'
        }
      },
      {
        element: '.dns-edit-drawer .el-drawer__footer',
        popover: {
          title: '保存配置',
          description: '确认所有DNS配置无误后，点击确定按钮保存域名解析设置。'
        }
      }
    ]
  });

  driverObj.drive();
};

const emit = defineEmits(["close"]);
defineExpose({
  open,
});
const showAddBox = ref(false)
const handleAddButtonClick = () => {
  dnsFormData.value = {}
  isEditRecord.value = false
  showAddBox.value = !showAddBox.value
}

const dnsFormData = ref<any>({})

const handleAddConfirmClick = async () => {
  const valid = await formRef.value.validate((valid: any) => valid);
  if (!valid) return;
  try {
    if (isEditRecord.value) {
      // TODO: 编辑记录
      const { data } = await updateDnsRecord(dnsData.value.ym, dnsFormData.value);
      console.log(data)
      if (data.message.includes('成功')) {
        ElMessage.success('修改记录成功');
        showAddBox.value = false;
        getDomainRecordList();
      } else {
        ElMessage.error(data.message);
      }
      return
    }
    const { data } = await createDnsRecord(dnsData.value.ym, dnsFormData.value);
    if (data.message.includes('成功')) {
      ElMessage.success('添加记录成功');
      showAddBox.value = false;
      getDomainRecordList();
    } else {
      ElMessage.error(data.message);
    }
  } catch  {
  }
}

/**
 * 搜索DNS记录
 */
const handleSearch = () => {
  const searchTerm = dnsData.value.username?.trim();
  if (!searchTerm) {
    // 如果搜索词为空，显示所有记录
    filteredDomainRecords.value = domainRecords.value;
    return;
  }

  // 在记录中搜索匹配的内容（类型、名称、IP）
  filteredDomainRecords.value = domainRecords.value.filter((record: any) => {
    return (
      record.lx?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.zjt?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.jxz?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });
};

/**
 * 清空搜索
 */
const handleClearSearch = () => {
  dnsData.value.username = '';
  filteredDomainRecords.value = domainRecords.value;
};
const handleSwitchChange = async (record: any) => {
  console.log(record)
  const { data } = await toggleDnsRecordStatus(dnsData.value.ym, record);
  if (data.message.includes('成功')) {
    ElMessage.success('修改记录状态成功');
    // getDomainRecordList();
  } else {
    record.zt = record.enabled ? 1 : 0
    // ElMessage.error(data.message);
  }
}
</script>

<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '域名解析'" size="900px" class="dns-edit-drawer">
      <el-form ref="formRef" :model="dnsData">
        <div class="form-warp">
          <span class="form-title">域名：</span>
          <el-form-item label="域名" prop="domain">
            <el-input v-model="dnsData.ym" placeholder="请输入域名" clearable :disabled="isEdit" />
          </el-form-item>
        </div>

        <div class="form-warp">
          <span class="form-title">管理{{ dnsData.ym }}的DNS</span>
          <div class="form-flex">
            <div class="flex-left">
              <el-input v-model="dnsData.username" prefix-icon="Search" clearable placeholder="搜索类型、名称或IP"
                @clear="handleClearSearch" @keyup.enter="handleSearch" />
            </div>
            <div class="flex-right">
              <el-button plain type="primary" @click="handleSearch">搜索</el-button>
              <el-button type="primary" @click="handleAddButtonClick">添加记录</el-button>
            </div>
          </div>
          <div class="flex-add-box" v-if="showAddBox">
            <el-form :model="dnsFormData" :rules="rules" ref="addFormRef" inline>
              <el-form-item label="类型" prop="lx">
                <el-select v-model="dnsFormData.lx" placeholder="请选择记录类型" style="width: 120px;">
                  <el-option label="A" value="A" />
                  <el-option label="CNAME" value="CNAME" />
                  <el-option label="MX" value="MX" />
                  <el-option label="TXT" value="TXT" />
                  <el-option label="URL" value="URL" />
                  <el-option label="AAAA" value="AAAA" />
                  <el-option label="MF" value="MF" />
                </el-select>
              </el-form-item>
              <el-form-item label="名称" prop="name">
                <el-input v-model="dnsFormData.zjt" placeholder="请输入名称" clearable style="width: 120px;" />
              </el-form-item>
              <el-form-item label="IP：" prop="ip">
                <el-input v-model="dnsFormData.ip" placeholder="请输入IP" clearable style="width: 120px;" />
              </el-form-item>
              <el-form-item label="" prop="value">
                <el-button type="primary" size="mini" v-if="isEditRecord" @click="handleAddConfirmClick">修改</el-button>
                <el-button type="primary" size="mini" v-else @click="handleAddConfirmClick">添加</el-button>
              </el-form-item>
            </el-form>
          </div>
          <div style="margin-top: 30px;">
            <el-table border stripe :data="filteredDomainRecords" v-loading="recordLoading">
              <el-table-column type="selection" />
              <el-table-column label="类型" prop="lx" />
              <el-table-column label="名称" prop="zjt" />
              <el-table-column label="ip" prop="jxz" />
              <el-table-column label="状态" prop="zt">
                <template #default="scope">
                  <el-switch v-model="scope.row.zt" :active-value="1" :inactive-value="0" @change="handleSwitchChange(scope.row)"></el-switch>
                </template>
              </el-table-column>
              <el-table-column label="操作">
                <template #default="scope">
                  <el-button type="primary" size="small" @click="handleDelete(scope.row)">删除</el-button>
                  <el-button type="primary" size="small" @click="handleEditRecords(scope.row)">编辑</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>

      </el-form>

      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-drawer__body) {
  border-top: 1px solid #dedede;
}

.form-warp {
  margin-bottom: 40px;
}

.flex-add-box {
  margin-top: 20px;
}

.form-flex {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;

  .flex-left {
    flex: 1 // display: flex;
  }

  .flex-right {
    width: 180px; // display: flex;

  }
}

.form-title {
  display: inline-block;
  margin-bottom: 20px;
  height: 16px;
  font-weight: 800;
  font-size: 16px;
  color: #000000;
  line-height: 16px;
  margin-left: 10px;
  position: relative;

  &::before {
    content: ' ';
    height: 16px;
    width: 3px;
    background: var(--el-color-primary);
    position: absolute;
    top: 0;
    left: -10px;
  }
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
  line-height: 1.4;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 8px 20px;
  line-height: 1.4;
}
</style>
