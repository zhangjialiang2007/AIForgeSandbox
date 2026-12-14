/**
 * 脚本调试器主实现类
 * 
 * 整合所有调试子模块，提供完整的脚本调试功能，
 * 包括断点管理、执行控制、变量检查、代码注入等。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { JsLexer, JsParser } from 'ai-forge-parser';
import type { ProgramNode } from 'ai-forge-parser';
import {
	DebugEventCallback,
	CodeInfo,
	FunctionInfo,
	DebuggerVariableInfo,
	SerializedProperty,
	BreakpointLocation,
	DebuggerExecutionContext,
	CallStackFrame,
	DebuggerConfig,
	DebuggerState,
	SerializationOptions
} from './types';
import { Serializer } from './serializer';
import { BreakpointManager } from './breakpoint-manager';
import { DebugEventEmitter } from './event-emitter';
import { ExecutionController } from './execution-controller';
import { DebugCodeInjector, InjectionContentProvider } from './code-injector';

/**
 * 默认调试器配置
 */
export const DEFAULT_DEBUGGER_CONFIG: DebuggerConfig = {
	defaultSerializationOptions: {
		maxDepth: 3,
		maxArrayLength: 100,
		maxObjectProperties: 50,
		includeFunctions: false,
		includePrototype: false
	},
	sessionTimeout: 30 * 60 * 1000, // 30分钟
	enablePerformanceMonitoring: true,
	maxCallStackDepth: 100
};

/**
 * 脚本调试器实现类
 *
 * 提供完整的调试功能，整合所有子模块。
 */
export class ScriptDebugger {
	private sourceCode: string;
	private filename?: string;
	private ast: ProgramNode | null;
	private codeInfo: CodeInfo | null;

	// 子模块
	private serializer: Serializer;
	private breakpointManager: BreakpointManager;
	private eventEmitter: DebugEventEmitter;
	private executionController: ExecutionController;
	private codeInjector: DebugCodeInjector | null;

	// 解析器
	private parser: JsParser;
	private lexer: JsLexer;

	// 配置
	private config: DebuggerConfig;

	constructor(config?: Partial<DebuggerConfig>) {
		this.config = { ...DEFAULT_DEBUGGER_CONFIG, ...config };
		this.sourceCode = '';
		this.ast = null;
		this.codeInfo = null;
		this.codeInjector = null;

		// 初始化子模块
		this.serializer = new Serializer(this.config.defaultSerializationOptions);
		this.breakpointManager = new BreakpointManager();
		this.eventEmitter = new DebugEventEmitter();
		this.executionController = new ExecutionController(this.config.sessionTimeout);

		// 初始化解析器
		this.parser = new JsParser();
		this.lexer = new JsLexer();

		// 初始化执行控制器
		this.executionController.initialize();
	}

	/**
	 * 设置源代码
	 */
	setSourceCode(code: string, filename?: string, ast?: ProgramNode): void {
		this.sourceCode = code;
		this.filename = filename;
		this.ast = ast || null;
		this.codeInfo = null;

		// 清理序列化器引用
		this.serializer.clearReferences();

		// 如果没有提供 AST，则解析代码
		if (!this.ast) {
			this.parseSourceCode();
		} else {
			// 如果提供了 AST，直接分析代码结构
			this.analyzeCode();
		}
	}

	/**
	 * 获取源代码
	 */
	getSourceCode(): string {
		return this.sourceCode;
	}

	/**
	 * 设置断点
	 */
	setBreakpoint(line: number): void {
		this.breakpointManager.setBreakpoint(line);
	}

	/**
	 * 移除断点
	 */
	removeBreakpoint(line: number): void {
		this.breakpointManager.removeBreakpoint(line);
	}

	/**
	 * 清空所有断点
	 */
	clearAllBreakpoints(): void {
		this.breakpointManager.clearAllBreakpoints();
	}

	/**
	 * 获取所有断点
	 */
	getBreakpoints(): number[] {
		return this.breakpointManager.getBreakpoints();
	}

	/**
	 * 获取代码信息
	 */
	getCodeInfo(): CodeInfo {
		if (!this.codeInfo) {
			this.analyzeCode();
		}
		return this.codeInfo!;
	}

	/**
	 * 获取 AST
	 */
	getAST(): ProgramNode | null {
		if (!this.ast) {
			this.parseSourceCode();
		}
		return this.ast;
	}



	/**
	 * 获取对象属性
	 */
	getObjectProperty(objectId: string, propertyPath: string): SerializedProperty {
		return this.serializer.getObjectProperty(objectId, propertyPath);
	}

	/**
	 * 继续执行
	 */
	continueExecution(): void {
		this.executionController.continueExecution();
	}

	/**
	 * 步过
	 */
	stepOver(): void {
		this.executionController.stepOver();
	}

	/**
	 * 步入
	 */
	stepInto(): void {
		this.executionController.stepInto();
	}

	/**
	 * 步出
	 */
	stepOut(): void {
		this.executionController.stepOut();
	}

	/**
	 * 注入调试钩子
	 */
	injectDebugHooks(): string {
		if (!this.ast) {
			throw new Error('Source code must be set before injecting debug hooks');
		}

		// 创建内容提供器
		const contentProvider: InjectionContentProvider = {
			getBreakpointCode: (line: number, isAsync: boolean, _context?: string) => {
				return isAsync
					? `await __debug_breakpoint_check__(${line});`
					: `__debug_breakpoint_check__(${line});`;
			},
			getVariableTrackingCode: (variableName: string, line: number, _context?: string) => {
				return `__debug_variable_track__('${variableName}', ${line});`;
			},
			getStepExecutionCode: (line: number, isAsync: boolean, _context?: string) => {
				return isAsync
					? `await __debug_step_check__(${line});`
					: `__debug_step_check__(${line});`;
			},
			getCustomCode: (context: string, line: number, isAsync: boolean) => {
				return isAsync
					? `await __debug_custom_hook__('${context}', ${line});`
					: `__debug_custom_hook__('${context}', ${line});`;
			}
		};

		this.codeInjector = new DebugCodeInjector(contentProvider);
		const result = this.codeInjector.injectCode(this.sourceCode, this.ast);

		if (!result.success) {
			throw new Error(`Debug hooks injection failed: ${result.error}`);
		}

		return result.injectedCode || this.sourceCode;
	}

	/**
	 * 开始调试会话
	 */
	startDebugSession(callback: DebugEventCallback): void {
		this.eventEmitter.setCallback(callback);
		this.executionController.startExecution();
		this.eventEmitter.emitSessionStarted();
	}

	/**
	 * 停止调试会话
	 */
	stopDebugSession(): void {
		this.executionController.stopExecution();
		this.eventEmitter.emitSessionStopped();
		this.eventEmitter.removeCallback();
	}

	/**
	 * 检查是否正在调试
	 */
	isDebugging(): boolean {
		return this.executionController.isDebugging();
	}

	/**
	 * 处理断点命中
	 */
	handleBreakpointHit(line: number, context: Record<string, unknown>): boolean {
		if (!this.breakpointManager.shouldBreakAt(line, context)) {
			return false;
		}

		const location: BreakpointLocation = { line, filename: this.filename };
		const executionContext = this.createExecutionContext(line, context);

		this.executionController.handleBreakpointHit(location);
		this.eventEmitter.emitBreakpointHit(location, executionContext);

		return true;
	}

	/**
	 * 处理步进检查
	 */
	handleStepCheck(line: number, context: Record<string, unknown>, callStack: CallStackFrame[]): boolean {
		const location: BreakpointLocation = { line, filename: this.filename };

		if (this.executionController.shouldPauseAt(location, callStack)) {
			const executionContext = this.createExecutionContext(line, context, callStack);
			this.executionController.handleStepComplete(location);
			this.eventEmitter.emitStepComplete(location, executionContext);
			return true;
		}

		return false;
	}

	/**
	 * 获取调试器状态
	 */
	getDebuggerState(): DebuggerState {
		return this.executionController.getDebuggerState();
	}

	/**
	 * 更新序列化选项
	 */
	updateSerializationOptions(options: Partial<SerializationOptions>): void {
		this.config.defaultSerializationOptions = {
			...this.config.defaultSerializationOptions,
			...options
		};
		this.serializer = new Serializer(this.config.defaultSerializationOptions);
	}

	/**
	 * 清理资源
	 */
	dispose(): void {
		this.stopDebugSession();
		this.executionController.dispose();
		this.eventEmitter.dispose();
		this.serializer.clearReferences();
		this.breakpointManager.clearAllBreakpoints();
	}

	/**
	 * 解析源代码
	 */
	private parseSourceCode(): void {
		if (!this.sourceCode) {
			return;
		}

		try {
			this.lexer.setInput(this.sourceCode);
			const tokens = this.lexer.tokenize();
			this.ast = this.parser.parse(tokens);
		} catch (error) {
			console.error('Failed to parse source code:', error);
			this.ast = null;
		}
	}

	/**
	 * 分析代码结构
	 */
	private analyzeCode(): void {
		if (!this.ast) {
			this.codeInfo = {
				totalLines: this.sourceCode.split('\n').length,
				functions: [],
				variables: [],
				filename: this.filename
			};
			return;
		}

		const functions: FunctionInfo[] = [];
		const variables: DebuggerVariableInfo[] = [];

		// 这里应该实现 AST 遍历来提取函数和变量信息
		// 为了简化，暂时返回基本信息

		this.codeInfo = {
			totalLines: this.sourceCode.split('\n').length,
			functions,
			variables,
			filename: this.filename
		};
	}

	/**
	 * 创建执行上下文
	 */
	private createExecutionContext(line: number, context: Record<string, unknown>, callStack?: CallStackFrame[]): DebuggerExecutionContext {
		const variables: Record<string, SerializedProperty> = {};

		// 序列化上下文变量
		for (const [name, value] of Object.entries(context)) {
			variables[name] = this.serializer.serialize(value);
		}

		return {
			variables,
			callStack: callStack || [],
			currentLine: line
		};
	}
}

/**
 * 创建调试器实例的工厂函数
 */
export function createDebugger(config?: Partial<DebuggerConfig>): ScriptDebugger {
	return new ScriptDebugger(config);
}
