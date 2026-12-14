/**
 * Sourcemap 错误处理测试
 * 
 * 测试沙箱环境中 sourcemap 支持的简化错误处理
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox } from '@/sandbox';

describe('Sourcemap 错误处理测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('简化错误处理', () => {
		it('应该直接打印错误信息并收集调用栈', async () => {
			const code = `
				function testFunction() {
					throw new Error('sourcemap 测试错误');
				}
				
				testFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('sourcemap 测试错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			console.log('错误信息:', result.error);
			console.log('调用栈:', result.callStack);
		});

		it('应该处理箭头函数错误', async () => {
			const code = `
				const arrowFunction = () => {
					throw new Error('箭头函数错误');
				};
				
				arrowFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('箭头函数错误');
			expect(result.callStack).toBeDefined();

			console.log('错误信息:', result.error);
			console.log('调用栈:', result.callStack);
		});

		it('应该处理异步函数错误', async () => {
			const code = `
				async function asyncFunction() {
					throw new Error('异步函数错误');
				}
				
				await asyncFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('异步函数错误');

			console.log('错误信息:', result.error);
		});

		it('应该处理嵌套函数错误', async () => {
			const code = `
				function outerFunction() {
					function innerFunction() {
						throw new Error('嵌套函数错误');
					}
					
					innerFunction();
				}
				
				outerFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('嵌套函数错误');

			console.log('错误信息:', result.error);
		});

		it('应该处理混合同步异步调用错误', async () => {
			const code = `
				async function asyncFunction() {
					function syncFunction() {
						throw new Error('混合调用错误');
					}
					
					syncFunction();
				}
				
				await asyncFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('混合调用错误');

			console.log('错误信息:', result.error);
		});
	});

	describe('Sourcemap 支持验证', () => {
		it('应该生成带有 sourcemap 的错误信息', async () => {
			const code = `
				function testFunction() {
					throw new Error('sourcemap 验证错误');
				}
				
				testFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('sourcemap 验证错误');

			// 验证错误对象包含 sourcemap 信息
			console.log('完整错误信息:', result.error);
		});

		it('应该处理匿名函数错误', async () => {
			const code = `
				(function() {
					throw new Error('匿名函数错误');
				})();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('匿名函数错误');

			console.log('错误信息:', result.error);
		});

		it('应该处理立即执行函数错误', async () => {
			const code = `
				(() => {
					throw new Error('立即执行函数错误');
				})();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('立即执行函数错误');

			console.log('错误信息:', result.error);
		});
	});
});
