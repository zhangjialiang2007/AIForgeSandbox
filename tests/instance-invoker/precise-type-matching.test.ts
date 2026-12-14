import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker - 精确类型匹配机制', () => {
	let wrapper: InstanceInvoker;

	// 模拟 UUID 验证函数
	const isUUID = (value: string): boolean => {
		const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
		return uuidRegex.test(value);
	};

	// 测试
	class PreciseTypeTestClass {
		processUUID(uuid: string): string {
			return `Processed UUID: ${uuid}`;
		}

		processString(text: string): string {
			return `Processed string: ${text}`;
		}

		processMultipleParams(uuid: string, text: string, count: number): string {
			return `UUID: ${uuid}, Text: ${text}, Count: ${count}`;
		}
	}

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		wrapper.setInstance(new PreciseTypeTestClass());
	});

	describe('精确类型匹配 vs 通用类型匹配', () => {
		test('应该优先匹配精确类型而不是通用 string 类型', async () => {
			// 注册精确UUID 类型转换（同步版本）
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string', // 对应的基础类型
				typeAlias: 'uuid', // 类型别名
				inputConverter: (value: unknown) => {
					if (typeof value === 'string' && isUUID(value)) {
						return `CONVERTED_UUID:${value}`;
					}
					throw new Error(`Invalid UUID: ${value}`);
				},
				inputTypeChecker: (value: unknown) => {
					return typeof value === 'string' && isUUID(value);
				}
			});

			// 注册通用字符串转换器（同步版本）
			wrapper.registerTypeConverter({
				originalType: 'SimpleString',
				baseType: 'string', // 对应的基础类型
				typeAlias: 'simple_string', // 类型别名
				inputConverter: (value: unknown) => {
					if (typeof value === 'string') {
						return `CONVERTED_STRING:${value}`;
					}
					throw new Error(`Invalid string: ${value}`);
				}
			});

			const jsdocContent = `
/**
 * 处理UUID参数
 * @param {THING.BaseObject} uuid - UUID参数
 * @returns {string} 处理结果
 */
processUUID(params) { }

/**
 * 处理字符串参
 * @param {SimpleString} text - 字符串参
 * @returns {string} 处理结果
 */
processString(params) { }
			`;

			wrapper.updateClassDescription(jsdocContent, { validateInterface: false });

			// 测试 UUID 参数 - 应该UUID 转换器处理（同步调用）
			const validUUID = '123e4567-e89b-12d3-a456-426614174000';
			const uuidResult = wrapper.callMethod('processUUID', JSON.stringify({
				uuid: validUUID
			}));

			expect(uuidResult.success).toBe(true);
			expect(uuidResult.value).toBe(`Processed UUID: CONVERTED_UUID:${validUUID}`);

			// 测试普通字符串 - 应该被字符串转换器处理（同步调用）
			const normalString = 'hello world';
			const stringResult = wrapper.callMethod('processString', JSON.stringify({
				text: normalString
			}));

			expect(stringResult.success).toBe(true);
			expect(stringResult.value).toBe(`Processed string: CONVERTED_STRING:${normalString}`);

			// 测试无效 UUID - 应该失败（同步调用）
			const invalidUUID = 'not-a-uuid';
			const invalidResult = wrapper.callMethod('processUUID', JSON.stringify({
				uuid: invalidUUID
			}));

			expect(invalidResult.success).toBe(false);
			expect(invalidResult.error).toContain('does not match the expected format for type');
		});

		test('应该避免通用 string 类型对所有字符串参数的误', () => {
			// 只注册精确的 UUID 类型转换（同步版本）
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string',
				typeAlias: 'uuid',
				inputConverter: (value: unknown) => {
					if (typeof value === 'string' && isUUID(value)) {
						return `UUID_OBJECT:${value}`;
					}
					throw new Error(`Invalid UUID: ${value}`);
				},
				inputTypeChecker: (value: unknown) => {
					return typeof value === 'string' && isUUID(value);
				}
			});

			const jsdocContent = `
/**
 * 处理多个参数
 * @param {THING.BaseObject} uuid - UUID参数
 * @param {string} text - 普通字符串参数
 * @param {number} count - 数字参数
 * @returns {string} 处理结果
 */
processMultipleParams(params) { }
			`;

			wrapper.updateClassDescription(jsdocContent, { validateInterface: false });

			const validUUID = '123e4567-e89b-12d3-a456-426614174000';
			const normalText = 'hello world';
			const count = 42;

			const result = wrapper.callMethod('processMultipleParams', JSON.stringify({
				uuid: validUUID,
				text: normalText,
				count: count
			}));

			expect(result.success).toBe(true);
			// UUID 应该被转换，普通字符串应该保持原样
			expect(result.value).toBe(`UUID: UUID_OBJECT:${validUUID}, Text: ${normalText}, Count: ${count}`);
		});
	});

	describe('性能优化验证', () => {
		test('应该减少不必要的 inputTypeChecker 调用', () => {
			let checkerCallCount = 0;

			// 注册精确类型转换（同步版本）
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string',
				typeAlias: 'uuid',
				inputConverter: (value: unknown) => {
					return `CONVERTED:${value}`;
				},
				inputTypeChecker: (value: unknown) => {
					checkerCallCount++;
					return typeof value === 'string' && isUUID(value as string);
				}
			});

			const jsdocContent = `
/**
 * 处理多个参数
 * @param {string} text1 - 普通字符串1
 * @param {string} text2 - 普通字符串2
 * @param {THING.BaseObject} uuid - UUID参数
 * @param {string} text3 - 普通字符串3
 * @returns {string} 处理结果
 */
processMultipleParams(params) { }
			`;

			wrapper.updateClassDescription(jsdocContent, { validateInterface: false });

			const validUUID = '123e4567-e89b-12d3-a456-426614174000';

			wrapper.callMethod('processMultipleParams', JSON.stringify({
				text1: 'hello',
				text2: 'world',
				uuid: validUUID,
				text3: 'test'
			}));

			// 纯精确类型匹配机制：
			// - UUID 参数有精确匹配，inputTypeChecker 被调1
			// - 其他字符串参数没有精确匹配，不会触发任何转换
			// 总共只有 1 次调用，实现了最佳性能
			expect(checkerCallCount).toBe(1);
		});
	});
});

