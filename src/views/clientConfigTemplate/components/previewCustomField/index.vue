<script setup lang="ts">
import { ref } from "vue";
// import analysisComponent from "../../../components/analysisComponent/index.vue";
import CustomFieldRenderer from '@/components/CustomFieldRenderer/index.vue'
const drawer = ref(false);
const typeObj = ref<any>({}); // 类型对象
const formData = ref<any>({}); // 表单数据
const configString = ref<any>()
const open = (data: any) => {
    drawer.value = true;
    configString.value = data

};
defineExpose({
    open,
});
</script>

<template>
    <el-drawer v-model="drawer" title="预览" size="40%">
        <!-- <analysisComponent v-model="formData" :type-obj="typeObj" :disabled="false" /> -->
        <CustomFieldRenderer ref="rendererRef" :config="configString" :validate-on-change="true"
            :show-actions="false" />
    </el-drawer>
</template>

<style lang="scss" scoped></style>