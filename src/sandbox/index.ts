/**
 * JavaScript 代码执行沙箱系统
 * 
 * 提供安全的 JavaScript 代码执行环境，支持 InstanceInvoker 集成，
 * 实现零容忍的安全策略和完善的运行时保护机制。
 * 
 * 主要特性：
 * - 🔒 安全执行：100% 拦截危险操作
 * - 🚀 高性能：轻量级自定义解析器
 * - 🔧 易集成：与 InstanceInvoker 无缝集成
 * - 📊 可监控：完整的性能和安全监控
 * - 🎯 可配置：灵活的安全规则和限制配置
 * 
 * @example
 * ```typescript
 * import { ScriptSandbox, createSandbox } from './sandbox';
 * import { InstanceInvoker } from '../instance-invoker';
 * 
 * // 创建沙箱实例
 * const sandbox = createSandbox({
 *   customSecurityRules: []
 * });
 * 
 * // 注册 InstanceInvoker 实例
 * const userService = new InstanceInvoker();
 * userService.setInstance(new UserService());
 * sandbox.registerInstance('userService', userService);
 * 
 * // 执行代码
 * const result = await sandbox.executeCode(`
 *   const user = await userService.createUser({
 *     name: 'Alice',
 *     email: 'alice@example.com'
 *   });
 *   console.log('User created:', user);
 *   return user.id;
 * `);
 * 
 * if (result.success) {
 *   console.log('Execution result:', result.value);
 * } else {
 *   console.error('Execution failed:', result.error);
 * }
 * ```
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

// ================================
// 主要类和接口导出
// ================================

// 主沙箱类
export { ScriptSandbox, createSandbox, createSecureSandbox } from './script-sandbox';

// 导入需要的类型和函数
import type { SandboxOptions, SandboxExecutionResult } from './types';
import type { InstanceInvoker } from '../instance-invoker';
import { ScriptSandbox, createSandbox } from './script-sandbox';

// 核心组件
export { CodeValidator } from './code-validator';
export { ExecutionContextManager } from './execution-context';
export { CodeInjector } from './code-injector';
export { CodeCompiler } from './code-compiler';

// 新的模块化组件
export { SandboxEnvironmentManager } from './sandbox-environment';
export { ExecutionManager } from './execution-manager';
export { SandboxUtil } from './sandbox-util';
export { CompileErrorCode } from './code-compiler';

// 导入 SandboxUtil 用于内部使用
import { SandboxUtil } from './sandbox-util';

// 代码执行实例管理
export { ExecutionInstanceManager } from './execution-instance-manager';
export type { ExecutionInstance, IExecutionInstanceManager } from './execution-instance-manager';

// 安全规则
export {
	FORBIDDEN_KEYWORDS,
	FORBIDDEN_GLOBALS,
	FORBIDDEN_PROPERTIES,
	ALLOWED_APIS,
	CORE_SECURITY_RULES,
	getAllSecurityRules,
	isForbiddenIdentifier,
	isForbiddenProperty,
	isAllowedAPI,
	getAllowedAPIs
} from './security-rules';

// ================================
// 类型定义导出
// ================================

// 主要接口
export type {
	IScriptSandbox,
	SandboxOptions,
	SandboxExecutionResult,
	SandboxCompileResult,
	SandboxCompiledScript,
	SandboxValue,
	ExecuteCodeOptions,
	CompileOptions,
	SandboxError
} from './types';

export { asSandboxValue } from './types';

// 枚举和值导出
export {
	ExecutionStatus,
	SandboxErrorType
} from './types';

// 自定义异常类
export {
	ExecutionInstanceError,
	SandboxStopException,
	SandboxTimeoutException
} from './types';

// 安全控制类型
export type {
	SecurityRule,
	SecurityRuleType,
	SecurityContext,
	SecurityViolation,
	SecurityValidationResult
} from './types';

// 执行上下文类型
export type {
	ScopeType,
	SandboxVariableInfo,
	Scope,
	SandboxExecutionContext,
	ExecutionState,
	ErrorHandler,
	IExecutionContextManager
} from './types';


// ================================
// 常量导出
// ================================

/**
 * 沙箱版本信息
 */
export const SANDBOX_VERSION = '1.0.0';

/**
 * 默认沙箱配置
 */
export const DEFAULT_SANDBOX_OPTIONS: SandboxOptions = {
	customSecurityRules: []
};

/**
 * 安全沙箱配置
 */
export const SECURE_SANDBOX_OPTIONS: SandboxOptions = {
	customSecurityRules: []
};

// ================================
// 工具函数导出
// ================================

/**
 * 检查代码是否包含危险关键字
 */
export function containsDangerousKeywords(code: string): boolean {
	const result = SandboxUtil.validateCodeSafety(code);
	return !result.safe;
}

/**
 * 快速安全检查
 */
export function quickSecurityCheck(code: string): {
	safe: boolean;
	violations: string[];
} {
	const result = SandboxUtil.validateCodeSafety(code);
	return {
		safe: result.safe,
		violations: result.issues
	};
}

/**
 * 创建带有预配置实例的沙箱
 */
export function createSandboxWithInstances(
	instances: Record<string, InstanceInvoker>,
	options?: SandboxOptions
): ScriptSandbox {
	const sandbox = createSandbox(options);

	Object.entries(instances).forEach(([name, invoker]) => {
		sandbox.registerInstance(name, invoker);
	});

	return sandbox;
}

/**
 * 批量执行代码片段
 */
export async function executeBatch(
	sandbox: ScriptSandbox,
	codeSnippets: string[]
): Promise<SandboxExecutionResult[]> {
	const results: SandboxExecutionResult[] = [];

	for (const code of codeSnippets) {
		const result = await sandbox.executeCode(code);
		results.push(result);

		// 如果执行失败，停止后续执行
		if (result.executionStatus !== 'completed') {
			break;
		}
	}

	return results;
}

// ================================
// 默认导出
// ================================

/**
 * 默认导出主沙箱类
 */
export default ScriptSandbox;
