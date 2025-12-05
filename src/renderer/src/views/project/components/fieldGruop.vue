<template>
  <div class="fields-container">
    <div class="custom-fields-groups">
      <div class="group-header">
        <span class="group-title">字段分组</span>
      </div>
      <VueDraggable
        v-if="fieldGroups.length > 0"
        v-model="fieldGroups"
        :animation="150"
        ghostClass="ghost"
        class="field-groups-list"
        handle=".field-group-header"
        @update:modelValue="handleGroupDragUpdate"
        item-key="id"
      >
        <div v-for="(group, index) in fieldGroups" :key="group.id" class="field-group-item">
          <div class="field-group-header">
            <!-- 折叠/展开图标 -->
            <el-icon @click="toggleGroupCollapse(index)" class="collapse-group-icon">
              <ArrowDown v-if="!group.isCollapsed" />
              <ArrowRight v-else />
            </el-icon>
            <!-- 非编辑状态：显示分组名和编辑图标 -->
            <div v-if="!group.isEditing" class="group-name-display">
              <span class="group-name-text">{{ group.name || '未命名分组' }}</span>
              <el-icon @click="handleEditGroupName(index)" class="edit-group-icon">
                <Edit />
              </el-icon>
            </div>
            <!-- 编辑状态：显示输入框和确认/取消按钮 -->
            <div v-else class="group-name-edit">
              <el-input
                v-model="group.name"
                placeholder="请输入分组名"
                class="group-name-input"
                @keyup.enter="handleConfirmGroupNameChange(index)"
                @keyup.esc="handleCancelGroupNameChange(index)"
                @blur="handleConfirmGroupNameChange(index)"
                clearable
              />
              <el-button
                size="small"
                type="success"
                @click="handleConfirmGroupNameChange(index)"
                class="confirm-group-btn"
              >
                确认
              </el-button>
            </div>
            <el-button size="small" text @click="copyGroupJson(index)"
              ><el-icon size="14" style="margin-right: 4px"> <DocumentCopy /> </el-icon
              ><span style="transform: translateY(1px)">复制</span></el-button
            >
            <el-button size="small" type="danger" @click="handleRemoveFieldGroup(index)" class="remove-group-btn">
              <el-icon size="12" style="margin-right: 4px; transform: translateY(-1px)"> <Delete /> </el-icon>删除
            </el-button>
          </div>
          <div v-if="!group.isCollapsed" class="field-group-content">
            <DataEditor v-model="formData.config[group.name]" />
          </div>
        </div>
      </VueDraggable>

      <div v-else class="empty-groups">
        <!-- <el-empty description="暂无字段分组，点击添加分组按钮添加" :image-size="80" /> -->

        <span style="color: #f39c12"> 暂无字段分组，点击添加分组按钮添加!!!</span>
      </div>
      <el-button size="small" type="primary" @click="handleAddFieldGroup">添加分组</el-button>
    </div>
  </div>
</template>
<script setup lang="ts">
import DataEditor from '@/components/DataEditor/index.vue';
import { computed, nextTick, ref, watch } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { ArrowDown, ArrowRight, Edit, Delete, DocumentCopy } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

interface Props {
  formData: any;
}
// 处理分组拖拽排序
const handleGroupDragUpdate = async (newValue: any[]) => {
  // 确保数据同步更新
  await nextTick();

  // 更新原始分组名映射，保持索引与分组的对应关系
  const newMap = new Map<number, string>();
  newValue.forEach((group, index) => {
    newMap.set(index, group.name);
  });
  originalGroupNames.value = newMap;

  console.log(
    '分组拖拽排序完成:',
    newValue.map(g => g.name)
  );
};

// 删除字段分组
const handleRemoveFieldGroup = (index: number) => {
  const groupName = fieldGroups.value[index].name;
  fieldGroups.value.splice(index, 1);
  // 清理原始分组名记录
  originalGroupNames.value.delete(index);
  // 重新调整后续索引的映射
  const newMap = new Map();
  originalGroupNames.value.forEach((value, key) => {
    if (key > index) {
      newMap.set(key - 1, value);
    } else if (key < index) {
      newMap.set(key, value);
    }
  });
  originalGroupNames.value = newMap;
  // 从formData.config中删除对应的分组
  if (formData.value.config && formData.value.config[groupName]) {
    delete formData.value.config[groupName];
  }
};

// 开始编辑分组名
const handleEditGroupName = (index: number) => {
  fieldGroups.value[index].isEditing = true;
  // 保存当前名称作为临时备份
  fieldGroups.value[index].tempName = fieldGroups.value[index].name;
};

// 确认保存分组名修改
const handleConfirmGroupNameChange = (index: number) => {
  const group = fieldGroups.value[index];
  // 如果名称为空，恢复原名称
  if (!group.name || !group.name.trim()) {
    group.name = group.tempName || '';
  }

  // 执行名称变化处理逻辑
  handleGroupNameChange(index);

  // 退出编辑状态
  group.isEditing = false;
  delete group.tempName;
};

// 取消编辑分组名
const handleCancelGroupNameChange = (index: number) => {
  const group = fieldGroups.value[index];
  // 恢复原名称
  group.name = group.tempName || group.name;
  // 退出编辑状态
  group.isEditing = false;
  delete group.tempName;
};

// 切换分组折叠状态
const toggleGroupCollapse = (index: number) => {
  fieldGroups.value[index].isCollapsed = !fieldGroups.value[index].isCollapsed;
};

const copyGroupJson = async (index: number) => {
  const group = fieldGroups.value[index];
  const name = group?.name?.trim();
  if (!name) {
    ElMessage.error('分组名为空，无法复制');
    return;
  }
  const groupData = formData.value.config?.[name] ?? {};
  const jsonStr = JSON.stringify({ [name]: groupData }, null, 2);
  try {
    await navigator.clipboard.writeText(jsonStr);
    ElMessage.success('分组JSON已复制');
  } catch {
    const textArea = document.createElement('textarea');
    textArea.value = jsonStr;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('分组JSON已复制');
    } catch {
      ElMessage.error('复制失败，请手动复制');
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

// 处理分组名称变化
const handleGroupNameChange = (index: number) => {
  const group = fieldGroups.value[index];
  const newGroupName = group.name;
  const originalGroupName = originalGroupNames.value.get(index);

  // 确保formData.config存在
  if (!formData.value.config) {
    formData.value.config = {};
  }

  // 如果分组名发生了变化且原分组名存在
  if (originalGroupName !== undefined && originalGroupName !== newGroupName) {
    // 保存原分组的内容
    const originalContent = formData.value.config[originalGroupName] || {};

    // 如果新分组名不为空
    if (newGroupName && newGroupName.trim()) {
      // 将原分组内容迁移到新分组名下
      formData.value.config[newGroupName] = originalContent;

      // 删除原分组（如果原分组名不为空）
      if (originalGroupName && originalGroupName.trim()) {
        delete formData.value.config[originalGroupName];
      }

      // 更新原始分组名记录
      originalGroupNames.value.set(index, newGroupName);
    } else {
      // 如果新分组名为空，保持原有内容但不创建新键
      if (!formData.value.config['']) {
        formData.value.config[''] = originalContent;
      }
      // 删除原分组（如果原分组名不为空）
      if (originalGroupName && originalGroupName.trim()) {
        delete formData.value.config[originalGroupName];
      }
      // 更新原始分组名记录
      originalGroupNames.value.set(index, '');
    }

    // 强制触发响应式更新
    nextTick(() => {
      // 触发config对象的深度更新
      formData.value.config = { ...formData.value.config };
    });
  } else {
    // 如果是首次设置分组名或分组名没有变化，确保config中有对应的键
    if (!formData.value.config[newGroupName]) {
      formData.value.config[newGroupName] = {};
    }
    // 更新原始分组名记录
    originalGroupNames.value.set(index, newGroupName);
  }
};

// 将后端格式转换为页面格式（兼容旧版对象与新版数组）
const convertToPageFormat = (backendConfig: any) => {
  const groupOrderMap = new Map<string, number>();
  const groupFieldsMap = new Map<string, Record<string, any>>();

  // 新版：数组格式 [{ param_key, param_value, param_group, description, param_type, sort, security_level }]
  if (Array.isArray(backendConfig)) {
    backendConfig.forEach((item: any) => {
      if (!item || typeof item !== 'object') return;
      const fieldName = item.param_key;
      const groupName = item.param_group || '默认分组';
      const order = item.sort;

      if (typeof order === 'number' && !groupOrderMap.has(groupName)) {
        groupOrderMap.set(groupName, order);
      }

      if (!groupFieldsMap.has(groupName)) {
        groupFieldsMap.set(groupName, {});
      }

      groupFieldsMap.get(groupName)![fieldName] = {
        type: item.param_type || 'constant',
        content: item.param_value,
        description: item.description,
        form_str: item.param_str || '',
      };
    });
  } else if (backendConfig && typeof backendConfig === 'object') {
    // 旧版：对象格式 { key: { type, content, description, group, groupOrder } }
    Object.keys(backendConfig).forEach(fieldName => {
      const fieldData = backendConfig[fieldName];
      if (fieldData && typeof fieldData === 'object') {
        const groupName = fieldData.group || '默认分组';
        const order = fieldData.groupOrder;

        if (order !== undefined && !groupOrderMap.has(groupName)) {
          groupOrderMap.set(groupName, order);
        }

        if (!groupFieldsMap.has(groupName)) {
          groupFieldsMap.set(groupName, {});
        }

        const { group, groupOrder, ...fieldDataWithoutGroup } = fieldData;
        groupFieldsMap.get(groupName)![fieldName] = fieldDataWithoutGroup;
      }
    });
  } else {
    return {};
  }

  // 按groupOrder排序分组
  const sortedGroups = Array.from(groupOrderMap.entries())
    .sort((a, b) => a[1] - b[1])
    .map(entry => entry[0]);

  // 添加没有groupOrder/sort的分组
  groupFieldsMap.forEach((_, groupName) => {
    if (!groupOrderMap.has(groupName)) {
      sortedGroups.push(groupName);
    }
  });

  const pageConfig: Record<string, Record<string, any>> = {};
  sortedGroups.forEach(groupName => {
    pageConfig[groupName] = groupFieldsMap.get(groupName) || {};
  });
  return pageConfig;
};

// 保存原始分组名，用于处理分组名变化时的数据迁移
const originalGroupNames = ref<Map<number, string>>(new Map());
// 字段分组相关
const fieldGroups = ref<any>([]);
// const fieldGroups = defineModel<any>({
//   default: () => [],
// });
// const formData = ref<any>({
//   config: {},
// });
const formData = defineModel<any>({
  default: () => ({
    config: {},
  }),
});
// 初始化字段分组
const initFieldGroups = (config: any) => {
  if (config) {
    formData.value.config = convertToPageFormat(config);
  }
  fieldGroups.value = [];
  originalGroupNames.value.clear();
  if (formData.value.config && typeof formData.value.config === 'object') {
    // Object.keys会保持convertToPageFormat中已经排序的分组顺序
    Object.keys(formData.value.config).forEach((key, index) => {
      const groupId = `group_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`;
      fieldGroups.value.push({
        id: groupId,
        name: key,
        isEditing: false, // 已存在的分组默认不处于编辑状态
        isCollapsed: false, // 已存在的分组默认展开
      });
      // 初始化原始分组名记录
      originalGroupNames.value.set(index, key);
    });
  }
};

// 添加字段分组
const handleAddFieldGroup = () => {
  const groupName = '';
  const newIndex = fieldGroups.value.length;
  const groupId = `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  fieldGroups.value.push({
    id: groupId,
    name: groupName,
    isEditing: true, // 新添加的分组默认为编辑状态
    isCollapsed: false, // 新添加的分组默认展开
  });
  // 记录原始分组名
  originalGroupNames.value.set(newIndex, groupName);
  // 同步到formData.config
  if (!formData.value.config) {
    formData.value.config = {};
  }
  formData.value.config[groupName] = {};
};
//返回后端所需要的格式
const getBackendFormat = () => {
  // 清理空的分组名
  if (formData.value.config) {
    const validConfig: any = {};
    fieldGroups.value.forEach(group => {
      if (group.name && group.name.trim()) {
        validConfig[group.name] = formData.value.config[group.name] || {};
      }
    });
    formData.value.config = validConfig;
  }
  return convertToBackendFormat(formData.value.config);
};
// 将页面格式转换为后端接口格式（输出新版数组格式）
const convertToBackendFormat = (pageConfig: any) => {
  const result: Array<{
    param_key: string;
    param_value: unknown;
    param_group: string;
    description?: string;
    param_type?: string;
    security_level: string;
    sort: number;
    form_str?: string;
  }> = [];

  if (!pageConfig || typeof pageConfig !== 'object') {
    return result;
  }

  const groupOrderMap = new Map<string, number>();
  fieldGroups.value.forEach((group: any, index: number) => {
    groupOrderMap.set(group.name, index);
  });

  Object.keys(pageConfig).forEach(groupName => {
    const groupFields = pageConfig[groupName];
    if (groupFields && typeof groupFields === 'object') {
      const groupOrder = groupOrderMap.get(groupName) ?? 0;
      Object.keys(groupFields).forEach(fieldName => {
        const fieldData = groupFields[fieldName];
        if (fieldData && typeof fieldData === 'object') {
          result.push({
            param_key: fieldName,
            param_value: fieldData.content,
            param_group: groupName,
            description: fieldData.description,
            param_type: fieldData.type,
            security_level: 'NORMAL',
            sort: groupOrder,
            form_str: fieldData.form_str || '',
          });
        }
      });
    }
  });

  return result;
};
defineExpose({ initFieldGroups, getBackendFormat });
</script>

<style scoped lang="scss">
.fields-container {
  width: 100%;

  .custom-fields-groups {
    .group-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      // padding: 12px;
      padding-left: 12px;
      background-color: #f8f9fa;
      border-radius: 6px;

      .group-title {
        font-weight: 500;
        color: #303133;
      }
    }

    .field-groups-list {
      .field-group-item {
        margin-bottom: 20px;
        border: 1px solid #e4e7ed;
        border-radius: 8px;
        overflow: hidden;

        .field-group-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background-color: #f5f7fa;
          border-bottom: 1px solid #e4e7ed;

          .collapse-group-icon {
            flex-shrink: 0;
            cursor: pointer;
            color: #606266;
            font-size: 16px;
            margin-right: 8px;
            transition: all 0.3s;

            &:hover {
              color: #409eff;
              transform: scale(1.1);
            }
          }

          .group-name-display {
            display: flex;
            align-items: center;
            flex: 1;
            margin-right: 12px;

            .group-name-text {
              font-weight: 500;
              color: #303133;
              margin-right: 7px;
              // min-width: 60px;
            }

            .edit-group-icon {
              flex-shrink: 0;
              cursor: pointer;
              color: #1abf8a;
              font-size: 16px;
              transition: color 0.3s;

              &:hover {
                color: #66b1ff;
              }
            }
          }

          .group-name-edit {
            display: flex;
            align-items: center;
            flex: 1;
            margin-right: 12px;
            gap: 8px;

            .group-name-input {
              flex: 1;
            }

            .confirm-group-btn,
            .cancel-group-btn {
              flex-shrink: 0;
            }
          }

          .remove-group-btn {
            flex-shrink: 0;
          }
        }

        .field-group-content {
          padding: 16px;
          background-color: #ffffff;
          transition: all 0.3s ease;
          overflow: hidden;
        }
      }
    }

    .empty-groups {
      text-align: center;
      padding: 40px 20px;
    }
  }
}
</style>
