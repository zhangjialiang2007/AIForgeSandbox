/**
 * 安全 parseInt 函数实现
 * 
 * 提供安全的 parseInt 函数实现，用于在沙箱环境中安全地解析整数。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { NativeFunction } from '../types';
import { registerSafeObject } from './registry';

/**
 * 创建类型安全的 parseInt 函数
 */
export function createSafeParseInt(): NativeFunction {
	return (string: unknown, radix?: unknown) =>
		parseInt(String(string), radix as number);
}

// 自动注册到注册表
registerSafeObject('parseInt', createSafeParseInt);
