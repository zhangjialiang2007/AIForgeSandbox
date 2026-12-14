/**
 * 可选参数边界情况测试
 * 
 * 测试 instance-invoker 在处理可选参数时的边界情况和特殊场景。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

// 辅助函数：获取执行结果的值并进行类型断言
function getValue(result: any): any {
	return result.value as any;
}

/**
 * 边界情况测试服务类
 */
class EdgeCaseTestService {
	/**
	 * 测试方法：第一个参数是可选的
	 * @param {string} [optionalFirst] 第一个可选参数
	 * @param {string} requiredSecond 第二个必需参数
	 * @returns {Object} 结果
	 */
	testOptionalFirst(optionalFirst: any = 'default', requiredSecond: any) {
		return {
			optionalFirst,
			requiredSecond,
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * 测试方法：中间参数是可选的
	 * @param {string} requiredFirst 第一个必需参数
	 * @param {string} [optionalMiddle] 中间可选参数
	 * @param {string} requiredLast 最后一个必需参数
	 * @returns {Object} 结果
	 */
	testOptionalMiddle(requiredFirst: any, optionalMiddle: any = 'middle', requiredLast: any) {
		return {
			requiredFirst,
			optionalMiddle,
			requiredLast,
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * 测试方法：多个连续可选参数
	 * @param {string} required 必需参数
	 * @param {string} [optional1] 第一个可选参数
	 * @param {string} [optional2] 第二个可选参数
	 * @param {string} [optional3] 第三个可选参数
	 * @returns {Object} 结果
	 */
	testMultipleOptional(required: any, optional1: any = 'opt1', optional2: any = 'opt2', optional3: any = 'opt3') {
		return {
			required,
			optional1,
			optional2,
			optional3,
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * 测试方法：可选参数为复杂类型
	 * @param {string} name 名称
	 * @param {Object} [config] 配置对象
	 * @param {Array} [items] 项目数组
	 * @returns {Object} 结果
	 */
	testComplexOptional(name: any, config?: any, items?: any) {
		return {
			name,
			config: config || { theme: 'default', debug: false },
			items: items || [],
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * 测试方法：可选参数为函数类型（在 JSON Schema 中表示为 object）
	 * @param {string} message 消息
	 * @param {Function} [callback] 回调函数（可选）
	 * @returns {Object} 结果
	 */
	testOptionalCallback(message: any, callback?: any) {
		const result = `Processed: ${message}`;
		if (callback) {
			callback(result);
		}
		return {
			message,
			hasCallback: !!callback,
			result,
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * 异步测试方法：可选参数
	 * @param {string} data 数据
	 * @param {number} [delay] 延迟时间（可选，默认100）
	 * @param {boolean} [shouldFail] 是否应该失败（可选，默认false）
	 * @returns {Promise<Object>} 异步结果
	 */
	async testAsyncOptional(data: any, delay: any = 100, shouldFail: any = false) {
		await new Promise(resolve => setTimeout(resolve, delay));

		if (shouldFail) {
			throw new Error('Intentional failure for testing');
		}

		return {
			data,
			delay,
			shouldFail,
			processedAt: new Date().toISOString()
		};
	}
}

describe('可选参数边界情况测试', () => {
	let sandbox: ScriptSandbox;
	let testService: EdgeCaseTestService;
	let serviceInvoker: InstanceInvoker;

	beforeEach(async () => {
		sandbox = createSandbox({
			customSecurityRules: []
		});

		testService = new EdgeCaseTestService();
		serviceInvoker = new InstanceInvoker();

		const classInfo = `
		/**
		 * 边界情况测试服务类
		 */
		class EdgeCaseTestService {
			/**
			 * 测试方法：第一个参数是可选的
			 * @param {string} [optionalFirst] 第一个可选参数
			 * @param {string} requiredSecond 第二个必需参数
			 * @returns {Object} 结果
			 */
			testOptionalFirst(optionalFirst, requiredSecond) {}

			/**
			 * 测试方法：中间参数是可选的
			 * @param {string} requiredFirst 第一个必需参数
			 * @param {string} [optionalMiddle] 中间可选参数
			 * @param {string} requiredLast 最后一个必需参数
			 * @returns {Object} 结果
			 */
			testOptionalMiddle(requiredFirst, optionalMiddle, requiredLast) {}

			/**
			 * 测试方法：多个连续可选参数
			 * @param {string} required 必需参数
			 * @param {string} [optional1] 第一个可选参数
			 * @param {string} [optional2] 第二个可选参数
			 * @param {string} [optional3] 第三个可选参数
			 * @returns {Object} 结果
			 */
			testMultipleOptional(required, optional1, optional2, optional3) {}

			/**
			 * 测试方法：可选参数为复杂类型
			 * @param {string} name 名称
			 * @param {Object} [config] 配置对象
			 * @param {Array} [items] 项目数组
			 * @returns {Object} 结果
			 */
			testComplexOptional(name, config, items) {}

			/**
			 * 测试方法：可选参数为函数类型
			 * @param {string} message 消息
			 * @param {Function} [callback] 回调函数（可选）
			 * @returns {Object} 结果
			 */
			testOptionalCallback(message, callback) {}

			/**
			 * 异步测试方法：可选参数
			 * @param {string} data 数据
			 * @param {number} [delay] 延迟时间（可选，默认100）
			 * @param {boolean} [shouldFail] 是否应该失败（可选，默认false）
			 * @returns {Promise<Object>} 异步结果
			 */
			async testAsyncOptional(data, delay, shouldFail) {}
		}
		`;

		serviceInvoker.updateClassDescription(classInfo, { validateInterface: false });
		serviceInvoker.setInstance(testService);
		sandbox.registerInstance('EdgeService', serviceInvoker);
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('第一个参数可选的情况', () => {
		it('应该能够跳过第一个可选参数', async () => {
			const code = `
const result = await EdgeService.testOptionalFirst(undefined, "required");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).optionalFirst).toBe('default');
			expect(getValue(result).requiredSecond).toBe('required');
		});

		it('应该能够提供第一个可选参数', async () => {
			const code = `
const result = await EdgeService.testOptionalFirst("provided", "required");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).optionalFirst).toBe('provided');
			expect(getValue(result).requiredSecond).toBe('required');
		});

		it('应该能够使用对象格式跳过第一个可选参数', async () => {
			const code = `
const result = await EdgeService.testOptionalFirst({requiredSecond: "required"});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).optionalFirst).toBe('default');
			expect(getValue(result).requiredSecond).toBe('required');
		});
	});

	describe('中间参数可选的情况', () => {
		it('应该能够跳过中间的可选参数', async () => {
			const code = `
const result = await EdgeService.testOptionalMiddle("first", undefined, "last");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).requiredFirst).toBe('first');
			expect(getValue(result).optionalMiddle).toBe('middle');
			expect(getValue(result).requiredLast).toBe('last');
		});

		it('应该能够提供中间的可选参数', async () => {
			const code = `
const result = await EdgeService.testOptionalMiddle("first", "provided", "last");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).requiredFirst).toBe('first');
			expect(getValue(result).optionalMiddle).toBe('provided');
			expect(getValue(result).requiredLast).toBe('last');
		});

		it('应该能够使用对象格式跳过中间参数', async () => {
			const code = `
const result = await EdgeService.testOptionalMiddle({
				requiredFirst: "first",
				requiredLast: "last"
			});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).requiredFirst).toBe('first');
			expect(getValue(result).optionalMiddle).toBe('middle');
			expect(getValue(result).requiredLast).toBe('last');
		});
	});

	describe('多个连续可选参数', () => {
		it('应该能够只提供必需参数', async () => {
			const code = `
const result = await EdgeService.testMultipleOptional("required");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).required).toBe('required');
			expect(getValue(result).optional1).toBe('opt1');
			expect(getValue(result).optional2).toBe('opt2');
			expect(getValue(result).optional3).toBe('opt3');
		});

		it('应该能够提供部分可选参数', async () => {
			const code = `
const result = await EdgeService.testMultipleOptional("required", "custom1", undefined, "custom3");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).required).toBe('required');
			expect(getValue(result).optional1).toBe('custom1');
			expect(getValue(result).optional2).toBe('opt2');
			expect(getValue(result).optional3).toBe('custom3');
		});

		it('应该能够使用对象格式提供部分可选参数', async () => {
			const code = `
const result = await EdgeService.testMultipleOptional({
				required: "required",
				optional1: "custom1",
				optional3: "custom3"
			});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).required).toBe('required');
			expect(getValue(result).optional1).toBe('custom1');
			expect(getValue(result).optional2).toBe('opt2');
			expect(getValue(result).optional3).toBe('custom3');
		});
	});

	describe('复杂类型的可选参数', () => {
		it('应该能够处理可选的对象参数', async () => {
			const code = `
const result = await EdgeService.testComplexOptional("test", {theme: "dark", debug: true}, ["item1", "item2"]);
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).name).toBe('test');
			expect(getValue(result).config.theme).toBe('dark');
			expect(getValue(result).config.debug).toBe(true);
			expect(getValue(result).items).toEqual(['item1', 'item2']);
		});

		it('应该能够跳过复杂类型的可选参数', async () => {
			const code = `
const result = await EdgeService.testComplexOptional("test");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = result.value as any;
			expect(value.name).toBe('test');
			expect(value.config.theme).toBe('default');
			expect(value.config.debug).toBe(false);
			expect(value.items).toEqual([]);
		});

		it('应该能够部分提供复杂类型的可选参数', async () => {
			const code = `
const result = await EdgeService.testComplexOptional("test", undefined, ["only", "items"]);
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = result.value as any;
			expect(value.name).toBe('test');
			expect(value.config.theme).toBe('default');
			expect(value.items).toEqual(['only', 'items']);
		});
	});

	describe('异步方法的可选参数', () => {
		it('应该能够处理异步方法的可选参数', async () => {
			const code = `
const result = await EdgeService.testAsyncOptional("test data");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = result.value as any;
			expect(value.data).toBe('test data');
			expect(value.delay).toBe(100);
			expect(value.shouldFail).toBe(false);
		});

		it('应该能够提供异步方法的可选参数', async () => {
			const code = `
const result = await EdgeService.testAsyncOptional("test data", 200, false);
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = result.value as any;
			expect(value.data).toBe('test data');
			expect(value.delay).toBe(200);
			expect(value.shouldFail).toBe(false);
		});

		it('应该能够处理异步方法的错误情况', async () => {
			const code = `
try {
	const result = await EdgeService.testAsyncOptional("test data", 50, true);
	return { success: false, error: "Should have thrown" };
} catch (error) {
	return { success: true, error: error.message };
}
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = result.value as any;
			expect(value.success).toBe(true);
			expect(value.error).toContain('Intentional failure');
		});
	});
});
