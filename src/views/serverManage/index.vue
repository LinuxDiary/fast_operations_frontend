<template>
  <div class="page_client_config">

    <div class="table_date">
      <div class="create_btn">
        <el-button type="primary" @click="createClientHandler" style="text-align: right;">创建服务器</el-button>
      </div>


      <el-table border style="height: calc(100vh - 380px);" :data="clientConfigDate" ref="tableRef"
        @selection-change="getSelectList" row-key="key" v-loading="tableLoading">
        <el-table-column type="selection" width="50" fixed="left" reserve-selection></el-table-column>
        <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
        <el-table-column prop="key" label="key" width="310" fixed="left">
          <template #default="{ row }">
            <el-tag type="primary" @click="handleCopy(row.key)">{{ row.key }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ClientTemplate.name" label="模板名称"></el-table-column>
        <el-table-column prop="User.username" label="用户名称"></el-table-column>
        <el-table-column prop="name" label="服务器名称"></el-table-column>
        <el-table-column prop="desc" label="服务器描述"></el-table-column>
        <el-table-column prop="version" label="服务器版本" width="120"></el-table-column>
        <el-table-column prop="type" label="服务器类型" width="120"></el-table-column>
        <el-table-column prop="status" label="服务器运行状态" width="130" fixed="left">
          <template #default="{ row }">
            <el-tag v-if="row.status == 1" type="success">在线</el-tag>
            <el-tag v-if="row.status === 0" type="info">离线</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="config" label="服务器配置" width="100">
          <template #default="{ row }">
            <el-button type="primary" link
              @click="handlePreview(row?.ClientTemplate?.config_template, row?.config)">预览</el-button>
          </template>
        </el-table-column>
        <el-table-column label="操作" :width="380" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="updateClientConfigHandler(row)">修改</el-button>
            <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row.key)">
              <template #reference>
                <el-button type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
            <el-button type="success" size="small" @click="handleCopyClient(row.key)">复制</el-button>
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页器 -->
      <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.pageSize"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]"
        @change="getData" />
    </div>
  </div>
  <!-- 创建项目 -->
  <editClient ref="editClientConfigRef" @close="getCloseCallBack" />

  <!-- 预览 -->
  <previewComponent ref="previewComponentRef" />

  <!-- 复制 -->
  <copyClient ref="copyClientRef" />

  <el-dialog v-model="batchData.show"
    :title="batchData.type === 1 ? '批量设置回访' : batchData.type === 2 ? '批量设置服务器' : '批量设置调用方式'" width="400" align-center>
    <el-form>
      <el-form-item label="回访配置" v-if="batchData.type === 1">
        <el-select v-model="batchData.followup_id" placeholder="请选择回访配置">
          <el-option v-for="item in followUpList" :key="item.value" :label="item.label" :value="item.value"></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="服务器配置" v-if="batchData.type === 2">
        <el-select v-model="batchData.client_server_group_id" placeholder="请选择服务器配置">
          <el-option v-for="item in serverGroupList" :key="item.value" :label="item.label"
            :value="item.value"></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="调用方式" v-if="batchData.type === 3">
        <el-select v-model="batchData.call_template_id" placeholder="请选择调用方式">
          <el-option v-for="item in callList" :key="item.value" :label="item.label" :value="item.value"></el-option>
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="batchData.show = false">取消</el-button>
        <el-button type="primary" @click="handleBatchConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="dialogVisible" align-center title="身份验证器" :width="400" @close="getClose">
    <el-form :model="completeData" ref="completeRef" label-width="80px" style="margin-top: 30px;">
      <el-form-item label="验证码" prop="code">
        <el-input v-model="completeData.code" clearable :maxlength="6" placeholder="请输入验证码" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>

</template>
<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch } from 'vue';
import editClient from './editClient.vue';
import {
  getClientConfigList, deleteClient, getToggleClientPower, getUserList, getClientTypeList, getClientServerGroupList, getFollowUpList, batchSetClientFollowup, batchSetClientServerGroup, getCallTemplateList, batchSetClientCallTemplate,
  getClientCountType, getUserClientCount
} from '@/api';
import previewComponent from './previewComponent/index.vue';
import { useClipboard, useWebSocket } from '@vueuse/core'
import { ElMessage, ElMessageBox } from 'element-plus';
import copyClient from "./copyClient.vue";

const tableRef = ref();
const tableLoading = ref(false);

const { close: closeSocket, send: sendSocket } = useWebSocket('/ws/status', {
  heartbeat: {
    message: JSON.stringify({ action: "heartbeat" }),
    interval: 40000,
    pongTimeout: 10000,
  },
  autoReconnect: {
    retries: 3,
    delay: 1000,
    onFailed() {
      console.log("Failed to connect WebSocket after 3 retries");
    },
  },
  onConnected: () => {
    console.log("连接成功");
  },
  onDisconnected: (ws: WebSocket, event: CloseEvent) => {
    console.log(event, "断开");
  },
  onError: (ws: WebSocket, event: Event) => {
    console.log(event, "异常");
  },
  onMessage: (ws: WebSocket, event: MessageEvent) => {
    const data = JSON.parse(event.data);
    console.log(data, "消息");
    if (data.key == "client-status") {
      // 项目消息
      data.data.keys.forEach((item: any) => {
        let clientData = clientConfigDate.value.find((arr: any) => arr.key == item);
        if (clientData && (typeof data.data?.status === "number")) {
          clientData.status = data.data?.status;
        }
      })
    } else {
      // 服务器消息
    }
  },
});

sendSocket(JSON.stringify({ action: "auth" }))

const { copy } = useClipboard({ legacy: true });    // 复制
const isDisabled = ref(false); // 按钮是否禁用
const querySearch = reactive({
  user_id: '',
  type: '',
  key: '',
  name: '',
  status: "",
  desc: "",
  call_template_id: "",
  client_server_group_id: "",
});
const total = ref(0);
const query = ref({
  page: 1,
  pageSize: 100,
})
const editClientConfigRef = ref();

const clientConfigDate = ref<any>([]);

const previewComponentRef = ref();

const copyClientRef = ref();

const selectList = ref<any[]>([])

const selectOption = reactive<{
  userList: any[],
  allStatusCount: number,
  offlineCount: number,
  onlineCount: number,
}>({
  userList: [],
  allStatusCount: 0,
  offlineCount: 0,
  onlineCount: 0,
});


const clientTypeList = ref<Array<{ type: number, label: string }>>([]);

// 批量操作
const batchData = ref<{
  show: boolean;
  keys: string[];
  type: 1 | 2 | 3;
  followup_id: undefined | number;
  client_server_group_id: undefined | number;
  call_template_id: undefined | number;
}>({
  show: false,
  keys: [],
  type: 1,
  followup_id: undefined,
  client_server_group_id: undefined,
  call_template_id: undefined,
});
const serverGroupList = ref<Array<{ label: string, value: number }>>([]);
const followUpList = ref<Array<{ label: string, value: number }>>([]);
const callList = ref<Array<{ label: string, value: number }>>([]);
const queryServerGroupList = ref<Array<{ label: string, value: number }>>([]);
const queryCallList = ref<Array<{ label: string, value: number }>>([]);
//查询
const userSelect = () => {
  tableRef.value?.clearSelection();
  getData()
};
//默认查询
const getData = () => {
  getClientList()

};
const getClientList = async () => {
  tableLoading.value = true;
  await getClientConfigList({ ...query.value, ...querySearch }).then(res => {
    clientConfigDate.value = res.list;
    total.value = res.total;
    selectOption.allStatusCount = res.allStatusCount;
    selectOption.offlineCount = res.offlineCount;
    selectOption.onlineCount = res.onlineCount;
  })
  tableLoading.value = false;
}

// 勾选回调
const getSelectList = (e: any) => {
  selectList.value = e;
};

//创建项目
const createClientHandler = () => {
  editClientConfigRef.value.open()
};
//修改项目配置
const updateClientConfigHandler = (row: any) => {
  editClientConfigRef.value.open(row)

};
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};

//预览
const handlePreview = (type: string, value: any) => {
  previewComponentRef.value.open({ type, value })
};

const handleDelete = async (key: string) => {
  await deleteClient({ key });
  getData();
};

// 复制
const handleCopy = async (key: string) => {
  await copy(key);
  ElMessage.success("复制成功");
};

// 服务器操作
const handleOperate = (ids: any, type: string) => {
  if (ids.length === 0) return ElMessage.warning("请选择项目")
  isDisabled.value = true;
  dialogVisible.value = true;
  completeData.value.ids = ids;
  completeData.value.type = type;
};
const batchStartLading = ref(false);
const batchCloseLading = ref(false);
// 服务器操作
const batchLoading = (type: any, isLoading: boolean) => {
  type === "start" ? batchStartLading.value = isLoading : (type === "close" ? batchCloseLading.value = isLoading : '')
};
// 服务器开机
const handlePower = async (ids: any, type: string, isBatch: boolean = false, row: any = {}) => {
  if (ids.length === 0) return ElMessage.warning("请选择要操作的项目")
  await ElMessageBox.confirm(
    '是否执行该操作？', '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  )

  isBatch ? batchLoading(type, true) : row.isLoading = true

  const tips: any = {
    start: '开机中',
  };
  getToggleClientPower({
    key: ids,
    type,
  }).then((res) => {
    const errTips: any = {
      start: '当前机器正在执行开机指令，无法执行开机操作'
    };
    if (res.limit_keys?.length > 0) {
      isBatch ? batchLoading(type, false) : row.isLoading = false
      ElMessage.warning(errTips[type]);
    } else {
      isBatch ? batchLoading(type, false) : row.isLoading = false
      ElMessage.success('请求成功,' + tips[type]);
    }
  }).finally(() => {
    isBatch ? batchLoading(type, false) : row.isLoading = false
  });
};
// 复制项目
const handleCopyClient = (key: string) => {
  copyClientRef.value.open(key, getClientList);
};

// 批量设置回访
const handleBatch = async (keys: string[], type: 1 | 2 | 3) => {
  if (selectList.value.length === 0) return ElMessage.warning("请选择项目");
  if (type === 1) {
    if (!selectList.value.every((item: any) => item.user_id === selectList.value[0].user_id)) return ElMessage({
      message: "请选择同一用户的项目",
      type: "warning",
      offset: 400
    });
  }
  const callData = await getCallTemplateList({ page: 1, pageSize: 99999 });
  callList.value = callData.list.map((item: any) => ({ ...item, label: item.name, value: item.id })).filter((item: any) => selectList.value.every((arr: any) => item.user_list?.includes(arr.user_id)));
  const serverGroupData = await getClientServerGroupList({ page: 1, pageSize: 9999999 });
  serverGroupList.value = serverGroupData.list.map((item: any) => ({ ...item, label: item.name, value: item.id })).filter((item: any) => selectList.value.every((arr: any) => item.user_list.includes(arr.user_id)));
  const followUpData = await getFollowUpList({ page: 1, pageSize: 99999, });
  followUpList.value = followUpData.list.map((item: any) => ({ ...item, label: item.name, value: item.id })).filter((item: any) => selectList.value.every((arr: any) => item.users.includes(arr.user_id)));
  followUpList.value = [{ value: 0, label: "无" }, ...followUpList.value];
  batchData.value.show = true;
  batchData.value.type = type;
  batchData.value.keys = keys;
  batchData.value.followup_id = undefined;
  batchData.value.client_server_group_id = undefined;
  batchData.value.call_template_id = undefined;
};

// 确认批量操作
const handleBatchConfirm = async () => {
  if (batchData.value.type === 1 && (typeof batchData.value.followup_id != "number")) return ElMessage.warning("请选择回访配置")
  if (batchData.value.type === 2 && !batchData.value.client_server_group_id) return ElMessage.warning("请选择分组服务器")
  if (batchData.value.type === 3 && !batchData.value.call_template_id) return ElMessage.warning("请选择调用方式")
  const api = batchData.value.type === 1 ? batchSetClientFollowup : batchData.value.type === 2 ? batchSetClientServerGroup : batchSetClientCallTemplate
  await api({
    client_ids: batchData.value.keys,
    client_server_group_id: batchData.value.type === 2 ? batchData.value.client_server_group_id : undefined,
    followup_id: batchData.value.type === 1 ? batchData.value.followup_id : undefined,
    call_template_id: batchData.value.type === 3 ? batchData.value.call_template_id : undefined,
  });
  ElMessage.success("操作成功");
  getClientList();
  batchData.value.show = false;
};

const dialogVisible = ref(false);
const completeRef = ref();
const completeData = ref<any>({
  ids: [],
  code: "",
  type: ""
})

const getClose = () => {
  completeRef.value.resetFields();
  completeData.value = {};
  isDisabled.value = false;
};

const handleConfirm = async () => {
  try {
    await completeRef.value.validate();
    const res = await getToggleClientPower({
      key: completeData.value.ids,
      type: completeData.value.type,
      code: completeData.value.code
    });
    const tips: any = {
      start: '开机中',
      close: '关机中',
    };
    const errTips: any = {
      start: '当前机器正在执行开机指令，无法执行开机操作',
      close: '当前机器正在执行关机指令，无法执行关机操作',
    };
    if (res.limit_keys?.length > 0) {
      ElMessage.warning(errTips[completeData.value.type]);
    } else {
      ElMessage.success(tips[completeData.value.type]);
    }
    dialogVisible.value = false;
  } catch (error) {

  }
}

// 更加项目类型显示用户列表
watch(() => querySearch.type, async (val) => {
  let res: any
  if (val === '') {
    res = await getUserClientCount()
  } else {
    res = await getUserClientCount({ type: val })
  }
  selectOption.userList = res.map((item: any) => ({
    ...item,
    label: item.username + ` (${item.count})`,
  }))
}, {
  immediate: true
})

// 更新用户显示项目类型数量
watch(() => querySearch.user_id, async (val) => {
  let res: any
  if (val === '') {
    res = await getClientCountType()
  } else {
    res = await getClientCountType({ user_id: val })
  }
  clientTypeList.value = res.map((item: any) => ({
    ...item,
    type: item.type || "",
    label: (item.type || "") + ` (${item.count})`,
  }))
}, {
  immediate: true
})

onMounted(async () => {
  getData()
  const callData = await getCallTemplateList({ page: 1, pageSize: 99999 });
  queryCallList.value = [{ label: '无', value: 0 }, ...callData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }))];
  const serverGroupData = await getClientServerGroupList({ page: 1, pageSize: 9999999 });
  queryServerGroupList.value = serverGroupData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
});

onUnmounted(() => {
  closeSocket();
});
</script>
<style lang="scss" scoped>
.page_client_config {
  .page_search {
    display: flex;
    // margin: 40px 0;

    .search_div {
      display: flex;
      margin-right: 20px;
      white-space: nowrap;

      >span {
        line-height: 32px;
        margin-right: 5px;
        font-size: 14px;
      }

      .el-select {
        width: 200px;
        vertical-align: middle;
      }

      .el-input {
        width: 200px;
      }

    }

  }

  .table_date {
    .create_btn {
      // text-align: right;
      display: flex;
      justify-content: space-between;
      margin-bottom: 20px;
    }
  }
}

.el-badge {
  margin: 0 20px 0 5px;

  .el-radio {
    margin-right: 0px;
  }
}
</style>