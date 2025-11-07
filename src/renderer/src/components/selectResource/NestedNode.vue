<template>
  <div class="nested-node" :class="{ 'is-directory': isDirectory }" :style="{ marginLeft: `${level * 16}px` }">
    <div class="resource-item" :class="isDirectory ? 'resource-item-folder' : 'resource-item-file'">
      <el-icon class="resource-item-icon" @click.stop="onToggle">
        <Folder v-if="isDirectory" />
        <Document v-else />
      </el-icon>
      <el-tag
        size="small"
        :class="isDirectory ? 'tag-directory' : 'tag-file'"
        class="resource-type-tag"
        style="transform: translateY(3px)"
      >
        {{ isDirectory ? '文件夹' : '文件' }}
      </el-tag>
      <FileNameDisplay :path="node.path" :maxWidth="'300px'" :type="isDirectory ? 'directory' : 'file'" />
      <el-icon v-if="isDirectory" class="expand-icon" @click.stop="onToggle">
        <Loading v-if="node.loading" />
        <ArrowDown v-else-if="node.expanded" />
        <ArrowRight v-else />
      </el-icon>
    </div>

    <!-- 子节点容器，卡片式包裹 -->
    <div v-if="isDirectory && node.expanded" class="children-container">
      <NestedNode v-for="child in node.children" :key="child.id" :node="child" :level="level + 1" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Folder, Document, Loading, ArrowRight, ArrowDown } from '@element-plus/icons-vue';
import FileNameDisplay from '@/components/FileNameDisplay/index.vue';
import { resourceSpace } from '@/api/internal';
import { joinPath } from '@/utils/path';
import type { ResourceNode } from '@/types/typeTeam/select-resource';
import type { ResourceInfo } from '@/types/typeTeam/resource-management';

interface Props {
  node: ResourceNode;
  level: number;
}
const props = defineProps<Props>();

const isDirectory = computed(() => props.node.type === 'directory');

const onToggle = async (): Promise<void> => {
  if (!isDirectory.value) return;

  const node = props.node;
  if (node.expanded) {
    node.expanded = false;
    node.children = [];
    return;
  }

  node.loading = true;
  try {
    // 当前目录路径用于查询子项
    const queryData = {
      page: 1,
      pageSize: 100,
      rs_name: '',
      rs_type: '',
      rs_path: node.path, // 目录路径（以/结尾）
      rs_id: '',
    };
    const res = await resourceSpace.getResourceList(queryData);
    const list: ResourceInfo[] = res.list || [];

    // 将返回的资源转换为树节点
    node.children = list.map((item: ResourceInfo) => {
      const type = (item.rs_type || 'file') as ResourceNode['type'];
      const isDir = type === 'directory';
      const name = item.rs_name || '';
      const childPath = joinPath(node.path, name, { ensureTrailingSlash: isDir });
      const displayPath = isDir ? childPath : childPath.replace(/\/+$/, '');
      return {
        id: String(item.rs_id || item.id || `${node.id}_${name}`),
        name,
        type,
        path: displayPath,
        parentPath: node.path,
        expanded: false,
        loading: false,
        children: isDir ? [] : undefined,
      } satisfies ResourceNode;
    });
    node.expanded = true;
  } catch (error) {
    console.error('加载子目录失败:', error);
  } finally {
    node.loading = false;
  }
};
</script>

<style scoped lang="scss">
.nested-node {
  .resource-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 4px 12px;
    border-radius: 6px;
    border: 1px solid #e9ecef;
    background-color: #f8f9fa;
    margin-bottom: 3px;

    .resource-item-icon {
      font-size: 18px;
      color: #606266;
      cursor: pointer;
    }

    .resource-type-tag {
      &.tag-directory {
        color: #2495ff;
        background: rgba(36, 149, 255, 0.2);
      }
      &.tag-file {
        color: #37cba2;
      }
    }

    .expand-icon {
      margin-left: auto;
      cursor: pointer;
      color: #606266;
    }
  }

  .children-container {
    margin: 6px 0 6px 10px;
    padding: 2px;
    border-left: 2px solid #e4e7ed;
    border-radius: 6px;
    background-color: #ffffff;
  }
}
</style>
