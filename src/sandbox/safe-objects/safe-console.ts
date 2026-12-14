/**
 * 安全 Console 对象实现
 * 
 * 提供安全的 Console 对象实现，用于在沙箱环境中安全地输出日志信息。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { SandboxConsole } from './types';
import { registerSafeObject } from './registry';

/**
 * 创建类型安全的 console 对象
 */
export function createSafeConsole(): SandboxConsole {
	return {
		log: (...args: unknown[]) => {
			// 在沙箱环境中，调用真实的 console.log
			// 这样测试中的 spy 可以捕获到调用
			console.log(...args);
		},
		warn: (...args: unknown[]) => console.warn(...args),
		error: (...args: unknown[]) => console.error(...args)
	};
}

// 自动注册到注册表
registerSafeObject('Console', createSafeConsole);
