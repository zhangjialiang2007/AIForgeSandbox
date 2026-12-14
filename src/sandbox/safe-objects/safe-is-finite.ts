/**
 * 安全 isFinite 函数实现
 * 
 * 提供安全的 isFinite 函数实现，用于在沙箱环境中安全地检查是否为有限数。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { NativeFunction } from '../types';
import { registerSafeObject } from './registry';

/**
 * 创建类型安全的 isFinite 函数
 */
export function createSafeIsFinite(): NativeFunction {
	return (value: unknown) => isFinite(Number(value));
}

// 自动注册到注册表
registerSafeObject('isFinite', createSafeIsFinite);
