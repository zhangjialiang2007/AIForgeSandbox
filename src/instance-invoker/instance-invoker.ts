import {
	SchemaUtil,
	JSDocParseResult,
	JSDocParser,
	MethodBlock,
	FileMetadata,
	JSDocMetadataManager,
	JSDocParseError as ParserJSDocParseError,
	DTSParser
} from 'ai-forge-parser';
import type { ClassDeclaration, InterfaceDeclaration } from 'ai-forge-parser';
import { ParameterConverter } from './parameter-converter';
import { TypeConverterService } from './type-converter';
import { ParameterProcessor } from './parameter-processor';
import { MethodExecutor } from './method-executor';
import { SchemaManager } from './schema-manager';
import { TypeConversionService } from './type-conversion-service';
import { JSDocProcessingService } from './jsdoc-processing-service';
import {
	InstanceInvokerOptions,
	InstanceMethodInfo,
	MethodCallResult,
	ParameterConversionResult,
	ParameterConverterOptions,
	TypeConverterRegistration,
	CallMethodOptions,
	UpdateClassDescriptionResult,
	UpdateClassDescriptionOptions,
	InterfaceValidationResult
} from './types';
import { InterfaceValidator } from './interface-validator';
import { InterfaceValidationError } from './interface-validation-error';
import { JSDocParseError as InstanceInvokerJSDocParseError } from './jsdoc-parse-error';
import { dtsMethodToInstanceMethodInfo, type InterfacesMap } from './dts-to-method-info';

/** 根据内容特征判断接口描述是 .d.ts 还是 JSDoc 风格 */
function detectInterfaceSourceFormat(content: string): 'jsdoc' | 'dts' {
	const trimmed = content.trim();
	if (/^(export\s+)?(declare\s+)?(class|interface)\s+[A-Za-z_$]/.test(trimmed)) {
		return 'dts';
	}
	if (/^\s*\/\*\*[\s\S]*?\*\/\s*(export\s+)?(class|interface)\s+/.test(trimmed)) {
		return 'dts';
	}
	// 典型 d.ts：含方法签名 ): Type;
	if (/\)\s*:\s*[^;]+;\s*$/.test(trimmed) && /^\s*(\w+\s*\([^)]*\)|export\s+)/m.test(content)) {
		return 'dts';
	}
	return 'jsdoc';
}

/**
 * Instance Invoker for handling function invocation in JSDoc style
 * 实例调用器，用于处理 JSDoc 风格的函数调用
 */
export class InstanceInvoker {
	private classInstance: unknown = null;
	private methodsInfo: Map<string, InstanceMethodInfo> = new Map();
	private options: InstanceInvokerOptions;
	private parameterConverter: ParameterConverter;
	private classDescription: string = '';
	/** 挂接到实例命名空间下的导出成员（用于沙箱环境中直接访问） */
	private exportsMap: Record<string, unknown> = {};

	/** 文件元数据管理器 */
	private jsdocFileMetadataManager: JSDocMetadataManager;

	// 模块化组件
	private jsdocParser: JSDocParser;
	private typeConverter: TypeConverterService;
	private parameterProcessor: ParameterProcessor;
	private methodExecutor: MethodExecutor;
	private schemaManager: SchemaManager;
	private typeConversionService: TypeConversionService;
	private jsdocProcessingService: JSDocProcessingService;
	private interfaceValidator: InterfaceValidator;

	constructor(options: InstanceInvokerOptions = {}) {
		this.options = {
			enableValidation: true,
			...options
		};

		// 初始化导出映射（浅拷贝，避免外部修改内部引用）
		if (options.exports && typeof options.exports === 'object') {
			this.exportsMap = { ...options.exports };
		}

		// 初始化参数转换器
		this.parameterConverter = new ParameterConverter({
			strictMode: true,
			allowExtraParameters: false,
			arraySeparator: ','
		});

		// 初始化模块化组件
		this.jsdocParser = new JSDocParser();
		this.typeConverter = new TypeConverterService();
		this.schemaManager = new SchemaManager();
		this.parameterProcessor = new ParameterProcessor(this.typeConverter);
		this.typeConversionService = new TypeConversionService(this.options.customArrayChecker);
		this.jsdocProcessingService = new JSDocProcessingService(this.typeConversionService);
		this.jsdocFileMetadataManager = new JSDocMetadataManager();
		this.interfaceValidator = new InterfaceValidator();
		this.methodExecutor = new MethodExecutor(
			this.parameterConverter,
			this.parameterProcessor,
			this.schemaManager,
			this.typeConversionService
		);
	}

	/**
	 * 设置类实例
	 * @param instance 类实例
	 */
	setInstance(instance: unknown): void {
		this.classInstance = instance;
	}

	/**
	 * 获取类实例
	 * @returns 类实例
	 */
	getInstance(): unknown {
		return this.classInstance;
	}

	/**
	 * 注册类型转换器（支持双向转换）
	 *
	 * 支持可选的独立输入和输出类型检查器回调函数，用于处理复杂的类型检测场景，
	 * 例如Proxy对象、自定义类实例等情况。
	 *
	 * @param registration 类型转换器注册信息，包含可选的inputTypeChecker和outputTypeChecker回调
	 *
	 * @example
	 * ```typescript
	 * // 注册带有独立输入和输出类型检查器的转换器
	 * wrapper.registerTypeConverter({
	 *   originalType: 'Array<THING.BaseObject>',
	 *   baseType: 'array',
	 *   typeAlias: 'string[]',
	 *   inputConverter: (value) => convertToBaseObjects(value),
	 *   outputConverter: (value) => convertToStrings(value),
	 *   inputTypeChecker: (value) => {
	 *     // 检查输入参数是否为字符串数组
	 *     return Array.isArray(value) && value.every(item => typeof item === 'string');
	 *   },
	 *   outputTypeChecker: (value) => {
	 *     // 检查输出结果是否为Proxy包装的数组
	 *     return value && typeof value === 'object' &&
	 *            value.constructor.name === 'ProxyArray';
	 *   }
	 * });
	 * ```
	 */
	registerTypeConverter(registration: TypeConverterRegistration): void {
		this.typeConversionService.registerTypeConverter(registration);
	}

	/**
	 * 批量注册类型转换器
	 * @param registrations 类型转换器注册信息数组
	 */
	registerTypeConverters(registrations: TypeConverterRegistration[]): void {
		this.typeConversionService.registerTypeConverters(registrations);
	}

	/**
	 * 获取已注册的类型转换器
	 * @param originalType 原始类型名称
	 * @returns 类型转换器注册信息，如果未找到则返回undefined
	 */
	getTypeConverter(originalType: string): TypeConverterRegistration | undefined {
		return this.typeConversionService.getTypeConverter(originalType);
	}

	/**
	 * 获取所有已注册的类型转换器
	 * @returns 所有类型转换器注册信息
	 */
	getAllTypeConverters(): TypeConverterRegistration[] {
		return this.typeConversionService.getAllTypeConverters();
	}

	/**
	 * 移除类型转换器
	 * @param originalType 原始类型名称
	 * @returns 是否成功移除
	 */
	removeTypeConverter(originalType: string): boolean {
		return this.typeConversionService.removeTypeConverter(originalType);
	}

	/**
	 * 清空所有类型转换器
	 */
	clearTypeConverters(): void {
		this.typeConversionService.clearTypeConverters();
	}

	/**
	 * 更新 JSDoc 风格的类描述
	 * @param jsdocContent JSDoc 风格的类描述字符串
	 * @param options 更新选项，包含标签筛选器和验证配置
	 * @returns 更新结果，包含接口验证信息
	 * @throws {InterfaceValidationError} 当接口验证失败时抛出
	 */
	updateClassDescription(
		jsdocContent: string,
		options: UpdateClassDescriptionOptions = {}
	): UpdateClassDescriptionResult {
		const {
			tags,
			sourceFormat = 'jsdoc',
			validateInterface = true,
			throwOnValidationFailure = true
		} = options;
		const warnings: string[] = [];

		this.classDescription = jsdocContent;
		this.methodsInfo.clear();
		this.schemaManager.clearCache();
		this.jsdocFileMetadataManager.clearCache();

		const effectiveFormat = sourceFormat === 'auto' ? detectInterfaceSourceFormat(jsdocContent) : sourceFormat;

		// ─── d.ts 路径：用 DTS 解析器解析声明并填充 methodsInfo ───
		if (effectiveFormat === 'dts') {
			try {
				this.applyDtsContent(jsdocContent);
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : String(error);
				return {
					success: false,
					validation: this.createEmptyValidationResult(),
					parsedMethodsCount: 0,
					error: `解析 .d.ts 内容时出错: ${errorMessage}`,
					warnings
				};
			}
			return this.finishUpdateClassDescription(validateInterface, throwOnValidationFailure, warnings);
		}

		// ─── JSDoc 路径：用 JSDoc 解析器解析注释并填充 methodsInfo ───
		try {
			this.parseClassMethods(jsdocContent, tags);
		} catch (error) {
			if (error instanceof InstanceInvokerJSDocParseError || error instanceof ParserJSDocParseError) {
				return {
					success: false,
					validation: this.createEmptyValidationResult(),
					parsedMethodsCount: 0,
					error: error.message,
					warnings
				};
			}
			const errorMessage = error instanceof Error ? error.message : String(error);
			return {
				success: false,
				validation: this.createEmptyValidationResult(),
				parsedMethodsCount: 0,
				error: `解析 JSDoc 内容时出错: ${errorMessage}`,
				warnings
			};
		}
		return this.finishUpdateClassDescription(validateInterface, throwOnValidationFailure, warnings);
	}

	/**
	 * 解析完成后统一做接口校验并返回结果（d.ts 与 JSDoc 路径共用）。
	 * @private
	 */
	private finishUpdateClassDescription(
		validateInterface: boolean,
		throwOnValidationFailure: boolean,
		warnings: string[]
	): UpdateClassDescriptionResult {
		const parsedMethodsCount = this.methodsInfo.size;
		if (!validateInterface) {
			return {
				success: true,
				validation: this.createEmptyValidationResult(),
				parsedMethodsCount,
				warnings
			};
		}
		const validationResult = this.validateClassInterface();
		if (!validationResult.isValid && throwOnValidationFailure) {
			throw new InterfaceValidationError(validationResult);
		}
		if (!validationResult.isValid) {
			warnings.push(`Interface validation failed: ${validationResult.errors.length} error(s) found`);
		}
		return {
			success: validationResult.isValid,
			validation: validationResult,
			parsedMethodsCount,
			warnings
		};
	}

	/**
	 * 从 .d.ts 内容解析类声明并填充 methodsInfo，供沙箱编译检测使用。
	 * @private
	 */
	private applyDtsContent(content: string): void {
		const parser = new DTSParser();
		const result = parser.parse(content, { parseComments: true });

		// 收集同一文件中的 interface 声明，用于展开参数/返回值中对 interface 的引用，供编译检测使用，
		// 同时也为「仅通过 interface 定义方法」的场景（如 AgentRuntimeRoot 的 RuntimeCache/RuntimeMemory）提供方法源。
		const interfacesMap: InterfacesMap = new Map();
		for (const d of result.declarations) {
			if ('methods' in d && Array.isArray((d as InterfaceDeclaration).methods)) {
				const iface = d as InterfaceDeclaration;
				interfacesMap.set(iface.name, iface);
			}
		}

		// 先从类声明中收集直接方法（常规 d.ts 场景）
		const classDecl = result.declarations.find(
			(d): d is ClassDeclaration =>
				'implements' in d && 'methods' in d && Array.isArray((d as ClassDeclaration).methods)
		) as ClassDeclaration | undefined;

		if (classDecl?.methods?.length) {
			for (const method of classDecl.methods) {
				const info = dtsMethodToInstanceMethodInfo(method, interfacesMap);
				this.methodsInfo.set(info.name, info);
			}
		}

		// 再从 interface 声明中收集方法（仅当文件中至少存在一个 class 声明时）。
		// 这样既支持「class + interface」混合结构（例如 AgentRuntimeRoot + RuntimeCache/RuntimeMemory），
		// 又不会改变「仅有 interface、无 class」场景下原有的行为（如 INTERFACE_ONLY_DTS 测试仍解析出 0 个方法）。
		if (classDecl) {
			for (const iface of interfacesMap.values()) {
				if (!iface.methods?.length) {
					continue;
				}
				for (const method of iface.methods) {
					const info = dtsMethodToInstanceMethodInfo(method, interfacesMap);
					// 若同名方法已存在（例如 class 与 interface 同时声明），以 class 声明为准，保持当前行为。
					if (!this.methodsInfo.has(info.name)) {
						this.methodsInfo.set(info.name, info);
					}
				}
			}
		}
	}

	/**
	 * 验证类实例的接口完整性
	 * @private
	 * @returns 验证结果
	 */
	private validateClassInterface(): InterfaceValidationResult {
		// 创建期望的方法签名
		const expectedMethods = this.interfaceValidator.createExpectedMethodSignatures(this.methodsInfo);

		// 执行接口验证
		return this.interfaceValidator.validateInterface(
			this.classInstance,
			expectedMethods,
			[] // 暂时不验证属性
		);
	}

	/**
	 * 创建空的验证结果（用于跳过验证的情况）
	 * @private
	 * @returns 空的验证结果
	 */
	private createEmptyValidationResult(): InterfaceValidationResult {
		return {
			isValid: true,
			errors: [],
			missingMethods: [],
			missingProperties: [],
			availableMethods: [],
			availableProperties: []
		};
	}

	/**
	 * 解析类方法
	 * @private
	 * @param jsdocContent JSDoc 内容
	 * @param tags 标签筛选器
	 * @throws {Error} 当解析方法时遇到错误（如参数名无效）时抛出
	 */
	private parseClassMethods(jsdocContent: string, tags?: string[]): void {
		// 使用 JSDocParser 提取所有方法的 JSDoc 注释
		const methodBlocks = this.jsdocParser.extractMethodBlocks(jsdocContent);

		for (const methodBlock of methodBlocks) {
			try {
				const methodInfo = this.parseMethodBlock(methodBlock);
				if (methodInfo && this.shouldIncludeMethod(methodInfo, tags)) {
					// 存储应用类型转换后的方法信息
					this.methodsInfo.set(methodInfo.name, methodInfo);
				}
			} catch (error) {
				// 获取方法名以便提供更详细的错误信息
				const methodName = methodBlock.metadata?.name || 'unknown';

				// 如果是解析器的 JSDocParseError，转换为执行器的 JSDocParseError
				if (error instanceof ParserJSDocParseError) {
					throw new InstanceInvokerJSDocParseError(
						`Failed to parse JSDoc comment for method "${methodName}": ${error.message}`,
						methodName,
						error.parameterName
					);
				}

				// 如果已经是执行器的 JSDocParseError，直接重新抛出
				if (error instanceof InstanceInvokerJSDocParseError) {
					// 如果错误中没有方法名，添加方法名信息
					if (!error.methodName) {
						throw new InstanceInvokerJSDocParseError(
							error.message,
							methodName,
							error.parameterName
						);
					}
					throw error;
				}

				// 其他类型的错误，创建新的 JSDocParseError
				const errorMessage = error instanceof Error ? error.message : String(error);
				throw new InstanceInvokerJSDocParseError(
					`Failed to parse JSDoc comment for method "${methodName}": ${errorMessage}`,
					methodName
				);
			}
		}
	}

	/**
	 * 解析方法的JSDoc注释
	 * @private
	 * @param jsdocContent 方法的JSDoc注释内容
	 * @returns JSDoc解析结果
	 */
	private parseMethodJSDoc(jsdocContent: string): JSDocParseResult {
		return this.jsdocProcessingService.parseMethodJSDoc(jsdocContent, this.classDescription || '');
	}

	/**
	 * 应用类型转换器到JSDoc解析结果
	 * @private
	 * @param parseResult JSDoc解析结果
	 * @returns 应用类型转换后的解析结果
	 */
	private applyTypeConversionsToParseResult(parseResult: JSDocParseResult): JSDocParseResult {
		return this.jsdocProcessingService.applyTypeConversionsToParseResult(parseResult);
	}

	/**
	 * 解析方法块并应用类型转换
	 * @private
	 * @param methodBlock 结构化方法块
	 * @returns 方法信息
	 * @throws {Error} 当解析 JSDoc 注释时遇到错误（如参数名无效）时抛出
	 */
	private parseMethodBlock(methodBlock: MethodBlock): InstanceMethodInfo | null {
		// 使用 JSDocParser 进行基础解析
		const baseMethodInfo = this.jsdocParser.parseMethodBlock(methodBlock, this.classDescription);
		if (!baseMethodInfo) {
			return null;
		}

		// 🚀 直接使用结构化数据中的 JSDoc 内容
		const jsdocContent = methodBlock.jsdocContent;
		// parseMethodJSDoc 可能会抛出参数名验证错误
		const parseResult = this.parseMethodJSDoc(jsdocContent);

		// 应用类型转换器到解析结果
		const convertedParseResult = this.applyTypeConversionsToParseResult(parseResult);

		// 生成转换后的 Schema
		const inputJsonSchema = SchemaUtil.createJsonSchema(convertedParseResult);
		const outputJsonSchema = convertedParseResult.returns
			? SchemaUtil.createOutputJsonSchema(convertedParseResult.returns.type, undefined, convertedParseResult.typedefs)
			: JSON.stringify({ type: 'null' });

		// 保存原始参数类型信息（用于运行时类型转换）
		const originalParameterTypes: Record<string, string> = {};
		if (parseResult.params) {
			for (const param of parseResult.params) {
				originalParameterTypes[param.name] = param.type;
			}
		}

		const methodInfo = {
			name: baseMethodInfo.name,
			description: baseMethodInfo.description,
			inputJsonSchema,
			outputJsonSchema,
			tags: baseMethodInfo.tags,
			isAsync: baseMethodInfo.isAsync,
			originalParameterTypes
		};

		return methodInfo;
	}

	/**
	 * 判断是否应该包含方法
	 * @private
	 * @param methodInfo 方法信息
	 * @param tags 标签筛选器
	 * @returns 是否包含
	 */
	private shouldIncludeMethod(methodInfo: InstanceMethodInfo, tags?: string[]): boolean {
		// 过滤掉文件注释，它不是真正的方法
		if (methodInfo.name === 'file-comment') {
			return false;
		}

		if (!tags || tags.length === 0) {
			return true;
		}

		// 将筛选标签转换为小写进行比较
		const lowerCaseTags = tags.map(tag => tag.toLowerCase());

		// 检查方法是否包含任何指定的标签（大小写不敏感）
		return methodInfo.tags?.some(tag => lowerCaseTags.includes(tag.toLowerCase())) ?? false;
	}

	/**
	 * 获取所有方法信息
	 * @param tags 可选的标签筛选器
	 * @returns 方法信息数组
	 */
	getMethodsInfo(tags?: string[]): InstanceMethodInfo[] {
		const methods = Array.from(this.methodsInfo.values());

		if (!tags || tags.length === 0) {
			return methods;
		}

		return methods.filter(method => this.shouldIncludeMethod(method, tags));
	}

	/**
	 * 调用方法（同步版本）
	 * @param methodName 方法名
	 * @param parameters 参数字符串（JSON格式）或单参数的直接值
	 * @param options 调用选项，包含类型转换器等
	 * @returns 调用结果
	 */
	callMethod(
		methodName: string,
		parameters: string = "{}",
		options?: CallMethodOptions
	): MethodCallResult {
		// 检查方法是否存在
		const methodInfo = this.methodsInfo.get(methodName);
		if (!methodInfo) {
			return {
				success: false,
				error: `Method '${methodName}' not found`
			};
		}

		// 委托给 MethodExecutor 执行（同步版本）
		return this.methodExecutor.callMethod(
			this.classInstance,
			methodName,
			methodInfo,
			parameters,
			options
		);
	}

	/**
	 * 调用方法（异步版本）
	 * @param methodName 方法名
	 * @param parameters 参数字符串（JSON格式）或单参数的直接值
	 * @param options 调用选项，包含类型转换器等
	 * @returns 调用结果
	 */
	async callMethodAsync(
		methodName: string,
		parameters: string = "{}",
		options?: CallMethodOptions
	): Promise<MethodCallResult> {
		// 检查方法是否存在
		const methodInfo = this.methodsInfo.get(methodName);
		if (!methodInfo) {
			return {
				success: false,
				error: `Method '${methodName}' not found`
			};
		}

		// 委托给 MethodExecutor 执行（异步版本）
		return this.methodExecutor.callMethodAsync(
			this.classInstance,
			methodName,
			methodInfo,
			parameters,
			options
		);
	}

	/**
	 * 获取方法信息
	 * @param methodName 方法名
	 * @returns 方法信息
	 */
	getMethodInfo(methodName: string): InstanceMethodInfo | undefined {
		return this.methodsInfo.get(methodName);
	}

	/**
	 * 检查方法是否存在
	 * @param methodName 方法名
	 * @returns 是否存在
	 */
	hasMethod(methodName: string): boolean {
		return this.methodsInfo.has(methodName);
	}

	/**
	 * 获取所有方法名
	 * @param tags 可选的标签筛选器
	 * @returns 方法名数组
	 */
	getMethodNames(tags?: string[]): string[] {
		const methods = this.getMethodsInfo(tags);
		return methods.map(method => method.name);
	}

	/**
	 * 清除所有信息
	 */
	clear(): void {
		this.methodsInfo.clear();
		this.schemaManager.clearCache();
		this.classDescription = '';
		this.classInstance = null;
		// 清除文件元数据缓存
		this.jsdocFileMetadataManager.clearCache();
	}

	/**
	 * 获取选项
	 * @returns 当前选项
	 */
	getOptions(): InstanceInvokerOptions {
		return { ...this.options };
	}

	/**
	 * 更新选项
	 * @param options 新选项
	 */
	updateOptions(options: Partial<InstanceInvokerOptions>): void {
		this.options = { ...this.options, ...options };

		// 如果更新中带有 exports，则同步更新内部导出映射
		if (options.exports && typeof options.exports === 'object') {
			this.exportsMap = { ...options.exports };
		}
	}

	/**
	 * 设置验证是否启用
	 * @param enabled 是否启用
	 */
	setValidationEnabled(enabled: boolean): void {
		this.options.enableValidation = enabled;
	}

	/**
	 * 检查验证是否启用
	 * @returns 是否启用验证
	 */
	isValidationEnabled(): boolean {
		return this.options.enableValidation ?? true;
	}


	/**
	 * 配置参数转换器
	 * @param options 参数转换器选项
	 */
	configureParameterConverter(options: Partial<ParameterConverterOptions>): void {
		this.parameterConverter = new ParameterConverter({
			strictMode: true,
			allowExtraParameters: false,
			arraySeparator: ',',
			...options
		});
		// 同时更新 MethodExecutor 中的参数转换器
		this.methodExecutor.updateParameterConverter(this.parameterConverter);
	}

	/**
	 * 转换参数（公开方法，用于测试）
	 * @param parameters 参数对象或字符串
	 * @param methodName 方法名
	 * @returns 转换结果
	 */
	convertParameters(parameters: Record<string, unknown> | string, methodName: string): ParameterConversionResult {
		const methodInfo = this.methodsInfo.get(methodName);
		if (!methodInfo) {
			return {
				success: false,
				error: `Method '${methodName}' not found`
			};
		}

		// 如果参数是字符串，先解析为对象
		let paramObj: Record<string, unknown>;
		if (typeof parameters === 'string') {
			try {
				paramObj = JSON.parse(parameters);
			} catch {
				return {
					success: false,
					error: `Invalid JSON parameters: ${parameters}`
				};
			}
		} else {
			paramObj = parameters;
		}

		return this.parameterConverter.convertParameters(paramObj, methodInfo);
	}

	/**
	 * 获取文件元数据
	 * @returns 完整的文件元数据
	 */
	getFileMetadata(): FileMetadata {
		return this.jsdocFileMetadataManager.getFileMetadata(this.classDescription, this.methodsInfo);
	}

	/**
	 * 快速获取文件描述
	 * @returns 文件描述字符串
	 */
	getFileDescription(): string {
		return this.jsdocFileMetadataManager.getFileDescription(this.classDescription, this.methodsInfo);
	}

	/**
	 * 验证当前类实例的接口完整性
	 * @returns 验证结果
	 */
	validateInterface(): InterfaceValidationResult {
		return this.validateClassInterface();
	}

	/**
	 * 检查类实例是否满足所有接口要求
	 * @returns 如果接口完整则返回 true，否则返回 false
	 */
	isInterfaceValid(): boolean {
		return this.validateClassInterface().isValid;
	}

	/**
	 * 获取缺失的方法列表
	 * @returns 缺失的方法名数组
	 */
	getMissingMethods(): string[] {
		return this.validateClassInterface().missingMethods;
	}

	/**
	 * 获取缺失的属性列表
	 * @returns 缺失的属性名数组
	 */
	getMissingProperties(): string[] {
		return this.validateClassInterface().missingProperties;
	}

	/**
	 * 获取要挂接到实例命名空间下的导出成员映射
	 *
	 * 典型用途：由沙箱环境在创建全局对象时，将这些成员挂到对应的实例名称上，
	 * 例如：
	 *   sandbox.weather.Weather
	 *   sandbox.weather.createWeather
	 */
	getExports(): Record<string, unknown> {
		// 返回浅拷贝，避免调用方意外修改内部状态
		return { ...this.exportsMap };
	}
}
