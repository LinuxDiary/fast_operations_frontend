<template>
    <el-drawer v-model="drawerVisibel" size="50%" :index="99" title="操作日志">


    </el-drawer>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import {useLogStore} from '@/stores/log';
import { storeToRefs } from 'pinia';
const logStore = useLogStore();
const drawerVisibel = storeToRefs(logStore).logDrawerVisibel
</script>