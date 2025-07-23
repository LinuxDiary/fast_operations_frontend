<script setup lang="ts">
import { ref } from "vue";
import CustomFieldRenderer from '@/components/CustomFieldRenderer/index.vue'
const drawer = ref(false);
const configString = ref<any>()
/**
 * 打开预览抽屉
 * @param data 配置数据字符串
 */
const open = (data: any) => {
    drawer.value = true;
    try {
        // 如果传入的是字符串，需要解析为对象
        configString.value = typeof data === 'string' ? JSON.parse(data) : data;
    } catch (error) {
        console.error('解析配置数据失败:', error);
        configString.value = [];
    }
};
defineExpose({
    open,
});
</script>

<template>
    <el-drawer v-model="drawer" title="预览" size="40%">
        <CustomFieldRenderer ref="rendererRef" :config="configString" :validate-on-change="true"
            :show-actions="false" />
    </el-drawer>
</template>

<style lang="scss" scoped></style>
