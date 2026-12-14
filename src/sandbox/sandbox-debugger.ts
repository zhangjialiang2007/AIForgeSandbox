/**
 * 沙箱调试适配器
 * 
 * 作为沙箱与通用调试服务的适配层，将沙箱特定的调试需求
 * 转换为通用调试器接口调用，同时处理沙箱环境的特殊要求。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ScriptDebugger,
	createDebugger,
	DebugEventCallback,
	BreakpointLocation,
	DebuggerExecutionContext,
	ExecutionResult,
	DebugError,
	SerializedProperty,
	DebuggerState
} from '@/script-debugger';
import type { ProgramNode } from 'ai-forge-parser';
import { ExecutionInstance } from './execution-instance-manager';

/**
 * 沙箱调试配置
 */
export interface SandboxDebugConfig {
	/** 是否启用断点检查 */
	enableBreakpoints?: boolean;
	/** 是否启用变量跟踪 */
	enableVariableTracking?: boolean;
	/** 是否启用步进执行 */
	enableStepExecution?: boolean;
	/** 最大序列化深度 */
	maxSerializationDepth?: number;
	/** 会话超时时间（毫秒） */
	sessionTimeout?: number;
}

/**
 * 沙箱调试事件回调
 */
export interface SandboxDebugEventCallback {
	/** 断点命中事件 */
	onBreakpointHit?(instanceName: string, location: BreakpointLocation, context: DebuggerExecutionContext): void;
	/** 步进完成事件 */
	onStepComplete?(instanceName: string, location: BreakpointLocation, context: DebuggerExecutionContext): void;
	/** 执行完成事件 */
	onExecutionComplete?(instanceName: string, result: ExecutionResult): void;
	/** 错误事件 */
	onError?(instanceName: string, error: DebugError): void;
	/** 变量变化事件 */
	onVariableChanged?(instanceName: string, variableName: string, newValue: SerializedProperty, line: number): void;
}

/**
 * 沙箱调试适配器类
 * 
 * 管理沙箱环境中的调试功能，为每个执行实例提供独立的调试器。
 */
export class SandboxDebugger {
	private debuggers: Map<string, ScriptDebugger>;
	private config: Required<SandboxDebugConfig>;
	private eventCallback: SandboxDebugEventCallback | null;

	constructor(config?: SandboxDebugConfig) {
		this.debuggers = new Map();
		this.eventCallback = null;
		this.config = {
			enableBreakpoints: true,
			enableVariableTracking: true,
			enableStepExecution: true,
			maxSerializationDepth: 3,
			sessionTimeout: 30 * 60 * 1000,
			...config
		};
	}

	/**
	 * 设置调试事件回调
	 */
	setEventCallback(callback: SandboxDebugEventCallback): void {
		this.eventCallback = callback;
	}

	/**
	 * 移除调试事件回调
	 */
	removeEventCallback(): void {
		this.eventCallback = null;
	}

	/**
	 * 为执行实例创建调试器
	 */
	createDebuggerForInstance(instance: ExecutionInstance, code: string, ast?: ProgramNode): ScriptDebugger {
		const scriptDebugger = createDebugger({
			sessionTimeout: this.config.sessionTimeout,
			defaultSerializationOptions: {
				maxDepth: this.config.maxSerializationDepth,
				maxArrayLength: 100,
				maxObjectProperties: 50,
				includeFunctions: false,
				includePrototype: false
			}
		});

		// 设置源代码，如果提供了 AST 则一起传递以避免重复解析
		scriptDebugger.setSourceCode(code, instance.name, ast);

		// 设置事件回调
		const eventCallback: DebugEventCallback = {
			onBreakpointHit: (location, context) => {
				this.eventCallback?.onBreakpointHit?.(instance.name, location, context);
			},
			onStepComplete: (location, context) => {
				this.eventCallback?.onStepComplete?.(instance.name, location, context);
			},
			onExecutionComplete: (result) => {
				this.eventCallback?.onExecutionComplete?.(instance.name, result);
			},
			onError: (error) => {
				this.eventCallback?.onError?.(instance.name, error);
			},
			onVariableChanged: (variableName, newValue, line) => {
				this.eventCallback?.onVariableChanged?.(instance.name, variableName, newValue, line);
			}
		};

		scriptDebugger.startDebugSession(eventCallback);

		// 存储调试器
		this.debuggers.set(instance.name, scriptDebugger);

		return scriptDebugger;
	}

	/**
	 * 获取指定实例的调试器
	 */
	getDebugger(instanceName: string): ScriptDebugger | undefined {
		return this.debuggers.get(instanceName);
	}

	/**
	 * 移除指定实例的调试器
	 */
	removeDebugger(instanceName: string): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			scriptDebugger.stopDebugSession();
			scriptDebugger.dispose();
			this.debuggers.delete(instanceName);
			return true;
		}
		return false;
	}

	/**
	 * 为代码注入调试钩子
	 */
	injectDebugHooks(_code: string, instanceName: string): string {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (!scriptDebugger) {
			throw new Error(`No debugger found for instance: ${instanceName}`);
		}

		return scriptDebugger.injectDebugHooks();
	}

	/**
	 * 设置断点
	 */
	setBreakpoint(instanceName: string, line: number): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			scriptDebugger.setBreakpoint(line);
			return true;
		}
		return false;
	}

	/**
	 * 移除断点
	 */
	removeBreakpoint(instanceName: string, line: number): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			scriptDebugger.removeBreakpoint(line);
			return true;
		}
		return false;
	}

	/**
	 * 获取断点列表
	 */
	getBreakpoints(instanceName: string): number[] {
		const scriptDebugger = this.debuggers.get(instanceName);
		return scriptDebugger ? scriptDebugger.getBreakpoints() : [];
	}

	/**
	 * 继续执行
	 */
	continueExecution(instanceName: string): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			scriptDebugger.continueExecution();
			return true;
		}
		return false;
	}

	/**
	 * 步过
	 */
	stepOver(instanceName: string): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			scriptDebugger.stepOver();
			return true;
		}
		return false;
	}

	/**
	 * 步入
	 */
	stepInto(instanceName: string): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			scriptDebugger.stepInto();
			return true;
		}
		return false;
	}

	/**
	 * 步出
	 */
	stepOut(instanceName: string): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			scriptDebugger.stepOut();
			return true;
		}
		return false;
	}

	/**
	 * 获取对象属性
	 */
	getObjectProperty(instanceName: string, objectId: string, propertyPath: string): SerializedProperty | null {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger) {
			try {
				return scriptDebugger.getObjectProperty(objectId, propertyPath);
			} catch (error) {
				console.error(`Failed to get object property for instance ${instanceName}:`, error);
				return null;
			}
		}
		return null;
	}

	/**
	 * 获取调试器状态
	 */
	getDebuggerState(instanceName: string): DebuggerState | null {
		const scriptDebugger = this.debuggers.get(instanceName);
		if (scriptDebugger && 'getDebuggerState' in scriptDebugger) {
			// 类型断言：ScriptDebugger 接口可能包含 getDebuggerState 方法
			const debuggerWithState = scriptDebugger as ScriptDebugger & { getDebuggerState(): DebuggerState };
			return debuggerWithState.getDebuggerState();
		}
		return null;
	}

	/**
	 * 检查是否正在调试
	 */
	isDebugging(instanceName: string): boolean {
		const scriptDebugger = this.debuggers.get(instanceName);
		return scriptDebugger ? scriptDebugger.isDebugging() : false;
	}

	/**
	 * 获取所有活跃的调试实例
	 */
	getActiveInstances(): string[] {
		return Array.from(this.debuggers.keys());
	}

	/**
	 * 清理所有调试器
	 */
	dispose(): void {
		for (const scriptDebugger of this.debuggers.values()) {
			scriptDebugger.stopDebugSession();
			scriptDebugger.dispose();
		}
		this.debuggers.clear();
		this.eventCallback = null;
	}

	/**
	 * 更新配置
	 */
	updateConfig(newConfig: Partial<SandboxDebugConfig>): void {
		this.config = { ...this.config, ...newConfig };
	}

	/**
	 * 获取当前配置
	 */
	getConfig(): Readonly<Required<SandboxDebugConfig>> {
		return { ...this.config };
	}

	/**
	 * 获取调试统计信息
	 */
	getDebugStats(): {
		totalInstances: number;
		activeInstances: number;
		debuggingInstances: number;
	} {
		const activeInstances = this.debuggers.size;
		let debuggingInstances = 0;

		for (const scriptDebugger of this.debuggers.values()) {
			if (scriptDebugger.isDebugging()) {
				debuggingInstances++;
			}
		}

		return {
			totalInstances: activeInstances,
			activeInstances,
			debuggingInstances
		};
	}
}
