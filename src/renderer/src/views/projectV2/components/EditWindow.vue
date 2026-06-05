<template>
  <div class="edit-window">
    <div v-loading="fetchLoading" class="form-scroll">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" class="form-body">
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
        
        <GitLabAuthPanel
          fixed-project-v2
          repo-picker
          repository-prop="gitRepo.repository"
          repository-label="仓库地址"
          :visible="true"
          v-model="accessToken"
          v-model:repository="form.gitRepo.repository"
          @authorized="onGitlabAuthorized"
        />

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
    </div>

    <div class="form-footer">
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { project } from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
import selectHost from '@/components/selectHost/index.vue';
import selectCloudHost from '@/components/selectCloudHost/index.vue';
import ResourceConfig from '@/views/templateManagement/components/resourceConfig/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { windowCommunication } from '@/utils/windowCommunication';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import type { Param } from '@/types/indexApi';
import type { ResourceConfigItem } from '@/types/typeTeam/resource-config';

// 兼容 detail/index.vue 透传的 props
const props = withDefaults(
  defineProps<{
    projectId?: string | number;
    scriptId?: string | number;
    windowId?: string | number;
    useDialog?: boolean;
  }>(),
  { useDialog: false }
);

const route = useRoute();

const formRef = ref<FormInstance | null>(null);
const submitLoading = ref(false);
const fetchLoading = ref(false);
const branchLoading = ref(false);
const accessToken = ref('');
const branches = ref<string[]>([]);

const editId = ref<string | number>('');
const isEdit = ref(false);
const FIXED_GITLAB_BASE = 'https://team.superbullb.com';

type FormModel = {
  name: string;
  tags: string[];
  description: string;
  hosts: number[];
  cloud_hosts: number[];
  resource_mapping: ResourceConfigItem[];
  gitRepo: {
    repository: string;
    branch: string;
    scan_regex: string;
  };
};

const defaultForm = (): FormModel => ({
  name: '',
  tags: [] as string[],
  description: '',
  hosts: [] as number[],
  cloud_hosts: [] as number[],
  resource_mapping: [] as ResourceConfigItem[],
  gitRepo: {
    repository: '',
    branch: '',
    scan_regex: '',
  },
});

const form = reactive(defaultForm());

const rules: FormRules<FormModel> = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
};

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

const normalizeResourceMappingFromDetail = (raw: unknown): ResourceConfigItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      const obj = isRecord(item) ? item : {};
      const mappingPath = typeof obj.mapping_path === 'string' ? obj.mapping_path : '';
      const mappingTarget = typeof obj.mapping_target === 'string' ? obj.mapping_target : '';
      const autoSync = typeof obj.auto_sync === 'boolean' ? obj.auto_sync : false;
      const idVal = typeof obj.id === 'string' || typeof obj.id === 'number' ? obj.id : mappingPath || idx;
      const type: 'directory' | 'file' = mappingPath.endsWith('/') ? 'directory' : 'file';
      const label = mappingPath || String(idVal);

      return {
        id: idVal,
        label,
        inputValue: mappingPath || label,
        path: mappingPath || label,
        type,
        mapping_target: mappingTarget,
        auto_sync: autoSync,
      };
    })
    .filter((x) => typeof x.inputValue === 'string' && x.inputValue.trim().length > 0);
};

const toResourceMappingPayload = (items: ReadonlyArray<ResourceConfigItem>): Param.ResourceMapping[] =>
  items
    .map((item) => {
      const mappingPath = (item.inputValue || item.path || item.label || '').trim();
      const mappingTarget = (item.mapping_target || '').trim();
      if (!mappingPath || !mappingTarget) return null;
      const id =
        typeof item.id === 'string'
          ? item.id
          : typeof item.id === 'number'
            ? String(item.id)
            : undefined;
      const out: Param.ResourceMapping = {
        id,
        mapping_path: mappingPath,
        mapping_target: mappingTarget,
        auto_sync: Boolean(item.auto_sync),
      };
      return out;
    })
    .filter((x): x is Param.ResourceMapping => x !== null);

const onGitlabAuthorized = (token: string) => {
  accessToken.value = token;
  if (form.gitRepo.repository) fetchBranches();
};

const fetchBranches = async () => {
  const base = FIXED_GITLAB_BASE;
  const repo = (form.gitRepo.repository || '').trim();
  if (!base || !repo || !accessToken.value) return;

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

watch(
  () => form.gitRepo.repository,
  () => {
    branches.value = [];
    form.gitRepo.branch = '';
    if (accessToken.value) fetchBranches();
  },
);

const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate();

  submitLoading.value = true;
  try {
    const resourceMapping = toResourceMappingPayload(form.resource_mapping);
    const payload: Param.createProjectRequest = {
      name: form.name.trim(),
      tags: form.tags ?? [],
      description: form.description ?? '',
      hosts: form.hosts ?? [],
      cloud_hosts: form.cloud_hosts ?? [],
      resource_mapping: resourceMapping,
      config: [],
      params: [],
      form_str: '',
      script_groups: [],
    };

    const repo = (form.gitRepo.repository || '').trim();
    if (repo) {
      const token = accessToken.value.trim();
      if (!token) {
        ElMessage.warning('请先完成 GitLab 授权');
        return;
      }

      const gitRepo: Param.GitRepoConfig = {
        repository: repo,
        authorization: token,
      };
      const branch = (form.gitRepo.branch || '').trim();
      if (branch) gitRepo.branch = branch;
      const scanRegex = (form.gitRepo.scan_regex || '').trim();
      if (scanRegex) gitRepo.scan_regex = scanRegex;
      payload.git_repo = gitRepo;
    }

    if (isEdit.value) {
      const updatePayload: Param.updateProjectRequest = { ...payload, id: String(editId.value) };
      await project.update(updatePayload);
      ElMessage.success('修改成功');
    } else {
      await project.create(payload);
      ElMessage.success('创建成功');
    }

    // 通知主窗口刷新列表，等待消息送达后再关闭，避免窗口销毁导致 IPC 消息丢失
    windowCommunication.sendOperationComplete('main', 'project-v2-save', true, {
      operation: isEdit.value ? 'update' : 'create',
    });
    await new Promise(r => setTimeout(r, 150));
    closeCurrentWindow();
  } finally {
    submitLoading.value = false;
  }
};

const handleClose = () => {
  closeCurrentWindow();
};

const closeCurrentWindow = () => {
  const w = window as unknown as { electronAPI?: { closeCurrentWindow?: () => void; close?: () => void } };
  if (w.electronAPI?.closeCurrentWindow) w.electronAPI.closeCurrentWindow();
  else if (w.electronAPI?.close) w.electronAPI.close();
};

onMounted(async () => {
  // 从 URL query 或 props 读取 project id
  const idFromQuery = typeof route.query.id === 'string' ? route.query.id : '';
  const id = idFromQuery || String(props.projectId ?? '');

  if (id) {
    // 编辑模式：拉取项目详情
    isEdit.value = true;
    editId.value = id;
    fetchLoading.value = true;
    try {
      const res = await project.detail(id);
      const resObj = isRecord(res) ? res : {};
      const row = isRecord(resObj.data) ? resObj.data : resObj;

      form.name = typeof row.name === 'string' ? row.name : '';
      form.tags = Array.isArray(row.tags) ? row.tags.filter((t): t is string => typeof t === 'string') : [];
      form.description = typeof row.description === 'string' ? row.description : '';
      form.hosts = Array.isArray(row.hosts) ? row.hosts.filter((n): n is number => typeof n === 'number') : [];
      form.cloud_hosts = Array.isArray(row.cloud_hosts)
        ? row.cloud_hosts.filter((n): n is number => typeof n === 'number')
        : [];
      form.resource_mapping = normalizeResourceMappingFromDetail(row.resource_mapping);

      const gitRepo = isRecord(row.git_repo) ? row.git_repo : null;
      if (gitRepo) {
        form.gitRepo.repository = typeof gitRepo.repository === 'string' ? gitRepo.repository : '';
        form.gitRepo.branch = typeof gitRepo.branch === 'string' ? gitRepo.branch : '';
        form.gitRepo.scan_regex = typeof gitRepo.scan_regex === 'string' ? gitRepo.scan_regex : '';
      }
    } finally {
      fetchLoading.value = false;
    }
  } else {
    // 新建模式：GitLabAuthPanel 内部会自动尝试从缓存恢复 token（固定 base）
  }
});

</script>

<style scoped>
.edit-window {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.form-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 16px 0;
}

.form-body {
  max-width: 720px;
  margin: 0 auto;
  padding: 0 24px;
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding: 12px 24px;
  border-top: 1px solid #e4e7ed;
  background: #fff;
  flex-shrink: 0;
}

.oauth-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
