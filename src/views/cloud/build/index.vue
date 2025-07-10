<template>
  <div class="page_client_config">

    <div class="table_date">
      <div class="create_btn">
        <el-input placeholder="按名称搜索" v-model="searchName" suffix-icon="Search" clearable style="width: 300px;">
        </el-input>
      </div>
      <div class="build-warp">
        <el-row :gutter="20">
          <el-col :span="12" v-for="(item,index) in 3">
            <div class="build-list" :class="activeIndex===index?'active':''" @click="hanldeActiveClick(index)">
              <div class="build-title">名称</div>
              <div class="build-info">
                <div class="info-box"  v-for="item in 8">
                  <span class="info-label">IP：</span>
                  <span class="info-value">163.25.13.2</span>
                </div>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>
    </div>
  </div>
  <editHost ref="editHostRef" @close="getCloseCallBack" />

</template>
<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch, computed, nextTick } from 'vue';
import {
  cloneServer,
  deleteServer,
  getProjectList,
  getServerList,
  updateServer
} from '@/api';
import editHost from './edit.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size: 10
})
const searchName = ref('')
const editHostRef = ref()
const listData = ref<any>([]);

//默认查询
const getData = () => {
  getList()
};
const configList = ref<any>([])
const getList = async () => {
  tableLoading.value = true;
  // await getServerList({ ...query.value }).then(res => {
  //   listData.value = res.list;
  // })
  tableLoading.value = false;
}
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};
const activeIndex=ref()
const hanldeActiveClick = (index:any) => {
  activeIndex.value=index
  editHostRef.value.open()
}




onMounted(async () => {
  getData()
});

</script>
<style lang="scss" scoped>
.build-warp{
  margin-top: 30px;
  .build-list{
      margin-bottom: 20px;
      // padding: 16px;
      cursor: pointer;
      // border: 1px solid transparent;
      &.active{
        // background: rgba(3, 191, 138, 0.1);
          box-shadow: 0px 4px 14px 0px rgba(0, 0, 0, 0.08);
          // border: 1px solid #03BF8A;
          border-radius: 4px;
      }
      &:hover{
        // background: rgba(3, 191, 138, 0.1);
        box-shadow: 0px 4px 14px 0px rgba(0, 0, 0, 0.08);
      }
      .build-title{
      border-radius: 4px 4px 0px 0px;
      padding: 16px 30px;
        background: #D2F2E7;
        font-weight: 800;
          font-size: 18px;
          color: #000000;
          line-height: 18px;
          position: relative;
          // padding-left: 12px;
          &::before{
            content: ' ';
            width: 6px;
              height: 6px;
              background: #03BF8A;
              position: absolute;
              top: 45%;
              left: 16px;
              border-radius: 50%;
          }
      }
      .build-info{
        display: flex;
      border-radius: 0px 0px 4px 4px;
        // margin-top: 20px;
        border: 1px solid #DEDEDE;
        flex-wrap: wrap;
        padding: 16px 30px;
        height: 114px;
        .info-box{
          .info-label{
            font-weight: 500;
              font-size: 16px;
              color: #000000;
              margin-right: 6px;
          }
          .info-value{
            font-weight: 500;
              font-size: 16px;
              color: rgba(0, 0, 0, 0.3);
              margin-right: 16px;
          }
        }
      }
  }
}
</style>