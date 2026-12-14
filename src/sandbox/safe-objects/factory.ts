/**
 * 安全对象工厂函数
 * 
 * 通过字符串名称创建对应的安全对象实例。
 * 使用注册机制，实现了解耦，外部只需要知道类型和工厂接口，不需要知道具体实现。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { SafeMathObject, SafeJSONObject, SafeDateConstructor, SandboxConsole, SafeObjectType } from './types';
import { NativeFunction } from '../types';
import { getSafeObjectFactory, getRegisteredSafeObjectNames } from './registry';

// 导入所有实现文件以触发自动注册
import './safe-math';
import './safe-json';
import './safe-date';
import './safe-console';
import './safe-parse-int';
import './safe-parse-float';
import './safe-is-nan';
import './safe-is-finite';

/**
 * 创建安全对象的工厂函数
 * 
 * @param name 安全对象类型名称
 * @returns 对应的安全对象实例
 * @throws 如果传入不支持的类型名称，抛出错误
 * 
 * @example
 * ```typescript
 * const math = createSafeObject('Math');
 * const json = createSafeObject('JSON');
 * ```
 */
export function createSafeObject(name: SafeObjectType): SafeMathObject | SafeJSONObject | SafeDateConstructor | SandboxConsole | NativeFunction {
	const factory = getSafeObjectFactory(name);
	if (!factory) {
		const available = getRegisteredSafeObjectNames().join(', ');
		throw new Error(`Unsupported safe object type: ${name}. Available types: ${available || 'none registered'}`);
	}
	return factory();
}
