/**
 * 安全对象类型和工厂函数统一导出
 * 
 * 只导出类型定义和工厂函数，不导出具体实现，实现解耦。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

// 导出所有类型定义
export * from './types';

// 导出工厂函数
export { createSafeObject } from './factory';
