import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Tag {
  id: string
  label: string
  value: string
  createdAt: number
}

/**
 * 标签管理Store
 * 提供标签的增删改查和持久化功能
 */
export const useTagsStore = defineStore('tags', () => {
  // 标签列表
  const tags = ref<Tag[]>([
    { id: '1', label: '主机', value: 'host', createdAt: Date.now() },
    { id: '2', label: '集群', value: 'cluster', createdAt: Date.now() }
  ])

  /**
   * 添加新标签
   * @param label 标签显示名称
   * @param value 标签值（可选，默认使用label）
   * @returns 新创建的标签
   */
  const addTag = (label: string, value?: string): Tag => {
    const tagValue = value || label.toLowerCase().replace(/\s+/g, '_')
    
    // 检查是否已存在相同的标签
    const existingTag = tags.value.find(tag => tag.value === tagValue || tag.label === label)
    if (existingTag) {
      return existingTag
    }

    const newTag: Tag = {
      id: Date.now().toString(),
      label,
      value: tagValue,
      createdAt: Date.now()
    }

    tags.value.push(newTag)
    return newTag
  }

  /**
   * 删除标签
   * @param tagId 标签ID
   */
  const removeTag = (tagId: string) => {
    const index = tags.value.findIndex(tag => tag.id === tagId)
    if (index > -1) {
      tags.value.splice(index, 1)
    }
  }

  /**
   * 根据值获取标签
   * @param value 标签值
   * @returns 标签对象或undefined
   */
  const getTagByValue = (value: string): Tag | undefined => {
    return tags.value.find(tag => tag.value === value)
  }

  /**
   * 根据标签名搜索标签
   * @param query 搜索关键词
   * @returns 匹配的标签列表
   */
  const searchTags = (query: string): Tag[] => {
    if (!query.trim()) return tags.value
    
    const lowerQuery = query.toLowerCase()
    return tags.value.filter(tag => 
      tag.label.toLowerCase().includes(lowerQuery) ||
      tag.value.toLowerCase().includes(lowerQuery)
    )
  }

  /**
   * 清空所有标签
   */
  const clearTags = () => {
    tags.value = []
  }

  /**
   * 获取最近使用的标签（按创建时间排序）
   * @param limit 返回数量限制
   * @returns 最近的标签列表
   */
  const getRecentTags = (limit: number = 10): Tag[] => {
    return [...tags.value]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit)
  }

  return {
    tags,
    addTag,
    removeTag,
    getTagByValue,
    searchTags,
    clearTags,
    getRecentTags
  }
}, {
  persist: {
    storage: localStorage,
    pick: ['tags']
  }
})