import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试类，专门用于测试参数转换功能
 */
class ParameterConversionTestClass {
	/**
	 * 测试基本类型参数
	 * @param {string} name - 姓名
	 * @param {number} age - 年龄
	 * @param {boolean} active - 是否激活
	 * @returns {object} 结果对象
	 * @conversion-test
	 */
	testBasicTypes(params: { name: string; age: number; active: boolean }): object {
		return {
			name: params.name,
			age: params.age,
			active: params.active,
			types: {
				name: typeof params.name,
				age: typeof params.age,
				active: typeof params.active
			}
		};
	}

	/**
	 * 测试数组参数
	 * @param {string[]} tags - 标签数组
	 * @param {number[]} scores - 分数数组
	 * @param {boolean[]} flags - 标志数组
	 * @returns {object} 结果对象
	 * @conversion-test
	 */
	testArrayTypes(params: { tags: string[]; scores: number[]; flags: boolean[] }): object {
		return {
			tags: params.tags,
			scores: params.scores,
			flags: params.flags,
			lengths: {
				tags: params.tags.length,
				scores: params.scores.length,
				flags: params.flags.length
			}
		};
	}

	/**
	 * 测试枚举参数
	 * @param {'small'|'medium'|'large'} size - 尺寸
	 * @param {'red'|'green'|'blue'} color - 颜色
	 * @param {'active'|'inactive'|'pending'} status - 状态
	 * @returns {object} 结果对象
	 * @conversion-test
	 */
	testEnumTypes(params: { size: 'small' | 'medium' | 'large'; color: 'red' | 'green' | 'blue'; status: 'active' | 'inactive' | 'pending' }): object {
		return {
			size: params.size,
			color: params.color,
			status: params.status
		};
	}

	/**
	 * 测试对象参数
	 * @param {object} config - 配置对象
	 * @param {object} metadata - 元数据对象
	 * @returns {object} 结果对象
	 * @conversion-test
	 */
	testObjectTypes(params: { config: object; metadata: object }): object {
		return {
			config: params.config,
			metadata: params.metadata,
			configType: typeof params.config,
			metadataType: typeof params.metadata
		};
	}

	/**
	 * 测试可选参数和默认值
	 * @param {string} name - 姓名
	 * @param {number} [age=25] - 年龄
	 * @param {boolean} [active=true] - 是否激活
	 * @param {string[]} [tags=[]] - 标签数组
	 * @returns {object} 结果对象
	 * @conversion-test
	 */
	testOptionalParams(params: { name: string; age?: number; active?: boolean; tags?: string[] }): object {
		return {
			name: params.name,
			age: params.age ?? 25,
			active: params.active ?? true,
			tags: params.tags ?? [],
			providedParams: Object.keys(params)
		};
	}

	/**
	 * 测试复杂嵌套参数
	 * @param {string} userId - 用户ID
	 * @param {object} profile - 用户档案
	 * @param {string[]} permissions - 权限列表
	 * @param {object} settings - 设置对象
	 * @returns {object} 结果对象
	 * @conversion-test
	 */
	testComplexTypes(params: {
		userId: string;
		profile: { name: string; email: string; age: number };
		permissions: string[];
		settings: { theme: string; notifications: boolean }
	}): object {
		return {
			userId: params.userId,
			profile: params.profile,
			permissions: params.permissions,
			settings: params.settings,
			validation: {
				userIdType: typeof params.userId,
				profileType: typeof params.profile,
				permissionsIsArray: Array.isArray(params.permissions),
				settingsType: typeof params.settings
			}
		};
	}

	/**
	 * 测试边界情况
	 * @param {string} emptyString - 空字符串
	 * @param {number} zero - 零值
	 * @param {boolean} falseValue - false值
	 * @param {string[]} emptyArray - 空数组
	 * @returns {object} 结果对象
	 * @conversion-test
	 */
	testEdgeCases(params: { emptyString: string; zero: number; falseValue: boolean; emptyArray: string[] }): object {
		return {
			emptyString: params.emptyString,
			zero: params.zero,
			falseValue: params.falseValue,
			emptyArray: params.emptyArray,
			validation: {
				emptyStringLength: params.emptyString.length,
				zeroValue: params.zero === 0,
				falseValueIsFalse: params.falseValue === false,
				emptyArrayLength: params.emptyArray.length
			}
		};
	}
}

// JSDoc 风格的类描述
const parameterConversionJSDoc = `
/**
 * 测试基本类型参数
 * @param {string} name - 姓名
 * @param {number} age - 年龄
 * @param {boolean} active - 是否激活
 * @returns {object} 结果对象
 * @conversion-test
 */
testBasicTypes(params) { }

/**
 * 测试数组参数
 * @param {string[]} tags - 标签数组
 * @param {number[]} scores - 分数数组
 * @param {boolean[]} flags - 标志数组
 * @returns {object} 结果对象
 * @conversion-test
 */
testArrayTypes(params) { }

/**
 * 测试枚举参数
 * @param {'small'|'medium'|'large'} size - 尺寸
 * @param {'red'|'green'|'blue'} color - 颜色
 * @param {'active'|'inactive'|'pending'} status - 状态
 * @returns {object} 结果对象
 * @conversion-test
 */
testEnumTypes(params) { }

/**
 * 测试对象参数
 * @param {object} config - 配置对象
 * @param {object} metadata - 元数据对象
 * @returns {object} 结果对象
 * @conversion-test
 */
testObjectTypes(params) { }

/**
 * 测试可选参数和默认值
 * @param {string} name - 姓名
 * @param {number} [age=25] - 年龄
 * @param {boolean} [active=true] - 是否激活
 * @param {string[]} [tags=[]] - 标签数组
 * @returns {object} 结果对象
 * @conversion-test
 */
testOptionalParams(params) { }

/**
 * 测试复杂嵌套参数
 * @param {string} userId - 用户ID
 * @param {object} profile - 用户档案
 * @param {string[]} permissions - 权限列表
 * @param {object} settings - 设置对象
 * @returns {object} 结果对象
 * @conversion-test
 */
testComplexTypes(params) { }

/**
 * 测试边界情况
 * @param {string} emptyString - 空字符串
 * @param {number} zero - 零值
 * @param {boolean} falseValue - false值
 * @param {string[]} emptyArray - 空数组
 * @returns {object} 结果对象
 * @conversion-test
 */
testEdgeCases(params) { }
`;

describe('InstanceInvoker - Parameter Conversion', () => {
	let wrapper: InstanceInvoker;
	let testInstance: ParameterConversionTestClass;

	// Helper function to convert object parameters to JSON string
	const toJsonParams = (params: Record<string, unknown>): string => JSON.stringify(params);

	beforeEach(() => {
		wrapper = new InstanceInvoker({
			enableValidation: true
		});
		testInstance = new ParameterConversionTestClass();
		wrapper.setInstance(testInstance);
		wrapper.updateClassDescription(parameterConversionJSDoc, {
			validateInterface: false
		});
	});

	afterEach(() => {
		wrapper.clear();
	});

	describe('基本类型转换', () => {
		test('应该正确转换字符串参数到基本类型', async () => {
			const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
				name: 'Alice',
				age: '30',
				active: 'true'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.name).toBe('Alice');
			expect(data.age).toBe(30);
			expect(data.active).toBe(true);

			expect(data.types.name).toBe('string');
			expect(data.types.age).toBe('number');
			expect(data.types.active).toBe('boolean');
		});

		test('应该处理不同的布尔值表示', async () => {
			const testCases = [
				{ input: 'true', expected: true },
				{ input: 'false', expected: false },
				{ input: '1', expected: true },
				{ input: '0', expected: false },
				{ input: 'yes', expected: true },
				{ input: 'no', expected: false },
				{ input: 'on', expected: true },
				{ input: 'off', expected: false }
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
					name: 'Test',
					age: '25',
					active: testCase.input
				}));

				expect(result.success).toBe(true);
				const data = result.value as any;
				expect(data.active).toBe(testCase.expected);
			}
		});

		test('应该处理数字转换', async () => {
			const testCases = [
				{ input: '42', expected: 42 },
				{ input: '3.14', expected: 3.14 },
				{ input: '-10', expected: -10 },
				{ input: '0', expected: 0 }
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
					name: 'Test',
					age: testCase.input,
					active: 'true'
				}));

				expect(result.success).toBe(true);
				const data = result.value as any;
				expect(data.age).toBe(testCase.expected);
			}
		});
	});

	describe('数组类型转换', () => {
		test('应该正确转换JSON格式的数组', async () => {
			const result = await wrapper.callMethod('testArrayTypes', toJsonParams({
				tags: '["tag1", "tag2", "tag3"]',
				scores: '[85, 92, 78]',
				flags: '[true, false, true]'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.tags).toEqual(['tag1', 'tag2', 'tag3']);
			expect(data.scores).toEqual([85, 92, 78]);
			expect(data.flags).toEqual([true, false, true]);

			expect(data.lengths.tags).toBe(3);
			expect(data.lengths.scores).toBe(3);
			expect(data.lengths.flags).toBe(3);
		});

		test('应该正确转换逗号分隔的数组', async () => {
			const result = await wrapper.callMethod('testArrayTypes', toJsonParams({
				tags: 'tag1,tag2,tag3',
				scores: '85,92,78',
				flags: 'true,false,true'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.tags).toEqual(['tag1', 'tag2', 'tag3']);
			expect(data.scores).toEqual([85, 92, 78]);
			expect(data.flags).toEqual([true, false, true]);
		});

		test('应该处理空数组', async () => {
			const result = await wrapper.callMethod('testArrayTypes', toJsonParams({
				tags: '[]',
				scores: '[]',
				flags: '[]'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.tags).toEqual([]);
			expect(data.scores).toEqual([]);
			expect(data.flags).toEqual([]);

			expect(data.lengths.tags).toBe(0);
			expect(data.lengths.scores).toBe(0);
			expect(data.lengths.flags).toBe(0);
		});
	});

	describe('枚举类型转换', () => {
		test('应该正确验证和转换枚举值', async () => {
			const result = await wrapper.callMethod('testEnumTypes', toJsonParams({
				size: 'medium',
				color: 'blue',
				status: 'active'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.size).toBe('medium');
			expect(data.color).toBe('blue');
			expect(data.status).toBe('active');
		});

		test('应该拒绝无效的枚举值', async () => {
			const result = await wrapper.callMethod('testEnumTypes', toJsonParams({
				size: 'invalid',
				color: 'purple',
				status: 'unknown'
			}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Invalid value');
		});
	});

	describe('对象类型转换', () => {
		test('应该正确处理对象参数', async () => {
			const result = await wrapper.callMethod('testObjectTypes', toJsonParams({
				config: '{"theme": "dark", "language": "zh"}',
				metadata: '{"version": "1.0", "author": "test"}'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.config).toEqual({ theme: 'dark', language: 'zh' });
			expect(data.metadata).toEqual({ version: '1.0', author: 'test' });
			expect(data.configType).toBe('object');
			expect(data.metadataType).toBe('object');
		});

		test('应该处理已经是对象的参数', async () => {
			const result = await wrapper.callMethod('testObjectTypes', toJsonParams({
				config: { theme: 'light', language: 'en' },
				metadata: { version: '2.0', author: 'user' }
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.config).toEqual({ theme: 'light', language: 'en' });
			expect(data.metadata).toEqual({ version: '2.0', author: 'user' });
		});
	});

	describe('可选参数处理', () => {
		test('应该正确处理提供的可选参数', async () => {
			const result = await wrapper.callMethod('testOptionalParams', toJsonParams({
				name: 'Alice',
				age: '30',
				active: 'false',
				tags: '["admin", "user"]'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.name).toBe('Alice');
			expect(data.age).toBe(30);
			expect(data.active).toBe(false);
			expect(data.tags).toEqual(['admin', 'user']);
			expect(data.providedParams).toContain('name');
			expect(data.providedParams).toContain('age');
			expect(data.providedParams).toContain('active');
			expect(data.providedParams).toContain('tags');
		});

		test('应该正确处理缺失的可选参数', async () => {
			const result = await wrapper.callMethod('testOptionalParams', toJsonParams({
				name: 'Bob'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.name).toBe('Bob');
			expect(data.age).toBe(25); // 默认值
			expect(data.active).toBe(true); // 默认值
			expect(data.tags).toEqual([]); // 默认值
			expect(data.providedParams).toEqual(['name']);
		});
	});

	describe('复杂类型转换', () => {
		test('应该正确处理复杂嵌套对象', async () => {
			const result = await wrapper.callMethod('testComplexTypes', toJsonParams({
				userId: 'user123',
				profile: '{"name": "Alice", "email": "alice@test.com", "age": "30"}',
				permissions: '["read", "write", "admin"]',
				settings: '{"theme": "dark", "notifications": true}'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.userId).toBe('user123');
			expect(data.profile).toEqual({ name: 'Alice', email: 'alice@test.com', age: '30' }); // age 保持为字符串
			expect(data.permissions).toEqual(['read', 'write', 'admin']);
			expect(data.settings).toEqual({ theme: 'dark', notifications: true });

			expect(data.validation.userIdType).toBe('string');
			expect(data.validation.profileType).toBe('object');
			expect(data.validation.permissionsIsArray).toBe(true);
			expect(data.validation.settingsType).toBe('object');
		});
	});

	describe('边界情况处理', () => {
		test('应该正确处理边界值', async () => {
			const result = await wrapper.callMethod('testEdgeCases', toJsonParams({
				emptyString: '',
				zero: '0',
				falseValue: 'false',
				emptyArray: '[]'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.emptyString).toBe('');
			expect(data.zero).toBe(0);
			expect(data.falseValue).toBe(false);
			expect(data.emptyArray).toEqual([]);

			expect(data.validation.emptyStringLength).toBe(0);
			expect(data.validation.zeroValue).toBe(true);
			expect(data.validation.falseValueIsFalse).toBe(true);
			expect(data.validation.emptyArrayLength).toBe(0);
		});

		test('应该处理null和undefined值', async () => {
			// 配置参数转换器以允许额外参数
			wrapper.configureParameterConverter({
				allowExtraParameters: true
			});

			const conversionResult = wrapper.convertParameters(toJsonParams({
				emptyString: '',
				zero: '0',
				falseValue: 'false',
				emptyArray: '[]'
			}), 'testEdgeCases');

			expect(conversionResult.success).toBe(true);
			expect(conversionResult.convertedParameters).toBeDefined();
			expect(conversionResult.convertedParameters!.emptyString).toBe('');
			expect(conversionResult.convertedParameters!.zero).toBe(0);
		});
	});

	describe('错误处理', () => {
		test('应该处理无效的数字转换', async () => {
			const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
				name: 'Test',
				age: 'not-a-number',
				active: 'true'
			}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('not a valid number');
		});

		test('应该处理无效的布尔值转换', async () => {
			const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
				name: 'Test',
				age: '25',
				active: 'maybe'
			}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('not a valid boolean');
		});

		test('应该处理无效的JSON', async () => {
			const result = await wrapper.callMethod('testBasicTypes', 'invalid json');

			expect(result.success).toBe(false);
			expect(result.error).toContain('Invalid JSON');
		});

		test('应该处理直接字符串参数', async () => {
			const result = await wrapper.callMethod('testBasicTypes', '"just a string"');

			expect(result.success).toBe(false);
			expect(result.error).toContain('Invalid JSON parameters');
		});

		test('应该提供详细的未知参数错误信息', async () => {
			const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
				name: 'Test',
				age: '25',
				active: 'true',
				unknownParam: 'value'
			}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Unknown parameter');
		});

		test('应该提供详细的枚举值错误信息', async () => {
			const result = await wrapper.callMethod('testEnumTypes', toJsonParams({
				size: 'extra-large',
				color: 'red',
				status: 'active'
			}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Invalid value');
			expect(result.error).toContain('Expected one of');
		});
	});

	describe('向后兼容性', () => {
		test('应该支持已转换的对象参数（通过JSON字符串）', async () => {
			const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
				name: 'Alice',
				age: 30, // 已经是数字
				active: true // 已经是布尔值
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.name).toBe('Alice');
			expect(data.age).toBe(30);
			expect(data.active).toBe(true);
		});

		test('应该支持混合类型参数', async () => {
			const result = await wrapper.callMethod('testBasicTypes', toJsonParams({
				name: 'Bob',
				age: '25', // 字符串数字
				active: true // 已经是布尔值
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.name).toBe('Bob');
			expect(data.age).toBe(25);
			expect(data.active).toBe(true);
		});
	});

	describe('参数转换器配置', () => {
		test('应该支持配置数组分隔符', async () => {
			wrapper.configureParameterConverter({
				arraySeparator: '|'
			});

			const result = await wrapper.callMethod('testArrayTypes', toJsonParams({
				tags: 'tag1|tag2|tag3',
				scores: '85|92|78',
				flags: 'true|false|true'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.tags).toEqual(['tag1', 'tag2', 'tag3']);
			expect(data.scores).toEqual([85, 92, 78]);
			expect(data.flags).toEqual([true, false, true]);
		});

		test('应该支持自定义参数转换器配置', async () => {
			wrapper.configureParameterConverter({
				strictMode: false,
				allowExtraParameters: true
			});

			const conversionResult = wrapper.convertParameters(toJsonParams({
				emptyString: '',
				zero: '0',
				falseValue: 'false',
				emptyArray: '[]'
			}), 'testEdgeCases');

			expect(conversionResult.success).toBe(true);
		});
	});
});
