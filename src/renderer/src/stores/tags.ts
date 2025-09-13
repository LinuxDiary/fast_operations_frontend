import { defineStore } from 'pinia';
import { ref } from 'vue';

export interface Tag {
  id: string;
  label: string;
  value: string;
  createdAt: number;
}

/**
 * 标签管理Store
 * 提供标签的增删改查和持久化功能
 */
export const useTagsStore = defineStore(
  'tags',
  () => {
    // 按类型分类的标签列表
    const tagsByType = ref<Record<string, string[]>>({});

    /**
     * 添加新标签
     * @param label 标签显示名称
     * @param type 标签类型（如host、security等）
     * @returns 新创建的标签
     */
    const addTag = (label: string, type: string = 'default'): string => {
      // 确保该类型的标签数组存在
      if (!tagsByType.value[type]) {
        tagsByType.value[type] = [];
      }

      // 检查是否已存在相同的标签
      const existingTag = tagsByType.value[type].find(tag => tag === label);
      if (existingTag) {
        return existingTag;
      }

      const newTag = label;
      tagsByType.value[type].push(newTag);
      return newTag;
    };

    /**
     * 删除标签
     * @param tagId 标签ID
     * @param type 标签类型
     */
    const removeTag = (tagId: string, type: string = 'default') => {
      if (!tagsByType.value[type]) return;

      const index = tagsByType.value[type].findIndex(tag => tag === tagId);
      if (index > -1) {
        tagsByType.value[type].splice(index, 1);
      }
    };

    /**
     * 根据值获取标签
     * @param value 标签值
     * @param type 标签类型
     * @returns 标签对象或undefined
     */
    const getTagByValue = (value: string, type: string = 'default'): string | undefined => {
      if (!tagsByType.value[type]) return undefined;
      return tagsByType.value[type].find(tag => tag === value);
    };

    /**
     * 根据标签名搜索标签
     * @param query 搜索关键词
     * @param type 标签类型
     * @returns 匹配的标签列表
     */
    const searchTags = (query: string, type: string = 'default'): string[] => {
      if (!tagsByType.value[type]) return [];
      if (!query.trim()) return tagsByType.value[type];

      const lowerQuery = query.toLowerCase();
      return tagsByType.value[type].filter(tag => tag.toLowerCase().includes(lowerQuery));
    };

    /**
     * 清空指定类型的标签
     * @param type 标签类型，不传则清空所有
     */
    const clearTags = (type?: string) => {
      if (type) {
        if (tagsByType.value[type]) {
          tagsByType.value[type] = [];
        }
      } else {
        tagsByType.value = {};
      }
    };

    /**
     * 获取指定类型的最近使用标签
     * @param type 标签类型
     * @param limit 返回数量限制
     * @returns 最近的标签列表
     */
    const getRecentTags = (type: string = 'default', limit: number = 10): string[] => {
      if (!tagsByType.value[type]) return [];
      return [...tagsByType.value[type]].slice(0, limit);
    };

    /**
     * 获取指定类型的所有标签
     * @param type 标签类型
     * @returns 标签列表
     */
    const getTagsByType = (type: string): string[] => {
      return tagsByType.value[type] || [];
    };

    return {
      tagsByType,
      addTag,
      removeTag,
      getTagByValue,
      searchTags,
      clearTags,
      getRecentTags,
      getTagsByType,
    };
  },
  {
    persist: {
      storage: localStorage,
      pick: ['tagsByType'],
    },
  }
);
