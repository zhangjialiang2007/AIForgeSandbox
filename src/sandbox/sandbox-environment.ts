/**
 * 沙箱环境管理器
 *
 * 负责创建和管理沙箱执行环境，包括：
 * - 安全的内置对象代理
 * - 实例代理创建
 * - 全局变量设置
 * - 统一的实例管理机制
 * - 与全局代码执行实例管理器的集成
 *
 * @author AI Forge Team
 * @version 1.0.0
 */

import { InstanceInvoker } from '../instance-invoker';
import { SandboxValue, SandboxFunction, SandboxTimeoutException, SandboxStopException, CallbackHandlers, MethodCallbackInfo, InstanceExposureOptions } from './types';
import { createSafeObject } from './safe-objects';
import { SandboxUtil } from './sandbox-util';
import {
	ExecutionInstance,
	IExecutionInstanceManager,
	ExecutionInstanceManager
} from './execution-instance-manager';
import { StringUtil } from 'ai-forge-core';

// 沙箱环境基础类型
interface SandboxEnvironmentBase {
	[key: string]: SandboxValue;
}

// 沙箱环境特殊属性
interface SandboxEnvironmentSpecial {
	/** 代码执行实例管理器 */
	__executionInstances?: IExecutionInstanceManager;
	/** 沙箱环境ID */
	__sandboxId?: string;
	/** 已注册实例对应的代理对象集合（key 为实例名称） */
	__instances__?: Record<string, SandboxValue>;
}

// 沙箱环境类型
export type SandboxEnvironment = SandboxEnvironmentBase & SandboxEnvironmentSpecial;
export class SandboxEnvironmentManager {
	private readonly registeredInstances: Map<string, InstanceInvoker>;
	private readonly executionInstanceManager: ExecutionInstanceManager;

	constructor(registeredInstances: Map<string, InstanceInvoker>) {
		this.registeredInstances = registeredInstances;
		this.executionInstanceManager = ExecutionInstanceManager.getInstance();
	}

	/**
	 * 生成唯一的沙箱ID
	 */
	private generateSandboxId(): string {
		return StringUtil.randomId('sandbox');
	}

	/**
	 * 生成唯一的实例ID
	 */
	generateInstanceId(name: string): string {
		return StringUtil.randomId(name);
	}

	/**
	 * 注册代码执行实例到全局管理器
	 */
	registerExecutionInstance(instance: ExecutionInstance): void {
		this.executionInstanceManager.registerInstance(instance);
	}

	/**
	 * 注销代码执行实例
	 */
	unregisterExecutionInstance(nameOrId: string): boolean {
		return this.executionInstanceManager.unregisterInstance(nameOrId);
	}

	/**
	 * 获取全局代码执行实例管理器
	 */
	getGlobalExecutionManager(): IExecutionInstanceManager {
		return this.executionInstanceManager;
	}

	/**
	 * 创建沙箱执行环境
	 */
	createSandboxEnvironment(
		sandboxId?: string,
		callbacks?: CallbackHandlers,
		globals?: Record<string, SandboxValue>,
		instanceExposure?: InstanceExposureOptions
	): SandboxEnvironment {
		const actualSandboxId = sandboxId || this.generateSandboxId();
		const sandbox: SandboxEnvironment = {};
		const instanceProxies: Record<string, SandboxValue> = {};

		const exposure: Required<Pick<
			InstanceExposureOptions,
			| 'exposeInstanceProxiesAsGlobals'
			| 'exposeInstanceExportsAsGlobals'
			| 'exposeInternalInstanceMapAsParam'
		>> & Pick<InstanceExposureOptions, 'exposeInstanceGlobalsAllowList'> = {
			exposeInstanceProxiesAsGlobals: instanceExposure?.exposeInstanceProxiesAsGlobals ?? true,
			exposeInstanceExportsAsGlobals: instanceExposure?.exposeInstanceExportsAsGlobals ?? true,
			exposeInternalInstanceMapAsParam: instanceExposure?.exposeInternalInstanceMapAsParam ?? true,
			exposeInstanceGlobalsAllowList: instanceExposure?.exposeInstanceGlobalsAllowList
		};

		const allowGlobalForInstance = (name: string): boolean => {
			if (!exposure.exposeInstanceProxiesAsGlobals && !exposure.exposeInstanceExportsAsGlobals) {
				return false;
			}
			const list = exposure.exposeInstanceGlobalsAllowList;
			if (Array.isArray(list) && list.length > 0) {
				return list.includes(name);
			}
			return true;
		};

		// 添加已注册的 InstanceInvoker 实例，并将导出类/函数作为同名全局注入，使 new ClassName() 可用
		for (const [name, invoker] of this.registeredInstances) {
			const instanceProxy = this.createInstanceProxy(invoker, name, callbacks);

			// 从 InstanceInvoker 获取要挂接到实例命名空间下的导出成员
			const exportsMap = invoker.getExports();

			// 将导出成员挂接到实例代理对象上
			// 如果属性名与现有方法同名，则保留原有方法，避免破坏 InstanceInvoker 代理行为
			if (exportsMap && typeof exportsMap === 'object') {
				const target = instanceProxy as Record<string | symbol, unknown>;
				for (const [exportName, exportValue] of Object.entries(exportsMap)) {
					if (Object.prototype.hasOwnProperty.call(target, exportName)) {
						// 已存在同名属性（通常是方法代理），跳过导出，避免覆盖
						continue;
					}
					target[exportName] = exportValue as SandboxValue;
				}
			}

			// 记录实例代理，供后续按需构造命名空间或映射使用
			instanceProxies[name] = instanceProxy as SandboxValue;
			const allowGlobal = allowGlobalForInstance(name);
			// 默认在沙箱顶层以实例名暴露实例代理（直接访问实例）
			if (allowGlobal && exposure.exposeInstanceProxiesAsGlobals) {
				sandbox[name] = instanceProxy as SandboxValue;
			}

			// 将每个导出成员同时作为顶层全局注入，使 new ExportName() 能使用真实构造函数而非代理对象。
			// 注意：这可能覆盖同名的实例代理，但实例代理始终可通过 __instances__ 映射获取。
			if (allowGlobal && exposure.exposeInstanceExportsAsGlobals && exportsMap && typeof exportsMap === 'object') {
				for (const [exportName, exportValue] of Object.entries(exportsMap)) {
					// 只注入可作为 `new Function(...params)` 参数的安全标识符，避免如 default 等保留字导致解析错误。
					if (!SandboxUtil.isSafeFunctionParamName(exportName)) {
						continue;
					}
					sandbox[exportName] = exportValue as SandboxValue;
				}
			}
		}

		// 将实例代理集合挂接到沙箱环境的特殊属性中，供上层在命名空间映射或调试时使用
		Object.defineProperty(sandbox, '__instances__', {
			value: instanceProxies,
			enumerable: exposure.exposeInternalInstanceMapAsParam,
			configurable: true
		});

		// 添加安全的内置对象
		sandbox.console = createSafeObject('Console');
		sandbox.Math = createSafeObject('Math');
		sandbox.Date = createSafeObject('Date');
		sandbox.JSON = createSafeObject('JSON');
		sandbox.parseInt = createSafeObject('parseInt');
		sandbox.parseFloat = createSafeObject('parseFloat');
		sandbox.isNaN = createSafeObject('isNaN');
		sandbox.isFinite = createSafeObject('isFinite');

		// 添加代码执行实例管理器到沙箱环境
		sandbox.__executionInstances = this.createExecutionInstanceManagerProxy();
		sandbox.__sandboxId = actualSandboxId;

		// 添加检查点函数
		sandbox.__sandbox_checkpoint__ = this.createCheckpointFunction();

		// 注入额外全局变量（由调用方显式提供）
		if (globals) {
			for (const [key, value] of Object.entries(globals)) {
				// 允许调用方覆盖或新增沙箱变量名，由安全规则统一控制可访问 API。
				sandbox[key] = value as SandboxValue;
			}
		}

		return sandbox;
	}

	// 顶层变量名是否安全：统一由 SandboxUtil.isSafeFunctionParamName 提供，避免重复维护。

	/**
	 * 创建代码执行实例管理器代理对象
	 * 提供在沙箱环境中访问全局代码执行实例管理器的安全接口
	 */
	private createExecutionInstanceManagerProxy(): IExecutionInstanceManager {
		const manager = this.executionInstanceManager;

		return {
			getInstance: (nameOrId: string) => manager.getInstance(nameOrId),
			getAllInstances: () => manager.getAllInstances(),
			getActiveInstances: () => manager.getActiveInstances(),
			hasInstance: (nameOrId: string) => manager.hasInstance(nameOrId),
			findByName: (name: string) => manager.findByName(name),
			findById: (id: string) => manager.findById(id)
		};
	}

	/**
	 * 序列化参数，保留 undefined 值
	 * @private
	 */
	private serializeArgsWithUndefined(args: unknown[]): string {
		// 使用自定义序列化来保留 undefined 值
		// 将 undefined 转换为特殊字符串，然后在参数处理器中还原
		const processedArgs = args.map(arg => {
			if (arg === undefined) {
				return '__UNDEFINED__';
			}
			return arg;
		});
		return JSON.stringify(processedArgs);
	}

	/**
	 * 序列化参数并调用异步方法
	 */
	private async callAsyncMethodWithSerialization(
		invoker: InstanceInvoker,
		methodName: string,
		args: unknown[],
		instanceName: string,
		callbacks?: CallbackHandlers
	): Promise<unknown> {
		try {
			// 准备原始参数对象
			const originalParameters = this.argsToParameterObject(args);

			// 触发方法调用回调
			let finalParameters = originalParameters;
			if (callbacks?.onMethodCall) {
				const callbackInfo: MethodCallbackInfo = {
					instanceName,
					methodName,
					originalParameters,
					isAsync: true
				};

				const callbackResult = await callbacks.onMethodCall(callbackInfo);
				if (!callbackResult.success) {
					throw new Error(`Method callback failed: ${callbackResult.error}`);
				}

				if (callbackResult.modifiedParameters) {
					finalParameters = callbackResult.modifiedParameters;
				}
			}

			// 将参数对象转换回参数数组
			const finalArgs = this.parameterObjectToArgs(finalParameters, args.length);

			// 将参数转换为 JSON 字符串
			const argsJson = finalArgs.length === 0 ? '' : this.serializeArgsWithUndefined(finalArgs);

			// 调用异步方法
			const result = await invoker.callMethodAsync(methodName, argsJson);

			if (result.success) {
				return result.value;
			} else {
				throw new Error(`Method call failed: ${result.error}`);
			}
		} catch (error) {
			throw new Error(`InstanceInvoker proxy error: ${(error as Error).message}`);
		}
	}

	/**
	 * 序列化参数并调用同步方法
	 */
	private callSyncMethodWithSerialization(
		invoker: InstanceInvoker,
		methodName: string,
		args: unknown[],
		instanceName: string,
		callbacks?: CallbackHandlers
	): unknown {
		try {
			// 准备原始参数对象
			const originalParameters = this.argsToParameterObject(args);

			// 触发方法调用回调
			let finalParameters = originalParameters;
			if (callbacks?.onMethodCall) {
				const callbackInfo: MethodCallbackInfo = {
					instanceName,
					methodName,
					originalParameters,
					isAsync: false
				};

				const callbackResult = callbacks.onMethodCall(callbackInfo);
				// 处理同步回调结果
				const resolvedResult = callbackResult instanceof Promise ?
					(() => {
						throw new Error('Synchronous method callback cannot return Promise');
					})() :
					callbackResult;

				if (!resolvedResult.success) {
					throw new Error(`Method callback failed: ${resolvedResult.error}`);
				}

				if (resolvedResult.modifiedParameters) {
					finalParameters = resolvedResult.modifiedParameters;
				}
			}

			// 将参数对象转换回参数数组
			const finalArgs = this.parameterObjectToArgs(finalParameters, args.length);

			// 将参数转换为 JSON 字符串
			const argsJson = finalArgs.length === 0 ? '' : this.serializeArgsWithUndefined(finalArgs);

			// 调用同步方法
			const result = invoker.callMethod(methodName, argsJson);

			if (result.success) {
				return result.value;
			} else {
				throw new Error(`Method call failed: ${result.error}`);
			}
		} catch (error) {
			throw new Error(`InstanceInvoker proxy error: ${(error as Error).message}`);
		}
	}

	/**
	 * 将参数数组转换为参数对象
	 */
	private argsToParameterObject(args: unknown[]): Record<string, unknown> {
		if (args.length === 0) {
			return {};
		}

		// 如果只有一个参数且是对象，直接使用
		if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null && !Array.isArray(args[0])) {
			return args[0] as Record<string, unknown>;
		}

		// 否则创建索引参数对象
		const parameters: Record<string, unknown> = {};
		args.forEach((arg, index) => {
			parameters[`arg${index}`] = arg;
		});
		return parameters;
	}

	/**
	 * 将参数对象转换回参数数组
	 */
	private parameterObjectToArgs(parameters: Record<string, unknown>, originalArgsLength: number): unknown[] {
		if (Object.keys(parameters).length === 0) {
			return [];
		}

		// 如果原始参数只有一个且参数对象不是索引格式，直接返回参数对象
		if (originalArgsLength === 1 && !parameters.hasOwnProperty('arg0')) {
			return [parameters];
		}

		// 否则从索引参数对象重建参数数组
		const args: unknown[] = [];
		for (let i = 0; i < originalArgsLength; i++) {
			const key = `arg${i}`;
			if (parameters.hasOwnProperty(key)) {
				args.push(parameters[key]);
			}
		}
		return args;
	}

	/**
	 * 为 InstanceInvoker 创建代理对象
	 */
	private createInstanceProxy(
		invoker: InstanceInvoker,
		instanceName: string,
		callbacks?: CallbackHandlers
	): Record<string | symbol, unknown> {
		// 使用宽松的记录类型承载方法代理和挂接的导出成员
		const target: Record<string | symbol, unknown> = {};

		return new Proxy(target, {
			get: (t, prop: string | symbol) => {
				// 对于 symbol 或非字符串属性名，直接回退到目标对象
				if (typeof prop !== 'string') {
					return t[prop];
				}

				// 如果是已注册的方法名，返回代理函数
				const methodInfo = invoker.getMethodInfo(prop);
				const isAsync = methodInfo?.isAsync ?? false;

				if (methodInfo) {
					if (isAsync) {
						return async (...args: unknown[]) => {
							return this.callAsyncMethodWithSerialization(invoker, prop, args, instanceName, callbacks);
						};
					}

					return (...args: unknown[]) => {
						return this.callSyncMethodWithSerialization(invoker, prop, args, instanceName, callbacks);
					};
				}

				// 否则回退到目标对象上的普通属性（例如通过 exports 挂接的类/函数）
				if (prop in t) {
					return t[prop];
				}

				// 最后尝试从底层实例对象读取同名属性，用于支持嵌套对象字段：
				// 代理仅负责方法名到 InstanceInvoker 的映射，非方法属性（如子对象）统一回退到底层实例，
				// 这样链式访问 instance.sub.method(...) 时，sub 由实例提供，method 继续由代理负责分发调用。
				const rawInstance = invoker.getInstance() as Record<string, unknown> | null;
				if (rawInstance && Object.prototype.hasOwnProperty.call(rawInstance, prop)) {
					return rawInstance[prop];
				}

				return undefined;
			},
			has: (t, prop: string | symbol) => {
				if (typeof prop === 'string' && invoker.hasMethod(prop)) {
					return true;
				}
				return prop in t;
			},
			ownKeys: (t) => {
				const methodNames = invoker.getMethodNames();
				const ownKeys = Reflect.ownKeys(t);
				return [...new Set([...methodNames, ...ownKeys])];
			}
		});
	}

	/**
	 * 设置实例全局变量
	 * 注册执行实例到全局管理器并更新沙箱环境
	 */
	setupInstanceGlobals(sandbox: SandboxEnvironment, executionInstance: ExecutionInstance): void {
		// 注册实例到全局管理器
		this.executionInstanceManager.registerInstance(executionInstance);

		// 更新沙箱环境中的实例管理器引用
		// 确保沙箱中的 __executionInstances 始终指向最新的全局管理器
		sandbox.__executionInstances = this.createExecutionInstanceManagerProxy();

		// 设置当前实例的沙箱ID
		if (executionInstance.sandboxId) {
			sandbox.__sandboxId = executionInstance.sandboxId;
		}
	}

	/**
	 * 创建检查点函数
	 * 用于代码注入的检查点，支持暂停、停止和超时功能
	 */
	private createCheckpointFunction(): SandboxFunction {
		return async (...args: SandboxValue[]): Promise<SandboxValue> => {
			// 第一个参数应该是实例名称
			const instanceName = args[0];
			if (typeof instanceName !== 'string') {
				// 如果没有提供实例名称，直接返回
				return undefined;
			}

			// 获取执行实例
			const instance = this.executionInstanceManager.getInstance(instanceName);
			if (!instance) {
				// 如果实例不存在，直接返回，不抛出错误
				return undefined;
			}

			// 检查是否需要停止执行（优先级最高）
			if (instance.status === 'stopped') {
				throw new SandboxStopException('Execution stopped by user');
			}

			// 检查超时（排除暂停时间）
			if (instance.timeout && instance.timeout > 0) {
				const currentTime = performance.now();
				const totalElapsedTime = currentTime - instance.startTime;

				// 计算实际运行时间（排除暂停时间）
				const totalPausedTime = instance.pauseTimeTracking?.totalPausedTime || 0;
				const actualRunningTime = totalElapsedTime - totalPausedTime;

				if (actualRunningTime > instance.timeout) {
					throw new SandboxTimeoutException(`Execution timeout after ${actualRunningTime.toFixed(2)}ms running time (limit: ${instance.timeout}ms, paused: ${totalPausedTime.toFixed(2)}ms)`);
				}
			}

			// 检查是否需要暂停执行
			if (instance.status === 'paused') {
				// 等待恢复执行
				await new Promise<void>((resolve, reject) => {
					const checkResume = () => {
						// 优先检查停止信号
						if (instance.status === 'stopped') {
							reject(new Error('Execution stopped while paused'));
							return;
						}

						if (instance.status === 'running') {
							resolve();
							return;
						}

						// 暂停期间不检查超时，因为暂停时间不计入执行时间
						// 继续等待
						setTimeout(checkResume, 100);
					};
					checkResume();
				});
			}

			// 正常执行，返回 undefined
			return undefined;
		};
	}
}
