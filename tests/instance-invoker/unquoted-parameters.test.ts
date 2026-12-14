import { InstanceInvoker } from '@/instance-invoker';

/**
 * Test class for unquoted parameter handling
 * 
 * This test suite specifically addresses the issue where LLMs generate
 * function calls with unquoted string parameters that should be treated as strings.
 */
class UnquotedParameterTestClass {
	/**
	 * 切换主题菜单
	 * @param {'综合概览'|'液冷管理'|'配电管理'|'网络管理'} menu 业务主题菜单名称 (必填)
	 * @returns {Object} 操作结果 {success: boolean, message: string}
	 * @ui
	 */
	switchToMenu(menu: string): any {
		return {
			success: true,
			message: `Switched to menu: ${menu}`,
			receivedValue: menu,
			receivedType: typeof menu,
			isString: typeof menu === 'string'
		};
	}

	/**
	 * 设置实体颜色
	 * @param {string} color 颜色�?
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setColor(color: string): any {
		return {
			success: true,
			message: `Color set to: ${color}`,
			receivedValue: color,
			receivedType: typeof color,
			isString: typeof color === 'string'
		};
	}

	/**
	 * 创建实体
	 * @param {string} name 实体名称
	 * @param {string} type 实体类型
	 * @returns {Object} 创建结果
	 * @ui
	 */
	createEntity(name: string, type: string): any {
		return {
			success: true,
			message: `Created entity: ${name} of type ${type}`,
			receivedName: name,
			receivedNameType: typeof name,
			receivedType: type,
			receivedTypeType: typeof type
		};
	}

	/**
	 * 设置多个属�?
	 * @param {string} name 名称
	 * @param {number} count 数量
	 * @param {boolean} enabled 是否启用
	 * @returns {Object} 设置结果
	 * @ui
	 */
	setProperties(name: string, count: number, enabled: boolean): any {
		return {
			success: true,
			receivedName: name,
			receivedNameType: typeof name,
			receivedCount: count,
			receivedCountType: typeof count,
			receivedEnabled: enabled,
			receivedEnabledType: typeof enabled
		};
	}
}

/**
 * InstanceInvoker Unquoted Parameter Tests
 * 
 * This test suite addresses the critical issue where LLMs generate function calls
 * with unquoted string parameters that need to be properly handled as strings.
 * 
 * Examples of problematic input:
 * - switchToMenu(网络管理) - should be treated as switchToMenu("网络管理")
 * - setColor(red) - should be treated as setColor("red")
 * - createEntity(MyEntity, Cube) - should be treated as createEntity("MyEntity", "Cube")
 */
describe('InstanceInvoker Unquoted Parameter Handling', () => {
	let wrapper: InstanceInvoker;
	let testInstance: UnquotedParameterTestClass;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		testInstance = new UnquotedParameterTestClass();
		wrapper.setInstance(testInstance);

		wrapper.updateClassDescription(`
			/**
			 * 切换主题菜单
			 * @param {'综合概览'|'液冷管理'|'配电管理'|'网络管理'} menu 业务主题菜单名称 (必填)
			 * @returns {Object} 操作结果 {success: boolean, message: string}
			 * @ui
			 */
			switchToMenu(menu) { }

			/**
			 * 设置实体颜色
			 * @param {string} color 颜色�?
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setColor(color) { }

			/**
			 * 创建实体
			 * @param {string} name 实体名称
			 * @param {string} type 实体类型
			 * @returns {Object} 创建结果
			 * @ui
			 */
			createEntity(name, type) { }

			/**
			 * 设置多个属�?
			 * @param {string} name 名称
			 * @param {number} count 数量
			 * @param {boolean} enabled 是否启用
			 * @returns {Object} 设置结果
			 * @ui
			 */
			setProperties(name, count, enabled) { }
		`);
	});

	describe('Single Parameter Unquoted Strings', () => {
		test('should handle unquoted Chinese characters as strings', async () => {
			const testCases = [
				{ input: 'switchToMenu(网络管理)', expected: '网络管理' },
				{ input: 'switchToMenu(综合概览)', expected: '综合概览' },
				{ input: 'switchToMenu(液冷管理)', expected: '液冷管理' },
				{ input: 'switchToMenu(配电管理)', expected: '配电管理' }
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('switchToMenu', testCase.input);

				expect(result.success).toBe(true);
				expect(result.value).toBeDefined();

				const data = result.value as any;
				expect(data.receivedValue).toBe(testCase.expected);
				expect(data.receivedType).toBe('string');
				expect(data.isString).toBe(true);
			}
		});

		test('should handle unquoted English strings as strings', async () => {
			const testCases = [
				{ input: 'setColor(red)', expected: 'red' },
				{ input: 'setColor(blue)', expected: 'blue' },
				{ input: 'setColor(green)', expected: 'green' },
				{ input: 'setColor(NetworkManagement)', expected: 'NetworkManagement' }
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('setColor', testCase.input);

				expect(result.success).toBe(true);
				expect(result.value).toBeDefined();

				const data = result.value as any;
				expect(data.receivedValue).toBe(testCase.expected);
				expect(data.receivedType).toBe('string');
				expect(data.isString).toBe(true);
			}
		});
	});

	describe('Multi-Parameter Unquoted Strings', () => {
		test('should handle unquoted parameters in multi-parameter methods', async () => {
			const testCases = [
				{
					input: 'createEntity(MyEntity, Cube)',
					expectedName: 'MyEntity',
					expectedType: 'Cube'
				},
				{
					input: 'createEntity(实体名称, 立方)',
					expectedName: '实体名称',
					expectedType: '立方'
				},
				{
					input: 'createEntity(TestEntity, SphereType)',
					expectedName: 'TestEntity',
					expectedType: 'SphereType'
				}
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('createEntity', testCase.input);

				expect(result.success).toBe(true);
				expect(result.value).toBeDefined();

				const data = result.value as any;
				expect(data.receivedName).toBe(testCase.expectedName);
				expect(data.receivedNameType).toBe('string');
				expect(data.receivedType).toBe(testCase.expectedType);
				expect(data.receivedTypeType).toBe('string');
			}
		});

		test('should handle mixed unquoted parameters with different types', async () => {
			const testCases = [
				{
					input: 'setProperties(TestName, 5, true)',
					expectedName: 'TestName',
					expectedCount: 5,
					expectedEnabled: true
				},
				{
					input: 'setProperties(测试名称, 10, false)',
					expectedName: '测试名称',
					expectedCount: 10,
					expectedEnabled: false
				}
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('setProperties', testCase.input);

				expect(result.success).toBe(true);
				expect(result.value).toBeDefined();

				const data = result.value as any;
				expect(data.receivedName).toBe(testCase.expectedName);
				expect(data.receivedNameType).toBe('string');
				expect(data.receivedCount).toBe(testCase.expectedCount);
				expect(data.receivedCountType).toBe('number');
				expect(data.receivedEnabled).toBe(testCase.expectedEnabled);
				expect(data.receivedEnabledType).toBe('boolean');
			}
		});
	});

	describe('Edge Cases and Mixed Formats', () => {
		test('should handle mixed quoted and unquoted parameters', async () => {
			const testCases = [
				{
					input: 'createEntity("QuotedName", UnquotedType)',
					expectedName: 'QuotedName',
					expectedType: 'UnquotedType'
				},
				{
					input: 'createEntity(UnquotedName, "QuotedType")',
					expectedName: 'UnquotedName',
					expectedType: 'QuotedType'
				}
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('createEntity', testCase.input);

				expect(result.success).toBe(true);
				expect(result.value).toBeDefined();

				const data = result.value as any;
				expect(data.receivedName).toBe(testCase.expectedName);
				expect(data.receivedNameType).toBe('string');
				expect(data.receivedType).toBe(testCase.expectedType);
				expect(data.receivedTypeType).toBe('string');
			}
		});

		test('should handle parameters with spaces and special characters', async () => {
			const testCases = [
				{ input: 'setColor(Network_Management)', expected: 'Network_Management' },
				{ input: 'setColor(test-color)', expected: 'test-color' },
				{ input: 'setColor(color123)', expected: 'color123' }
			];

			for (const testCase of testCases) {
				const result = await wrapper.callMethod('setColor', testCase.input);

				expect(result.success).toBe(true);
				expect(result.value).toBeDefined();

				const data = result.value as any;
				expect(data.receivedValue).toBe(testCase.expected);
				expect(data.receivedType).toBe('string');
			}
		});
	});
});

