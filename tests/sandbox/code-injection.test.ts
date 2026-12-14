/**
 * 代码注入和检查点机制测试
 * 
 * 测试 AST 分析、代码注入、检查点响应等功能
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ScriptSandbox,
	ExecutionStatus,
	ExecuteCodeOptions,
	CodeInjector
} from '@/sandbox';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('代码注入和检查点机制', () => {
	let sandbox: ScriptSandbox;
	let codeInjector: CodeInjector;
	let parser: JsParser;
	let lexer: JsLexer;

	// 辅助函数：安全地注入检查点
	const injectCheckpointsWithAST = (code: string, instanceName: string) => {
		lexer.setInput(code);
		const tokens = lexer.tokenize();
		const ast = parser.parse(tokens);
		return codeInjector.injectCheckpoints(code, instanceName, ast);
	};

	beforeEach(() => {
		sandbox = new ScriptSandbox();
		codeInjector = new CodeInjector();
		parser = new JsParser();
		lexer = new JsLexer();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('代码注入测试', () => {
		it('应该成功注入检查点到简单代码', () => {
			const code = 'for (let i = 0; i < 10; i++) { console.log(i); }';
			const result = injectCheckpointsWithAST(code, 'test-instance');

			expect(result.success).toBe(true);
			expect(result.injectedCode).toBeDefined();
			expect(result.checkpointCount).toBeGreaterThan(0);
			expect(result.injectedCode).toContain('__sandbox_checkpoint__');
		});

		it('应该在异步上下文的循环结构中注入检查点', () => {
			const testCases = [
				'async function test() { for (let i = 0; i < 5; i++) { } }',
				'async function test() { while (true) { break; } }',
				'async function test() { do { } while (false); }'
			];

			testCases.forEach(code => {
				const result = injectCheckpointsWithAST(code, 'loop-test');
				expect(result.success).toBe(true);
				expect(result.checkpointCount).toBeGreaterThan(0);
			});
		});

		it('应该在异步函数中注入检查点', () => {
			const code = `
				async function testFunction() {
					console.log("test");
					for (let i = 0; i < 3; i++) {
						console.log(i);
					}
				}
			`;
			const result = injectCheckpointsWithAST(code, 'async-function-test');

			expect(result.success).toBe(true);
			expect(result.injectedCode).toContain('__sandbox_checkpoint__');
		});

		it('应该避免在自己的检查点调用中重复注入', () => {
			const code = '__sandbox_checkpoint__("test");';
			const result = injectCheckpointsWithAST(code, 'no-duplicate');

			expect(result.success).toBe(true);
			// 不应该增加额外的检查点
			const checkpointCount = (result.injectedCode || '').split('__sandbox_checkpoint__').length - 1;
			expect(checkpointCount).toBeLessThanOrEqual(1);
		});

		it('应该处理复杂嵌套结构', () => {
			const code = `
				for (let i = 0; i < 10; i++) {
					if (i % 2 === 0) {
						for (let j = 0; j < 5; j++) {
							console.log(i, j);
						}
					}
				}
			`;
			const result = injectCheckpointsWithAST(code, 'nested-test');

			expect(result.success).toBe(true);
			expect(result.checkpointCount).toBeGreaterThan(1);
		});

		it('应该在注入失败时提供降级处理', () => {
			// 模拟注入失败的情况
			const invalidCode = ''; // 空代码
			const result = injectCheckpointsWithAST(invalidCode, 'fallback-test');

			// 即使是空代码，也应该成功处理
			expect(result.success).toBe(true);
		});
	});

	// 注意：检查点函数现在由沙箱环境自动提供，不再需要手动生成

	describe('集成测试', () => {
		it('应该在命名实例执行时自动注入检查点', async () => {
			const options: ExecuteCodeOptions = {
				name: 'injection-integration'
			};

			const code = 'for (let i = 0; i < 3; i++) { } return 42;';
			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
			expect(result.executionName).toBe('injection-integration');
		});

		it('应该在非命名实例执行时跳过注入', async () => {
			const code = 'for (let i = 0; i < 3; i++) { } return 24;';
			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(24);
			expect(result.executionName).toBeUndefined();
		});

		it('应该在注入失败时继续执行原始代码', async () => {
			const options: ExecuteCodeOptions = {
				name: 'fallback-execution'
			};

			// 使用简单代码确保即使注入失败也能执行
			const result = await sandbox.executeCode('return 1 + 1;', options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(2);
		});

		it('应该正确处理注入后代码的语法正确性', async () => {
			const options: ExecuteCodeOptions = {
				name: 'syntax-test'
			};

			const code = `
				let sum = 0;
				for (let i = 1; i <= 5; i++) {
					sum += i;
				}
				return sum;
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(15); // 1+2+3+4+5 = 15
		});

		it('应该验证注入不影响原始代码逻辑', async () => {
			const options: ExecuteCodeOptions = {
				name: 'logic-preservation'
			};

			const testCases = [
				{ code: 'return 2 * 3;', expected: 6 },
				{ code: 'return [1, 2, 3].length;', expected: 3 },
				{ code: 'return Math.max(1, 5, 3);', expected: 5 },
				{ code: 'return "hello".toUpperCase();', expected: 'HELLO' }
			];

			for (const testCase of testCases) {
				const result = await sandbox.executeCode(testCase.code, options);
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toBe(testCase.expected);
			}
		});

		it('应该验证注入不影响返回值', async () => {
			const options: ExecuteCodeOptions = {
				name: 'return-value-test'
			};

			const code = `
				function calculate() {
					let result = 0;
					for (let i = 1; i <= 10; i++) {
						result += i;
					}
					return result;
				}
				return calculate();
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(55); // 1+2+...+10 = 55
		});
	});

	describe('边界情况测试', () => {
		it('应该处理空代码字符串', async () => {
			const options: ExecuteCodeOptions = {
				name: 'empty-code'
			};

			const result = await sandbox.executeCode('', options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeUndefined();
		});

		it('应该处理只有空白字符的代码', async () => {
			const options: ExecuteCodeOptions = {
				name: 'whitespace-only'
			};

			const result = await sandbox.executeCode('   \n\t  ', options);

			expect(result.executionStatus).toBe('completed');
		});

		it('应该处理语法错误代码', async () => {
			const options: ExecuteCodeOptions = {
				name: 'syntax-error'
			};

			const result = await sandbox.executeCode('for (let i = 0 i < 10; i++) {}', options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('Parse error: Unexpected identifier');
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
		});

		it('应该处理运行时错误', async () => {
			const options: ExecuteCodeOptions = {
				name: 'runtime-error'
			};

			const result = await sandbox.executeCode('throw new Error("Test error");', options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('Test error');
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
		});
	});
});
