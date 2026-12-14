/**
 * Await 注入问题修复测试
 * 
 * 测试智能检查点注入策略，确保解决 "await is only valid in async functions" 问题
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

describe('Await 注入问题修复测试', () => {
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

	describe('智能的异步检查点注入策略', () => {
		it('应该在异步函数中注入 await 检查点', () => {
			const code = `
				async function testFunction() {
					for (let i = 0; i < 5; i++) {
						console.log(i);
					}
				}
			`;
			const result = injectCheckpointsWithAST(code, 'async-test');

			expect(result.success).toBe(true);
			expect(result.injectedCode).toContain('await __sandbox_checkpoint__');
		});

		it('应该在顶层循环中注入 await 检查点', () => {
			const code = `
				for (let i = 0; i < 5; i++) {
					console.log(i);
				}
			`;
			const result = injectCheckpointsWithAST(code, 'toplevel-test');

			expect(result.success).toBe(true);
			// 顶层循环应该注入检查点（因为在 async function 包装中）
			expect(result.injectedCode).toContain('await __sandbox_checkpoint__');
		});

		it('应该在顶层代码中正确处理 await 调用', () => {
			const code = `
				console.log('开始测试');
				await someFunction().catch(error => {
					console.error('错误:', error);
				});
			`;
			const result = injectCheckpointsWithAST(code, 'toplevel-await');

			expect(result.success).toBe(true);
			// 修复后的注入器现在可以正确在顶层 await 表达式前注入检查点
			// 这对于监控和控制长时间运行的异步操作非常重要
			expect(result.checkpointCount).toBe(1);
		});

		it('应该跳过普通函数内的循环，只处理异步函数', () => {
			const code = `
				function normalFunction() {
					for (let i = 0; i < 5; i++) {
						console.log('处理:', i);
					}
				}

				async function asyncMethod() {
					for (let i = 0; i < 3; i++) {
						await new Promise(resolve => setTimeout(resolve, 100));
					}
				}
			`;
			const result = injectCheckpointsWithAST(code, 'mixed-functions');

			expect(result.success).toBe(true);

			// 新的注入器只在异步函数体开始处注入检查点
			expect(result.checkpointCount).toBeGreaterThan(0);
			expect(result.injectedCode).toContain('await __sandbox_checkpoint__');

			// 验证检查点只在异步函数中，不在普通函数中
			// 检查点应该在异步函数体内，而不是在普通函数体内
			const lines = result.injectedCode?.split('\n') || [];

			// 找到普通函数的开始和结束
			const normalFunctionStart = lines.findIndex(line => line.includes('function normalFunction'));
			const normalFunctionEnd = lines.findIndex((line, index) =>
				index > normalFunctionStart && line.trim() === '}'
			);

			// 检查普通函数体内是否有检查点
			const normalFunctionBody = lines.slice(normalFunctionStart, normalFunctionEnd + 1);

			const hasCheckpointInNormalFunction = normalFunctionBody.some(line =>
				line.includes('__sandbox_checkpoint__')
			);
			expect(hasCheckpointInNormalFunction).toBe(false);
		});
	});

	// 注意：检查点函数现在由沙箱环境自动提供，不再需要手动生成

	describe('实际问题场景测试', () => {
		it('应该成功执行游戏循环模拟器类型的代码', async () => {
			const code = `
				console.log('🎮 启动游戏循环模拟器...');
				
				let gameState = {
					isRunning: false,
					frameCount: 0,
					shouldStop: false
				};
				
				class GameObject {
					constructor(name) {
						this.name = name;
						this.health = 100;
					}
					
					update() {
						// 游戏对象更新逻辑
					}
				}
				
				async function runGameDemo() {
					console.log('开始游戏演示');
					gameState.isRunning = true;
					
					for (let frame = 0; frame < 3; frame++) {
						console.log('游戏帧:', frame);
						gameState.frameCount++;
						
						// 模拟游戏循环
						await new Promise(resolve => setTimeout(resolve, 10));
					}
					
					gameState.isRunning = false;
					console.log('游戏演示完成');
					return 'game demo completed';
				}
				
				// 启动演示 - 这里是原来的问题所在
				await runGameDemo().catch(error => {
					console.error('❌ 游戏演示出错:', error);
				});
			`;

			const options: ExecuteCodeOptions = {
				name: 'game-loop-fix-test',
				timeout: 10000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});

		it('应该成功执行任务队列处理器类型的代码', async () => {
			const code = `
				console.log('⚙️ 启动任务队列处理器...');
				
				let queueState = {
					isProcessing: false,
					taskQueue: [],
					shouldStop: false
				};
				
				class TaskQueueProcessor {
					constructor() {
						this.maxConcurrentTasks = 3;
					}
					
					async start() {
						console.log('开始处理任务队列');
						queueState.isProcessing = true;
						
						for (let i = 0; i < 3; i++) {
							console.log('处理任务:', i);
							await new Promise(resolve => setTimeout(resolve, 10));
						}
						
						queueState.isProcessing = false;
						console.log('任务队列处理完成');
						return 'queue processed';
					}
				}
				
				async function runTaskProcessorDemo() {
					const processor = new TaskQueueProcessor();
					return await processor.start();
				}
				
				// 启动演示 - 这里是原来的问题所在
				await runTaskProcessorDemo().catch(error => {
					console.error('❌ 任务处理器演示出错:', error);
				});
			`;

			const options: ExecuteCodeOptions = {
				name: 'task-queue-fix-test',
				timeout: 10000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});

		it('应该成功执行混合异步代码', async () => {
			const code = `
				// 同步函数
				function syncFunction() {
					console.log('同步函数执行');
					for (let i = 0; i < 3; i++) {
						console.log('同步循环:', i);
					}
					return 'sync result';
				}
				
				// 异步函数
				async function asyncFunction() {
					console.log('异步函数开始');
					for (let i = 0; i < 3; i++) {
						console.log('异步循环:', i);
						await new Promise(resolve => setTimeout(resolve, 10));
					}
					console.log('异步函数完成');
					return 'async result';
				}
				
				// 混合调用
				const syncResult = syncFunction();
				const asyncResult = await asyncFunction();
				
				console.log('混合代码测试完成');
				return { sync: syncResult, async: asyncResult };
			`;

			const options: ExecuteCodeOptions = {
				name: 'mixed-async-fix-test',
				timeout: 10000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				sync: 'sync result',
				async: 'async result'
			});
		});
	});

	describe('错误处理测试', () => {
		it('应该正确处理语法错误而不是注入错误', async () => {
			const code = `
				// 故意的语法错误
				for (let i = 0 i < 10; i++) {
					console.log(i);
				}
			`;

			const options: ExecuteCodeOptions = {
				name: 'syntax-error-test'
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('Parse error: Unexpected identifier');
			// 不应该包含 await 相关的错误
			expect(result.error?.message).not.toContain('await is only valid in async functions');
		});

		it('应该区分注入错误和用户代码错误', async () => {
			const code = `
				// 用户代码中的运行时错误
				async function userFunction() {
					throw new Error('User error');
				}
				
				await userFunction();
			`;

			const options: ExecuteCodeOptions = {
				name: 'user-error-test'
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('User error');
			// 不应该包含 await 注入相关的错误
			expect(result.error?.message).not.toContain('await is only valid in async functions');
		});
	});

	describe('性能和稳定性测试', () => {
		it('应该在大量循环中正确注入检查点', async () => {
			const code = `
				let sum = 0;
				for (let i = 0; i < 100; i++) {
					sum += i;
					if (i % 10 === 0) {
						console.log('进度:', i);
					}
				}
				return sum;
			`;

			const options: ExecuteCodeOptions = {
				name: 'performance-test',
				timeout: 5000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(4950); // 0+1+2+...+99 = 4950
		});

		it('应该在嵌套异步结构中正确工作', async () => {
			const code = `
				async function outerAsync() {
					console.log('外层异步开始');
					
					for (let i = 0; i < 2; i++) {
						console.log('外层循环:', i);
						
						async function innerAsync() {
							for (let j = 0; j < 2; j++) {
								console.log('内层循环:', j);
								await new Promise(resolve => setTimeout(resolve, 5));
							}
						}
						
						await innerAsync();
					}
					
					console.log('外层异步完成');
					return 'nested async completed';
				}
				
				await outerAsync();
			`;

			const options: ExecuteCodeOptions = {
				name: 'nested-async-test',
				timeout: 5000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});
	});
});
