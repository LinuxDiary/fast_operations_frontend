<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from "vue";
import { deepClone } from "@/utils";
import { ElForm, ElMessage, } from "element-plus";


const drawer = ref(false);

const title = ref('修改');


// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } } : { type: 0, authType: 0 };
  title.value = row ? '修改' : '创建';
};
const serverData = ref<any>()

const serverRef = ref()
// 确认提交
const handleConfirm = async () => {
  try {

    const valid = await serverRef.value.validate((valid: any) => valid)
    if (!valid) return
    if (serverData.value.id) {
      // await updateServer()
      ElMessage.success("修改成功");
    } else {
      // await createServer(params)
      ElMessage.success("创建成功");
    }
    emit('close')
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

onMounted(() => {
});

const emit = defineEmits(["close"]);
defineExpose({
  open,
});


</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="详细信息" size="40%">
      <div class="detil-warp">
        <span class="detil-title">
          详细信息
        </span>
        <div class="detil-box">
          <div class="detil-item" v-for="item in 8">
            <span class="detil-label">
              名称：
            </span>
            <span class="detil-value">
              111111
            </span>
          </div>
        </div>
      </div>
      <div class="detil-warp">
        <span class="detil-title">
          参数
        </span>
        <div class="detil-box">
          <div class="detil-item" v-for="item in 8">
            <span class="detil-label">
              名称：
            </span>
            <span class="detil-value">
              111111
            </span>
          </div>
        </div>
      </div>
      <div class="detil-warp">
        <span class="detil-title">
          脚本
        </span>
        <div class="detil-script">

        </div>
      </div>
      <div class="detil-warp">
        <span class="detil-title">
          日志
        </span>
        <div class="detil-log">
          [mceempov@dany1~]$
        </div>
      </div>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>

  </div>

</template>

<style lang="scss" scoped>
:deep(.el-drawer__body) {
  border-top: 1px solid #dedede;
}

.detil-warp {
  margin-bottom: 40px;

  .detil-title {
    font-weight: 800;
    font-size: 16px;
    color: #000000;
    display: inline-block;
    padding-left: 10px;
    position: relative;

    &::before {
      content: ' ';
      width: 3px;
      height: 14px;
      background: #03BF8A;
      position: absolute;
      top: 4px;
      left: 0;
    }
  }

  .detil-box {
    display: flex;
    flex-wrap: wrap;
    margin-top: 16px;

    .detil-item {
      // width: 50%;
      margin-right: 20px;

      .detil-value {
        color: rgba($color: #000000, $alpha: .3);
      }
    }
  }

  .detil-script {
    height: 320px;
    margin-top: 20px;
    background: #F6F9FA;
    border-radius: 4px 4px 4px 4px;
  }

  .detil-log {
    margin-top: 20px;
    padding: 10px;
    height: 320px;
    background: #293134;
    border-radius: 4px 4px 4px 4px;
    font-family: PingFang SC, PingFang SC;
      font-weight: 500;
      font-size: 14px;
      color: #FFFFFF;
  }
}
</style>
