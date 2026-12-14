/**
 * 安全 JSON 对象实现
 * 
 * 提供安全的 JSON 对象实现，用于在沙箱环境中安全地处理 JSON 数据。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { SafeJSONObject } from './types';
import { registerSafeObject } from './registry';

/**
 * 创建类型安全的 JSON 对象
 */
export function createSafeJSON(): SafeJSONObject {
	return {
		parse: (text: string, reviver?: (key: string, value: unknown) => unknown) =>
			JSON.parse(text, reviver),
		stringify: (value: unknown, replacer?: (key: string, value: unknown) => unknown, space?: string | number) =>
			JSON.stringify(value, replacer as ((key: string, value: unknown) => unknown) | undefined, space)
	};
}

// 自动注册到注册表
registerSafeObject('JSON', createSafeJSON);
