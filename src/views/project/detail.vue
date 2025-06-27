<template>
    <el-drawer v-model="drawer" title="添加模板" size="80%">
        <template #header>
            <div>
                <span>项目详情</span>
            </div>
        </template>
        <div class="table-warp">
            <div class="tabel-top">
                <el-row style="height: 100%;">
                    <el-col :span="12" v-loading="loadingButtion">
                        <p>按钮列表</p>
                        <el-form-item label="目标服务器" prop="hosts">
                            <!-- <el-input v-model="projectData.hosts" placeholder="请输入配置名称" style="width: 20rem" clearable /> -->
                            <el-select v-model="hostId" placeholder="请选择关联服务器" style="width: 20rem" clearable>
                                <el-option v-for="item in projectHostList" :key="item.id" :label="item.name"
                                    :value="item.id" />
                            </el-select>
                        </el-form-item>
                        <el-button :loading="loadingButtion === item.id" size="large" type="primary"
                            style="margin-bottom: 8px;" plain v-for="item in buttonList"
                            @click="handleButtonClick(item)">
                            {{ item.name }}
                        </el-button>
                    </el-col>
                    <el-col :span="12" style="border-left: 1px solid #eee;padding-left: 20px;">
                        <p>文件列表</p>
                        <el-form>
                            <el-form-item>
                                <el-button size="small" type="primary" @click="uploadFile()">上传</el-button>
                            </el-form-item>
                        </el-form>
                        <el-table :data="fileList" border style="width: 100%;">
                            <el-table-column label="文件名" prop="name" />
                            <el-table-column label="path" prop="path" />
                            <el-table-column label="操作" prop="path">
                                <template #default="{ row }">
                                    <el-button type="danger" size="small" @click="handleDeleteFile(row)">删除</el-button>
                                </template>
                            </el-table-column>
                        </el-table>
                    </el-col>
                </el-row>
            </div>
            <div class="tabel-bottom">
                <el-card>
                    <template #header>
                        <div class="header-flex">
                            <div>
                                <el-tag v-if="currentButton.name">{{ currentButton.name }} </el-tag>日志
                            </div>
                            <el-button type="primary" size="small" @click="handleRefesh">刷新</el-button>
                        </div>
                    </template>
                    <el-table :data="logList" v-loading="loading" height="440px">
                        <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
                        <el-table-column prop="id" label="ID" fixed="left">
                            <template #default="{ row }">
                                <el-tag type="primary">{{ row.id }}</el-tag>
                            </template>
                        </el-table-column>
                        <el-table-column prop="cmd" label="cmd"></el-table-column>
                        <el-table-column prop="start_time" label="开始时间">
                            <template #default="{ row }">
                                {{ formatTime(row.start_time) }}
                            </template>
                        </el-table-column>
                        <el-table-column prop="end_time" label="结束时间">
                            <template #default="{ row }">
                                {{ formatTime(row.end_time) }}
                            </template>
                        </el-table-column>
                        <el-table-column label="操作" :width="100" fixed="right">
                            <template #default="{ row }">
                                <el-button type="primary" plain size="small" @click="handleDetail(row)">详情</el-button>
                            </template>
                        </el-table-column>
                    </el-table>
                    <!-- 分页器 -->
                    <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page"
                        v-model:page-size="query.size" :total="query.total" background
                        layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]"
                        @change="getLogList" />
                </el-card>
            </div>
        </div>
    </el-drawer>

    <el-dialog v-model="dialogVisible" title="按钮执行日志">
        <template #header>

            <el-tag>{{ currentButton.name }} </el-tag> 按钮执行日志详情

        </template>
        <el-descriptions :column="1" :border="true" label-width="100px">
            <el-descriptions-item label="cmd">
                {{ rowDetail.cmd || '' }}
            </el-descriptions-item>
            <el-descriptions-item label="开始时间">
                {{ formatTime(rowDetail.start_time) }}
            </el-descriptions-item>
            <el-descriptions-item label="结束时间">
                {{ formatTime(rowDetail.end_time) }}
            </el-descriptions-item>
            <el-descriptions-item label="更新时间">
                {{ formatTime(rowDetail.update_time) }}
            </el-descriptions-item>
            <el-descriptions-item label="errout">
                {{ rowDetail.errout }}
            </el-descriptions-item>
            <el-descriptions-item label="stdout">
                <pre style="width: 100%">

                {{ rowDetail.stdout }}
            </pre>
            </el-descriptions-item>
        </el-descriptions>
    </el-dialog>
    <!-- 上传弹窗 -->
    <UploadDialog v-model="uploadDialogVisible" :related-id="currentUploadId" @success="handleUploadSuccess"
        @error="handleUploadError" />
</template>
<script setup lang="ts">
import { deleteProjectFile, getCommandDetail, getCommandLogs, getProject, getProjectFileList, getServerList, runProject } from '@/api';
import { dayjs, ElMessage, ElMessageBox } from 'element-plus';
import { computed, onMounted, ref } from 'vue';
import UploadDialog from "./UploadDialog.vue"
const formData = ref<any>({})
const buttonList = ref<any>([])
const drawer = ref(false)
const open = async (row: any) => {
    drawer.value = true
    hostId.value = ''
    logList.value = []
    fileList.value = []
    currentButton.value = {}
    // formData.value=row
    const res = await getProject(row.id)
    formData.value = res
    getFileListData(formData.value.id)

    buttonList.value = res.actionDetails
}
const hostId = ref('')
const loadingButtion = ref<any>(false)
const handleButtonClick = async (item: any) => {
    // console.log(item)
    // if (!hostId.value) {
    //     ElMessage.error('请选择关联服务器')
    //     return
    // }
    loadingButtion.value = true
    const params = {
        button_id: item.id,
        id: formData.value.id,
        host_id: hostId.value,
    }
    currentButton.value = item
    runProject(params).then(() => {
        loadingButtion.value = false
    }).finally(() => {
        loadingButtion.value = false
    })
    ElMessage.success('执行成功')
    getLogList()
}

const currentButton = ref<any>({})
const projectHostList = computed(() => {
    console.log(formData.value, hostList.value)
    const res = hostList.value.filter((filter: { id: any; }) => formData.value.hosts?.find((item: any) => item === filter.id))
    return res
})
const hostList = ref<any>([])
const getHostList = async () => {
    const res = await getServerList({ tags: [], all: false });
    hostList.value = res.list;
}
onMounted(() => {
    getHostList()
})
const query = ref({
    page: 1,
    size: 10,
    total: 0
})
const logList = ref<any>([])
const getLogList = async () => {
    loading.value = true
    const res = await getCommandLogs({ page: query.value.page, size: query.value.size, button_id: currentButton.value.id, project_id: formData.value.id });
    query.value.page = res.page
    query.value.size = res.size
    query.value.total = res.total
    logList.value = res.data;
    loading.value = false

}

const handleDetail = async (row) => {
    currentRow.value = row;
    const res = await getCommandDetail(
        row.id
    )
    rowDetail.value = res
    dialogVisible.value = true
}
defineExpose({ open })


const formatTime = (time: string) => {
    if (!time || time === '0') return ''
    return dayjs(Number(time)).format('YYYY-MM-DD HH:mm:ss')
}
const handleRefesh = () => {
    getLogList()
}
const rowDetail = ref<any>({})
const dialogVisible = ref(false)
const loading = ref(false)
const currentRow = ref<any>({});


// 上传弹窗相关状态
const uploadDialogVisible = ref(false);
const currentUploadId = ref('');
/**
 * 上传成功回调
 * @param files - 上传成功的文件列表
 */
const handleUploadSuccess = () => {
    // ElMessage.success('文件上传成功');
    uploadDialogVisible.value = false;
    // 可以在这里刷新列表或执行其他操作
    // getData();
    getFileListData(formData.value.id)
};
const getFileListData = async (id: any) => {
    const res = await getProjectFileList(id)
    fileList.value = res
}
/**
 * 上传失败回调
 * @param error - 错误信息
 */
const handleUploadError = (error: any) => {
    console.error('上传失败:', error);
    ElMessage.error('文件上传失败');
};


/**
 * 打开上传弹窗
 * @param id - 关联的模板ID
 */
const uploadFile = () => {
    currentUploadId.value = formData.value.id;
    uploadDialogVisible.value = true;
};

const fileList = ref<any>([])
const handleDeleteFile = (row: any) => {
    ElMessageBox.confirm('确认删除吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
    }).then(async () => {
        try {
            const params = {
                id: formData.value.id,
                path: row.path
            }
            await deleteProjectFile(params)
            fileList.value = fileList.value.filter((item: any) => item.path !== row.path)
            ElMessage.success('删除成功')
        } catch (error) {
            ElMessage.error('删除失败')
        }
    })
}
</script>
<style lang="scss">
.table-warp {
    // display: flex;
    // flex-direction: column;
    height: 100%;

    .tabel-top {
        height: 50%;
    }

    .tabel-bottom {
        height: 50%;
    }
}

.header-flex {
    display: flex;
    justify-content: space-between;
}
</style>