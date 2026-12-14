/**
 * 安全对象注册表
 * 
 * 管理所有安全对象的工厂函数注册，支持动态注册和查找。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { SafeMathObject, SafeJSONObject, SafeDateConstructor, SandboxConsole, SafeObjectType } from './types';
import { NativeFunction } from '../types';

/**
 * 安全对象工厂函数类型
 */
export type SafeObjectFactory = () => SafeMathObject | SafeJSONObject | SafeDateConstructor | SandboxConsole | NativeFunction;

/**
 * 安全对象注册表
 * 存储名称到工厂函数的映射
 */
const registry = new Map<SafeObjectType, SafeObjectFactory>();

/**
 * 注册安全对象工厂函数
 * 
 * @param name 安全对象类型名称
 * @param factory 工厂函数
 * 
 * @example
 * ```typescript
 * registerSafeObject('Math', createSafeMath);
 * ```
 */
export function registerSafeObject(name: SafeObjectType, factory: SafeObjectFactory): void {
	if (registry.has(name)) {
		console.warn(`Safe object '${name}' is already registered, overwriting...`);
	}
	registry.set(name, factory);
}

/**
 * 获取已注册的安全对象工厂函数
 * 
 * @param name 安全对象类型名称
 * @returns 工厂函数，如果未注册则返回 undefined
 */
export function getSafeObjectFactory(name: SafeObjectType): SafeObjectFactory | undefined {
	return registry.get(name);
}

/**
 * 检查安全对象是否已注册
 * 
 * @param name 安全对象类型名称
 * @returns 是否已注册
 */
export function isSafeObjectRegistered(name: SafeObjectType): boolean {
	return registry.has(name);
}

/**
 * 获取所有已注册的安全对象名称
 * 
 * @returns 已注册的名称数组
 */
export function getRegisteredSafeObjectNames(): SafeObjectType[] {
	return Array.from(registry.keys());
}
