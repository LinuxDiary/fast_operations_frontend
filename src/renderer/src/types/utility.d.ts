// 工具类型声明文件

declare namespace Utility {
  // 通用回调函数类型
  type Callback<T = void> = () => T;
  type CallbackWithParam<P, T = void> = (param: P) => T;
  type CallbackWithParams<P extends any[], T = void> = (...params: P) => T;

  // 异步回调函数类型
  type AsyncCallback<T = void> = () => Promise<T>;
  type AsyncCallbackWithParam<P, T = void> = (param: P) => Promise<T>;
  type AsyncCallbackWithParams<P extends any[], T = void> = (...params: P) => Promise<T>;

  // 事件处理函数类型
  type EventHandler<E = Event> = (event: E) => void;
  type AsyncEventHandler<E = Event> = (event: E) => Promise<void>;

  // 验证函数类型
  type Validator<T> = (value: T) => boolean;
  type AsyncValidator<T> = (value: T) => Promise<boolean>;
  type ValidatorWithMessage<T> = (value: T) => { valid: boolean; message?: string };

  // 过滤函数类型
  type Filter<T> = (item: T) => boolean;
  type FilterWithIndex<T> = (item: T, index: number) => boolean;
  type FilterWithArray<T> = (item: T, index: number, array: T[]) => boolean;

  // 映射函数类型
  type Mapper<T, R> = (item: T) => R;
  type MapperWithIndex<T, R> = (item: T, index: number) => R;
  type MapperWithArray<T, R> = (item: T, index: number, array: T[]) => R;

  // 比较函数类型
  type Comparator<T> = (a: T, b: T) => number;
  type EqualityComparator<T> = (a: T, b: T) => boolean;

  // 归约函数类型
  type Reducer<T, R> = (accumulator: R, current: T) => R;
  type ReducerWithIndex<T, R> = (accumulator: R, current: T, index: number) => R;
  type ReducerWithArray<T, R> = (accumulator: R, current: T, index: number, array: T[]) => R;

  // 工具类型
  type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
  };

  type DeepRequired<T> = {
    [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P];
  };

  type DeepReadonly<T> = {
    readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
  };

  type Nullable<T> = T | null;
  type Optional<T> = T | undefined;
  type Maybe<T> = T | null | undefined;

  type NonNullable<T> = T extends null | undefined ? never : T;
  type NonUndefined<T> = T extends undefined ? never : T;
  type NonEmpty<T> = T extends '' | null | undefined ? never : T;

  // 字符串模板类型
  type StringTemplate<T extends string> = `${T}`;
  type EmailTemplate = `${string}@${string}.${string}`;
  type UrlTemplate = `http${'s' | ''}://${string}`;
  type UuidTemplate = `${string}-${string}-${string}-${string}-${string}`;

  // 数字相关类型
  type PositiveNumber = number;
  type NegativeNumber = number;
  type Integer = number;
  type Float = number;
  type Percentage = number; // 0-100
  type Ratio = number; // 0-1

  // 日期时间类型
  type DateString = string; // YYYY-MM-DD
  type TimeString = string; // HH:mm:ss
  type DateTimeString = string; // YYYY-MM-DD HH:mm:ss
  type ISODateString = string; // ISO 8601 format
  type TimestampString = string; // Unix timestamp as string
  type TimestampNumber = number; // Unix timestamp as number

  // 相对日期格式化函数类型
  type RelativeDateFormatter = (timestamp: TimestampNumber) => string;

  // 错误处理类型
  type ErrorHandler = (error: Error) => void;
  type AsyncErrorHandler = (error: Error) => Promise<void>;
  type ErrorWithContext<T> = { error: Error; context?: T };
  type Result<T, E = Error> = { success: true; data: T } | { success: false; error: E };
  type AsyncResult<T, E = Error> = Promise<Result<T, E>>;

  // 状态类型
  type LoadingState = 'idle' | 'loading' | 'success' | 'error';
  type AsyncState<T, E = Error> =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success'; data: T }
    | { status: 'error'; error: E };

  // 分页类型
  type PaginationInfo = {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };

  type PaginatedData<T> = {
    items: T[];
    pagination: PaginationInfo;
  };

  // 排序类型
  type SortDirection = 'asc' | 'desc';
  type SortConfig<T> = {
    field: keyof T;
    direction: SortDirection;
  };

  // 过滤类型
  type FilterOperator = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'nin' | 'like' | 'regex';
  type FilterCondition<T> = {
    field: keyof T;
    operator: FilterOperator;
    value: any;
  };

  type FilterGroup<T> = {
    conditions: FilterCondition<T>[];
    operator: 'and' | 'or';
  };

  // 查询类型
  type QueryParams<T> = {
    filters?: FilterGroup<T>[];
    sort?: SortConfig<T>[];
    pagination?: {
      page: number;
      pageSize: number;
    };
    search?: {
      fields: (keyof T)[];
      query: string;
    };
  };

  // 缓存类型
  type CacheEntry<T> = {
    data: T;
    timestamp: number;
    ttl?: number;
  };

  type CacheStore<T> = Map<string, CacheEntry<T>>;

  // 配置类型
  type ConfigValue = string | number | boolean | object | any[];
  type ConfigSchema = Record<string, ConfigValue>;
  type EnvironmentConfig<T extends ConfigSchema> = {
    development: T;
    production: T;
    test: T;
  };

  // 主题类型
  type ThemeMode = 'light' | 'dark' | 'auto';
  type ColorScheme = {
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    error: string;
    info: string;
  };

  // 响应式类型
  type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  type ResponsiveValue<T> = T | Partial<Record<Breakpoint, T>>;

  // 国际化类型
  type LocaleCode = string; // e.g., 'en-US', 'zh-CN'
  type TranslationKey = string;
  type TranslationValue = string | ((params?: Record<string, any>) => string);
  type TranslationDict = Record<TranslationKey, TranslationValue>;
  type LocaleDict = Record<LocaleCode, TranslationDict>;

  // 权限类型
  type Permission = string;
  type Role = string;
  type PermissionCheck = (permission: Permission) => boolean;
  type RoleCheck = (role: Role) => boolean;

  // 路由类型
  type RoutePath = string;
  type RouteParams = Record<string, string>;
  type RouteQuery = Record<string, string | string[]>;
  type RouteGuard = (to: any, from: any, next: any) => void;

  // 存储类型
  type StorageKey = string;
  type StorageValue = any;
  type StorageAdapter = {
    getItem: (key: StorageKey) => StorageValue | null;
    setItem: (key: StorageKey, value: StorageValue) => void;
    removeItem: (key: StorageKey) => void;
    clear: () => void;
  };

  // WebSocket 类型
  type WebSocketMessage<T = any> = {
    type: string;
    payload: T;
    timestamp?: number;
    id?: string;
  };

  type WebSocketHandler<T = any> = (message: WebSocketMessage<T>) => void;

  // 文件类型
  type FileType = 'image' | 'video' | 'audio' | 'document' | 'archive' | 'code' | 'other';
  type MimeType = string;
  type FileSize = number; // bytes
  type FileName = string;
  type FilePath = string;

  type FileInfo = {
    name: FileName;
    path: FilePath;
    size: FileSize;
    type: FileType;
    mimeType: MimeType;
    lastModified: number;
  };

  // 网络类型
  type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';
  type HttpStatus = number;
  type HttpHeaders = Record<string, string>;
  type RequestConfig = {
    method: HttpMethod;
    url: string;
    headers?: HttpHeaders;
    params?: Record<string, any>;
    data?: any;
    timeout?: number;
  };

  type ResponseData<T = any> = {
    data: T;
    status: HttpStatus;
    headers: HttpHeaders;
  };

  // 表单类型
  type FormData = Record<string, any>;
  type FormErrors = Record<string, string[]>;
  type FormTouched = Record<string, boolean>;
  type FormState<T extends FormData> = {
    values: T;
    errors: FormErrors;
    touched: FormTouched;
    isValid: boolean;
    isSubmitting: boolean;
  };

  // 表格类型
  type TableData<T = any> = T[];
  type TableColumn<T = any> = {
    key: keyof T;
    title: string;
    width?: number;
    sortable?: boolean;
    filterable?: boolean;
    render?: (value: any, record: T, index: number) => any;
  };

  type TableSelection<T = any> = {
    selectedRowKeys: (string | number)[];
    selectedRows: T[];
  };

  // 树形数据类型
  type TreeNodeKey = string | number;
  type TreeNode<T = any> = {
    key: TreeNodeKey;
    title: string;
    children?: TreeNode<T>[];
    data?: T;
    disabled?: boolean;
    selectable?: boolean;
    checkable?: boolean;
    isLeaf?: boolean;
  };

  type TreeData<T = any> = TreeNode<T>[];

  // 图表类型
  type ChartType = 'line' | 'bar' | 'pie' | 'scatter' | 'area' | 'radar' | 'gauge';
  type ChartData = {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      backgroundColor?: string | string[];
      borderColor?: string | string[];
      [key: string]: any;
    }[];
  };

  // 通知类型
  type NotificationType = 'info' | 'success' | 'warning' | 'error';
  type NotificationPlacement = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
  type NotificationConfig = {
    type: NotificationType;
    title: string;
    message: string;
    duration?: number;
    placement?: NotificationPlacement;
    closable?: boolean;
  };

  // 模态框类型
  type ModalType = 'info' | 'success' | 'warning' | 'error' | 'confirm';
  type ModalConfig = {
    type?: ModalType;
    title: string;
    content: string;
    okText?: string;
    cancelText?: string;
    onOk?: () => void | Promise<void>;
    onCancel?: () => void;
  };

  // 加载类型
  type LoadingConfig = {
    spinning: boolean;
    tip?: string;
    size?: 'small' | 'default' | 'large';
    delay?: number;
  };

  // 进度类型
  type ProgressType = 'line' | 'circle' | 'dashboard';
  type ProgressStatus = 'normal' | 'exception' | 'active' | 'success';
  type ProgressConfig = {
    type: ProgressType;
    percent: number;
    status?: ProgressStatus;
    showInfo?: boolean;
    strokeWidth?: number;
    strokeColor?: string;
  };
}
