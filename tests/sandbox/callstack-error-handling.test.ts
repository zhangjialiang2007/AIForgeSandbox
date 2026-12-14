/**
 * 调用栈错误处理测试
 * 
 * 测试沙箱执行环境中的调用栈信息捕获功能，
 * 确保用户能够快速定位运行时错误的具体位置。
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { SandboxExecutionResult } from '@/sandbox/types';

describe('调用栈错误处理测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	describe('基础调用栈捕获', () => {
		it('应该捕获简单函数调用中的错误调用栈', async () => {
			const code = `
				function throwError() {
					throw new Error('测试错误');
				}
				
				function callThrowError() {
					throwError();
				}
				
				callThrowError();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack).toBeInstanceOf(Array);
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含函数名称
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('throwError');
			expect(stackString).toContain('callThrowError');
		});

		it('应该捕获访问 undefined 属性的错误调用栈', async () => {
			const code = `
				function accessUndefinedProperty() {
					const obj = undefined;
					return obj.someProperty; // 这里会抛出错误
				}
				
				function wrapper() {
					return accessUndefinedProperty();
				}
				
				wrapper();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证错误信息包含具体的错误类型
			expect(result.error?.message).toContain('Cannot read propert');

			// 验证调用栈包含相关函数
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('accessUndefinedProperty');
			expect(stackString).toContain('wrapper');
		});

		it('应该捕获调用 undefined 函数的错误调用栈', async () => {
			const code = `
				function callUndefinedFunction() {
					const func = undefined;
					func(); // 这里会抛出错误
				}
				
				function outerFunction() {
					callUndefinedFunction();
				}
				
				outerFunction();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证错误信息
			expect(result.error?.message).toContain('is not a function');

			// 验证调用栈
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('callUndefinedFunction');
			expect(stackString).toContain('outerFunction');
		});
	});

	describe('深层调用栈捕获', () => {
		it('应该捕获深层嵌套函数调用中的错误调用栈', async () => {
			const code = `
				function level1() {
					level2();
				}
				
				function level2() {
					level3();
				}
				
				function level3() {
					level4();
				}
				
				function level4() {
					level5();
				}
				
				function level5() {
					const obj = null;
					obj.property; // 错误发生在这里
				}
				
				level1();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含所有层级的函数
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('level1');
			expect(stackString).toContain('level2');
			expect(stackString).toContain('level3');
			expect(stackString).toContain('level4');
			expect(stackString).toContain('level5');
		});

		it('应该捕获递归函数中的错误调用栈', async () => {
			const code = `
				function recursiveFunction(depth) {
					if (depth <= 0) {
						const obj = undefined;
						return obj.property; // 错误发生在递归底部
					}
					return recursiveFunction(depth - 1);
				}
				
				recursiveFunction(3);
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含递归调用
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('recursiveFunction');

			// 递归调用应该在调用栈中出现多次
			const recursiveCalls = (stackString.match(/recursiveFunction/g) || []).length;
			expect(recursiveCalls).toBeGreaterThan(1);
		});
	});

	describe('异步函数调用栈捕获', () => {
		it('应该捕获异步函数中的错误调用栈', async () => {
			const code = `
				async function asyncFunction() {
					const obj = null;
					return obj.property; // 异步函数中的错误
				}
				
				async function wrapperAsync() {
					return await asyncFunction();
				}
				
				await wrapperAsync();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含异步函数
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('asyncFunction');
			expect(stackString).toContain('wrapperAsync');
		});

		it('应该捕获 Promise 链中的错误调用栈', async () => {
			const code = `
				function promiseFunction() {
					return new Promise((resolve, reject) => {
						const obj = undefined;
						obj.property; // Promise 中的错误
					});
				}
				
				function callPromise() {
					return promiseFunction();
				}
				
				await callPromise();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含相关函数
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('promiseFunction');
			expect(stackString).toContain('callPromise');
		});
	});

	describe('调用栈格式验证', () => {
		it('调用栈应该包含行号和列号信息', async () => {
			const code = `
				function errorFunction() {
					const obj = null;
					obj.property; // 第4行的错误
				}
				
				errorFunction();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈格式包含位置信息
			const stackString = result.callStack!.join('\n');

			// 调用栈应该包含行号信息（格式可能是 :行号:列号 或类似格式）
			expect(stackString).toMatch(/:\d+/); // 至少包含行号
		});

		it('调用栈应该是可点击的格式（包含文件路径信息）', async () => {
			const code = `
				function clickableStackFunction() {
					throw new Error('可点击调用栈测试');
				}
				
				clickableStackFunction();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈格式适合开发工具点击跳转
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('clickableStackFunction');

			// 调用栈应该包含位置信息，便于IDE跳转
			expect(stackString).toMatch(/at\s+\w+/); // 包含 "at 函数名" 格式
		});
	});

	describe('控制台错误输出测试', () => {
		it('应该能够通过 console.error 输出调用栈信息', async () => {
			const code = `
				function errorWithConsole() {
					try {
						const obj = undefined;
						obj.property;
					} catch (error) {
						console.error('捕获到错误:', error.message);
						console.error('调用栈:', error.stack);
						throw error; // 重新抛出以便测试捕获
					}
				}
				
				errorWithConsole();
			`;

			const result: SandboxExecutionResult = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含错误函数
			const stackString = result.callStack!.join('\n');
			expect(stackString).toContain('errorWithConsole');
		});
	});
});
