import { JsonSchema } from './types';
import { InstanceMethodInfo } from './types';

/**
 * 解析后的Schema接口
 */
export interface ParsedSchema {
	type?: string;
	properties?: Record<string, ParsedSchema>;
	required?: string[];
	items?: ParsedSchema;
	[key: string]: unknown;
}

/**
 * 缓存的Schema接口
 */
interface CachedSchema {
	type: 'input' | 'output';
	schema: ParsedSchema;
	lastAccessed: number;
	methodName: string;
}

/**
 * Schema验证结果接口
 */
export interface SchemaValidationResult {
	valid: boolean;
	errors: string[];
}

/**
 * 缓存统计信息接口
 */
export interface CacheStats {
	totalEntries: number;
	inputSchemas: number;
	outputSchemas: number;
	maxSize: number;
	memoryUsage: number;
}

/**
 * 方法Schema信息接口
 */
export interface MethodSchemaInfo {
	methodName: string;
	hasInputSchema: boolean;
	hasOutputSchema: boolean;
	inputLastAccessed?: number;
	outputLastAccessed?: number;
}

/**
 * Schema Manager for handling JSON schema caching and management
 * Schema管理器，负责JSON schema的缓存和管理
 */
export class SchemaManager {
	private schemaCache: Map<string, CachedSchema>;
	private maxCacheSize: number;

	// 添加一个私有的解析缓存，用于存储解析后的Schema对象
	private parsedSchemaCache = new Map<string, JsonSchema | null>();

	constructor(maxCacheSize: number = 1000) {
		this.schemaCache = new Map();
		this.maxCacheSize = maxCacheSize;
	}

	/**
	 * 获取方法的输入schema
	 * @param methodInfo 方法信息
	 * @returns 解析后的schema对象
	 */
	getInputSchema(methodInfo: InstanceMethodInfo): ParsedSchema {
		const cacheKey = `input:${methodInfo.name}:${this.hashString(methodInfo.inputJsonSchema)}`;

		// 检查缓存
		const cached = this.schemaCache.get(cacheKey);
		if (cached && cached.type === 'input') {
			cached.lastAccessed = Date.now();
			return cached.schema as ParsedSchema;
		}

		// 解析schema
		try {
			const schema = JSON.parse(methodInfo.inputJsonSchema) as ParsedSchema;

			// 缓存结果
			this.cacheSchema(cacheKey, {
				type: 'input',
				schema,
				lastAccessed: Date.now(),
				methodName: methodInfo.name
			});

			return schema;
		} catch (error) {
			throw new Error(`Failed to parse input schema for method '${methodInfo.name}': ${error instanceof Error ? error.message : String(error)}`);
		}
	}

	/**
	 * 获取方法的输出schema
	 * @param methodInfo 方法信息
	 * @returns 解析后的schema对象
	 */
	getOutputSchema(methodInfo: InstanceMethodInfo): ParsedSchema {
		const cacheKey = `output:${methodInfo.name}:${this.hashString(methodInfo.outputJsonSchema)}`;

		// 检查缓存
		const cached = this.schemaCache.get(cacheKey);
		if (cached && cached.type === 'output') {
			cached.lastAccessed = Date.now();
			return cached.schema as ParsedSchema;
		}

		// 解析schema
		try {
			const schema = JSON.parse(methodInfo.outputJsonSchema) as ParsedSchema;

			// 缓存结果
			this.cacheSchema(cacheKey, {
				type: 'output',
				schema,
				lastAccessed: Date.now(),
				methodName: methodInfo.name
			});

			return schema;
		} catch (error) {
			throw new Error(`Failed to parse output schema for method '${methodInfo.name}': ${error instanceof Error ? error.message : String(error)}`);
		}
	}

	/**
	 * 验证参数是否符合schema
	 * @param parameters 参数对象
	 * @param methodInfo 方法信息
	 * @returns 验证结果
	 */
	validateParameters(parameters: Record<string, unknown>, methodInfo: InstanceMethodInfo): SchemaValidationResult {
		try {
			const schema = this.getInputSchema(methodInfo);
			return this.validateAgainstSchema(parameters, schema, 'parameters');
		} catch (error) {
			return {
				valid: false,
				errors: [`Schema validation error: ${error instanceof Error ? error.message : String(error)}`]
			};
		}
	}

	/**
	 * 验证结果是否符合输出schema
	 * @param result 方法执行结果
	 * @param methodInfo 方法信息
	 * @returns 验证结果
	 */
	validateResult(result: unknown, methodInfo: InstanceMethodInfo): SchemaValidationResult {
		try {
			const schema = this.getOutputSchema(methodInfo);
			return this.validateAgainstSchema(result, schema, 'result');
		} catch (error) {
			return {
				valid: false,
				errors: [`Output schema validation error: ${error instanceof Error ? error.message : String(error)}`]
			};
		}
	}

	/**
	 * 根据schema验证数据
	 * @private
	 */
	private validateAgainstSchema(data: unknown, schema: ParsedSchema, context: string): SchemaValidationResult {
		const errors: string[] = [];

		// 基本类型验证
		if (schema.type && !this.validateType(data, schema.type)) {
			errors.push(`${context} type mismatch: expected ${schema.type}, got ${this.getActualType(data)}`);
		}

		// 对象属性验证
		if (schema.type === 'object' && schema.properties && typeof data === 'object' && data !== null) {
			const objData = data as Record<string, unknown>;

			// 验证必需属性
			if (schema.required) {
				for (const requiredProp of schema.required) {
					if (!(requiredProp in objData)) {
						errors.push(`Missing required property '${requiredProp}' in ${context}`);
					}
				}
			}

			// 验证属性类型
			for (const [propName, propValue] of Object.entries(objData)) {
				const propSchema = schema.properties[propName];
				if (propSchema && propSchema.type) {
					if (!this.validateType(propValue, propSchema.type)) {
						errors.push(`Property '${propName}' in ${context}: expected ${propSchema.type}, got ${this.getActualType(propValue)}`);
					}
				}
			}
		}

		// 数组验证
		if (schema.type === 'array' && Array.isArray(data) && schema.items) {
			for (let i = 0; i < data.length; i++) {
				const itemResult = this.validateAgainstSchema(data[i], schema.items as ParsedSchema, `${context}[${i}]`);
				errors.push(...itemResult.errors);
			}
		}

		return {
			valid: errors.length === 0,
			errors
		};
	}

	/**
	 * 验证数据类型
	 * @private
	 */
	private validateType(data: unknown, expectedType: string): boolean {
		const actualType = this.getActualType(data);

		// 直接匹配
		if (actualType === expectedType) {
			return true;
		}

		// 特殊情况处理
		if (expectedType === 'any' || expectedType === 'unknown') {
			return true;
		}

		// null可以匹配任何类型
		if (data === null) {
			return true;
		}

		return false;
	}

	/**
	 * 获取数据的实际类型
	 * @private
	 */
	private getActualType(data: unknown): string {
		if (data === null) {
			return 'null';
		}
		if (Array.isArray(data)) {
			return 'array';
		}
		return typeof data;
	}

	/**
	 * 缓存schema
	 * @private
	 */
	private cacheSchema(key: string, cached: CachedSchema): void {
		// 检查缓存大小限制
		if (this.schemaCache.size >= this.maxCacheSize) {
			this.evictOldestEntries();
		}

		this.schemaCache.set(key, cached);
	}

	/**
	 * 清理最旧的缓存条目
	 * @private
	 */
	private evictOldestEntries(): void {
		const entries = Array.from(this.schemaCache.entries());

		// 按最后访问时间排序
		entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);

		// 删除最旧的25%条目
		const toDelete = Math.floor(entries.length * 0.25);
		for (let i = 0; i < toDelete; i++) {
			this.schemaCache.delete(entries[i][0]);
		}
	}

	/**
	 * 生成字符串的简单哈希
	 * @private
	 */
	private hashString(str: string): string {
		let hash = 0;
		for (let i = 0; i < str.length; i++) {
			const char = str.charCodeAt(i);
			hash = ((hash << 5) - hash) + char;
			hash = hash & hash; // 转换为32位整数
		}
		return hash.toString(36);
	}

	/**
	 * 清理缓存
	 */
	clearCache(): void {
		this.schemaCache.clear();
	}

	/**
	 * 获取缓存统计信息
	 */
	getCacheStats(): CacheStats {
		const entries = Array.from(this.schemaCache.values());
		const inputSchemas = entries.filter(e => e.type === 'input').length;
		const outputSchemas = entries.filter(e => e.type === 'output').length;

		return {
			totalEntries: this.schemaCache.size,
			inputSchemas,
			outputSchemas,
			maxSize: this.maxCacheSize,
			memoryUsage: this.estimateMemoryUsage()
		};
	}

	/**
	 * 估算内存使用量
	 * @private
	 */
	private estimateMemoryUsage(): number {
		let totalSize = 0;

		for (const [key, value] of this.schemaCache.entries()) {
			// 估算键的大小
			totalSize += key.length * 2; // 假设每个字符2字节

			// 估算值的大小
			totalSize += JSON.stringify(value.schema).length * 2;
			totalSize += 50; // 其他属性的估算大小
		}

		return totalSize;
	}

	/**
	 * 获取特定方法的schema信息
	 * @param methodName 方法名
	 * @returns schema信息
	 */
	getMethodSchemaInfo(methodName: string): MethodSchemaInfo {
		const entries = Array.from(this.schemaCache.entries());
		const methodEntries = entries.filter(([_, cached]) => cached.methodName === methodName);

		const inputEntry = methodEntries.find(([_, cached]) => cached.type === 'input');
		const outputEntry = methodEntries.find(([_, cached]) => cached.type === 'output');

		return {
			methodName,
			hasInputSchema: !!inputEntry,
			hasOutputSchema: !!outputEntry,
			inputLastAccessed: inputEntry ? inputEntry[1].lastAccessed : undefined,
			outputLastAccessed: outputEntry ? outputEntry[1].lastAccessed : undefined
		};
	}

	/**
	 * 获取解析后的Schema对象（带缓存）
	 * @param inputJsonSchema JSON Schema字符串
	 * @returns 解析后的JsonSchema对象，解析失败返回null
	 */
	getParsedSchema(inputJsonSchema: string): JsonSchema | null {
		// 检查缓存
		if (this.parsedSchemaCache.has(inputJsonSchema)) {
			return this.parsedSchemaCache.get(inputJsonSchema)!;
		}

		try {
			const parsed = JSON.parse(inputJsonSchema) as JsonSchema;
			// 缓存解析结果
			this.parsedSchemaCache.set(inputJsonSchema, parsed);
			return parsed;
		} catch {
			// 解析失败，缓存null结果
			this.parsedSchemaCache.set(inputJsonSchema, null);
			return null;
		}
	}

	/**
	 * 获取单参数名称
	 * @param methodInfo 方法信息
	 * @returns 如果只有一个参数，返回参数名；否则返回null
	 */
	getSingleParameterName(methodInfo: InstanceMethodInfo): string | null {
		const schema = this.getParsedSchema(methodInfo.inputJsonSchema);
		if (schema && schema.type === 'object' && schema.properties) {
			const propertyNames = Object.keys(schema.properties);
			if (propertyNames.length === 1) {
				return propertyNames[0];
			}
		}
		return null;
	}

	/**
	 * 检查是否为零参数方法
	 * @param methodInfo 方法信息
	 * @returns 如果是零参数方法返回true，否则返回false
	 */
	isZeroParameterMethod(methodInfo: InstanceMethodInfo): boolean {
		const schema = this.getParsedSchema(methodInfo.inputJsonSchema);
		if (schema && schema.type === 'object' && schema.properties) {
			const propertyNames = Object.keys(schema.properties);
			return propertyNames.length === 0;
		}
		return false;
	}

	/**
	 * 获取参数数量
	 * @param methodInfo 方法信息
	 * @returns 参数数量，出错时返回-1
	 */
	getParameterCount(methodInfo: InstanceMethodInfo): number {
		const schema = this.getParsedSchema(methodInfo.inputJsonSchema);
		if (schema && schema.type === 'object' && schema.properties) {
			return Object.keys(schema.properties).length;
		}
		return schema ? 0 : -1;
	}

	/**
	 * 获取参数名称列表
	 * @param methodInfo 方法信息
	 * @returns 参数名称数组，出错时返回空数组
	 */
	getParameterNames(methodInfo: InstanceMethodInfo): string[] {
		// 优先使用原始参数类型信息中的参数顺序（保持JSDoc中定义的顺序）
		if (methodInfo.originalParameterTypes) {
			return Object.keys(methodInfo.originalParameterTypes);
		}

		// 回退到从JSON Schema中获取（可能顺序不正确）
		const schema = this.getParsedSchema(methodInfo.inputJsonSchema);
		if (schema && schema.type === 'object' && schema.properties) {
			return Object.keys(schema.properties);
		}
		return [];
	}
}