/**
 * 安全 parseFloat 函数实现
 * 
 * 提供安全的 parseFloat 函数实现，用于在沙箱环境中安全地解析浮点数。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { NativeFunction } from '../types';
import { registerSafeObject } from './registry';

/**
 * 创建类型安全的 parseFloat 函数
 */
export function createSafeParseFloat(): NativeFunction {
	return (string: unknown) => parseFloat(String(string));
}

// 自动注册到注册表
registerSafeObject('parseFloat', createSafeParseFloat);
