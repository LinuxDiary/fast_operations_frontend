<template>
  <el-button style="margin-left: 10px;" type="warning" @click="open" size="small">选择参数模板</el-button>
  <el-dialog title="选择参数模板" v-model="visible" width="70%" :close-on-click-modal="false">
    <!-- 参数模板选择 -->
    <el-form>
      <el-form-item label="参数模板" prop="template_id">
        <el-select v-model="dataId" placeholder="请选择" clearable @change="handleEnvChange">
          <el-option v-for="item in envTemplateList" :key="item.id" :label="item.account" :value="item.id" />
        </el-select>
      </el-form-item>
    </el-form>

    <!-- 选择具体参数 -->
    <div v-if="selectedTemplate && (actorList.length > 0 || appList.length > 0)" class="selection-container">
      <!-- ActorList 板块 -->
       <div v-if="actorList.length > 0" class="section">
         <h3>Actor 列表（单选）</h3>
         <div v-for="(actor, index) in actorList" :key="actor.id" class="item-card">
           <div class="item-header">
             <el-radio
               v-model="selectedActorIndex"
               :label="index"
               @change="handleActorSelect(index)">
               {{ actor.teamName || `Actor ${index + 1}` }}
             </el-radio>
           </div>
           <div v-if="selectedActorIndex === index" class="item-content">
             <div class="property-grid">
               <el-checkbox
                 v-for="(value, key) in getSelectableProperties(actor)"
                 :key="key"
                 v-model="actor._properties[key]"
                 class="property-item">
                 <span class="property-label">{{ key }}:</span>
                 <span class="property-value">{{ formatPropertyValue(value) }}</span>
               </el-checkbox>
             </div>
             <div class="property-actions">
               <el-button size="small" @click="selectAllActorProperties(index)">全选</el-button>
               <el-button size="small" @click="clearAllActorProperties(index)">清空</el-button>
             </div>
           </div>
         </div>
       </div>

      <!-- AppList 板块 -->
       <div v-if="appList.length > 0" class="section">
         <h3>App 列表（单选）</h3>
         <div v-for="(app, index) in appList" :key="app.id" class="item-card">
           <div class="item-header">
             <el-radio
               v-model="selectedAppIndex"
               :label="index"
               @change="handleAppSelect(index)">
               {{ app.name || `App ${index + 1}` }}
             </el-radio>
           </div>
           <div v-if="selectedAppIndex === index" class="item-content">
             <div class="property-grid">
               <el-checkbox
                 v-for="(value, key) in getSelectableProperties(app)"
                 :key="key"
                 v-model="app._properties[key]"
                 class="property-item">
                 <span class="property-label">{{ key }}:</span>
                 <span class="property-value">{{ formatPropertyValue(value) }}</span>
               </el-checkbox>
             </div>
             <div class="property-actions">
               <el-button size="small" @click="selectAllAppProperties(index)">全选</el-button>
               <el-button size="small" @click="clearAllAppProperties(index)">清空</el-button>
             </div>
           </div>
         </div>
       </div>
    </div>

    <div class="dialog-footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="confirmSelection" :disabled="!selectedTemplate">确定</el-button>
    </div>
  </el-dialog>
</template>
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { thirdData } from '@/api'

// 类型定义
interface TemplateItem {
  id: string
  account: string
  type: string
  content: {
    appleData: {
      actorList: ActorItem[]
      appList: AppItem[]
    }
  }
}

interface ActorItem {
  id: string
  teamName: string
  developerTeamId: string
  [key: string]: any
  _properties: Record<string, boolean>
}

interface AppItem {
  id: string
  name: string
  [key: string]: any
  _properties: Record<string, boolean>
}

// 定义emit事件
const emit = defineEmits<{
  confirm: [result: Record<string, any>]
}>()

// 基础数据
const envTemplateList = ref<TemplateItem[]>([])
const dataId = ref<string>('')
const visible = ref<boolean>(false)
const selectedTemplate = ref<TemplateItem | null>(null)
const actorList = ref<ActorItem[]>([])
const appList = ref<AppItem[]>([])
const selectedActorIndex = ref<number | null>(null)
const selectedAppIndex = ref<number | null>(null)

// 获取模板列表
const getList = async () => {
  const res = await thirdData.getList()
  envTemplateList.value = res
  console.log(res)
}

// 处理模板选择
const handleEnvChange = (e: string | null) => {
  if (e) {
    const find = envTemplateList.value.find(item => item.id === e)
    selectedTemplate.value = find
    console.log(find)

    // 立即初始化选择数据
    if (find && find.content?.appleData) {
      initializeSelectionData()
    }
  } else {
    // 清空选择
    selectedTemplate.value = null
    actorList.value = []
    appList.value = []
    selectedActorIndex.value = null
    selectedAppIndex.value = null
  }
    //find的结构是
    // {
    // "create_time": "1756708137207",
    // "update_time": "1756708137207",
    // "id": "880d00ad-5486-4d5e-ba16-d045d833788b",
    // "account": "默认账号",
    // "type": "任务类型",
    // "cookie": {},
    // "content": {
    //     "appleData": {
    //         "appList": [
    //             {
    //                 "id": "6749771492",
    //                 "sku": "main",
    //                 "name": "三弘影视",
    //                 "bundleId": "com.im.shys",
    //                 "primaryLocale": "zh-Hans"
    //             },
    //             {
    //                 "id": "6749768302",
    //                 "sku": "0808test888",
    //                 "name": "ceshi_cece",
    //                 "bundleId": "com.testnewa.newtest",
    //                 "primaryLocale": "zh-Hans"
    //             },
    //             {
    //                 "id": "6748529154",
    //                 "sku": "com.im.ymt",
    //                 "name": "易码通-chat",
    //                 "bundleId": "com.im.ymt",
    //                 "primaryLocale": "zh-Hans"
    //             },
    //             {
    //                 "id": "6747976176",
    //                 "sku": "com.im.white",
    //                 "name": "whiteIM",
    //                 "bundleId": "com.im.white",
    //                 "primaryLocale": "zh-Hans"
    //             }
    //         ],
    //         "actorList": [
    //             {
    //                 "id": "dcc75044-7083-4d38-b4d7-499272bc09e6",
    //                 "roles": [
    //                     "LEGAL",
    //                     "CIPS",
    //                     "ADMIN"
    //                 ],
    //                 "teamId": "94107beb-42c6-425d-a0a5-da3850bdc232",
    //                 "teamName": "WEIYAN CAI|22513353585|1",
    //                 "teamType": "INDIVIDUAL",
    //                 "isCurrent": true,
    //                 "developerTeamId": "3R6SZD5M6A"
    //             }
    //         ]
    //     },
    //     "collectTime": 1756714063825,
    //     "jiguangData": {
    //         "appList": [
    //             {
    //                 "pkg": "com.ht.imapp",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-06-04/844107/uncher.png",
    //                 "name": "超牛的",
    //                 "appId": 2072961,
    //                 "appKey": "bb570f67ff883a3b26472729",
    //                 "isVipApp": 0,
    //                 "platform": "i,a",
    //                 "createTime": 1749032996000,
    //                 "defaultWxApp": true,
    //                 "vipDeadLineTime": null
    //             },
    //             {
    //                 "pkg": "com.flyht.im",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-01/593501/ncher1.png",
    //                 "name": "超牛的11",
    //                 "appId": 2074014,
    //                 "appKey": "844747d2a62a659f56d185be",
    //                 "isVipApp": 0,
    //                 "platform": "a,i",
    //                 "createTime": 1750062696000,
    //                 "defaultWxApp": null,
    //                 "vipDeadLineTime": null
    //             },
    //             {
    //                 "pkg": "com.im.hongteng",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-07/714012/c_网络社交.png",
    //                 "name": "超牛的-演示",
    //                 "appId": 2076031,
    //                 "appKey": "b6c9e8ba8648d2897dc4470d",
    //                 "isVipApp": 0,
    //                 "platform": "a,i",
    //                 "createTime": 1751875782000,
    //                 "defaultWxApp": null,
    //                 "vipDeadLineTime": null
    //             },
    //             {
    //                 "pkg": "",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-18/304249/icon.jpg",
    //                 "name": "Test1",
    //                 "appId": 2077159,
    //                 "appKey": "1d53a6b5a51d5e2dcdcd617f",
    //                 "isVipApp": 0,
    //                 "platform": "i",
    //                 "createTime": 1752810365000,
    //                 "defaultWxApp": null,
    //                 "vipDeadLineTime": null
    //             },
    //             {
    //                 "pkg": "com.enterprise.jpushdemo",
    //                 "demo": true,
    //                 "icon": "http://portal-fastdfs.jpush.cn:8080/push01/M00/16/06/t-gZUV-zfOqANJ1LAAAc_bH_UFA805.png",
    //                 "name": "演示Demo",
    //                 "appId": null,
    //                 "appKey": "2256ff3a9699df46386eef47",
    //                 "isVipApp": 0,
    //                 "platform": "a,i,q",
    //                 "createTime": 1604890080000,
    //                 "defaultWxApp": null,
    //                 "vipDeadLineTime": 1604890080000
    //             }
    //         ],
    //         "userInfo": {
    //             "dev": {
    //                 "id": 783922,
    //                 "qq": null,
    //                 "email": "306089037@qq.com",
    //                 "devKey": "ad287daa5f56f7e5536a59f5",
    //                 "mobile": "18571477925",
    //                 "payRate": 0,
    //                 "regDate": 1749032251000,
    //                 "parentId": 0,
    //                 "username": "e5394d0fb78370d6",
    //                 "contacter": "",
    //                 "devSecret": "f46865b7abaf1df02ed175d3",
    //                 "parentName": "e5394d0fb78370d6",
    //                 "appKeyCount": 100,
    //                 "companyName": "成都聚量鸿腾科技有限公司",
    //                 "currentTime": 1756714064953,
    //                 "vipCreateTime": null,
    //                 "registerSource": null,
    //                 "vipDeadlineTime": null
    //             },
    //             "authType": 1,
    //             "position": "DEVELOPER",
    //             "isSubUser": false,
    //             "unreadCount": 9,
    //             "subAccountVIP": 0
    //         },
    //         "appGroups": [
    //             {
    //                 "appGroupKey": "d807357ae0989af41d900be2",
    //                 "appGroupName": "我的应用"
    //             }
    //         ],
    //         "appDetails": [
    //             {
    //                 "key": "bb570f67ff883a3b26472729",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-06-04/844107/uncher.png",
    //                 "name": "超牛的",
    //                 "bundleId": "com.ht.imapp",
    //                 "location": "bjff",
    //                 "appPackage": "com.ht.imapp",
    //                 "createTime": "2025-06-04 18:29:56",
    //                 "appCategory": 1,
    //                 "appCategoryId": "1-23",
    //                 "appDescription": "实时沟通，你可以放心地表达自己，畅所欲言，跨越距离的阻碍，与最重要的人保持紧密联系。",
    //                 "lastUpdateTime": "2025-06-04 19:10:56",
    //                 "apiMasterSecret": "bccecd1fcae52f5736cb0811",
    //                 "appCategoryContent": "社交网络/即时通讯"
    //             },
    //             {
    //                 "key": "844747d2a62a659f56d185be",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-01/593501/ncher1.png",
    //                 "name": "超牛的11",
    //                 "bundleId": "com.flyht.im",
    //                 "location": "bjff",
    //                 "appPackage": "com.flyht.im",
    //                 "createTime": "2025-06-16 16:31:36",
    //                 "appCategory": 1,
    //                 "appCategoryId": "1-23",
    //                 "appDescription": "实时沟通，你可以放心地表达自己，畅所欲言，跨越距离的阻碍，与最重要的人保持紧密联系。",
    //                 "lastUpdateTime": "2025-07-01 01:42:03",
    //                 "apiMasterSecret": "7fb664374df04f3effd9e604",
    //                 "appCategoryContent": "社交网络/即时通讯"
    //             },
    //             {
    //                 "key": "b6c9e8ba8648d2897dc4470d",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-07/714012/c_网络社交.png",
    //                 "name": "超牛的-演示",
    //                 "bundleId": "com.im.hongteng",
    //                 "location": "bjff",
    //                 "appPackage": "com.im.hongteng",
    //                 "createTime": "2025-07-07 16:09:42",
    //                 "appCategory": 1,
    //                 "appCategoryId": "1-23",
    //                 "appDescription": null,
    //                 "lastUpdateTime": "2025-07-07 16:10:23",
    //                 "apiMasterSecret": "aa5b15918e78597197b68b09",
    //                 "appCategoryContent": "社交网络/即时通讯"
    //             },
    //             {
    //                 "key": "1d53a6b5a51d5e2dcdcd617f",
    //                 "demo": false,
    //                 "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-18/304249/icon.jpg",
    //                 "name": "Test1",
    //                 "bundleId": "bba.test",
    //                 "location": "bjff",
    //                 "appPackage": "",
    //                 "createTime": "2025-07-18 11:46:05",
    //                 "appCategory": 1,
    //                 "appCategoryId": "1",
    //                 "appDescription": null,
    //                 "lastUpdateTime": "2025-07-18 11:53:02",
    //                 "apiMasterSecret": "610c1325f1351bb7a4c86716",
    //                 "appCategoryContent": "默认"
    //             },
    //             {
    //                 "key": "2256ff3a9699df46386eef47",
    //                 "demo": true,
    //                 "icon": "https://portal-fastdfs.jpush.cn/push01/M00/16/06/t-gZUV-zfOqANJ1LAAAc_bH_UFA805.png",
    //                 "name": "演示Demo",
    //                 "bundleId": "cn.jiguang.hxhg.demo",
    //                 "location": "nfjd",
    //                 "appPackage": "com.enterprise.jpushdemo",
    //                 "createTime": "2020-11-09 10:48:00",
    //                 "appCategory": 2,
    //                 "appCategoryId": null,
    //                 "appDescription": "极光官网聚合demo，用于给开发者查看极光的应用组件，极光官网聚合demo，用于给开发者查看极光的应用组件",
    //                 "lastUpdateTime": "2025-08-21 16:25:20",
    //                 "apiMasterSecret": null,
    //                 "appCategoryContent": null
    //             }
    //         ],
    //         "appListData": {
    //             "apps": [
    //                 {
    //                     "pkg": "com.ht.imapp",
    //                     "demo": false,
    //                     "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-06-04/844107/uncher.png",
    //                     "name": "超牛的",
    //                     "appId": 2072961,
    //                     "appKey": "bb570f67ff883a3b26472729",
    //                     "isVipApp": 0,
    //                     "platform": "i,a",
    //                     "createTime": 1749032996000,
    //                     "defaultWxApp": true,
    //                     "vipDeadLineTime": null
    //                 },
    //                 {
    //                     "pkg": "com.flyht.im",
    //                     "demo": false,
    //                     "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-01/593501/ncher1.png",
    //                     "name": "超牛的11",
    //                     "appId": 2074014,
    //                     "appKey": "844747d2a62a659f56d185be",
    //                     "isVipApp": 0,
    //                     "platform": "a,i",
    //                     "createTime": 1750062696000,
    //                     "defaultWxApp": null,
    //                     "vipDeadLineTime": null
    //                 },
    //                 {
    //                     "pkg": "com.im.hongteng",
    //                     "demo": false,
    //                     "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-07/714012/c_网络社交.png",
    //                     "name": "超牛的-演示",
    //                     "appId": 2076031,
    //                     "appKey": "b6c9e8ba8648d2897dc4470d",
    //                     "isVipApp": 0,
    //                     "platform": "a,i",
    //                     "createTime": 1751875782000,
    //                     "defaultWxApp": null,
    //                     "vipDeadLineTime": null
    //                 },
    //                 {
    //                     "pkg": "",
    //                     "demo": false,
    //                     "icon": "https://portal-resouce.jiguang.cn/app-icon/2025-07-18/304249/icon.jpg",
    //                     "name": "Test1",
    //                     "appId": 2077159,
    //                     "appKey": "1d53a6b5a51d5e2dcdcd617f",
    //                     "isVipApp": 0,
    //                     "platform": "i",
    //                     "createTime": 1752810365000,
    //                     "defaultWxApp": null,
    //                     "vipDeadLineTime": null
    //                 },
    //                 {
    //                     "pkg": "com.enterprise.jpushdemo",
    //                     "demo": true,
    //                     "icon": "http://portal-fastdfs.jpush.cn:8080/push01/M00/16/06/t-gZUV-zfOqANJ1LAAAc_bH_UFA805.png",
    //                     "name": "演示Demo",
    //                     "appId": null,
    //                     "appKey": "2256ff3a9699df46386eef47",
    //                     "isVipApp": 0,
    //                     "platform": "a,i,q",
    //                     "createTime": 1604890080000,
    //                     "defaultWxApp": null,
    //                     "vipDeadLineTime": 1604890080000
    //                 }
    //             ],
    //             "appGroups": [
    //                 {
    //                     "appGroupKey": "d807357ae0989af41d900be2",
    //                     "appGroupName": "我的应用"
    //                 }
    //             ],
    //             "currentTime": 1756714064956
    //         }
    // }
    // }
    // }
}

// 初始化选择数据
const initializeSelectionData = () => {
  const appleData = selectedTemplate.value.content.appleData

  // 重置选择索引
  selectedActorIndex.value = null
  selectedAppIndex.value = null

  // 初始化actorList
  if (appleData.actorList) {
    actorList.value = appleData.actorList.map(actor => ({
      ...actor,
      _properties: initializeProperties(actor)
    }))
  }

  // 初始化appList
  if (appleData.appList) {
    appList.value = appleData.appList.map(app => ({
      ...app,
      _properties: initializeProperties(app)
    }))
  }
}

// 初始化属性选择状态
const initializeProperties = (item: ActorItem | AppItem): Record<string, boolean> => {
  const properties: Record<string, boolean> = {}
  Object.keys(getSelectableProperties(item)).forEach(key => {
    properties[key] = false
  })
  return properties
}

// 获取可选择的属性（排除内部属性）
const getSelectableProperties = (item: ActorItem | AppItem): Record<string, any> => {
  const filtered: Record<string, any> = {}
  Object.keys(item).forEach(key => {
    if (!key.startsWith('_')) {
      filtered[key] = item[key]
    }
  })
  return filtered
}

// 格式化属性值显示
const formatPropertyValue = (value: any): string => {
  if (Array.isArray(value)) {
    return `[${value.length} items]`
  }
  if (typeof value === 'object' && value !== null) {
    return '[Object]'
  }
  if (typeof value === 'string' && value.length > 50) {
    return value.substring(0, 50) + '...'
  }
  return String(value)
}

// Actor选择处理
const handleActorSelect = (index: number) => {
  selectedActorIndex.value = index

  // 默认选中developerTeamId属性
  const actor = actorList.value[index]
  if (actor && actor._properties && 'developerTeamId' in actor) {
    actor._properties.developerTeamId = true
  }
}

const selectAllActorProperties = (index: number) => {
  const actor = actorList.value[index]
  const properties = getSelectableProperties(actor)

  Object.keys(properties).forEach(key => {
    actor._properties[key] = true
  })
}

const clearAllActorProperties = (index: number) => {
  const actor = actorList.value[index]
  const properties = getSelectableProperties(actor)

  Object.keys(properties).forEach(key => {
    actor._properties[key] = false
  })
}

// App选择处理
const handleAppSelect = (index: number) => {
  selectedAppIndex.value = index

  // 默认全选所有属性
  const app = appList.value[index]
  if (app && app._properties) {
    const properties = getSelectableProperties(app)
    Object.keys(properties).forEach(key => {
      app._properties[key] = true
    })
  }
}

const selectAllAppProperties = (index: number) => {
  const app = appList.value[index]
  const properties = getSelectableProperties(app)

  Object.keys(properties).forEach(key => {
    app._properties[key] = true
  })
}

const clearAllAppProperties = (index: number) => {
  const app = appList.value[index]
  const properties = getSelectableProperties(app)

  Object.keys(properties).forEach(key => {
    app._properties[key] = false
  })
}

// 确认选择
const confirmSelection = () => {
  const result: Record<string, any> = {
    templateId: selectedTemplate.value!.id,
    templateName: selectedTemplate.value!.account
  }

  // 收集选中的Actor数据
  if (selectedActorIndex.value !== null) {
    const actor = actorList.value[selectedActorIndex.value]

    Object.keys(actor._properties).forEach(key => {
      if (actor._properties[key]) {
        result[key] = actor[key]
      }
    })
  }

  // 收集选中的App数据
  if (selectedAppIndex.value !== null) {
    const app = appList.value[selectedAppIndex.value]

    Object.keys(app._properties).forEach(key => {
      if (app._properties[key]) {
        result[key] = app[key]
      }
    })
  }
  // console.log(result)
  // return
  // 发送选择结果
  emit('confirm', result)

  // 关闭弹窗并重置
  visible.value = false
  resetDialog()
}

// 重置弹窗状态
const resetDialog = () => {
  dataId.value = ''
  selectedTemplate.value = null
  actorList.value = []
  appList.value = []
  selectedActorIndex.value = null
  selectedAppIndex.value = null
}

// 打开弹窗
const open = () => {
  resetDialog()
  visible.value = true
}

onMounted(() => {
  getList()
})

defineExpose({
  open
})
</script>

<style scoped lang="scss">
.dialog-footer {
  margin-top: 20px;
  text-align: right;
}

.selection-container {
  text-align: left;
  max-height: 60vh;
  overflow-y: auto;
}

.section {
  margin-bottom: 30px;
}

.section h3 {
  margin: 0 0 15px 0;
  padding: 10px 0;
  border-bottom: 2px solid #409eff;
  color: #409eff;
  font-size: 16px;
  font-weight: 600;
}

.item-card {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 15px;
  background: #fff;
  transition: all 0.3s ease;
}

.item-card:hover {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.item-header {
  padding: 15px 20px;
  background: #f8f9fa;
  border-bottom: 1px solid #e4e7ed;
  border-radius: 8px 8px 0 0;
}

.item-header .el-checkbox {
  font-weight: 600;
  font-size: 14px;
}

.item-content {
  padding: 15px 20px;
}

.property-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 12px;
}

.property-item {
  padding: 8px 12px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fafafa;
  transition: all 0.2s ease;
}

.property-item:hover {
  background: #f0f9ff;
  border-color: #409eff;
}

.property-item .el-checkbox {
  width: 100%;
}

.property-label {
  font-weight: 500;
  color: #606266;
  margin-right: 8px;
}

.property-value {
  color: #909399;
  font-size: 13px;
  word-break: break-all;
}

.property-actions {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #e4e7ed;
  text-align: right;
}

.property-actions .el-button {
  margin-left: 8px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .property-grid {
    grid-template-columns: 1fr;
  }

  .item-header,
  .item-content {
    padding: 12px 15px;
  }
}

/* 滚动条样式 */
.selection-container::-webkit-scrollbar {
  width: 6px;
}

.selection-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.selection-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.selection-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
