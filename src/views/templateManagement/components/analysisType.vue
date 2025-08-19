<script setup lang="ts">
import { ref } from "vue";
import codeEdit from "@/components/codeEdit/index.vue";
import TypeParser from "@/utils/analysisType";

const value = ref("");
const drawer = ref(false);

const open = () => {
    drawer.value = true;
}

const handleConfirm = () => {
    try {
        emit("close", value.value);
        drawer.value = false;

        const fun = new Function("return " + value.value);
        // let info;
        // info = TypeParser.getType(fun());
        // console.log(info);
        // emit("close", info.type);
        // drawer.value = false;
    } catch (error) {
        console.log(error);
    }
}
const emit = defineEmits(['close'])
defineExpose({
    open
})
</script>

<template>
    <div>
        <el-drawer v-model="drawer" title="类型解析" size="50%">
            <codeEdit v-model="value" :options="{ language: 'json' }" />
            <template #footer>
                <el-button @click="drawer = false">取消</el-button>
                <el-button type="primary" @click="handleConfirm">确定</el-button>
            </template>
        </el-drawer>
    </div>
</template>

<style lang="scss" scoped></style>