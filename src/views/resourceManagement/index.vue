<template>
  <!-- v-loading="isLoaded" -->
  <div style="height: 100%" v-loading="loading">
    <div class="resource_header">
      <el-row class="resource_query" :gutter="20">
        <el-col :span="8">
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
                <span @click="handlePathClick(index)">{{ path }}</span>
              </el-breadcrumb-item>
            </el-breadcrumb>
          </div>
        </el-col>
        <el-col :span="8"></el-col>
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
        <div class="resource_list_box_item" v-for="item in imgList?.datalist" :key="item">
          <el-card
            shadow="hover"
            :class="isSelect ? (item.isSelect ? 'select_box_select' : 'select_box') : ''"
            :key="item.Key"
            :body-style="{ padding: '10px' }"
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
                <div>
                  <el-dropdown>
                    <img @click.stop style="width: 25px; cursor: pointer" :src="resource_drop" alt="" />
                    <!-- <el-button text>
                      <el-icon></el-icon>
                    </el-button> -->
                    <template #dropdown>
                      <el-dropdown-menu>
                        <!-- <el-dropdown-item command="detail">详情</el-dropdown-item> -->
                        <el-dropdown-item @click="handleDown(item)">下载</el-dropdown-item>
                        <el-dropdown-item @click="handleUpdate(item)">重命名</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </div>
              <div>{{ item.rs_path }}</div>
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
                <el-image
                  :key="item.rs_id"
                  :preview-src-list="[item.src]"
                  :src="item.src"
                  class="image"
                  @error="imgload"
                  @load="imgload"
                  style="width: 220px; height: 220px"
                  fit="fill"
                />
                <div style="padding: 14px; text-align: center">
                  <span>{{ item.name }}</span>
                </div>
              </div>

              <div v-else-if="item.rs_type == 'directory'" @dblclick="slsectfile(item)">
                <!-- :src="item.rs_type == 'directory' ? fileImg_1 : fileImg_2" -->

                <el-image
                  :key="item.rs_id"
                  :preview-src-list="[item.src]"
                  :src="getFileTypeIcon(item.rs_type)"
                  class="image"
                  @error="imgload"
                  @load="imgload"
                  style="width: 220px; height: 220px; pointer-events: none; user-select: none"
                />

                <el-tooltip placement="top" effect="light" :content="item.rs_description">
                  <div style="padding: 14px; text-align: center; cursor: pointer">
                    <span>{{ item.name }}</span>
                  </div>
                </el-tooltip>
              </div>
              <div v-else>
                <el-image
                  :key="item.rs_id"
                  :preview-src-list="[item.src]"
                  :src="getFileTypeIcon(item.rs_type)"
                  class="image"
                  @error="imgload"
                  @load="imgload"
                  style="width: 220px; height: 220px; pointer-events: none; user-select: none"
                />
                <div style="padding: 14px; text-align: center">
                  <span>{{ item.name }}</span>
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
  <streamUploadDialog ref="streamUploadDialogRef" @submit="importCodeSubmit" @cancel="handleUploadCancel" />

  <AddResource ref="editAccountRef" @close="getCloseCallBack"></AddResource>
</template>
<script lang="ts" setup>
import { ref, reactive, onMounted, computed, watch, nextTick, defineProps } from 'vue';
import Masonry from 'masonry-layout';
import { Select } from '@element-plus/icons-vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import fileImg_1 from '@/assets/img/fileImg_1.png';
import fileImg_2 from '@/assets/img/fileImg_2.png';
import resource_home from '@/assets/img/resource_home.png';
import resource_drop from '@/assets/img/resource_drop.png';
import { resourceSpace } from '@/api/internal';
import AddResource from './addResource.vue';
// import importCodeDialog from '@/components/importCodeDialog/index.vue';
import streamUploadDialog from '@/components/streamUploadDialog/index.vue';
import img_ini from '@/assets/img/resource/ini.svg';
import img_sh from '@/assets/img/resource/sh.svg';
import img_shell from '@/assets/img/resource/shell.svg';
import img_txt from '@/assets/img/resource/txt.svg';
import img_yaml from '@/assets/img/resource/yaml.svg';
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
const toggleSelect = () => {
  isSelected.value = !isSelected.value;
  if (imgList.datalist && imgList.datalist.length > 0) {
    imgList.datalist.forEach(item => {
      item.isSelect = isSelected.value;
    });
  }
};
const selectedCount = computed(() => {
  if (!imgList.datalist) return 0;
  return imgList.datalist.filter((item: any) => item.isSelect).length;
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

// 路径
const currentPath = ref<string[]>([]);
const handlePath = () => {
  query.rs_path = '/';
  currentPath.value = [];
  getMaterialList(true);
};
const handlePathClick = (index: number) => {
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
  datalist: any[];
  imgloadlist: any[];
}
const imgList: ImgList = reactive({
  datalist: [],
  imgloadlist: [],
});

// const baseUrl = ref(import.meta.env.VITE_API_BASE_URL);
// const upfiles = ref<any>([]);
// const fileType = ref([]);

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

const getMaterialList = async (isResetting?: boolean | undefined) => {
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
  // const res: any = {
  //   list: [
  //     {
  //       create_time: '2025-04-24T15:03:23.639Z',
  //       update_time: '2025-04-24T15:03:23.639Z',
  //       resource_id: 280,
  //       key: '6666/',
  //       size: 0,
  //       type: 'dir',
  //     },
  //     {
  //       create_time: '2025-03-29T18:34:23.800Z',
  //       update_time: '2025-03-29T18:34:23.800Z',
  //       resource_id: 89,
  //       key: 'qweq/',
  //       size: 0,
  //       type: 'dir',
  //     },
  //     {
  //       create_time: '2025-03-29T18:34:02.383Z',
  //       update_time: '2025-03-29T18:34:02.383Z',
  //       resource_id: 87,
  //       key: 's3123/',
  //       size: 0,
  //       type: 'dir',
  //     },
  //     {
  //       create_time: '2025-03-29T18:34:02.279Z',
  //       update_time: '2025-03-29T18:34:02.279Z',
  //       resource_id: 86,
  //       key: '123/',
  //       size: 0,
  //       type: 'dir',
  //     },
  //     {
  //       create_time: '2025-03-29T18:22:42.464Z',
  //       update_time: '2025-03-29T18:22:42.464Z',
  //       resource_id: 81,
  //       key: 's3/',
  //       size: 0,
  //       type: 'dir',
  //     },
  //   ],
  //   total: 5,
  //   pageSize: 30,
  //   page: 1,
  // };
  // isLoaded.value = true;
  const res = await resourceSpace.getResourceList(querydata);

  console.log(res, 'res');
  // const res = await queryResourceList(querydata);
  // query.total = res.total;
  imgList.imgloadlist = [];
  const resFilterData = res.list.map((item: any) => {
    // const name_list = item.key.split('/');
    return {
      ...item,
      // src: `${baseUrl.value + '/api/resource/'}${item.rs_id}`,
      src: `/api/resource/${item.rs_id}`,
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
const createDir = () => {
  editAccountRef.value.open('add', query.rs_path);
};
// 更新文件夹
const handleUpdate = (row: any) => {
  editAccountRef.value.open('edit', row);
};
// 文件下载
const handleDown = async (row: any) => {
  console.log(row);
  if (row.rs_type == 'directory') {
    ElMessage.error('暂不支持文件夹下载');
    return;
  }
  try {
    // await resourceSpace.fileDownload(row.rs_id);
    const response = await resourceSpace.fileDownload(row.rs_id);
    const url = window.URL.createObjectURL(response);
    const link = document.createElement('a');
    link.href = url;
    link.download = row.rs_id;
    link.click();
    window.URL.revokeObjectURL(url);

    ElMessage.success('下载成功');
  } catch (error) {
    console.error('请求失败:', error);
  }
};
// 创建用户回调
const getCloseCallBack = () => {
  getMaterialList();
};
// 删除
const delobj = async () => {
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

const selectItem = (item: { isSelect: boolean }) => {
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
const slsectfile = (item: any) => {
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
const imgload = async () => {
  imgList.imgloadlist.push(1);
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
const handleKey = () => {
  // currentRow.value = row;
  // 使用流式上传对话框
  streamUploadDialogRef.value.open();
};
const importCodeSubmit = async (fileData: {
  stream: ReadableStream;
  fileName: string;
  fileType: string;
  fileSize: number;
  abortController?: AbortController;
}) => {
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
      const chunks = [];
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          chunks.push(value);
        }
      }

      const blob = new Blob(chunks, { type: fileData.fileType });
      const file = new File([blob], fileData.fileName, { type: fileData.fileType });

      // 使用新的流式上传API
      try {
        const result = await resourceSpace.fileStreamUpload(file, query.rs_path, fileData.abortController);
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
      const chunks = [];
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          chunks.push(value);
        }
      }

      const blob = new Blob(chunks, { type: fileData.fileType });
      const file = new File([blob], fileData.fileName, { type: fileData.fileType });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('path', query.rs_path);

      await resourceSpace.fileUpload(formData, undefined, fileData.abortController);
      ElMessage.success('文件上传成功');
      streamUploadDialogRef.value.close();
    }

    getMaterialList();
  } catch (error: any) {
    // 如果是用户取消的请求，不显示错误消息
    if (error.name === 'AbortError') {
      return;
    }
    
    if (error.code === 400 && error.message === 'Invalid file path') {
      ElMessage.error('文件路径格式无效，请确保路径格式正确');
    } else {
      ElMessage.error('文件上传失败');
    }
  }
};

// 处理上传错误
const handleUploadError = (error: any) => {
  if (error.code === 400 && error.message === 'Invalid file path') {
    ElMessage.error('文件路径格式无效，请确保路径格式正确');
  } else {
    ElMessage.error('文件上传失败');
  }
};

// 处理上传取消
const handleUploadCancel = () => {
  ElMessage.info('文件上传已取消');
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
</script>
<style lang="scss" scoped>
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
    width: 240px;
    margin-bottom: 20px;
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
      display: flex;
      justify-content: space-between;
      // &-sel {
      //   margin-top: 5px;
      // }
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
.path-navigator {
  padding: 8px 0;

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
}
</style>
