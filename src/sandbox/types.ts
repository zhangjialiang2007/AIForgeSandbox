/**
 * 沙箱系统核心类型定义
 * 
 * 本文件定义了 JavaScript 代码执行沙箱系统的所有接口、类型和枚举，
 * 包括沙箱管理、代码解析、安全控制、执行上下文等核心组件的类型定义。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { InstanceInvoker } from '../instance-invoker';
import type { ASTNode } from 'ai-forge-parser';

// ================================
// 基础类型定义
// ================================

/**
 * 沙箱中支持的基本值类型
 */
export type SandboxValue =
	| string
	| number
	| boolean
	| null
	| undefined
	| SandboxValue[]
	| SandboxObject
	| SandboxFunction
	| NativeFunction
	| NativeObject;

/**
 * 原生函数类型
 */
export type NativeFunction = (...args: unknown[]) => unknown;

/**
 * 原生对象类型
 */
export type NativeObject = Record<string, unknown>;

/**
 * 沙箱对象类型
 */
export interface SandboxObject {
	[key: string]: SandboxValue;
}

/**
 * 沙箱函数类型
 */
export type SandboxFunction = (...args: SandboxValue[]) => SandboxValue | Promise<SandboxValue>;

/**
 * 沙箱实例方法映射
 */
export interface SandboxInstanceMethods {
	[methodName: string]: SandboxFunction;
}

/**
 * 将任意值标记为沙箱可用的 SandboxValue（用于注入类/函数等原生对象到 globals）。
 */
export function asSandboxValue(value: unknown): SandboxValue {
	return value as SandboxValue;
}

// ================================
// 沙箱核心接口
// ================================

/**
 * 脚本沙箱主接口
 * 管理多个 InstanceInvoker 实例的完整生命周期
 */
export interface IScriptSandbox {
	/** 注册 InstanceInvoker 实例 */
	registerInstance(name: string, invoker: InstanceInvoker): void;

	/** 执行 JavaScript 代码，支持 await 语法 */
	executeCode(code: string, options?: ExecuteCodeOptions): Promise<SandboxExecutionResult>;

	/** 预编译代码，返回可执行脚本（含带 sourceURL 的 function，便于调试）；不执行 */
	compile(code: string, options?: CompileOptions): SandboxCompileResult;

	/** 执行已编译的脚本 */
	execute(compiled: SandboxCompiledScript, options?: ExecuteCodeOptions): Promise<SandboxExecutionResult>;

	/** 移除已注册实例 */
	unregisterInstance(name: string): boolean;

	/** 列出所有已注册实例名称 */
	listRegisteredInstances(): string[];

	/** 清空所有注册实例 */
	clearAllInstances(): void;

	/** 更新沙箱配置 */
	updateOptions(newOptions: Partial<SandboxOptions>): void;

	/** 获取当前沙箱配置 */
	getOptions(): SandboxOptions;

	/** 停止指定名称的执行实例 */
	stop(name: string, reason?: string): Promise<boolean>;

	/** 暂停指定名称的执行实例 */
	pause(name: string, reason?: string): Promise<boolean>;

	/** 恢复指定名称的执行实例 */
	resume(name: string, reason?: string): Promise<boolean>;
}

/**
 * 沙箱配置选项
 */
export interface SandboxOptions {
	/** 自定义安全规则 */
	customSecurityRules?: SecurityRule[];
	/**
	 * 要禁用的核心安全规则名称（如 'no-new-operator'）。
	 * 仅用于需放宽规则的场景（如 Agent 节点编排代码中允许 new Class()）。
	 */
	disabledSecurityRules?: string[];
}

/** 控制已注册 InstanceInvoker 在沙箱中的暴露方式。 */
export interface InstanceExposureOptions {
	/**
	 * 是否将实例代理对象作为顶层全局注入（例如 sandbox['calculator'] = proxy）。
	 * 默认为 true。
	 */
	exposeInstanceProxiesAsGlobals?: boolean;
	/**
	 * 是否将实例 exports 中的成员作为顶层全局注入（例如 sandbox['Calculator'] = exports.Calculator）。
	 * 默认为 true。
	 */
	exposeInstanceExportsAsGlobals?: boolean;
	/**
	 * 实例名白名单：当提供时，仅该列表中的实例名才会被作为顶层全局暴露（代理与导出均受控）。
	 */
	exposeInstanceGlobalsAllowList?: string[];
	/**
	 * 是否让 `__instances__` 作为可枚举属性出现在沙箱键集合中。
	 * 默认为 true；设为 false 时仍可通过 sandbox.__instances__ 访问，但不会出现在 `Object.entries` 中。
	 */
	exposeInternalInstanceMapAsParam?: boolean;
}

/**
 * 执行状态枚举
 */
export enum ExecutionStatus {
	/** 正在启动 */
	STARTING = 'starting',
	/** 正在运行 */
	RUNNING = 'running',
	/** 正在暂停 */
	PAUSING = 'pausing',
	/** 已暂停 */
	PAUSED = 'paused',
	/** 正在恢复 */
	RESUMING = 'resuming',
	/** 正在停止 */
	STOPPING = 'stopping',
	/** 已停止 */
	STOPPED = 'stopped',
	/** 已完成 */
	COMPLETED = 'completed',
	/** 发生错误 */
	ERROR = 'error'
}

/**
 * 接口调用回调信息
 */
export interface MethodCallbackInfo {
	/** 实例名称 */
	instanceName: string;
	/** 方法名称 */
	methodName: string;
	/** 原始参数 */
	originalParameters: Record<string, unknown>;
	/** 是否为异步方法 */
	isAsync: boolean;
}

/**
 * 接口调用回调结果
 */
export interface MethodCallbackResult {
	/** 是否成功处理 */
	success: boolean;
	/** 修改后的参数（如果成功） */
	modifiedParameters?: Record<string, unknown>;
	/** 错误信息（如果失败） */
	error?: string;
}

/**
 * 回调处理器配置
 */
export interface CallbackHandlers {
	/** 接口调用前回调 */
	onMethodCall?: (info: MethodCallbackInfo) => Promise<MethodCallbackResult> | MethodCallbackResult;
}

/**
 * 编译选项（与执行相关的编译期选项，execute 时复用）
 */
export interface CompileOptions {
	/** 可选的执行实例名称，用于注入检查点/调试或控制标识 */
	name?: string;
	/** 是否启用严格编译模式，默认为 false */
	strictMode?: boolean;
	/** 堆栈/调试中显示的源码路径或别名（compile 时写入函数体） */
	sourceURL?: string;
	/** 是否启用调试模式，默认为 false */
	debug?: boolean;
	/** 回调处理器配置 */
	callbacks?: CallbackHandlers;

	/**
	 * 是否允许脚本中使用 export 关键字导出单个函数。
	 * 仅在特定受控场景（如内置模板）下开启。
	 */
	allowExport?: boolean;

	/**
	 * 额外注入到沙箱环境的全局变量（编译时可见，用于确定可用全局名称）。
	 * 通常应与执行时的 globals 保持一致。
	 */
	globals?: Record<string, SandboxValue>;

	/**
	 * 是否启用「async 函数未 await」的静态检查（ASYNC_IGNORED_RESULT）。
	 * 仅在 strictMode 为 true 时生效；设为 false 时即使开严格模式也不做该检查。
	 * 默认不传时为 true（严格模式下默认检查）。
	 */
	asyncAwaitCheck?: boolean;

	/**
	 * 实例命名空间配置：key 为命名空间根标识符，value 为该命名空间下允许映射到 InstanceInvoker 的实例名集合。
	 * 例如：{ NamespaceA: ['Foo', 'Bar'], NamespaceB: ['Baz'] }。
	 */
	instanceNamespaces?: Record<string, string[]>;

	/** 控制 InstanceInvoker 在沙箱中的暴露方式 */
	instanceExposure?: InstanceExposureOptions;
}

/**
 * 执行代码选项（继承编译选项，并增加执行专有字段）
 */
export interface ExecuteCodeOptions extends CompileOptions {
	/** 可选的状态变化回调函数 */
	onStatusChange?: (status: ExecutionStatus, reason?: string) => void;

	/** 可选的执行超时时间（毫秒） */
	timeout?: number;

	/**
	 * 指定要调用的函数名称。脚本中必须定义了该函数。
	 * 配合 compile/execute 分离使用时，先 compile 定义函数的脚本，
	 * 再通过 execute 指定 functionName 调用其中某个函数。
	 */
	functionName?: string;

	/**
	 * 调用 functionName 时传入的参数列表。
	 * 仅在 functionName 指定时生效。
	 */
	functionArgs?: SandboxValue[];
}

/**
 * 编译产物的可执行脚本（编译时已创建带 sourceURL 的 function，execute 时仅执行该 function）
 */
export interface SandboxCompiledScript {
	/** 已创建的可执行函数（函数体已含 //# sourceURL，调试器通过 sourceURL 可定位） */
	func: (...args: unknown[]) => Promise<unknown>;
	/** 沙箱参数名顺序，execute 时按此顺序传入 sandbox 值 */
	sandboxKeys: string[];
	/** 转换后的代码（用于调试，可选） */
	transformedCode?: string;

	/**
	 * 若脚本中存在导出的函数（export default function / export function），记录其名称。
	 * 当执行时传入 functionName: 'default' 时，会解析为该名称并调用对应函数。
	 */
	exportedFunctionName?: string;
}

/**
 * 编译结果
 */
export type SandboxCompileResult =
	| { success: true; compiled: SandboxCompiledScript }
	| { success: false; error: SandboxError };

/**
 * 沙箱错误类型枚举
 */
export enum SandboxErrorType {
	/** 解析错误 */
	PARSE_ERROR = 'PARSE_ERROR',
	/** 运行时错误 */
	RUNTIME_ERROR = 'RUNTIME_ERROR',
	/** 安全错误 */
	SECURITY_ERROR = 'SECURITY_ERROR',
	/** 超时错误 */
	TIMEOUT_ERROR = 'TIMEOUT_ERROR',
	/** 未知错误 */
	UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

/**
 * 沙箱错误信息结构体
 */
export interface SandboxError {
	/** 错误消息 */
	message: string;

	/** 错误码 */
	code: string;

	/** 错误类型 */
	type: SandboxErrorType;

	/** 错误行号 */
	line?: number;

	/** 错误列号 */
	column?: number;

	/** 错误源文件名 */
	filename?: string;

	/** 原始错误对象（如果有） */
	originalError?: Error;

	/** 错误发生的上下文信息 */
	context?: string;
}

/**
 * 沙箱执行结果
 */
export interface SandboxExecutionResult {
	/** 执行结果值 */
	value?: SandboxValue;

	/** 错误信息 */
	error?: SandboxError;

	/** 错误调用栈信息 */
	callStack?: string[];

	/** 执行最终状态 */
	executionStatus: ExecutionStatus;

	/** 中断原因（当执行被中断时） */
	interruptReason?: string;

	/** 执行实例名称（如果指定了 name） */
	executionName?: string;

	/** 实际执行时间（毫秒） */
	executionDuration: number;

	/** 转换后的代码（用于调试字符串引号替换等问题） */
	transformedCode?: string;
}

// ================================
// 自定义异常类
// ================================

/**
 * 执行实例错误
 * 用于重名实例错误
 */
export class ExecutionInstanceError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ExecutionInstanceError';
	}
}

/**
 * 沙箱超时异常
 * 当代码执行超过指定超时时间时抛出此异常
 */
export class SandboxTimeoutException extends Error {
	constructor(message: string = 'Sandbox execution timeout') {
		super(message);
		this.name = 'SandboxTimeoutException';
	}
}

/**
 * 沙箱停止异常
 * 用于停止执行的内部控制异常
 */
export class SandboxStopException extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'SandboxStopException';
	}
}

/**
 * 沙箱暂停异常
 * 用于暂停执行的内部控制异常
 */
export class SandboxPauseException extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'SandboxPauseException';
	}
}

// ================================
// 安全控制类型
// ================================

/**
 * 安全规则类型
 */
export enum SecurityRuleType {
	/** 禁止的关键字 */
	FORBIDDEN_KEYWORD = 'FORBIDDEN_KEYWORD',

	/** 禁止的标识符 */
	FORBIDDEN_IDENTIFIER = 'FORBIDDEN_IDENTIFIER',

	/** 禁止的函数调用 */
	FORBIDDEN_FUNCTION_CALL = 'FORBIDDEN_FUNCTION_CALL',

	/** 禁止的属性访问 */
	FORBIDDEN_PROPERTY_ACCESS = 'FORBIDDEN_PROPERTY_ACCESS',

	/** 禁止的操作符 */
	FORBIDDEN_OPERATOR = 'FORBIDDEN_OPERATOR',

	/** 禁止的语法结构 */
	FORBIDDEN_SYNTAX = 'FORBIDDEN_SYNTAX',

	/** 自定义规则 */
	CUSTOM_RULE = 'CUSTOM_RULE'
}

/**
 * 安全规则
 */
export interface SecurityRule {
	/** 规则类型 */
	type: SecurityRuleType;

	/** 规则名称 */
	name: string;

	/** 规则描述 */
	description: string;

	/** 匹配模式（正则表达式或字符串） */
	pattern: string | RegExp;

	/** 是否启用 */
	enabled: boolean;

	/** 严重级别 */
	severity: 'error' | 'warning';

	/** 自定义检查函数 */
	customCheck?: (node: ASTNode, context: SecurityContext) => SecurityViolation | null;
}

/**
 * 安全上下文
 */
export interface SecurityContext {
	/** 当前 AST 节点 */
	currentNode: ASTNode;

	/** 父节点 */
	parentNode?: ASTNode;

	/** 祖先节点路径 */
	ancestors: ASTNode[];

	/** 当前作用域 */
	scope: Scope;

	/** 已注册的实例名称 */
	registeredInstances: Set<string>;

	/** 安全 API 白名单 */
	allowedAPIs: Set<string>;
}

/**
 * 安全违规
 */
export interface SecurityViolation {
	/** 违规规则 */
	rule: SecurityRule;

	/** 违规节点 */
	node: ASTNode;
}

/**
 * 安全验证结果
 */
export interface SecurityValidationResult {
	/** 是否安全 */
	safe: boolean;

	/** 安全违规列表 */
	violations: SecurityViolation[];

	/** 警告列表 */
	warnings: SecurityViolation[];

	/** 检查的规则数量 */
	rulesChecked: number;

	/** 检查耗时（毫秒） */
	checkTime: number;
}

// ================================
// 执行上下文类型
// ================================

/**
 * 作用域类型
 */
export enum ScopeType {
	/** 全局作用域 */
	GLOBAL = 'GLOBAL',

	/** 函数作用域 */
	FUNCTION = 'FUNCTION',

	/** 块作用域 */
	BLOCK = 'BLOCK',

	/** 循环作用域 */
	LOOP = 'LOOP',

	/** 条件作用域 */
	CONDITIONAL = 'CONDITIONAL'
}

/**
 * 变量信息
 */
export interface SandboxVariableInfo {
	/** 变量名 */
	name: string;

	/** 变量值 */
	value: unknown;

	/** 变量类型 */
	type: string;

	/** 声明类型 */
	kind: 'var' | 'let' | 'const';

	/** 是否为常量 */
	isConstant: boolean;

	/** 是否已初始化 */
	initialized: boolean;

	/** 声明位置 */
	declarationLocation: {
		line: number;
		column: number;
	};
}

/**
 * 作用域
 */
export interface Scope {
	/** 作用域类型 */
	type: ScopeType;

	/** 作用域名称 */
	name: string;

	/** 父作用域 */
	parent?: Scope;

	/** 子作用域 */
	children: Scope[];

	/** 变量映射 */
	variables: Map<string, SandboxVariableInfo>;

	/** 作用域深度 */
	depth: number;

	/** 创建时间 */
	createdAt: number;
}

/**
 * 执行上下文
 */
export interface SandboxExecutionContext {
	/** 当前作用域 */
	currentScope: Scope;

	/** 全局作用域 */
	globalScope: Scope;

	/** 已注册的 InstanceInvoker 实例 */
	registeredInstances: Map<string, InstanceInvoker>;

	/** 安全 API 白名单 */
	allowedAPIs: Map<string, unknown>;

	/** 执行状态 */
	executionState: ExecutionState;

	/** 错误处理器 */
	errorHandler: ErrorHandler;
}

/**
 * 执行状态
 */
export interface ExecutionState {
	/** 是否正在执行 */
	isRunning: boolean;

	/** 是否已暂停 */
	isPaused: boolean;

	/** 是否已取消 */
	isCancelled: boolean;

	/** 开始时间 */
	startTime: number;

	/** 最后执行的节点 */
	lastExecutedNode?: ASTNode;
}

/**
 * 错误处理器
 */
export interface ErrorHandler {
	/** 处理运行时错误 */
	handleRuntimeError(error: Error, context: SandboxExecutionContext): void;

	/** 处理安全违规 */
	handleSecurityViolation(violation: SecurityViolation, context: SandboxExecutionContext): void;

	/** 处理超时错误 */
	handleTimeoutError(context: SandboxExecutionContext): void;
}

/**
 * 执行上下文管理器接口
 */
export interface IExecutionContextManager {
	/** 创建新的执行上下文 */
	createContext(options: SandboxOptions): SandboxExecutionContext;

	/** 进入新作用域 */
	enterScope(type: ScopeType, name: string): Scope;

	/** 退出当前作用域 */
	exitScope(): Scope | null;

	/** 声明变量 */
	declareVariable(name: string, value: unknown, kind: 'var' | 'let' | 'const'): boolean;

	/** 获取变量 */
	getVariable(name: string): SandboxVariableInfo | null;

	/** 设置变量值 */
	setVariable(name: string, value: unknown): boolean;

	/** 检查变量是否存在 */
	hasVariable(name: string): boolean;

	/** 注册 InstanceInvoker 实例 */
	registerInstance(name: string, invoker: InstanceInvoker): void;

	/** 获取已注册实例 */
	getInstance(name: string): InstanceInvoker | null;

	/** 清理上下文 */
	cleanup(): void;
}
