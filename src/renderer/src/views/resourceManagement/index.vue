<template>
  <!-- v-loading="isLoaded" -->
  <div style="height: 100%" v-loading="loading">
    <div class="resource_header">
      <el-row class="resource_query" :gutter="20">
        <el-col :span="16">
          <div class="path-navigator">
            <el-breadcrumb separator=">">
              <el-breadcrumb-item @click="handlePath">
                <img style="height: 16px" :src="resource_home" alt="" />
              </el-breadcrumb-item>
              <el-breadcrumb-item
                v-for="(path, index) in currentPath"
                :key="index"
                style="font-size: 16px; line-height: 20px"
              >
                <span class="path-text" @click="handlePathClick(index)">{{ path }}</span>
              </el-breadcrumb-item>
            </el-breadcrumb>
          </div>
        </el-col>
        <!-- <el-col :span="8"></el-col> -->
        <el-col :span="8">
          <div class="search-box">
            <div class="search-box-title">文件名称</div>
            <div class="search-box-inp" style="flex: 1">
              <el-input v-model="query.rs_name" placeholder="请输入文件名称" clearable> </el-input>
            </div>
            <div><el-button type="primary" @click="getMaterialList(true)" icon="Search">搜索</el-button></div>
          </div>
        </el-col>
      </el-row>
      <el-row>
        <el-col>
          <div style="text-align: left">
            <el-button type="primary" @click="createDir">新建文件夹</el-button>
            <el-button type="primary" v-if="!isSelect" @click="isSelect = true">批量处理</el-button>
            <el-button type="warning" v-else @click="isSelect = false">取消</el-button>
            <el-button type="danger" v-if="isSelect" @click="delobj">删除</el-button>
            <el-button type="primary" v-if="!isSelect" @click="handleKey">上传文件</el-button>
            <el-button type="primary" v-if="!isSelect" @click="handleLink">上传链接</el-button>
            <el-button type="primary" @click="openProjectLinkDialog">项目链接</el-button>
          </div>
        </el-col>
        <el-col style="text-align: right" v-if="isSelect">
          <div class="table-toolbar">
            <el-button
              :type="selectedCount == imgList?.datalist.length ? 'primary' : ''"
              :icon="Select"
              size="small"
              circle
              @click="toggleSelect"
            />
            <span> 全选 </span>
            <span class="selected-count" style="margin-left: 8px">已选中{{ selectedCount }}项 </span>
          </div>
        </el-col>
      </el-row>
      <!-- <el-row>
        <el-col :span="24">
          <el-pagination
            background
            layout="total, sizes, prev, pager, next, jumper"
            :page-sizes="[30, 60, 100, 200]"
            :page-size="query.pageSize"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
            :current-page="query.page"
            :total="query.total"
          >
          </el-pagination>
        </el-col>
      </el-row> -->
    </div>

    <div class="masonry_img_list">
      <div class="resource_list_box" @dragover.prevent>
        <div class="resource_list_box_item" v-for="item in imgList?.datalist" :key="item.rs_id">
          <el-card
            class="resource_card"
            shadow="hover"
            :class="isSelect ? (item.isSelect ? 'select_box_select' : 'select_box') : ''"
            :key="item.Key"
          >
            <div @click="selectItem(item)">
              <div class="card-top">
                <div class="card-top-sel">
                  <el-button
                    v-if="isSelect"
                    :type="item.isSelect ? 'primary' : ''"
                    :icon="Select"
                    size="small"
                    circle
                  />
                </div>
                <!-- <div style="font-size: 12px; line-height: 16px">
                  {{ formatDate(item.update_time) }}
                </div> -->
                <div>
                  <el-dropdown>
                    <img @click.stop style="width: 25px; cursor: pointer" :src="resource_drop" alt="" />
                    <!-- <el-button text>
                      <el-icon></el-icon>
                    </el-button> -->
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item @click="handleCopyInstanceId(item.rs_path)">复制路径</el-dropdown-item>
                        <el-dropdown-item v-if="item.rs_type !== 'directory'" @click="handleShare(item)">分享文件</el-dropdown-item>
                        <el-dropdown-item @click="handleDown(item)">下载</el-dropdown-item>
                        <el-dropdown-item @click="handleUpdate(item)">重命名</el-dropdown-item>
                        <el-dropdown-item @click="handleDelete(item)" style="color: crimson">删除</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </div>

              <!-- v-if="item.rs_type == 'image'" -->
              <!-- <div @dblclick="slsectfile(item)">
                <el-image
                  :key="item.rs_id"
                  :preview-src-list="[item.src]"
                  :src="item.rs_type == 'directory' ? fileImg_1 : fileImg_2"
                  class="image"
                  @error="imgload"
                  @load="imgload"
                  style="pointer-events: none; user-select: none"
                />
                <div style="padding: 14px; text-align: center">
                  <span>{{ item.name }}</span>
                </div>
              </div> -->

              <div v-if="item.rs_type == 'image'">
                <div class="resource-card">
                  <div class="resource-time">{{ formatDate(item.update_time || item.updated_at) }}</div>
                  <el-image
                    :key="item.rs_id"
                    :preview-src-list="[item.src]"
                    :src="item.src"
                    class="image resource-img"
                    @error="imgload"
                    @load="imgload"
                    fit="fill"
                  >
                    <template #error>
                      <div
                        style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center"
                      >
                        <img :src="resource_lose" style="width: 54px; height: 42px" />
                      </div>
                    </template>
                  </el-image>
                  <!-- 下载进度显示 -->
                  <div v-if="downloadProgress[item.rs_id]?.visible" class="download-progress-overlay">
                    <div class="download-info">
                      <div class="progress-text">
                        {{ formatFileSize(downloadProgress[item.rs_id].loaded) }} /
                        {{ formatFileSize(downloadProgress[item.rs_id].total) }}
                        <span v-if="downloadProgress[item.rs_id].speed > 0">
                          ({{ formatFileSize(downloadProgress[item.rs_id].speed) }}/s)
                        </span>
                      </div>
                      <el-progress :percentage="downloadProgress[item.rs_id].progress" :show-text="false" />
                    </div>
                  </div>
                  <div class="resource-meta">
                    <span class="meta-right">{{ formatFileSize(item.rs_size || item.size || 0) }}</span>
                  </div>
                </div>
                <div class="resource-name-box" style="padding: 14px">
                  <el-tooltip :content="item.name" placement="top" :disabled="item.name.length <= 20">
                    <span class="resourc-name-text">{{ item.name }}</span>
                  </el-tooltip>
                  <el-tooltip
                    :content="item.rs_path"
                    placement="top"
                    :disabled="!item.rs_path || item.rs_path.length <= 30"
                  >
                    <div class="resource-path-text" style="margin-top: 8px; font-size: 12px; color: #999">
                      {{ item.rs_path }}
                    </div>
                  </el-tooltip>
                </div>
              </div>

              <div v-else-if="item.rs_type == 'directory'" @dblclick="slsectfile(item)">
                <!-- :src="item.rs_type == 'directory' ? fileImg_1 : fileImg_2" -->
                <div class="resource-card">
                  <div class="resource-time">{{ formatDate(item.update_time || item.updated_at) }}</div>
                  <el-image
                    :key="item.rs_id"
                    :preview-src-list="[item.src]"
                    :src="getFileTypeIcon(item.rs_type)"
                    class="image"
                    @error="imgload"
                    @load="imgload"
                    style="
                      width: 80px;
                      height: 80px;
                      pointer-events: none;
                      user-select: none;
                      margin: 0 auto;
                      display: block;
                    "
                  >
                    <template #error>
                      <div
                        style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center"
                      >
                        <img :src="resource_lose" style="width: 54px; height: 42px" />
                      </div>
                    </template>
                  </el-image>
                  <!-- 下载进度显示 -->
                  <div v-if="downloadProgress[item.rs_id]?.visible" class="download-progress-overlay">
                    <div class="download-info">
                      <div class="progress-text">
                        {{ formatFileSize(downloadProgress[item.rs_id].loaded) }} /
                        {{ formatFileSize(downloadProgress[item.rs_id].total) }}
                        <span v-if="downloadProgress[item.rs_id].speed > 0">
                          ({{ formatFileSize(downloadProgress[item.rs_id].speed) }}/s)
                        </span>
                      </div>
                      <el-progress :percentage="downloadProgress[item.rs_id].progress" :show-text="false" />
                    </div>
                  </div>
                  <div class="resource-meta" :class="{ 'meta-interactive': item.metadata && item.metadata.project_id }">
                    <el-tooltip v-if="item.metadata && item.metadata.project_id" placement="top" effect="light">
                      <template #content>
                        <div>项目名称：{{ item.project_name }}</div>
                        <div>映射名称：{{ item.metadata.mapping_name }}</div>
                        <div>映射路径：{{ item.metadata.mapping_path }}</div>
                      </template>
                      <span class="meta-left" @click="handleClickProject(item)">已同步项目</span>
                    </el-tooltip>
                    <!-- <span class="meta-right">{{ formatFileSize(item.rs_size || item.size || 0) }}</span> -->
                  </div>
                </div>

                <div class="resource-name-box">
                  <el-tooltip placement="top" effect="light" :content="item.rs_description">
                    <div style="padding: 14px; cursor: pointer">
                      <span class="resourc-name-text">{{ item.name }}</span>
                      <el-tooltip
                        :content="item.rs_path"
                        placement="top"
                        :disabled="!item.rs_path || item.rs_path.length <= 30"
                      >
                        <div class="resource-path-text" style="margin-top: 8px; font-size: 12px; color: #999">
                          {{ item.rs_path }}
                        </div>
                      </el-tooltip>
                    </div>
                  </el-tooltip>
                </div>
              </div>
              <div v-else>
                <div class="resource-card">
                  <div class="resource-time">{{ formatDate(item.update_time || item.updated_at) }}</div>
                  <el-image
                    :key="item.rs_id"
                    :preview-src-list="[item.src]"
                    :src="getFileTypeIcon(item.rs_type)"
                    class="image"
                    @error="imgload"
                    @load="imgload"
                    style="
                      width: 80px;
                      height: 80px;
                      pointer-events: none;
                      user-select: none;
                      margin: 0 auto;
                      display: block;
                    "
                  >
                    <template #error>
                      <div
                        style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center"
                      >
                        <img :src="resource_lose" style="width: 54px; height: 42px" />
                      </div>
                    </template>
                  </el-image>
                  <!-- 下载进度显示 -->
                  <div v-if="downloadProgress[item.rs_id]?.visible" class="download-progress-overlay">
                    <div class="download-info">
                      <div class="progress-text">
                        {{ formatFileSize(downloadProgress[item.rs_id].loaded) }} /
                        {{ formatFileSize(downloadProgress[item.rs_id].total) }}
                        <span v-if="downloadProgress[item.rs_id].speed > 0">
                          ({{ formatFileSize(downloadProgress[item.rs_id].speed) }}/s)
                        </span>
                      </div>
                      <el-progress :percentage="downloadProgress[item.rs_id].progress" :show-text="false" />
                    </div>
                  </div>
                  <div class="resource-meta" :class="{ 'meta-interactive': item.metadata && item.metadata.project_id }">
                    <el-tooltip v-if="item.metadata && item.metadata.project_id" placement="top" effect="light">
                      <template #content>
                        <div>项目名称：{{ item.project_name }}</div>
                        <div>映射名称：{{ item.metadata.mapping_name }}</div>
                        <div>映射路径：{{ item.metadata.mapping_path }}</div>
                      </template>
                      <span class="meta-left" @click="handleClickProject(item)">已同步项目</span>
                    </el-tooltip>
                    <span class="meta-right" style="margin-left: 8px">{{
                      formatFileSize(item.rs_size || item.size || 0)
                    }}</span>
                  </div>
                </div>
                <div class="resource-name-box" style="padding: 14px">
                  <span class="resourc-name-text">{{ item.name }}</span>
                  <el-tooltip
                    :content="item.rs_path"
                    placement="top"
                    :disabled="!item.rs_path || item.rs_path.length <= 30"
                  >
                    <div class="resource-path-text" style="margin-top: 8px; font-size: 12px; color: #999">
                      {{ item.rs_path }}
                    </div>
                  </el-tooltip>
                </div>
              </div>
            </div>
          </el-card>
        </div>
      </div>
    </div>
  </div>

  <!-- 上传文件 -->
  <!-- <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" /> -->
  <!-- 流式上传文件 -->
  <StreamUploadDialog
    ref="streamUploadDialogRef"
    @submit="importCodeSubmit"
    @cancel="handleUploadCancel"
    :onProgress="handleUploadProgress"
  />

  <AddResource ref="editAccountRef" @close="getCloseCallBack"></AddResource>

  <!-- 上传链接弹窗：后端导入链接 -->
  <el-dialog v-model="linkUploadDialogVisible" title="上传链接" width="620px">
    <el-form label-width="90px">
      <el-form-item label="链接" required>
        <div style="width: 100%">
          <div style="display: flex; justify-content: flex-end; margin-bottom: 8px">
            <el-button size="small" type="primary" plain :disabled="linkUploading" @click="addLinkUrlRow">
              添加链接
            </el-button>
          </div>

          <div v-for="(_, idx) in linkUploadForm.urls" :key="idx" style="display: flex; gap: 8px; margin-bottom: 8px">
            <el-input v-model="linkUploadForm.urls[idx]" placeholder="请输入可下载的 URL" clearable />
            <el-button
              v-if="linkUploadForm.urls.length > 1"
              :disabled="linkUploading"
              type="danger"
              plain
              @click="removeLinkUrlRow(idx)"
            >
              删除
            </el-button>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="linkUploadForm.description" placeholder="可选：用于备注" clearable />
      </el-form-item>
      <el-form-item label="上传到">
        <el-input :model-value="query.rs_path" disabled />
      </el-form-item>
      <el-form-item label="进度" v-if="linkUploading">
        <div style="width: 100%">
          <el-progress :percentage="linkUploadProgress.percent" :show-text="true" />
          <div style="margin-top: 6px; font-size: 12px; color: #909399">
            {{ linkUploadProgress.phase }}
            <span v-if="linkUploadProgress.total > 0">
              （{{ formatFileSize(linkUploadProgress.loaded) }} / {{ formatFileSize(linkUploadProgress.total) }}）
            </span>
          </div>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button :disabled="linkUploading" @click="linkUploadDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="linkUploading" @click="submitLinkUpload">提交导入</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 项目链接弹窗 -->
  <el-dialog v-model="projectLinkDialogVisible" title="项目链接" width="560px" :close-on-click-modal="!repoImporting">
    <el-form label-width="120px">
      <!-- 导入方式选择 -->
      <el-form-item label="导入方式">
        <el-radio-group v-model="projectLinkForm.importMode" :disabled="repoImporting">
          <el-radio value="release">导入项目发布</el-radio>
          <el-radio value="repo">导入仓库</el-radio>
        </el-radio-group>
      </el-form-item>

      <!-- 公共字段 -->
      <el-form-item label="GitLab 域名">
        <el-input v-model="projectLinkForm.gitlabUrl" placeholder="例如 https://gitlab.com" clearable :disabled="repoImporting" />
      </el-form-item>
      <el-form-item label="client_id">
        <el-input v-model="projectLinkForm.clientId" placeholder="请输入 client_id" clearable :disabled="repoImporting" />
      </el-form-item>

      <!-- 导入项目发布 专属字段 -->
      <template v-if="projectLinkForm.importMode === 'release'">
        <el-form-item label="同步根路径">
          <el-input
            v-model="projectLinkForm.syncRootPath"
            placeholder="例如 /gitlabStorehouse/"
            clearable
          />
        </el-form-item>
      </template>

      <!-- 导入仓库 专属字段 -->
      <template v-if="projectLinkForm.importMode === 'repo'">
        <el-form-item label="仓库地址">
          <el-input
            v-model="projectLinkForm.gitlabRepo"
            placeholder="完整仓库地址，例如 https://gitlab.com/user/repo.git"
            clearable
            :disabled="repoImporting"
          />
        </el-form-item>
        <el-form-item label="分支">
          <el-input v-model="projectLinkForm.gitlabBranch" placeholder="默认 main" clearable :disabled="repoImporting" />
        </el-form-item>
        <el-form-item label="仓库内路径">
          <el-input v-model="projectLinkForm.gitlabPath" placeholder="默认 /（全部）" clearable :disabled="repoImporting" />
        </el-form-item>
        <el-form-item label="存储路径" required>
          <el-input
            v-model="projectLinkForm.resourcePath"
            placeholder="例如 /imports/myrepo/"
            clearable
            :disabled="repoImporting"
          />
        </el-form-item>
        <!-- SSE 进度 -->
        <template v-if="repoImporting || repoProgressMsg">
          <el-form-item label="导入进度">
            <div class="repo-progress-block">
              <el-progress
                v-if="repoImporting"
                :percentage="repoProgress"
                :striped="true"
                :striped-flow="true"
                :duration="10"
                style="width: 100%; margin-bottom: 6px"
              />
              <div class="repo-progress-msg">{{ repoProgressMsg }}</div>
            </div>
          </el-form-item>
        </template>
      </template>

      <el-form-item label="记住账号">
        <el-checkbox v-model="projectLinkForm.remember" :disabled="repoImporting">记住</el-checkbox>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="projectLinkDialogVisible = false" :disabled="repoImporting">取消</el-button>
        <el-button v-if="repoImporting" @click="cancelRepoImport">中止</el-button>
        <el-button type="primary" @click="submitProjectLink" :loading="repoImporting">
          {{ projectLinkForm.importMode === 'repo' ? '开始导入' : '确定' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
  <!-- GitLab 项目选择弹窗 -->
  <ProjectPickerModal
    v-if="showProjectPicker"
    :visible="showProjectPicker"
    :base-url="gitlabBaseUrl"
    :access-token="oauthAccessToken"
    :root-path="projectLinkForm.syncRootPath"
    @close="showProjectPicker = false"
    @synced="handleSyncFromPicker"
  />
  <ShareDialog ref="shareDialogRef" />
</template>
<script lang="ts" setup>
import { formatDate } from '@/utils/date';
import { ref, reactive, onMounted, onUnmounted, computed, watch, nextTick, useTemplateRef } from 'vue';
import ProjectPickerModal from './comps/ProjectPickerModal.vue';
import Masonry from 'masonry-layout';
import { Select } from '@element-plus/icons-vue';
import { ElMessageBox, ElMessage, ElTooltip } from 'element-plus';
import fileImg_1 from '@/assets/img/fileImg_1.png';
import fileImg_2 from '@/assets/img/fileImg_2.png';
import resource_home from '@/assets/img/resource_home.png';
import resource_drop from '@/assets/img/resource_drop.png';
import resource_lose from '@/assets/img/resource_lose.png';
import { resourceSpace } from '@/api/internal';
import AddResource from './addResource.vue';
import ShareDialog from './comps/shareDialog.vue';
import { useUserStore } from '@/stores/user';
// import importCodeDialog from '@/components/importCodeDialog/index.vue';
import StreamUploadDialog from '@/components/streamUploadDialog/index.vue';
import img_ini from '@/assets/img/resource/ini.svg';
import img_sh from '@/assets/img/resource/sh.svg';
import img_shell from '@/assets/img/resource/shell.svg';
import img_txt from '@/assets/img/resource/txt.svg';
import img_yaml from '@/assets/img/resource/yaml.svg';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { isValidHttpUrl } from '@/utils/url';
import type { DeepLinkPayload } from '@/types/deeplink';
import request from '@/api/request';
import { toFormUrlEncoded } from '@/utils/form';
import type {
  OAuthTokenRequestParams,
  OAuthTokenResponse,
  OAuthRefreshTokenRequestParams,
  OAuthStoredToken,
} from '@/types/oauth';
import { loadRememberedForm, saveRememberedForm, clearRememberedForm } from '@/utils/persist';
import { normalizePath } from '@/utils/path';
import type { ProjectLinkForm } from '@/types/typeTeam/resource-from';
import { useWindowManagerStore } from '@/stores/windowManager';
const windowManagerStore = useWindowManagerStore(); // 窗口管理
const getFileTypeIcon = (fileType: string): string => {
  const typeMap: { [key: string]: string } = {
    ini: img_ini,
    sh: img_sh,
    shell: img_shell,
    txt: img_txt,
    text: img_txt,
    yaml: img_yaml,
    yml: img_yaml,
    directory: fileImg_1,
    other: img_txt,
  };
  return typeMap[fileType.toLowerCase()] || fileImg_2;
};
const isSelected = ref(false);
const toggleSelect = (): void => {
  isSelected.value = !isSelected.value;
  if (imgList.datalist && imgList.datalist.length > 0) {
    imgList.datalist.forEach(item => {
      item.isSelect = isSelected.value;
    });
  }
};
const selectedCount = computed(() => {
  if (!imgList.datalist) return 0;
  return imgList.datalist.filter((item: API.ResourceInfo) => item.isSelect).length;
});

const loading = ref(false);
const backDir = ref(['']);
const query = reactive({
  page: 1,
  pageSize: 999,
  rs_name: '',
  rs_type: '',
  rs_path: '/',
  // dir: '',
  // key: '',
  // total: 0,
});

// 项目链接弹窗状态与表单
const projectLinkDialogVisible = ref<boolean>(false);
const projectLinkForm = reactive<ProjectLinkForm>({
  importMode: 'release',
  gitlabUrl: '',
  clientId: '',
  syncRootPath: '/gitlabStorehouse/',
  gitlabRepo: '',
  gitlabBranch: 'main',
  gitlabPath: '/',
  resourcePath: '/imports/gitlab/',
  remember: false,
});
// repo 导入 SSE 状态
const repoImporting = ref<boolean>(false);
const repoProgress = ref<number>(0);
const repoProgressMsg = ref<string>('');
const repoAbortController = ref<AbortController | null>(null);
const PROJECT_LINK_REMEMBER_KEY = 'resourceManagement.projectLink';
const PROJECT_LINK_TOKEN_KEY = 'resourceManagement.oauthToken';
// GitLab 项目选择弹窗状态（令牌成功后打开）
const showProjectPicker = ref<boolean>(false);
const gitlabBaseUrl = ref<string>('');
const oauthAccessToken = ref<string>('');
const openProjectLinkDialog = (): void => {
  const saved = loadRememberedForm<Omit<ProjectLinkForm, 'remember'>>(PROJECT_LINK_REMEMBER_KEY);
  if (saved.remember) {
    projectLinkForm.importMode = saved.data.importMode ?? 'release';
    projectLinkForm.gitlabUrl = saved.data.gitlabUrl ?? '';
    projectLinkForm.clientId = saved.data.clientId ?? '';
    projectLinkForm.syncRootPath = saved.data.syncRootPath ?? '/gitlabStorehouse/';
    projectLinkForm.gitlabRepo = saved.data.gitlabRepo ?? '';
    projectLinkForm.gitlabBranch = saved.data.gitlabBranch ?? 'main';
    projectLinkForm.gitlabPath = saved.data.gitlabPath ?? '/';
    projectLinkForm.resourcePath = saved.data.resourcePath ?? '/imports/gitlab/';
    projectLinkForm.remember = true;
  } else {
    projectLinkForm.importMode = 'release';
    projectLinkForm.gitlabUrl = '';
    projectLinkForm.clientId = '';
    projectLinkForm.syncRootPath = '/gitlabStorehouse/';
    projectLinkForm.gitlabRepo = '';
    projectLinkForm.gitlabBranch = 'main';
    projectLinkForm.gitlabPath = '/';
    projectLinkForm.resourcePath = '/imports/gitlab/';
    projectLinkForm.remember = false;
  }
  repoProgress.value = 0;
  repoProgressMsg.value = '';
  projectLinkDialogVisible.value = true;
};
// repo 模式专用：SSE 导入函数（在 OAuth 成功后调用）
const startRepoImport = async (accessToken: string): Promise<void> => {
  const { resourceSpace: rsApi } = await import('@/api/internal');
  repoImporting.value = true;
  repoProgress.value = 0;
  repoProgressMsg.value = '正在连接，准备导入...';
  const ac = new AbortController();
  repoAbortController.value = ac;

  const saveFormIfNeeded = () => {
    const formData = {
      importMode: projectLinkForm.importMode,
      gitlabUrl: projectLinkForm.gitlabUrl.trim(),
      clientId: projectLinkForm.clientId.trim(),
      syncRootPath: projectLinkForm.syncRootPath,
      gitlabRepo: projectLinkForm.gitlabRepo.trim(),
      gitlabBranch: projectLinkForm.gitlabBranch.trim() || 'main',
      gitlabPath: projectLinkForm.gitlabPath.trim() || '/',
      resourcePath: projectLinkForm.resourcePath.trim(),
    };
    if (projectLinkForm.remember) {
      saveRememberedForm<Omit<ProjectLinkForm, 'remember'>>(PROJECT_LINK_REMEMBER_KEY, true, formData as any);
    } else {
      clearRememberedForm(PROJECT_LINK_REMEMBER_KEY);
    }
  };

  try {
    saveFormIfNeeded();
    await (rsApi as any).importFromGitlabSse(
      {
        gitlab_repo: projectLinkForm.gitlabRepo.trim(),
        gitlab_token: accessToken,
        gitlab_branch: projectLinkForm.gitlabBranch.trim() || 'main',
        gitlab_path: projectLinkForm.gitlabPath.trim() || '/',
        resource_path: projectLinkForm.resourcePath.trim(),
      },
      {
        signal: ac.signal,
        onEvent: (evt: any) => {
          if (evt?.type === 'progress') {
            repoProgress.value = evt.data?.progress ?? repoProgress.value;
            repoProgressMsg.value = evt.data?.message ?? repoProgressMsg.value;
          }
        },
      }
    );
    repoProgress.value = 100;
    repoProgressMsg.value = '导入完成！';
    ElMessage.success('仓库导入成功');
    getMaterialList(true);
    // 延迟关闭弹窗，让用户看到完成状态
    setTimeout(() => {
      projectLinkDialogVisible.value = false;
    }, 1200);
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      repoProgressMsg.value = '已中止';
    } else {
      repoProgressMsg.value = `导入失败: ${err?.message || err}`;
      ElMessage.error(repoProgressMsg.value);
    }
  } finally {
    repoImporting.value = false;
    repoAbortController.value = null;
  }
};

// 中止 repo 导入
const cancelRepoImport = (): void => {
  repoAbortController.value?.abort();
};

const submitProjectLink = (): void => {
  const gitlabUrl = projectLinkForm.gitlabUrl.trim();
  const clientId = projectLinkForm.clientId.trim();
  const inputRoot = projectLinkForm.syncRootPath.trim();

  if (!gitlabUrl) {
    ElMessage.warning('请输入 GitLab 域名');
    return;
  }
  if (!isValidHttpUrl(gitlabUrl)) {
    ElMessage.warning('请输入合法的HTTP/HTTPS地址');
    return;
  }
  if (!clientId) {
    ElMessage.warning('请输入client_id');
    return;
  }

  // repo 模式特有验证
  if (projectLinkForm.importMode === 'repo') {
    if (!projectLinkForm.gitlabRepo.trim()) {
      ElMessage.warning('请输入仓库地址');
      return;
    }
    if (!projectLinkForm.resourcePath.trim()) {
      ElMessage.warning('请输入存储路径');
      return;
    }
    if (!/^\/.+/.test(projectLinkForm.resourcePath.trim())) {
      ElMessage.warning('存储路径必须以 / 开头');
      return;
    }
  }

  const syncRootPathRaw = inputRoot || '/gitlabStorehouse/';
  if (projectLinkForm.importMode === 'release' && !/^\/.+\/$/.test(syncRootPathRaw)) {
    ElMessage.warning('同步根路径必须以/开头且以/结尾');
    return;
  }
  const syncRootPath = normalizePath(syncRootPathRaw, {
    leadingSlash: true,
    ensureTrailingSlash: true,
    dedupeSlashes: true,
  });

  // 构造记住表单数据（两种模式通用）
  const buildRememberData = () => ({
    importMode: projectLinkForm.importMode,
    gitlabUrl,
    clientId,
    syncRootPath,
    gitlabRepo: projectLinkForm.gitlabRepo.trim(),
    gitlabBranch: projectLinkForm.gitlabBranch.trim() || 'main',
    gitlabPath: projectLinkForm.gitlabPath.trim() || '/',
    resourcePath: projectLinkForm.resourcePath.trim(),
  });

  // token 成功后的处理，根据模式分流
  const onTokenReady = (accessToken: string, base: string) => {
    oauthAccessToken.value = accessToken;
    gitlabBaseUrl.value = base;
    if (projectLinkForm.remember) {
      saveRememberedForm<Omit<ProjectLinkForm, 'remember'>>(PROJECT_LINK_REMEMBER_KEY, true, buildRememberData() as any);
    } else {
      clearRememberedForm(PROJECT_LINK_REMEMBER_KEY);
    }
    if (projectLinkForm.importMode === 'repo') {
      startRepoImport(accessToken);
    } else {
      projectLinkForm.syncRootPath = syncRootPath;
      showProjectPicker.value = true;
      projectLinkDialogVisible.value = false;
    }
  };

  // 打开浏览器授权（两种模式共用）
  const openOAuthBrowser = (base: string) => {
    const authBase = `${base}/oauth/authorize`;
    const authUrl = new URL(authBase);
    const state = Math.random().toString(36).substring(2);
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', 'fastops://oauth/gitlab');
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('scope', 'api');
    if (window.electronAPI && window.electronAPI.openExternal) {
      if (projectLinkForm.remember) {
        saveRememberedForm<Omit<ProjectLinkForm, 'remember'>>(PROJECT_LINK_REMEMBER_KEY, true, buildRememberData() as any);
      } else {
        clearRememberedForm(PROJECT_LINK_REMEMBER_KEY);
      }
      window.electronAPI.openExternal(authUrl.toString());
      projectLinkDialogVisible.value = false;
      if (projectLinkForm.importMode === 'release') {
        projectLinkForm.syncRootPath = syncRootPath;
      }
    } else {
      ElMessage.error('Electron环境未检测到，无法打开外部链接');
    }
  };

  try {
    const base = gitlabUrl.replace(/\/+$/, '');
    const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(PROJECT_LINK_TOKEN_KEY);
    const token = saved.data as Partial<OAuthStoredToken>;
    const match =
      token && token.base_url === base && token.client_id === clientId ? (token as OAuthStoredToken) : undefined;
    const valid = match ? Date.now() < match.expires_at - 5000 : false;
    if (match && valid) {
      onTokenReady(match.access_token, base);
      return;
    }
    if (match && match.refresh_token) {
      const paramsObj: OAuthRefreshTokenRequestParams = {
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: match.refresh_token,
      };
      const parameters = toFormUrlEncoded(paramsObj as unknown as Record<string, string | number | boolean>);
      const tokenUrl = `${base}/oauth/token`;
      (request as any)
        .post(tokenUrl, parameters, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            token: '',
          },
          transformResponse: [
            data => {
              try {
                const parsed = typeof data === 'string' ? JSON.parse(data) : data;
                return { code: 200, data: parsed };
              } catch {
                return { code: 200, data } as { code: number; data: unknown };
              }
            },
          ],
        })
        .then((data: OAuthTokenResponse) => {
          const created = data.created_at ?? Math.floor(Date.now() / 1000);
          const stored: OAuthStoredToken = {
            base_url: base,
            client_id: clientId,
            access_token: data.access_token,
            token_type: data.token_type,
            expires_in: data.expires_in,
            created_at: created,
            expires_at: (created + data.expires_in) * 1000,
            refresh_token: data.refresh_token,
            scope: data.scope,
          };
          saveRememberedForm<OAuthStoredToken & Record<string, unknown>>(PROJECT_LINK_TOKEN_KEY, true, stored as any);
          onTokenReady(data.access_token, base);
        })
        .catch(() => {
          openOAuthBrowser(base);
        });
      return;
    }
    openOAuthBrowser(base);
  } catch (error) {
    console.error('构造跳转链接失败:', error);
    ElMessage.error('构造跳转链接失败，请检查输入');
  }
};

// 下载进度相关状态 - 改为基于文件ID的映射
const downloadProgress = ref<
  Record<
    string,
    {
      visible: boolean;
      fileName: string;
      progress: number;
      loaded: number;
      total: number;
      speed: number;
    }
  >
>({});

// 路径
const currentPath = ref<string[]>([]);
const handlePath = (): void => {
  query.rs_path = '/';
  currentPath.value = [];
  getMaterialList(true);
};
const handlePathClick = (index: number): void => {
  const newPath = currentPath.value.slice(0, index + 1);
  currentPath.value = newPath;
  query.rs_path = '/' + newPath.join('/');
  getMaterialList(true);
};
const masonry = ref();
// const isLoaded = ref(true);
const isSelect = ref(false);
// const show_upload = ref(false);
interface ImgList {
  datalist: API.ResourceInfo[];
  imgloadlist: API.ResourceInfo[];
}
const imgList: ImgList = reactive({
  datalist: [],
  imgloadlist: [],
});

const shareDialogRef = useTemplateRef<InstanceType<typeof ShareDialog>>('shareDialogRef');
const handleShare = (item: API.ResourceInfo): void => {

  shareDialogRef.value?.open(item);
  // linkUploadDialogVisible.value = true;
};
const props = defineProps({
  slsectFile: {
    type: Boolean,
    default: false,
  },
  fileSrc: {
    type: String,
    default: '',
  },
  show: {
    type: Boolean,
    default: false,
  },
});

const getMaterialList = async (isResetting?: boolean | undefined): Promise<void> => {
  if (loading.value) {
    return;
  }

  loading.value = true;

  if (isResetting) {
    query.page = 1;
  }
  const querydata = {
    ...query,
  };
  const res = await resourceSpace.getResourceList(querydata);

  console.log(res, 'res');
  // const res = await queryResourceList(querydata);
  // query.total = res.total;
  imgList.imgloadlist = [];
  const resFilterData = res.list.map((item: API.ResourceInfo) => {
    // const name_list = item.key.split('/');
    return {
      ...item,
      // src: `${baseUrl.value + '/api/resource/'}${item.rs_id}`,
      src: `${routeInterceptor.getBaseURL()}/resource/${item.rs_id}`,
      name: item.rs_name,
      isSelect: false,
      // uuid: uuidv4(),
    };
  });
  // const resFilterData = await Promise.all(
  //   res.list.map(async (item: any) => {
  //     // Check if the item has rs_type as image
  //     if (item.rs_type === 'image') {
  //       try {
  //         // Fetch the resource link for images
  //         const imageLink = await resourceSpace.getResoureLink(item.rs_id);
  //         console.log(imageLink, '55ss');

  //         return {
  //           ...item,
  //           name: item.rs_name,
  //           src: imageLink, // Use the fetched image link
  //           isSelect: false,
  //         };
  //       } catch (error) {
  //         console.error('Error fetching image link:', error);
  //         return {
  //           ...item,
  //           name: item.rs_name,
  //           src: '', // Empty src if failed to fetch
  //           isSelect: false,
  //         };
  //       }
  //     }

  //     // For non-image resources
  //     return {
  //       ...item,
  //       name: item.rs_name,
  //       isSelect: false,
  //     };
  //   })
  // );
  imgList.datalist = resFilterData;
  loading.value = false;

  // 手动触发布局更新
  nextTick(() => {
    masonry.value = new Masonry('.resource_list_box', {
      itemSelector: '.resource_list_box_item',
      gutter: 28,
      percentPosition: true,
      transitionDuration: '0.3s',
    });
  });
};

// 创建文件夹
const editAccountRef = ref();
const createDir = (): void => {
  editAccountRef.value.open('add', query.rs_path);
};
// 更新文件夹
const handleUpdate = (row: API.ResourceInfo): void => {
  editAccountRef.value.open('edit', row);
};
// 文件下载
// 文件大小格式化函数
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const handleDown = async (row: API.ResourceInfo): Promise<void> => {
  console.log('下载文件信息:', row);
  if (row.rs_type == 'directory') {
    ElMessage.error('暂不支持文件夹下载');
    return;
  }

  const fileName = row.rs_name || row.rs_id || 'download_file';

  // 初始化下载进度
  downloadProgress.value[row.rs_id] = {
    visible: true,
    fileName: fileName,
    progress: 0,
    loaded: 0,
    total: 0,
    speed: 0,
  };

  try {
    const startTime = Date.now();
    let lastLoaded = 0;
    let lastTime = startTime;
    const userStore = useUserStore();
    const token = userStore.getToken();

    // 使用 GET 直接下载原始文件，避免服务端额外打包导致体积增大
    const response = await fetch(`${routeInterceptor.getBaseURL()}/resource/${row.rs_id}`, {
      method: 'GET',
      headers: {
        Accept: 'application/octet-stream',
        Authorization: token,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const contentLength = response.headers.get('content-length');
    const total = contentLength ? parseInt(contentLength, 10) : row.rs_size || 0;
    downloadProgress.value[row.rs_id].total = total;

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('无法获取响应流');
    }

    const chunks: Uint8Array[] = [];
    let loaded = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      chunks.push(value);
      loaded += value.length;

      // 计算进度和速度
      const currentTime = Date.now();
      const progress = total > 0 ? Math.round((loaded / total) * 100) : 0;

      // 计算下载速度（每秒字节数）
      const timeDiff = currentTime - lastTime;
      if (timeDiff >= 500) {
        // 每500ms更新一次速度
        const loadedDiff = loaded - lastLoaded;
        const speed = Math.round((loadedDiff / timeDiff) * 1000); // bytes/second
        downloadProgress.value[row.rs_id].speed = speed;
        lastLoaded = loaded;
        lastTime = currentTime;
      }

      downloadProgress.value[row.rs_id].loaded = loaded;
      downloadProgress.value[row.rs_id].progress = progress;
    }

    // 合并所有chunks
    const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }

    // 创建blob并下载
    const blob = new Blob([result], {
      type: response.headers.get('content-type') || 'application/octet-stream',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(url);

    // 隐藏进度条
    setTimeout(() => {
      downloadProgress.value[row.rs_id].visible = false;
    }, 1000);

    ElMessage.success('下载成功');
  } catch (error) {
    console.error('下载失败:', error);
    downloadProgress.value[row.rs_id].visible = false;
    ElMessage.error('下载失败');
  }
};
const handleDelete = async (row: API.ResourceInfo): Promise<void> => {
  const isdel = await ElMessageBox.confirm('此操作将永久删除该文件, 是否继续?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      return true;
    })
    .catch(() => {
      return false;
    });
  if (!isdel) {
    return;
  }
  try {
    await resourceSpace.deleteResourceSpace({ ids: [row.rs_id] });
    ElMessage.success('删除成功');
    getMaterialList();
  } catch (error) {
    console.error('请求失败:', error);
  }
};
// 创建用户回调
const getCloseCallBack = (): void => {
  getMaterialList();
};
// 删除
const delobj = async (): Promise<void> => {
  const selectList = imgList.datalist.filter(item => item.isSelect);
  console.log(selectList);
  if (selectList.length == 0) {
    ElMessage.error('请选择要删除的文件');
    return;
  }
  const isdel = await ElMessageBox.confirm('此操作将永久删除该文件, 是否继续?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      return true;
    })
    .catch(() => {
      return false;
    });
  if (!isdel) {
    return;
  }
  try {
    await resourceSpace.deleteResourceSpace({ ids: selectList.map(item => item.rs_id) });
    ElMessage.success('删除成功');
    isSelect.value = false;
    getMaterialList();
  } catch (error) {
    console.error('请求失败:', error);
  }
};

const selectItem = (item: API.ResourceInfo & { isSelect?: boolean }): void => {
  if (!isSelect.value) {
    return;
  }
  item.isSelect = !item.isSelect;
  // console.log(item);
};
const splitPath = (path: string, depth?: number): string[] => {
  if (!path) return [];
  const parts = path.split('/').filter(Boolean);
  return depth ? parts.slice(0, depth) : parts;
};
// 双击卡片
const slsectfile = (item: API.ResourceInfo): void => {
  // if (!props.slsectFile) {
  //   return;
  // }
  console.log(item);

  if (item.rs_path) {
    const allDirs = item.rs_type == 'directory' ? splitPath(item.rs_path) : splitPath(item.rs_path).slice(0, -1);
    currentPath.value = allDirs;
    query.rs_path = '/' + allDirs.join('/') + '/';
    getMaterialList(true);
    console.log(query.rs_path);
  }

  // emit('slsectfile', './oss/' + item.key)
};
const imgload = async (): Promise<void> => {
  imgList.imgloadlist.push({} as API.ResourceInfo);
  console.log('加载图片');
  if (imgList.imgloadlist.length == imgList.datalist.length) {
    await nextTick();
    // isLoaded.value = false;
    // handleResize()
    console.log('图片加载完成');
    // setTimeout(() => {
    //   handleResize()
    // })
  }
};

// 文件上传
// const importCodeDialogRef = ref();
const streamUploadDialogRef = ref();
const handleKey = (): void => {
  // currentRow.value = row;
  // 使用流式上传对话框
  streamUploadDialogRef.value.open();
};

// 上传链接：后端导入链接
const linkUploadDialogVisible = ref(false);
const linkUploading = ref(false);
const linkUploadForm = reactive<{ urls: string[]; description: string }>({
  urls: [''],
  description: '',
});
const linkUploadProgress = ref<{ percent: number; loaded: number; total: number; phase: string }>({
  percent: 0,
  loaded: 0,
  total: 0,
  phase: '',
});

const handleLink = (): void => {
  linkUploadForm.urls = [''];
  linkUploadForm.description = '';
  linkUploadProgress.value = { percent: 0, loaded: 0, total: 0, phase: '' };
  linkUploadDialogVisible.value = true;
};

const addLinkUrlRow = (): void => {
  linkUploadForm.urls.push('');
};
const removeLinkUrlRow = (idx: number): void => {
  if (linkUploadForm.urls.length <= 1) return;
  linkUploadForm.urls.splice(idx, 1);
  if (linkUploadForm.urls.length === 0) linkUploadForm.urls = [''];
};

const submitLinkUpload = async (): Promise<void> => {
  const urls = (Array.isArray(linkUploadForm.urls) ? linkUploadForm.urls : [])
    .map(s => String(s || '').trim())
    .filter(Boolean);
  if (!urls.length) {
    ElMessage.warning('请输入链接');
    return;
  }
  const invalid = urls.find(u => !isValidHttpUrl(u));
  if (invalid) {
    ElMessage.warning(`链接格式不正确：${invalid}`);
    return;
  }
  if (linkUploading.value) return;
  try {
    linkUploading.value = true;
    linkUploadProgress.value = { percent: 30, loaded: 0, total: 0, phase: '导入中...' };

    const completeData = await resourceSpace.uploadLinkSse(
      {
        urls,
        path: query.rs_path,
        description: String(linkUploadForm.description || '').trim(),
      },
      {
        onEvent: evt => {
          if (evt?.type !== 'progress') return;
          const message = String(evt?.data?.message || '').trim();
          const p = Number(evt?.data?.progress);

          // message + 兜底进度映射（后端没给 progress 时）
          if (message) linkUploadProgress.value.phase = message;
          if (Number.isFinite(p)) {
            linkUploadProgress.value.percent = Math.max(0, Math.min(100, p));
          } else if (/正在下载/.test(message)) {
            linkUploadProgress.value.percent = Math.max(linkUploadProgress.value.percent, 45);
          } else if (/正在上传/.test(message)) {
            linkUploadProgress.value.percent = Math.max(linkUploadProgress.value.percent, 75);
          } else if (/导入成功/.test(message)) {
            linkUploadProgress.value.percent = Math.max(linkUploadProgress.value.percent, 100);
          } else {
            linkUploadProgress.value.percent = Math.max(linkUploadProgress.value.percent, 35);
          }
        },
      }
    );

    linkUploadProgress.value = { percent: 100, loaded: 0, total: 0, phase: '完成' };
    const success = Number(completeData?.success ?? 0);
    const failed = Number(completeData?.failed ?? 0);
    ElMessage.success(`导入完成：成功 ${success}，失败 ${failed}`);
    linkUploadDialogVisible.value = false;
    getMaterialList();
  } catch (error: any) {
    console.error('链接导入失败:', error);
    ElMessage.error(error?.message || '链接导入失败');
  } finally {
    linkUploading.value = false;
  }
};

// 支持进度监听的文件流上传函数
const uploadFileWithProgress = async (
  file: File,
  path: string,
  abortController?: AbortController,
  onProgress?: (loaded: number, total: number, speed: number) => void
): Promise<API.Response> => {
  const userStore = useUserStore();
  const startTime = Date.now();
  let lastLoaded = 0;
  let lastTime = startTime;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    // 监听上传进度
    xhr.upload.addEventListener('progress', event => {
      if (event.lengthComputable && onProgress) {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastTime;
        const loadedDiff = event.loaded - lastLoaded;
        const speed = timeDiff > 0 ? (loadedDiff / timeDiff) * 1000 : 0;

        onProgress(event.loaded, event.total, speed);

        lastLoaded = event.loaded;
        lastTime = currentTime;
      }
    });

    // 监听请求完成
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText);
          resolve(result as API.Response);
        } catch {
          resolve({ code: xhr.status, data: xhr.responseText } as API.Response);
        }
      } else {
        reject(new Error(`上传失败: ${xhr.status} ${xhr.statusText}`));
      }
    });

    // 监听请求错误
    xhr.addEventListener('error', () => {
      reject(new Error('网络错误'));
    });

    // 监听请求中止
    xhr.addEventListener('abort', () => {
      const error = new Error('上传已取消');
      error.name = 'AbortError';
      reject(error);
    });

    // 如果提供了AbortController，监听中止信号
    if (abortController) {
      abortController.signal.addEventListener('abort', () => {
        xhr.abort();
      });
    }

    // 设置请求
    const baseURL = routeInterceptor.getBaseURL();
    const uploadURL = `${baseURL}/resource-spaces/upload`;
    xhr.open('POST', uploadURL);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-Filename', encodeURIComponent(file.name));
    xhr.setRequestHeader('X-Filesize', String(file.size));
    xhr.setRequestHeader('X-Filepath', encodeURIComponent(path));
    xhr.setRequestHeader('Authorization', userStore.token);

    // 发送文件
    xhr.send(file);
  });
};

// 支持进度监听的FormData上传函数
const uploadFormDataWithProgress = async (
  formData: FormData,
  abortController?: AbortController,
  onProgress?: (_loaded: number, _total: number, _speed: number) => void
): Promise<API.Response> => {
  const userStore = useUserStore();
  const startTime = Date.now();
  let lastLoaded = 0;
  let lastTime = startTime;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    // 监听上传进度
    xhr.upload.addEventListener('progress', event => {
      if (event.lengthComputable && onProgress) {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastTime;
        const loadedDiff = event.loaded - lastLoaded;
        const speed = timeDiff > 0 ? (loadedDiff / timeDiff) * 1000 : 0;

        onProgress(event.loaded, event.total, speed);

        lastLoaded = event.loaded;
        lastTime = currentTime;
      }
    });

    // 监听请求完成
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText);
          resolve(result as API.Response);
        } catch {
          resolve({ code: xhr.status, data: xhr.responseText } as API.Response);
        }
      } else {
        reject(new Error(`上传失败: ${xhr.status} ${xhr.statusText}`));
      }
    });

    // 监听请求错误
    xhr.addEventListener('error', () => {
      reject(new Error('网络错误'));
    });

    // 监听请求中止
    xhr.addEventListener('abort', () => {
      const error = new Error('上传已取消');
      error.name = 'AbortError';
      reject(error);
    });

    // 如果提供了AbortController，监听中止信号
    if (abortController) {
      abortController.signal.addEventListener('abort', () => {
        xhr.abort();
      });
    }
    const baseURL = routeInterceptor.getBaseURL();
    // 设置请求
    xhr.open('POST', `${baseURL}/resource-spaces/upload`);
    xhr.setRequestHeader('Authorization', userStore.token);

    // 发送FormData
    xhr.send(formData);
  });
};
const importCodeSubmit = async (fileData: {
  stream: ReadableStream;
  fileName: string;
  fileType: string;
  fileSize: number;
  abortController?: AbortController;
  onProgress?: (_loaded: number, _total: number, _speed: number) => void;
}): Promise<void> => {
  try {
    // 判断文件大小，大于50M使用文件流，否则使用FormData
    const fileSizeLimit = 50 * 1024 * 1024; // 50MB

    if (fileData.fileSize > fileSizeLimit) {
      // // 大文件使用文件流上传
      // console.log('使用文件流上传大文件');

      // const headers = {
      //   // 'Content-Type': 'application/octet-stream',
      //   'Content-Type': fileData.fileType,
      //   'Content-Disposition': `attachment; filename="${encodeURIComponent(fileData.fileName)}"`,
      //   'X-Filepath': encodeURIComponent(query.rs_path),
      //   'X-Filename': encodeURIComponent(fileData.fileName),
      //   'X-Filesize': fileData.fileSize.toString(),
      //   'X-Mimetype': fileData.fileType,
      // };

      // await resourceSpace.fileUpload(fileData.stream, headers);
      // ElMessage.success('文件上传成功');
      // streamUploadDialogRef.value.close();

      // 将ReadableStream转换为File对象
      const reader = fileData.stream.getReader();
      const chunks: BlobPart[] = [];
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          // 复制一份，确保底层为 ArrayBuffer（避免 SharedArrayBuffer 类型不兼容）
          chunks.push(new Uint8Array(value));
        }
      }

      const blob = new Blob(chunks, { type: fileData.fileType });
      const file = new File([blob], fileData.fileName, { type: fileData.fileType });

      // 使用新的流式上传API，支持进度监听
      try {
        const result = await uploadFileWithProgress(file, query.rs_path, fileData.abortController, fileData.onProgress);
        console.log(`上传成功：${JSON.stringify(result, null, 2)}`);
      } catch (err) {
        console.error('上传失败:', err);
        throw err;
      }
      ElMessage.success('文件上传成功');
      streamUploadDialogRef.value.close();
    } else {
      // 小文件使用FormData上传
      console.log('使用FormData上传小文件');

      // 将ReadableStream转换为File对象
      const reader = fileData.stream.getReader();
      const chunks: BlobPart[] = [];
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          // 复制一份，确保底层为 ArrayBuffer（避免 SharedArrayBuffer 类型不兼容）
          chunks.push(new Uint8Array(value));
        }
      }

      const blob = new Blob(chunks, { type: fileData.fileType });
      const file = new File([blob], fileData.fileName, { type: fileData.fileType });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('path', query.rs_path);

      await uploadFormDataWithProgress(formData, fileData.abortController, fileData.onProgress);
      ElMessage.success('文件上传成功');
      streamUploadDialogRef.value.close();
    }

    getMaterialList();
  } catch (error: unknown) {
    const err = error as any;
    // 如果是用户取消的请求，不显示错误消息
    if (err?.name === 'AbortError') {
      return;
    }

    if (err?.code === 400 && err?.message === 'Invalid file path') {
      ElMessage.error('文件路径格式无效，请确保路径格式正确');
    } else {
      ElMessage.error('文件上传失败');
    }
  }
};

// 处理上传取消
const handleUploadCancel = (): void => {
  ElMessage.info('文件上传已取消');
};

// 处理上传进度
const handleUploadProgress = (loaded: number, total: number, speed: number): void => {
  // 将进度信息传递给上传对话框组件
  if (streamUploadDialogRef.value) {
    streamUploadDialogRef.value.updateProgress(loaded, total, speed);
  }
};
/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('已复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('已复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

onMounted(async () => {
  await getMaterialList();
  masonry.value = new Masonry('.resource_list_box', {
    itemSelector: '.resource_list_box_item',
    // columnWidth: 200,
    gutter: 28,
    percentPosition: true,
    transitionDuration: '1s',
  });
});

watch(
  () => props.show,
  val => {
    if (val) {
      getMaterialList();
    } else {
      backDir.value = [''];
    }
  }
);

// Deep Link 监听：打印 GitLab OAuth code
function handleDeepLink(payload: DeepLinkPayload): void {
  if (payload.path === 'oauth/gitlab') {
    const code = payload.query?.code || '';
    if (code) {
      console.log('[GitLab OAuth] code:', code);

      // 仅考虑 Electron 环境：组装参数并请求令牌
      const APP_ID = projectLinkForm.clientId.trim();
      const REDIRECT_URI = 'fastops://oauth/gitlab';
      // const CODE_VERIFIER = 'CODE_VERIFIER';

      const paramsObj: OAuthTokenRequestParams = {
        client_id: APP_ID,
        code,
        grant_type: 'authorization_code',
        redirect_uri: REDIRECT_URI,
        // code_verifier: CODE_VERIFIER,
        // client_secret: 'gloas-47601f51dfc0c4a9defad0d4006c9351bbf0a159b068b8542d9c7212eae3fd61',
      };

      const parameters = toFormUrlEncoded(paramsObj as unknown as Record<string, string | number | boolean>);

      // 使用通用请求客户端发起 POST 请求，并打印结果
      // 动态使用用户输入的 GitLab 地址
      const base = projectLinkForm.gitlabUrl.trim().replace(/\/+$/, '');
      const tokenUrl = `${base}/oauth/token`;
      (request as any)
        .post(tokenUrl, parameters, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            token: '',
          },
          // 包装外部OAuth响应为通用格式，避免全局拦截器误判失败
          transformResponse: [
            data => {
              try {
                const parsed = typeof data === 'string' ? JSON.parse(data) : data;
                return { code: 200, data: parsed };
              } catch {
                return { code: 200, data } as { code: number; data: unknown };
              }
            },
          ],
        })
        .then((data: OAuthTokenResponse) => {
          const baseSaved = projectLinkForm.gitlabUrl.trim().replace(/\/+$/, '');
          const created = data.created_at ?? Math.floor(Date.now() / 1000);
          const stored: OAuthStoredToken = {
            base_url: baseSaved,
            client_id: APP_ID,
            access_token: data.access_token,
            token_type: data.token_type,
            expires_in: data.expires_in,
            created_at: created,
            expires_at: (created + data.expires_in) * 1000,
            refresh_token: data.refresh_token,
            scope: data.scope,
          };
          saveRememberedForm<OAuthStoredToken & Record<string, unknown>>(PROJECT_LINK_TOKEN_KEY, true, stored as any);
          oauthAccessToken.value = data.access_token;
          gitlabBaseUrl.value = baseSaved;
          if (projectLinkForm.importMode === 'repo') {
            // repo 模式：重新打开弹窗并开始 SSE 导入
            projectLinkDialogVisible.value = true;
            startRepoImport(data.access_token);
          } else {
            showProjectPicker.value = true;
          }
        })
        .catch((err: unknown) => {
          console.warn('[GitLab OAuth] token request failed:', err);
        });
    }
  }
}
const handleClickProject = (row: any) => {
  if (row.metadata && row.metadata.project_id) {
    try {
      windowManagerStore.openDetailWindow({
        windowId: `project-create-${row.metadata.project_id}`,
        title: `${row.project_name}-修改项目`,
        component: 'project-create',
        params: {
          id: row.metadata.project_id,
          isProject: true,
        },
      });
    } catch (error) {
      console.error('打开详情窗口异常:', error);
      ElMessage.error('打开详情窗口异常');
    }
  }
};

const onDeepLinkEvent = (e: Event) =>
  handleDeepLink((e as CustomEvent<DeepLinkPayload>).detail);

onMounted(() => {
  window.addEventListener('fastops:deeplink', onDeepLinkEvent);
  if (window.__DEEPLINK_LAST__) {
    handleDeepLink(window.__DEEPLINK_LAST__);
    window.__DEEPLINK_LAST__ = undefined;
  }
});

onUnmounted(() => {
  window.removeEventListener('fastops:deeplink', onDeepLinkEvent);
});

// 接收项目选择弹窗同步完成事件，仅关闭弹窗并刷新当前页面
const handleSyncFromPicker = (): void => {
  // showProjectPicker.value = false;
  getMaterialList(true);
};
</script>
<style lang="scss" scoped>
.repo-progress-block {
  width: 100%;
  .repo-progress-msg {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    word-break: break-all;
    margin-top: 4px;
  }
}

.resource_header {
  height: 100px;
  margin-bottom: 20px;

  .resource_query {
    margin-bottom: 20px;
  }
}

.masonry_img_list {
  height: calc(100% - 100px);
  overflow-y: auto;
  overflow-x: hidden;
}

.resource_list_box {
  .select_box {
    margin: 0 !important;
    border: 3px solid #409eff;
    border-radius: 4px;
  }

  .select_box_select {
    // border: 3px solid #03bf8a;
    border: 3px solid red;
    border-radius: 4px;
  }

  .resource_list_box_item {
    // width: 240px;
    width: 318px;
    margin-bottom: 20px;
    .resource_card {
      // min-height: 280px;
      // min-height: 310px;
      background-color: #f4f3f3;

      > div {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }

      :deep(.el-card__body) {
        --el-card-padding: 0;
      }
      .resource-card {
        position: relative;
        min-height: 160px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .resource-img {
        height: 120px;
      }
      .resource-time {
        position: absolute;
        top: 0;
        left: 0;
        padding: 2px 8px;
        font-size: 12px;
        color: #666;
        z-index: 2;
        pointer-events: none;
      }
      .resource-meta {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        justify-content: right;
        align-items: center;
        padding: 2px 8px;
        font-size: 12px;
        color: #666;
        pointer-events: none;
      }
      .resource-meta.meta-interactive {
        pointer-events: auto;
      }
      .resource-name-box {
        background-color: #fff;
        align-items: flex-end;
      }
    }

    // transition: transform 1s ease;
    // .image {
    //   width: 100%;
    //   margin: 0 auto;
    //   display: block;
    // }

    .image-title {
      text-align: center;
      padding-bottom: 15px;
    }

    .card-top {
      margin-top: 10px;
      margin-right: 10px;
      display: flex;
      justify-content: space-between;
      &-sel {
        margin-left: 10px;
      }
    }

    .resource-path-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      line-height: 1.4;
      margin-top: 8px;
      font-size: 12px;
      color: #666;
      cursor: default;
    }
    .resourc-name-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      cursor: default;
      margin-top: 8px;
      display: inline-block;
      max-width: 100%;
    }
  }
}

.search-box {
  display: flex;
  justify-content: space-between;

  &-title {
    line-height: 32px;
  }

  &-inp {
    margin: 0 15px;
  }
}

// 下载进度覆盖层样式
.download-progress-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  z-index: 10;

  .download-info {
    color: white;
    text-align: center;
    padding: 10px;
    width: 90%;

    .progress-text {
      font-size: 12px;
      margin-bottom: 8px;
      word-break: break-all;
    }
  }
}

.path-navigator {
  // padding: 8px 0;

  :deep(.el-breadcrumb) {
    font-size: 14px;

    .el-breadcrumb__item {
      .el-breadcrumb__inner {
        color: #606266;
        cursor: pointer;

        &:hover {
          color: #409eff;
        }
      }
    }
  }

  .path-text {
    font-size: 13px;
    line-height: 14px;
    transform: translateY(1.5px);
    display: inline-block;
    max-width: 17ch;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }
}
.meta-left {
  cursor: pointer;
  font-weight: 600;
  color: #0dc022;
}
</style>
