import type { FieldConfig, ObjectProperty, CustomFieldParams, FormFieldConfig } from './types';
import { BASIC_TYPES } from './types';

const getDefaultValueForType = (type: string): any => {
  switch (type) {
    case 'string':
    case 'textarea':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'date':
    case 'datetime':
    case 'datetimerange':
      return null;
    default:
      return '';
  }
};

export const createDefaultCustomParams = (): CustomFieldParams => ({
  type: 'string',
  label: '',
  placeholder: '',
  class: '',
  style: '',
  required: false,
  disabled: false,
  options: [],
  multiple: false,
  rows: 3,
  min: 0,
  max: 100,
  step: 1,
  checkboxLabel: '',
  showText: false,
  showAlpha: false,
  allowHalf: false,
  showInput: false,
  properties: [],
});

export const cleanCustomFieldParams = (config: CustomFieldParams): CustomFieldParams => {
  const cleaned: CustomFieldParams = {
    type: config.type || 'string',
  };

  if (config.type) cleaned.type = config.type;
  if (config.label) cleaned.label = config.label;

  if (config.default !== undefined && config.default !== '' && config.default !== null) {
    if (config.type === 'switch' || config.default !== false) {
      cleaned.default = config.default;
    }
  }

  if (config.description && config.description.trim()) cleaned.description = config.description;
  if (config.placeholder && config.placeholder.trim()) cleaned.placeholder = config.placeholder;
  if (config.class && config.class.trim()) cleaned.class = config.class;
  if (config.style && config.style.toString().trim()) cleaned.style = config.style;
  if (config.checkboxLabel && config.checkboxLabel.trim()) cleaned.checkboxLabel = config.checkboxLabel;

  if (config.required === true) cleaned.required = true;
  if (config.disabled === true) cleaned.disabled = true;
  if (config.multiple === true) cleaned.multiple = true;
  if (config.showText === true) cleaned.showText = true;
  if (config.showAlpha === true) cleaned.showAlpha = true;
  if (config.allowHalf === true) cleaned.allowHalf = true;
  if (config.showInput === true) cleaned.showInput = true;

  if (config.type === 'textarea' && config.rows && config.rows !== 3) {
    cleaned.rows = config.rows;
  }
  if (['number', 'slider'].includes(config.type)) {
    if (config.min !== undefined && config.min !== 0) cleaned.min = config.min;
    if (config.max !== undefined && config.max !== 100) cleaned.max = config.max;
    if (config.step !== undefined && config.step !== 1) cleaned.step = config.step;
  }
  if (config.options && Array.isArray(config.options) && config.options.length > 0) {
    cleaned.options = config.options;
  }
  if (config.predefine && Array.isArray(config.predefine) && config.predefine.length > 0) {
    cleaned.predefine = config.predefine;
  }
  if (config.properties && Array.isArray(config.properties) && config.properties.length > 0) {
    cleaned.properties = config.properties;
  }

  return cleaned;
};

/**
 * 创建默认的字段配置
 */
export const createDefaultFieldConfig = (): FieldConfig => ({
  key: '',
  type: 'string',
  objectProps: [],
  customParams: createDefaultCustomParams(),
});

/**
 * 解析配置字符串为字段配置数组
 */
export const parseConfigString = (config: string): FieldConfig[] => {
  config = config.trim();

  if (BASIC_TYPES.includes(config)) {
    return [
      {
        key: '',
        type: config as any,
        objectProps: [],
        customParams: createDefaultCustomParams(),
      },
    ];
  }

  // 处理简化的数组格式：array<string>, array<{...}> 等
  if (config.startsWith('array<') && config.endsWith('>')) {
    const elementTypeStr = config.slice(6, -1); // 去掉 'array<' 和 '>'

    if (elementTypeStr.startsWith('{') && elementTypeStr.endsWith('}')) {
      // 对象数组：array<{name:string, age:number}>
      const objectPropsStr = elementTypeStr.slice(1, -1);
      const objectProps = parseObjectPropertiesString(objectPropsStr);

      // 为对象数组生成默认对象
      const defaultObject: any = {};
      objectProps.forEach(prop => {
        defaultObject[prop.key] = getDefaultValueForType(prop.type);
      });

      return [
        {
          key: '',
          type: 'array',
          arrayItemType: 'object',
          objectProps,
          objectProperties: objectPropsStr,
          customParams: {
            ...createDefaultCustomParams(),
            default: [defaultObject], // 默认包含一个对象元素
          },
        },
      ];
    } else {
      // 基础类型数组：array<string>, array<number> 等
      const defaultValue = getDefaultValueForType(elementTypeStr);
      return [
        {
          key: '',
          type: 'array',
          arrayItemType: elementTypeStr,
          objectProps: [],
          customParams: {
            ...createDefaultCustomParams(),
            default: [defaultValue], // 默认包含一个元素
          },
        },
      ];
    }
  }

  if (config.startsWith('<') && config.endsWith('>')) {
    const customConfig = config.slice(1, -1);
    let customParams;
    try {
      customParams = JSON.parse(customConfig);
    } catch {
      customParams = { type: 'string' };
    }

    return [
      {
        key: '',
        type: 'custom',
        objectProps: [],
        customParams: {
          ...createDefaultCustomParams(),
          ...customParams,
        },
      },
    ];
  }

  if (config.startsWith('{') && config.endsWith('}')) {
    const content = config.slice(1, -1).trim();
    if (!content) {
      return [];
    }

    const fields: FieldConfig[] = [];
    const pairs = splitConfigPairs(content);

    pairs.forEach(pair => {
      const field = parseFieldPair(pair.trim());
      if (field) {
        fields.push(field);
      }
    });

    return fields;
  }

  return [];
};

/**
 * 分割配置对
 */
export const splitConfigPairs = (content: string): string[] => {
  const pairs: string[] = [];
  let current = '';
  let depth = 0;
  let inAngleBrackets = false;
  let inQuotes = false;
  let quoteChar = '';

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const prevChar = i > 0 ? content[i - 1] : '';

    if (!inQuotes && (char === '"' || char === "'")) {
      inQuotes = true;
      quoteChar = char;
    } else if (inQuotes && char === quoteChar && prevChar !== '\\') {
      inQuotes = false;
      quoteChar = '';
    }

    if (!inQuotes) {
      if (char === '<') {
        inAngleBrackets = true;
      } else if (char === '>') {
        inAngleBrackets = false;
      } else if (char === '{' || char === '(') {
        depth++;
      } else if (char === '}' || char === ')') {
        depth--;
      } else if (char === ',' && depth === 0 && !inAngleBrackets) {
        pairs.push(current.trim());
        current = '';
        continue;
      }
    }

    current += char;
  }

  if (current.trim()) {
    pairs.push(current.trim());
  }

  return pairs;
};

/**
 * 解析单个字段配置对
 */
export const parseFieldPair = (pair: string): FieldConfig | null => {
  if (!pair) return null;

  const colonIndex = findMainColon(pair);

  if (colonIndex === -1) {
    return parseFieldType('', pair);
  }

  const key = pair.substring(0, colonIndex).trim();
  const typeStr = pair.substring(colonIndex + 1).trim();

  return parseFieldType(key, typeStr);
};

/**
 * 查找主要的冒号分隔符（不在括号内的）
 */
export const findMainColon = (str: string): number => {
  let depth = 0;
  let inAngleBrackets = false;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (char === '<') {
      inAngleBrackets = true;
    } else if (char === '>') {
      inAngleBrackets = false;
    } else if (char === '{' || char === '(') {
      depth++;
    } else if (char === '}' || char === ')') {
      depth--;
    } else if (char === ':' && depth === 0 && !inAngleBrackets) {
      return i;
    }
  }

  return -1;
};

/**
 * 解析字段类型
 */
export const parseFieldType = (key: string, typeStr: string): FieldConfig | null => {
  typeStr = typeStr.trim();

  const defaultCustomParams = createDefaultCustomParams();

  if (typeStr.startsWith('array<') && typeStr.endsWith('>')) {
    const elementType = typeStr.slice(6, -1).trim();

    if (elementType.startsWith('{') && elementType.endsWith('}')) {
      const objectProperties = elementType.slice(1, -1).trim();
      return {
        key,
        type: 'array',
        arrayItemType: 'object',
        objectProperties,
        objectProps: parseObjectPropertiesString(objectProperties),
        customParams: defaultCustomParams,
      };
    }

    if (elementType.startsWith('<') && elementType.endsWith('>')) {
      const customConfig = elementType.slice(1, -1);
      return {
        key,
        type: 'array',
        arrayItemType: 'custom',
        customConfig,
        customParams: defaultCustomParams,
      };
    }

    return {
      key,
      type: 'array',
      arrayItemType: elementType,
      objectProps: [],
      customParams: defaultCustomParams,
    };
  }

  if (typeStr.startsWith('{') && typeStr.endsWith('}')) {
    const objectProperties = typeStr.slice(1, -1).trim();
    return {
      key,
      type: 'object',
      objectProperties,
      objectProps: parseObjectPropertiesString(objectProperties),
      customParams: defaultCustomParams,
    };
  }

  if (typeStr.startsWith('<') && typeStr.endsWith('>')) {
    const customConfig = typeStr.slice(1, -1);
    let customParams = { ...defaultCustomParams };

    try {
      const parsed = JSON.parse(customConfig);
      customParams = { ...defaultCustomParams, ...parsed };

      if (
        customParams.properties &&
        typeof customParams.properties === 'object' &&
        !Array.isArray(customParams.properties)
      ) {
        const propertiesArray: FormFieldConfig[] = [];
        Object.entries(customParams.properties).forEach(([key, value]: [string, any]) => {
          propertiesArray.push({
            key: key,
            type: value.type || 'string',
            title: value.title || key,
            description: value.description || '',
            placeholder: value.placeholder || '',
            default: value.default || '',
            required: value.required || false,
            enum: value.enum,
          });
        });
        customParams.properties = propertiesArray;
      }
    } catch {}

    return {
      key,
      type: 'custom',
      objectProps: [],
      customParams,
    };
  }

  if (BASIC_TYPES.includes(typeStr)) {
    return {
      key,
      type: typeStr as any,
      objectProps: [],
      customParams: defaultCustomParams,
    };
  }

  return null;
};

/**
 * 解析对象属性字符串为数组
 */
export const parseObjectPropertiesString = (propsStr: string): ObjectProperty[] => {
  if (!propsStr || !propsStr.trim()) {
    return [];
  }

  const pairs = splitObjectProperties(propsStr);
  return pairs
    .map(pair => {
      const colonIndex = findMainColon(pair);
      if (colonIndex === -1) {
        return { key: pair.trim(), type: 'string' };
      }

      const key = pair.substring(0, colonIndex).trim();
      const typeStr = pair.substring(colonIndex + 1).trim();

      // 检查是否是嵌套对象
      if (typeStr.startsWith('{') && typeStr.endsWith('}')) {
        const nestedPropsStr = typeStr.slice(1, -1);
        return {
          key,
          type: 'object',
          objectProps: parseObjectPropertiesString(nestedPropsStr),
        };
      }

      return { key, type: typeStr || 'string' };
    })
    .filter(prop => prop.key);
};

const splitObjectProperties = (propsStr: string): string[] => {
  const result: string[] = [];
  let current = '';
  let depth = 0;
  let i = 0;

  while (i < propsStr.length) {
    const char = propsStr[i];

    if (char === '{') {
      depth++;
      current += char;
    } else if (char === '}') {
      depth--;
      current += char;
    } else if (char === ',' && depth === 0) {
      if (current.trim()) {
        result.push(current.trim());
      }
      current = '';
    } else {
      current += char;
    }

    i++;
  }

  if (current.trim()) {
    result.push(current.trim());
  }

  return result;
};

/**
 * 获取字段类型显示文本
 */
export const getFieldTypeDisplay = (field: FieldConfig): string => {
  switch (field.type) {
    case 'array':
      if (field.arrayItemType === 'object') {
        return `array<{${field.objectProperties || ''}}>`;
      } else if (field.arrayItemType === 'custom') {
        return 'array<custom>';
      } else {
        return `array<${field.arrayItemType || 'string'}>`;
      }
    case 'object':
      return `{${field.objectProperties || ''}}`;
    case 'custom':
      return 'custom';
    default:
      return field.type;
  }
};

// 递归生成属性类型字符串
const generatePropertyTypeString = (prop: ObjectProperty): string => {
  if (prop.type === 'object' && prop.objectProps && prop.objectProps.length > 0) {
    const nestedProps = prop.objectProps
      .filter(nestedProp => nestedProp.key && nestedProp.type)
      .map(nestedProp => `${nestedProp.key}:${generatePropertyTypeString(nestedProp)}`)
      .join(', ');
    return `{${nestedProps}}`;
  } else if (prop.type === 'array' && prop.arrayItemType) {
    if (prop.arrayItemType === 'object' && prop.objectProps && prop.objectProps.length > 0) {
      const arrayObjectProps = prop.objectProps
        .filter(nestedProp => nestedProp.key && nestedProp.type)
        .map(nestedProp => `${nestedProp.key}:${generatePropertyTypeString(nestedProp)}`)
        .join(', ');
      return `array<{${arrayObjectProps}}>`;
    } else {
      return `array<${prop.arrayItemType}>`;
    }
  } else {
    return prop.type;
  }
};

export const generateConfigString = (fields: FieldConfig[]): string => {
  if (fields.length === 0) {
    return '{}';
  }

  if (fields.length === 1 && !fields[0].key) {
    const field = fields[0];
    if (BASIC_TYPES.includes(field.type)) {
      return field.type;
    }
    // 处理数组类型的简化配置
    if (field.type === 'array') {
      if (field.arrayItemType === 'object') {
        if (field.objectProps && field.objectProps.length > 0) {
          const arrayObjProps = field.objectProps
            .filter(prop => prop.key && prop.type)
            .map(prop => `${prop.key}:${generatePropertyTypeString(prop)}`)
            .join(', ');
          return `array<{${arrayObjProps}}>`;
        } else {
          return `array<{${field.objectProperties || ''}}>`;
        }
      } else if (field.arrayItemType === 'custom') {
        try {
          const customConfig = field.customConfig ? JSON.parse(field.customConfig) : {};
          const cleanConfig = cleanCustomFieldParams(customConfig);
          return `array<<${JSON.stringify(cleanConfig)}>>`;
        } catch (e) {
          return `array<<{}>>`;
        }
      } else {
        return `array<${field.arrayItemType || 'string'}>`;
      }
    }
    // 处理对象类型的简化配置
    if (field.type === 'object') {
      if (field.objectProps && field.objectProps.length > 0) {
        const objProps = field.objectProps
          .filter(prop => prop.key && prop.type)
          .map(prop => `${prop.key}:${generatePropertyTypeString(prop)}`)
          .join(', ');
        return `{${objProps}}`;
      } else {
        return 'object';
      }
    }
    // 处理自定义类型的简化配置
    if (field.type === 'custom') {
      if (field.customParams) {
        const cleanConfig = cleanCustomFieldParams(field.customParams);
        return `<${JSON.stringify(cleanConfig)}>`;
      } else {
        return `<{"type": "string"}>`;
      }
    }
  }

  const configParts: string[] = [];
  let fieldIndex = 1; // 用于生成字段索引

  fields.forEach(field => {
    let fieldConfig = '';
    let fieldKey = field.key;

    if (!fieldKey && fields.length > 1) {
      fieldKey = `字段${fieldIndex}`;
      fieldIndex++;
    }

    if (!field.key && fields.length === 1) {
      switch (field.type) {
        case 'custom':
          if (field.customParams) {
            const cleanConfig = cleanCustomFieldParams(field.customParams);
            fieldConfig = `<${JSON.stringify(cleanConfig)}>`;
          } else {
            fieldConfig = `<{"type": "string"}>`;
          }
          break;
        case 'object':
          if (field.objectProps && field.objectProps.length > 0) {
            // 生成 TypeParser 格式的对象配置
            const properties = field.objectProps
              .filter(prop => prop.key && prop.type)
              .map(prop => ({
                key: prop.key,
                type: prop.type,
              }));
            const objectConfig = {
              type: 'object',
              properties: properties,
            };
            fieldConfig = `<${JSON.stringify(objectConfig)}>`;
          } else {
            fieldConfig = 'object';
          }
          break;
        case 'array':
          if (field.arrayItemType === 'object') {
            fieldConfig = `array<{${field.objectProperties || ''}}>`;
          } else if (field.arrayItemType === 'custom') {
            try {
              const customConfig = field.customConfig ? JSON.parse(field.customConfig) : {};
              const cleanConfig = cleanCustomFieldParams(customConfig);
              fieldConfig = `array<<${JSON.stringify(cleanConfig)}>>`;
            } catch (e) {
              fieldConfig = `array<<{}>>`;
            }
          } else {
            fieldConfig = `array<${field.arrayItemType || 'string'}>`;
          }
          break;
        default:
          if (BASIC_TYPES.includes(field.type)) {
            fieldConfig = field.type;
          } else {
            // 其他未知类型跳过
            return;
          }
      }
    } else {
      switch (field.type) {
        case 'array':
          if (field.arrayItemType === 'object') {
            let arrayObjProps = '';
            if (field.objectProps && field.objectProps.length > 0) {
              arrayObjProps = field.objectProps
                .filter(prop => prop.key && prop.type)
                .map(prop => `${prop.key}:${generatePropertyTypeString(prop)}`)
                .join(', ');
            } else {
              arrayObjProps = field.objectProperties || '';
            }
            fieldConfig = `${fieldKey}:array<{${arrayObjProps}}>`;
          } else if (field.arrayItemType === 'custom') {
            try {
              const customConfig = field.customConfig ? JSON.parse(field.customConfig) : {};
              const cleanConfig = cleanCustomFieldParams(customConfig);
              fieldConfig = `${fieldKey}:array<<${JSON.stringify(cleanConfig)}>>`;
            } catch (e) {
              fieldConfig = `${fieldKey}:array<<{}>>`;
            }
          } else {
            fieldConfig = `${fieldKey}:array<${field.arrayItemType || 'string'}>`;
          }
          break;
        case 'object':
          let objProps = '';
          if (field.objectProps && field.objectProps.length > 0) {
            objProps = field.objectProps
              .filter(prop => prop.key && prop.type)
              .map(prop => `${prop.key}:${generatePropertyTypeString(prop)}`)
              .join(', ');
          } else {
            objProps = field.objectProperties || '';
          }
          fieldConfig = `${fieldKey}:{${objProps}}`;
          break;
        case 'custom':
          // <{customField config}>
          if (field.customParams) {
            // 使用更严格的清理逻辑
            const cleanConfig = cleanCustomFieldParams(field.customParams);
            fieldConfig = `${fieldKey}:<${JSON.stringify(cleanConfig)}>`;
          } else {
            fieldConfig = `${fieldKey}:<{"type": "string"}>`;
          }
          break;
        default:
          // 基础类型：string, number, boolean, date, datetimerange, textarea
          fieldConfig = `${fieldKey}:${field.type}`;
      }
    }

    if (fieldConfig) {
      configParts.push(fieldConfig);
    }
  });

  // 如果所有字段都没有标识且只有一个配置项，直接返回该配置项
  if (configParts.length === 1 && !configParts[0].includes(':')) {
    return configParts[0];
  }

  return configParts.length > 0 ? `{${configParts.join(', ')}}` : '{}';
};

// 导出类型
export * from './types';
