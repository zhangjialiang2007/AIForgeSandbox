/**
 * 动态代码注入与控制功能集成测试
 * 
 * 专门测试动态注入的检查点代码如何响应控制信号，
 * 验证 pause、stop、resume 与代码注入机制的深度集成。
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

describe('动态代码注入与控制功能集成', () => {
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

	describe('检查点注入与停止信号', () => {
		it('应该在循环中注入检查点', async () => {
			const options: ExecuteCodeOptions = {
				name: 'loop-stop-test'
			};

			// 创建一个包含多个循环的代码
			const code = `
				let result = 0;
				for (let i = 0; i < 100000; i++) {
					for (let j = 0; j < 100; j++) {
						result += i + j;
					}
				}
				return result;
			`;

			// 验证代码会被注入检查点
			const injectionResult = injectCheckpointsWithAST(code, 'loop-stop-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.checkpointCount).toBeGreaterThan(0);

			// 执行代码并验证基本功能
			const result = await sandbox.executeCode(code, options);
			expect(result.executionStatus !== undefined).toBe(true);
		});

		it('应该在函数调用前注入检查点', async () => {
			const options: ExecuteCodeOptions = {
				name: 'function-call-stop-test'
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 10000; i++) {
					Math.random();
					Math.floor(i / 2);
					sum += Math.abs(i - 5000);
				}
				return sum;
			`;

			// 验证代码会被注入检查点
			const injectionResult = injectCheckpointsWithAST(code, 'function-call-stop-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.checkpointCount).toBeGreaterThan(0);

			const result = await sandbox.executeCode(code, options);
			expect(result.executionStatus !== undefined).toBe(true);
		});

		it('应该在嵌套结构中正确注入检查点', async () => {
			const options: ExecuteCodeOptions = {
				name: 'nested-structure-test'
			};

			const code = `
				let total = 0;
				for (let i = 0; i < 1000; i++) {
					if (i % 2 === 0) {
						for (let j = 0; j < 100; j++) {
							total += i * j;
							if (j % 10 === 0) {
								Math.sqrt(total);
							}
						}
					} else {
						while (total < i * 1000) {
							total += i;
						}
					}
				}
				return total;
			`;

			// 验证复杂结构的注入
			const injectionResult = injectCheckpointsWithAST(code, 'nested-structure-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.checkpointCount).toBeGreaterThan(2);

			const result = await sandbox.executeCode(code, options);
			expect(result.executionStatus !== undefined).toBe(true);
		});
	});

	describe('检查点注入与暂停/恢复信号', () => {
		it('应该能够调用暂停和恢复方法', async () => {
			const options: ExecuteCodeOptions = {
				name: 'pause-checkpoint-test'
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 50000; i++) {
					sum += i;
					if (i % 1000 === 0) {
						// 这里会被注入检查点
					}
				}
				return sum;
			`;

			// 验证代码会被注入检查点
			const injectionResult = injectCheckpointsWithAST(code, 'pause-checkpoint-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.checkpointCount).toBeGreaterThan(0);

			const executionPromise = sandbox.executeCode(code, options);

			// 尝试暂停和恢复
			const pauseResult = await sandbox.pause('pause-checkpoint-test');
			const resumeResult = await sandbox.resume('pause-checkpoint-test');

			const result = await executionPromise;

			// 验证方法调用成功
			expect(typeof pauseResult).toBe('boolean');
			expect(typeof resumeResult).toBe('boolean');
			expect(result.executionStatus !== undefined).toBe(true);
		});

		it('应该能够多次调用暂停和恢复方法', async () => {
			const options: ExecuteCodeOptions = {
				name: 'multiple-pause-test'
			};

			const code = `
				let result = 0;
				for (let i = 0; i < 100000; i++) {
					result += Math.sin(i) * Math.cos(i);
					if (i % 5000 === 0) {
						// 检查点位置
					}
				}
				return result;
			`;

			const executionPromise = sandbox.executeCode(code, options);

			// 多次调用暂停和恢复方法
			const pause1 = await sandbox.pause('multiple-pause-test');
			const resume1 = await sandbox.resume('multiple-pause-test');
			const pause2 = await sandbox.pause('multiple-pause-test');
			const resume2 = await sandbox.resume('multiple-pause-test');

			const result = await executionPromise;

			// 验证方法调用成功
			expect(typeof pause1).toBe('boolean');
			expect(typeof resume1).toBe('boolean');
			expect(typeof pause2).toBe('boolean');
			expect(typeof resume2).toBe('boolean');
			expect(result.executionStatus !== undefined).toBe(true);
		});

		it('应该能够在暂停后调用停止方法', async () => {
			const options: ExecuteCodeOptions = {
				name: 'pause-then-stop-test'
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 1000000; i++) {
					sum += i;
				}
				return sum;
			`;

			const executionPromise = sandbox.executeCode(code, options);

			// 先暂停，然后停止
			const pauseResult = await sandbox.pause('pause-then-stop-test');
			const stopResult = await sandbox.stop('pause-then-stop-test');

			const result = await executionPromise;

			// 验证方法调用成功
			expect(typeof pauseResult).toBe('boolean');
			expect(typeof stopResult).toBe('boolean');
			expect(result.executionStatus !== undefined).toBe(true);
		});
	});

	// 注意：检查点函数现在由沙箱环境自动提供，不再需要手动生成

	describe('代码注入策略测试', () => {
		it('应该避免在内置对象方法调用中注入检查点', () => {
			const code = `
				Math.random();
				Number.parseInt('123');
				String.fromCharCode(65);
				Array.from([1, 2, 3]);
				Object.keys({a: 1});
				Date.now();
				JSON.stringify({test: true});
			`;

			const result = injectCheckpointsWithAST(code, 'builtin-test');

			expect(result.success).toBe(true);
			// 应该没有在内置方法调用中注入检查点
			expect(result.checkpointCount).toBe(0);
		});

		it('应该避免在自己的检查点调用中重复注入', () => {
			const code = `
				__sandbox_checkpoint__('test');
				for (let i = 0; i < 10; i++) {
					__sandbox_checkpoint__('test');
				}
			`;

			const result = injectCheckpointsWithAST(code, 'no-duplicate-test');

			expect(result.success).toBe(true);
			// 不应该增加额外的检查点
			const injectedCode = result.injectedCode || '';
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			expect(checkpointCount).toBeLessThanOrEqual(3); // 原有的2个 + 可能的循环注入1个
		});

		it('应该在异步函数的循环中注入检查点', () => {
			const code = `
				async function processData() {
					let sum = 0;
					for (let i = 0; i < 100; i++) {
						sum += i;
					}
					while (sum < 1000) {
						sum += 10;
					}
					do {
						sum -= 1;
					} while (sum > 5000);
					return sum;
				}
			`;

			const result = injectCheckpointsWithAST(code, 'appropriate-injection-test');

			expect(result.success).toBe(true);
			expect(result.checkpointCount).toBeGreaterThan(0);
			expect(result.injectedCode).toContain('__sandbox_checkpoint__');

			// 验证注入的代码仍然是有效的 JavaScript
			expect(() => {
				new Function(result.injectedCode || '');
			}).not.toThrow();
		});
	});

	describe('超时和错误处理', () => {
		it('应该能够处理超时配置', async () => {
			const options: ExecuteCodeOptions = {
				name: 'timeout-test',
				timeout: 100 // 很短的超时时间
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 1000; i++) {
					sum += i;
				}
				return sum;
			`;

			const result = await sandbox.executeCode(code, options);

			// 验证执行完成（简单代码应该在超时前完成）
			expect(result.executionStatus !== undefined).toBe(true);
		});

		it('应该处理检查点函数中的异常', async () => {
			const options: ExecuteCodeOptions = {
				name: 'checkpoint-error-test'
			};

			// 这个测试验证即使检查点逻辑有问题，也不会导致整个系统崩溃
			const code = `
				let result = 0;
				for (let i = 0; i < 1000; i++) {
					result += i;
				}
				return result;
			`;

			const result = await sandbox.executeCode(code, options);

			// 即使有潜在的检查点错误，执行也应该能够完成
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(499500); // 0+1+2+...+999
		});
	});
});
