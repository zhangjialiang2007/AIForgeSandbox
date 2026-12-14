import { ParameterConverter } from './parameter-converter';
import { ParameterConverterOptions, ParameterConversionResult } from './types';
import { InstanceMethodInfo } from './types';

/**
 * Type Converter for handling type conversions and parameter processing
 * 类型转换器，负责处理类型转换和参数处理
 */
export class TypeConverterService {
	private parameterConverter: ParameterConverter;

	constructor(options: ParameterConverterOptions = {}) {
		this.parameterConverter = new ParameterConverter(options);
	}

	/**
	 * 转换参数类型
	 * @param parameters 输入参数
	 * @param methodInfo 方法信息
	 * @returns 转换结果
	 */
	convertParameters(
		parameters: Record<string, string> | Record<string, unknown>,
		methodInfo: InstanceMethodInfo
	): ParameterConversionResult {
		return this.parameterConverter.convertParameters(parameters, methodInfo);
	}

	/**
	 * 转换单个值的类型
	 * @param value 要转换的值
	 * @param targetType 目标类型
	 * @returns 转换后的值
	 */
	convertValue(value: unknown, targetType: string): unknown {
		if (value === null || value === undefined) {
			return value;
		}

		// 如果已经是目标类型，直接返回
		if (typeof value === targetType) {
			return value;
		}

		// 如果是字符串，尝试转换
		if (typeof value === 'string') {
			return this.convertStringToType(value, targetType);
		}

		// 其他情况直接返回原值
		return value;
	}

	/**
	 * 将字符串转换为指定类型
	 * @private
	 * @param value 字符串值
	 * @param targetType 目标类型
	 * @returns 转换后的值
	 */
	private convertStringToType(value: string, targetType: string): unknown {
		switch (targetType) {
			case 'number':
				return this.convertToNumber(value);
			case 'boolean':
				return this.convertToBoolean(value);
			case 'object':
				return this.convertToObject(value);
			case 'array':
				return this.convertToArray(value);
			default:
				return value; // 保持字符串
		}
	}

	/**
	 * 转换为数字
	 * @private
	 */
	private convertToNumber(value: string): number | string {
		const trimmed = value.trim();
		if (trimmed === '') {
			return value;
		}

		const num = Number(trimmed);
		return isNaN(num) ? value : num;
	}

	/**
	 * 转换为布尔值
	 * @private
	 */
	private convertToBoolean(value: string): boolean | string {
		const trimmed = value.trim().toLowerCase();

		if (['true', '1', 'yes', 'on'].includes(trimmed)) {
			return true;
		}

		if (['false', '0', 'no', 'off'].includes(trimmed)) {
			return false;
		}

		return value; // 无法转换时保持原值
	}

	/**
	 * 转换为对象
	 * @private
	 */
	private convertToObject(value: string): object | string {
		if (value.trim().startsWith('{') && value.trim().endsWith('}')) {
			try {
				const parsed = JSON.parse(value);
				if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
					return parsed;
				}
			} catch {
				// 解析失败，返回原字符串
			}
		}
		return value;
	}

	/**
	 * 转换为数组
	 * @private
	 */
	private convertToArray(value: string): unknown[] | string {
		// 尝试解析 JSON 数组
		if (value.trim().startsWith('[') && value.trim().endsWith(']')) {
			try {
				const parsed = JSON.parse(value);
				if (Array.isArray(parsed)) {
					return parsed;
				}
			} catch {
				// 解析失败，返回原字符串
			}
		}

		// 尝试按逗号分割
		if (value.includes(',')) {
			return value.split(',').map(item => item.trim());
		}
		return value;
	}

	/**
	 * 检查值是否为空
	 * @param value 要检查的值
	 * @returns 是否为空
	 */
	isEmpty(value: unknown): boolean {
		if (value === null || value === undefined) {
			return true;
		}

		if (typeof value === 'string') {
			return value.trim() === '';
		}

		if (Array.isArray(value)) {
			return value.length === 0;
		}

		if (typeof value === 'object') {
			return Object.keys(value).length === 0;
		}

		return false;
	}

	/**
	 * 规范化参数值
	 * @param value 原始值
	 * @returns 规范化后的值
	 */
	normalizeValue(value: unknown): unknown {
		if (typeof value === 'string') {
			const trimmed = value.trim();

			// 处理特殊字符串值
			if (trimmed === 'null' || trimmed === 'NULL') {
				return null;
			}

			if (trimmed === 'undefined' || trimmed === 'UNDEFINED') {
				return undefined;
			}

			// 尝试智能转换
			return this.smartConvert(trimmed);
		}

		return value;
	}

	/**
	 * 智能转换（当类型未知时）
	 * @private
	 * @param value 字符串值
	 * @returns 转换后的值
	 */
	private smartConvert(value: string): unknown {
		// 尝试转换为数字
		if (/^-?\d+(\.\d+)?$/.test(value)) {
			const num = Number(value);
			if (!isNaN(num)) {
				return num;
			}
		}

		// 尝试转换为布尔值
		const lower = value.toLowerCase();
		if (lower === 'true' || lower === 'false') {
			return lower === 'true';
		}

		// 尝试解析 JSON
		if ((value.startsWith('{') && value.endsWith('}')) ||
			(value.startsWith('[') && value.endsWith(']'))) {
			try {
				return JSON.parse(value);
			} catch {
				// 解析失败，返回原字符串
			}
		}

		// 默认返回字符串
		return value;
	}

	/**
	 * 验证参数类型
	 * @param value 参数值
	 * @param expectedType 期望类型
	 * @returns 是否匹配
	 */
	validateType(value: unknown, expectedType: string): boolean {
		if (value === null || value === undefined) {
			return true; // null/undefined 可以匹配任何类型
		}

		const actualType = Array.isArray(value) ? 'array' : typeof value;

		// 直接类型匹配
		if (actualType === expectedType) {
			return true;
		}

		// 特殊情况处理
		if (expectedType === 'any' || expectedType === 'unknown') {
			return true;
		}

		// 数字可以匹配 number 或 string
		if (typeof value === 'number' && expectedType === 'string') {
			return true;
		}

		// 字符串可以尝试转换为其他类型
		if (typeof value === 'string') {
			switch (expectedType) {
				case 'number':
					return !isNaN(Number(value));
				case 'boolean':
					return ['true', 'false', '1', '0', 'yes', 'no', 'on', 'off'].includes(value.toLowerCase());
				case 'object':
					return value.trim().startsWith('{') && value.trim().endsWith('}');
				case 'array':
					return value.trim().startsWith('[') && value.trim().endsWith(']') || value.includes(',');
				default:
					return false;
			}
		}

		return false;
	}

	/**
	 * 获取值的类型描述
	 * @param value 值
	 * @returns 类型描述
	 */
	getTypeDescription(value: unknown): string {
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
	 * 检查值是否匹配基本类型
	 * @param value 要检查的值
	 * @param typeAlias 类型别名（可选）
	 * @param originalType 原始类型（暂未使用）
	 * @returns 是否匹配基本类型
	 */
	isValueMatchingType(value: unknown, typeAlias: string): boolean {
		// 只进行基本的类型检查，不处理复杂的泛型或对象类型验证
		// 复杂的类型验证应该由 typeChecker 处理
		return this.isValueOfBaseType(value, typeAlias);
	}

	/**
	 * 检查值是否匹配基础类型
	 * @param value 要检查的值
	 * @param typeAlias 类型别名
	 * @returns 是否匹配
	 */
	isValueOfBaseType(value: unknown, typeAlias: string): boolean {
		switch (typeAlias.toLowerCase()) {
			case 'string':
				return typeof value === 'string';
			case 'number':
				return typeof value === 'number';
			case 'boolean':
				return typeof value === 'boolean';
			case 'object':
				return typeof value === 'object' && value !== null && !Array.isArray(value);
			case 'array':
				return Array.isArray(value);
			default:
				// 对于自定义类型别名，进行基本的类型推断
				// 如果类型别名包含常见的基本类型关键词，则进行相应匹配
				const lowerType = typeAlias.toLowerCase();
				if (lowerType.includes('string') || lowerType.includes('uuid') || lowerType.includes('id')) {
					return typeof value === 'string';
				}
				if (lowerType.includes('number') || lowerType.includes('int') || lowerType.includes('float')) {
					return typeof value === 'number';
				}
				if (lowerType.includes('bool')) {
					return typeof value === 'boolean';
				}
				if (lowerType.includes('array') || lowerType.includes('list')) {
					return Array.isArray(value);
				}
				if (lowerType.includes('object')) {
					return typeof value === 'object' && value !== null && !Array.isArray(value);
				}
				// 默认情况下返回 false，需要明确的类型匹配
				return false;
		}
	}

	/**
	 * 推断数组元素类型
	 * @param array 要分析的数组
	 * @returns 推断的元素类型名称，如果无法推断则返回null
	 */
	inferArrayElementType(array: unknown[]): string | null {
		if (array.length === 0) {
			return null;
		}

		// 检查第一个非null/undefined元素的类型
		const firstElement = array.find(item => item !== null && item !== undefined);
		if (!firstElement) {
			return null;
		}

		// 如果是对象，尝试获取构造函数名称
		if (typeof firstElement === 'object') {
			const constructorName = firstElement.constructor?.name;
			if (constructorName && constructorName !== 'Object') {
				return constructorName;
			}
		}

		// 对于基本类型，返回类型名称
		const basicType = typeof firstElement;
		return basicType.charAt(0).toUpperCase() + basicType.slice(1);
	}
}
