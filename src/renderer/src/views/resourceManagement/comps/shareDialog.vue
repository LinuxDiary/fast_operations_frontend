<template>
  <el-dialog v-model="dialogVisible" title="分享文件" width="500px">
    <el-form :model="form" label-width="120px" ref="formRef" :rules="formRules">
      <el-form-item label="aws账号" prop="awsAccountId">
        <!-- <el-input v-model="form.awsAccount" /> -->
        <selectAwsAccount v-model="form.awsAccountId" accountType="aws" width="100%" @change="handleAccountChange" />
      </el-form-item>
      <el-form-item label="地区" prop="region" v-loading="loadRegion">
        <el-select v-model="form.region" placeholder="请选择区域" style="width: 100%">
          <el-option v-for="region in regionList" :key="region.value" :label="region.label" :value="region.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="过期时间(秒)" prop="expiration">
        <el-input-number v-model="form.expiration" :min="0" :max="86400" />
      </el-form-item>
      <el-form-item label="高级设置">
        <el-switch v-model="form.advanced">启用</el-switch>
      </el-form-item>
      <el-form-item label="密码" v-if="form.advanced" prop="password">
        <el-input v-model="form.password" placeholder="请输入密码" />
      </el-form-item>
      <el-form-item label="cloudflare账号" v-if="form.advanced" prop="cloudflareAccountId">
        <SelectCFAccount v-model="form.cloudflareAccountId" type="cloudflare" width="100%" />
      </el-form-item>
      <el-form-item label="阅后即焚" v-if="form.advanced" prop="burnOnRead">
        <el-switch v-model="form.burnOnRead">启用</el-switch>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleShare" :loading="shareLoading">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { h, ref, useTemplateRef } from 'vue';
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
import SelectCFAccount from '@/components/selectCFAccount/index.vue';
import { AWS_REGION_MAP } from '@/utils/aws-regions';
import type { Param } from '@/types/internal';
import {ElButton} from 'element-plus';
import { resourceSpace } from '@/api/internal';
import { ElMessage, ElNotification, FormInstance, FormRules } from 'element-plus';
import { convertRegionsToOptions, reorderOptionsByRecent, addRecentRegion } from '@renderer/utils/aws-regions';
import { useClipboard } from '@vueuse/core';
const { copy } = useClipboard();
import { ec2instance } from '@renderer/api';
const awsRegionList = ref<UI.Option[]>(Object.entries(AWS_REGION_MAP).map(([value, label]) => ({ value, label })));
const dialogVisible = ref(false);
const form = ref({
  resourceId: '',
  awsAccountId: '',
  expiration: 3600,
  cloudflareAccountId: '',
  region: '',
  advanced: false,
  burnOnRead: false,
  password: '',
});
const formRef = useTemplateRef('formRef');
const formRules: FormRules = {
  awsAccountId: [{ required: true, message: '请选择aws账号', trigger: 'change' }],
  region: [{ required: true, message: '请选择地区', trigger: 'change' }],
  expiration: [{ required: true, message: '请输入过期时间', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  cloudflareAccountId: [{ required: true, message: '请选择cloudflare账号', trigger: 'change' }],
  burnOnRead: [{ required: true, message: '请选择阅后即焚', trigger: 'change' }],
};
const open = (item: API.ResourceInfo): void => {
  form.value.advanced = false;
  form.value.password = '';
  form.value.cloudflareAccountId = '';
  form.value.region = '';
  form.value.expiration = 3600;
  form.value.burnOnRead = false;
  form.value.awsAccountId = '';
  form.value.resourceId = item.rs_id;
  dialogVisible.value = true;
};

const handleAccountChange = (val: any) => {
  if (val) {
    form.value.region = '';
    getRegionList();
    // serverData.value.region = find?.extra_info?.region || '';
  }
};
const loadRegion = ref(false);
const getRegionList = async () => {
  try {
    loadRegion.value = true;
    const res = await ec2instance.regionList(form.value.awsAccountId);
    // 将字符串数组转换为包含 label 和 value 的选项格式
    regionList.value = reorderOptionsByRecent(convertRegionsToOptions(res.regions));
  } catch (error) {
    console.error('获取可用区列表失败:', error);
    ElMessage.error('获取可用区列表失败');
  } finally {
    loadRegion.value = false;
  }
};

const shareLoading = ref(false);
const regionList = ref<{ label: string; value: string }[]>([]);
const handleShare = async () => {
  shareLoading.value = true;
  const data: Param.distributeResourceSpaceRequest = {
    resourceId: form.value.resourceId,
    awsAccountId: form.value.awsAccountId,
    region: form.value.region,
    expiration: form.value.expiration,
  };
  if (form.value.advanced) {
    data.cloudflareAccountId = form.value.cloudflareAccountId;
    data.burnOnRead = form.value.burnOnRead;
    data.password = form.value.password;
  }
  try {
    const result = await resourceSpace.distributeResourceSpace(data);
    console.log(result);
    copyDistributeUrl(result.distributeUrl);
    ElNotification({
      title: '分享成功',
      message: ()=>{
        return h('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          },
        }, [
          '分享成功，链接为：',
          h('a', {
            href: result.distributeUrl,
            style: {
              color: '#409EFF',
              textDecoration: 'underline',
            },
            target: '_blank',
          }, '点击跳转'),
          h(ElButton, {
            type: 'primary',
            icon: 'CopyDocument',
            size: 'small',
            onClick: () => {
              copyDistributeUrl(result.distributeUrl);
            },
          }),
        ]);
      },
      type: 'success',
      duration: 0,
    });
    ElMessage.success('分享成功，链接已复制到剪贴板');
    dialogVisible.value = false;
  } catch (error) {
    ElMessage.error('分享失败');
  } finally {
    shareLoading.value = false;
  }
  console.log(data);
};
const copyDistributeUrl = (url: string) => {
  copy(url);
  ElMessage.success('复制成功');
};
defineExpose({
  open,
});
</script>
<style scoped>
.share-dialog {
  width: 500px;
}
</style>
