/**
 * 安全 Date 构造函数实现
 * 
 * 提供安全的 Date 构造函数实现，用于在沙箱环境中安全地创建和操作日期对象。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { SafeDateConstructor } from './types';
import { registerSafeObject } from './registry';

/**
 * 创建类型安全的 Date 构造函数
 */
export function createSafeDate(): SafeDateConstructor {
	// 创建一个安全的 Date 构造函数包装器
	const safeDate = function (...args: unknown[]): Date | string {
		if (new.target) {
			// 作为构造函数调用
			if (args.length === 0) {
				return new Date();
			} else if (args.length === 1) {
				return new Date(args[0] as string | number);
			} else {
				// 多个参数的情况
				const [year, month, ...rest] = args.map(arg => Number(arg));
				return new Date(year, month, ...rest);
			}
		} else {
			// 作为普通函数调用，返回字符串
			return new Date().toString();
		}
	} as SafeDateConstructor;

	// 添加静态方法
	safeDate.now = () => Date.now();
	safeDate.parse = (dateString: unknown) => Date.parse(String(dateString));
	safeDate.UTC = (...args: unknown[]) => {
		const numbers = args.map(arg => Number(arg)) as [number, number, ...number[]];
		return Date.UTC(...numbers);
	};

	return safeDate;
}

// 自动注册到注册表
registerSafeObject('Date', createSafeDate);
