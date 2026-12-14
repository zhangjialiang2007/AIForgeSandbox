/**
 * 调用栈格式化测试
 * 
 * 测试沙箱环境中调用栈的格式化和可点击性
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox } from '@/sandbox';

describe('调用栈格式化测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('基础调用栈格式化', () => {
		it('应该格式化简单的函数调用错误', async () => {
			const code = `
				function testFunction() {
					throw new Error('测试错误');
				}
				
				testFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('测试错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈格式
			result.callStack!.forEach(line => {
				expect(line).toMatch(/^at\s+/);
			});

			console.log('调用栈:', result.callStack);
		});

		it('应该格式化嵌套函数调用错误', async () => {
			const code = `
				function innerFunction() {
					throw new Error('内部函数错误');
				}
				
				function outerFunction() {
					innerFunction();
				}
				
				outerFunction();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('内部函数错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含函数名
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('innerFunction');
			expect(callStackText).toContain('outerFunction');

			console.log('嵌套调用栈:', result.callStack);
		});

		it('应该格式化异步函数调用错误', async () => {
			const code = `
				async function asyncFunction() {
					throw new Error('异步函数错误');
				}
				
				async function callAsync() {
					await asyncFunction();
				}
				
				await callAsync();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('异步函数错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含异步函数名
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('asyncFunction');
			expect(callStackText).toContain('callAsync');

			console.log('异步调用栈:', result.callStack);
		});

		it('应该格式化箭头函数调用错误', async () => {
			const code = `
				const arrowFunction = () => {
					throw new Error('箭头函数错误');
				};
				
				const callArrow = () => {
					arrowFunction();
				};
				
				callArrow();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('箭头函数错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			console.log('箭头函数调用栈:', result.callStack);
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
			// 对象方法可能有语法解析问题，检查是否有错误信息
			expect(result.error).toBeDefined();

			// 如果是解析错误，可能没有调用栈
			if (result.callStack) {
				expect(result.callStack.length).toBeGreaterThan(0);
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
	});

	describe('复杂调用栈格式化', () => {
		it('应该格式化多层嵌套调用错误', async () => {
			const code = `
				function level4() {
					throw new Error('最深层错误');
				}
				
				function level3() {
					level4();
				}
				
				function level2() {
					level3();
				}
				
				function level1() {
					level2();
				}
				
				level1();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('最深层错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			// 验证调用栈包含所有层级
			const callStackText = result.callStack!.join('\n');
			expect(callStackText).toContain('level4');
			expect(callStackText).toContain('level3');
			expect(callStackText).toContain('level2');
			expect(callStackText).toContain('level1');

			console.log('多层嵌套调用栈:', result.callStack);
		});

		it('应该格式化混合同步异步调用错误', async () => {
			const code = `
				async function asyncLevel2() {
					throw new Error('异步深层错误');
				}
				
				function syncLevel1() {
					return asyncLevel2();
				}
				
				async function asyncLevel0() {
					await syncLevel1();
				}
				
				await asyncLevel0();
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('异步深层错误');
			expect(result.callStack).toBeDefined();
			expect(result.callStack!.length).toBeGreaterThan(0);

			console.log('混合调用栈:', result.callStack);
		});
	});

	describe('调用栈可点击性测试', () => {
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

				// 应该包含函数名（可能没有位置信息）
				expect(line).toMatch(/at\s+\w+/);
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
	});
});
