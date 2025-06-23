type Type = {
    type: string;
    elementType?: Type;
    fields?: { key: string; type: Type }[];
    name?: string;
    custom?: string
};
class TypeParser {
    parseType(typeStr: string): Type {
        console.log("Parsing type: ", typeStr);  // Debug output
        typeStr = typeStr.trim();
        if (typeStr.startsWith('array<') && typeStr.endsWith('>')) {
            return {
                type: 'array',
                elementType: this.parseType(typeStr.slice(6, typeStr.length - 1))
            };
        }

        if (typeStr.startsWith('{') && typeStr.endsWith('}')) {
            return {
                type: 'object',
                fields: this.parseFields(typeStr.slice(1, typeStr.length - 1))
            };
        }

        if (typeStr.startsWith('custom<') && typeStr.endsWith('>')) {
            return {
                type: 'custom',
                custom: typeStr.slice(7, typeStr.length - 1)
            };
        }

        if (['string', 'boolean', 'number', 'date', 'datetimerange', 'textarea'].includes(typeStr.toLowerCase())) {
            return {
                type: typeStr.toLowerCase()
            };
        }

        return { type: 'unknown' };
    }
    typeChange = (obj: any): any => {
        switch (obj.type) {
            case "array":
                return [this.typeChange(obj.elementType)];
            case "object":
                let data: any = {};
                for (let i = 0; i < obj.fields.length; i++) {
                    data[obj.fields[i].key] = this.typeChange(obj.fields[i].type);
                }
                return data;
            case "boolean":
                return true
            default:
                return "";
        }
    };

    parseFields(fieldsStr: string): { key: string; type: Type }[] {
        // console.log("Parsing fields: ", fieldsStr);  // Debug output
        const fields: { key: string; type: Type }[] = [];
        let lastIndex = 0;
        let braceLevel = 0, angleLevel = 0; // 分别跟踪大括号和尖括号的层数
        let currentFieldStart = 0; // 当前字段开始的位置

        for (let i = 0; i < fieldsStr.length; i++) {
            const ch = fieldsStr[i];
            if (ch === '{' || ch === '<') {
                braceLevel += (ch === '{') ? 1 : 0;
                angleLevel += (ch === '<') ? 1 : 0;
            } else if (ch === '}' || ch === '>') {
                braceLevel -= (ch === '}') ? 1 : 0;
                angleLevel -= (ch === '>') ? 1 : 0;
            }

            // 当达到顶层时，使用逗号来确定字段的结束
            if (braceLevel === 0 && angleLevel === 0 && ch === ',') {
                fields.push(this.extractField(fieldsStr.substring(currentFieldStart, i).trim()));
                currentFieldStart = i + 1;  // 更新字段开始的位置
            }
        }

        // 处理最后一个字段
        if (currentFieldStart < fieldsStr.length) {
            fields.push(this.extractField(fieldsStr.substring(currentFieldStart).trim()));
        }

        return fields;
    }

    extractField(fieldStr: string): { key: string; type: Type } {
        const colonIndex = fieldStr.indexOf(':');  // 找到第一个冒号，这应该是key和type的分隔点
        if (colonIndex === -1) {
            console.error("Error parsing field: ", fieldStr);  // Debug: 输出错误字段信息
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

            const properties = Object.keys(value).map(key => {
                try {
                    const type = this.getType(value[key], history);
                    return `${key}:${type.type}`;
                } catch (error) {
                    console.error(`Error parsing property ${key}:`, error);
                    return `${key}:unknown`;
                }
            }).join(', ');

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