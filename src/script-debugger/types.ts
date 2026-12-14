/**
 * 脚本调试器类型定义
 * 
 * 定义了脚本调试系统的所有接口、类型和枚举，
 * 包括调试器管理、断点控制、变量序列化、执行控制等核心组件的类型定义。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

// ================================
// 核心调试器接口
// ================================

// ScriptDebugger 接口已删除，直接使用 ScriptDebugger 类

// ================================
// 代码信息类型
// ================================

/**
 * 代码信息
 */
export interface CodeInfo {
	/** 总行数 */
	totalLines: number;
	/** 函数信息列表 */
	functions: FunctionInfo[];
	/** 变量信息列表 */
	variables: DebuggerVariableInfo[];
	/** 文件名（可选） */
	filename?: string;
}

/**
 * 函数信息
 */
export interface FunctionInfo {
	/** 函数名称 */
	name: string;
	/** 起始行号 */
	startLine: number;
	/** 结束行号 */
	endLine: number;
	/** 参数列表 */
	parameters: string[];
}

/**
 * 变量信息
 */
export interface DebuggerVariableInfo {
	/** 变量名称 */
	name: string;
	/** 所在行号 */
	line: number;
	/** 作用域类型 */
	scope: 'global' | 'function' | 'block';
}

// ================================
// 序列化相关类型
// ================================

/**
 * 序列化属性
 */
export interface SerializedProperty {
	/** 属性值 */
	value: unknown;
	/** 类型字符串 */
	type: string;
	/** 是否可展开 */
	isExpandable: boolean;
	/** 对象ID（用于懒加载） */
	objectId?: string;
	/** 对象预览字符串 */
	preview?: string;
}

/**
 * 序列化选项
 */
export interface SerializationOptions {
	/** 最大序列化深度 */
	maxDepth?: number;
	/** 数组最大长度 */
	maxArrayLength?: number;
	/** 对象最大属性数 */
	maxObjectProperties?: number;
	/** 是否包含函数 */
	includeFunctions?: boolean;
	/** 是否包含原型链 */
	includePrototype?: boolean;
}

// ================================
// 调试注入相关类型
// ================================



/**
 * 代码注入结果
 */
export interface DebuggerCodeInjectionResult {
	/** 注入是否成功 */
	success: boolean;
	/** 注入后的代码 */
	injectedCode?: string;
	/** 错误信息 */
	error?: string;
	/** 注入的钩子数量 */
	hookCount: number;
	/** 注入的检查点数量（向后兼容） */
	checkpointCount?: number;
}

// ================================
// 断点和位置相关类型
// ================================

/**
 * 断点位置
 */
export interface BreakpointLocation {
	/** 行号 */
	line: number;
	/** 列号（可选） */
	column?: number;
	/** 文件名（可选） */
	filename?: string;
}

/**
 * 断点信息
 */
export interface BreakpointInfo {
	/** 断点ID */
	id: string;
	/** 断点位置 */
	location: BreakpointLocation;
	/** 是否启用 */
	enabled: boolean;
	/** 条件表达式（可选） */
	condition?: string;
	/** 命中次数 */
	hitCount: number;
}

// ================================
// 执行上下文相关类型
// ================================

/**
 * 执行上下文
 */
export interface DebuggerExecutionContext {
	/** 变量映射 */
	variables: Record<string, SerializedProperty>;
	/** 调用栈 */
	callStack: CallStackFrame[];
	/** 当前行号 */
	currentLine: number;
}

/**
 * 调用栈帧
 */
export interface CallStackFrame {
	/** 函数名称 */
	functionName: string;
	/** 行号 */
	line: number;
	/** 列号（可选） */
	column?: number;
	/** 文件名（可选） */
	filename?: string;
}

// ================================
// 执行结果相关类型
// ================================

/**
 * 执行结果
 */
export interface ExecutionResult {
	/** 执行是否成功 */
	success: boolean;
	/** 执行结果值 */
	result?: unknown;
	/** 错误信息 */
	error?: string;
	/** 执行时间（毫秒） */
	executionTime: number;
}

/**
 * 调试错误
 */
export interface DebugError {
	/** 错误消息 */
	message: string;
	/** 错误行号 */
	line?: number;
	/** 错误列号 */
	column?: number;
	/** 错误堆栈 */
	stack?: string;
}

// ================================
// 事件回调相关类型
// ================================

/**
 * 调试事件回调接口
 */
export interface DebugEventCallback {
	/** 断点命中事件 */
	onBreakpointHit(location: BreakpointLocation, context: DebuggerExecutionContext): void;
	/** 步进完成事件 */
	onStepComplete(location: BreakpointLocation, context: DebuggerExecutionContext): void;
	/** 执行完成事件 */
	onExecutionComplete(result: ExecutionResult): void;
	/** 错误事件 */
	onError(error: DebugError): void;
	/** 变量变化事件 */
	onVariableChanged(variableName: string, newValue: SerializedProperty, line: number): void;
}

// ================================
// 调试器状态相关类型
// ================================

/**
 * 调试器状态枚举
 */
export enum DebuggerState {
	/** 未初始化 */
	UNINITIALIZED = 'uninitialized',
	/** 已初始化 */
	INITIALIZED = 'initialized',
	/** 正在运行 */
	RUNNING = 'running',
	/** 已暂停 */
	PAUSED = 'paused',
	/** 已停止 */
	STOPPED = 'stopped',
	/** 发生错误 */
	ERROR = 'error'
}

/**
 * 步进类型枚举
 */
export enum StepType {
	/** 步过 */
	STEP_OVER = 'step_over',
	/** 步入 */
	STEP_INTO = 'step_into',
	/** 步出 */
	STEP_OUT = 'step_out',
	/** 继续执行 */
	CONTINUE = 'continue'
}

// ================================
// 配置相关类型
// ================================

/**
 * 调试器配置
 */
export interface DebuggerConfig {
	/** 默认序列化选项 */
	defaultSerializationOptions: SerializationOptions;
	/** 会话超时时间（毫秒） */
	sessionTimeout: number;
	/** 是否启用性能监控 */
	enablePerformanceMonitoring: boolean;
	/** 最大调用栈深度 */
	maxCallStackDepth: number;
}

// ================================
// 工具类型
// ================================

/**
 * 对象引用映射
 */
export interface ObjectReferenceMap {
	/** 对象ID到对象的映射 */
	objects: Map<string, unknown>;
	/** 对象到ID的反向映射 */
	objectToId: WeakMap<object, string>;
	/** ID计数器 */
	idCounter: number;
}

/**
 * 变量作用域
 */
export interface VariableScope {
	/** 作用域名称 */
	name: string;
	/** 作用域类型 */
	type: 'global' | 'function' | 'block' | 'closure';
	/** 变量映射 */
	variables: Record<string, SerializedProperty>;
	/** 父作用域 */
	parent?: VariableScope;
}
