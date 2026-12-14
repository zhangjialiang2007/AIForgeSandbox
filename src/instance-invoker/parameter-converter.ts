import {
	ParameterConversionResult,
	ParameterConverterOptions,
	JsonSchemaProperty,
	JsonSchema
} from './types';

import { InstanceMethodInfo } from './types';

/**
 * Parameter Converter for converting string parameters to actual types
 * 参数转换器，用于将字符串参数转换为实际类型
 */
export class ParameterConverter {
	private options: ParameterConverterOptions;

	constructor(options: ParameterConverterOptions = {}) {
		this.options = {
			strictMode: true,
			allowExtraParameters: false,
			arraySeparator: ',',
			...options
		};
	}

	/**
	 * 转换参数从字符串到实际类型
	 * @param stringParameters 字符串参数对象
	 * @param methodInfo 方法信息
	 * @returns 转换结果
	 */
	convertParameters(
		stringParameters: Record<string, string> | Record<string, unknown>,
		methodInfo: InstanceMethodInfo
	): ParameterConversionResult {
		// 如果参数已经是对象类型（非字符串），直接返回
		if (this.isAlreadyConverted(stringParameters)) {
			return {
				success: true,
				convertedParameters: stringParameters as Record<string, unknown>
			};
		}

		// 解析方法的输入 Schema 以获取参数定义
		const schema = JSON.parse(methodInfo.inputJsonSchema) as JsonSchema;
		const convertedParams: Record<string, unknown> = {};

		// 转换每个参数
		for (const [paramName, paramValue] of Object.entries(stringParameters)) {
			const paramSchema = schema.properties?.[paramName];

			if (!paramSchema && !this.options.allowExtraParameters) {
				const availableParams = Object.keys(schema.properties || {});
				return {
					success: false,
					error: `Unknown parameter '${paramName}'. Available parameters: [${availableParams.join(', ')}]. Please remove this parameter or check the parameter name for typos.`
				};
			}

			if (paramSchema) {
				// 如果参数值是字符串，进行转换；否则直接使用
				if (typeof paramValue === 'string') {
					const conversionResult = this.convertSingleParameter(
						paramValue,
						paramSchema,
						paramName
					);

					if (!conversionResult.success) {
						const paramDescription = paramSchema.description ? ` (${paramSchema.description})` : '';
						const paramType = paramSchema.type || 'unknown';
						return {
							success: false,
							error: `Parameter '${paramName}' (type: ${paramType})${paramDescription}: ${conversionResult.error}`
						};
					}

					convertedParams[paramName] = conversionResult.value;
				} else {
					// 非字符串值直接使用（已经是正确类型）
					convertedParams[paramName] = paramValue;
				}
			} else if (this.options.allowExtraParameters) {
				// 如果允许额外参数，尝试智能转换（仅对字符串）
				if (typeof paramValue === 'string') {
					convertedParams[paramName] = this.smartConvert(paramValue);
				} else {
					convertedParams[paramName] = paramValue;
				}
			}
		}

		// 检查必需参数（只有在不允许额外参数时才严格检查）
		if (!this.options.allowExtraParameters && schema.required && Array.isArray(schema.required)) {
			for (const requiredParam of schema.required) {
				if (!(requiredParam in convertedParams)) {
					const paramSchema = schema.properties?.[requiredParam];
					const paramType = paramSchema?.type || 'unknown';
					const paramDescription = paramSchema?.description || '';

					let typeInfo = `type: ${paramType}`;
					if (paramSchema?.enum) {
						typeInfo += `, allowed values: [${paramSchema.enum.map(v => `"${v}"`).join(', ')}]`;
					}

					return {
						success: false,
						error: `Missing required parameter '${requiredParam}' (${typeInfo}). ${paramDescription ? `Description: ${paramDescription}. ` : ''}Please provide this parameter in your request.`
					};
				}
			}
		}

		return {
			success: true,
			convertedParameters: convertedParams
		};
	}

	/**
	 * 检查参数是否已经被转换过
	 * @private
	 */
	private isAlreadyConverted(parameters: Record<string, string> | Record<string, unknown>): boolean {
		// 更智能的检测：如果所有值都是字符串，则需要转换
		// 如果有混合类型，则需要逐个检查和转换
		// 只有当所有值都是非字符串类型（且不是null/undefined）时，才认为已完全转换
		const values = Object.values(parameters);
		const stringCount = values.filter(value => typeof value === 'string').length;

		// 如果所有值都是字符串，明确需要转换
		if (stringCount === values.length) {
			return false;
		}

		// 如果有混合类型，需要转换（因为字符串部分需要转换）
		if (stringCount > 0) {
			return false;
		}

		// 如果没有字符串值，认为已转换（但允许null和undefined）
		return true;
	}

	/**
	 * 转换单个参数
	 * @private
	 */
	private convertSingleParameter(
		value: string,
		schema: JsonSchemaProperty,
		paramName: string
	): { success: boolean; value?: unknown; error?: string } {
		// 处理 null 和 undefined
		if (value === 'null' || value === 'NULL') {
			return { success: true, value: null };
		}
		if (value === 'undefined' || value === 'UNDEFINED') {
			return { success: true, value: undefined };
		}

		// 处理枚举类型
		if (schema.enum && Array.isArray(schema.enum)) {
			if (schema.enum.includes(value)) {
				return { success: true, value: value };
			} else {
				return {
					success: false,
					error: `Invalid value '${value}' for parameter '${paramName}'. Expected one of: [${schema.enum.map(v => `"${v}"`).join(', ')}]. Please use one of the allowed values.`
				};
			}
		}

		// 处理 $ref 类型（typedef 引用）
		if (schema.$ref) {
			// $ref 指向的是一个 typedef 定义，应该作为对象处理
			return this.convertToObject(value, schema);
		}

		// 处理联合类型 (anyOf)
		if (schema.anyOf && Array.isArray(schema.anyOf)) {
			const errors: string[] = [];
			for (const subSchema of schema.anyOf) {
				const result = this.convertSingleParameter(value, subSchema, paramName);
				if (result.success) {
					return result;
				}
				if (result.error) {
					errors.push(result.error);
				}
			}
			const allowedTypes = schema.anyOf.map(s => s.type || 'unknown').join(' | ');
			return {
				success: false,
				error: `Invalid value '${value}' for parameter '${paramName}'. Expected one of types: ${allowedTypes}. Conversion attempts failed: ${errors.join('; ')}`
			};
		}

		// 根据类型转换
		switch (schema.type) {
			case 'string':
				return { success: true, value: value };

			case 'number':
				return this.convertToNumber(value);

			case 'boolean':
				return this.convertToBoolean(value);

			case 'array':
				return this.convertToArray(value, schema.items);

			case 'object':
				return this.convertToObject(value, schema);

			default:
				// 对于未知类型，尝试智能转换
				return { success: true, value: this.smartConvert(value) };
		}
	}

	/**
	 * 转换为数字
	 * @private
	 */
	private convertToNumber(value: string): { success: boolean; value?: number; error?: string } {
		const trimmed = value.trim();

		if (trimmed === '') {
			return {
				success: false,
				error: 'Empty string cannot be converted to number. Please provide a valid number (e.g., "123", "45.67", "-10").'
			};
		}

		const num = Number(trimmed);
		if (isNaN(num)) {
			return {
				success: false,
				error: `'${value}' is not a valid number. Please provide a valid number format (e.g., "123", "45.67", "-10", "0").`
			};
		}

		return { success: true, value: num };
	}

	/**
	 * 转换为布尔值
	 * @private
	 */
	private convertToBoolean(value: string): { success: boolean; value?: boolean; error?: string } {
		const trimmed = value.trim().toLowerCase();

		if (trimmed === 'true' || trimmed === '1' || trimmed === 'yes' || trimmed === 'on') {
			return { success: true, value: true };
		}

		if (trimmed === 'false' || trimmed === '0' || trimmed === 'no' || trimmed === 'off') {
			return { success: true, value: false };
		}

		return {
			success: false,
			error: `'${value}' is not a valid boolean value. Please use one of: "true", "false", "1", "0", "yes", "no", "on", "off".`
		};
	}

	/**
	 * 转换为数组
	 * @private
	 */
	private convertToArray(value: string, itemsSchema?: JsonSchemaProperty): { success: boolean; value?: unknown[]; error?: string } {
		// 尝试解析 JSON 数组
		if (value.trim().startsWith('[') && value.trim().endsWith(']')) {
			try {
				const parsed = JSON.parse(value);
				if (Array.isArray(parsed)) {
					// 如果有 items schema，转换数组元素
					if (itemsSchema) {
						const convertedItems: unknown[] = [];
						for (let i = 0; i < parsed.length; i++) {
							const item = parsed[i];
							if (typeof item === 'string') {
								const itemResult = this.convertSingleParameter(item, itemsSchema, `[${i}]`);
								if (!itemResult.success) {
									return { success: false, error: `Array item ${i}: ${itemResult.error}` };
								}
								convertedItems.push(itemResult.value);
							} else {
								convertedItems.push(item);
							}
						}
						return { success: true, value: convertedItems };
					}
					return { success: true, value: parsed };
				}
			} catch {
				// JSON 解析失败，继续尝试其他方式
			}
		}

		// 尝试按分隔符分割
		const items = value.split(this.options.arraySeparator!).map(item => item.trim());

		// 如果有 items schema，转换每个元素
		if (itemsSchema) {
			const convertedItems: unknown[] = [];
			for (let i = 0; i < items.length; i++) {
				const itemResult = this.convertSingleParameter(items[i], itemsSchema, `[${i}]`);
				if (!itemResult.success) {
					return { success: false, error: `Array item ${i}: ${itemResult.error}` };
				}
				convertedItems.push(itemResult.value);
			}
			return { success: true, value: convertedItems };
		}

		// 没有 items schema，智能转换每个元素
		const convertedItems = items.map(item => this.smartConvert(item));
		return { success: true, value: convertedItems };
	}

	/**
	 * 转换为对象
	 * @private
	 */
	private convertToObject(value: string, _schema?: JsonSchemaProperty): { success: boolean; value?: object; error?: string } {
		// 尝试解析 JSON 对象
		if (value.trim().startsWith('{') && value.trim().endsWith('}')) {
			try {
				const parsed = JSON.parse(value);
				if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
					return { success: true, value: parsed };
				}
			} catch {
				// JSON 解析失败，返回错误信息
			}
		}

		return {
			success: false,
			error: `Invalid object format '${value}'. Expected a valid JSON object string (e.g., '{"key": "value", "number": 123}').`
		};
	}

	/**
	 * 智能转换（当类型未知时）
	 * @private
	 */
	private smartConvert(value: string): unknown {
		const trimmed = value.trim();

		// 尝试转换为数字
		if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
			const num = Number(trimmed);
			if (!isNaN(num)) {
				return num;
			}
		}

		// 尝试转换为布尔值
		const lowerTrimmed = trimmed.toLowerCase();
		if (lowerTrimmed === 'true' || lowerTrimmed === 'false') {
			return lowerTrimmed === 'true';
		}

		// 尝试转换为 null
		if (lowerTrimmed === 'null') {
			return null;
		}

		// 尝试转换为 undefined
		if (lowerTrimmed === 'undefined') {
			return undefined;
		}

		// 尝试解析 JSON
		if ((trimmed.startsWith('{') && trimmed.endsWith('}')) ||
			(trimmed.startsWith('[') && trimmed.endsWith(']'))) {
			try {
				return JSON.parse(trimmed);
			} catch {
				// 如果解析失败，返回原字符串
			}
		}

		// 默认返回字符串
		return value;
	}
}
