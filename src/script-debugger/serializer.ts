/**
 * 智能数据序列化器
 * 
 * 提供调试器专用的数据序列化功能，支持循环引用检测、深度限制、
 * 大对象截断、懒加载机制等高级特性。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	SerializedProperty,
	SerializationOptions,
	ObjectReferenceMap
} from './types';

/**
 * 默认序列化选项
 */
const DEFAULT_SERIALIZATION_OPTIONS: Required<SerializationOptions> = {
	maxDepth: 3,
	maxArrayLength: 100,
	maxObjectProperties: 50,
	includeFunctions: false,
	includePrototype: false
};

/**
 * 智能序列化器类
 * 
 * 负责将 JavaScript 对象序列化为可传输的格式，
 * 同时保持调试所需的详细信息。
 */
export class Serializer {
	private objectReferenceMap: ObjectReferenceMap;
	private options: Required<SerializationOptions>;

	constructor(options?: Partial<SerializationOptions>) {
		this.options = { ...DEFAULT_SERIALIZATION_OPTIONS, ...options };
		this.objectReferenceMap = {
			objects: new Map(),
			objectToId: new WeakMap(),
			idCounter: 0
		};
	}

	/**
	 * 序列化值为调试器可用的格式
	 */
	serialize(value: unknown, currentDepth = 0): SerializedProperty {
		// 检查深度限制
		if (currentDepth >= this.options.maxDepth) {
			return this.createTruncatedProperty(value, 'Max depth reached');
		}

		// 处理基本类型
		if (this.isPrimitive(value)) {
			return this.serializePrimitive(value);
		}

		// 处理 null 和 undefined
		if (value === null || value === undefined) {
			return {
				value,
				type: value === null ? 'null' : 'undefined',
				isExpandable: false
			};
		}

		// 处理函数
		if (typeof value === 'function') {
			return this.serializeFunction(value as (...args: unknown[]) => unknown);
		}

		// 处理对象和数组
		if (typeof value === 'object') {
			return this.serializeObject(value, currentDepth);
		}

		// 兜底处理
		return {
			value: String(value),
			type: typeof value,
			isExpandable: false
		};
	}

	/**
	 * 根据对象ID获取对象属性
	 */
	getObjectProperty(objectId: string, propertyPath: string): SerializedProperty {
		const obj = this.objectReferenceMap.objects.get(objectId);
		if (!obj) {
			throw new Error(`Object with ID ${objectId} not found`);
		}

		try {
			const value = this.getNestedProperty(obj, propertyPath);
			return this.serialize(value);
		} catch (error) {
			// 对于属性访问错误，直接抛出而不是返回错误属性
			if (error instanceof Error && (
				error.message.includes('Cannot access property') ||
				error.message.includes('Property') ||
				error.message.includes('does not exist')
			)) {
				throw error;
			}
			// 其他错误返回错误属性
			return {
				value: `Error: ${error instanceof Error ? error.message : String(error)}`,
				type: 'error',
				isExpandable: false
			};
		}
	}

	/**
	 * 清理对象引用映射
	 */
	clearReferences(): void {
		this.objectReferenceMap.objects.clear();
		this.objectReferenceMap.objectToId = new WeakMap();
		this.objectReferenceMap.idCounter = 0;
	}

	/**
	 * 检查是否为基本类型
	 */
	private isPrimitive(value: unknown): boolean {
		const type = typeof value;
		return type === 'string' || type === 'number' || type === 'boolean' || type === 'bigint' || type === 'symbol';
	}

	/**
	 * 序列化基本类型
	 */
	private serializePrimitive(value: unknown): SerializedProperty {
		const type = typeof value;
		let serializedValue = value;
		let preview: string | undefined;

		// 处理特殊的基本类型
		if (type === 'string' && (value as string).length > 100) {
			preview = `"${(value as string).substring(0, 97)}..."`;
		} else if (type === 'symbol') {
			serializedValue = (value as symbol).toString();
		} else if (type === 'bigint') {
			serializedValue = (value as bigint).toString() + 'n';
		}

		return {
			value: serializedValue,
			type,
			isExpandable: false,
			preview
		};
	}

	/**
	 * 序列化函数
	 */
	private serializeFunction(func: (...args: unknown[]) => unknown): SerializedProperty {
		if (!this.options.includeFunctions) {
			return {
				value: '[Function]',
				type: 'function',
				isExpandable: false,
				preview: `function ${func.name || 'anonymous'}()`
			};
		}

		const objectId = this.getOrCreateObjectId(func);
		return {
			value: '[Function]',
			type: 'function',
			isExpandable: true,
			objectId,
			preview: `function ${func.name || 'anonymous'}()`
		};
	}

	/**
	 * 序列化对象或数组
	 */
	private serializeObject(obj: object, currentDepth: number): SerializedProperty {
		// 检查循环引用
		const existingId = this.objectReferenceMap.objectToId.get(obj);
		if (existingId) {
			return {
				value: '[Circular Reference]',
				type: Array.isArray(obj) ? 'array' : 'object',
				isExpandable: true,
				objectId: existingId,
				preview: this.createObjectPreview(obj)
			};
		}

		const objectId = this.getOrCreateObjectId(obj);

		if (Array.isArray(obj)) {
			return this.serializeArray(obj, currentDepth, objectId);
		} else {
			return this.serializeObjectProperties(obj, currentDepth, objectId);
		}
	}

	/**
	 * 序列化数组
	 */
	private serializeArray(arr: unknown[], currentDepth: number, objectId: string): SerializedProperty {
		const preview = `Array(${arr.length})`;

		if (currentDepth >= this.options.maxDepth - 1) {
			return {
				value: `[Array with ${arr.length} elements]`,
				type: 'array',
				isExpandable: true,
				objectId,
				preview
			};
		}

		// 序列化数组元素（限制数量）
		const serializedElements: Record<string, SerializedProperty> = {};
		const maxElements = Math.min(arr.length, this.options.maxArrayLength);

		for (let i = 0; i < maxElements; i++) {
			serializedElements[i.toString()] = this.serialize(arr[i], currentDepth + 1);
		}

		if (arr.length > maxElements) {
			serializedElements['...'] = {
				value: `... ${arr.length - maxElements} more elements`,
				type: 'truncated',
				isExpandable: false
			};
		}

		return {
			value: serializedElements,
			type: 'array',
			isExpandable: true,
			objectId,
			preview
		};
	}

	/**
	 * 序列化对象属性
	 */
	private serializeObjectProperties(obj: object, currentDepth: number, objectId: string): SerializedProperty {
		const keys = Object.keys(obj);
		const preview = this.createObjectPreview(obj);

		if (currentDepth >= this.options.maxDepth - 1) {
			return {
				value: `{Object with ${keys.length} properties}`,
				type: 'object',
				isExpandable: true,
				objectId,
				preview
			};
		}

		// 序列化对象属性（限制数量）
		const serializedProperties: Record<string, SerializedProperty> = {};
		const maxProperties = Math.min(keys.length, this.options.maxObjectProperties);

		for (let i = 0; i < maxProperties; i++) {
			const key = keys[i];
			try {
				serializedProperties[key] = this.serialize((obj as Record<string, unknown>)[key], currentDepth + 1);
			} catch (error) {
				serializedProperties[key] = {
					value: `Error: ${error instanceof Error ? error.message : String(error)}`,
					type: 'error',
					isExpandable: false
				};
			}
		}

		if (keys.length > maxProperties) {
			serializedProperties['...'] = {
				value: `... ${keys.length - maxProperties} more properties`,
				type: 'truncated',
				isExpandable: false
			};
		}

		// 包含原型链信息（如果启用）
		if (this.options.includePrototype && obj.constructor !== Object) {
			serializedProperties['__proto__'] = {
				value: `[${obj.constructor.name} prototype]`,
				type: 'prototype',
				isExpandable: true
			};
		}

		return {
			value: serializedProperties,
			type: 'object',
			isExpandable: true,
			objectId,
			preview
		};
	}

	/**
	 * 创建截断属性
	 */
	private createTruncatedProperty(value: unknown, reason: string): SerializedProperty {
		return {
			value: `[${reason}]`,
			type: typeof value,
			isExpandable: false,
			preview: this.createValuePreview(value)
		};
	}

	/**
	 * 获取或创建对象ID
	 */
	private getOrCreateObjectId(obj: object): string {
		let objectId = this.objectReferenceMap.objectToId.get(obj);
		if (!objectId) {
			objectId = `obj_${++this.objectReferenceMap.idCounter}`;
			this.objectReferenceMap.objects.set(objectId, obj);
			this.objectReferenceMap.objectToId.set(obj, objectId);
		}
		return objectId;
	}

	/**
	 * 创建对象预览字符串
	 */
	private createObjectPreview(obj: object): string {
		if (Array.isArray(obj)) {
			return `Array(${obj.length})`;
		}

		const constructor = obj.constructor;
		const className = constructor && constructor.name !== 'Object' ? constructor.name : '';
		const keys = Object.keys(obj);
		const keyPreview = keys.slice(0, 3).join(', ');
		const moreKeys = keys.length > 3 ? ', ...' : '';

		return className ?
			`${className} {${keyPreview}${moreKeys}}` :
			`{${keyPreview}${moreKeys}}`;
	}

	/**
	 * 创建值预览字符串
	 */
	private createValuePreview(value: unknown): string {
		if (value === null) {
			return 'null';
		}
		if (value === undefined) {
			return 'undefined';
		}
		if (typeof value === 'string') {
			return `"${value.substring(0, 50)}${value.length > 50 ? '...' : ''}"`;
		}
		if (typeof value === 'object' && value !== null) {
			return this.createObjectPreview(value);
		}
		return String(value);
	}

	/**
	 * 获取嵌套属性值
	 */
	private getNestedProperty(obj: unknown, propertyPath: string): unknown {
		const parts = propertyPath.split('.');
		let current = obj;

		for (const part of parts) {
			if (current === null || current === undefined) {
				throw new Error(`Cannot access property '${part}' of ${current}`);
			}

			if (typeof current === 'object') {
				const obj = current as Record<string, unknown>;
				if (!(part in obj)) {
					throw new Error(`Property '${part}' does not exist`);
				}
				current = obj[part];
			} else {
				throw new Error(`Cannot access property '${part}' of non-object value`);
			}
		}

		return current;
	}
}
