/**
 * 状态管理配置接口
 */
export interface StateManagerConfig {
  /** 是否启用持久化存储 */
  enablePersistence?: boolean;
  /** 存储键前缀 */
  storagePrefix?: string;
  /** 是否启用调试模式 */
  debug?: boolean;
  /** 存储类型 */
  storageType?: 'localStorage' | 'sessionStorage' | 'both';
  /** 状态序列化器 */
  serializer?: {
    serialize: (value: any) => string;
    deserialize: (value: string) => any;
  };
}

/**
 * 全局状态管理抽象基类
 * 提供数据存储、修改和持久化功能，不依赖Vue相关API
 */
export abstract class GlobalStateManager<TState extends Record<string, any>> {
  // 内部状态
  protected _state: TState;

  // 配置选项
  protected config: Required<StateManagerConfig>;

  // 状态管理器名称（用于调试和存储）
  protected abstract readonly name: string;

  // 存储键名映射
  protected abstract readonly STORAGE_KEYS: Record<string, string>;

  constructor(initialState: TState, config: StateManagerConfig = {}) {
    // 合并配置
    this.config = {
      enablePersistence: true,
      storagePrefix: 'global_state',
      debug: import.meta.env.DEV ,
      storageType: 'localStorage',
      serializer: {
        serialize: JSON.stringify,
        deserialize: JSON.parse
      },
      ...config
    };

    // 初始化状态
    this._state = this.createInitialState(initialState);

    // 从存储恢复状态
    if (this.config.enablePersistence) {
      this.initFromStorage();
    }

    // 调试信息
    if (this.config.debug) {
      // 由于name是抽象属性,在构造函数中延迟输出日志
      setTimeout(() => {
        console.log(`[${this.name}] StateManager initialized:`, this.getState());
      });
    }
  }

  /**
   * 创建初始状态（子类可重写以添加默认值处理）
   */
  protected createInitialState(initialState: TState): TState {
    return this.deepClone(initialState);
  }

  /**
   * 从本地存储初始化状态（子类需要实现具体逻辑）
   */
  protected abstract initFromStorage(): void;

  /**
   * 获取当前状态的只读副本
   */
  getState(): Readonly<TState> {
    return this.deepClone(this._state);
  }

  /**
   * 获取状态的原始引用（内部使用）
   */
  protected getRawState(): TState {
    return this._state;
  }

  /**
   * 更新状态
   * @param updates 状态更新对象或更新函数
   */
  updateState(updates: Partial<TState> | ((state: TState) => Partial<TState>)): void {
    try {
      const newUpdates = typeof updates === 'function' ? updates(this._state) : updates;

      // 应用更新
      Object.assign(this._state, newUpdates);

      // 持久化状态
      if (this.config.enablePersistence) {
        this.persistToStorage();
      }

      // 调试信息
      if (this.config.debug) {
        console.log(`[${this.name}] State updated:`, {
          updates: newUpdates,
          newState: this.getState()
        });
      }
    } catch (error) {
      console.error(`[${this.name}] State update failed:`, error);
      throw error;
    }
  }

  /**
   * 重置状态到初始值（子类需要实现）
   */
  abstract reset(): void;

  /**
   * 清除状态（子类需要实现）
   */
  abstract clear(): void;

  /**
   * 持久化状态到存储（子类可重写以实现自定义持久化逻辑）
   */
  protected persistToStorage(): void {
    if (!this.config.enablePersistence) return;

    try {
      const storageKey = `${this.config.storagePrefix}_${this.name}`;
      const serializedState = this.config.serializer.serialize(this.getState());

      this.setStorageItem(storageKey, serializedState);

      if (this.config.debug) {
        console.log(`[${this.name}] State persisted to storage`);
      }
    } catch (error) {
      console.warn(`[${this.name}] Failed to persist state:`, error);
    }
  }

  /**
   * 从存储恢复状态
   * @param storageKey 存储键名
   */
  protected restoreFromStorage(storageKey: string): any {
    try {
      const serializedState = this.getStorageItem(storageKey);

      if (serializedState) {
        const restoredState = this.config.serializer.deserialize(serializedState);

        // 验证恢复的状态
        if (this.validateRestoredState(restoredState)) {
          if (this.config.debug) {
            console.log(`[${this.name}] State restored from storage:`, restoredState);
          }
          return restoredState;
        }
      }
    } catch (error) {
      console.warn(`[${this.name}] Failed to restore state from ${storageKey}:`, error);
    }
    return null;
  }

  /**
   * 验证从存储恢复的状态（子类可重写）
   * @param state 恢复的状态
   */
  protected validateRestoredState(state: any): boolean {
    return state && typeof state === 'object';
  }

  /**
   * 清除存储的状态
   */
  clearStorage(): void {
    try {
      const storageKey = `${this.config.storagePrefix}_${this.name}`;
      this.removeStorageItem(storageKey);

      // 清除所有相关的存储键
      Object.values(this.STORAGE_KEYS).forEach(key => {
        this.removeStorageItem(key);
      });

      if (this.config.debug) {
        console.log(`[${this.name}] Storage cleared`);
      }
    } catch (error) {
      console.warn(`[${this.name}] Failed to clear storage:`, error);
    }
  }

  /**
   * 销毁状态管理器
   */
  destroy(): void {
    this.clearStorage();

    if (this.config.debug) {
      console.log(`[${this.name}] StateManager destroyed`);
    }
  }

  /**
   * 深度克隆对象
   */
  protected deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (obj instanceof Date) {
      return new Date(obj.getTime()) as any;
    }

    if (obj instanceof Array) {
      return obj.map(item => this.deepClone(item)) as any;
    }

    if (typeof obj === 'object') {
      const cloned = {} as any;
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          cloned[key] = this.deepClone(obj[key]);
        }
      }
      return cloned;
    }

    return obj;
  }

  // 存储操作方法
  protected setStorageItem(key: string, value: string): void {
    try {
      if (this.config.storageType === 'localStorage' || this.config.storageType === 'both') {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, value);
        }
      }

      if (this.config.storageType === 'sessionStorage' || this.config.storageType === 'both') {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(key, value);
        }
      }
    } catch (error) {
      console.warn(`[${this.name}] Storage set failed for key ${key}:`, error);
    }
  }

  protected getStorageItem(key: string): string | null {
    try {
      let value: string | null = null;

      if (this.config.storageType === 'localStorage' || this.config.storageType === 'both') {
        if (typeof localStorage !== 'undefined') {
          value = localStorage.getItem(key);
          if (value) return value;
        }
      }

      if (this.config.storageType === 'sessionStorage' || this.config.storageType === 'both') {
        if (typeof sessionStorage !== 'undefined') {
          value = sessionStorage.getItem(key);
          if (value) return value;
        }
      }

      return value;
    } catch (error) {
      console.warn(`[${this.name}] Storage get failed for key ${key}:`, error);
      return null;
    }
  }

  protected removeStorageItem(key: string): void {
    try {
      if (this.config.storageType === 'localStorage' || this.config.storageType === 'both') {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(key);
        }
      }

      if (this.config.storageType === 'sessionStorage' || this.config.storageType === 'both') {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(key);
        }
      }
    } catch (error) {
      console.warn(`[${this.name}] Storage remove failed for key ${key}:`, error);
    }
  }
}

/**
 * 创建状态管理器的工厂函数
 * @param name 状态管理器名称
 * @param initialState 初始状态
 * @param storageKeys 存储键名映射
 * @param config 配置选项
 */
export function createStateManager<TState extends Record<string, any>>(
  name: string,
  initialState: TState,
  storageKeys: Record<string, string>,
  config?: StateManagerConfig
) {
  class ConcreteStateManager extends GlobalStateManager<TState> {
    protected readonly name = name;
    protected readonly STORAGE_KEYS = storageKeys;

    protected initFromStorage(): void {
      // 默认实现：从主存储键恢复完整状态
      const mainStorageKey = `${this.config.storagePrefix}_${this.name}`;
      const restoredState = this.restoreFromStorage(mainStorageKey);

      if (restoredState) {
        Object.assign(this._state, restoredState);
      }
    }

    reset(): void {
      this._state = this.createInitialState({} as TState);
      if (this.config.enablePersistence) {
        this.persistToStorage();
      }
    }

    clear(): void {
      this._state = {} as TState;
      this.clearStorage();
    }
  }

  return new ConcreteStateManager(initialState, config);
}
