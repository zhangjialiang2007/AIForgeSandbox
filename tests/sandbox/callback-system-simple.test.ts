/**
 * 回调系统简化测试用例
 * 
 * 快速验证回调系统的核心功能
 */

import { describe, it, expect, beforeEach } from '@jest/globals';
import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { InstanceInvoker } from '@/instance-invoker';
import {
	CallbackHandlers,
	MethodCallbackInfo,
	MethodCallbackResult
} from '@/sandbox/types';

/**
 * 测试用的业务类
 */
class TestService {
	/**
	 * 同步方法：简单的加法运算
	 * @param a 第一个数字
	 * @param b 第二个数字
	 * @returns 两数之和
	 */
	add(a: number, b: number): number {
		return a + b;
	}

	/**
	 * 异步方法：延迟返回结果
	 * @param message 消息内容
	 * @param delay 延迟时间（毫秒）
	 * @returns 格式化的消息
	 */
	async delayedMessage(message: string, delay: number = 100): Promise<string> {
		await new Promise(resolve => setTimeout(resolve, delay));
		return `Delayed: ${message}`;
	}
}

describe('回调系统简化测试', () => {
	let sandbox: ScriptSandbox;
	let testService: TestService;
	let instanceInvoker: InstanceInvoker;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
		testService = new TestService();
		instanceInvoker = new InstanceInvoker();

		// 设置实例并注册到沙箱
		instanceInvoker.setInstance(testService);
		instanceInvoker.updateClassDescription(`
			/**
			 * 测试服务类
			 */
			class TestService {
				/**
				 * 同步方法：简单的加法运算
				 * @param {number} a 第一个数字
				 * @param {number} b 第二个数字
				 * @returns {number} 两数之和
				 */
				add(a, b) {}

				/**
				 * 异步方法：延迟返回结果
				 * @param {string} message 消息内容
				 * @param {number} [delay=100] 延迟时间（毫秒）
				 * @returns {Promise<string>} 格式化的消息
				 */
				async delayedMessage(message, delay = 100) {}
			}
		`, { throwOnValidationFailure: false });

		sandbox.registerInstance('testService', instanceInvoker);
	});

	describe('基本功能测试', () => {
		it('应该在没有回调的情况下正常工作', async () => {
			const result = await sandbox.executeCode(`
				return testService.add(1, 2);
			`);

			expect(result.value).toBe(3);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该在同步方法调用时触发回调', async () => {
			let callbackTriggered = false;
			let capturedInfo: MethodCallbackInfo | null = null;

			const onMethodCall = (info: MethodCallbackInfo): MethodCallbackResult => {
				callbackTriggered = true;
				capturedInfo = info;
				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			const result = await sandbox.executeCode(`
				return testService.add(5, 3);
			`, { callbacks });

			expect(result.value).toBe(8);
			expect(callbackTriggered).toBe(true);
			expect(capturedInfo).not.toBeNull();
			expect(capturedInfo!.instanceName).toBe('testService');
			expect(capturedInfo!.methodName).toBe('add');
			expect(capturedInfo!.isAsync).toBe(false);
		});

		it('应该支持参数修改功能', async () => {
			const onMethodCall = (_info: MethodCallbackInfo): MethodCallbackResult => {
				return {
					success: true,
					modifiedParameters: { arg0: 10, arg1: 20 }
				};
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			const result = await sandbox.executeCode(`
				return testService.add(5, 3);
			`, { callbacks });

			// 应该使用修改后的参数 (10 + 20 = 30)，而不是原始参数 (5 + 3 = 8)
			expect(result.value).toBe(30);
		});

		it('应该在异步方法调用时触发回调', async () => {
			let callbackTriggered = false;
			let capturedInfo: MethodCallbackInfo | null = null;

			const onMethodCall = async (info: MethodCallbackInfo): Promise<MethodCallbackResult> => {
				callbackTriggered = true;
				capturedInfo = info;
				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			const result = await sandbox.executeCode(`
				return await testService.delayedMessage('Hello', 50);
			`, { callbacks });

			expect(result.value).toBe('Delayed: Hello');
			expect(callbackTriggered).toBe(true);
			expect(capturedInfo).not.toBeNull();
			expect(capturedInfo!.instanceName).toBe('testService');
			expect(capturedInfo!.methodName).toBe('delayedMessage');
			expect(capturedInfo!.isAsync).toBe(true);
		});

		it('应该处理回调失败的情况', async () => {
			const onMethodCall = (_info: MethodCallbackInfo): MethodCallbackResult => {
				return {
					success: false,
					error: 'Callback validation failed'
				};
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			const result = await sandbox.executeCode(`
				return testService.add(5, 3);
			`, { callbacks });

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('Method callback failed: Callback validation failed');
		});
	});



	describe('参数逻辑验证测试', () => {
		it('应该验证参数类型是否正确', async () => {
			const onMethodCall = (info: MethodCallbackInfo): MethodCallbackResult => {
				// 验证参数类型
				const { arg0, arg1 } = info.originalParameters;

				if (typeof arg0 !== 'number' || typeof arg1 !== 'number') {
					return {
						success: false,
						error: 'Parameters must be numbers'
					};
				}

				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			// 测试有效参数
			const validResult = await sandbox.executeCode(`
				return testService.add(5, 3);
			`, { callbacks });

			expect(validResult.value).toBe(8);
			expect(validResult.executionStatus).toBe('completed');

			// 测试无效参数（通过回调修改参数来模拟）
			const invalidCallback: CallbackHandlers = {
				onMethodCall: (info: MethodCallbackInfo): MethodCallbackResult => {
					// 模拟传入非数字参数
					return {
						success: false,
						error: 'Parameters must be numbers'
					};
				}
			};

			const invalidResult = await sandbox.executeCode(`
				return testService.add(5, 3);
			`, { callbacks: invalidCallback });

			expect(invalidResult.executionStatus).toBe('error');
			expect(invalidResult.error?.message).toContain('Parameters must be numbers');
		});

		it('应该验证参数范围是否合理', async () => {
			const onMethodCall = (info: MethodCallbackInfo): MethodCallbackResult => {
				const { arg0, arg1 } = info.originalParameters;

				// 验证参数范围
				if (typeof arg0 === 'number' && (arg0 < -1000 || arg0 > 1000)) {
					return {
						success: false,
						error: 'First parameter must be between -1000 and 1000'
					};
				}

				if (typeof arg1 === 'number' && (arg1 < -1000 || arg1 > 1000)) {
					return {
						success: false,
						error: 'Second parameter must be between -1000 and 1000'
					};
				}

				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			// 测试有效范围
			const validResult = await sandbox.executeCode(`
				return testService.add(100, 200);
			`, { callbacks });

			expect(validResult.value).toBe(300);
			expect(validResult.executionStatus).toBe('completed');

			// 测试超出范围（通过回调拒绝）
			const outOfRangeCallback: CallbackHandlers = {
				onMethodCall: (info: MethodCallbackInfo): MethodCallbackResult => {
					const { arg0 } = info.originalParameters;
					if (typeof arg0 === 'number' && arg0 > 1000) {
						return {
							success: false,
							error: 'First parameter must be between -1000 and 1000'
						};
					}
					return { success: true };
				}
			};

			const outOfRangeResult = await sandbox.executeCode(`
				return testService.add(1500, 200);
			`, { callbacks: outOfRangeCallback });

			expect(outOfRangeResult.executionStatus).toBe('error');
			expect(outOfRangeResult.error?.message).toContain('First parameter must be between -1000 and 1000');
		});

		it('应该验证业务逻辑规则', async () => {
			const onMethodCall = (info: MethodCallbackInfo): MethodCallbackResult => {
				const { arg0, arg1 } = info.originalParameters;

				// 业务规则：两个参数不能同时为负数
				if (typeof arg0 === 'number' && typeof arg1 === 'number') {
					if (arg0 < 0 && arg1 < 0) {
						return {
							success: false,
							error: 'Both parameters cannot be negative'
						};
					}
				}

				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			// 测试符合业务规则的参数
			const validResult = await sandbox.executeCode(`
				return testService.add(5, -3);
			`, { callbacks });

			expect(validResult.value).toBe(2);
			expect(validResult.executionStatus).toBe('completed');

			// 测试违反业务规则的参数
			const invalidBusinessLogicCallback: CallbackHandlers = {
				onMethodCall: (info: MethodCallbackInfo): MethodCallbackResult => {
					const { arg0, arg1 } = info.originalParameters;
					if (typeof arg0 === 'number' && typeof arg1 === 'number') {
						if (arg0 < 0 && arg1 < 0) {
							return {
								success: false,
								error: 'Both parameters cannot be negative'
							};
						}
					}
					return { success: true };
				}
			};

			const invalidResult = await sandbox.executeCode(`
				return testService.add(-5, -3);
			`, { callbacks: invalidBusinessLogicCallback });

			expect(invalidResult.executionStatus).toBe('error');
			expect(invalidResult.error?.message).toContain('Both parameters cannot be negative');
		});

		it('应该支持参数修正功能', async () => {
			const onMethodCall = (info: MethodCallbackInfo): MethodCallbackResult => {
				const { arg0, arg1 } = info.originalParameters;

				// 如果参数为负数，自动修正为0
				let correctedArg0 = arg0;
				let correctedArg1 = arg1;

				if (typeof arg0 === 'number' && arg0 < 0) {
					correctedArg0 = 0;
				}

				if (typeof arg1 === 'number' && arg1 < 0) {
					correctedArg1 = 0;
				}

				// 如果参数被修正，返回修正后的参数
				if (correctedArg0 !== arg0 || correctedArg1 !== arg1) {
					return {
						success: true,
						modifiedParameters: {
							arg0: correctedArg0,
							arg1: correctedArg1
						}
					};
				}

				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			// 测试参数修正功能
			const result = await sandbox.executeCode(`
				return testService.add(-5, -3);
			`, { callbacks });

			// 应该使用修正后的参数 (0 + 0 = 0)
			expect(result.value).toBe(0);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该验证异步方法的参数逻辑', async () => {
			const onMethodCall = async (info: MethodCallbackInfo): Promise<MethodCallbackResult> => {
				const { arg0, arg1 } = info.originalParameters;

				// 异步验证：检查消息参数
				if (typeof arg0 === 'string') {
					if (arg0.length === 0) {
						return {
							success: false,
							error: 'Message cannot be empty'
						};
					}

					if (arg0.length > 100) {
						return {
							success: false,
							error: 'Message too long (max 100 characters)'
						};
					}
				}

				// 验证延迟时间
				if (typeof arg1 === 'number') {
					if (arg1 < 0) {
						return {
							success: false,
							error: 'Delay cannot be negative'
						};
					}

					if (arg1 > 5000) {
						return {
							success: false,
							error: 'Delay too long (max 5000ms)'
						};
					}
				}

				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			// 测试有效的异步方法参数
			const validResult = await sandbox.executeCode(`
				return await testService.delayedMessage('Hello', 50);
			`, { callbacks });

			expect(validResult.value).toBe('Delayed: Hello');
			expect(validResult.executionStatus).toBe('completed');

			// 测试无效的异步方法参数
			const invalidAsyncCallback: CallbackHandlers = {
				onMethodCall: async (info: MethodCallbackInfo): Promise<MethodCallbackResult> => {
					const { arg0 } = info.originalParameters;
					if (typeof arg0 === 'string' && arg0.length === 0) {
						return {
							success: false,
							error: 'Message cannot be empty'
						};
					}
					return { success: true };
				}
			};

			const invalidResult = await sandbox.executeCode(`
				return await testService.delayedMessage('', 50);
			`, { callbacks: invalidAsyncCallback });

			expect(invalidResult.executionStatus).toBe('error');
			expect(invalidResult.error?.message).toContain('Message cannot be empty');
		});
	});

	describe('错误处理测试', () => {
		it('应该处理回调抛出异常的情况', async () => {
			const onMethodCall = (_info: MethodCallbackInfo): MethodCallbackResult => {
				throw new Error('Callback exception');
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			const result = await sandbox.executeCode(`
				return testService.add(5, 3);
			`, { callbacks });

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('Callback exception');
		});

		it('应该处理参数验证失败的情况', async () => {
			const onMethodCall = (info: MethodCallbackInfo): MethodCallbackResult => {
				const { arg0, arg1 } = info.originalParameters;

				// 复杂的参数验证逻辑
				if (typeof arg0 !== 'number' || typeof arg1 !== 'number') {
					return {
						success: false,
						error: 'All parameters must be numbers'
					};
				}

				if (arg0 === arg1) {
					return {
						success: false,
						error: 'Parameters cannot be equal'
					};
				}

				if (Math.abs(arg0 - arg1) > 100) {
					return {
						success: false,
						error: 'Parameter difference too large'
					};
				}

				return { success: true };
			};

			const callbacks: CallbackHandlers = {
				onMethodCall
			};

			// 测试参数相等的情况
			const equalParamsResult = await sandbox.executeCode(`
				return testService.add(5, 5);
			`, { callbacks });

			expect(equalParamsResult.executionStatus).toBe('error');
			expect(equalParamsResult.error?.message).toContain('Parameters cannot be equal');

			// 测试参数差异过大的情况
			const largeDiffCallback: CallbackHandlers = {
				onMethodCall: (info: MethodCallbackInfo): MethodCallbackResult => {
					const { arg0, arg1 } = info.originalParameters;
					if (typeof arg0 === 'number' && typeof arg1 === 'number') {
						if (Math.abs(arg0 - arg1) > 100) {
							return {
								success: false,
								error: 'Parameter difference too large'
							};
						}
					}
					return { success: true };
				}
			};

			const largeDiffResult = await sandbox.executeCode(`
				return testService.add(5, 150);
			`, { callbacks: largeDiffCallback });

			expect(largeDiffResult.executionStatus).toBe('error');
			expect(largeDiffResult.error?.message).toContain('Parameter difference too large');
		});

	});
});
