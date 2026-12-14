import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker Smart Type Converter Registration', () => {
	let wrapper: InstanceInvoker;

	// 测试
	class TestEntity {
		constructor(
			public id: string,
			public name: string,
			public color: string
		) { }

		/**
		 * 设置实体颜色
		 * @param {object} params - 参数对象
		 * @param {UUID} params.id - 实体ID，UUID格式
		 * @param {ColorCode} params.color - 颜色代码，十六进制格
		 * @returns {Object} 操作结果
		 * @ui
		 */
		setEntityColor(params: { id: string; color: string }): { success: boolean; message: string; receivedId: any; receivedColor: any } {
			return {
				success: true,
				message: `Entity ${params.id} color set to ${params.color}`,
				receivedId: params.id,
				receivedColor: params.color
			};
		}

		/**
		 * 获取实体信息
		 * @param {object} params - 参数对象
		 * @param {ComplexArray} params.items - 复杂数组类型
		 * @returns {Object} 实体信息
		 * @ui
		 */
		getEntityInfo(params: { items: any[] }): { success: boolean; receivedItems: any } {
			return {
				success: true,
				receivedItems: params.items
			};
		}
	}

	beforeEach(() => {
		wrapper = new InstanceInvoker({
			enableValidation: true
		});
		wrapper.setInstance(new TestEntity('test-id', 'Test Entity', '#ff0000'));

		// 设置类描述，InstanceInvoker 能够识别方法
		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {object} params - 参数对象
			 * @param {UUID} params.id - 实体ID，UUID格式
			 * @param {ColorCode} params.color - 颜色代码，十六进制格
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(params) { }

			/**
			 * 获取实体信息
			 * @param {object} params - 参数对象
			 * @param {ComplexArray} params.items - 复杂数组类型
			 * @returns {Object} 实体信息
			 * @ui
			 */
			getEntityInfo(params) { }
		`);
	});

	describe('智能类型别名处理', () => {
		test('简化注册方式：typeAlias 自动使用 originalType', () => {
			// 使用新的简化注册方- 不提typeAlias
			wrapper.registerTypeConverter({
				originalType: 'UUID',
				baseType: 'string',
				// typeAlias 会自动使'UUID'
				inputConverter: (value: unknown) => {
					if (typeof value === 'string' && value.match(/^[0-9a-f-]{36}$/i)) {
						return `CONVERTED_UUID:${value.toUpperCase()}`;
					}
					return value;
				}
			});

			wrapper.registerTypeConverter({
				originalType: 'ColorCode',
				baseType: 'string',
				// typeAlias 会自动使'ColorCode'
				inputConverter: (value: unknown) => {
					if (typeof value === 'string' && value.startsWith('#')) {
						return `CONVERTED_COLOR:${value}`;
					}
					return value;
				}
			});

			// 验证转换器注册成
			const uuidConverter = wrapper.getTypeConverter('UUID');
			const colorConverter = wrapper.getTypeConverter('ColorCode');

			expect(uuidConverter).toBeDefined();
			expect(colorConverter).toBeDefined();

			// 验证 typeAlias 自动设置originalType
			expect(uuidConverter?.typeAlias).toBe('UUID');
			expect(colorConverter?.typeAlias).toBe('ColorCode');
			expect(uuidConverter?.baseType).toBe('string');
			expect(colorConverter?.baseType).toBe('string');
		});

		test('传统注册方式：显式提供不同的 typeAlias', () => {
			// 使用传统注册方式 - 显式提供不同typeAlias
			wrapper.registerTypeConverter({
				originalType: 'ComplexArray',
				baseType: 'array',
				typeAlias: 'string[]', // 显式提供不同typeAlias
				inputConverter: (value: unknown) => {
					if (Array.isArray(value)) {
						return value.map(item => `CONVERTED_ITEM:${item}`);
					}
					return value;
				}
			});

			// 验证转换器注册成
			const converter = wrapper.getTypeConverter('ComplexArray');
			expect(converter).toBeDefined();

			// 验证 typeAlias 使用显式提供的
			expect(converter?.typeAlias).toBe('string[]');
			expect(converter?.baseType).toBe('array');
			expect(converter?.originalType).toBe('ComplexArray');
		});

		test('混合注册方式：同时使用简化和传统方式', async () => {
			// 简化方
			wrapper.registerTypeConverter({
				originalType: 'SimpleType',
				baseType: 'string',
				inputConverter: (value: unknown) => `SIMPLE:${value}`
			});

			// 传统方式
			wrapper.registerTypeConverter({
				originalType: 'ComplexType',
				baseType: 'string',
				typeAlias: 'custom-alias',
				inputConverter: (value: unknown) => `COMPLEX:${value}`
			});

			const simpleConverter = wrapper.getTypeConverter('SimpleType');
			const complexConverter = wrapper.getTypeConverter('ComplexType');

			// 验证简化方式的 typeAlias
			expect(simpleConverter?.typeAlias).toBe('SimpleType');
			expect(simpleConverter?.baseType).toBe('string');

			// 验证传统方式typeAlias
			expect(complexConverter?.typeAlias).toBe('custom-alias');
			expect(complexConverter?.baseType).toBe('string');
		});
	});

	describe('向后兼容性验', () => {
		test('现有的注册方式仍然有', async () => {
			// 这是现有测试中使用的注册方式
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string',
				typeAlias: 'uuid',
				inputConverter: (value: unknown) => {
					if (typeof value === 'string') {
						return `LEGACY_CONVERTED:${value}`;
					}
					return value;
				}
			});

			const converter = wrapper.getTypeConverter('THING.BaseObject');
			expect(converter).toBeDefined();
			expect(converter?.typeAlias).toBe('uuid');
			expect(converter?.baseType).toBe('string');
		});

		test('空字符串 typeAlias 会被 originalType 替换', async () => {
			wrapper.registerTypeConverter({
				originalType: 'TestType',
				baseType: 'string',
				typeAlias: '', // 空字符串应该被替
				inputConverter: (value: unknown) => value
			});

			const converter = wrapper.getTypeConverter('TestType');
			expect(converter).toBeDefined();
			expect(converter?.typeAlias).toBe('TestType'); // 应该使用 originalType
		});

		test('undefined typeAlias 会被 originalType 替换', async () => {
			wrapper.registerTypeConverter({
				originalType: 'AnotherTestType',
				baseType: 'string',
				typeAlias: undefined, // undefined 应该被替
				inputConverter: (value: unknown) => value
			});

			const converter = wrapper.getTypeConverter('AnotherTestType');
			expect(converter).toBeDefined();
			expect(converter?.typeAlias).toBe('AnotherTestType'); // 应该使用 originalType
		});
	});

	describe('类型转换器获取验', () => {
		test('简化注册方式的转换器可以正确获', () => {
			wrapper.registerTypeConverter({
				originalType: 'UUID',
				baseType: 'string',
				inputConverter: (value: unknown) => value
			});

			const converter = wrapper.getTypeConverter('UUID');
			expect(converter).toBeDefined();
			expect(converter?.originalType).toBe('UUID');
			expect(converter?.baseType).toBe('string');
			expect(converter?.typeAlias).toBe('UUID'); // 自动设置originalType
		});
	});
});

