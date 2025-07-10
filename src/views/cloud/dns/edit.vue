<script setup lang="ts">
import { ref, onMounted, nextTick } from "vue";
import { ElMessage } from "element-plus";
import { deepClone } from '@/utils';
import { createDns, updateDns, getDnsDetail } from '@/api';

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

// 记录类型选项
const recordTypes = [
  { label: 'A记录', value: 'A', description: '将域名指向IPv4地址' },
  { label: 'AAAA记录', value: 'AAAA', description: '将域名指向IPv6地址' },
  { label: 'CNAME记录', value: 'CNAME', description: '将域名指向另一个域名' },
  { label: 'MX记录', value: 'MX', description: '邮件交换记录' },
  { label: 'TXT记录', value: 'TXT', description: '文本记录，常用于验证' },
  { label: 'NS记录', value: 'NS', description: '域名服务器记录' },
  { label: 'PTR记录', value: 'PTR', description: '反向解析记录' }
];

// TTL选项
const ttlOptions = [
  { label: '5分钟 (300秒)', value: 300 },
  { label: '10分钟 (600秒)', value: 600 },
  { label: '30分钟 (1800秒)', value: 1800 },
  { label: '1小时 (3600秒)', value: 3600 },
  { label: '12小时 (43200秒)', value: 43200 },
  { label: '1天 (86400秒)', value: 86400 }
];

// 状态选项
const statusOptions = [
  { label: '启用', value: 'active' },
  { label: '禁用', value: 'inactive' }
];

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
  type: [
    { required: true, message: '请选择记录类型', trigger: 'change' }
  ],
  value: [
    { required: true, message: '请输入记录值', trigger: 'blur' }
  ],
  ttl: [
    { required: true, message: '请选择TTL', trigger: 'change' }
  ]
};

/**
 * 开启抽屉方法
 * @param row 编辑的域名解析记录
 */
const open = async (row: any) => {
  drawer.value = true;

  if (row) {
    // 编辑模式
    try {
      // 获取最新的域名解析详情
      const response = await getDnsDetail(row.id);

      if (response.code === 200) {
        dnsData.value = { ...deepClone(response.data) };
      } else {
        // 如果获取详情失败，使用传入的数据
        dnsData.value = { ...deepClone(row) };
        ElMessage.warning('获取详情失败，使用当前数据');
      }
    } catch (error) {
      // 如果获取详情失败，使用传入的数据
      dnsData.value = { ...deepClone(row) };
      console.error('获取域名解析详情失败:', error);
      ElMessage.warning('获取详情失败，使用当前数据');
    }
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
};

/**
 * 获取记录类型的描述
 * @param type 记录类型
 * @returns 描述文本
 */
const getTypeDescription = (type: string) => {
  const typeObj = recordTypes.find(item => item.value === type);
  return typeObj ? typeObj.description : '';
};

/**
 * 验证记录值格式
 * @param type 记录类型
 * @param value 记录值
 * @returns 验证结果
 */
const validateRecordValue = (type: string, value: string) => {
  switch (type) {
    case 'A':
      // IPv4地址验证
      const ipv4Regex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
      return ipv4Regex.test(value);
    case 'AAAA':
      // IPv6地址验证（简化版）
      const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
      return ipv6Regex.test(value) || /^::1$/.test(value);
    case 'CNAME':
    case 'NS':
      // 域名格式验证
      const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;
      return domainRegex.test(value);
    case 'MX':
      // MX记录格式验证（优先级 域名）
      const mxRegex = /^\d+\s+[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;
      return mxRegex.test(value);
    case 'TXT':
      // TXT记录可以是任意文本
      return value.length > 0;
    case 'PTR':
      // PTR记录域名格式验证
      return /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/.test(value);
    default:
      return true;
  }
};

/**
 * 获取记录值的占位符文本
 * @param type 记录类型
 * @returns 占位符文本
 */
const getValuePlaceholder = (type: string) => {
  const placeholders: Record<string, string> = {
    'A': '请输入IPv4地址，如：192.168.1.1',
    'AAAA': '请输入IPv6地址，如：2001:db8::1',
    'CNAME': '请输入目标域名，如：www.example.com',
    'MX': '请输入邮件服务器，如：10 mail.example.com',
    'TXT': '请输入文本内容',
    'NS': '请输入域名服务器，如：ns1.example.com',
    'PTR': '请输入目标域名，如：www.example.com'
  };
  return placeholders[type] || '请输入记录值';
};

/**
 * 确认提交
 */
const handleConfirm = async () => {
  try {
    // 表单验证
    await formRef.value.validate();

    // 验证记录值格式
    if (!validateRecordValue(dnsData.value.type, dnsData.value.value)) {
      ElMessage.warning(`${dnsData.value.type}记录的值格式不正确`);
      return;
    }

    const apiCall = dnsData.value.id ? updateDns(dnsData.value) : createDns(dnsData.value);
    const response = await apiCall;

    if (response.code === 200) {
      ElMessage.success(dnsData.value.id ? '修改成功' : '创建成功');
      drawer.value = false;
      emit('close');
    } else {
      ElMessage.error(response.message || (dnsData.value.id ? '修改失败' : '创建失败'));
    }
  } catch (error) {
    if (error !== false) { // 表单验证失败时error为false
      console.error('提交域名解析失败:', error);
      ElMessage.error(dnsData.value.id ? '修改失败' : '创建失败');
    }
  }
};
const handleDelete = (row: any) => {

}
const emit = defineEmits(["close"]);
defineExpose({
  open,
});
const showAddBox=ref(false)
const handleAddButtonClick = () => {
  showAddBox.value = !showAddBox.value
}
</script>

<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '域名解析'" size="40%">
      <el-form ref="formRef" :model="dnsData">
        <div class="form-warp">
          <span class="form-title">新域名称：</span>
          <el-form-item label="域名" prop="domain">
            <el-input v-model="dnsData.domain" placeholder="请输入域名，如：www.example.com" clearable />
          </el-form-item>
          <el-radio-group v-model="dnsData.type" style="margin-bottom: 10px;">
            <el-radio label="快速扫描DNS记录">快速扫描DNS记录</el-radio>
            <el-radio label="AAAA">手动输入DNS记录</el-radio>
            <el-radio label="CNAME">上传DNS区域文件</el-radio>
          </el-radio-group>
        </div>
        <div class="form-warp">
          <span class="form-title">Cloudflare名称服务器</span>
          <el-table border stripe>
            <el-table-column label="类型" prop="name" />
            <el-table-column label="值" prop="ip" />
          </el-table>
        </div>

        <div class="form-warp">
          <span class="form-title">管理supertest.dpdns.org的DNS</span>
          <div class="form-flex">
            <div class="flex-left">
              <el-input v-model="dnsData.username" prefix-icon="Search" clearable />
            </div>
            <div class="flex-right">
              <el-button plain type="primary">搜索</el-button>
              <el-button type="primary" @click="handleAddButtonClick">添加记录</el-button>
            </div>
          </div>
          <div class="flex-add-box" v-if="showAddBox">
            <el-form :model="dnsData" :rules="rules" ref="addFormRef" inline>
              <el-form-item label="类型" prop="type">
                <el-select v-model="dnsData.type" placeholder="请选择记录类型" style="width: 120px;">
                  <el-option label="A" value="A" />
                  <el-option label="AAAA" value="AAAA" />
                  <el-option label="CNAME" value="CNAME" />
                  <el-option label="MX" value="MX" />
                  <el-option label="TXT" value="TXT" />
                  <el-option label="NS" value="NS" />
                  <el-option label="PTR" value="PTR" />
                </el-select>
              </el-form-item>
              <el-form-item label="名称" prop="name">
                <el-input v-model="dnsData.name" placeholder="请输入名称" clearable style="width: 120px;" />
              </el-form-item>
              <el-form-item label="IPv4地址：" prop="value">
                <el-input v-model="dnsData.value" placeholder="请输入IPv4地址" clearable style="width: 120px;" />
              </el-form-item>
            </el-form>
          </div>
          <div style="margin-top: 30px;">
            <el-table border stripe :data="[{}]">
              <el-table-column type="selection" />
              <el-table-column label="类型" prop="type" />
              <el-table-column label="名称" prop="name" />
              <el-table-column label="内容" prop="value" />
              <el-table-column label="操作">
                <template #default="scope">
                  <el-button type="primary" link size="mini" @click="handleDelete(scope.row)">删除</el-button>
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