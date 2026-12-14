import { TypeConverterService } from './type-converter';
import { JsonUtil } from 'ai-forge-parser';
import { ParameterConversionResult, MethodParameterPattern, MethodSignatureInfo, NO_PARAMETER_CALL } from './types';
import { InstanceMethodInfo } from './types';


/**
 * Parameter Processor for handling parameter normalization and validation
 * 参数处理器，负责参数规范化和验证
 */
export class ParameterProcessor {
	private typeConverter: TypeConverterService;

	constructor(typeConverter: TypeConverterService) {
		this.typeConverter = typeConverter;
	}

	/**
	 * 规范化参数
	 * @param parameters 原始参数
	 * @param methodInfo 方法信息
	 * @returns 规范化后的参数
	 */
	normalizeParameters(
		parameters: Record<string, unknown> | string | undefined
	): Record<string, unknown> {
		// 处理空参数的情况
		if (parameters === undefined || parameters === null) {
			return {};
		}

		// 处理字符串参数（可能是JSON）
		if (typeof parameters === 'string') {
			return this.parseStringParameters(parameters);
		}

		// 处理对象参数
		if (typeof parameters === 'object' && !Array.isArray(parameters)) {
			return this.normalizeObjectParameters(parameters as Record<string, unknown>);
		}

		// 其他情况返回空对象
		return {};
	}

	/**
	 * 解析字符串参数
	 * @private
	 * @param parametersStr 参数字符串
	 * @returns 解析后的参数对象
	 */
	private parseStringParameters(parametersStr: string): Record<string, unknown> {
		const trimmed = parametersStr.trim();

		// 空字符串返回空对象
		if (!trimmed) {
			return {};
		}

		// 尝试解析JSON
		if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
			try {
				const parsed = JSON.parse(trimmed);
				if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
					return parsed;
				}
			} catch {
				// JSON解析失败，继续其他处理
			}
		}

		// 尝试解析键值对格式 (key=value, key2=value2)
		return this.parseKeyValuePairs(trimmed);
	}

	/**
	 * 解析键值对格式的字符串
	 * @private
	 * @param str 键值对字符串
	 * @returns 解析后的对象
	 */
	private parseKeyValuePairs(str: string): Record<string, unknown> {
		const result: Record<string, unknown> = {};

		// 简单的键值对解析 (key=value, key2=value2)
		const pairs = str.split(',');

		for (const pair of pairs) {
			const trimmedPair = pair.trim();
			const eqIndex = trimmedPair.indexOf('=');

			if (eqIndex > 0) {
				const key = trimmedPair.substring(0, eqIndex).trim();
				const value = trimmedPair.substring(eqIndex + 1).trim();

				if (key) {
					result[key] = this.typeConverter.normalizeValue(value);
				}
			}
		}

		return result;
	}

	/**
	 * 规范化对象参数
	 * @private
	 * @param parameters 参数对象
	 * @returns 规范化后的参数对象
	 */
	private normalizeObjectParameters(parameters: Record<string, unknown>): Record<string, unknown> {
		const normalized: Record<string, unknown> = {};

		for (const [key, value] of Object.entries(parameters)) {
			// 跳过空键
			if (!key || key.trim() === '') {
				continue;
			}

			const normalizedKey = key.trim();
			normalized[normalizedKey] = this.typeConverter.normalizeValue(value);
		}

		return normalized;
	}

	/**
	 * 验证参数
	 * @param parameters 参数对象
	 * @param methodInfo 方法信息
	 * @returns 验证结果
	 */
	validateParameters(
		parameters: Record<string, unknown>,
		methodInfo: InstanceMethodInfo
	): { valid: boolean; errors: string[] } {
		const errors: string[] = [];

		try {
			// 解析输入schema
			const schema = JSON.parse(methodInfo.inputJsonSchema);

			// 检查必需参数
			if (schema.required && Array.isArray(schema.required)) {
				for (const requiredParam of schema.required) {
					if (!(requiredParam in parameters)) {
						const paramSchema = schema.properties?.[requiredParam];
						const paramType = paramSchema?.type || 'unknown';
						const paramDescription = paramSchema?.description || '';

						errors.push(
							`Missing required parameter '${requiredParam}' (type: ${paramType}). ${paramDescription ? `Description: ${paramDescription}. ` : ''}Please provide this parameter.`
						);
					}
				}
			}

			// 检查参数类型和未知参数
			if (schema.properties) {
				for (const [paramName, paramValue] of Object.entries(parameters)) {
					const paramSchema = schema.properties[paramName];

					if (paramSchema && paramSchema.type) {
						if (!this.typeConverter.validateType(paramValue, paramSchema.type)) {
							const actualType = this.typeConverter.getTypeDescription(paramValue);
							errors.push(
								`Parameter '${paramName}' has invalid type. Expected: ${paramSchema.type}, got: ${actualType}`
							);
						}
					} else {
						// 未知参数
						errors.push(
							`Unknown parameter '${paramName}'. This parameter is not defined in the method signature.`
						);
					}
				}
			}

		} catch (error) {
			errors.push(`Schema validation error: ${error instanceof Error ? error.message : String(error)}`);
		}

		return {
			valid: errors.length === 0,
			errors
		};
	}

	/**
	 * 验证未知参数（不检查类型，只检查参数是否在schema中定义）
	 * @param parameters 参数对象
	 * @param methodInfo 方法信息
	 * @returns 验证结果
	 */
	validateUnknownParameters(
		parameters: Record<string, unknown>,
		methodInfo: InstanceMethodInfo
	): { valid: boolean; errors: string[] } {
		const errors: string[] = [];

		try {
			// 解析输入schema
			const schema = JSON.parse(methodInfo.inputJsonSchema);

			// 只检查未知参数
			if (schema.properties) {
				for (const [paramName] of Object.entries(parameters)) {
					const paramSchema = schema.properties[paramName];

					if (!paramSchema) {
						// 未知参数
						errors.push(
							`Unknown parameter '${paramName}'. This parameter is not defined in the method signature.`
						);
					}
				}
			}

		} catch (error) {
			errors.push(`Failed to validate parameters: ${error instanceof Error ? error.message : String(error)}`);
		}

		return {
			valid: errors.length === 0,
			errors
		};
	}

	/**
	 * 处理参数转换
	 * @param parameters 原始参数
	 * @param methodInfo 方法信息
	 * @returns 转换结果
	 */
	processParameters(
		parameters: Record<string, unknown> | string | undefined,
		methodInfo: InstanceMethodInfo
	): ParameterConversionResult {
		// 1. 规范化参数
		const normalizedParams = this.normalizeParameters(parameters);

		// 2. 类型转换
		const conversionResult = this.typeConverter.convertParameters(normalizedParams, methodInfo);

		if (!conversionResult.success) {
			return conversionResult;
		}

		// 3. 验证参数
		const validationResult = this.validateParameters(conversionResult.convertedParameters!, methodInfo);

		if (!validationResult.valid) {
			return {
				success: false,
				error: validationResult.errors.join('; ')
			};
		}

		return conversionResult;
	}

	/**
	 * 检查是否为零参数方法
	 * @param methodInfo 方法信息
	 * @returns 是否为零参数方法
	 */
	isZeroParameterMethod(methodInfo: InstanceMethodInfo): boolean {
		try {
			const schema = JSON.parse(methodInfo.inputJsonSchema);

			// 检查是否有properties且为空，或者required数组为空
			const hasNoProperties = !schema.properties || Object.keys(schema.properties).length === 0;
			const hasNoRequired = !schema.required || schema.required.length === 0;

			return hasNoProperties && hasNoRequired;
		} catch {
			return false;
		}
	}

	/**
	 * 验证零参数方法的调用
	 * @param parameters 传入的参数
	 * @param methodName 方法名
	 * @returns 验证结果
	 */
	validateZeroParameterCall(
		parameters: Record<string, unknown> | string | undefined,
		methodName: string
	): { valid: boolean; error?: string } {
		// 规范化参数
		const normalizedParams = this.normalizeParameters(parameters);

		// 检查是否有参数
		const hasParameters = Object.keys(normalizedParams).length > 0;

		if (hasParameters) {
			const paramList = Object.keys(normalizedParams).map(key => `"${key}"`).join(', ');
			return {
				valid: false,
				error: `Method '${methodName}' accepts no parameters, but received: {${paramList}}`
			};
		}

		return { valid: true };
	}

	/**
	 * 获取参数摘要信息
	 * @param parameters 参数对象
	 * @returns 参数摘要
	 */
	getParametersSummary(parameters: Record<string, unknown>): string {
		const keys = Object.keys(parameters);

		if (keys.length === 0) {
			return 'no parameters';
		}

		if (keys.length === 1) {
			return `parameter '${keys[0]}'`;
		}

		return `${keys.length} parameters: ${keys.map(k => `'${k}'`).join(', ')}`;
	}

	/**
	 * 清理参数对象（移除空值和无效键）
	 * @param parameters 原始参数
	 * @returns 清理后的参数
	 */
	cleanParameters(parameters: Record<string, unknown>): Record<string, unknown> {
		const cleaned: Record<string, unknown> = {};

		for (const [key, value] of Object.entries(parameters)) {
			// 跳过空键
			if (!key || key.trim() === '') {
				continue;
			}

			// 保留所有值，包括 undefined 和 null
			// undefined 值对于可选参数很重要，可以触发默认值
			cleaned[key.trim()] = value;
		}

		return cleaned;
	}

	/**
	 * 获取单参数名称
	 * @param methodInfo 方法信息
	 * @returns 单参数名称，如果不是单参数方法则返回null
	 */
	getSingleParameterName(methodInfo: InstanceMethodInfo): string | null {
		try {
			const schema = JSON.parse(methodInfo.inputJsonSchema);
			if (schema && schema.type === 'object' && schema.properties) {
				const propertyNames = Object.keys(schema.properties);
				return propertyNames.length === 1 ? propertyNames[0] : null;
			}
		} catch {
			// Schema解析失败
		}
		return null;
	}

	/**
	 * 获取方法的所有参数名
	 * @param methodInfo 方法信息
	 * @returns 参数名数组
	 */
	getParameterNames(methodInfo: InstanceMethodInfo): string[] {
		try {
			const schema = JSON.parse(methodInfo.inputJsonSchema);
			if (schema && schema.type === 'object' && schema.properties) {
				return Object.keys(schema.properties);
			}
		} catch {
			// 如果解析失败，返回空数组
		}
		return [];
	}

	/**
	 * 获取方法的必需参数名
	 * @param methodInfo 方法信息
	 * @returns 必需参数名数组
	 */
	getRequiredParameterNames(methodInfo: InstanceMethodInfo): string[] {
		try {
			const schema = JSON.parse(methodInfo.inputJsonSchema);
			if (schema && schema.required && Array.isArray(schema.required)) {
				return schema.required;
			}
		} catch {
			// 如果解析失败，返回空数组
		}
		return [];
	}

	/**
	 * 还原 undefined 值
	 * @private
	 */
	private restoreUndefinedValues(array: unknown[]): unknown[] {
		return array.map(item => {
			if (item === '__UNDEFINED__') {
				return undefined;
			}
			return item;
		});
	}

	/**
	 * 规范化参数（高级版本，支持方法签名检测）
	 * @param parameters 参数字符串
	 * @param methodInfo 方法信息
	 * @param methodName 方法名
	 * @param signatureInfo 方法签名信息
	 * @returns 规范化结果
	 */
	normalizeParametersAdvanced(
		parameters: string,
		methodInfo: InstanceMethodInfo,
		methodName: string,
		signatureInfo: MethodSignatureInfo
	): { success: boolean; parameters?: Record<string, unknown> | unknown; error?: string; isDirect?: boolean } {

		const singleParamName = this.getSingleParameterName(methodInfo);
		const isZeroParam = this.isZeroParameterMethod(methodInfo);

		// 处理零参数方法
		if (isZeroParam) {
			return this.handleZeroParameterMethod(parameters, methodName);
		}

		// 使用JsonUtil进行robust JSON解析，支持常见的JSON格式修复
		const parseResult = JsonUtil.parseWithRepair(parameters);
		let parsed: unknown;
		const jsonParseSucceeded = parseResult.success;

		if (jsonParseSucceeded) {
			parsed = parseResult.value;
		}

		// Handle object parameters (standard JSON object format)
		if (jsonParseSucceeded && typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {

			return this.handleObjectParameters(parsed as Record<string, unknown>, singleParamName, signatureInfo, methodInfo);
		}

		// Handle array parameters (from function call syntax like "createEntity(MyEntity, Cube)")
		if (jsonParseSucceeded && Array.isArray(parsed)) {

			// 还原 undefined 值
			const restoredArray = this.restoreUndefinedValues(parsed);
			return this.handleArrayParameters(restoredArray, methodInfo, methodName, signatureInfo);
		}

		// 处理非对象参数（单参数直接值）
		if (singleParamName) {
			return this.handleDirectParameterValue(parsed, singleParamName, signatureInfo, jsonParseSucceeded, parameters, methodInfo);
		}

		// 处理多参数直接调用（新增功能）
		// 如果不是单参数方法且是直接模式，尝试解析为多参数直接调用
		// 条件：1) 不是单参数方法 2) 是直接模式 3) JSON解析失败或解析结果不是有效对象
		const isValidJsonObject = jsonParseSucceeded && typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
		if (!singleParamName && signatureInfo.pattern === MethodParameterPattern.DIRECT && !isValidJsonObject) {
			return this.handleMultiParameterDirectCall(parameters, methodInfo, methodName);
		}
		// 不是单参数方法且JSON解析失败
		return {
			success: false,
			error: `Invalid JSON parameters: ${parameters}. Parameters must be a valid JSON object. For multi-parameter methods, please provide a valid JSON object (e.g., '{"param1": "value1", "param2": 123}'). For single-parameter methods, you can provide the value directly or as a JSON object.`
		};
	}

	/**
	 * 处理零参数方法
	 * @private
	 */
	private handleZeroParameterMethod(parameters: string, methodName: string): { success: boolean; parameters?: Record<string, unknown>; error?: string; isDirect?: boolean } {
		// 对于零参数方法，空字符串、空对象或undefined都应该被接受
		if (parameters === '' || parameters === '{}' || !parameters) {
			return { success: true, parameters: {}, isDirect: false };
		}

		// 尝试解析参数，如果不是空对象则报错
		try {
			const parsed = JSON.parse(parameters);

			// 处理数组格式：[{}] 对于零参数方法
			if (Array.isArray(parsed) && parsed.length === 1) {
				const singleParam = parsed[0];
				if (typeof singleParam === 'object' && singleParam !== null && !Array.isArray(singleParam)) {
					const keys = Object.keys(singleParam);
					if (keys.length === 0) {
						// 零参数方法接收 [{}] 格式，视为有效调用
						return { success: true, parameters: {}, isDirect: false };
					}
				}
			}

			// 处理对象格式：{}
			if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
				const keys = Object.keys(parsed);
				if (keys.length === 0) {
					// 空对象，正确
					return { success: true, parameters: {}, isDirect: false };
				} else {
					// 非空对象，对于零参数方法这是错误的
					return {
						success: false,
						error: `Method '${methodName}' accepts no parameters, but received: ${JSON.stringify(parsed)}`
					};
				}
			}
		} catch {
			// JSON解析失败，对于零参数方法，空字符串应该被接受
			if (parameters === '') {
				return { success: true, parameters: {}, isDirect: false };
			}
		}

		return {
			success: false,
			error: `Method '${methodName}' accepts no parameters. Please provide an empty object {} or no parameters.`
		};
	}

	/**
	 * 处理对象参数
	 * @private
	 */
	private handleObjectParameters(
		parsed: Record<string, unknown>,
		singleParamName: string | null,
		signatureInfo: MethodSignatureInfo,
		methodInfo: InstanceMethodInfo
	): { success: boolean; parameters?: Record<string, unknown> | unknown; error?: string; isDirect?: boolean } {
		// 如果是单参数方法，需要检查这个对象是否是正确的参数格式
		if (singleParamName) {
			// 检查对象是否包含单参数的键
			const keys = Object.keys(parsed);
			if (keys.length === 1 && keys[0] === singleParamName) {
				// 这是正确的单参数JSON格式，如 {"color": "#ff0000"}
				if (signatureInfo.pattern === MethodParameterPattern.DIRECT) {
					// 直接参数模式：返回参数值本身
					return { success: true, parameters: parsed[singleParamName], isDirect: true };
				} else {
					// 包装器模式：返回包装对象
					return { success: true, parameters: parsed, isDirect: false };
				}
			} else {
				// 这是一个复杂对象，应该作为单参数的值
				if (signatureInfo.pattern === MethodParameterPattern.DIRECT) {
					// 直接参数模式：直接传递对象
					return { success: true, parameters: parsed, isDirect: true };
				} else {
					// 包装器模式：包装为参数对象
					return {
						success: true,
						parameters: { [singleParamName]: parsed as Record<string, unknown> },
						isDirect: false
					};
				}
			}
		} else {
			// 多参数方法，根据检测到的模式决定如何处理
			const parameterNames = this.getParameterNames(methodInfo);
			const requiredParams = this.getRequiredParameterNames(methodInfo);

			// 验证参数：检查是否有未知参数（只对对象参数进行验证）
			const validationResult = this.validateUnknownParameters(parsed, methodInfo);
			if (!validationResult.valid) {
				return {
					success: false,
					error: validationResult.errors.join('; ')
				};
			}

			// 检查对象是否包含所有必需参数
			const hasAllRequired = requiredParams.every(paramName => paramName in parsed);

			if (hasAllRequired) {
				// 可以展开：创建完整的参数对象，包含提供的参数和缺失的可选参数
				const expandedParams: Record<string, unknown> = {};
				for (const paramName of parameterNames) {
					if (paramName in parsed) {
						expandedParams[paramName] = parsed[paramName];
					}
					// 对于缺失的可选参数，不设置值，让 JavaScript 使用默认值
				}

				if (signatureInfo.pattern === MethodParameterPattern.DIRECT) {
					// 直接参数模式：返回展开的参数
					const result = { success: true, parameters: expandedParams, isDirect: true };
					return result;
				} else {
					// 包装器模式：也返回展开的参数，但标记为非直接模式
					// 这样可以让后续的处理逻辑知道这是展开的参数
					const result = { success: true, parameters: expandedParams, isDirect: false };
					return result;
				}
			} else {
				// 不能展开：返回解析的对象，用于后续参数展开
				if (signatureInfo.pattern === MethodParameterPattern.DIRECT) {
					const result = { success: true, parameters: parsed, isDirect: true };
					return result;
				} else {
					// 包装器模式：返回解析的对象作为单一参数
					const result = { success: true, parameters: parsed, isDirect: false };
					return result;
				}
			}
		}
	}

	/**
	 * Handle array parameters from function call syntax
	 * @private
	 */
	private handleArrayParameters(
		parsedArray: unknown[],
		methodInfo: InstanceMethodInfo,
		methodName: string,
		signatureInfo: MethodSignatureInfo
	): { success: boolean; parameters?: Record<string, unknown> | unknown; error?: string; isDirect?: boolean } {
		try {
			// Get parameter names for the method
			const parameterNames = this.getParameterNames(methodInfo);

			// 特殊处理：零参数方法接收 [{}] 的情况
			if (parameterNames.length === 0 && parsedArray.length === 1) {
				const singleParam = parsedArray[0];
				if (typeof singleParam === 'object' && singleParam !== null && !Array.isArray(singleParam)) {
					const keys = Object.keys(singleParam);
					if (keys.length === 0) {
						// 零参数方法接收空对象，视为有效调用
						return { success: true, parameters: {}, isDirect: false };
					}
				}
			}

			// 🚀 处理多参数方法的对象参数展开
			const objectExpansionResult = this.tryExpandObjectParametersForMultiParamMethod(
				parsedArray,
				parameterNames,
				signatureInfo,
				methodInfo
			);
			if (objectExpansionResult) {
				return objectExpansionResult;
			}

			// For single parameter methods, check parameter type for special handling
			if (parameterNames.length === 1) {
				const paramName = parameterNames[0];
				const isStringParameter = this.isStringParameterMethod(paramName, methodInfo);
				const isArrayParameter = this.isArrayParameterMethod(paramName, methodInfo);

				let paramValue: unknown;

				// 如果是字符串参数且数组包含多个元素，将它们重新组合为逗号分隔的字符串
				if (isStringParameter && parsedArray.length > 1) {
					paramValue = parsedArray.join(',');
				} else if (isArrayParameter) {
					// 如果是数组参数，直接使用整个数组
					paramValue = parsedArray;
				} else {
					// 否则使用第一个元素（原有逻辑）
					paramValue = parsedArray.length > 0 ? parsedArray[0] : undefined;
				}

				if (signatureInfo.pattern === MethodParameterPattern.DIRECT) {
					return {
						success: true,
						parameters: paramValue,
						isDirect: true
					};
				} else {
					return {
						success: true,
						parameters: { [paramName]: paramValue },
						isDirect: false
					};
				}
			}

			// For multi-parameter methods, validate parameter count
			const requiredParams = this.getRequiredParameterNames(methodInfo);
			if (parsedArray.length < requiredParams.length) {
				return {
					success: false,
					error: `Method '${methodName}' requires at least ${requiredParams.length} parameters but received ${parsedArray.length}. Required parameters: ${requiredParams.join(', ')}`
				};
			}

			if (parsedArray.length > parameterNames.length) {
				return {
					success: false,
					error: `Method '${methodName}' accepts at most ${parameterNames.length} parameters but received ${parsedArray.length}. Expected parameters: ${parameterNames.join(', ')}`
				};
			}

			// Build parameter object
			const parameterObject: Record<string, unknown> = {};
			for (let i = 0; i < parsedArray.length; i++) {
				parameterObject[parameterNames[i]] = parsedArray[i];
			}

			return {
				success: true,
				parameters: parameterObject,
				isDirect: true
			};
		} catch (error) {
			return {
				success: false,
				error: `Failed to handle array parameters: ${error instanceof Error ? error.message : String(error)}`
			};
		}
	}

	/**
	 * 处理多参数直接调用（如：obj_1, 2）
	 * @private
	 */
	private handleMultiParameterDirectCall(
		parameters: string,
		methodInfo: InstanceMethodInfo,
		methodName: string
	): { success: boolean; parameters?: Record<string, unknown>; error?: string; isDirect?: boolean } {
		try {
			// 获取方法的参数名列表
			const parameterNames = this.getParameterNames(methodInfo);

			if (parameterNames.length === 0) {
				return {
					success: false,
					error: `Method '${methodName}' has no parameters but received: ${parameters}`
				};
			}

			// 解析逗号分隔的参数值
			const paramValues = this.parseDirectParameterValues(parameters);

			// 特殊处理：如果没有参数且所有参数都是可选的，标记为无参数调用
			const requiredParams = this.getRequiredParameterNames(methodInfo);
			if (paramValues.length === 0 && requiredParams.length === 0) {
				return {
					success: true,
					parameters: { [NO_PARAMETER_CALL]: true },
					isDirect: true
				};
			}

			if (paramValues.length < requiredParams.length) {
				return {
					success: false,
					error: `Method '${methodName}' requires at least ${requiredParams.length} parameters but received ${paramValues.length}. Required parameters: ${requiredParams.join(', ')}`
				};
			}

			if (paramValues.length > parameterNames.length) {
				return {
					success: false,
					error: `Method '${methodName}' accepts at most ${parameterNames.length} parameters but received ${paramValues.length}. Expected parameters: ${parameterNames.join(', ')}`
				};
			}

			// 构建参数对象
			const parameterObject: Record<string, unknown> = {};
			for (let i = 0; i < parameterNames.length; i++) {
				parameterObject[parameterNames[i]] = paramValues[i];
			}

			return {
				success: true,
				parameters: parameterObject,
				isDirect: true
			};
		} catch (error) {
			return {
				success: false,
				error: `Failed to parse multi-parameter direct call: ${error instanceof Error ? error.message : String(error)}`
			};
		}
	}

	/**
	 * 解析直接参数值（逗号分隔）
	 * @private
	 */
	private parseDirectParameterValues(parameters: string): unknown[] {
		// 简单的逗号分割，支持基本的引号处理
		const values: unknown[] = [];
		const parts = this.splitParameterString(parameters);

		for (const part of parts) {
			const trimmed = part.trim();
			if (trimmed === '') {
				continue;
			}

			// 尝试解析每个参数值
			try {
				// 尝试JSON解析（处理数字、布尔值、字符串等）
				const parsed = JSON.parse(trimmed);
				values.push(parsed);
			} catch {
				// 如果JSON解析失败，检查是否是被引号包围的字符串
				if ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
					(trimmed.startsWith("'") && trimmed.endsWith("'"))) {
					// 去除外层引号
					values.push(trimmed.slice(1, -1));
				} else {
					// 作为原始字符串处理
					values.push(trimmed);
				}
			}
		}

		return values;
	}

	/**
	 * 分割参数字符串，考虑引号内的逗号
	 * @private
	 */
	private splitParameterString(parameters: string): string[] {
		const parts: string[] = [];
		let current = '';
		let inQuotes = false;
		let quoteChar = '';

		for (let i = 0; i < parameters.length; i++) {
			const char = parameters[i];

			if (!inQuotes && (char === '"' || char === "'")) {
				inQuotes = true;
				quoteChar = char;
				current += char;
			} else if (inQuotes && char === quoteChar) {
				inQuotes = false;
				quoteChar = '';
				current += char;
			} else if (!inQuotes && char === ',') {
				parts.push(current);
				current = '';
			} else {
				current += char;
			}
		}

		if (current.trim() !== '') {
			parts.push(current);
		}

		return parts;
	}

	/**
	 * 处理直接参数值（非对象）
	 * @private
	 */
	private handleDirectParameterValue(
		parsed: unknown,
		singleParamName: string,
		signatureInfo: MethodSignatureInfo,
		jsonParseSucceeded: boolean,
		parameters: string,
		methodInfo?: InstanceMethodInfo
	): { success: boolean; parameters?: Record<string, unknown> | unknown; error?: string; isDirect?: boolean } {
		try {
			// 特殊处理：检查是否是无参数调用且参数有默认值
			if (parameters === '' && methodInfo) {
				const requiredParams = this.getRequiredParameterNames(methodInfo);
				if (requiredParams.length === 0) {
					// 单参数方法且参数是可选的，标记为无参数调用
					return {
						success: true,
						parameters: { [NO_PARAMETER_CALL]: true },
						isDirect: true
					};
				}
			}

			let paramValue: unknown;

			// 对于单参数字符串方法，需要特殊处理逗号分隔的输入
			// 检查是否是字符串类型的单参数方法
			const isStringParameter = this.isStringParameterMethod(singleParamName, methodInfo);

			// If JSON parsing succeeded, check if we need special handling for string parameters
			if (jsonParseSucceeded) {
				// 如果是字符串参数且解析结果是数组，说明可能是逗号分隔的字符串被错误解析
				if (isStringParameter && Array.isArray(parsed)) {
					// 将数组重新组合为逗号分隔的字符串
					paramValue = parsed.join(',');
				} else {
					paramValue = parsed;
				}
			} else {
				// If JSON parsing failed, try to handle as raw string or other value
				const trimmed = parameters.trim();
				if ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
					(trimmed.startsWith("'") && trimmed.endsWith("'"))) {
					// Remove outer quotes
					paramValue = trimmed.slice(1, -1);
				} else {
					// 对于字符串参数，直接使用原始输入作为字符串值
					// 这确保了逗号分隔的输入被当作完整的字符串处理
					paramValue = parameters;
				}
			}

			if (signatureInfo.pattern === MethodParameterPattern.DIRECT) {
				// Direct parameter mode: pass value directly
				return {
					success: true,
					parameters: paramValue,
					isDirect: true
				};
			} else {
				// Wrapper mode: wrap as parameter object
				return {
					success: true,
					parameters: { [singleParamName]: paramValue },
					isDirect: false
				};
			}
		} catch (error) {
			return {
				success: false,
				error: `Failed to normalize single parameter: ${error instanceof Error ? error.message : String(error)}`
			};
		}
	}

	/**
	 * 检查单参数方法是否是字符串类型
	 * @private
	 */
	private isStringParameterMethod(singleParamName: string, methodInfo?: InstanceMethodInfo): boolean {
		if (!methodInfo) {
			// 如果没有方法信息，默认认为是字符串类型
			return true;
		}

		try {
			// 解析方法的输入 Schema 以获取参数类型
			const schema = JSON.parse(methodInfo.inputJsonSchema);
			if (schema.properties && schema.properties[singleParamName]) {
				const paramSchema = schema.properties[singleParamName];
				// 只有明确定义为 string 类型的参数才返回 true
				// 数组类型 (array) 应该返回 false
				return paramSchema.type === 'string';
			}
		} catch {
			// 如果解析失败，默认认为是字符串类型
		}

		// 默认返回 true，因为大多数单参数方法都是字符串类型
		return true;
	}

	/**
	 * 检查单参数方法是否是数组类型
	 * @private
	 */
	private isArrayParameterMethod(singleParamName: string, methodInfo?: InstanceMethodInfo): boolean {
		if (!methodInfo) {
			return false;
		}

		try {
			// 解析方法的输入 Schema 以获取参数类型
			const schema = JSON.parse(methodInfo.inputJsonSchema);
			if (schema.properties && schema.properties[singleParamName]) {
				const paramSchema = schema.properties[singleParamName];
				// 检查是否是数组类型
				return paramSchema.type === 'array';
			}
		} catch {
		}

		return false;
	}

	/**
	 * 尝试为多参数方法展开对象参数
	 *
	 * 当满足以下条件时，将单个对象参数展开为多个独立参数：
	 * - 数组只包含一个元素
	 * - 该元素是非空对象（非数组）
	 * - 方法需要多个参数
	 * - 方法使用直接模式（DIRECT）
	 * - 对象包含所有必需的参数
	 *
	 * @param parsedArray - 解析后的参数数组
	 * @param parameterNames - 方法参数名列表
	 * @param signatureInfo - 方法签名信息
	 * @param methodInfo - 方法信息
	 * @returns 如果成功展开则返回结果对象，否则返回 null
	 * @private
	 */
	private tryExpandObjectParametersForMultiParamMethod(
		parsedArray: unknown[],
		parameterNames: string[],
		signatureInfo: MethodSignatureInfo,
		methodInfo: InstanceMethodInfo
	): { success: boolean; parameters: Record<string, unknown>; isDirect: boolean } | null {
		// 早期返回：检查基本条件
		const isValid = this.isValidForObjectExpansion(parsedArray, parameterNames, signatureInfo);
		if (!isValid) {
			return null;
		}

		const objectParam = parsedArray[0] as Record<string, unknown>;

		// 早期返回：检查对象是否包含所有必需的参数
		const hasAllRequired = this.hasAllRequiredParameters(objectParam, methodInfo);
		if (!hasAllRequired) {
			return null;
		}

		// 展开对象参数
		const result = this.expandObjectToParameters(objectParam, parameterNames);
		return result;
	}

	/**
	 * 检查是否满足对象参数展开的基本条件
	 * @param parsedArray - 解析后的参数数组
	 * @param parameterNames - 方法参数名列表
	 * @param signatureInfo - 方法签名信息
	 * @returns 是否满足展开条件
	 * @private
	 */
	private isValidForObjectExpansion(
		parsedArray: unknown[],
		parameterNames: string[],
		signatureInfo: MethodSignatureInfo
	): boolean {
		const isValid = (
			parsedArray.length === 1 &&
			typeof parsedArray[0] === 'object' &&
			parsedArray[0] !== null &&
			!Array.isArray(parsedArray[0]) &&
			parameterNames.length >= 1 && // 支持单一参数的对象展开
			// 支持 DIRECT 和 WRAPPER 模式的对象参数展开
			(signatureInfo.pattern === MethodParameterPattern.DIRECT ||
				signatureInfo.pattern === MethodParameterPattern.WRAPPER)
		);

		return isValid;
	}

	/**
	 * 检查对象是否包含所有必需的参数
	 * @param objectParam - 对象参数
	 * @param methodInfo - 方法信息
	 * @returns 是否包含所有必需参数
	 * @private
	 */
	private hasAllRequiredParameters(
		objectParam: Record<string, unknown>,
		methodInfo: InstanceMethodInfo
	): boolean {
		const requiredParams = this.getRequiredParameterNames(methodInfo);
		return requiredParams.every(paramName => paramName in objectParam);
	}

	/**
	 * 将对象展开为参数对象
	 * @param objectParam - 源对象参数
	 * @param parameterNames - 方法参数名列表
	 * @returns 展开后的参数结果
	 * @private
	 */
	private expandObjectToParameters(
		objectParam: Record<string, unknown>,
		parameterNames: string[]
	): { success: boolean; parameters: Record<string, unknown>; isDirect: boolean } {
		const parameterObject: Record<string, unknown> = {};

		for (const paramName of parameterNames) {
			// 显式设置参数值，如果不存在则设置为 undefined
			// 这确保了所有参数都在对象中，包括缺失的可选参数
			if (paramName in objectParam) {
				parameterObject[paramName] = objectParam[paramName];
			} else {
				parameterObject[paramName] = undefined;
			}
		}

		return {
			success: true,
			parameters: parameterObject,
			isDirect: true
		};
	}
}
