<script setup lang="ts">
import analysisComponent from "../../components/analysisComponent/index.vue";
import { ElMessageBox, ElInput } from "element-plus";
import CustomField from "@/components/customField/index.vue";

const props = defineProps({
    typeObj: {
        type: Object,
        required: true
    },
    disabled: {
        type: Boolean,
        default: false
    }
})

const model = defineModel<any>()

const addItem = () => {
    model.value.push(typeChange(props.typeObj.elementType));
}

const removeItem = (index: number) => {
    model.value.splice(index, 1);
}

const handleBatchAdd = () => {
    ElMessageBox.prompt("", "批量添加", {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        showCancelButton: true,
        center: true,
        inputType: "textarea",
        inputPlaceholder: "请输入",
    }).then(({ value }) => {
        if (value) {
            model.value = model.value.concat(value.split(/\n/));
        }
    }).catch(() => false)
};

const typeChange = (obj: any): any => {
    switch (obj.type) {
        case "array":
            return [typeChange(obj.elementType)];
        case "object":
            let data: any = {};
            for (let i = 0; i < obj.fields.length; i++) {
                data[obj.fields[i].key] = typeChange(obj.fields[i].type);
            }
            return data;
        case "boolean":
            return true;
        default:
            return "";
    }
}
</script>

<template>
    <div class="analysis-component">
        <el-input v-if="typeObj.type === 'string'" :disabled="disabled" v-model="model" clearable style="width:400px" />
        <el-input v-if="typeObj.type === 'textarea'" type="textarea" :disabled="disabled" v-model="model" clearable />
        <el-input v-if="typeObj.type === 'number'" :disabled="disabled" v-model.number="model" type="number" />
        <el-switch v-if="typeObj.type === 'boolean'" :disabled="disabled" :model-value="model === true"
            @change="(val: any) => model = val" />
        <el-date-picker v-if="typeObj.type === 'date'" :disabled="disabled" v-model="model" :editable="false"
            type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择日期" />
        <el-date-picker v-if="typeObj.type === 'datetimerange'" :disabled="disabled" v-model="model" :editable="false"
            type="datetimerange" value-format="YYYY-MM-DD HH:mm:ss" start-placeholder="请选择开始日期"
            end-placeholder="请选择结束日期" style="width: 380px;" />
        <div v-if="typeObj.type === 'custom'">
            <el-card>
                <!-- 自定义属性{{ typeObj.custom }} -->
                <CustomField :fields="typeObj.custom" v-model="model" />
            </el-card>
        </div>
        <div v-if="typeObj.type === 'object'">
            <el-card>
                <div style="margin-bottom: 20px;" v-for="field in typeObj.fields" :key="field.key">
                    <label>{{ field.key }}:</label>
                    <analysisComponent v-model="model[field.key]" :disabled="disabled" :typeObj="field.type" />
                </div>
            </el-card>
        </div>
        <div v-if="typeObj.type === 'array'">
            <el-card>

                <div v-if="!disabled" style="display: flex;justify-content: space-between;">
                    <el-button type="primary" @click="addItem">添加</el-button>
                    <el-button type="primary"
                        v-if="typeObj.elementType.type !== 'object' && typeObj.elementType.type !== 'array'"
                        @click="handleBatchAdd">批量添加</el-button>
                </div>
                <el-divider v-if="!disabled" />
                <el-row class="item-list" :gutter="24" v-for="(item, index) in model" :key="index">
                    <el-col :span="17">
                        <analysisComponent v-model="model[index]" :disabled="disabled" :typeObj="typeObj.elementType" />
                    </el-col>
                    <el-col :span="7" v-if="!disabled">
                        <div style="display: flex;align-items: center;height: 100%;">
                            <el-button type="danger" @click="removeItem(index)">删除</el-button>
                        </div>
                    </el-col>
                </el-row>
            </el-card>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.item-list {
    margin-bottom: 10px;
    padding-bottom: 10px;
    // border-bottom: 1px dashed #999;
}

.item-list:last-child {
    border-bottom: none;
}

.analysis-component {
    width: 100%;
    // overflow: auto;
}
</style>