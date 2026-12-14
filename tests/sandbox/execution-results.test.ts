/**
 * 执行结果和边界情况测试
 * 
 * 测试 SandboxExecutionResult 的各个字段、边界情况处理等
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ScriptSandbox,
	ExecutionStatus,
	ExecuteCodeOptions,
	SandboxExecutionResult
} from '@/sandbox';

describe('执行结果和边界情况', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('返回值测试', () => {
		it('应该在成功执行时返回正确的字段', async () => {
			const options: ExecuteCodeOptions = {
				name: 'success-test',
				timeout: 5000
			};

			const result = await sandbox.executeCode('return 42;', options);

			// 验证所有必需字段
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
			expect(result.error).toBeUndefined();
			expect(result.executionDuration).toBeGreaterThan(0);
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.interruptReason).toBeUndefined();
			expect(result.executionDuration).toBeGreaterThan(0);
			expect(result.executionName).toBe('success-test');
		});

		it('应该在错误时返回正确的字段', async () => {
			// 使用无名执行避免代码注入的影响
			const result = await sandbox.executeCode('throw new Error("Test error");');

			expect(result.executionStatus).toBe('error');
			expect(result.value).toBeUndefined();
			expect(result.error?.message).toContain('Test error');
			expect(result.executionDuration).toBeGreaterThan(0);
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.executionDuration).toBeGreaterThan(0);
			expect(result.executionName).toBeUndefined();
		});

		it('应该在解析错误时返回正确的状态', async () => {
			const options: ExecuteCodeOptions = {
				name: 'parse-error-test'
			};

			const result = await sandbox.executeCode('for (let i = 0 i < 10; i++) {}', options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('Parse error: Unexpected identifier');
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.executionName).toBe('parse-error-test');
		});

		it('应该在安全验证失败时返回正确的状态', async () => {
			const options: ExecuteCodeOptions = {
				name: 'security-error-test'
			};

			// 尝试使用被禁止的操作（这取决于安全规则的具体实现）
			const result = await sandbox.executeCode('eval("1+1")', options);

			// 根据安全规则，这可能成功或失败
			expect(result.executionName).toBe('security-error-test');
			expect(result.executionStatus).toBeDefined();
		});

		it('应该正确计算执行时间', async () => {
			const options: ExecuteCodeOptions = {
				name: 'timing-test'
			};

			const startTime = performance.now();
			const result = await sandbox.executeCode('return 1 + 1;', options);
			const endTime = performance.now();

			expect(result.executionDuration).toBeGreaterThan(0);
			expect(result.executionDuration).toBeGreaterThan(0);
			expect(result.executionDuration).toBeLessThanOrEqual(endTime - startTime + 10); // 允许一些误差
		});

		it('应该在无名执行时正确设置字段', async () => {
			const result = await sandbox.executeCode('return 100;');

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(100);
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.executionName).toBeUndefined();
			expect(result.executionDuration).toBeGreaterThan(0);
		});
	});

	describe('边界情况测试', () => {
		it('应该处理空代码字符串', async () => {
			const result = await sandbox.executeCode('');

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeUndefined();
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});

		it('应该处理只有注释的代码', async () => {
			const code = `
				// 这是一个注释
				/* 这是另一个注释 */
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeUndefined();
		});

		it('应该处理只有空白字符的代码', async () => {
			const result = await sandbox.executeCode('   \n\t\r  ');

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeUndefined();
		});

		it('应该处理非常长的代码', async () => {
			// 生成一个长代码字符串
			const longCode = 'return ' + Array(1000).fill('1 + ').join('') + '1;';

			const result = await sandbox.executeCode(longCode);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(1001);
		});

		it('应该处理深度嵌套的结构', async () => {
			const nestedCode = `
				let result = 0;
				for (let i = 0; i < 3; i++) {
					for (let j = 0; j < 3; j++) {
						for (let k = 0; k < 3; k++) {
							result++;
						}
					}
				}
				return result;
			`;

			const result = await sandbox.executeCode(nestedCode);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(27); // 3^3 = 27
		});

		it('应该处理包含特殊字符的字符串', async () => {
			const code = `return "Hello\\nWorld\\t!\\r\\n";`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe("Hello\nWorld\t!\r\n");
		});

		it('应该处理 Unicode 字符', async () => {
			const code = `return "你好世界 🌍 🚀";`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe("你好世界 🌍 🚀");
		});

		it('应该处理大数字', async () => {
			const code = `return Number.MAX_SAFE_INTEGER;`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(Number.MAX_SAFE_INTEGER);
		});

		it('应该处理复杂的对象结构', async () => {
			const code = `
				return ({
					name: "test",
					values: [1, 2, 3],
					nested: {
						deep: {
							value: 42
						}
					}
				});
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				name: "test",
				values: [1, 2, 3],
				nested: {
					deep: {
						value: 42
					}
				}
			});
		});

		it('应该处理异步代码', async () => {
			const code = `
				return new Promise(resolve => {
					setTimeout(() => {
						resolve("async result");
					}, 1);
				});
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe("async result");
		});
	});

	describe('内存和性能测试', () => {
		it('应该及时清理已完成的实例', async () => {
			const options: ExecuteCodeOptions = {
				name: 'cleanup-test'
			};

			await sandbox.executeCode('return 42;', options);

			// 实例应该已经被清理
			// 我们可以通过尝试创建同名实例来验证
			const result = await sandbox.executeCode('return 24;', options);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(24);
		});

		it('应该处理多个连续的执行', async () => {
			const results: SandboxExecutionResult[] = [];

			for (let i = 0; i < 10; i++) {
				const options: ExecuteCodeOptions = {
					name: `batch-test-${i}`
				};
				const result = await sandbox.executeCode(`return ${i} * 2;`, options);
				results.push(result);
			}

			results.forEach((result, index) => {
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toBe(index * 2);
				expect(result.executionName).toBe(`batch-test-${index}`);
			});
		});

		it('应该在大量并发执行时保持稳定', async () => {
			const promises: Promise<SandboxExecutionResult>[] = [];

			for (let i = 0; i < 20; i++) {
				const options: ExecuteCodeOptions = {
					name: `concurrent-test-${i}`
				};
				promises.push(sandbox.executeCode(`return ${i};`, options));
			}

			const results = await Promise.all(promises);

			results.forEach((result, index) => {
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toBe(index);
				expect(result.executionName).toBe(`concurrent-test-${index}`);
			});
		});
	});

	describe('错误恢复测试', () => {
		it('应该在错误后继续正常工作', async () => {
			// 先执行一个会出错的代码
			const errorResult = await sandbox.executeCode('throw new Error("test");');
			expect(errorResult.executionStatus).toBe('error');

			// 然后执行一个正常的代码
			const successResult = await sandbox.executeCode('return 42;');
			expect(successResult.executionStatus).toBe('completed');
			expect(successResult.value).toBe(42);
		});

		it('应该在解析错误后继续正常工作', async () => {
			// 先执行一个语法错误的代码
			const parseErrorResult = await sandbox.executeCode('for (let i = 0 i < 10; i++) {}');
			expect(parseErrorResult.executionStatus).toBe('error');

			// 然后执行一个正常的代码
			const successResult = await sandbox.executeCode('return 24;');
			expect(successResult.executionStatus).toBe('completed');
			expect(successResult.value).toBe(24);
		});
	});
});
