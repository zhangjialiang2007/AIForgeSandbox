import { MethodInfo as BaseMethodInfo } from 'ai-forge-parser';

/**
 * 用于标记无参数调用的特殊Symbol
 * 使用Symbol确保不会与用户数据冲突
 */
export const NO_PARAMETER_CALL = Symbol('NO_PARAMETER_CALL');

/**
 * 执行器专用的方法信息接口
 * 扩展了基础的 MethodInfo，添加了执行器特有的属性
 */
export interface InstanceMethodInfo extends BaseMethodInfo {
	/** 原始参数类型信息（用于类型转换） */
	originalParameterTypes?: Record<string, string>;
}

/**
 * 自定义数组检测回调函数
 *
 * 用于处理 Proxy 包装的数组或自定义数组类等 Array.isArray() 无法正确识别的情况。
 * 当标准的 Array.isArray() 返回 false 但对象实际上具有数组行为时，
 * 可以通过此回调函数提供自定义的数组检测逻辑。
 *
 * @param value 要检测的值
 * @returns 如果该值应该被视为数组则返回 true，否则返回 false
 *
 * @example
 * ```typescript
 * // 检测 Proxy 包装的数组
 * const customArrayChecker = (value: unknown): boolean => {
 *   if (Array.isArray(value)) return true;
 *
 *   // 检测 Proxy 包装的数组
 *   if (value && typeof value === 'object' &&
 *       'length' in value && typeof value.length === 'number' &&
 *       'push' in value && typeof value.push === 'function') {
 *     return true;
 *   }
 *
 *   // 检测自定义数组类
 *   if (value && value.constructor?.name === 'CustomArrayClass') {
 *     return true;
 *   }
 *
 *   return false;
 * };
 * ```
 */
export type CustomArrayChecker = (value: unknown) => boolean;

/**
 * InstanceInvoker 选项
 */
export interface InstanceInvokerOptions {
	/** 是否启用参数验证 */
	enableValidation?: boolean;
	/**
	 * 要挂接到实例命名空间下的导出成员映射
	 *
	 * 典型场景：将某个脚本模块（如 weather.js / calculator.js）的命名导出
	 * 直接暴露到沙箱中的实例名称下，使用户代码可以通过：
	 *
	 *   weather.Weather
	 *   weather.createWeather()
	 *
	 * 等方式访问。
	 *
	 * 注意：仅作为运行时暴露的值引用，InstanceInvoker 本身不会对这些导出做任何调用或验证。
	 */
	exports?: Record<string, unknown>;
	/**
	 * 自定义数组检测回调函数
	 *
	 * 用于处理 Proxy 包装的数组或自定义数组类等 Array.isArray() 无法正确识别的情况。
	 * 如果未提供，将使用默认的 Array.isArray() 检测。
	 *
	 * @example
	 * ```typescript
	 * const wrapper = new InstanceInvoker({
	 *   customArrayChecker: (value) => {
	 *     // 标准数组检测
	 *     if (Array.isArray(value)) return true;
	 *
	 *     // 检测 THING 平台的 Proxy 数组
	 *     if (value && typeof value === 'object' &&
	 *         value.constructor?.name === 'ProxyArray') {
	 *       return true;
	 *     }
	 *
	 *     return false;
	 *   }
	 * });
	 * ```
	 */
	customArrayChecker?: CustomArrayChecker;
}

/**
 * 方法调用结果
 */
export interface MethodCallResult {
	success: boolean;
	value?: unknown;
	error?: string;
}

/**
 * 方法参数模式
 */
export enum MethodParameterPattern {
	/** 包装器模式：method(params: {param1: type, param2: type}) */
	WRAPPER = 'wrapper',
	/** 直接参数模式：method(param1: type, param2: type) */
	DIRECT = 'direct'
}

/**
 * 方法签名信息
 */
export interface MethodSignatureInfo {
	/** 参数模式 */
	pattern: MethodParameterPattern;
	/** 参数数量 */
	parameterCount: number;
	/** 是否为单参数方法 */
	isSingleParameter: boolean;
}

/**
 * 参数转换结果
 */
export interface ParameterConversionResult {
	success: boolean;
	convertedParameters?: Record<string, unknown>;
	error?: string;
}

/**
 * 参数转换器选项
 */
export interface ParameterConverterOptions {
	/** 是否启用严格模式（严格类型检查） */
	strictMode?: boolean;
	/** 是否允许额外的参数 */
	allowExtraParameters?: boolean;
	/** 数组解析分隔符 */
	arraySeparator?: string;
}

/**
 * 类型转换器函数
 * 将简单类型值转换为业务方法期望的复杂类型
 */
export type TypeConverter<T = unknown> = (value: unknown, parameterName: string) => T | Promise<T>;

/**
 * 类型转换器注册信息（支持双向转换）
 */
export interface TypeConverterRegistration {
	/** 原始复杂类型名称 (e.g., 'THING.BaseObject') */
	originalType: string;
	/**
	 * 基础 JavaScript 类型，用于基本类型检查和 Schema 生成
	 * 这是最终的类型定义，必需参数
	 *
	 * @example
	 * - 'string' - 对应 JavaScript string 类型
	 * - 'number' - 对应 JavaScript number 类型
	 * - 'boolean' - 对应 JavaScript boolean 类型
	 * - 'object' - 对应 JavaScript object 类型
	 * - 'array' - 对应 JavaScript array 类型
	 */
	baseType: 'string' | 'number' | 'boolean' | 'object' | 'array';
	/**
	 * 类型别名（可选）
	 * 仅在需要提供更具体的类型描述时使用，用于减少转换函数注释和 callMethod 时的误判几率
	 * 当省略时，将自动使用 originalType 作为类型别名
	 *
	 * @example
	 * - 'uuid' - 表示 UUID 格式的字符串
	 * - 'iso-date-string' - 表示 ISO 日期格式的字符串
	 * - 'user_email' - 表示用户邮箱格式的字符串
	 * - 'string[]' - 表示字符串数组（当 originalType 为 'Array<THING.BaseObject>' 时）
	 */
	typeAlias?: string;
	/** 输入转换器函数：简单类型 → 复杂业务对象 */
	inputConverter?: TypeConverter;
	/** 输出转换器函数：复杂业务对象 → 简单类型 */
	outputConverter?: TypeConverter;
	/** 可选的类型描述 */
	description?: string;
	/**
	 * 可选的输入类型检查器回调函数
	 *
	 * 用于输入参数的自定义类型检测逻辑，特别适用于复杂场景，例如：
	 * - 检查输入参数的特定结构或属性
	 * - 验证输入参数是否符合特定的业务规则
	 * - 处理复杂的输入参数类型检测
	 *
	 * @param value 要检查的输入参数值
	 * @returns 如果该值应该由此转换器的inputConverter处理则返回true，否则返回false
	 *
	 * @example
	 * ```typescript
	 * // 检测输入参数是否为特定格式的字符串
	 * inputTypeChecker: (value) => {
	 *   return typeof value === 'string' && value.startsWith('special:');
	 * }
	 *
	 * // 检测输入参数对象的特定属性
	 * inputTypeChecker: (value) => {
	 *   return value && typeof value === 'object' &&
	 *          value.type === 'input' && value.data !== undefined;
	 * }
	 * ```
	 */
	inputTypeChecker?: (value: unknown) => boolean;

	/**
	 * 可选的输出类型检查器回调函数
	 *
	 * 用于输出结果的自定义类型检测逻辑，特别适用于复杂场景，例如：
	 * - Proxy对象导致Array.isArray()返回false的情况
	 * - 需要检查对象内部属性或原型链的情况
	 * - 复杂的泛型类型检测
	 * - 检查方法返回值的特定结构
	 *
	 * @param value 要检查的输出结果值
	 * @returns 如果该值应该由此转换器的outputConverter处理则返回true，否则返回false
	 *
	 * @example
	 * ```typescript
	 * // 检测被Proxy包装的数组
	 * outputTypeChecker: (value) => {
	 *   return value && typeof value === 'object' &&
	 *          value.constructor.name === 'ProxyArray';
	 * }
	 *
	 * // 检测特定类的实例
	 * outputTypeChecker: (value) => {
	 *   return value instanceof THING.BaseObject;
	 * }
	 * ```
	 */
	outputTypeChecker?: (value: unknown) => boolean;
}

/**
 * callMethod 调用选项
 */
export interface CallMethodOptions {
	/** 类型转换器映射 */
	typeConverters?: Record<string, TypeConverter>;
}

/**
 * JSON Schema 属性定义
 */
export interface JsonSchemaProperty {
	type?: string;
	description?: string;
	enum?: unknown[];
	anyOf?: JsonSchemaProperty[];
	items?: JsonSchemaProperty;
	properties?: Record<string, JsonSchemaProperty>;
	required?: string[];
	$ref?: string;
}

/**
 * JSON Schema 定义
 */
export interface JsonSchema {
	type?: string;
	description?: string;
	properties?: Record<string, JsonSchemaProperty>;
	required?: string[];
	$defs?: Record<string, JsonSchemaProperty>;
	enum?: unknown[];
	items?: JsonSchemaProperty;
	anyOf?: JsonSchemaProperty[];
}

/**
 * 接口验证错误类型
 */
export enum InterfaceValidationErrorType {
	/** 方法完全缺失 */
	MISSING_METHOD = 'MISSING_METHOD',
	/** 属性完全缺失 */
	MISSING_PROPERTY = 'MISSING_PROPERTY',
	/** 方法签名不匹配 */
	SIGNATURE_MISMATCH = 'SIGNATURE_MISMATCH',
	/** 类型不匹配 */
	TYPE_MISMATCH = 'TYPE_MISMATCH',
	/** 实例为空或无效 */
	INVALID_INSTANCE = 'INVALID_INSTANCE'
}

/**
 * 接口验证错误详情
 */
export interface InterfaceValidationErrorDetail {
	/** 错误类型 */
	type: InterfaceValidationErrorType;
	/** 错误的方法或属性名称 */
	name: string;
	/** 期望的签名或类型 */
	expected: string;
	/** 实际的签名或类型（如果存在） */
	actual?: string;
}

/**
 * 接口验证结果
 */
export interface InterfaceValidationResult {
	/** 验证是否通过 */
	isValid: boolean;
	/** 验证错误列表 */
	errors: InterfaceValidationErrorDetail[];
	/** 缺失的方法列表 */
	missingMethods: string[];
	/** 缺失的属性列表 */
	missingProperties: string[];
	/** 实际可用的方法列表 */
	availableMethods: string[];
	/** 实际可用的属性列表 */
	availableProperties: string[];
}

/**
 * 方法签名信息（用于接口验证）
 */
export interface ExpectedMethodSignature {
	/** 方法名 */
	name: string;
	/** 参数列表 */
	parameters: Array<{
		name: string;
		type: string;
		required: boolean;
		description?: string;
	}>;
	/** 返回值类型 */
	returnType: string;
	/** 是否为异步方法 */
	isAsync: boolean;
	/** 方法描述 */
	description?: string;
}

/**
 * 期望的属性信息（用于接口验证）
 */
export interface ExpectedPropertySignature {
	/** 属性名 */
	name: string;
	/** 属性类型 */
	type: string;
	/** 是否为只读属性 */
	readonly: boolean;
	/** 是否为必需属性 */
	required: boolean;
	/** 属性描述 */
	description?: string;
}

/**
 * 更新类描述的选项配置
 */
export interface UpdateClassDescriptionOptions {
	/**
	 * 可选的标签筛选器
	 *
	 * 当提供时，只有包含这些标签的方法会被解析和处理。
	 * 例如：['api', 'public'] 只会处理带有 @api 或 @public 标签的方法。
	 */
	tags?: string[];

	/**
	 * 接口描述来源格式。
	 * - 'jsdoc': 内容为 JSDoc 风格（含注释与方法定义），按 JSDoc 解析。
	 * - 'dts': 内容为 TypeScript 声明文件（.d.ts），内部用 DTS 解析器解析后填充方法信息。
	 * - 'auto': 根据内容自动判断（含 export class / export interface / declare 等视为 dts）。
	 * @default 'jsdoc'
	 */
	sourceFormat?: 'jsdoc' | 'dts' | 'auto';

	/**
	 * 是否启用接口验证
	 *
	 * 当启用时，会验证实例是否实现了 JSDoc 中定义的所有方法和属性。
	 * 验证包括：
	 * - 方法是否存在
	 * - 方法签名是否匹配（参数数量、类型等）
	 * - 属性是否存在且类型正确
	 *
	 * @default true
	 */
	validateInterface?: boolean;

	/**
	 * 当接口验证失败时是否抛出异常
	 *
	 * 当设置为 true 时，如果接口验证失败会抛出 InterfaceValidationError 异常。
	 * 当设置为 false 时，验证失败只会在返回结果中标记失败，不会抛出异常。
	 *
	 * 注意：只有在 validateInterface 为 true 时此选项才有效。
	 *
	 * @default true
	 */
	throwOnValidationFailure?: boolean;
}

/**
 * 更新类描述的结果
 */
export interface UpdateClassDescriptionResult {
	/** 更新是否成功 */
	success: boolean;
	/** 接口验证结果 */
	validation: InterfaceValidationResult;
	/** 解析的方法数量 */
	parsedMethodsCount: number;
	/** 错误信息（如果失败） */
	error?: string;
	/** 警告信息 */
	warnings: string[];
}
