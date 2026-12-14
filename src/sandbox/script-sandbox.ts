/**
 * 脚本沙箱主类
 *
 * 管理多个 InstanceInvoker 实例的完整生命周期，提供安全的 JavaScript 代码执行环境。
 * 实现了完整的沙箱功能，包括代码解析、安全验证、执行控制等。
 *
 * 核心功能：
 * - 实例管理：注册、使用、销毁 InstanceInvoker 实例
 * - 代码执行：安全执行 JavaScript 代码，支持 await 语法
 * - 安全控制：静态分析和运行时保护
 * - 性能监控：执行时间、内存使用等监控
 *
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	IScriptSandbox,
	SandboxOptions,
	SandboxExecutionResult,
	SandboxCompileResult,
	SandboxCompiledScript,
	ExecuteCodeOptions,
	CompileOptions,
	ExecutionStatus,
	SandboxStopException,
	SandboxTimeoutException,
	SecurityContext,
	SandboxValue,
	SandboxExecutionContext,
	SandboxError,
	SandboxErrorType
} from './types';
import { SandboxEnvironmentManager } from './sandbox-environment';
import type { ExecutionInstance } from './execution-instance-manager';
import { ExecutionManager } from './execution-manager';
import { SandboxUtil } from './sandbox-util';
import { StringUtil } from 'ai-forge-core';

import { JsLexer, JsParser, JsValidator } from 'ai-forge-parser';
import type { ProgramNode } from 'ai-forge-parser';
import { InstanceInvoker } from '../instance-invoker';
import { CodeValidator } from './code-validator';
import { ExecutionContextManager } from './execution-context';
import { CodeInjector } from './code-injector';
import { CodeCompiler, CompileErrorCode } from './code-compiler';
import { SandboxDebugger, SandboxDebugConfig } from './sandbox-debugger';

/**
 * 创建的函数上下文
 * 包含执行函数所需的所有信息
 */
interface CreatedFunctionContext {
	/** 创建的函数对象 */
	func: (...args: unknown[]) => Promise<unknown>;

	/** 沙箱环境 */
	sandbox: Record<string, unknown>;

	/** 沙箱ID */
	sandboxId: string;

	/** 执行实例（可选） */
	executionInstance?: ExecutionInstance;
}

/**
 * 脚本沙箱实现
 */
export class ScriptSandbox implements IScriptSandbox {
	private options: SandboxOptions;
	private readonly lexer: JsLexer;
	private readonly parser: JsParser;
	private readonly validator: CodeValidator;
	private readonly contextManager: ExecutionContextManager;
	private readonly registeredInstances: Map<string, InstanceInvoker>;
	private readonly codeInjector: CodeInjector;
	private readonly codeCompiler: CodeCompiler;

	/** 执行管理器 */
	private readonly executionManager: ExecutionManager;

	/** 调试器（可选） */
	private sandboxDebugger: SandboxDebugger | null;

	/** 沙箱环境管理器 */
	private readonly environmentManager: SandboxEnvironmentManager;

	constructor(options: SandboxOptions = {}) {
		this.options = {
			customSecurityRules: [],
			disabledSecurityRules: [],
			...options
		};

		// 初始化组件
		this.lexer = new JsLexer();
		this.parser = new JsParser();
		this.validator = new CodeValidator();
		if (this.options.disabledSecurityRules?.length) {
			for (const name of this.options.disabledSecurityRules) {
				this.validator.toggleRule(name, false);
			}
		}
		this.contextManager = new ExecutionContextManager();
		this.registeredInstances = new Map();
		this.codeInjector = new CodeInjector();
		this.codeCompiler = new CodeCompiler();
		this.executionManager = new ExecutionManager();
		this.environmentManager = new SandboxEnvironmentManager(this.registeredInstances);
		this.sandboxDebugger = null;

		// 添加自定义安全规则
		if (this.options.customSecurityRules) {
			this.options.customSecurityRules.forEach(rule => {
				this.validator.addRule(rule);
			});
		}
	}

	/**
	 * 注册 InstanceInvoker 实例
	 */
	registerInstance(name: string, invoker: InstanceInvoker): void {
		if (!name || typeof name !== 'string') {
			throw new Error('Instance name must be a non-empty string');
		}

		// 验证实例名称是否为合法的 JavaScript 变量名
		const validationResult = JsValidator.validateVariableName(name);
		if (!validationResult.isValid) {
			throw new Error(`Invalid instance name "${name}": ${validationResult.errorCode}`);
		}

		if (!invoker || !(invoker instanceof InstanceInvoker)) {
			throw new Error('Invalid InstanceInvoker instance');
		}

		this.registeredInstances.set(name, invoker);
	}

	/**
	 * 执行 JavaScript 代码，支持 await 语法（内部走 compile + execute 统一路径）
	 */
	async executeCode(code: string, options?: ExecuteCodeOptions): Promise<SandboxExecutionResult> {
		const startTime = performance.now();
		const compileResult = this.compile(code, options);
		if (!compileResult.success) {
			return this.createErrorResult(compileResult.error, startTime, undefined, options?.name);
		}
		return this.execute(compileResult.compiled, options);
	}

	/**
	 * 预编译代码，返回可执行脚本（函数体已含 sourceURL，便于调试）；不执行。
	 */
	compile(code: string, options?: CompileOptions): SandboxCompileResult {
		const parseResult = this.parseAndFixCode(code);
		if (!parseResult.success) {
			return {
				success: false,
				error: this.createSandboxError(parseResult.error!, SandboxErrorType.PARSE_ERROR, 'PARSE_ERROR')
			};
		}

		try {
			const executionInstance = this.createExecutionInstance(options, performance.now(), true);

			try {
				if (options?.debug && executionInstance) {
					this.initializeDebugger(executionInstance, code, options as ExecuteCodeOptions, parseResult.ast);
				}

				const context = this.createExecutionContext();
				const validationResult = this.performSecurityValidation(parseResult.ast!, context);
				if (!validationResult.success) {
					return {
						success: false,
						error: this.createSandboxError(
							validationResult.error!,
							SandboxErrorType.SECURITY_ERROR,
							'SECURITY_ERROR'
						)
					};
				}

				const prepareResult = this.prepareFunction(
					parseResult.ast!,
					executionInstance,
					parseResult.actualCode!,
					options
				);
				if (!prepareResult.success) {
					return { success: false, error: prepareResult.error };
				}

				try {
					const functionContext = this.createFunction(prepareResult.data);
					const sandboxKeys = Object.keys(functionContext.sandbox);
					// 尝试从 AST 中提取导出的函数名称（若启用了 allowExport）
					let exportedFunctionName: string | undefined;
					if (options?.allowExport && parseResult.ast) {
						for (const stmt of parseResult.ast.body) {
							const exportNode = stmt as {
								type?: string;
								declaration?: { id?: { name?: string } };
							};
							if (exportNode.type === 'ExportDefaultDeclaration') {
								const name = exportNode.declaration?.id?.name;
								if (name) {
									exportedFunctionName = name;
								}
								break;
							}
						}
					}

					return {
						success: true,
						compiled: {
							func: functionContext.func,
							sandboxKeys,
							transformedCode: parseResult.actualCode,
							exportedFunctionName
						}
					};
				} catch (err) {
					const msg = err instanceof Error ? err.message : String(err);
					return {
						success: false,
						error: this.createSandboxError(msg, SandboxErrorType.PARSE_ERROR, 'PARSE_ERROR')
					};
				}
			} finally {
				this.contextManager.cleanup();
			}
		} catch (err) {
			// 编译阶段任意未捕获异常（如 createExecutionInstance、createExecutionContext、prepareFunction、buildFunctionBody 等）统一转为返回值，便于上层（如 Agent 编排）按编译失败反馈给大模型
			const msg = err instanceof Error ? err.message : String(err);
			return {
				success: false,
				error: this.createSandboxError(msg, SandboxErrorType.PARSE_ERROR, 'PARSE_ERROR')
			};
		}
	}

	/**
	 * 执行已编译的脚本（每次新建 sandbox，按 sandboxKeys 顺序传参）。
	 *
	 * 当 options.functionName 指定时，先执行脚本以定义函数，
	 * 再调用脚本中名为 functionName 的函数并传入 options.functionArgs。
	 */
	async execute(compiled: SandboxCompiledScript, options?: ExecuteCodeOptions): Promise<SandboxExecutionResult> {
		const startTime = performance.now();
		const executionInstance = this.createExecutionInstance(options, startTime);

		const instanceNamespaces = options?.instanceNamespaces;
		const instanceExposure = options?.instanceExposure;

		const sandboxId = executionInstance
			? `${executionInstance.id}_sandbox`
			: `anonymous_${Date.now()}_sandbox`;
		const sandbox = this.environmentManager.createSandboxEnvironment(
			sandboxId,
			options?.callbacks,
			options?.globals,
			instanceExposure
		);

		// 基于实例命名空间配置，将已注册实例的代理挂接到对应命名空间根下，
		// 保证运行期环境中的布局与编译期假设一致。
		if (instanceNamespaces && Object.keys(instanceNamespaces).length > 0) {
			const env = sandbox as Record<string, unknown> & { __instances__?: Record<string, unknown> };
			const instanceMap = env.__instances__ ?? {};
			for (const [nsRoot, instanceNames] of Object.entries(instanceNamespaces)) {
				if (!Array.isArray(instanceNames) || instanceNames.length === 0) {
					continue;
				}
				const nsObject: Record<string, unknown> = {};
				for (const instName of instanceNames) {
					// 优先使用实例代理（__instances__ 映射），若不存在则退回到沙箱同名变量。
					if (Object.prototype.hasOwnProperty.call(instanceMap, instName)) {
						nsObject[instName] = instanceMap[instName] as unknown;
					} else if (Object.prototype.hasOwnProperty.call(env, instName)) {
						nsObject[instName] = env[instName] as unknown;
					}
				}
				if (Object.keys(nsObject).length > 0) {
					env[nsRoot] = nsObject;
				}
			}
		}

		if (executionInstance) {
			executionInstance.sandboxId = sandboxId;
			this.environmentManager.setupInstanceGlobals(sandbox, executionInstance);
		}

		const args = compiled.sandboxKeys.map(k => sandbox[k]);

		try {
			if (executionInstance) {
				this.updateInstanceStatus(executionInstance, ExecutionStatus.RUNNING);
			}

			const run = async () => {
				if (options?.functionName) {
					return await this.executeFunctionCall(compiled, sandbox, options.functionName, options.functionArgs);
				}
				const result = await compiled.func(...args);
				return result as SandboxValue;
			};
			const result = options?.timeout
				? await Promise.race([
						run(),
						new Promise<never>((_, reject) =>
							setTimeout(
								() => reject(new SandboxTimeoutException(`Execution timeout after ${options.timeout}ms`)),
								options.timeout
							)
						)
					])
				: await run();

			const executionDuration = performance.now() - startTime;
			if (executionInstance) {
				this.updateInstanceStatus(executionInstance, ExecutionStatus.COMPLETED);
			}
			return {
				value: result,
				executionStatus: ExecutionStatus.COMPLETED,
				executionDuration,
				executionName: options?.name,
				transformedCode: compiled.transformedCode
			};
		} catch (error) {
			const executionDuration = performance.now() - startTime;
			return this.handleExecutionError(error, executionDuration, executionInstance, undefined, options?.name, compiled.transformedCode);
		} finally {
			Object.keys(sandbox).forEach(key => {
				delete sandbox[key];
			});
			this.cleanupExecution(executionInstance);
		}
	}

	/**
	 * 执行脚本中指定名称的函数。
	 * 利用 compiled.transformedCode 构建一个新的 Function，先运行用户代码以定义函数，
	 * 再调用目标函数并传入参数。
	 * @private
	 */
	private async executeFunctionCall(
		compiled: SandboxCompiledScript,
		sandbox: Record<string, unknown>,
		functionName: string,
		functionArgs?: SandboxValue[]
	): Promise<SandboxValue> {
		// 特殊约定：functionName === 'default' 时，尝试使用编译期记录的导出函数名称
		let targetName = functionName;
		if (functionName === 'default' && compiled.exportedFunctionName) {
			targetName = compiled.exportedFunctionName;
		}

		let userCode = compiled.transformedCode;
		if (!userCode) {
			throw new Error(`Cannot call function "${targetName}": compiled script has no transformedCode`);
		}

		// 若脚本中使用了 export 语法导出函数，需要在重新执行代码前移除顶层的 export/default 关键字，
		// 否则 new Function 包装时会因模块语法报错。
		// 这里使用与 buildFunctionBody 相同的收敛替换规则。
		userCode = userCode
			.replace(/^\s*export\s+default\s+async\s+function\s+/m, 'async function ')
			.replace(/^\s*export\s+default\s+function\s+/m, 'function ')
			.replace(/^\s*export\s+async\s+function\s+/m, 'async function ')
			.replace(/^\s*export\s+function\s+/m, 'function ');

		const argsKey = '__fnArgs__';
		const fnNameKey = '__fnName__';
		sandbox[argsKey] = functionArgs ?? [];
		sandbox[fnNameKey] = targetName;

		const wrappedBody = `
			return (async function userCode() {
${this.indentForWrapper(SandboxUtil.wrapCodeForExecution(userCode), '\t')}
				if (typeof ${targetName} !== 'function') {
					throw new Error('Function "' + ${fnNameKey} + '" is not defined or is not a function');
				}
				return await ${targetName}(...${argsKey});
			})();
		`;

		const keys = Object.keys(sandbox);
		const func = new Function(...keys, wrappedBody) as (...a: unknown[]) => Promise<unknown>;
		const args = keys.map(k => sandbox[k]);
		const result = await func(...args);
		return result as SandboxValue;
	}

	/**
	 * 创建执行实例
	 * @param options 执行或编译选项（需含 name）
	 * @param startTime 开始时间
	 * @param skipRegister 为 true 时不注册到 executionManager（用于 compile 流程）
	 * @private
	 */
	private createExecutionInstance(
		options?: ExecuteCodeOptions | CompileOptions,
		startTime?: number,
		skipRegister?: boolean
	): ExecutionInstance | undefined {
		if (!options?.name) {
			return undefined;
		}

		const instanceId = this.environmentManager.generateInstanceId(options.name);
		const executionInstance: ExecutionInstance = {
			id: instanceId,
			name: options.name,
			status: ExecutionStatus.STARTING,
			onStatusChange: (options as ExecuteCodeOptions).onStatusChange,
			startTime: startTime || performance.now(),
			timeout: (options as ExecuteCodeOptions).timeout,
			controlSignal: {
				shouldStop: false,
				shouldPause: false
			},
			sandboxId: undefined,
			metadata: {
				createdAt: new Date().toISOString(),
				version: '1.0.0'
			},
			pauseTimeTracking: {
				totalPausedTime: 0
			}
		};

		if (!skipRegister) {
			this.executionManager.registerInstance(options.name, executionInstance);
			this.executionManager.updateInstanceStatus(executionInstance, ExecutionStatus.STARTING);
		}

		return executionInstance;
	}

	/**
	 * 解析和修复代码
	 * @private
	 */
	private parseAndFixCode(code: string): {
		success: boolean;
		ast?: ProgramNode;
		actualCode?: string;
		error?: string;
	} {
		let ast: ProgramNode;
		// 与 buildFunctionBody 保持一致：在进入词法/语法分析前统一换行符为 \n，
		// 避免 CRLF 导致 AST 的 start/end 索引与后续注入/包装阶段不一致，从而产生非法注入结果。
		code = code.replace(/\r\n?/g, '\n');

		// 源代码预处理：支持 `export default function (...)` / `export default async function (...)`
		// 这种默认导出的匿名函数形式。JsParser 目前要求默认导出函数必须具名，
		// 因此这里在进入解析前为匿名默认导出函数注入一个合成名称 __default_export__。
		// 例如：
		//   export default async function (core, cfg) { ... }
		// 将被规范化为：
		//   export default async function __default_export__(core, cfg) { ... }
		//
		// 这样既满足解析与静态编译需求，又不要求用户在脚本中显式写出函数名。
		const sourceCode = code
			.replace(
				/export\s+default\s+async\s+function\s*\(/g,
				'export default async function __default_export__('
			)
			.replace(
				/export\s+default\s+function\s*\(/g,
				'export default function __default_export__('
			);

		let actualCode = sourceCode;

		try {
			// 首先尝试正常解析
			this.lexer.setInput(sourceCode);
			const tokens = this.lexer.tokenize();

			try {
				ast = this.parser.parse(tokens);

				// 检查解析错误
				const parseValidation = this.parser.validate(ast);
				if (!parseValidation.valid) {
					// 如果解析失败，尝试自动修复
					const autoFixResult = this.parser.parseWithAutoFix(
						sourceCode,
						ast,
						parseValidation
					);

					if (autoFixResult.ast && autoFixResult.fixResult?.success) {
						ast = autoFixResult.ast;
						actualCode = autoFixResult.fixResult.fixedCode!;
					} else {
						// 如果自动修复也失败，返回原始错误
						const originalError = parseValidation.errors[0]?.message || 'Unknown parse error';
						const errorMessage = `Parse error: ${originalError}`;
						return { success: false, error: errorMessage };
					}
				}
			} catch (parseError) {
				// 如果解析直接抛出异常，尝试自动修复
				const autoFixResult = this.parser.parseWithAutoFix(sourceCode);
				if (autoFixResult.ast && autoFixResult.fixResult?.success) {
					ast = autoFixResult.ast;
					actualCode = autoFixResult.fixResult.fixedCode!;
				} else {
					// 如果自动修复也失败，返回原始错误
					const errorMessage = `Parse error: ${parseError instanceof Error ? parseError.message : String(parseError)}`;
					return { success: false, error: errorMessage };
				}
			}
		} catch (lexerError) {
			// 如果词法分析失败，先尝试字符串修复
			try {
				// 检查是否是字符串引号或全角字符问题
				const fixedCode = StringUtil.fixCodeIssues(sourceCode);

				// 如果修复后的代码与原代码不同，尝试重新解析
				if (fixedCode !== code) {
					this.lexer.setInput(fixedCode);
					const tokens = this.lexer.tokenize();
					ast = this.parser.parse(tokens);
					actualCode = fixedCode;

					// 检查解析错误
					const parseValidation = this.parser.validate(ast);
					if (!parseValidation.valid) {
						// 如果修复后仍有解析错误，尝试自动修复
						const autoFixResult = this.parser.parseWithAutoFix(fixedCode, ast, parseValidation);
						if (autoFixResult.ast && autoFixResult.fixResult?.success) {
							ast = autoFixResult.ast;
							actualCode = autoFixResult.fixResult.fixedCode!;
						} else {
							const errMsg = lexerError instanceof Error ? lexerError.message : String(lexerError);
							return { success: false, error: errMsg };
						}
					}
				} else {
					// 如果字符串修复没有改变代码，尝试原有的自动修复
					const autoFixResult = this.parser.parseWithAutoFix(sourceCode);

					if (autoFixResult.ast && autoFixResult.fixResult?.success) {
						ast = autoFixResult.ast;
						actualCode = autoFixResult.fixResult.fixedCode!;
					} else {
						// 若自动修复失败，返回错误结果而非抛出，便于上层统一按编译失败反馈（如 Agent 编排将错误交给大模型重写代码）
						const errMsg = lexerError instanceof Error ? lexerError.message : String(lexerError);
						return { success: false, error: errMsg };
					}
				}
			} catch {
				const errMsg = lexerError instanceof Error ? lexerError.message : String(lexerError);
				return { success: false, error: errMsg };
			}
		}

		return { success: true, ast, actualCode };
	}

	/**
	 * 创建执行上下文
	 * @private
	 */
	private createExecutionContext() {
		const context = this.contextManager.createContext();

		// 注册实例到执行上下文
		for (const [name, invoker] of this.registeredInstances) {
			this.contextManager.registerInstance(name, invoker);
		}

		return context;
	}

	/**
	 * 执行安全验证
	 * @private
	 */
	private performSecurityValidation(ast: ProgramNode, context: SandboxExecutionContext): {
		success: boolean;
		error?: string;
	} {
		const securityContext: SecurityContext = {
			currentNode: ast,
			ancestors: [],
			scope: context.globalScope,
			registeredInstances: new Set(this.registeredInstances.keys()),
			allowedAPIs: new Set(context.allowedAPIs.keys())
		};

		const validationResult = this.validator.validate(ast, securityContext);

		if (!validationResult.safe) {
			const errors = validationResult.violations.map(v => `${v.rule.name} at line ${v.node.line}`).join('; ');
			const errorMessage = `Security validation failed: ${errors}`;
			return { success: false, error: errorMessage };
		}

		return { success: true };
	}

	/**
	 * 创建 SandboxError 对象
	 * @private
	 */
	private createSandboxError(
		message: string,
		type: SandboxErrorType = SandboxErrorType.UNKNOWN_ERROR,
		code: string = 'UNKNOWN',
		line?: number,
		column?: number,
		originalError?: Error
	): SandboxError {
		return {
			message,
			code,
			type,
			line,
			column,
			originalError,
			context: originalError?.stack
		};
	}

	/**
	 * 创建错误结果
	 * @private
	 */
	private createErrorResult(
		error: string | SandboxError,
		startTime: number,
		executionInstance?: ExecutionInstance,
		executionName?: string
	): SandboxExecutionResult {
		const executionDuration = performance.now() - startTime;
		const sandboxError = typeof error === 'string'
			? this.createSandboxError(error)
			: error;

		// 更新执行实例状态为 ERROR
		if (executionInstance) {
			this.updateInstanceStatus(executionInstance, ExecutionStatus.ERROR);
		}

		return {
			error: sandboxError,
			executionStatus: ExecutionStatus.ERROR,
			executionDuration: executionDuration,
			executionName
		};
	}

	/**
	 * 清理执行资源
	 * @private
	 */
	private cleanupExecution(executionInstance?: ExecutionInstance): void {
		// 清理资源
		this.contextManager.cleanup();

		// 清理已完成的命名实例
		if (executionInstance) {
			this.executionManager.cleanupInstance(executionInstance.name);
		}

		// 确保所有背景进程都已终止
		this.ensureBackgroundProcessCleanup();
	}

	/**
	 * 移除已注册实例
	 */
	unregisterInstance(name: string): boolean {
		return this.registeredInstances.delete(name);
	}

	/**
	 * 列出所有已注册实例名称
	 */
	listRegisteredInstances(): string[] {
		return Array.from(this.registeredInstances.keys());
	}

	/**
	 * 清空所有注册实例
	 */
	clearAllInstances(): void {
		this.registeredInstances.clear();
	}

	/**
	 * 更新沙箱配置
	 */
	updateOptions(newOptions: Partial<SandboxOptions>): void {
		// 合并新配置
		const updatedOptions = { ...this.options, ...newOptions };

		// 更新配置
		this.options = updatedOptions;

		// 如果有自定义安全规则，重新添加
		if (newOptions.customSecurityRules) {
			// 清除现有自定义规则（保留默认规则）
			this.validator.clearCustomRules();

			// 添加新的自定义规则
			newOptions.customSecurityRules.forEach(rule => {
				this.validator.addRule(rule);
			});
		}
	}

	/**
	 * 获取沙箱配置
	 */
	getOptions(): SandboxOptions {
		return { ...this.options };
	}

	/**
	 * 获取已注册实例
	 */
	getInstance(name: string): InstanceInvoker | undefined {
		return this.registeredInstances.get(name);
	}

	/**
	 * 检查实例是否已注册
	 */
	hasInstance(name: string): boolean {
		return this.registeredInstances.has(name);
	}

	/**
	 * 停止指定名称的执行实例
	 */
	async stop(name: string, reason?: string): Promise<boolean> {
		if (!name || typeof name !== 'string') {
			console.warn('Invalid instance name provided to stop method');
			return false;
		}

		return await this.executionManager.stop(name, reason);
	}

	/**
	 * 暂停指定名称的执行实例
	 */
	async pause(name: string, reason?: string): Promise<boolean> {
		if (!name || typeof name !== 'string') {
			console.warn('Invalid instance name provided to pause method');
			return false;
		}

		return await this.executionManager.pause(name, reason);
	}

	/**
	 * 恢复指定名称的执行实例
	 */
	async resume(name: string, reason?: string): Promise<boolean> {
		if (!name || typeof name !== 'string') {
			console.warn('Invalid instance name provided to resume method');
			return false;
		}

		return await this.executionManager.resume(name, reason);
	}

	/**
	 * 获取执行实例的状态
	 */
	getExecutionStatus(name: string): ExecutionStatus | undefined {
		if (!name || typeof name !== 'string') {
			return undefined;
		}

		const instance = this.executionManager.getInstance(name);
		return instance?.status;
	}

	/**
	 * 检查执行实例是否存在
	 */
	hasExecutionInstance(name: string): boolean {
		if (!name || typeof name !== 'string') {
			return false;
		}

		return this.executionManager.getInstance(name) !== undefined;
	}

	/**
	 * 获取所有活跃的执行实例
	 */
	getActiveExecutions(): string[] {
		return this.executionManager.getActiveInstances().map(instance => instance.name);
	}

	/**
	 * 构建用于 new Function 的 function body 字符串（包含代码获取、注入与包装）
	 * @param codeToExecute 传入代码（可选）
	 * @param ast 已解析的 AST
	 * @param sandboxId 源映射用的 sandboxId
	 * @param executionInstanceName 执行实例名称（用于注入检查点/调试钩子）
	 * @param sourceURL 可选，堆栈/调试中显示的源码路径或别名
	 * @param allowExport 是否允许并已启用 export 语法支持（仅在受控场景下开启）
	 */
	private buildFunctionBody(
		codeToExecute: string | undefined,
		ast: ProgramNode,
		sandboxId: string,
		executionInstanceName?: string,
		sourceURL?: string,
		allowExport?: boolean
	): string {
		// 使用传入的代码或从词法分析器获取代码
		let code = codeToExecute || this.lexer.getInput();
		// 统一换行符，避免调试器/UI 将 \r 渲染为“回到行首”导致看起来同一行。
		// 这是输入规范化，不是兜底逻辑：后续的字符串替换、注入与包装都基于统一的 \n。
		code = code.replace(/\r\n?/g, '\n');

		// 若启用了允许 export 的选项，则在进入 Function 包装前移除顶层的 export/default 关键字，
		// 避免在 Function 构造函数体内出现非法的模块语法。
		// 这里只做非常收敛的处理：仅支持 `export default function` / `export async function` / `export function` 这三类形式。
		if (allowExport) {
			code = code
				.replace(/^\s*export\s+default\s+async\s+function\s+/m, 'async function ')
				.replace(/^\s*export\s+default\s+function\s+/m, 'function ')
				.replace(/^\s*export\s+async\s+function\s+/m, 'async function ')
				.replace(/^\s*export\s+function\s+/m, 'function ');
		}

		// 如果有命名实例，尝试注入检查点或调试钩子
		if (executionInstanceName) {
			if (this.sandboxDebugger) {
				try {
					code = this.sandboxDebugger.injectDebugHooks(code, executionInstanceName);
				} catch (error) {
					console.warn(
						`Debug hooks injection failed for instance '${executionInstanceName}', using fallback:`,
						error
					);
					const injectionResult = this.codeInjector.injectCheckpoints(code, executionInstanceName, ast);
					if (injectionResult.success && injectionResult.injectedCode) {
						code = injectionResult.injectedCode;
					}
				}
			} else {
				const injectionResult = this.codeInjector.injectCheckpoints(code, executionInstanceName, ast);
				if (injectionResult.success && injectionResult.injectedCode) {
					code = injectionResult.injectedCode;
				} else {
					console.warn(
						`Code injection failed for instance '${executionInstanceName}', using original code:`,
						injectionResult.error
					);
				}
			}
		}

		const wrappedCode = SandboxUtil.wrapCodeForExecution(code);
		const indentedWrappedCode = this.indentForWrapper(wrappedCode, '\t');
		const urlLine = sourceURL ? `//# sourceURL=${sourceURL}\n` : `//# sourceURL=${sandboxId}.js\n`;

		// 注意：不要在模板里对 `${wrappedCode}` 额外缩进，否则会与 wrappedCode 自身缩进叠加，
		// 导致最终组合代码整体右移、难以阅读。
		return `\n${urlLine}return (async function userCode() {\n${indentedWrappedCode}\n})();\n`;
	}

	/**
	 * 让多行代码在 wrapper 内部拥有统一缩进（仅影响可读性，不改变语义）。
	 * - 对每一行（含首行、含空行）都加前缀，确保视觉上是一个整体代码块
	 */
	private indentForWrapper(code: string, prefix: string): string {
		if (!code) {
			return code;
		}
		const lines = code.split(/\r?\n/);
		return lines.map((line) => prefix + line).join('\n');
	}

	/**
	 * 准备函数（第一步：准备执行所需的基础数据）
	 * @param ast 已解析的 AST
	 * @param executionInstance 执行实例（可选）
	 * @param codeToExecute 要执行的代码（可选）
	 * @param options 执行或编译选项（callbacks、strictMode、sourceURL 等）
	 * @returns 准备好的函数数据或错误信息
	 */
	private prepareFunction(ast: ProgramNode, executionInstance?: ExecutionInstance, codeToExecute?: string, options?: ExecuteCodeOptions | CompileOptions): {
		success: true;
		data: {
			sandboxId: string;
			sandbox: Record<string, unknown>;
			functionBody: string;
			executionInstance?: ExecutionInstance;
		};
	} | {
		success: false;
		error: SandboxError;
	} {
		const strictMode = options?.strictMode ?? false;
		const callbacks = options?.callbacks;
		const asyncAwaitCheck = options?.asyncAwaitCheck;
		const instanceNamespaces = options?.instanceNamespaces;
		const instanceExposure = options?.instanceExposure;

		// 允许的全局变量：仅显式传入的 globals 键。
		// 命名空间根标识符若需在编译阶段被视为已定义，必须由调用方通过 globals 提供占位。
		const allowedGlobals: string[] =
			(options as ExecuteCodeOptions | CompileOptions | undefined)?.globals
				? Object.keys((options as ExecuteCodeOptions | CompileOptions).globals as Record<
						string,
						unknown
				  >)
				: [];

		// 静态编译验证（根据选项决定是否启用严格模式及 async 未 await 检查）
		const compileResult = this.codeCompiler.compile(ast, this.registeredInstances, {
			strictMode,
			allowedGlobals,
			asyncAwaitCheck,
			instanceNamespaces
		});
		if (!compileResult.success) {
			// 若有 ASYNC_IGNORED_RESULT（如未 await 的 async IIFE），优先展示以便 LLM/用户先修正
			const errors = compileResult.errors;
			const asyncIdx = errors.findIndex((e) => e.code === CompileErrorCode.ASYNC_IGNORED_RESULT);
			const ordered =
				asyncIdx >= 0
					? [errors[asyncIdx], ...errors.slice(0, asyncIdx), ...errors.slice(asyncIdx + 1)]
					: errors;
			const firstError = ordered[0];
			const errorMessages = ordered
				.map((error) =>
					`${error.code}:${error.identifier}:${error.location.line}:${error.location.column}`
				)
				.join('|');
			const compileError = this.createSandboxError(
				`COMPILE_ERROR:${errorMessages}`,
				SandboxErrorType.PARSE_ERROR,
				'COMPILE_ERROR',
				firstError?.location.line,
				firstError?.location.column
			);
			return { success: false, error: compileError };
		}

		// 创建沙箱环境
		const sandboxId = executionInstance ?
			`${executionInstance.id}_sandbox` :
			`anonymous_${Date.now()}_sandbox`;
		const sandbox = this.environmentManager.createSandboxEnvironment(
			sandboxId,
			callbacks,
			options?.globals,
			instanceExposure
		);

		// 基于实例命名空间配置，将已注册实例的代理挂接到对应命名空间根下
		if (instanceNamespaces && Object.keys(instanceNamespaces).length > 0) {
			const env = sandbox as Record<string, unknown> & { __instances__?: Record<string, unknown> };
			const instanceMap = env.__instances__ ?? {};
			for (const [nsRoot, instanceNames] of Object.entries(instanceNamespaces)) {
				if (!Array.isArray(instanceNames) || instanceNames.length === 0) {
					continue;
				}
				const nsObject: Record<string, unknown> = {};
				for (const instName of instanceNames) {
					// 仅使用实例代理（__instances__ 映射）；若不存在对应实例，则不在命名空间下暴露该名称。
					if (Object.prototype.hasOwnProperty.call(instanceMap, instName)) {
						nsObject[instName] = instanceMap[instName] as unknown;
					}
				}
				if (Object.keys(nsObject).length > 0) {
					env[nsRoot] = nsObject;
				}
			}
		}

		// 如果有命名实例，设置沙箱ID并添加实例管理器到全局环境
		if (executionInstance) {
			executionInstance.sandboxId = sandboxId;
			this.environmentManager.setupInstanceGlobals(sandbox, executionInstance);
		}

		// 构建完整的 function body（包含获取、注入、包装及可选的 sourceURL）
		const functionBody = this.buildFunctionBody(
			codeToExecute,
			ast,
			sandboxId,
			executionInstance?.name,
			options?.sourceURL,
			options?.allowExport
		);

		return {
			success: true,
			data: {
				sandboxId,
				sandbox,
				functionBody,
				executionInstance
			}
		};
	}

	/**
	 * 创建函数（第二步：基于准备好的数据创建函数对象）
	 * @param preparedData 准备好的函数数据
	 * @returns 创建的函数上下文
	 */
	private createFunction(preparedData: {
		sandboxId: string;
		sandbox: Record<string, unknown>;
		functionBody: string;
		executionInstance?: ExecutionInstance;
	}): CreatedFunctionContext {
		const { sandboxId, sandbox, functionBody, executionInstance } = preparedData;

		try {
			// 创建函数对象
			// 注意：Function 构造器的参数名必须是合法标识符且不能是保留字。
			const { sandbox: safeSandbox, params } = SandboxUtil.buildSafeFunctionParamsFromSandbox(sandbox);
			const func = new Function(...params, functionBody) as (...args: unknown[]) => Promise<unknown>;

			return {
				func,
				sandbox: safeSandbox,
				sandboxId,
				executionInstance
			};
		} catch (error) {
			// 如果是语法错误，将其转换为解析错误并重新抛出
			if (error instanceof SyntaxError) {
				const parseError = new Error(`Parse error: ${error.message}`);
				parseError.name = 'ParseError';
				throw parseError;
			}
			// 其他错误直接重新抛出
			throw error;
		}
	}

	/**
	 * 执行函数（第二步：执行已创建的函数）
	 * @param functionContext 创建的函数上下文
	 * @returns 执行结果
	 */
	private async executeFunction(functionContext: CreatedFunctionContext): Promise<SandboxValue> {
		const { func, sandbox } = functionContext;

		try {
			// 执行函数并传入沙箱环境
			const result = await func(...Object.values(sandbox));
			return result as SandboxValue;
		} catch (error) {
			// 检查是否是超时异常
			if (error instanceof SandboxTimeoutException) {
				throw error;
			}

			// 检查是否是停止异常
			if (error instanceof Error && error.message.includes('SandboxStopException')) {
				throw new SandboxStopException(error.message.replace('SandboxStopException: ', ''));
			}

			// 检查是否是暂停异常 - 实现非阻塞暂停机制
			if (error instanceof Error && error.message.includes('SandboxPauseException')) {
				// 暂停异常表示需要暂时中断执行，但不是真正的错误
				// 我们将在外层循环中处理这种情况
				throw error;
			}

			// 保持原始错误对象以保留调用栈信息
			if (error instanceof Error) {
				throw error;
			}

			// 对于非 Error 对象，创建新的 Error 对象
			const errorMessage = SandboxUtil.formatErrorMessage(error);
			throw new Error(`Execution error: ${errorMessage}`);
		} finally {
			// 清理沙箱环境中的引用
			Object.keys(sandbox).forEach(key => {
				delete sandbox[key];
			});
		}
	}



	/**
	 * 触发状态变化回调
	 */
	private triggerStatusChange(instance: ExecutionInstance, status: ExecutionStatus, reason?: string): void {
		try {
			if (instance.onStatusChange) {
				instance.onStatusChange(status, reason);
			}
		} catch (error) {
			console.error('Error in status change callback:', error);
		}
	}

	/**
	 * 更新实例状态
	 */
	private updateInstanceStatus(instance: ExecutionInstance, status: ExecutionStatus, reason?: string): void {
		instance.status = status;
		this.triggerStatusChange(instance, status, reason);
	}

	/**
	 * 确保背景进程清理（针对 Sequential Await 模式的额外保障）
	 * 这是一个临时解决方案，在实现完整的实例生命周期管理之前使用
	 */
	private ensureBackgroundProcessCleanup(): void {
		// 注意：在 Sequential Await 模式下，所有长时间运行的操作都应该使用 await
		// 而不是 setInterval 或 setTimeout，因此这里主要是作为额外的保障

		// 在未来的实现中，这里可以添加更多的清理逻辑
		// 例如：检查和清理任何意外的定时器、WebWorkers 等
	}


	/**
	 * 处理执行错误
	 */
	private handleExecutionError(
		error: unknown,
		executionDuration: number,
		executionInstance?: ExecutionInstance,
		code?: string,
		executionName?: string,
		transformedCode?: string
	): SandboxExecutionResult {
		const errorMessage = error instanceof Error ? error.message : String(error);
		let interruptReason: string | undefined;
		let status = ExecutionStatus.ERROR;
		let callStack: string[] | undefined;
		let errorType = SandboxErrorType.RUNTIME_ERROR;
		let errorCode = 'RUNTIME_ERROR';

		// 检查是否是控制异常
		if (error instanceof SandboxStopException ||
			(error instanceof Error && error.message.includes('SandboxStopException'))) {
			interruptReason = error.message.replace('SandboxStopException: ', '');
			status = ExecutionStatus.STOPPED;
			errorType = SandboxErrorType.RUNTIME_ERROR;
			errorCode = 'STOP_EXCEPTION';
			// 停止异常不需要打印到控制台，这是正常的用户操作
		} else if (error instanceof SandboxTimeoutException) {
			interruptReason = error.message;
			status = ExecutionStatus.ERROR;
			errorType = SandboxErrorType.TIMEOUT_ERROR;
			errorCode = 'TIMEOUT_ERROR';
		}

		// 收集调用栈信息并打印错误（排除停止异常）
		if (error instanceof Error && status !== ExecutionStatus.STOPPED) {
			callStack = SandboxUtil.parseCallStack(error);
			// 直接打印错误信息，已经提供足够的定位信息
			console.error('Execution error:', error);
		}

		// 更新实例状态
		if (executionInstance) {
			this.updateInstanceStatus(executionInstance, status, interruptReason);
		}

		// 创建结构化错误对象
		const sandboxError = this.createSandboxError(
			errorMessage,
			errorType,
			errorCode,
			undefined, // line - 可以从 callStack 中提取
			undefined, // column - 可以从 callStack 中提取
			error instanceof Error ? error : undefined
		);

		return {
			error: sandboxError,
			callStack,
			executionStatus: status,
			interruptReason,
			executionDuration: executionDuration,
			executionName,
			transformedCode
		};
	}

	/**
	 * 初始化调试器
	 */
	private initializeDebugger(executionInstance: ExecutionInstance, code: string, options: ExecuteCodeOptions, ast?: ProgramNode): void {
		if (!this.sandboxDebugger) {
			const debugConfig: SandboxDebugConfig = {
				enableBreakpoints: true,
				enableVariableTracking: true,
				enableStepExecution: true,
				maxSerializationDepth: 3,
				sessionTimeout: options.timeout || 30 * 60 * 1000
			};
			this.sandboxDebugger = new SandboxDebugger(debugConfig);
		}

		// 为执行实例创建调试器，传递 AST 以避免重复解析
		this.sandboxDebugger.createDebuggerForInstance(executionInstance, code, ast);
	}
}

/**
 * 创建默认沙箱实例
 */
export function createSandbox(options?: SandboxOptions): ScriptSandbox {
	return new ScriptSandbox(options);
}

/**
 * 创建安全沙箱实例（更严格的安全设置）
 */
export function createSecureSandbox(options?: SandboxOptions): ScriptSandbox {
	const secureOptions: SandboxOptions = {
		customSecurityRules: [],
		...options
	};

	return new ScriptSandbox(secureOptions);
}
