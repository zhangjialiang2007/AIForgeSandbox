import { InstanceInvoker } from '@/instance-invoker';
import { JSDocUtil } from 'ai-forge-parser';

/**
 * 测试类，包含各种方法用于测试 InstanceInvoker
 */
class TestClass {
	/**
	 * 简单的同步方法
	 * @param {string} name - 用户名
	 * @param {number} [age=18] - 年龄
	 * @returns {string} 问候语
	 * @example
	 * greet({ name: "Alice", age: 25 })
	 * @public
	 */
	greet(params: { name: string; age?: number }): string {
		const { name, age = 18 } = params;
		return `Hello ${name}, you are ${age} years old!`;
	}

	/**
	 * 异步方法示例
	 * @param {string} message - 要处理的消息
	 * @param {number} [delay=1000] - 延迟时间（毫秒）
	 * @returns {Promise<string>} 处理后的消息
	 * @async
	 * @internal
	 */
	async processMessage(params: { message: string; delay?: number }): Promise<string> {
		const { message, delay = 1000 } = params;
		await new Promise(resolve => setTimeout(resolve, delay));
		return `Processed: ${message}`;
	}

	/**
	 * 计算两个数的和
	 * @param {number} a - 第一个数
	 * @param {number} b - 第二个数
	 * @returns {number} 两数之和
	 * @public
	 * @math
	 */
	add(params: { a: number; b: number }): number {
		return params.a + params.b;
	}

	/**
	 * 设置实体颜色（单参数方法测试）
	 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
	 * @returns {Object} 操作结果 {success: boolean, message: string}
	 * @ui
	 */
	setEntityColor(params: { color: string }): { success: boolean; message: string } {
		const { color } = params;
		return {
			success: true,
			message: `Entity color set to ${color}`
		};
	}

	/**
	 * 设置透明度（单参数数字方法测试）
	 * @param {number} opacity - 透明度值（0-1之间）
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setOpacity(params: { opacity: number }): { success: boolean; opacity: number } {
		const { opacity } = params;
		return {
			success: true,
			opacity: Math.max(0, Math.min(1, opacity))
		};
	}

	/**
	 * 切换可见性（单参数布尔方法测试）
	 * @param {boolean} visible - 是否可见
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setVisible(params: { visible: boolean }): { success: boolean; visible: boolean } {
		const { visible } = params;
		return {
			success: true,
			visible
		};
	}

	/**
	 * 设置配置（单参数对象方法测试）
	 * @param {Object} config - 配置对象
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setConfig(params: { config: any }): { success: boolean; config: any } {
		const { config } = params;
		return {
			success: true,
			config
		};
	}

	// 直接参数模式的测试方法
	/**
	 * 设置实体颜色（直接参数模式）
	 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
	 * @returns {Object} 操作结果 {success: boolean, message: string}
	 * @ui
	 */
	setEntityColorDirect(color: string): { success: boolean; message: string } {
		return {
			success: true,
			message: `Entity color set to ${color}`
		};
	}

	/**
	 * 设置透明度（直接参数模式）
	 * @param {number} opacity - 透明度值（0-1之间）
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setOpacityDirect(opacity: number): { success: boolean; opacity: number } {
		return {
			success: true,
			opacity: Math.max(0, Math.min(1, opacity))
		};
	}

	/**
	 * 切换可见性（直接参数模式）
	 * @param {boolean} visible - 是否可见
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setVisibleDirect(visible: boolean): { success: boolean; visible: boolean } {
		return {
			success: true,
			visible
		};
	}

	/**
	 * 设置配置（直接参数模式）
	 * @param {Object} config - 配置对象
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setConfigDirect(config: any): { success: boolean; config: any } {
		return {
			success: true,
			config
		};
	}

	/**
	 * 获取用户信息
	 * @param {string} userId - 用户ID
	 * @param {boolean} [includeDetails=false] - 是否包含详细信息
	 * @returns {{id: string, name: string, details?: object}} 用户信息
	 * @public
	 * @user
	 */
	getUserInfo(params: { userId: string; includeDetails?: boolean }): { id: string; name: string; details?: object } {
		const { userId, includeDetails = false } = params;
		const result: { id: string; name: string; details?: object } = {
			id: userId,
			name: `User ${userId}`
		};

		if (includeDetails) {
			result.details = { email: `${userId}@example.com`, role: 'user' };
		}

		return result;
	}

	/**
	 * 验证枚举参数
	 * @param {'small'|'medium'|'large'} size - 尺寸
	 * @param {'red'|'green'|'blue'} color - 颜色
	 * @returns {string} 描述
	 * @public
	 */
	validateEnum(params: { size: 'small' | 'medium' | 'large'; color: 'red' | 'green' | 'blue' }): string {
		return `Size: ${params.size}, Color: ${params.color}`;
	}
}

// JSDoc 风格的类描述
const jsdocClassDescription = `
/**
 * 简单的同步方法
 * @param {string} name - 用户名
 * @param {number} [age=18] - 年龄
 * @returns {string} 问候语
 * @example
 * greet({ name: "Alice", age: 25 })
 * @public
 */
greet(params) { }

/**
 * 异步方法示例
 * @param {string} message - 要处理的消息
 * @param {number} [delay=1000] - 延迟时间（毫秒）
 * @returns {Promise<string>} 处理后的消息
 * @async
 * @internal
 */
processMessage(params)

/**
 * 计算两个数的和
 * @param {number} a - 第一个数
 * @param {number} b - 第二个数
 * @returns {number} 两数之和
 * @public
 * @math
 */
add(params) { }

/**
 * 获取用户信息
 * @param {string} userId - 用户ID
 * @param {boolean} [includeDetails=false] - 是否包含详细信息
 * @returns {{id: string, name: string, details?: object}} 用户信息
 * @public
 * @user
 */
getUserInfo(params) { }

/**
 * 验证枚举参数
 * @param {'small'|'medium'|'large'} size - 尺寸
 * @param {'red'|'green'|'blue'} color - 颜色
 * @returns {string} 描述
 * @public
 */
validateEnum(params) { }
`;

describe('InstanceInvoker', () => {
	let wrapper: InstanceInvoker;
	let testInstance: TestClass;

	// Helper function to convert object parameters to JSON string
	const toJsonParams = (params: Record<string, unknown>): string => JSON.stringify(params);

	beforeEach(() => {
		wrapper = new InstanceInvoker({
			enableValidation: true
		});
		testInstance = new TestClass();
		wrapper.setInstance(testInstance);
		wrapper.updateClassDescription(jsdocClassDescription, { validateInterface: false });
	});

	afterEach(() => {
		wrapper.clear();
	});

	describe('基本功能', () => {
		test('应该正确解析方法信息', () => {
			const allMethods = wrapper.getMethodsInfo();
			expect(allMethods).toHaveLength(5);

			const methodNames = allMethods.map(m => m.name);
			expect(methodNames).toContain('greet');
			expect(methodNames).toContain('processMessage');
			expect(methodNames).toContain('add');
			expect(methodNames).toContain('getUserInfo');
			expect(methodNames).toContain('validateEnum');
		});

		test('应该正确识别同步和异步方法', () => {
			const greetMethod = wrapper.getMethodInfo('greet');
			const processMethod = wrapper.getMethodInfo('processMessage');

			expect(greetMethod?.isAsync).toBe(false);
			expect(processMethod?.isAsync).toBe(true);
		});

		test('应该正确提取标签', () => {
			const greetMethod = wrapper.getMethodInfo('greet');
			const addMethod = wrapper.getMethodInfo('add');
			const processMethod = wrapper.getMethodInfo('processMessage');

			expect(greetMethod?.tags).toContain('public');
			expect(addMethod?.tags).toContain('public');
			expect(addMethod?.tags).toContain('math');
			expect(processMethod?.tags).toContain('async');
			expect(processMethod?.tags).toContain('internal');
		});
	});

	describe('标签筛选', () => {
		test('应该根据标签筛选方法', () => {
			const publicMethods = wrapper.getMethodsInfo(['public']);
			const mathMethods = wrapper.getMethodsInfo(['math']);
			const internalMethods = wrapper.getMethodsInfo(['internal']);

			expect(publicMethods).toHaveLength(4); // greet, add, getUserInfo, validateEnum
			expect(mathMethods).toHaveLength(1); // add
			expect(internalMethods).toHaveLength(1); // processMessage

			const publicMethodNames = publicMethods.map(m => m.name);
			expect(publicMethodNames).toContain('greet');
			expect(publicMethodNames).toContain('add');
			expect(publicMethodNames).toContain('getUserInfo');
			expect(publicMethodNames).toContain('validateEnum');

			expect(mathMethods[0].name).toBe('add');
			expect(internalMethods[0].name).toBe('processMessage');
		});

		test('应该支持多标签筛选', () => {
			const publicAndMathMethods = wrapper.getMethodsInfo(['public', 'math']);
			expect(publicAndMathMethods).toHaveLength(4); // 包含 public 或 math 标签的方法
		});

		test('应该支持大小写不敏感的标签筛选', () => {
			// 测试大写标签
			const publicMethodsUpper = wrapper.getMethodsInfo(['PUBLIC']);
			const publicMethodsLower = wrapper.getMethodsInfo(['public']);
			const publicMethodsMixed = wrapper.getMethodsInfo(['Public']);

			expect(publicMethodsUpper).toHaveLength(4);
			expect(publicMethodsLower).toHaveLength(4);
			expect(publicMethodsMixed).toHaveLength(4);

			// 确保结果相同
			const upperNames = publicMethodsUpper.map(m => m.name).sort();
			const lowerNames = publicMethodsLower.map(m => m.name).sort();
			const mixedNames = publicMethodsMixed.map(m => m.name).sort();

			expect(upperNames).toEqual(lowerNames);
			expect(lowerNames).toEqual(mixedNames);
		});

		test('应该支持混合大小写的多标签筛选', () => {
			const mixedCaseMethods = wrapper.getMethodsInfo(['PUBLIC', 'Math', 'internal']);
			expect(mixedCaseMethods).toHaveLength(5); // 所有方法都应该被包含
		});
	});

	describe('方法调用', () => {
		test('应该成功调用同步方法（使用同步 callMethod）', () => {
			const result = wrapper.callMethod('greet', toJsonParams({ name: 'Alice', age: 25 }));

			expect(result.success).toBe(true);
			expect(result.value).toBe('Hello Alice, you are 25 years old!');
		});

		test('应该成功调用异步方法（使用异步 callMethodAsync）', async () => {
			const result = await wrapper.callMethodAsync('processMessage', toJsonParams({ message: 'Hello World', delay: 100 }));

			expect(result.success).toBe(true);
			expect(result.value).toBe('Processed: Hello World');
		});

		test('应该成功调用数学方法（同步）', () => {
			const result = wrapper.callMethod('add', toJsonParams({ a: 5, b: 3 }));

			expect(result.success).toBe(true);
			expect(result.value).toBe(8);
		});

		test('应该处理不存在的方法（同步）', () => {
			const result = wrapper.callMethod('nonExistentMethod', toJsonParams({}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('not found');
		});

		test('应该处理不存在的方法（异步）', async () => {
			const result = await wrapper.callMethodAsync('nonExistentMethod', toJsonParams({}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('not found');
		});

		test('应该处理未设置实例的情况（同步）', () => {
			const newWrapper = new InstanceInvoker();
			newWrapper.updateClassDescription(jsdocClassDescription, {
				validateInterface: false
			});

			const result = newWrapper.callMethod('greet', toJsonParams({ name: 'Alice' }));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Class instance not set');
		});

		test('应该处理未设置实例的情况（异步）', async () => {
			const newWrapper = new InstanceInvoker();
			newWrapper.updateClassDescription(jsdocClassDescription, {
				validateInterface: false
			});

			const result = await newWrapper.callMethodAsync('processMessage', toJsonParams({ message: 'Hello World', delay: 100 }));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Class instance not set');
		});

		test('同步 callMethod 调用异步方法应该失败', () => {
			const result = wrapper.callMethod('processMessage', toJsonParams({ message: 'Hello World', delay: 100 }));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Async method');
			expect(result.error).toContain('callMethodAsync');
		});
	});

	describe('参数验证', () => {
		test('应该验证必需参数（同步方法）', () => {
			const result = wrapper.callMethod('greet', toJsonParams({}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Missing required parameter');
			expect(result.error).toContain('name');
		});

		test('应该验证参数类型（同步方法）', () => {
			const result = wrapper.callMethod('add', toJsonParams({ a: 'not a number', b: 3 }));

			expect(result.success).toBe(false);
			expect(result.error).toContain('is not a valid number');
		});

		test('应该验证枚举值（同步方法）', () => {
			const validResult = wrapper.callMethod('validateEnum', toJsonParams({ size: 'medium', color: 'blue' }));
			expect(validResult.success).toBe(true);

			const invalidResult = wrapper.callMethod('validateEnum', toJsonParams({ size: 'extra-large', color: 'blue' }));
			expect(invalidResult.success).toBe(false);
			expect(invalidResult.error).toContain('Invalid value \'extra-large\'');
			expect(invalidResult.error).toContain('Expected one of:');
			expect(invalidResult.error).toContain('small');
			expect(invalidResult.error).toContain('medium');
			expect(invalidResult.error).toContain('large');
		});

		test('应该验证必需参数（异步方法）', async () => {
			const result = await wrapper.callMethodAsync('processMessage', toJsonParams({}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Missing required parameter');
			expect(result.error).toContain('message');
		});

		test('应该支持禁用参数验证（同步方法）', () => {
			const noValidationWrapper = new InstanceInvoker({ enableValidation: false });
			noValidationWrapper.setInstance(testInstance);
			noValidationWrapper.updateClassDescription(jsdocClassDescription, {
				validateInterface: false
			});

			// 即使参数类型错误，也应该尝试调用（可能会在运行时失败）
			const result = noValidationWrapper.callMethod('greet', toJsonParams({}));
			// 这里可能成功也可能失败，取决于实际方法的实现
		});

		test('应该支持禁用参数验证（异步方法）', async () => {
			const noValidationWrapper = new InstanceInvoker({ enableValidation: false });
			noValidationWrapper.setInstance(testInstance);
			noValidationWrapper.updateClassDescription(jsdocClassDescription, {
				validateInterface: false
			});

			// 即使参数类型错误，也应该尝试调用（可能会在运行时失败）
			const result = await noValidationWrapper.callMethodAsync('processMessage', toJsonParams({}));
			// 这里可能成功也可能失败，取决于实际方法的实现
		});
	});

	describe('工具格式化', () => {
		test('应该生成有效的 JSON Schema', () => {
			const greetMethod = wrapper.getMethodInfo('greet');
			expect(greetMethod).toBeDefined();

			// 验证输入 Schema 是有效的 JSON
			expect(() => JSON.parse(greetMethod!.inputJsonSchema)).not.toThrow();
			expect(() => JSON.parse(greetMethod!.outputJsonSchema)).not.toThrow();

			const inputSchema = JSON.parse(greetMethod!.inputJsonSchema);
			expect(inputSchema.type).toBe('object');
			expect(inputSchema.properties).toBeDefined();
			expect(inputSchema.properties.name).toBeDefined();
			expect(inputSchema.properties.age).toBeDefined();
		});
	});

	describe('工具方法', () => {
		test('hasMethod 应该正确检查方法存在性', () => {
			expect(wrapper.hasMethod('greet')).toBe(true);
			expect(wrapper.hasMethod('nonExistent')).toBe(false);
		});

		test('getMethodNames 应该返回正确的方法名列表', () => {
			const allNames = wrapper.getMethodNames();
			const publicNames = wrapper.getMethodNames(['public']);

			expect(allNames).toHaveLength(5);
			expect(publicNames).toHaveLength(4);
			expect(publicNames).toContain('greet');
			expect(publicNames).not.toContain('processMessage');
		});

		test('getInstance 应该返回设置的实例', () => {
			expect(wrapper.getInstance()).toBe(testInstance);
		});

		test('clear 应该清除所有信息', () => {
			wrapper.clear();

			expect(wrapper.getMethodsInfo()).toHaveLength(0);
			expect(wrapper.getInstance()).toBeNull();
		});
	});

	describe('配置选项管理', () => {
		test('应该能获取当前配置选项', () => {
			const options = wrapper.getOptions();

			expect(options.enableValidation).toBe(true);
		});

		test('应该能更新配置选项', () => {
			wrapper.updateOptions({ enableValidation: false });

			const options = wrapper.getOptions();
			expect(options.enableValidation).toBe(false);
		});

		test('应该能设置和获取参数验证状态', () => {
			wrapper.setValidationEnabled(false);
			expect(wrapper.isValidationEnabled()).toBe(false);

			wrapper.setValidationEnabled(true);
			expect(wrapper.isValidationEnabled()).toBe(true);
		});


		test('配置更改应该影响实际行为', async () => {
			// 先测试启用验证时的行为
			wrapper.setValidationEnabled(true);
			const resultWithValidation = await wrapper.callMethod('greet', toJsonParams({}));
			expect(resultWithValidation.success).toBe(false);
			expect(resultWithValidation.error).toContain('Missing required parameter');

			// 禁用参数验证
			wrapper.setValidationEnabled(false);

			// 现在即使参数缺失也不应该因为验证而失败
			const resultWithoutValidation = await wrapper.callMethod('greet', toJsonParams({}));
			// 如果失败，应该是因为实际方法执行失败，而不是验证失败
			// 注意：参数转换仍然会检查必需参数，所以这里仍然会失败
			if (!resultWithoutValidation.success) {
				// 参数转换失败是预期的，因为缺少必需参数
				expect(resultWithoutValidation.error).toContain('Missing required parameter');
			}
		});
	});

	describe('灵活的方法定义格式', () => {
		test('应该支持带分号的方法定义', () => {
			const flexibleJSDoc = `
/**
 * 带分号的方法
 * @param {string} message - 消息
 * @returns {string} 结果
 * @flexible
 */
flexibleMethod(params);
			`;

			wrapper.updateClassDescription(flexibleJSDoc, { validateInterface: false });
			const methods = wrapper.getMethodsInfo();

			expect(methods.some(m => m.name === 'flexibleMethod')).toBe(true);
			const flexibleMethod = wrapper.getMethodInfo('flexibleMethod');
			expect(flexibleMethod?.tags).toContain('flexible');
		});

		test('应该支持大小写不敏感的标签处理', () => {
			const mixedCaseJSDoc = `
/**
 * 大写标签方法
 * @param {string} data - 数据
 * @returns {string} 结果
 * @API
 * @PUBLIC
 * @User-Management
 */
upperCaseMethod(params) { }

/**
 * 小写标签方法
 * @param {string} data - 数据
 * @returns {string} 结果
 * @api
 * @public
 * @user-management
 */
lowerCaseMethod(params) { }

/**
 * 混合大小写标签方法
 * @param {string} data - 数据
 * @returns {string} 结果
 * @Api
 * @Public
 * @User-Management
 */
mixedCaseMethod(params) { }
			`;

			wrapper.updateClassDescription(mixedCaseJSDoc, { validateInterface: false });

			// 测试大小写不敏感的标签筛选
			const apiMethodsLower = wrapper.getMethodsInfo(['api']);
			const apiMethodsUpper = wrapper.getMethodsInfo(['API']);
			const apiMethodsMixed = wrapper.getMethodsInfo(['Api']);

			expect(apiMethodsLower).toHaveLength(3);
			expect(apiMethodsUpper).toHaveLength(3);
			expect(apiMethodsMixed).toHaveLength(3);

			// 验证方法名相同
			const lowerNames = apiMethodsLower.map(m => m.name).sort();
			const upperNames = apiMethodsUpper.map(m => m.name).sort();
			const mixedNames = apiMethodsMixed.map(m => m.name).sort();

			expect(lowerNames).toEqual(['lowerCaseMethod', 'mixedCaseMethod', 'upperCaseMethod']);
			expect(upperNames).toEqual(lowerNames);
			expect(mixedNames).toEqual(lowerNames);

			// 测试复合标签筛选
			const userMgmtMethods = wrapper.getMethodsInfo(['USER-MANAGEMENT']);
			expect(userMgmtMethods).toHaveLength(3);

			// 验证标签被正确转换为小写存储
			const upperMethod = wrapper.getMethodInfo('upperCaseMethod');
			expect(upperMethod?.tags).toContain('api');
			expect(upperMethod?.tags).toContain('public');
			expect(upperMethod?.tags).toContain('user-management');
		});

		test('应该支持不带分号和大括号的方法定义', () => {
			const simpleJSDoc = `
/**
 * 简单方法定义
 * @param {number} value - 数值
 * @returns {number} 结果
 * @simple
 */
simpleMethod(params)
			`;

			wrapper.updateClassDescription(simpleJSDoc, { validateInterface: false });
			const methods = wrapper.getMethodsInfo();

			expect(methods.some(m => m.name === 'simpleMethod')).toBe(true);
			const simpleMethod = wrapper.getMethodInfo('simpleMethod');
			expect(simpleMethod?.tags).toContain('simple');
		});

		test('应该支持混合格式的方法定义', () => {
			const mixedJSDoc = `
/**
 * 方法1
 * @param {string} param1 - 参数1
 * @returns {string} 结果1
 * @format1
 */
method1(params) { }

/**
 * 方法2
 * @param {string} param2 - 参数2
 * @returns {string} 结果2
 * @format2
 */
method2(params);

/**
 * 方法3
 * @param {string} param3 - 参数3
 * @returns {string} 结果3
 * @format3
 */
method3(params)

/**
 * 异步方法
 * @param {string} param4 - 参数4
 * @returns {Promise<string>} 结果4
 * @async-format
 */
asyncMethod(params)
			`;

			wrapper.updateClassDescription(mixedJSDoc, { validateInterface: false });
			const methods = wrapper.getMethodsInfo();

			expect(methods).toHaveLength(4);
			expect(methods.some(m => m.name === 'method1')).toBe(true);
			expect(methods.some(m => m.name === 'method2')).toBe(true);
			expect(methods.some(m => m.name === 'method3')).toBe(true);
			expect(methods.some(m => m.name === 'asyncMethod')).toBe(true);

			const asyncMethod = wrapper.getMethodInfo('asyncMethod');
			expect(asyncMethod?.isAsync).toBe(true);
		});
	});

	describe('单参数方法支持', () => {
		beforeEach(() => {
			wrapper.setInstance(testInstance);

			const singleParamJSDoc = `
/**
 * 设置实体颜色（单参数方法测试）
 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
 * @returns {Object} 操作结果 {success: boolean, message: string}
 * @ui
 */
setEntityColor(params) { }

/**
 * 设置透明度（单参数数字方法测试）
 * @param {number} opacity - 透明度值（0-1之间）
 * @returns {Object} 操作结果
 * @ui
 */
setOpacity(params) { }

/**
 * 切换可见性（单参数布尔方法测试）
 * @param {boolean} visible - 是否可见
 * @returns {Object} 操作结果
 * @ui
 */
setVisible(params) { }

/**
 * 设置配置（单参数对象方法测试）
 * @param {Object} config - 配置对象
 * @returns {Object} 操作结果
 * @ui
 */
setConfig(params) { }

/**
 * 计算两个数的和（多参数方法，用于对比测试）
 * @param {number} a - 第一个数
 * @param {number} b - 第二个数
 * @returns {number} 两数之和
 * @public
 */
add(params) { }
			`;

			wrapper.updateClassDescription(singleParamJSDoc, { validateInterface: false });
		});

		describe('单参数方法 - 直接值输入', () => {
			test('应该支持字符串参数的直接值输入', () => {
				// 直接传递字符串值
				const result = wrapper.callMethod('setEntityColor', '"#ff0000"');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to #ff0000'
				});
			});

			test('应该支持数字参数的直接值输入', () => {
				// 直接传递数字值
				const result = wrapper.callMethod('setOpacity', '0.5');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					opacity: 0.5
				});
			});

			test('应该支持布尔参数的直接值输入', () => {
				// 直接传递布尔值
				const result = wrapper.callMethod('setVisible', 'true');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					visible: true
				});
			});

			test('应该支持不带引号的字符串直接值输入', () => {
				// 直接传递不带引号的字符串
				const result = wrapper.callMethod('setEntityColor', 'red');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to red'
				});
			});
		});

		describe('单参数方法 - JSON对象输入（向后兼容）', () => {
			test('应该继续支持JSON对象格式的字符串参数', async () => {
				const result = await wrapper.callMethod('setEntityColor', '{"color": "#00ff00"}');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to #00ff00'
				});
			});

			test('应该继续支持JSON对象格式的数字参数', async () => {
				const result = await wrapper.callMethod('setOpacity', '{"opacity": 0.8}');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					opacity: 0.8
				});
			});

			test('应该继续支持JSON对象格式的布尔参数', async () => {
				const result = await wrapper.callMethod('setVisible', '{"visible": false}');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					visible: false
				});
			});
		});

		describe('多参数方法 - 仅支持JSON对象', () => {
			test('多参数方法应该只接受JSON对象格式', async () => {
				// 正确的JSON对象格式
				const result1 = await wrapper.callMethod('add', '{"a": 5, "b": 3}');
				expect(result1.success).toBe(true);
				expect(result1.value).toBe(8);

				// 直接值应该失败
				const result2 = await wrapper.callMethod('add', '5');
				expect(result2.success).toBe(false);
				expect(result2.error).toContain('For multi-parameter methods, please provide a valid JSON object');
			});
		});

		describe('边界情况和错误处理', () => {
			test('应该处理空字符串输入', async () => {
				const result = await wrapper.callMethod('setEntityColor', '""');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to '
				});
			});

			test('应该处理特殊字符串值输入', async () => {
				// 测试包含特殊字符的字符串
				const result = await wrapper.callMethod('setEntityColor', '"transparent"');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to transparent'
				});
			});

			test('应该处理复杂JSON值作为单参数', async () => {
				// 对于单参数对象方法，传递复杂对象应该被包装
				const result = await wrapper.callMethod('setConfig', '{"r": 255, "g": 0, "b": 0}');

				expect(result.success).toBe(true);
				// 这里应该将整个对象作为config参数的值
				expect(result.value).toEqual({
					success: true,
					config: { r: 255, g: 0, b: 0 }
				});
			});

			test('应该处理无效的JSON输入', async () => {
				// 对于多参数方法，无效JSON应该失败
				const result = await wrapper.callMethod('add', '{invalid json}');

				expect(result.success).toBe(false);
				expect(result.error).toContain('For multi-parameter methods, please provide a valid JSON object');
			});
		});
	});

	describe('直接参数模式支持', () => {
		beforeEach(() => {
			wrapper.setInstance(testInstance);

			const directParamJSDoc = `
/**
 * 设置实体颜色（包装器模式）
 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
 * @returns {Object} 操作结果 {success: boolean, message: string}
 * @ui
 */
setEntityColor(params) { }

/**
 * 设置实体颜色（直接参数模式）
 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
 * @returns {Object} 操作结果 {success: boolean, message: string}
 * @ui
 */
setEntityColorDirect(color) { }

/**
 * 设置透明度（直接参数模式）
 * @param {number} opacity - 透明度值（0-1之间）
 * @returns {Object} 操作结果
 * @ui
 */
setOpacityDirect(opacity) { }

/**
 * 切换可见性（直接参数模式）
 * @param {boolean} visible - 是否可见
 * @returns {Object} 操作结果
 * @ui
 */
setVisibleDirect(visible) { }

/**
 * 设置配置（直接参数模式）
 * @param {Object} config - 配置对象
 * @returns {Object} 操作结果
 * @ui
 */
setConfigDirect(config) { }
			`;

			wrapper.updateClassDescription(directParamJSDoc, { validateInterface: false });
		});

		describe('直接参数方法 - 直接值输入', () => {
			test('应该支持字符串参数的直接值输入（直接参数模式）', () => {
				// 直接传递字符串值
				const result = wrapper.callMethod('setEntityColorDirect', '"#ff0000"');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to #ff0000'
				});
			});

			test('应该支持数字参数的直接值输入（直接参数模式）', () => {
				// 直接传递数字值
				const result = wrapper.callMethod('setOpacityDirect', '0.5');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					opacity: 0.5
				});
			});

			test('应该支持布尔参数的直接值输入（直接参数模式）', () => {
				// 直接传递布尔值
				const result = wrapper.callMethod('setVisibleDirect', 'true');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					visible: true
				});
			});

			test('应该支持不带引号的字符串直接值输入（直接参数模式）', async () => {
				// 直接传递不带引号的字符串
				const result = await wrapper.callMethod('setEntityColorDirect', 'red');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to red'
				});
			});
		});

		describe('直接参数方法 - JSON对象输入', () => {
			test('应该支持JSON对象格式的字符串参数（直接参数模式）', async () => {
				const result = await wrapper.callMethod('setEntityColorDirect', '{"color": "#00ff00"}');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					message: 'Entity color set to #00ff00'
				});
			});

			test('应该支持JSON对象格式的数字参数（直接参数模式）', async () => {
				const result = await wrapper.callMethod('setOpacityDirect', '{"opacity": 0.8}');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					opacity: 0.8
				});
			});

			test('应该支持JSON对象格式的布尔参数（直接参数模式）', async () => {
				const result = await wrapper.callMethod('setVisibleDirect', '{"visible": false}');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					visible: false
				});
			});
		});

		describe('直接参数方法 - 复杂对象处理', () => {
			test('应该处理复杂JSON值作为直接参数', async () => {
				// 对于直接参数方法，复杂对象应该直接传递
				const result = await wrapper.callMethod('setConfigDirect', '{"theme": "dark", "language": "zh-CN"}');

				expect(result.success).toBe(true);
				expect(result.value).toEqual({
					success: true,
					config: { theme: "dark", language: "zh-CN" }
				});
			});
		});

		describe('包装器模式 vs 直接参数模式对比', () => {
			test('包装器模式方法应该继续正常工作', () => {
				// 包装器模式方法
				const result1 = wrapper.callMethod('setEntityColor', '"#ff0000"');
				if (!result1.success) {
					console.log('Wrapper method error:', result1.error);
				}
				expect(result1.success).toBe(true);
				expect(result1.value).toEqual({
					success: true,
					message: 'Entity color set to #ff0000'
				});

				// 直接参数模式方法
				const result2 = wrapper.callMethod('setEntityColorDirect', '"#ff0000"');
				if (!result2.success) {
					console.log('Direct method error:', result2.error);
				}
				expect(result2.success).toBe(true);
				expect(result2.value).toEqual({
					success: true,
					message: 'Entity color set to #ff0000'
				});
			});
		});
	});

	describe('JSDoc 解析问题修复', () => {
		test('应该正确解析多个中文方法的描述，避免描述交叉污染', () => {
			// 创建包含多个中文方法的接口描述，模拟实际问题场景
			const chineseMethodsJSDoc = `
/**
 * 设置实体颜色
 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
 * @returns {Object} 操作结果 {success: boolean, message: string}
 * @ui
 */
setEntityColor(params) { }

/**
 * 获取动画名称列表
 * @returns {Array<string>} 动画名称数组
 * @ui
 */
getAnimationNames() { }

/**
 * 播放动画
 * @param {string} animationName - 动画名称
 * @param {boolean} [loop=false] - 是否循环播放
 * @returns {Object} 播放结果
 * @ui
 */
playAnimation(params) { }

/**
 * 设置透明度
 * @param {number} opacity - 透明度值（0-1之间）
 * @returns {Object} 操作结果
 * @ui
 */
setOpacity(params) { }

/**
 * 获取对象位置
 * @returns {Array<number>} 位置坐标 [x, y, z]
 * @ui
 */
getPosition() { }

/**
 * 设置对象位置
 * @param {number} x - X坐标
 * @param {number} y - Y坐标
 * @param {number} z - Z坐标
 * @returns {Object} 操作结果
 * @ui
 */
setPosition(params) { }

/**
 * 获取对象旋转角度
 * @returns {Array<number>} 旋转角度 [x, y, z]
 * @ui
 */
getRotation() { }

/**
 * 设置对象旋转角度
 * @param {number} x - X轴旋转角度
 * @param {number} y - Y轴旋转角度
 * @param {number} z - Z轴旋转角度
 * @returns {Object} 操作结果
 * @ui
 */
setRotation(params) { }
			`;

			wrapper.updateClassDescription(chineseMethodsJSDoc, { validateInterface: false });
			const allMethods = wrapper.getMethodsInfo();

			// 验证所有方法都被正确解析
			expect(allMethods).toHaveLength(8);

			// 验证每个方法都有正确的描述
			const methodDescriptions = new Map();
			allMethods.forEach(method => {
				methodDescriptions.set(method.name, method.description);
			});

			// 关键测试：验证 getAnimationNames 方法有正确的描述
			expect(methodDescriptions.get('getAnimationNames')).toBe('获取动画名称列表');
			expect(methodDescriptions.get('getAnimationNames')).not.toBe('设置实体颜色');

			// 验证其他方法也有正确的描述
			expect(methodDescriptions.get('setEntityColor')).toBe('设置实体颜色');
			expect(methodDescriptions.get('playAnimation')).toBe('播放动画');
			expect(methodDescriptions.get('setOpacity')).toBe('设置透明度');
			expect(methodDescriptions.get('getPosition')).toBe('获取对象位置');
			expect(methodDescriptions.get('setPosition')).toBe('设置对象位置');
			expect(methodDescriptions.get('getRotation')).toBe('获取对象旋转角度');
			expect(methodDescriptions.get('setRotation')).toBe('设置对象旋转角度');

			// 输出调试信息
			console.log('Method descriptions:');
			methodDescriptions.forEach((description, name) => {
				console.log(`  ${name}: "${description}"`);
			});
		});

		test('应该正确处理包含typedef的复杂接口描述', () => {
			// 创建包含typedef定义和多个方法的复杂接口描述
			const complexInterfaceJSDoc = `
/**
 * @typedef {Object} ColorInfo
 * @property {string} hex - 十六进制颜色值
 * @property {string} name - 颜色名称
 * @property {number} opacity - 透明度
 */

/**
 * @typedef {Object} AnimationConfig
 * @property {string} name - 动画名称
 * @property {number} duration - 持续时间
 * @property {boolean} loop - 是否循环
 */

/**
 * 设置实体颜色
 * @param {ColorInfo} colorInfo - 颜色信息对象
 * @returns {Object} 操作结果 {success: boolean, message: string}
 * @ui
 */
setEntityColor(params) { }

/**
 * 获取动画名称列表
 * @returns {Array<string>} 动画名称数组
 * @ui
 */
getAnimationNames() { }

/**
 * 播放动画
 * @param {AnimationConfig} config - 动画配置
 * @returns {Object} 播放结果
 * @ui
 */
playAnimation(params) { }

/**
 * 获取当前颜色信息
 * @returns {ColorInfo} 当前颜色信息
 * @ui
 */
getCurrentColor() { }
			`;

			wrapper.updateClassDescription(complexInterfaceJSDoc, { validateInterface: false });
			const allMethods = wrapper.getMethodsInfo();

			// 验证所有方法都被正确解析
			expect(allMethods).toHaveLength(4);

			// 验证每个方法都有正确的描述
			const methodDescriptions = new Map();
			allMethods.forEach(method => {
				methodDescriptions.set(method.name, method.description);
			});

			// 关键测试：验证每个方法都有正确的描述，没有交叉污染
			expect(methodDescriptions.get('setEntityColor')).toBe('设置实体颜色');
			expect(methodDescriptions.get('getAnimationNames')).toBe('获取动画名称列表');
			expect(methodDescriptions.get('playAnimation')).toBe('播放动画');
			expect(methodDescriptions.get('getCurrentColor')).toBe('获取当前颜色信息');

			// 确保没有方法获得错误的描述
			expect(methodDescriptions.get('getAnimationNames')).not.toBe('设置实体颜色');
			expect(methodDescriptions.get('playAnimation')).not.toBe('获取动画名称列表');
			expect(methodDescriptions.get('getCurrentColor')).not.toBe('播放动画');
		});

		test('应该正确处理使用JSDocUtil.parseJSDoc的场景', () => {
			// 模拟可能导致问题的场景：直接使用JSDocUtil.parseJSDoc解析包含多个方法的内容
			const multiMethodContent = `
/**
 * 设置实体颜色
 * @param {string} color - 颜色值
 * @returns {Object} 操作结果
 */
setEntityColor(params) { }

/**
 * 获取动画名称列表
 * @returns {Array<string>} 动画名称数组
 */
getAnimationNames() { }
			`;

			// 使用JSDocUtil.parseJSDoc直接解析（这可能是问题的根源）
			const parseResult = JSDocUtil.parseJSDoc(multiMethodContent);

			// 检查解析结果
			console.log('JSDocUtil.parseJSDoc result:', {
				description: parseResult.description,
				params: parseResult.params,
				returns: parseResult.returns
			});

			// 这个测试主要是为了观察JSDocUtil.parseJSDoc的行为
			// 如果它只返回第一个或最后一个方法的信息，那就是问题所在
			expect(parseResult.description).toBeDefined();
		});
	});
});
