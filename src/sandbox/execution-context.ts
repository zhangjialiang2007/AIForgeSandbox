/**
 * 执行上下文和作用域管理器
 * 
 * 管理沙箱执行环境中的变量作用域、已注册实例、安全 API 白名单等，
 * 提供完全隔离的执行环境，确保代码执行的安全性和可控性。
 * 
 * 核心功能：
 * - 作用域管理：支持块级作用域、函数作用域等
 * - 变量管理：变量声明、赋值、查找
 * - 实例管理：InstanceInvoker 实例注册和访问
 * - API 白名单：安全 API 的访问控制
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	IExecutionContextManager,
	SandboxExecutionContext,
	Scope,
	ScopeType,
	SandboxVariableInfo,
	ExecutionState,
	ErrorHandler,
	SecurityViolation
} from './types';

import { InstanceInvoker } from '../instance-invoker';

/**
 * 执行上下文管理器实现
 */
export class ExecutionContextManager implements IExecutionContextManager {
	private currentContext: SandboxExecutionContext | null = null;

	/**
	 * 创建新的执行上下文
	 */
	createContext(): SandboxExecutionContext {
		// 创建全局作用域
		const globalScope = this.createScope(ScopeType.GLOBAL, 'global');

		// 初始化执行状态
		const executionState: ExecutionState = {
			isRunning: false,
			isPaused: false,
			isCancelled: false,
			startTime: 0
		};

		// 创建错误处理器
		const errorHandler: ErrorHandler = {
			handleRuntimeError: (error: Error, context: SandboxExecutionContext) => {
				console.error('Runtime error:', error.message);
				context.executionState.isCancelled = true;
			},
			handleSecurityViolation: (violation: SecurityViolation, context: SandboxExecutionContext) => {
				console.error('Security violation:', `${violation.rule.name} at line ${violation.node.line}`);
				context.executionState.isCancelled = true;
			},
			handleTimeoutError: (context: SandboxExecutionContext) => {
				console.error('Execution timeout');
				context.executionState.isCancelled = true;
			}
		};

		// 初始化安全 API 白名单
		const allowedAPIs = new Map<string, unknown>();
		this.initializeAllowedAPIs(allowedAPIs);

		const context: SandboxExecutionContext = {
			currentScope: globalScope,
			globalScope,
			registeredInstances: new Map(),
			allowedAPIs,
			executionState,
			errorHandler
		};

		this.currentContext = context;
		return context;
	}

	/**
	 * 进入新作用域
	 */
	enterScope(type: ScopeType, name: string): Scope {
		if (!this.currentContext) {
			throw new Error('No execution context available');
		}

		const newScope = this.createScope(type, name, this.currentContext.currentScope);
		this.currentContext.currentScope.children.push(newScope);
		this.currentContext.currentScope = newScope;

		return newScope;
	}

	/**
	 * 退出当前作用域
	 */
	exitScope(): Scope | null {
		if (!this.currentContext || !this.currentContext.currentScope.parent) {
			return null;
		}

		const exitedScope = this.currentContext.currentScope;
		this.currentContext.currentScope = this.currentContext.currentScope.parent;

		return exitedScope;
	}

	/**
	 * 声明变量
	 */
	declareVariable(name: string, value: unknown, kind: 'var' | 'let' | 'const'): boolean {
		if (!this.currentContext) {
			throw new Error('No execution context available');
		}

		const scope = this.currentContext.currentScope;

		// 检查变量是否已在当前作用域中声明
		if (scope.variables.has(name)) {
			if (kind === 'let' || kind === 'const') {
				throw new Error(`Identifier '${name}' has already been declared`);
			}
			// var 允许重复声明
		}

		const variableInfo: SandboxVariableInfo = {
			name,
			value,
			type: this.getValueType(value),
			kind,
			isConstant: kind === 'const',
			initialized: value !== undefined,
			declarationLocation: {
				line: 0, // 这里应该从 AST 节点获取
				column: 0
			}
		};

		scope.variables.set(name, variableInfo);
		return true;
	}

	/**
	 * 获取变量
	 */
	getVariable(name: string): SandboxVariableInfo | null {
		if (!this.currentContext) {
			return null;
		}

		let currentScope: Scope | undefined = this.currentContext.currentScope;

		while (currentScope) {
			const variable = currentScope.variables.get(name);
			if (variable) {
				return variable;
			}
			currentScope = currentScope.parent;
		}

		return null;
	}

	/**
	 * 设置变量值
	 */
	setVariable(name: string, value: unknown): boolean {
		if (!this.currentContext) {
			return false;
		}

		let currentScope: Scope | undefined = this.currentContext.currentScope;

		while (currentScope) {
			const variable = currentScope.variables.get(name);
			if (variable) {
				// 检查是否为常量
				if (variable.isConstant && variable.initialized) {
					throw new Error(`Assignment to constant variable '${name}'`);
				}

				variable.value = value;
				variable.type = this.getValueType(value);
				variable.initialized = true;
				return true;
			}
			currentScope = currentScope.parent;
		}

		return false;
	}

	/**
	 * 检查变量是否存在
	 */
	hasVariable(name: string): boolean {
		return this.getVariable(name) !== null;
	}

	/**
	 * 注册 InstanceInvoker 实例
	 */
	registerInstance(name: string, invoker: InstanceInvoker): void {
		if (!this.currentContext) {
			throw new Error('No execution context available');
		}

		this.currentContext.registeredInstances.set(name, invoker);
	}

	/**
	 * 获取已注册实例
	 */
	getInstance(name: string): InstanceInvoker | null {
		if (!this.currentContext) {
			return null;
		}

		return this.currentContext.registeredInstances.get(name) || null;
	}

	/**
	 * 清理上下文
	 */
	cleanup(): void {
		if (this.currentContext) {
			this.currentContext.registeredInstances.clear();
			this.currentContext.allowedAPIs.clear();
			this.clearScope(this.currentContext.globalScope);
			this.currentContext = null;
		}
	}

	/**
	 * 获取当前执行上下文
	 */
	getCurrentContext(): SandboxExecutionContext | null {
		return this.currentContext;
	}

	/**
	 * 检查执行状态
	 */
	isExecutionCancelled(): boolean {
		return this.currentContext?.executionState.isCancelled || false;
	}

	/**
	 * 创建作用域
	 */
	private createScope(type: ScopeType, name: string, parent?: Scope): Scope {
		return {
			type,
			name,
			parent,
			children: [],
			variables: new Map(),
			depth: parent ? parent.depth + 1 : 0,
			createdAt: Date.now()
		};
	}

	/**
	 * 清理作用域
	 */
	private clearScope(scope: Scope): void {
		scope.variables.clear();
		scope.children.forEach(child => this.clearScope(child));
		scope.children = [];
	}

	/**
	 * 获取值的类型
	 */
	private getValueType(value: unknown): string {
		if (value === null) {
			return 'null';
		}
		if (value === undefined) {
			return 'undefined';
		}
		if (Array.isArray(value)) {
			return 'array';
		}
		return typeof value;
	}

	/**
	 * 初始化允许的 API
	 */
	private initializeAllowedAPIs(allowedAPIs: Map<string, unknown>): void {
		// 添加安全的全局对象
		allowedAPIs.set('console', {
			log: console.log.bind(console),
			warn: console.warn.bind(console),
			error: console.error.bind(console),
			info: console.info.bind(console),
			debug: console.debug?.bind(console),
			trace: console.trace?.bind(console)
		});

		allowedAPIs.set('JSON', {
			parse: JSON.parse.bind(JSON),
			stringify: JSON.stringify.bind(JSON)
		});

		allowedAPIs.set('Math', Math);
		allowedAPIs.set('Number', Number);
		allowedAPIs.set('String', String);
		allowedAPIs.set('Array', Array);
		allowedAPIs.set('Object', {
			assign: Object.assign.bind(Object),
			create: Object.create.bind(Object),
			entries: Object.entries.bind(Object),
			keys: Object.keys.bind(Object),
			values: Object.values.bind(Object),
			hasOwnProperty: Object.prototype.hasOwnProperty,
			propertyIsEnumerable: Object.prototype.propertyIsEnumerable,
			is: Object.is.bind(Object),
			getOwnPropertyNames: Object.getOwnPropertyNames.bind(Object)
		});

		allowedAPIs.set('Date', Date);
		allowedAPIs.set('Promise', {
			resolve: Promise.resolve.bind(Promise),
			reject: Promise.reject.bind(Promise),
			all: Promise.all.bind(Promise),
			race: Promise.race.bind(Promise),
			allSettled: Promise.allSettled?.bind(Promise)
		});

		// 添加基本类型
		allowedAPIs.set('undefined', undefined);
		allowedAPIs.set('null', null);
		allowedAPIs.set('true', true);
		allowedAPIs.set('false', false);
		allowedAPIs.set('Infinity', Infinity);
		allowedAPIs.set('NaN', NaN);
	}
}
