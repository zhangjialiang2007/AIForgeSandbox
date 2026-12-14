import { MethodSignatureDetector, DetailedMethodSignatureInfo } from './method-signature-detector';
import { ParameterConverter } from './parameter-converter';
import { ParameterProcessor } from './parameter-processor';
import { SchemaManager } from './schema-manager';
import { TypeConversionService } from './type-conversion-service';
import {
	MethodSignatureInfo,
	MethodParameterPattern,
	CallMethodOptions,
	MethodCallResult,
	NO_PARAMETER_CALL
} from './types';

import { InstanceMethodInfo } from './types';

/**
 * Method Executor for handling method invocation and result processing
 * 方法执行器，负责方法调用和结果处理
 */
export class MethodExecutor {
	private signatureDetector: MethodSignatureDetector;
	private parameterConverter: ParameterConverter;
	private parameterProcessor: ParameterProcessor;
	private schemaManager: SchemaManager;
	private typeConversionService: TypeConversionService;

	constructor(
		parameterConverter: ParameterConverter,
		parameterProcessor: ParameterProcessor,
		schemaManager: SchemaManager,
		typeConversionService: TypeConversionService
	) {
		this.signatureDetector = new MethodSignatureDetector();
		this.parameterConverter = parameterConverter;
		this.parameterProcessor = parameterProcessor;
		this.schemaManager = schemaManager;
		this.typeConversionService = typeConversionService;
	}

	/**
	 * 更新参数转换器
	 * @param parameterConverter 新的参数转换器实例
	 */
	updateParameterConverter(parameterConverter: ParameterConverter): void {
		this.parameterConverter = parameterConverter;
	}

	/**
	 * 调用方法（同步版本）
	 * @param classInstance 类实例
	 * @param methodName 方法名
	 * @param methodInfo 方法信息
	 * @param parameters 参数字符串（JSON格式）或单参数的直接值
	 * @param options 调用选项，包含类型转换器等
	 * @returns 调用结果
	 */
	callMethod(
		classInstance: unknown,
		methodName: string,
		methodInfo: InstanceMethodInfo,
		parameters: string = "{}",
		options?: CallMethodOptions
	): MethodCallResult {
		try {
			// 验证类实例
			const instanceValidation = this.validateClassInstance(classInstance);
			if (!instanceValidation.success) {
				return instanceValidation;
			}

			// 处理参数（同步版本）
			const parameterResult = this.processParameters(parameters, methodInfo, methodName, classInstance, options);
			if (!parameterResult.success) {
				return parameterResult;
			}

			// 执行方法（同步版本）
			const executionResult = this.executeMethodCall(
				classInstance,
				methodName,
				methodInfo,
				parameterResult.processedParameters!,
				parameterResult.isDirect!
			);
			if (!executionResult.success) {
				return executionResult;
			}

			// 处理输出（同步版本）
			const outputResult = this.processOutput(executionResult.value!, methodName);
			return outputResult;

		} catch (error) {
			return this.handleExecutionError(error, methodName);
		}
	}

	/**
	 * 调用方法（异步版本）
	 * @param classInstance 类实例
	 * @param methodName 方法名
	 * @param methodInfo 方法信息
	 * @param parameters 参数字符串（JSON格式）或单参数的直接值
	 * @param options 调用选项，包含类型转换器等
	 * @returns 调用结果
	 */
	async callMethodAsync(
		classInstance: unknown,
		methodName: string,
		methodInfo: InstanceMethodInfo,
		parameters: string = "{}",
		options?: CallMethodOptions
	): Promise<MethodCallResult> {
		try {
			// 验证类实例
			const instanceValidation = this.validateClassInstance(classInstance);
			if (!instanceValidation.success) {
				return instanceValidation;
			}

			// 处理参数（同步版本，但支持异步类型转换器）
			const parameterResult = this.processParameters(parameters, methodInfo, methodName, classInstance, options);
			if (!parameterResult.success) {
				return parameterResult;
			}

			// 执行方法（异步版本，支持异步方法）
			const executionResult = await this.executeMethodCallAsync(
				classInstance,
				methodName,
				methodInfo,
				parameterResult.processedParameters!,
				parameterResult.isDirect!
			);
			if (!executionResult.success) {
				return executionResult;
			}

			// 处理输出（同步版本）
			const outputResult = this.processOutput(executionResult.value!, methodName);
			return outputResult;

		} catch (error) {
			return this.handleExecutionError(error, methodName);
		}
	}

	/**
	 * 验证类实例是否有效
	 * @private
	 * @param classInstance 类实例
	 * @returns 验证结果
	 */
	private validateClassInstance(classInstance: unknown): MethodCallResult {
		if (!classInstance) {
			return {
				success: false,
				error: 'Class instance not set'
			};
		}
		return { success: true };
	}

	/**
	 * 处理参数：标准化、类型转换等（同步版本）
	 * @private
	 * @param parameters 原始参数字符串
	 * @param methodInfo 方法信息
	 * @param methodName 方法名
	 * @param classInstance 类实例
	 * @param options 调用选项
	 * @returns 处理结果
	 */
	private processParameters(
		parameters: string,
		methodInfo: InstanceMethodInfo,
		methodName: string,
		classInstance: unknown,
		options?: CallMethodOptions
	): MethodCallResult & { processedParameters?: Record<string, unknown> | unknown; isDirect?: boolean } {
		// 标准化参数格式
		const normalizationResult = this.normalizeParameters(parameters, methodInfo, methodName, classInstance);
		if (!normalizationResult.success) {
			return {
				success: false,
				error: normalizationResult.error!
			};
		}

		let processedParameters: Record<string, unknown> | unknown = normalizationResult.parameters!;
		const isDirect = normalizationResult.isDirect || false;

		// 应用注册的输入类型转换（同步版本）
		const inputConversionResult = this.applyRegisteredInputConversions(
			processedParameters,
			isDirect,
			methodInfo,
			methodName
		);
		if (!inputConversionResult.success) {
			return inputConversionResult;
		}
		processedParameters = inputConversionResult.processedParameters!;

		// 应用运行时类型转换和参数转换（仅包装器模式）
		if (!isDirect) {
			const wrapperModeResult = this.processWrapperModeParameters(
				processedParameters as Record<string, unknown>,
				methodInfo,
				methodName,
				options
			);
			if (!wrapperModeResult.success) {
				return wrapperModeResult;
			}
			processedParameters = wrapperModeResult.processedParameters!;
		}

		return {
			success: true,
			processedParameters,
			isDirect
		};
	}

	/**
	 * 执行方法调用（同步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param methodName 方法名
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @param isDirect 是否为直接参数模式
	 * @returns 执行结果
	 */
	private executeMethodCall(
		classInstance: unknown,
		methodName: string,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown,
		isDirect: boolean
	): MethodCallResult {
		// 获取方法
		const method = (classInstance as Record<string, unknown>)[methodName];
		if (typeof method !== 'function') {
			return {
				success: false,
				error: `Method '${methodName}' is not a function`
			};
		}

		const typedMethod = method as (...args: unknown[]) => unknown;
		const signatureInfo = this.detectMethodSignature(classInstance, methodName, methodInfo);

		// 执行方法调用（同步版本）
		let result: unknown;
		if (isDirect || signatureInfo.pattern === MethodParameterPattern.DIRECT) {
			result = this.executeDirectMode(classInstance, typedMethod, methodInfo, processedParameters);
		} else {
			result = this.executeWrapperMode(classInstance, typedMethod, methodInfo, processedParameters);
		}

		return {
			success: true,
			value: result
		};
	}

	/**
	 * 处理输出结果（同步版本）
	 * @private
	 * @param result 方法执行结果
	 * @param methodName 方法名
	 * @returns 处理后的结果
	 */
	private processOutput(result: unknown, methodName: string): MethodCallResult {
		const outputConversionResult = this.applyOutputTypeConversions(result, methodName);
		if (!outputConversionResult.success) {
			return {
				success: false,
				error: `Output type conversion failed: ${outputConversionResult.error}`
			};
		}

		return {
			success: true,
			value: outputConversionResult.value
		};
	}

	/**
	 * 处理执行错误
	 * @private
	 * @param error 错误对象
	 * @param methodName 方法名
	 * @returns 错误结果
	 */
	private handleExecutionError(error: unknown, methodName: string): MethodCallResult {
		const errorMessage = error instanceof Error ? error.message : String(error);
		return {
			success: false,
			error: `Method '${methodName}' execution failed: ${errorMessage}`
		};
	}

	/**
	 * 应用注册的输入类型转换（同步版本）
	 * @private
	 * @param processedParameters 处理后的参数
	 * @param isDirect 是否为直接参数模式
	 * @param methodInfo 方法信息
	 * @param methodName 方法名
	 * @returns 转换结果
	 */
	private applyRegisteredInputConversions(
		processedParameters: Record<string, unknown> | unknown,
		isDirect: boolean,
		methodInfo: InstanceMethodInfo,
		methodName: string
	): MethodCallResult & { processedParameters?: Record<string, unknown> | unknown } {
		// 准备参数记录格式
		let parametersAsRecord: Record<string, unknown>;
		if (isDirect && typeof processedParameters !== 'object') {
			const singleParamName = this.getSingleParameterName(methodInfo);
			if (singleParamName) {
				parametersAsRecord = { [singleParamName]: processedParameters };
			} else {
				parametersAsRecord = processedParameters as Record<string, unknown>;
			}
		} else {
			parametersAsRecord = processedParameters as Record<string, unknown>;
		}

		// 应用注册的输入类型转换（同步版本）
		const registeredInputConversionResult = this.typeConversionService.applyRegisteredInputTypeConversions(
			parametersAsRecord,
			methodName,
			methodInfo.originalParameterTypes
		);
		if (!registeredInputConversionResult.success) {
			return {
				success: false,
				error: `Registered input type conversion failed: ${registeredInputConversionResult.error}`
			};
		}

		// 处理转换结果
		const originalWasNonObject = isDirect && typeof processedParameters !== 'object';
		if (originalWasNonObject) {
			const singleParamName = this.getSingleParameterName(methodInfo);
			if (singleParamName && registeredInputConversionResult.convertedParameters![singleParamName] !== undefined) {
				processedParameters = registeredInputConversionResult.convertedParameters![singleParamName];
			} else {
				processedParameters = registeredInputConversionResult.convertedParameters!;
			}
		} else {
			processedParameters = registeredInputConversionResult.convertedParameters!;
		}

		return {
			success: true,
			processedParameters
		};
	}

	/**
	 * 处理包装器模式的参数（运行时类型转换和参数转换）
	 * @private
	 * @param processedParameters 处理后的参数
	 * @param methodInfo 方法信息
	 * @param methodName 方法名
	 * @param options 调用选项
	 * @returns 处理结果
	 */
	private processWrapperModeParameters(
		processedParameters: Record<string, unknown>,
		methodInfo: InstanceMethodInfo,
		methodName: string,
		options?: CallMethodOptions
	): MethodCallResult & { processedParameters?: Record<string, unknown> } {
		let updatedParameters = processedParameters;

		// 应用运行时类型转换（同步版本）
		if (options?.typeConverters) {
			const typeConversionResult = this.typeConversionService.applyRuntimeTypeConversions(
				updatedParameters,
				options.typeConverters,
				methodName
			);
			if (!typeConversionResult.success) {
				return {
					success: false,
					error: `Type conversion failed: ${typeConversionResult.error}`
				};
			}
			updatedParameters = typeConversionResult.convertedParameters!;
		}

		// 参数类型转换
		const conversionResult = this.parameterConverter.convertParameters(updatedParameters, methodInfo);
		if (!conversionResult.success) {
			return {
				success: false,
				error: `Parameter conversion failed: ${conversionResult.error}`
			};
		}

		return {
			success: true,
			processedParameters: conversionResult.convertedParameters!
		};
	}

	/**
	 * 执行直接参数模式的方法调用（同步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private executeDirectMode(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): unknown {
		// 检查是否为异步方法，如果是则抛出错误
		if (methodInfo.isAsync) {
			throw new Error(`Async method '${methodInfo.name}' detected. Please use callMethodAsync instead.`);
		}

		if (this.schemaManager.isZeroParameterMethod(methodInfo)) {
			return this.executeZeroParameterMethod(classInstance, typedMethod);
		} else if (this.getSingleParameterName(methodInfo)) {
			return this.executeSingleParameterMethod(classInstance, typedMethod, methodInfo, processedParameters);
		} else {
			return this.executeMultiParameterMethod(classInstance, typedMethod, methodInfo, processedParameters);
		}
	}

	/**
	 * 执行零参数方法
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @returns 执行结果
	 */
	private executeZeroParameterMethod(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown
	): unknown {
		return typedMethod.call(classInstance);
	}

	/**
	 * 执行单参数方法
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private executeSingleParameterMethod(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): unknown {
		// 检查是否是无参数调用
		if (this.isNoParameterCall(processedParameters)) {
			return typedMethod.call(classInstance);
		}

		// 处理null值（有效参数）
		if (processedParameters === null) {
			return typedMethod.call(classInstance, processedParameters);
		}

		// 处理对象参数
		if (this.isObjectParameter(processedParameters)) {
			return this.handleSingleParameterObject(classInstance, typedMethod, methodInfo, processedParameters);
		}

		// 处理直接参数值
		return typedMethod.call(classInstance, processedParameters);
	}

	/**
	 * 执行多参数方法
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private executeMultiParameterMethod(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): unknown {
		// 检查是否是无参数调用
		if (this.isNoParameterCall(processedParameters)) {
			return typedMethod.call(classInstance);
		}

		// 处理null值或非对象参数
		if (processedParameters === null || typeof processedParameters !== 'object') {
			return this.handleMultiParameterNonObject(classInstance, typedMethod, methodInfo, processedParameters);
		}

		// 处理对象参数展开
		return this.handleMultiParameterObject(classInstance, typedMethod, methodInfo, processedParameters);
	}

	/**
	 * 检查是否是无参数调用
	 * @private
	 * @param processedParameters 处理后的参数
	 * @returns 是否是无参数调用
	 */
	private isNoParameterCall(processedParameters: Record<string, unknown> | unknown): boolean {
		return (typeof processedParameters === 'object' && processedParameters !== null &&
			NO_PARAMETER_CALL in processedParameters && processedParameters[NO_PARAMETER_CALL] === true) ||
			processedParameters === undefined;
	}

	/**
	 * 检查是否是对象参数
	 * @private
	 * @param processedParameters 处理后的参数
	 * @returns 是否是对象参数
	 */
	private isObjectParameter(processedParameters: Record<string, unknown> | unknown): boolean {
		return typeof processedParameters === 'object' && processedParameters !== null && !Array.isArray(processedParameters);
	}

	/**
	 * 处理单参数方法的对象参数
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private handleSingleParameterObject(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): unknown {
		const parameterName = this.getSingleParameterName(methodInfo);
		const keys = Object.keys(processedParameters as Record<string, unknown>);

		// 只有当对象只有一个属性且属性名匹配时，才提取属性值
		if (parameterName && keys.length === 1 && keys[0] === parameterName) {
			const paramValue = (processedParameters as Record<string, unknown>)[parameterName];
			return typedMethod.call(classInstance, paramValue);
		} else {
			// 否则传递整个对象
			return typedMethod.call(classInstance, processedParameters);
		}
	}

	/**
	 * 处理多参数方法的非对象参数
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private handleMultiParameterNonObject(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): unknown {
		const parameterNames = this.schemaManager.getParameterNames(methodInfo);
		if (parameterNames.length > 0) {
			const paramArray: unknown[] = [processedParameters];
			// 其余参数为undefined
			for (let i = 1; i < parameterNames.length; i++) {
				paramArray.push(undefined);
			}
			return typedMethod.apply(classInstance, paramArray);
		} else {
			return typedMethod.call(classInstance);
		}
	}

	/**
	 * 处理多参数方法的对象参数
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private handleMultiParameterObject(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): unknown {
		const parameterNames = this.schemaManager.getParameterNames(methodInfo);
		const paramArray: unknown[] = [];

		for (const paramName of parameterNames) {
			const paramValue = (processedParameters as Record<string, unknown>)[paramName];
			paramArray.push(paramValue);
		}

		return typedMethod.apply(classInstance, paramArray);
	}

	/**
	 * 执行包装器模式的方法调用（同步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private executeWrapperMode(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): unknown {
		// 检查是否为异步方法，如果是则抛出错误
		if (methodInfo.isAsync) {
			throw new Error(`Async method '${methodInfo.name}' detected. Please use callMethodAsync instead.`);
		}

		// 检查是否为展开的参数对象（多参数方法的对象参数展开）
		if (typeof processedParameters === 'object' && processedParameters !== null && !Array.isArray(processedParameters)) {
			const paramObj = processedParameters as Record<string, unknown>;
			const parameterNames = this.schemaManager.getParameterNames(methodInfo);

			// 只有实际的多参数方法才进行对象展开（基于方法的实际参数数量）
			if (typedMethod.length > 1) {
				// 如果参数对象的键与方法参数名完全匹配，说明这是展开的参数
				const objKeys = Object.keys(paramObj).sort();
				const methodParams = [...parameterNames].sort(); // 创建副本避免修改原数组

				// 只有当对象键与方法参数完全匹配时才进行展开
				// 这确保了未知参数会被正常的参数验证流程捕获
				if (JSON.stringify(objKeys) === JSON.stringify(methodParams)) {
					// 展开参数：按照方法参数顺序传递
					const args = parameterNames.map(paramName => paramObj[paramName]);
					return typedMethod.call(classInstance, ...args);
				}
			}
		}

		// 默认行为：作为单个参数传递
		return typedMethod.call(classInstance, processedParameters);
	}

	/**
	 * 标准化参数格式，支持单参数方法的直接值输入和直接参数模式
	 * @private
	 * @param parameters 原始参数字符串
	 * @param methodInfo 方法信息
	 * @param methodName 方法名（用于检测方法签名）
	 * @param classInstance 类实例
	 * @returns 标准化后的参数对象或直接值
	 */
	private normalizeParameters(parameters: string, methodInfo: InstanceMethodInfo, methodName: string, classInstance: unknown): { success: boolean; parameters?: Record<string, unknown> | unknown; error?: string; isDirect?: boolean } {
		// 检测方法签名模式
		const signatureInfo = this.detectMethodSignature(classInstance, methodName, methodInfo);

		// 使用 ParameterProcessor 进行高级参数规范化
		return this.parameterProcessor.normalizeParametersAdvanced(parameters, methodInfo, methodName, signatureInfo);
	}

	/**
	 * 应用输出类型转换（同步版本）
	 * @private
	 * @param result 方法返回结果
	 * @param methodName 方法名（用于错误信息）
	 * @returns 转换后的结果
	 */
	private applyOutputTypeConversions(
		result: unknown,
		methodName: string
	): { success: boolean; value?: unknown; error?: string } {
		return this.typeConversionService.applyOutputTypeConversions(result, methodName);
	}

	/**
	 * 检测方法的参数模式（包装器模式 vs 直接参数模式）
	 * @param classInstance 类实例（可以为null）
	 * @param methodName 方法名
	 * @param methodInfo 方法信息
	 * @returns 方法签名信息
	 */
	private detectMethodSignature(classInstance: unknown | null, methodName: string, methodInfo: InstanceMethodInfo): MethodSignatureInfo {
		if (!classInstance) {
			return {
				pattern: MethodParameterPattern.WRAPPER,
				parameterCount: 0,
				isSingleParameter: false
			};
		}

		// 使用 MethodSignatureDetector 进行基础检测
		const basicSignature: DetailedMethodSignatureInfo = this.signatureDetector.detectDetailedMethodSignature(classInstance, methodName);
		if (!basicSignature.exists || !basicSignature.isFunction) {
			return {
				pattern: MethodParameterPattern.WRAPPER,
				parameterCount: 0,
				isSingleParameter: false
			};
		}

		const method = (classInstance as Record<string, unknown>)[methodName];
		const typedMethod = method as (...args: unknown[]) => unknown;

		// 获取JSDoc中定义的参数数量
		const singleParamName = this.getSingleParameterName(methodInfo);
		const isSingleParameter = singleParamName !== null;
		const jsdocParameterCount = this.getParameterCount(methodInfo);

		// 判断参数模式
		let pattern: MethodParameterPattern;



		if (jsdocParameterCount === 0) {
			pattern = MethodParameterPattern.DIRECT;
		} else if (jsdocParameterCount === 1 && isSingleParameter) {
			pattern = this.signatureDetector.detectSingleParameterPattern(typedMethod);
		} else if (jsdocParameterCount > 1) {
			const shouldUseDirect = this.signatureDetector.shouldUseDirectModeForMultiParameter(typedMethod, jsdocParameterCount);
			pattern = shouldUseDirect ? MethodParameterPattern.DIRECT : MethodParameterPattern.WRAPPER;
		} else {
			pattern = MethodParameterPattern.WRAPPER;
		}



		return {
			pattern,
			parameterCount: jsdocParameterCount,
			isSingleParameter
		};
	}

	/**
	 * 检查方法是否只有一个参数
	 * @param methodInfo 方法信息
	 * @returns 如果只有一个参数，返回参数名；否则返回null
	 */
	private getSingleParameterName(methodInfo: InstanceMethodInfo): string | null {
		return this.schemaManager.getSingleParameterName(methodInfo);
	}

	/**
	 * 获取方法的参数数量
	 * @param methodInfo 方法信息
	 * @returns 参数数量
	 */
	private getParameterCount(methodInfo: InstanceMethodInfo): number {
		return this.schemaManager.getParameterCount(methodInfo);
	}

	/**
	 * 执行方法调用（异步版本，支持异步方法）
	 * @private
	 * @param classInstance 类实例
	 * @param methodName 方法名
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @param isDirect 是否为直接参数模式
	 * @returns 执行结果
	 */
	private async executeMethodCallAsync(
		classInstance: unknown,
		methodName: string,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown,
		isDirect: boolean
	): Promise<MethodCallResult> {
		// 获取方法
		const method = (classInstance as Record<string, unknown>)[methodName];
		if (typeof method !== 'function') {
			return {
				success: false,
				error: `Method '${methodName}' is not a function`
			};
		}

		const typedMethod = method as (...args: unknown[]) => unknown;
		const signatureInfo = this.detectMethodSignature(classInstance, methodName, methodInfo);

		// 执行方法调用（异步版本，支持异步方法）
		let result: unknown;
		if (isDirect || signatureInfo.pattern === MethodParameterPattern.DIRECT) {
			result = await this.executeDirectModeAsync(classInstance, typedMethod, methodInfo, processedParameters);
		} else {
			result = await this.executeWrapperModeAsync(classInstance, typedMethod, methodInfo, processedParameters);
		}

		return {
			success: true,
			value: result
		};
	}

	/**
	 * 执行直接参数模式的方法调用（异步版本，支持异步方法）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private async executeDirectModeAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): Promise<unknown> {
		if (this.schemaManager.isZeroParameterMethod(methodInfo)) {
			return this.executeZeroParameterMethodAsync(classInstance, typedMethod, methodInfo);
		} else if (this.getSingleParameterName(methodInfo)) {
			return this.executeSingleParameterMethodAsync(classInstance, typedMethod, methodInfo, processedParameters);
		} else {
			return this.executeMultiParameterMethodAsync(classInstance, typedMethod, methodInfo, processedParameters);
		}
	}

	/**
	 * 执行零参数方法（异步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @returns 执行结果
	 */
	private async executeZeroParameterMethodAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo
	): Promise<unknown> {
		return methodInfo.isAsync ? await typedMethod.call(classInstance) : typedMethod.call(classInstance);
	}

	/**
	 * 执行单参数方法（异步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private async executeSingleParameterMethodAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): Promise<unknown> {
		// 检查是否是无参数调用
		if (this.isNoParameterCall(processedParameters)) {
			return methodInfo.isAsync ? await typedMethod.call(classInstance) : typedMethod.call(classInstance);
		}

		// 处理null值（有效参数）
		if (processedParameters === null) {
			return methodInfo.isAsync ? await typedMethod.call(classInstance, processedParameters) : typedMethod.call(classInstance, processedParameters);
		}

		// 处理对象参数
		if (this.isObjectParameter(processedParameters)) {
			return this.handleSingleParameterObjectAsync(classInstance, typedMethod, methodInfo, processedParameters);
		}

		// 处理直接参数值
		return methodInfo.isAsync
			? await typedMethod.call(classInstance, processedParameters)
			: typedMethod.call(classInstance, processedParameters);
	}

	/**
	 * 执行多参数方法（异步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private async executeMultiParameterMethodAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): Promise<unknown> {
		// 检查是否是无参数调用
		if (this.isNoParameterCall(processedParameters)) {
			return methodInfo.isAsync ? await typedMethod.call(classInstance) : typedMethod.call(classInstance);
		}

		// 处理null值或非对象参数
		if (processedParameters === null || typeof processedParameters !== 'object') {
			return this.handleMultiParameterNonObjectAsync(classInstance, typedMethod, methodInfo, processedParameters);
		}

		// 处理对象参数展开
		return this.handleMultiParameterObjectAsync(classInstance, typedMethod, methodInfo, processedParameters);
	}

	/**
	 * 执行包装器模式的方法调用（异步版本，支持异步方法）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private async executeWrapperModeAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): Promise<unknown> {
		return methodInfo.isAsync
			? await typedMethod.call(classInstance, processedParameters)
			: typedMethod.call(classInstance, processedParameters);
	}

	/**
	 * 处理单参数方法的对象参数（异步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private async handleSingleParameterObjectAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): Promise<unknown> {
		const parameterName = this.getSingleParameterName(methodInfo);
		const keys = Object.keys(processedParameters as Record<string, unknown>);

		// 只有当对象只有一个属性且属性名匹配时，才提取属性值
		if (parameterName && keys.length === 1 && keys[0] === parameterName) {
			const paramValue = (processedParameters as Record<string, unknown>)[parameterName];
			return methodInfo.isAsync
				? await typedMethod.call(classInstance, paramValue)
				: typedMethod.call(classInstance, paramValue);
		} else {
			// 否则传递整个对象
			return methodInfo.isAsync
				? await typedMethod.call(classInstance, processedParameters)
				: typedMethod.call(classInstance, processedParameters);
		}
	}

	/**
	 * 处理多参数方法的非对象参数（异步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private async handleMultiParameterNonObjectAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): Promise<unknown> {
		const parameterNames = this.schemaManager.getParameterNames(methodInfo);
		if (parameterNames.length > 0) {
			const paramArray: unknown[] = [processedParameters];
			// 其余参数为undefined
			for (let i = 1; i < parameterNames.length; i++) {
				paramArray.push(undefined);
			}
			return methodInfo.isAsync
				? await typedMethod.apply(classInstance, paramArray)
				: typedMethod.apply(classInstance, paramArray);
		} else {
			return methodInfo.isAsync ? await typedMethod.call(classInstance) : typedMethod.call(classInstance);
		}
	}

	/**
	 * 处理多参数方法的对象参数（异步版本）
	 * @private
	 * @param classInstance 类实例
	 * @param typedMethod 方法函数
	 * @param methodInfo 方法信息
	 * @param processedParameters 处理后的参数
	 * @returns 执行结果
	 */
	private async handleMultiParameterObjectAsync(
		classInstance: unknown,
		typedMethod: (...args: unknown[]) => unknown,
		methodInfo: InstanceMethodInfo,
		processedParameters: Record<string, unknown> | unknown
	): Promise<unknown> {
		const parameterNames = this.schemaManager.getParameterNames(methodInfo);
		const paramArray: unknown[] = [];

		for (const paramName of parameterNames) {
			const paramValue = (processedParameters as Record<string, unknown>)[paramName];
			paramArray.push(paramValue);
		}

		return methodInfo.isAsync
			? await typedMethod.apply(classInstance, paramArray)
			: typedMethod.apply(classInstance, paramArray);
	}
}
