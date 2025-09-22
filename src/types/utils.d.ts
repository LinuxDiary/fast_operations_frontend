/**
 * 工具函数相关类型定义
 */

/**
 * 文本处理选项
 */
interface TextProcessingOptions {
  /** 是否移除BOM标记 */
  removeBOM?: boolean;
  /** 是否确保以换行符结尾 */
  ensureEndingNewline?: boolean;
  /** 目标换行符类型 */
  lineEndingType?: 'unix' | 'windows' | 'mac';
}

/**
 * 脚本处理结果
 */
interface ScriptProcessingResult {
  /** 处理后的脚本内容 */
  content: string;
  /** 是否发生了修改 */
  modified: boolean;
  /** 处理的操作列表 */
  operations: string[];
}

/**
 * 换行符类型枚举
 */
type LineEndingType = 'unix' | 'windows' | 'mac';

/**
 * 换行符映射
 */
interface LineEndingMap {
  unix: '\n';
  windows: '\r\n';
  mac: '\r';
}

export {
  TextProcessingOptions,
  ScriptProcessingResult,
  LineEndingType,
  LineEndingMap
};