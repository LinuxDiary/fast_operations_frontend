/**
 * 数据类型分析工具
 */
import type { FormField } from '../../../../../types/form-field';

/**
 * 分析数据类型并生成配置
 */
export const analyzeDataType = (inputData: string) => {
  try {
    const data = JSON.parse(inputData);
    const typeObj = analyzeValue(data);
    const configString = generateConfigFromType(typeObj);
    const sampleData = generateSampleData(typeObj);

    return {
      typeObj,
      configString,
      sampleData,
    };
  } catch (error) {
    throw new Error('暂不支持该数据格式');
  }
};

/**
 * 分析单个值的类型
 */
const analyzeValue = (value: any): any => {
  if (value === null || value === undefined) {
    return { type: 'string' };
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return {
        type: 'array',
        elementType: { type: 'string' },
      };
    }

    const elementType = analyzeValue(value[0]);
    return {
      type: 'array',
      elementType,
    };
  }

  if (typeof value === 'object') {
    const fields: any[] = [];

    Object.entries(value).forEach(([key, val]) => {
      fields.push({
        key,
        type: analyzeValue(val),
      });
    });

    return {
      type: 'object',
      fields,
    };
  }

  if (typeof value === 'string') {
    if (isDateString(value)) {
      return { type: 'date' };
    }
    return { type: 'string' };
  }

  if (typeof value === 'number') {
    return { type: 'number' };
  }

  if (typeof value === 'boolean') {
    return { type: 'boolean' };
  }

  return { type: 'string' };
};

/**
 * 检查字符串是否是日期格式
 */
const isDateString = (str: string): boolean => {
  const dateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/;
  return dateRegex.test(str) && !isNaN(Date.parse(str));
};

/**
 * 从类型对象生成配置字符串
 */
const generateConfigFromType = (typeObj: any): string => {
  switch (typeObj.type) {
    case 'object':
      const props = typeObj.fields.map((field: any) => `${field.key}:${generateConfigFromType(field.type)}`).join(', ');
      return `{${props}}`;

    case 'array':
      const elementConfig = generateConfigFromType(typeObj.elementType);
      return `array<${elementConfig}>`;

    default:
      return typeObj.type;
  }
};

/**
 * 生成示例数据
 */
const generateSampleData = (typeObj: any): any => {
  switch (typeObj.type) {
    case 'string':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'date':
      return '';
    case 'array':
      return [];
    case 'object':
      const obj: any = {};
      typeObj.fields.forEach((field: any) => {
        obj[field.key] = generateSampleData(field.type);
      });
      return obj;
    default:
      return '';
  }
};
type Type = {
  type: string;
  elementType?: Type;
  fields?: { key: string; type: Type }[];
  name?: string;
};
class TypeParser {
  parseType(typeStr: string): Type {
    typeStr = typeStr.trim();
    console.log('TypeParser parseType', typeStr);

    // 检测是否为JSON数组格式的表单字段配置
    if (typeStr.startsWith('[') && typeStr.endsWith(']')) {
      try {
        const formFields = JSON.parse(typeStr);
        if (Array.isArray(formFields)) {
          return this.parseFormFieldsArray(formFields);
        }
      } catch (error) {
        console.error('Failed to parse form fields array:', error);
      }
    }

    if (typeStr.startsWith('array<') && typeStr.endsWith('>')) {
      return {
        type: 'array',
        elementType: this.parseType(typeStr.slice(6, typeStr.length - 1)),
      };
    }

    if (typeStr.startsWith('{') && typeStr.endsWith('}')) {
      return {
        type: 'object',
        fields: this.parseFields(typeStr.slice(1, typeStr.length - 1)),
      };
    }

    if (typeStr.startsWith('<') && typeStr.endsWith('>')) {
      return {
        type: 'custom',
        name: typeStr.slice(1, typeStr.length - 1),
      };
    }

    if (['string', 'boolean', 'number', 'date', 'datetimerange', 'textarea'].includes(typeStr.toLowerCase())) {
      return {
        type: typeStr.toLowerCase(),
      };
    }

    return { type: 'unknown' };
  }
  parseFormFieldsArray(formFields: FormField[]): Type {
    const fields = formFields.map(field => ({
      key: field.key,
      type: this.mapFormFieldType(field.type),
    }));

    return {
      type: 'object',
      fields,
    };
  }

  mapFormFieldType(fieldType: string): Type {
    switch (fieldType) {
      case 'script':
      case 'cloud_build_machine':
      case 'string':
        return { type: 'string' };
      case 'number':
        return { type: 'number' };
      case 'boolean':
        return { type: 'boolean' };
      case 'date':
        return { type: 'date' };
      case 'textarea':
        return { type: 'textarea' };
      default:
        return { type: 'string' };
    }
  }

  typeChange = (obj: any): any => {
    switch (obj.type) {
      case 'array':
        return [this.typeChange(obj.elementType)];
      case 'object':
        const data: any = {};
        for (let i = 0; i < obj.fields.length; i++) {
          data[obj.fields[i].key] = this.typeChange(obj.fields[i].type);
        }
        return data;
      case 'boolean':
        return true;
      case 'custom':
        // 处理自定义对象类型
        try {
          const customConfig = JSON.parse(obj.name);
          if (customConfig.type === 'object' && Array.isArray(customConfig.properties)) {
            const customData: any = {};
            customConfig.properties.forEach((prop: any) => {
              if (prop.type === 'object' || prop.type === 'form' || prop.type === 'array') {
                customData[prop.key] = this.typeChange({
                  type: 'custom',
                  name: JSON.stringify({ type: prop.type, properties: prop.properties }),
                });
              } else {
                customData[prop.key] = this.typeChange({ type: prop.type });
              }
            });
            return customData;
          } else if (customConfig.type === 'switch') {
            return customConfig.default;
          }
        } catch (error) {
          console.error('Failed to parse custom object:', error);
          // 解析失败时返回空对象
        }
        return {};
      default:
        return '';
    }
  };
  parseFields(fieldsStr: string): { key: string; type: Type }[] {
    console.log('TypeParser parseFields: ', fieldsStr); // Debug output
    const fields: { key: string; type: Type }[] = [];
    let braceLevel = 0,
      angleLevel = 0; // 分别跟踪大括号和尖括号的层数
    let currentFieldStart = 0; // 当前字段开始的位置

    for (let i = 0; i < fieldsStr.length; i++) {
      const ch = fieldsStr[i];
      if (ch === '{' || ch === '<') {
        braceLevel += ch === '{' ? 1 : 0;
        angleLevel += ch === '<' ? 1 : 0;
      } else if (ch === '}' || ch === '>') {
        braceLevel -= ch === '}' ? 1 : 0;
        angleLevel -= ch === '>' ? 1 : 0;
      }

      // 当达到顶层时，使用逗号来确定字段的结束
      if (braceLevel === 0 && angleLevel === 0 && ch === ',') {
        fields.push(this.extractField(fieldsStr.substring(currentFieldStart, i).trim()));
        currentFieldStart = i + 1; // 更新字段开始的位置
      }
    }

    // 处理最后一个字段
    if (currentFieldStart < fieldsStr.length) {
      fields.push(this.extractField(fieldsStr.substring(currentFieldStart).trim()));
    }

    return fields;
  }

  extractField(fieldStr: string): { key: string; type: Type } {
    const colonIndex = fieldStr.indexOf(':'); // 找到第一个冒号，这应该是key和type的分隔点
    if (colonIndex === -1) {
      console.error('Error parsing field: ', fieldStr); // Debug: 输出错误字段信息
      return { key: fieldStr, type: { type: 'unknown' } };
    }
    const key = fieldStr.substring(0, colonIndex).trim();
    const typeStr = fieldStr.substring(colonIndex + 1).trim();
    return { key, type: this.parseType(typeStr) };
  }

  getType(value: any, history = new WeakMap()): { type: string } {
    // console.log("Parsing value: ", value);  // Debug output
    if (value === null) return { type: 'null' };
    if (value instanceof Date) return { type: 'date' };
    if (this.isValidDateTime(value)) return { type: 'date' };
    if (Array.isArray(value)) {
      if (value.length === 2) {
        if (this.isValidDateTime(value[0]) && this.isValidDateTime(value[1])) return { type: 'datetimerange' };
      }
      if (value.length === 0) return { type: 'array<any>' };
      const elementType = this.getType(value[0], history);
      return { type: `array<${elementType.type}>` };
    } else if (typeof value === 'object' && value !== null) {
      if (history.has(value)) return { type: 'circular' };
      history.set(value, true);

      const properties = Object.keys(value)
        .map(key => {
          try {
            const type = this.getType(value[key], history);
            return `${key}:${type.type}`;
          } catch (error) {
            console.error(`Error parsing property ${key}:`, error);
            return `${key}:unknown`;
          }
        })
        .join(', ');

      return { type: properties ? `{${properties}}` : 'object<any>' };
    }

    // 处理基本类型
    if (['string', 'boolean', 'number', 'undefined', 'textarea'].includes(typeof value)) {
      return { type: typeof value };
    }

    // 处理未知类型
    return { type: 'unknown' };
  }
  isValidDateFormat(dateString: string) {
    const datePattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    return datePattern.test(dateString);
  }
  isValidDateTime(dateString: string) {
    if (!this.isValidDateFormat(dateString)) return false;
    const date = new Date(dateString.replace(' ', 'T')); // 将空格替换为 T 以便 Date 解析
    return date.toString() !== 'Invalid Date';
  }
}

export default new TypeParser();
