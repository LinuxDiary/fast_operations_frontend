// 表单相关类型声明文件

declare namespace Form {
  // 验证规则类型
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
    asyncValidator?: (rule: any, value: any, callback: any) => Promise<void>;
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
    transform?: (value: any) => any;
    whitespace?: boolean;
    fields?: Record<string, ValidationRule[]>;
    defaultField?: ValidationRule;
    [key: string]: any;
  }

  // 表单验证规则集合
  interface ValidationRules {
    [key: string]: ValidationRule[];
  }

  // 输入框字段类型
  interface InputField {
    type: 'input';
    inputType?: 'text' | 'password' | 'email' | 'url' | 'number' | 'tel';
    placeholder?: string;
    maxlength?: number;
    minlength?: number;
    showWordLimit?: boolean;
    clearable?: boolean;
    showPassword?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    prefixIcon?: string;
    suffixIcon?: string;
    autocomplete?: string;
    name?: string;
    form?: string;
    tabindex?: string;
    validateEvent?: boolean;
  }

  // 文本域字段类型
  interface TextareaField {
    type: 'textarea';
    placeholder?: string;
    rows?: number;
    autosize?: boolean | { minRows?: number; maxRows?: number };
    maxlength?: number;
    minlength?: number;
    showWordLimit?: boolean;
    resize?: 'none' | 'both' | 'horizontal' | 'vertical';
    disabled?: boolean;
    readonly?: boolean;
    name?: string;
    form?: string;
    tabindex?: string;
    validateEvent?: boolean;
  }

  // 选择器字段类型
  interface SelectField {
    type: 'select';
    options: UI.Option[];
    multiple?: boolean;
    disabled?: boolean;
    valueKey?: string;
    size?: 'large' | 'default' | 'small';
    clearable?: boolean;
    collapseTags?: boolean;
    collapseTagsTooltip?: boolean;
    multipleLimit?: number;
    name?: string;
    autocomplete?: string;
    placeholder?: string;
    filterable?: boolean;
    allowCreate?: boolean;
    filterMethod?: (query: string) => void;
    remote?: boolean;
    remoteMethod?: (query: string) => void;
    loading?: boolean;
    loadingText?: string;
    noMatchText?: string;
    noDataText?: string;
    popperClass?: string;
    reserveKeyword?: boolean;
    defaultFirstOption?: boolean;
    popperAppendToBody?: boolean;
    automaticDropdown?: boolean;
    tagType?: 'success' | 'info' | 'warning' | 'danger';
  }

  // 单选框字段类型
  interface RadioField {
    type: 'radio';
    options: UI.Option[];
    disabled?: boolean;
    size?: 'large' | 'default' | 'small';
    textColor?: string;
    fill?: string;
    name?: string;
    validateEvent?: boolean;
  }

  // 复选框字段类型
  interface CheckboxField {
    type: 'checkbox';
    options: UI.Option[];
    disabled?: boolean;
    min?: number;
    max?: number;
    size?: 'large' | 'default' | 'small';
    textColor?: string;
    fill?: string;
    name?: string;
    validateEvent?: boolean;
  }

  // 日期选择器字段类型
  interface DateField {
    type: 'date';
    dateType?: 'year' | 'month' | 'date' | 'dates' | 'week' | 'datetime' | 'datetimerange' | 'daterange' | 'monthrange';
    readonly?: boolean;
    disabled?: boolean;
    editable?: boolean;
    clearable?: boolean;
    size?: 'large' | 'default' | 'small';
    placeholder?: string;
    startPlaceholder?: string;
    endPlaceholder?: string;
    format?: string;
    align?: 'left' | 'center' | 'right';
    popperClass?: string;
    pickerOptions?: Record<string, any>;
    rangeSeparator?: string;
    defaultValue?: Date | [Date, Date];
    defaultTime?: Date | [Date, Date];
    valueFormat?: string;
    name?: string;
    unlinkPanels?: boolean;
    prefixIcon?: string;
    clearIcon?: string;
    validateEvent?: boolean;
  }

  // 时间选择器字段类型
  interface TimeField {
    type: 'time';
    timeType?: 'time' | 'timerange';
    readonly?: boolean;
    disabled?: boolean;
    editable?: boolean;
    clearable?: boolean;
    size?: 'large' | 'default' | 'small';
    placeholder?: string;
    startPlaceholder?: string;
    endPlaceholder?: string;
    isRange?: boolean;
    arrowControl?: boolean;
    align?: 'left' | 'center' | 'right';
    popperClass?: string;
    rangeSeparator?: string;
    format?: string;
    defaultValue?: Date | [Date, Date];
    name?: string;
    prefixIcon?: string;
    clearIcon?: string;
    disabledHours?: () => number[];
    disabledMinutes?: (hour: number) => number[];
    disabledSeconds?: (hour: number, minute: number) => number[];
    hideDisabledOptions?: boolean;
    selectableRange?: string | string[];
    validateEvent?: boolean;
  }

  // 数字输入框字段类型
  interface NumberField {
    type: 'number';
    min?: number;
    max?: number;
    step?: number;
    stepStrictly?: boolean;
    precision?: number;
    size?: 'large' | 'default' | 'small';
    disabled?: boolean;
    controls?: boolean;
    controlsPosition?: 'right' | '';
    name?: string;
    label?: string;
    placeholder?: string;
    validateEvent?: boolean;
  }

  // 开关字段类型
  interface SwitchField {
    type: 'switch';
    disabled?: boolean;
    width?: number;
    activeIconClass?: string;
    inactiveIconClass?: string;
    activeText?: string;
    inactiveText?: string;
    activeValue?: boolean | string | number;
    inactiveValue?: boolean | string | number;
    activeColor?: string;
    inactiveColor?: string;
    name?: string;
    validateEvent?: boolean;
  }

  // 滑块字段类型
  interface SliderField {
    type: 'slider';
    min?: number;
    max?: number;
    disabled?: boolean;
    step?: number;
    showInput?: boolean;
    showInputControls?: boolean;
    inputSize?: 'large' | 'default' | 'small';
    showStops?: boolean;
    showTooltip?: boolean;
    formatTooltip?: (value: number) => string;
    range?: boolean;
    vertical?: boolean;
    height?: string;
    label?: string;
    debounce?: number;
    tooltipClass?: string;
    marks?: Record<number, string>;
    validateEvent?: boolean;
  }

  // 评分字段类型
  interface RateField {
    type: 'rate';
    max?: number;
    disabled?: boolean;
    allowHalf?: boolean;
    lowThreshold?: number;
    highThreshold?: number;
    colors?: string[] | Record<number, string>;
    voidColor?: string;
    disabledVoidColor?: string;
    iconClasses?: string[] | Record<number, string>;
    voidIconClass?: string;
    disabledVoidIconClass?: string;
    showText?: boolean;
    showScore?: boolean;
    textColor?: string;
    texts?: string[];
    scoreTemplate?: string;
    validateEvent?: boolean;
  }

  // 颜色选择器字段类型
  interface ColorField {
    type: 'color';
    disabled?: boolean;
    size?: 'large' | 'default' | 'small';
    showAlpha?: boolean;
    colorFormat?: 'hsl' | 'hsv' | 'hex' | 'rgb';
    popperClass?: string;
    predefine?: string[];
    validateEvent?: boolean;
  }

  // 上传字段类型
  interface UploadField {
    type: 'upload';
    action: string;
    headers?: Record<string, any>;
    multiple?: boolean;
    data?: Record<string, any>;
    name?: string;
    withCredentials?: boolean;
    showFileList?: boolean;
    drag?: boolean;
    accept?: string;
    listType?: 'text' | 'picture' | 'picture-card';
    autoUpload?: boolean;
    disabled?: boolean;
    limit?: number;
    fileList?: UI.UploadFile[];
  }

  // 自定义字段类型
  interface CustomField {
    type: 'custom';
    component?: any;
    props?: Record<string, any>;
    slots?: Record<string, any>;
  }

  // 联合字段类型
  type FieldType =
    | InputField
    | TextareaField
    | SelectField
    | RadioField
    | CheckboxField
    | DateField
    | TimeField
    | NumberField
    | SwitchField
    | SliderField
    | RateField
    | ColorField
    | UploadField
    | CustomField;

  // 表单字段配置
  interface FieldConfig extends FieldType {
    prop: string;
    label: string;
    rules?: ValidationRule[];
    span?: number;
    offset?: number;
    push?: number;
    pull?: number;
    xs?: number | { span?: number; offset?: number };
    sm?: number | { span?: number; offset?: number };
    md?: number | { span?: number; offset?: number };
    lg?: number | { span?: number; offset?: number };
    xl?: number | { span?: number; offset?: number };
    labelWidth?: string;
    required?: boolean;
    error?: string;
    showMessage?: boolean;
    inlineMessage?: boolean;
    size?: 'large' | 'default' | 'small';
    for?: string;
    validateStatus?: 'success' | 'warning' | 'error' | 'validating';
    [key: string]: any;
  }

  // 动态表单配置
  interface DynamicFormConfig {
    fields: FieldConfig[];
    model: Record<string, any>;
    rules?: ValidationRules;
    inline?: boolean;
    labelPosition?: 'left' | 'right' | 'top';
    labelWidth?: string;
    labelSuffix?: string;
    hideRequiredAsterisk?: boolean;
    showMessage?: boolean;
    inlineMessage?: boolean;
    statusIcon?: boolean;
    validateOnRuleChange?: boolean;
    size?: 'large' | 'default' | 'small';
    disabled?: boolean;
    [key: string]: any;
  }

  // 分步表单配置
  interface StepFormConfig {
    steps: {
      title: string;
      description?: string;
      icon?: string;
      fields: FieldConfig[];
      rules?: ValidationRules;
    }[];
    model: Record<string, any>;
    currentStep?: number;
    finishStatus?: 'wait' | 'process' | 'finish' | 'error' | 'success';
    processStatus?: 'wait' | 'process' | 'finish' | 'error' | 'success';
    direction?: 'vertical' | 'horizontal';
    simple?: boolean;
    alignCenter?: boolean;
    space?: number | string;
    [key: string]: any;
  }

  // 表单提交数据
  interface SubmitData {
    [key: string]: any;
  }

  // 表单验证结果
  interface ValidationResult {
    valid: boolean;
    errors?: {
      field: string;
      message: string;
      rule?: ValidationRule;
    }[];
  }
}
