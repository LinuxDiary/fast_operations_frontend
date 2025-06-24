<script setup lang="ts">
import { ref } from "vue";
import analysisComponent from "../../../components/analysisComponent/index.vue";
import TypeParser from "@/utils/analysisType";

const drawer = ref(false);
const typeObj = ref<any>({}); // 类型对象
const formData = ref<any>({}); // 表单数据

const open = ({ type, value }: { type: string, value: any }) => {
    drawer.value = true;
    typeObj.value = TypeParser.parseType(type);
    formData.value = TypeParser.typeChange(TypeParser.parseType(type));
};
defineExpose({
    open,
});
</script>

<template>
    <div>
        <el-drawer v-model="drawer" title="预览" size="40%">
            <analysisComponent v-model="formData" :type-obj="typeObj" :disabled="false" />
        </el-drawer>
    </div>
</template>

<style lang="scss" scoped></style>