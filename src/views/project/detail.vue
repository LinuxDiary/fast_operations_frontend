<template>
    <el-drawer v-model="drawer" title="添加模板" size="80%">
        <template #header>
            <div>
                <span>项目详情</span>
            </div>
        </template>
        <div class="table-warp">
            <div class="tabel-top">
                <el-container style="height: 100%">
                    <el-aside width="300px" v-loading="loadingButtion">
                        <p>分组列表</p>
                        <el-menu class="project-menu" active-text-color="#000" :default-active="currentMenuIndex">
                            <el-menu-item @click="handleMenuSelect(item, index)"
                                v-for="(item, index) in formData.action_groups" :key="index" :index="index">
                                <!-- {{ item.name }} -->
                                <div class="menu-item">
                                    <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
                                </div>
                            </el-menu-item>
                        </el-menu>
                    </el-aside>
                    <el-main style="padding: 16px;border-left: 1px solid #eee;">
                        <template v-if="rightGroup">
                            <p>指令</p>
                            <el-button :loading="loadingButtion === item.id" size="large" style="margin-bottom: 8px;"
                                plain v-for="item in buttonList" @click="handleButtonClick(item)">
                                {{ item.name }}
                            </el-button>
                        </template>
                        <el-empty v-else description="请选择分组"></el-empty>
                    </el-main>
                </el-container>
                <!-- <el-row style="height: 100%;">
                    <el-col :span="3" v-loading="loadingButtion">
                        <p>分组列表</p>
                        <el-menu active-text-color="#03bf8a" :default-active="currentMenuIndex">
                            <el-menu-item @click="handleMenuSelect(item, index)"
                                v-for="(item, index) in formData.action_groups" :key="index" :index="index">
                                {{ item.name }}分组{{ index + 1 }}
                            </el-menu-item>
                        </el-menu>
                    </el-col>
                    <el-col :span="21" style="border-left: 1px solid #eee;padding-left: 20px;">
                        <template v-if="rightGroup">
                            <p>指令</p>
                            <el-button :loading="loadingButtion === item.id" size="large" style="margin-bottom: 8px;"
                                plain v-for="item in buttonList" @click="handleButtonClick(item)">
                                {{ item.name }}
                            </el-button>
                        </template>
                        <el-empty v-else description="请选择分组"></el-empty>
                    </el-col>
                </el-row> -->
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
                    <el-table :data="logList" v-loading="loading" height="440px" @cell-dblclick="handleDetail"
                        show-overflow-tooltip>
                        <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
                        <el-table-column prop="id" label="ID" fixed="left">
                            <template #default="{ row }">
                                <el-tag type="primary">{{ row.id }}</el-tag>
                            </template>
                        </el-table-column>
                        <el-table-column prop="cmd" label="cmd" show-overflow-tooltip></el-table-column>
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
                        layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[10, 20, 30, 50]"
                        @change="getLogList" />
                </el-card>
            </div>
        </div>
    </el-drawer>

    <el-dialog v-model="dialogVisible" title="按钮执行日志" width="900px" align-center>
        <template #header>

            <el-tag v-if="currentButton.name">{{ currentButton.name }} </el-tag> 按钮执行日志详情

        </template>
        <el-descriptions :column="1" :border="true" label-width="100px" style="width: 100%">
            <el-descriptions-item label="cmd">
                <!-- {{ rowDetail.cmd || '' }} -->
                <pre style="width: 750px;" class="stdout-pre">
                    {{ rowDetail.cmd }}</pre>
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
                <pre style="width: 750px;" class="stdout-pre">
                {{ rowDetail.errout }}
            </pre>

            </el-descriptions-item>
            <el-descriptions-item label="stdout">
                <pre style="width: 750px;" class="stdout-pre">
                {{ rowDetail.stdout }}
            </pre>
            </el-descriptions-item>
        </el-descriptions>
    </el-dialog>

    <!-- 实时日志抽屉 -->
    <!-- <LogDrawer /> -->
</template>
<script setup lang="ts">
import { deleteProjectFile, getCommandDetail, getCommandLogs, getProject, getProjectFileList, getServerList, getTemplateDetail, runProject } from '@/api';
import { dayjs, ElMessage, ElMessageBox } from 'element-plus';
import { computed, onMounted, ref } from 'vue';
import UploadDialog from "./UploadDialog.vue"
// import LogDrawer from '@/components/logDrawer/index.vue'
import { useLogStore } from '@/stores/log'

// 初始化log store
const logStore = useLogStore()

const formData = ref<any>({})
const drawer = ref(false)
const open = async (row: any) => {
    rightGroup.value = undefined
    drawer.value = true
    hostId.value = []
    logList.value = []
    fileList.value = []
    currentButton.value = {}
    
    // 初始化Socket连接
    logStore.initSocket()
    
    // formData.value=row
    const res = await getProject(row.id)
    formData.value = res
    if (res.action_groups && res.action_groups.length > 0) {
        rightGroup.value = res.action_groups[0]
        currentMenuIndex.value = 0
    }

    // buttonList.value = res.actionDetails

    // const res1 = await getTemplateDetail(row.template_id)
    actionScript.value = res.tpl_detail.actionDetails
    getLogList()
}
const buttonList = computed(() => {
    if (rightGroup.value) {
        return actionScript.value.filter((item: { id: any; }) => rightGroup.value.action_ids.find((item1: any) => item1 === item.id))
    }
    return []
})
const projectHosts = computed(() => {
    if (rightGroup.value.host_ids && hostList.value.length > 0) {
        return hostList.value.filter((item: { id: any; }) => rightGroup.value.host_ids.find((item1: any) => item1 === item.id))
    }
    return []
})
const actionScript = ref<any>([])

const hostId = ref<any>([])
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
        host_id: hostId.value[0],
    }
    currentButton.value = item
    
    try {
        const result = await runProject(params)
        console.log(result)
        // 如果返回了log_id，则添加到log store并打开日志抽屉
        if (result && result.log_id) {
            // 确保Socket连接已建立
            logStore.initSocket()
            
            // 添加日志监听，传递按钮信息
            const buttonInfo = {
                name: item.name,
                id: item.id
            }
            const success = logStore.addLog(result.log_id, buttonInfo)
            if (success) {
                // 切换到当前日志标签页
                logStore.switchToLog(result.log_id)
                // 打开日志抽屉
                logStore.openLogDrawer()
                ElMessage.success('执行成功，日志已开始记录')
            } else {
                ElMessage.warning('执行成功，但日志连接失败')
            }
        } else {
            ElMessage.success('执行成功')
        }
        
        // 刷新日志列表
        getLogList()
    } catch (error) {
        console.error('执行失败:', error)
        ElMessage.error('执行失败')
    } finally {
        loadingButtion.value = false
    }
}

/**
 * 处理服务器选择变化 - 实现单选行为
 * 选中新项时取消其他勾选，重复点击取消勾选
 */
const handleHostChange = (value: any[]) => {
    if (value.length === 0) {
        // 如果没有选中任何项，保持空数组
        hostId.value = []
    } else if (value.length === 1) {
        // 如果只选中一项，保持该项
        hostId.value = value
    } else {
        // 如果选中多项，只保留最新选中的项
        const lastSelected = value[value.length - 1]
        hostId.value = [lastSelected]
    }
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

const handleDetail = async (row:any) => {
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
const currentMenuIndex = ref()
const handleMenuSelect = (item: any, index: any) => {

    console.log(item)
    rightGroup.value = item
    currentMenuIndex.value = index
}
const rightGroup = ref<any>({})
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
.stdout-pre{
    white-space: pre-wrap;
    height: 200px;
    overflow: auto;   
}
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
.project-menu {
    margin-top: 10px;

    .el-menu-item {
        border-left: 2px solid transparent;

        &.is-active {
            background-color: rgba(3, 191, 138, 0.1);
            border-left: 2px solid #03bf8a;
            // --el-menu-bg-color: #ffffff !important;
            // color: #409eff !important;
            // margin-left: 54px;
            // margin-right: 10px;
            // padding-left: 16px;
            // border-radius: 8px;
        }

        &:hover {
            // background-color: rgba($color: #fff, $alpha: 0.5) !important;
        }
    }
}

.menu-item {
    display: flex;
    // flex-direction: column;
    justify-content: space-between;
    // line-height: 20px;
    width: 100%;

    .menu-item-title {
        font-size: 16px;
        width: 230px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        // color: #000000;
    }

    .menu-item-tools {
        color: var(--el-color-primary);

        &-delete {
            color: #FF4D4F;
        }
    }

}
</style>