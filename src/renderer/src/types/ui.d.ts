// UI 组件相关类型声明文件

declare namespace UI {
  // 基础选项类型
  interface Option {
    label: string;
    value: any;
    disabled?: boolean;
    children?: Option[];
    [key: string]: any;
  }

  // 表格列配置
  interface TableColumn {
    prop?: string;
    label: string;
    width?: string | number;
    minWidth?: string | number;
    fixed?: boolean | 'left' | 'right';
    sortable?: boolean | 'custom';
    resizable?: boolean;
    showOverflowTooltip?: boolean;
    align?: 'left' | 'center' | 'right';
    headerAlign?: 'left' | 'center' | 'right';
    className?: string;
    labelClassName?: string;
    selectable?: (row: any, index: number) => boolean;
    reserveSelection?: boolean;
    filters?: { text: string; value: any }[];
    filterPlacement?: string;
    filterMultiple?: boolean;
    filterMethod?: (value: any, row: any, column: any) => boolean;
    filteredValue?: any[];
    [key: string]: any;
  }

  // 分页配置
  interface PaginationConfig {
    currentPage: number;
    pageSize: number;
    total: number;
    pageSizes?: number[];
    layout?: string;
    background?: boolean;
    small?: boolean;
    hideOnSinglePage?: boolean;
    [key: string]: any;
  }

  // 快捷方式相关类型
  interface ShortcutItem {
    id: string;
    title: string;
    description: string;
    path: string;
    type: string;
    component?: string;
    isProject?: boolean;
    params?: Record<string, unknown>;
  }

  interface ShortcutForm {
    title: string;
    description: string;
    path: string;
    type: string;
  }

  // 表单字段配置
  interface FormField {
    prop: string;
    label: string;
    type:
      | 'input'
      | 'textarea'
      | 'select'
      | 'radio'
      | 'checkbox'
      | 'date'
      | 'time'
      | 'number'
      | 'switch'
      | 'slider'
      | 'rate'
      | 'color'
      | 'upload'
      | 'custom';
    placeholder?: string;
    options?: Option[];
    rules?: ValidationRule[];
    disabled?: boolean;
    readonly?: boolean;
    clearable?: boolean;
    filterable?: boolean;
    multiple?: boolean;
    multipleLimit?: number;
    allowCreate?: boolean;
    defaultFirstOption?: boolean;
    remote?: boolean;
    remoteMethod?: (query: string) => void;
    loading?: boolean;
    noMatchText?: string;
    noDataText?: string;
    popperClass?: string;
    reserveKeyword?: boolean;
    defaultValue?: any;
    size?: 'large' | 'default' | 'small';
    prefixIcon?: string;
    suffixIcon?: string;
    rows?: number;
    autosize?: boolean | { minRows?: number; maxRows?: number };
    autocomplete?: string;
    name?: string;
    maxlength?: number;
    minlength?: number;
    showWordLimit?: boolean;
    showPassword?: boolean;
    showStops?: boolean;
    precision?: number;
    step?: number;
    stepStrictly?: boolean;
    max?: number;
    min?: number;
    controlsPosition?: 'right' | '';
    controls?: boolean;
    debounce?: number;
    span?: number;
    offset?: number;
    push?: number;
    pull?: number;
    xs?: number | { span?: number; offset?: number };
    sm?: number | { span?: number; offset?: number };
    md?: number | { span?: number; offset?: number };
    lg?: number | { span?: number; offset?: number };
    xl?: number | { span?: number; offset?: number };
    tag?: string;
    [key: string]: any;
  }

  // 验证规则
  interface ValidationRule {
    required?: boolean;
    message?: string;
    trigger?: 'blur' | 'change' | string[];
    min?: number;
    max?: number;
    len?: number;
    enum?: any[];
    pattern?: RegExp;
    validator?: (rule: any, value: any, callback: any) => void;
    type?:
      | 'string'
      | 'number'
      | 'boolean'
      | 'method'
      | 'regexp'
      | 'integer'
      | 'float'
      | 'array'
      | 'object'
      | 'enum'
      | 'date'
      | 'url'
      | 'hex'
      | 'email';
    [key: string]: any;
  }

  // 对话框配置
  interface DialogConfig {
    title?: string;
    width?: string | number;
    fullscreen?: boolean;
    top?: string;
    modal?: boolean;
    modalAppendToBody?: boolean;
    appendToBody?: boolean;
    lockScroll?: boolean;
    customClass?: string;
    closeOnClickModal?: boolean;
    closeOnPressEscape?: boolean;
    showClose?: boolean;
    beforeClose?: (done: () => void) => void;
    center?: boolean;
    destroyOnClose?: boolean;
    [key: string]: any;
  }

  // 消息提示配置
  interface MessageConfig {
    message?: string;
    type?: 'success' | 'warning' | 'info' | 'error';
    dangerouslyUseHTMLString?: boolean;
    customClass?: string;
    duration?: number;
    showClose?: boolean;
    center?: boolean;
    onClose?: () => void;
    offset?: number;
    [key: string]: any;
  }

  // 通知配置
  interface NotificationConfig {
    title?: string;
    message?: string;
    dangerouslyUseHTMLString?: boolean;
    type?: 'success' | 'warning' | 'info' | 'error';
    iconClass?: string;
    customClass?: string;
    duration?: number;
    position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
    showClose?: boolean;
    onClose?: () => void;
    onClick?: () => void;
    offset?: number;
    [key: string]: any;
  }

  // 上传文件配置
  interface UploadConfig {
    action?: string;
    headers?: Record<string, any>;
    multiple?: boolean;
    data?: Record<string, any>;
    name?: string;
    withCredentials?: boolean;
    showFileList?: boolean;
    drag?: boolean;
    accept?: string;
    onPreview?: (file: UploadFile) => void;
    onRemove?: (file: UploadFile, fileList: UploadFile[]) => void;
    onSuccess?: (response: any, file: UploadFile, fileList: UploadFile[]) => void;
    onError?: (err: any, file: UploadFile, fileList: UploadFile[]) => void;
    onProgress?: (event: any, file: UploadFile, fileList: UploadFile[]) => void;
    onChange?: (file: UploadFile, fileList: UploadFile[]) => void;
    beforeUpload?: (file: any) => boolean | Promise<any>;
    beforeRemove?: (file: UploadFile, fileList: UploadFile[]) => boolean | Promise<any>;
    listType?: 'text' | 'picture' | 'picture-card';
    autoUpload?: boolean;
    fileList?: UploadFile[];
    httpRequest?: (options: any) => void;
    disabled?: boolean;
    limit?: number;
    onExceed?: (files: any, fileList: UploadFile[]) => void;
    [key: string]: any;
  }

  // 上传文件类型
  interface UploadFile {
    name: string;
    percentage?: number;
    status?: 'ready' | 'uploading' | 'success' | 'fail';
    size?: number;
    response?: any;
    uid?: number;
    url?: string;
    raw?: any;
    [key: string]: any;
  }

  // 树形控件配置
  interface TreeConfig {
    data?: any[];
    emptyText?: string;
    nodeKey?: string;
    props?: {
      label?: string;
      children?: string;
      disabled?: string;
      isLeaf?: string;
    };
    renderAfterExpand?: boolean;
    load?: (node: any, resolve: (data: any[]) => void) => void;
    renderContent?: (h: any, context: { node: any; data: any; store: any }) => any;
    highlightCurrent?: boolean;
    defaultExpandAll?: boolean;
    expandOnClickNode?: boolean;
    checkOnClickNode?: boolean;
    autoExpandParent?: boolean;
    defaultExpandedKeys?: any[];
    showCheckbox?: boolean;
    checkStrictly?: boolean;
    defaultCheckedKeys?: any[];
    currentNodeKey?: string | number;
    filterNodeMethod?: (value: any, data: any, node: any) => boolean;
    accordion?: boolean;
    indent?: number;
    iconClass?: string;
    lazy?: boolean;
    draggable?: boolean;
    allowDrag?: (node: any) => boolean;
    allowDrop?: (draggingNode: any, dropNode: any, type: 'prev' | 'inner' | 'next') => boolean;
    [key: string]: any;
  }

  // 菜单配置
  interface MenuConfig {
    mode?: 'horizontal' | 'vertical';
    collapse?: boolean;
    backgroundColor?: string;
    textColor?: string;
    activeTextColor?: string;
    defaultActive?: string;
    defaultOpeneds?: string[];
    uniqueOpened?: boolean;
    menuTrigger?: 'hover' | 'click';
    router?: boolean;
    collapseTransition?: boolean;
    [key: string]: any;
  }

  // 步骤条配置
  interface StepsConfig {
    space?: number | string;
    direction?: 'vertical' | 'horizontal';
    active?: number;
    processStatus?: 'wait' | 'process' | 'finish' | 'error' | 'success';
    finishStatus?: 'wait' | 'process' | 'finish' | 'error' | 'success';
    alignCenter?: boolean;
    simple?: boolean;
    [key: string]: any;
  }

  // 标签页配置
  interface TabsConfig {
    type?: 'card' | 'border-card';
    closable?: boolean;
    addable?: boolean;
    editable?: boolean;
    value?: string;
    activeName?: string;
    tabPosition?: 'top' | 'right' | 'bottom' | 'left';
    stretch?: boolean;
    beforeLeave?: (activeName: string, oldActiveName: string) => boolean | Promise<boolean>;
    [key: string]: any;
  }

  // 资源选择器节点
  interface SelectResourceNode {
    value: string | number;
    label: string;
    path: string;
    type: string;
    level: number;
    expanded: boolean;
    loading: boolean;
    children?: SelectResourceNode[];
    parent?: SelectResourceNode | undefined;
  }

  // 资源配置项（来自 ResourceConfig 组件）
  interface ResourceConfigItem {
    id: string | number;
    label: string;
    path: string;
    type: string;
    auto_sync?: boolean;
    mapping_target?: string;
    inputValue?: string;
  }
}
