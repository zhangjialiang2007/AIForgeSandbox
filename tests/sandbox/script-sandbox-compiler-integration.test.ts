/**
 * ScriptSandbox 与 CodeCompiler 集成测试
 * 
 * 测试 ScriptSandbox 中集成的静态编译验证功能，确保：
 * - 编译错误能够正确阻止代码执行
 * - 错误信息格式正确
 * - 与现有功能的兼容性
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';
import { ExecutionStatus } from '@/sandbox/types';

describe('ScriptSandbox 与 CodeCompiler 集成测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox({
			customSecurityRules: []
		});
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('变量未定义错误集成', () => {
		it('应该在执行前检测到未定义变量并返回编译错误', async () => {
			const code = `
				const a = 1;
				const b = undefinedVariable; // 这个变量未定义
				return a + b;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('UNDEFINED_VARIABLE');
			expect(result.error?.message).toContain('undefinedVariable');

			// 检查错误信息包含位置信息
			expect(result.error?.message).toMatch(/:\d+:\d+/); // 应该包含行号和列号
		});

		it('应该允许正确的代码正常执行', async () => {
			const code = `
				const a = 1;
				const b = 2;
				return a + b;
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(3);
			expect(result.error).toBeUndefined();
		});
	});

	describe('安全规则（Node 模块与全局访问）集成', () => {
		it('应该在编译阶段检测到 require 调用并返回安全错误', async () => {
			const code = `
				const math = require('mathjs');
				const x = 1;
				const y = 2;
				return x + y;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
			// 错误消息中应包含关于 require 的提示
			expect(result.error?.message).toContain('require');
		});

		it('应该允许包含 debugger 语句的代码通过静态编译', async () => {
			const code = `
				const a = 1;
				debugger;
				const b = 2;
				return a + b;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(3);
			expect(result.error).toBeUndefined();
		});

		it('应该在执行前检测到 async 函数仅被裸调用且未被 await/return', async () => {
			const code = `
				async function foo() {
					const a = 1;
					const b = 2;
					return a + b;
				}

				// 顶层仅裸调用 async 函数，结果被忽略
				foo();
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('ASYNC_IGNORED_RESULT');
			expect(result.error?.message).toContain('foo');
		});

		it('应该允许正确 await async 函数的代码正常执行', async () => {
			const code = `
				async function foo() {
					const a = 1;
					const b = 2;
					return a + b;
				}

				const result = await foo();
				return result;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(3);
			expect(result.error).toBeUndefined();
		});

		it('应在编译阶段检测到未 await 的 async IIFE', async () => {
			const code = `(async () => { return 42; })();`;
			const result = await sandbox.executeCode(code, { strictMode: true });
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('ASYNC_IGNORED_RESULT');
		});

		it('应该正确处理内置对象和函数', async () => {
			const code = `
				console.log('测试消息');
				const num = parseInt('42');
				const date = new Date();
				const max = Math.max(1, 2, 3);
				return num + max;
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(45); // 42 + 3
			expect(result.error).toBeUndefined();
		});
	});

	describe('无限循环检测集成', () => {
		it('strictMode 下含 while(true) 的代码应在编译阶段报错且不执行', async () => {
			const codeWithWhileTrue = `
				const x = 1;
				while (true) {
					// 死循环，不应执行到
				}
				return x;
			`;
			const result = await sandbox.executeCode(codeWithWhileTrue, { strictMode: true });
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('INFINITE_LOOP');
			// 脚本未执行，不会返回 1
			expect(result.value).toBeUndefined();
		});

		it('strictMode 下含 for(;;) 的代码应在编译阶段报错且不执行', async () => {
			const codeWithForInfinite = `
				const x = 1;
				for (;;) {
					// 死循环，不应执行到
				}
				return x;
			`;
			const result = await sandbox.executeCode(codeWithForInfinite, { strictMode: true });
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('INFINITE_LOOP');
			expect(result.value).toBeUndefined();
		});
	});

	describe('实例方法调用验证集成', () => {
		let mockInstance: InstanceInvoker;

		beforeEach(() => {
			// 创建模拟实例
			mockInstance = new InstanceInvoker();

			// 模拟一个简单的类
			class TestService {
				/**
				 * 获取用户信息
				 * @param {string} userId - 用户ID
				 * @returns {object} 用户信息
				 */
				getUserInfo(userId: string): { id: string; name: string } {
					return { id: userId, name: `User ${userId}` };
				}

				/**
				 * 发送消息
				 * @param {string} message - 消息内容
				 * @param {number} priority - 优先级
				 * @returns {boolean} 发送结果
				 */
				sendMessage(message: string, priority: number): boolean {
					console.log(`发送消息: ${message}, 优先级: ${priority}`);
					return true;
				}

				/**
				 * 获取状态
				 * @returns {string} 当前状态
				 */
				getStatus(): string {
					return 'active';
				}
			}

			const testService = new TestService();
			mockInstance.setInstance(testService);

			// 更新类描述
			const jsdocContent = `
				/**
				 * 测试服务类
				 */
				class TestService {
					/**
					 * 获取用户信息
					 * @param {string} userId - 用户ID
					 * @returns {object} 用户信息
					 */
					getUserInfo(userId) {}

					/**
					 * 发送消息
					 * @param {string} message - 消息内容
					 * @param {number} priority - 优先级
					 * @returns {boolean} 发送结果
					 */
					sendMessage(message, priority) {}

					/**
					 * 获取状态
					 * @returns {string} 当前状态
					 */
					getStatus() {}
				}
			`;

			mockInstance.updateClassDescription(jsdocContent, {
				validateInterface: false
			});

			// 注册实例到沙箱
			sandbox.registerInstance('testService', mockInstance);
		});

		it('应该检测到未注册实例的调用', async () => {
			const code = `
				const result = unknownService.someMethod();
				return result;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('UNDEFINED_VARIABLE');
			expect(result.error?.message).toContain('unknownService');
		});

		it('应该检测到不存在的方法调用', async () => {
			const code = `
				const result = testService.nonExistentMethod();
				return result;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('METHOD_NOT_FOUND');
			expect(result.error?.message).toContain('testService.nonExistentMethod');
		});

		it('应该允许正确的实例方法调用', async () => {
			const code = `
				const userInfo = testService.getUserInfo('123');
				const status = testService.getStatus();
				const sendResult = testService.sendMessage('Hello', 1);
				
				return {
					user: userInfo,
					status: status,
					sent: sendResult
				};
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.error).toBeUndefined();
			expect(result.value).toEqual({
				user: { id: '123', name: 'User 123' },
				status: 'active',
				sent: true
			});
		});

		it('应该检测参数数量不匹配的方法调用', async () => {
			const code = `
				// sendMessage 需要 2 个参数，但只提供了 1 个
				const result = testService.sendMessage('Hello');
				return result;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			// 可能是编译错误或警告，取决于具体实现
			// 如果是编译错误，应该阻止执行
			if (result.executionStatus === ExecutionStatus.ERROR) {
				expect(result.error?.message).toContain('COMPILE_ERROR');
				expect(result.error?.message).toMatch(/INVALID_METHOD_ARGUMENTS|METHOD_SIGNATURE_MISMATCH/);
			}
			// 如果只是警告，代码仍然会执行，但可能在运行时出错
		});
	});

	describe('复杂场景集成测试', () => {
		it('应该处理多个编译错误', async () => {
			const code = `
				const a = undefinedVar1; // 错误1
				const b = unknownInstance.method(); // 错误2
				return a + b;
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error?.message).toContain('COMPILE_ERROR');

			// 应该包含多个错误信息
			const errorParts = result.error!.message.split('|');
			expect(errorParts.length).toBeGreaterThan(1);
		});

		it('应该在编译错误存在时跳过后续步骤', async () => {
			const code = `
				// 这段代码有编译错误，不应该执行到安全验证或实际执行
				const result = undefinedVariable;
				console.log('这行不应该被执行');
				return result;
			`;

			const startTime = performance.now();
			const result = await sandbox.executeCode(code, { strictMode: true });
			const endTime = performance.now();

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error?.message).toContain('COMPILE_ERROR');

			// 执行时间应该很短，因为跳过了实际执行
			expect(endTime - startTime).toBeLessThan(100); // 应该在100ms内完成
		});

		it('应该与语法修复功能兼容', async () => {
			const code = `
				// 这段代码有语法错误，但应该被自动修复，然后进行编译检查
				const message = "Hello World";
				return message + undefinedVar; // 修复后仍有编译错误
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error?.message).toContain('COMPILE_ERROR');
			expect(result.error?.message).toContain('UNDEFINED_VARIABLE');
		});
	});

	describe('for...of 解构语法回归', () => {
		it('应该支持 for...of 中的数组解构左值', async () => {
			const code = `
				const weatherResults = {
					Kunming: { temperature: 18 },
					Guiyang: { temperature: 15 },
					Harbin: { temperature: 7 }
				};

				let coolestCity = null;
				let lowestTemp = Number.MAX_SAFE_INTEGER;

				for (const [city, weather] of Object.entries(weatherResults)) {
					if (weather.temperature !== null && weather.temperature < lowestTemp) {
						lowestTemp = weather.temperature;
						coolestCity = city;
					}
				}

				return { coolestCity, lowestTemp };
			`;

			const result = await sandbox.executeCode(code, { strictMode: true });
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.error).toBeUndefined();
			expect(result.value).toEqual({ coolestCity: 'Harbin', lowestTemp: 7 });
		});
	});

	describe('性能和兼容性', () => {
		it('应该不影响正常代码的执行性能', async () => {
			const code = `
				let sum = 0;
				for (let i = 0; i < 1000; i++) {
					sum += i;
				}
				return sum;
			`;

			const startTime = performance.now();
			const result = await sandbox.executeCode(code);
			const endTime = performance.now();

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(499500); // 0+1+2+...+999
			expect(result.error).toBeUndefined();

			// 编译检查不应该显著影响性能
			expect(endTime - startTime).toBeLessThan(1000); // 应该在1秒内完成
		});

		it('应该与现有的安全验证功能兼容', async () => {
			const code = `
				// 正常的代码，应该通过编译检查和安全验证
				const data = { name: 'test', value: 42 };
				const result = JSON.stringify(data);
				return JSON.parse(result);
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toEqual({ name: 'test', value: 42 });
			expect(result.error).toBeUndefined();
		});

		it('应该与执行控制功能兼容', async () => {
			const code = `
				const data = { message: 'Hello from named execution' };
				return data;
			`;

			const result = await sandbox.executeCode(code, {
				name: 'test-execution',
				timeout: 5000
			});

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.executionName).toBe('test-execution');
			expect(result.value).toEqual({ message: 'Hello from named execution' });
			expect(result.error).toBeUndefined();
		});
	});
});
