<template>
  <div v-loading="isLoaded" style="height: 100%">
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
                style="font-size: 16px; line-height: 18px"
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
              <el-input v-model="query.rs_name" placeholder="请输入文件名称"> </el-input>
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
            <el-button type="primary" v-else @click="isSelect = false">取消</el-button>
            <el-button type="primary" v-if="isSelect" @click="delobj">删除</el-button>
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
      <div class="resource_list_box" @dragover.prevent @drop.prevent="onDrop">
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
              <div @dblclick="slsectfile(item)">
                <el-image
                  :key="item.uuid"
                  :preview-src-list="[item.src]"
                  :src="item.rs_type == 'directory' ? fileImg_1 : fileImg_2"
                  class="image"
                  @error="imgload"
                  @load="imgload"
                  style="pointer-events: none; user-select: none"
                />
                <div style="padding: 14px; text-align: center">
                  <span>{{ item.name }}</span>
                  <!-- <div class="bottom clearfix">
                    <br />
                    <el-button link @click="removeFile(item)" class="button" type="primary">删除</el-button>
                  </div> -->
                </div>
              </div>
              <!-- <div
                v-else-if="item.rs_type == 'dir'"
                @dblclick="(query.dir ? backDir.push(query.dir) : '', (query.dir = item.key), getMaterialList())"
              >
                <el-image class="image" :key="item.uuid" :src="fileImg" @error="imgload" @load="imgload" alt="" />
                <div class="image-title">
                  <span>{{ item.name }}</span>
                </div>
              </div>
              <div v-else @dblclick="slsectfile(item)">
                <el-image class="image" :key="item.uuid" :src="fileImg2" @error="imgload" @load="imgload" alt="" />
                <div class="image-title">
                  <span>{{ item.name }}</span>
                </div>
              </div> -->
            </div>
          </el-card>
        </div>
      </div>
    </div>
  </div>

  <!-- 上传文件 -->
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />

  <AddResource ref="editAccountRef" @close="getCloseCallBack"></AddResource>
</template>
<script lang="ts" setup>
import {
  ref,
  reactive,
  onMounted,
  onBeforeUnmount,
  computed,
  watch,
  nextTick,
  defineProps,
  defineEmits,
  defineComponent,
} from 'vue';
import Masonry from 'masonry-layout';
import { Select, MoreFilled } from '@element-plus/icons-vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import fileImg_1 from '@/assets/img/fileImg_1.png';
import fileImg_2 from '@/assets/img/fileImg_2.png';
import resource_home from '@/assets/img/resource_home.png';
import resource_drop from '@/assets/img/resource_drop.png';
import { resourceSpace } from '@/api/internal';
import AddResource from './addResource.vue';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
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
const show_upload = ref(false);
interface ImgList {
  datalist: any[];
  imgloadlist: any[];
}
const imgList: ImgList = reactive({
  datalist: [],
  imgloadlist: [],
});

const baseUrl = ref('');
const upfiles = ref<any>([]);
const fileType = ref([]);
const uploadHeaders = reactive({
  // Authorization: configStore.token
});
const uploadData = reactive({
  dir: '',
  keepOriginName: false,
});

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

const handleSizeChange = (val: number) => {
  query.pageSize = val;
  getMaterialList(true);
};

const handleCurrentChange = (val: number) => {
  query.page = val;
  getMaterialList();
};

const upbackDir = () => {
  // query.dir = backDir.value[backDir.value.length - 1]
  // if (backDir.value.length != 1) {
  //   backDir.value.pop()
  // }
  // getMaterialList(true)
};
const getInitData = async () => {
  // const { list: config } = await getSystemConfig({ page: 1, pageSize: 9999 })
  // baseUrl.value = config.find((item: any) => item.name == '管理端资源baseUrl')?.config || ''
  // fileType.value = (config.find((item: any) => item.name == '管理端上传资源类型')?.config || []).map((type: string) => `.${type}`)
};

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

  const res = await resourceSpace.getResourceList(querydata);
  console.log(res, 'res');
  // const res = await queryResourceList(querydata);
  // query.total = res.total;
  imgList.imgloadlist = [];
  const resFilterData = res.list.map((item: any) => {
    // const name_list = item.key.split('/');
    return {
      ...item,
      src: `${baseUrl.value ? baseUrl.value : `http://s2.gnip.vip:29350/static/oss/`}${item.key}`,
      // name: item.type == 'dir' ? name_list[name_list.length - 2] : name_list.pop(),
      name: item.rs_name,
      isSelect: false,
      // uuid: uuidv4(),
    };
  });
  imgList.datalist = resFilterData;
  console.log(imgList.datalist, '55');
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

  // try {
  //   isLoaded.value = true;
  //   // const token = configStore.token
  //   // const res = await queryResourceList(querydata)

  //   // query.total = res.total;
  //   imgList.imgloadlist = [];
  //   // const resFilterData = await Promise.all(res.list.map(async (item: { key: string; type: string; }) => {
  //   //   const name_list = item.key.split('/');
  //   //   let base64Src = ''
  //   //   if (item.type === 'image') {
  //   //     base64Src = await fetchImageAsBase64(`${import.meta.env.MODE === 'development' ? '' : 'http://s2.gnip.vip:29350'}/api/admin/oss/${item.key}`, token);
  //   //   }
  //   //   return {
  //   //     ...item,
  //   //     base64Src,
  //   //     name: item.type == 'dir' ? name_list[name_list.length - 2] : name_list.pop(),
  //   //     isSelect: false,
  //   //     uuid: uuidv4()
  //   //   };
  //   // }));

  //   const resFilterData = res.list.map((item: { key: string; type: string }) => {
  //     const name_list = item.key.split('/');
  //     return {
  //       ...item,
  //       src: `${baseUrl.value ? baseUrl.value : `http://s2.gnip.vip:29350/static/oss/`}${item.key}`,
  //       name: item.type == 'dir' ? name_list[name_list.length - 2] : name_list.pop(),
  //       isSelect: false,
  //       // uuid: uuidv4(),
  //     };
  //   });

  //   if (res.list.length == 0) {
  //     isLoaded.value = false;
  //   }
  //   imgList.datalist = resFilterData;
  //   loading.value = false;
  // } catch (error) {
  //   console.error('请求失败:', error);
  // } finally {
  //   // 手动触发布局更新
  //   nextTick(() => {
  //     masonry.value.layout();
  //   });
  // }
};

// 创建文件夹
const editAccountRef = ref();
const createDir = () => {
  editAccountRef.value.open('add', query.rs_path);
  // ElMessageBox.prompt('请输入文件夹名称', '提示', {
  //   confirmButtonText: '确定',
  //   cancelButtonText: '取消',
  // })
  //   .then(({ value }) => {
  //     console.log(value);
  //     // editDir({ dir: query.dir + value + '/' }).then(res => {
  //     //   console.log(res)
  //     //   getMaterialList()
  //     // })
  //   })
  //   .catch(() => {
  //     ElMessage({
  //       type: 'info',
  //       message: '取消输入',
  //     });
  //   });
};
// 更新文件夹
const handleUpdate = (row: any) => {
  editAccountRef.value.open('edit', row);
};
// 文件下载
const handleDown = async (row: any) => {
  console.log(row);
  try {
    await resourceSpace.fileDownload(row.rs_id);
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
    getMaterialList();
  } catch (error) {
    console.error('请求失败:', error);
  }
};

const onDrop = (e: { dataTransfer: { files: any } }) => {
  // const files = e.dataTransfer.files
  // console.log(files)
  // const filesArr = Array.prototype.slice.call(files)
  // upfiles.value = filesArr.map(item => {
  //   const uid = new Date().getTime()
  //   item.uid = uid
  //   return {
  //     name: item.name,
  //     size: item.size,
  //     url: URL.createObjectURL(item),
  //     percentage: 0,
  //     status: 'ready',
  //     raw: item,
  //     uid
  //   }
  // })
  // show_upload.value = true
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

const removeFile = async (item: any) => {
  // await deleteMaterial(item)
  getMaterialList();
};

const handleClose = (done: () => void) => {
  upfiles.value = [];
  getMaterialList(true);
  done();
};
const handlePreview = (file: any) => {
  console.log(file);
};

// 添加以下变量
const uploadingFiles = ref(0);
const uploadedFiles = ref(0);

// 修改上传成功处理函数
const handleSuccess = (response: any, file: any) => {
  uploadedFiles.value++;
  if (response.code == 500) {
    ElMessage.error(response.msg);
    return;
  }

  // 所有文件上传完成
  if (uploadedFiles.value === uploadingFiles.value) {
    ElMessage.success('所有文件上传完成');
    handleClose(() => {
      show_upload.value = false;
    });
    uploadedFiles.value = 0;
    uploadingFiles.value = 0;
  }
};

// 添加文件改变事件处理
const handleChange = (file: any, fileList: any[]) => {
  uploadingFiles.value = fileList.length;
};

//上传之前
const handleBeforeUpload = (file: any) => {
  console.log(file, fileType.value, 'file');
  const allowedTypes = fileType.value as string[];
  const fileExtension = '.' + file.name.split('.').pop();
  const isAllowedExtension = allowedTypes.includes(fileExtension);
  if (!isAllowedExtension) {
    ElMessage.error(`只能上传${allowedTypes.join(',')} 文件!`);
    return false;
  }
  return true;
};

// 文件上传
const importCodeDialogRef = ref();
const handleKey = () => {
  // currentRow.value = row;
  importCodeDialogRef.value.open();
};
const importCodeSubmit = async (formData: FormData) => {
  // await uploadSecretKeyManagement(formData);
  formData.append('path', query.rs_path);
  try {
    await resourceSpace.fileUpload(formData);
    ElMessage.success('文件上传成功');
    importCodeDialogRef.value.close();
    getMaterialList();
  } catch (error: any) {
    if (error.code === 400 && error.message === 'Invalid file path') {
      ElMessage.error('文件路径格式无效，请确保路径格式正确');
    } else {
      ElMessage.error('文件上传失败');
    }
  }
};

onMounted(async () => {
  await getInitData();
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
    border: 3px solid #03bf8a;
    border-radius: 4px;
  }

  .resource_list_box_item {
    width: 240px;
    margin-bottom: 20px;
    // transition: transform 1s ease;
    .image {
      padding-left: 10px;
    }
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
