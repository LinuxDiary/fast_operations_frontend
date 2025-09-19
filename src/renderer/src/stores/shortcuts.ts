import { defineStore } from 'pinia';

export const useShortcutsStore = defineStore('shortcuts', {
  state: () => ({
    shortcuts: [] as UI.ShortcutItem[],
  }),

  actions: {
    // 初始化默认快捷方式
    initializeDefaultShortcuts() {
      if (this.shortcuts.length === 0) {
        this.shortcuts = [
          {
            id: '1',
            title: '服务器管理',
            description: '管理和监控服务器状态',
            path: '/serverManage',
            type: 'server',
          },
          // {
          //   id: '2',
          //   title: '项目管理',
          //   description: '创建和管理项目',
          //   path: '/projectManage',
          //   type: 'project',
          // },
          // {
          //   id: '3',
          //   title: '脚本管理',
          //   description: '编写和执行脚本',
          //   path: '/scriptManage',
          //   type: 'script',
          // },
        ];
      }
    },

    // 添加快捷方式
    addShortcut(shortcut: Omit<UI.ShortcutItem, 'id'>) {
      const newShortcut: UI.ShortcutItem = {
        ...shortcut,
        id: Date.now().toString(),
      };
      this.shortcuts.push(newShortcut);
    },

    // 删除快捷方式
    removeShortcut(id: string) {
      const index = this.shortcuts.findIndex(item => item.id === id);
      if (index > -1) {
        this.shortcuts.splice(index, 1);
      }
    },

    // 更新快捷方式
    updateShortcut(id: string, updates: Partial<UI.ShortcutItem>) {
      const index = this.shortcuts.findIndex(item => item.id === id);
      if (index > -1) {
        this.shortcuts[index] = { ...this.shortcuts[index], ...updates };
      }
    },

    // 获取所有快捷方式
    getShortcuts() {
      return this.shortcuts;
    },

    // 根据ID获取快捷方式
    getShortcutById(id: string) {
      return this.shortcuts.find(item => item.id === id);
    },
  },

  persist: {
    storage: localStorage,
    pick: ['shortcuts'],
  },
});
