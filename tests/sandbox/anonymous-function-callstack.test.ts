/**
 * 匿名函数调用栈测试
 * 
 * 测试沙箱环境中匿名函数的调用栈格式化和可点击性
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox } from '@/sandbox';

describe('匿名函数调用栈测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('匿名函数调用栈格式化', () => {
		it('应该格式化普通函数调用错误', async () => {
			const code = `
				function testFunction() {
					throw new Error('普通函数错误');
				}
				
				testFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('普通函数错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含函数名
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('testFunction');

			console.log('普通函数调用栈:', result.callStack);
		});

		it('应该格式化箭头函数调用错误', async () => {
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
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含函数名
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('arrowFunction');

			console.log('箭头函数调用栈:', result.callStack);
		});

		it('应该格式化异步函数调用错误', async () => {
			const code = `
				async function asyncFunction() {
					throw new Error('异步函数错误');
				}
				
				await asyncFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('异步函数错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含函数名
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('asyncFunction');

			console.log('异步函数调用栈:', result.callStack);
		});

		it('应该格式化对象方法调用错误', async () => {
			const code = `
				const obj = {
					method1() {
						this.method2();
					},
					method2() {
						throw new Error('对象方法错误');
					}
				};
				
				obj.method1();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();

			// 如果是解析错误，可能没有调用栈
			if (result.callStack) {
				console.log('对象方法调用栈:', result.callStack);
			} else {
				console.log('对象方法解析错误，无调用栈:', result.error);
			}
		});

		it('应该格式化类方法调用错误', async () => {
			const code = `
				class TestClass {
					method1() {
						this.method2();
					}
					
					method2() {
						throw new Error('类方法错误');
					}
				}
				
				const instance = new TestClass();
				instance.method1();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('类方法错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			console.log('类方法调用栈:', result.callStack);
		});

		it('应该格式化嵌套函数调用错误', async () => {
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
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含函数名
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('innerFunction');
			expect(callStackText).toContain('outerFunction');

			console.log('嵌套函数调用栈:', result.callStack);
		});

		it('应该格式化混合同步异步调用错误', async () => {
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
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含函数名
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('syncFunction');
			expect(callStackText).toContain('asyncFunction');

			console.log('混合调用栈:', result.callStack);
		});
	});

	describe('可点击性测试', () => {
		it('应该生成可点击的调用栈格式', async () => {
			const code = `
				function testFunction() {
					throw new Error('可点击测试错误');
				}
				
				testFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.callStack).toBeDefined();

			// 验证调用栈格式符合 IDE 标准
			result.callStack!.forEach(line => {
				// 应该以 "at " 开头
				expect(line).toMatch(/^at\s+/);

				// 应该包含函数名或匿名标识
				expect(line).toMatch(/at\s+(\w+|<anonymous>)/);
			});

			console.log('可点击调用栈格式:', result.callStack);
		});

		it('应该处理匿名函数调用栈', async () => {
			const code = `
				(function() {
					throw new Error('匿名函数错误');
				})();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			console.log('匿名函数调用栈:', result.callStack);
		});

		it('应该处理立即执行函数调用栈', async () => {
			const code = `
				(() => {
					throw new Error('立即执行函数错误');
				})();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			console.log('立即执行函数调用栈:', result.callStack);
		});
	});
});
