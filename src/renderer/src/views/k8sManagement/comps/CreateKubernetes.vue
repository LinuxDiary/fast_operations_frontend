<template>
  <el-dialog v-model="visible" :title="isAdd ? '添加节点' : '创建集群'" width="900px">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
      <el-form-item label="集群名称" prop="clusterName">
        <el-input v-model="form.clusterName" placeholder="请输入集群名称" :disabled="isAdd" />
      </el-form-item>
      <el-form-item v-if="!isAdd" label="aws账号" prop="accountId">
        <selectAwsAccount
          v-model:objValue="form.accountId"
          accountType="aws"
          width="100%"
          @change="handleAccountChange"
        />
      </el-form-item>
      <el-form-item v-if="!isAdd" label="地区" prop="region" v-loading="loadRegion">
        <el-select v-model="form.region" placeholder="请选择区域" style="width: 100%">
          <el-option v-for="region in regionList" :key="region.value" :label="region.label" :value="region.value" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="!isAdd" label="Token" prop="token">
        <!-- <el-input v-model="form.token" placeholder="请输入Token" /> -->
        <RandomStringInput v-model:objValue="form.token!" placeholder="请输入Token" />
      </el-form-item>
      <el-form-item label="节点" prop="nodes">
        <div style="width: 100%">
          <el-button type="primary" @click="handleAddNode">添加节点</el-button>

          <el-card v-for="(node, index) in form.nodes" :key="index" style="margin-top: 10px; width: 100%">
            <template #header>
              <div style="display: flex; align-items: center; justify-content: space-between">
                <div style="font-weight: 600">节点 #{{ index + 1 }}</div>
                <el-button type="danger" plain size="small" @click="handleRemoveNode(index)">删除</el-button>
              </div>
            </template>
            <el-form-item :label="`名称 #${index + 1}`" :prop="`nodes.${index}.serviceName`">
              <el-input v-model="node.serviceName" placeholder="请输入节点名称（建议唯一）" />
            </el-form-item>
            <el-form-item label="开机模版" :prop="`nodes.${index}.startupTemplateId`">
              <selectHostTemplate v-model:objValue="node.startupTemplateId" width="100%" />
            </el-form-item>
            <el-form-item label="类型" :prop="`nodes.${index}.nodeType`">
              <el-radio-group v-model="node.nodeType">
                <el-radio value="master">master</el-radio>
                <el-radio value="worker">worker</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="数量" :prop="`nodes.${index}.count`">
              <el-input-number v-model="node.count" :min="1" :max="1" :disabled="true" />
            </el-form-item>
          </el-card>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="handleCreateCluster" :loading="loading">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import selectAwsAccount from '@renderer/components/selectAwsAccount/index.vue';
import { ec2instance, k8s } from '@renderer/api';
import { convertRegionsToOptions, reorderOptionsByRecent } from '@renderer/utils/aws-regions';
import { ElMessage } from 'element-plus';
import selectHostTemplate from '@renderer/components/selectHostTemplate/index.vue';
import { computed, nextTick, ref } from 'vue';
import type { Param } from '@renderer/types/indexApi';
import type { FormInstance, FormRules } from 'element-plus';
import type { ClusterInfo } from '../composables/useK8sClusterList';
import RandomStringInput from '@renderer/components/RandomStringInput/index.vue';
const regionList = ref<{ label: string; value: string }[]>([]);

const visible = ref(false);
const formRef = ref<FormInstance>();
const loading = ref(false);
type NodeType = 'master' | 'worker';
type NodeForm = {
  serviceName: string;
  startupTemplateId: string;
  nodeType: NodeType;
  count: number;
};
type ClusterFormModel = {
  clusterId?: string;
  clusterName: string;
  accountId?: string;
  region?: string;
  token?: string;
  nodes: NodeForm[];
};

const defaultNodes = ref<NodeForm[]>([
  {
    serviceName: '',
    startupTemplateId: '',
    nodeType: 'worker',
    count: 1,
  },
]);
const form = ref<ClusterFormModel>({
  clusterName: '',
  accountId: '',
  region: '',
  nodes: [...defaultNodes.value],
});

const validateNodes = (_rule: any, value: any, callback: (err?: Error) => void) => {
  const nodes = Array.isArray(value) ? value : [];
  if (!nodes.length) return callback(new Error('请至少添加 1 个节点'));

  const masterCount = nodes.reduce((sum: number, n: any) => {
    if (n?.nodeType !== 'master') return sum;
    const c = Number(n?.count);
    return sum + (Number.isFinite(c) ? c : 0);
  }, 0);
  const workerCount = nodes.reduce((sum: number, n: any) => {
    if (n?.nodeType !== 'worker') return sum;
    const c = Number(n?.count);
    return sum + (Number.isFinite(c) ? c : 0);
  }, 0);

  if (masterCount < 1 && !isAdd.value) return callback(new Error('master 最少为 1'));
  if (workerCount < 2 && !isAdd.value) return callback(new Error('worker 最少为 2'));
  callback();
};

const rules = computed<FormRules>(() => {
  const base: FormRules = {
    clusterName: [
      { required: true, message: '请输入集群名称', trigger: 'blur' },
      { min: 2, max: 64, message: '集群名称长度应为 2-64', trigger: 'blur' },
      {
        pattern: /^[a-zA-Z0-9][a-zA-Z0-9-_]*$/,
        message: '仅支持字母/数字/中划线/下划线，且必须以字母或数字开头',
        trigger: 'blur',
      },
    ],
    accountId: [{ required: true, message: '请选择 AWS 账号', trigger: 'change' }],
    region: [{ required: true, message: '请选择地区', trigger: 'change' }],
    nodes: [{ validator: validateNodes, trigger: 'change' }],
  };

  form.value.nodes.forEach((_n, index) => {
    base[`nodes.${index}.serviceName`] = [
      { required: true, message: '请输入节点名称', trigger: 'blur' },
      { min: 2, max: 64, message: '节点名称长度应为 2-64', trigger: 'blur' },
      {
        pattern: /^[a-zA-Z0-9][a-zA-Z0-9-_]*$/,
        message: '仅支持字母/数字/中划线/下划线，且必须以字母或数字开头',
        trigger: 'blur',
      },
    ];
    base[`nodes.${index}.startupTemplateId`] = [{ required: true, message: '请选择开机模版', trigger: 'change' }];
    base[`nodes.${index}.nodeType`] = [
      { required: true, message: '请选择节点类型', trigger: 'change' },
      {
        validator: (_r: any, v: any, cb: any) => {
          if (v !== 'master' && v !== 'worker') return cb(new Error('节点类型必须为 master 或 worker'));
          cb();
        },
        trigger: 'change',
      },
    ];
    base[`nodes.${index}.count`] = [
      { required: true, message: '请输入数量', trigger: 'change' },
      {
        validator: (_r: any, v: any, cb: any) => {
          const num = Number(v);
          if (!Number.isFinite(num) || !Number.isInteger(num)) return cb(new Error('数量必须为整数'));
          if (num < 1 || num > 100) return cb(new Error('数量范围为 1-100'));
          cb();
        },
        trigger: 'change',
      },
    ];
  });

  return base;
});
const isAdd = ref(false);
const open = () => {
  isAdd.value = false;
  form.value = {
    clusterName: '',
    accountId: '',
    region: '',
    nodes: [...defaultNodes.value],
  };
  visible.value = true;
};
const openAddNodes = (cluster: ClusterInfo) => {
  isAdd.value = true;
  form.value = {
    clusterId: cluster.cluster_id,
    clusterName: cluster.cluster_name,
    // accountId: cluster.account_id,
    // region: cluster.region,
    nodes: [...defaultNodes.value],
  };
  visible.value = true;
};
const handleAccountChange = (val: any) => {
  if (val) {
    form.value.region = '';
    getRegionList();
    // serverData.value.region = find?.extra_info?.region || '';
  }
};
const handleAddNode = () => {
  form.value.nodes.push({
    serviceName: '',
    startupTemplateId: '',
    nodeType: 'worker',
    count: 1,
  });
};
const handleRemoveNode = (index: number) => {
  form.value.nodes.splice(index, 1);
  nextTick(() => {
    // 删除后清一次校验，避免残留 nodes.1.xxx 之类的校验错误
    formRef.value?.clearValidate();
  });
};
const loadRegion = ref(false);
const getRegionList = async () => {
  try {
    loadRegion.value = true;
    const res = await ec2instance.regionList(form.value.accountId!);
    // 将字符串数组转换为包含 label 和 value 的选项格式
    regionList.value = reorderOptionsByRecent(convertRegionsToOptions(res.regions));
  } catch (error) {
    console.error('获取可用区列表失败:', error);
    ElMessage.error('获取可用区列表失败');
  } finally {
    loadRegion.value = false;
  }
};
const emit = defineEmits(['refresh']);
const handleCreateCluster = async () => {
  try {
    loading.value = true;
    const ok = await formRef.value?.validate().catch(() => false);
    if (!ok) return;
    if (isAdd.value) {
      await k8s.addNodes(form.value as unknown as Param.addNodesReq);
      ElMessage.success('添加节点成功');
      visible.value = false;
      emit('refresh');
      // return;
    } else {

      await k8s.createCluster(form.value as unknown as Param.createClusterReq);
      ElMessage.success('创建集群成功');
      visible.value = false;
      emit('refresh');
    }
  } catch (error) {
    console.error( error);
    // ElMessage.error('创建集群失败');
  } finally {
    loading.value = false;
  }
  // console.log(res);
};

defineExpose({
  openAddNodes,
  open,
});
</script>

<style scoped lang="scss">
.el-form-item .el-form-item {
  margin-bottom: 20px;
}
</style>
