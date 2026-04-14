<template>
  <el-drawer
    v-model="visible"
    :title="isEdit ? '修改项目' : '创建项目'"
    size="600px"
    destroy-on-close
    @close="handleClose"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" style="padding-right: 16px">
      <!-- 基础信息 -->
      <el-divider content-position="left">基础信息</el-divider>

      <el-form-item label="项目名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入项目名称" />
      </el-form-item>

      <el-form-item label="标签">
        <TagSelector v-model="form.tags" type="template" style="width: 100%" />
      </el-form-item>

      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入项目描述" />
      </el-form-item>

      <el-form-item label="服务器">
        <selectHost v-model="form.hosts" placeholder="请选择服务器" style="width: 100%" />
      </el-form-item>

      <el-form-item label="云主机">
        <selectCloudHost v-model="form.cloud_hosts" placeholder="请选择云主机" style="width: 100%" />
      </el-form-item>

      <el-form-item label="资源配置">
        <ResourceConfig
          :model-value="form.resource_mapping"
          @change="form.resource_mapping = [...$event]"
        />
      </el-form-item>

      <!-- Git 仓库 -->
      <el-divider content-position="left">Git 仓库</el-divider>

      <el-form-item label="仓库地址" prop="gitRepo.repository">
        <el-select
          v-if="repoOptions.length > 0"
          v-model="form.gitRepo.repository"
          filterable
          allow-create
          default-first-option
          placeholder="搜索或输入仓库地址"
          style="width: 100%"
          :loading="repoLoading"
          @change="handleRepositoryChange(form.gitRepo.repository)"
        >
          <el-option
            v-for="repo in repoOptions"
            :key="repo.value"
            :label="repo.label"
            :value="repo.value"
          >
            <span style="font-size: 13px">{{ repo.label }}</span>
            <span style="font-size: 11px; color: #999; margin-left: 6px">{{ repo.value }}</span>
          </el-option>
        </el-select>
        <el-input
          v-else
          v-model="form.gitRepo.repository"
          placeholder="如：https://gitlab.example.com/group/repo（授权后可从下拉选择）"
          clearable
          @change="handleRepositoryChange"
        />
      </el-form-item>

      <el-form-item label="GitLab 地址">
        <el-input
          v-model="form.gitlabUrl"
          placeholder="如：https://gitlab.example.com（从仓库地址自动提取）"
          clearable
        />
      </el-form-item>

      <el-form-item label="GitLab 授权">
        <GitLabAuthPanel
          :gitlab-url="form.gitlabUrl"
          :visible="visible"
          v-model="accessToken"
          v-model:client-id="form.clientId"
          @authorized="onGitlabAuthorized"
        />
      </el-form-item>

      <el-form-item label="分支">
        <el-select
          v-model="form.gitRepo.branch"
          placeholder="请先完成授权"
          :disabled="!accessToken"
          filterable
          style="width: 100%"
        >
          <el-option v-for="b in branches" :key="b" :label="b" :value="b" />
        </el-select>
        <el-button
          v-if="accessToken"
          link
          type="primary"
          style="margin-left: 8px; white-space: nowrap"
          :loading="branchLoading"
          @click="fetchBranches"
        >
          刷新
        </el-button>
      </el-form-item>

      <el-form-item label="扫描正则">
        <el-input v-model="form.gitRepo.scan_regex" placeholder="可选，正则表达式" clearable />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { Check } from '@element-plus/icons-vue';
import { project } from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
import selectHost from '@/components/selectHost/index.vue';
import selectCloudHost from '@/components/selectCloudHost/index.vue';
import ResourceConfig from '@/views/templateManagement/components/resourceConfig/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';

const emit = defineEmits<{ saved: [] }>();

const visible = ref(false);
const isEdit = ref(false);
const editId = ref<string | number>('');
const formRef = ref();
const submitLoading = ref(false);
const branchLoading = ref(false);
const accessToken = ref('');
const branches = ref<string[]>([]);
const repoOptions = ref<{ label: string; value: string }[]>([]);
const repoLoading = ref(false);

const defaultForm = () => ({
  name: '',
  tags: [] as string[],
  description: '',
  hosts: [] as number[],
  cloud_hosts: [] as number[],
  resource_mapping: [] as any[],
  gitlabUrl: '',
  clientId: '',
  gitRepo: {
    repository: '',
    branch: '',
    scan_regex: '',
  },
});

const form = reactive(defaultForm());

const rules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
};

const TOKEN_STORAGE_KEY = 'projectV2.gitlabToken';

const handleRepositoryChange = (val: string) => {
  try { form.gitlabUrl = new URL(val.trim()).origin; } catch { /* 非法 URL */ }
  if (accessToken.value) { form.gitRepo.branch = ''; fetchBranches(); }
};

const autoLoadLastToken = () => {
  let best: any = null;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(`${TOKEN_STORAGE_KEY}.`)) continue;
    try {
      const token = (JSON.parse(localStorage.getItem(key) ?? '{}') as any)?.data;
      if (!token?.access_token || !token.expires_at) continue;
      if (Date.now() >= token.expires_at - 5000) continue;
      if (!best || (token.created_at ?? 0) > (best.created_at ?? 0)) {
        best = { ...token, _base: token.base_url ?? key.slice(`${TOKEN_STORAGE_KEY}.`.length) };
      }
    } catch { /* 损坏跳过 */ }
  }
  if (!best) return;
  form.gitlabUrl = best._base;
  if (best.client_id) form.clientId = best.client_id;
  accessToken.value = best.access_token;
  fetchRepos();
};

const onGitlabAuthorized = (token: string) => {
  accessToken.value = token;
  fetchRepos();
  fetchBranches();
};

// 授权成功后从 GitLab 拉取当前用户有权限的仓库列表
const fetchRepos = async () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  if (!base || !accessToken.value) return;
  repoLoading.value = true;
  try {
    const url = `${base}/api/v4/projects?membership=true&simple=true&order_by=last_activity_at&per_page=100`;
    const data = await gitlabGetJsonWithFallback<{ name_with_namespace: string; http_url_to_repo: string }[]>(
      url,
      accessToken.value,
      {},
    );
    repoOptions.value = data.map(p => ({
      label: p.name_with_namespace,
      value: p.http_url_to_repo,
    }));
    // 若当前仓库地址已在列表中，保持选中；否则不覆盖用户已填内容
  } catch {
    // 拉取失败时静默降级，保留手动输入模式
    repoOptions.value = [];
  } finally {
    repoLoading.value = false;
  }
};

// 拉取分支列表
const fetchBranches = async () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  const repo = (form.gitRepo.repository || '').trim();
  if (!base || !repo || !accessToken.value) return;

  // 从完整仓库地址中提取 group/repo 路径
  let projectPath = '';
  try {
    const repoUrl = new URL(repo);
    projectPath = repoUrl.pathname.replace(/^\//, '').replace(/\.git$/, '');
  } catch {
    ElMessage.warning('无法解析仓库地址');
    return;
  }

  branchLoading.value = true;
  try {
    const encodedPath = encodeURIComponent(projectPath);
    const url = `${base}/api/v4/projects/${encodedPath}/repository/branches`;
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(url, accessToken.value, { per_page: 100 });
    branches.value = data.map(b => b.name);
  } catch {
    ElMessage.error('拉取分支列表失败，请检查仓库地址和授权');
  } finally {
    branchLoading.value = false;
  }
};

const handleSubmit = async () => {
  await formRef.value?.validate();

  submitLoading.value = true;
  try {
    // 与旧版 CreateProjectDto 保持字段完整，缺省值与后端可选字段对齐
    const payload: any = {
      name: form.name,
      tags: form.tags ?? [],
      description: form.description ?? '',
      hosts: form.hosts ?? [],
      cloud_hosts: form.cloud_hosts ?? [],
      resource_mapping: form.resource_mapping ?? [],
      config: [],
      params: [],
      form_str: '',
      script_groups: [],
    };

    if (form.gitRepo.repository) {
      payload.git_repo = {
        repository: form.gitRepo.repository,
        branch: form.gitRepo.branch,
        authorization: accessToken.value || '',
        scan_regex: form.gitRepo.scan_regex || undefined,
      };
    }

    if (isEdit.value) {
      await project.update({ id: editId.value as string, ...payload });
      ElMessage.success('修改成功');
    } else {
      await project.create(payload);
      ElMessage.success('创建成功');
    }
    visible.value = false;
    emit('saved');
  } finally {
    submitLoading.value = false;
  }
};

const open = (row?: any) => {
  Object.assign(form, defaultForm());
  accessToken.value = '';
  branches.value = [];
  repoOptions.value = [];

  if (row) {
    isEdit.value = true;
    editId.value = row.id;
    form.name = row.name ?? '';
    form.tags = Array.isArray(row.tags) ? [...row.tags] : [];
    form.description = row.description ?? '';
    form.hosts = row.hosts ?? [];
    form.cloud_hosts = row.cloud_hosts ?? [];
    form.resource_mapping = row.resource_mapping ?? [];
    if (row.git_repo) {
      form.gitRepo.repository = row.git_repo.repository ?? '';
      form.gitRepo.branch = row.git_repo.branch ?? '';
      form.gitRepo.scan_regex = row.git_repo.scan_regex ?? '';
      // 从仓库地址提取 GitLab 根地址
      try {
        const url = new URL(form.gitRepo.repository);
        form.gitlabUrl = url.origin;
      } catch { /* ignore */ }
    }
  } else {
    isEdit.value = false;
    editId.value = '';
    // 新建：自动使用最近一次有效授权，省去重新授权步骤
    autoLoadLastToken();
  }

  visible.value = true;
};

const handleClose = () => {
  formRef.value?.resetFields();
};

defineExpose({ open });
</script>

<style scoped>
.oauth-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
