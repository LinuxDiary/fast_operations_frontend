<script setup lang="ts">
import { ref } from "vue";
import { getCopyClient } from '@/api';
import { ElLoading, ElMessage } from 'element-plus'

const drawer = ref(false);
const editKey = ref("");
const formRef = ref();
const formData = ref({
    config: [{
        name: "",
        desc: "",
    }]
})

let getUpdateList: Function;
const open = (key: string, updateList: Function) => {
    getUpdateList = updateList;
    editKey.value = key;
    drawer.value = true;
    formRef.value?.resetFields();
    formData.value = {
        config: [{
            name: "",
            desc: "",
        }]
    }
};

const handleConfirm = async () => {
    let loadingInstance;
    try {
        await formRef.value?.validate();
        loadingInstance = ElLoading.service({
            text: "提交中..."
        })
        await Promise.all(formData.value.config.map((item) => {
            return getCopyClient({
                ...item,
                key: editKey.value
            })
        }))
        loadingInstance.close();
        drawer.value = false;
        ElMessage.success("复制成功");
        getUpdateList();
    } catch (e) {
        loadingInstance?.close();
    }
};

defineExpose({
    open,
});
</script>

<template>
    <div>
        <el-drawer v-model="drawer" title="复制客户端" size="40%">
            <el-form :model="formData" ref="formRef">
                <el-row :gutter="24">
                    <template v-for="(item, index) in formData.config" :key="index">
                        <el-col :span="9">
                            <el-form-item label="名称" :prop="'config.' + index + '.name'" :rules="{
                                required: true,
                                message: '请输入名称',
                                trigger: 'blur',
                            }">
                                <el-input v-model="item.name" placeholder="请输入名称" clearable />
                            </el-form-item>
                        </el-col>
                        <el-col :span="9">
                            <el-form-item label="描述" :prop="'config.' + index + '.desc'" :rules="{
                                required: true,
                                message: '请输入描述',
                                trigger: 'blur',
                            }">
                                <el-input v-model="item.desc" placeholder="请输入描述" clearable />
                            </el-form-item>
                        </el-col>
                        <el-col :span="6">
                            <el-button type="primary" v-if="index === 0"
                                @click="formData.config.push({ name: '', desc: '' })">增加</el-button>
                            <el-button type="danger" v-if="formData.config.length > 1"
                                @click="formData.config.splice(index, 1)">删除</el-button>
                        </el-col>
                    </template>
                </el-row>
            </el-form>
            <template #footer>
                <el-button @click="drawer = false">取消</el-button>
                <el-button type="primary" @click="handleConfirm">确定</el-button>
            </template>
        </el-drawer>
    </div>
</template>

<style lang="scss" scoped></style>