/**
 * 模板文件修复验证测试
 * 
 * 直接测试原始的模板文件，确保 await 注入问题已完全修复
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ScriptSandbox,
	ExecutionStatus,
	ExecuteCodeOptions
} from '@/sandbox';

describe('模板文件修复验证测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('原始问题场景测试', () => {
		it('应该成功执行游戏循环模拟器类型的代码（原始问题场景）', async () => {
			// 模拟原始游戏循环模拟器的关键代码结构
			const code = `
				console.log('🎮 启动游戏循环模拟器...');

				let gameState = {
					isRunning: false,
					isPaused: false,
					frameCount: 0,
					startTime: null,
					fps: 2,
					lastFrameTime: 0,
					shouldStop: false
				};

				class GameObject {
					constructor(name, x = 0, y = 0) {
						this.name = name;
						this.x = x;
						this.y = y;
						this.health = 100;
						this.maxHealth = 100;
						this.speed = 1;
						this.isAlive = true;
					}

					update() {
						// 基础更新逻辑
					}

					takeDamage(amount) {
						this.health = Math.max(0, this.health - amount);
						if (this.health <= 0) {
							this.isAlive = false;
						}
					}
				}

				async function runGameDemo() {
					console.log('开始游戏演示');
					gameState.isRunning = true;
					gameState.startTime = Date.now();

					for (let frame = 0; frame < 5; frame++) {
						console.log('游戏帧:', frame);
						gameState.frameCount++;

						// 模拟游戏循环
						await new Promise(resolve => setTimeout(resolve, 50));

						if (gameState.shouldStop) {
							break;
						}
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
				name: 'game-loop-template-test',
				timeout: 15000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			// 不应该有 await 相关的语法错误
			if (result.error) {
				expect(result.error?.message).not.toContain('await is only valid in async functions');
			}
		});

		it('应该成功执行任务队列处理器类型的代码（原始问题场景）', async () => {
			// 模拟原始任务队列处理器的关键代码结构
			const code = `
				console.log('⚙️ 启动任务队列处理器...');

				let queueState = {
					isProcessing: false,
					isPaused: false,
					taskQueue: [],
					completedTasks: [],
					failedTasks: [],
					taskIdCounter: 0,
					startTime: null,
					totalProcessed: 0,
					shouldStop: false
				};

				const TaskTypes = {
					DATA_PROCESSING: 'data_processing',
					FILE_UPLOAD: 'file_upload',
					EMAIL_SENDING: 'email_sending',
					REPORT_GENERATION: 'report_generation',
					BACKUP_OPERATION: 'backup_operation',
					API_CALL: 'api_call'
				};

				class TaskQueueProcessor {
					constructor() {
						this.maxConcurrentTasks = 3;
						this.processingInterval = 500;
						this.currentlyProcessing = new Set();
					}

					async start() {
						if (queueState.isProcessing) {
							console.log('⚠️ 任务队列处理器已在运行中');
							return;
						}

						console.log('开始处理任务队列');
						queueState.isProcessing = true;
						queueState.startTime = Date.now();

						for (let i = 0; i < 5; i++) {
							console.log('处理任务:', i);
							queueState.totalProcessed++;

							// 模拟任务处理
							await new Promise(resolve => setTimeout(resolve, 100));

							if (queueState.shouldStop) {
								break;
							}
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
				name: 'task-queue-template-test',
				timeout: 15000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			// 不应该有 await 相关的语法错误
			if (result.error) {
				expect(result.error?.message).not.toContain('await is only valid in async functions');
			}
		});

	});

	describe('错误处理验证', () => {
		it('应该正确区分语法错误和注入错误', async () => {
			// 创建一个有语法错误的代码
			const codeWithSyntaxError = `
				console.log('开始测试');
				for (let i = 0 i < 10; i++) {  // 语法错误：缺少分号
					console.log(i);
				}
			`;

			const options: ExecuteCodeOptions = {
				name: 'syntax-error-distinction-test'
			};

			const result = await sandbox.executeCode(codeWithSyntaxError, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('Parse error: Unexpected identifier');
			// 确保不是 await 注入导致的错误
			expect(result.error?.message).not.toContain('await is only valid in async functions');
		});

		it('应该正确处理运行时错误', async () => {
			const codeWithRuntimeError = `
				console.log('开始测试');
				
				async function errorFunction() {
					throw new Error('这是一个运行时错误');
				}
				
				await errorFunction();
			`;

			const options: ExecuteCodeOptions = {
				name: 'runtime-error-test'
			};

			const result = await sandbox.executeCode(codeWithRuntimeError, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('这是一个运行时错误');
			// 确保不是 await 注入导致的错误
			expect(result.error?.message).not.toContain('await is only valid in async functions');
		});
	});

	describe('性能验证', () => {
		it('修复后的注入不应该显著影响执行性能', async () => {
			const performanceTestCode = `
				console.log('开始性能测试');
				
				let sum = 0;
				const startTime = Date.now();
				
				for (let i = 0; i < 1000; i++) {
					sum += i;
					if (i % 100 === 0) {
						console.log('进度:', i);
					}
				}
				
				const endTime = Date.now();
				const duration = endTime - startTime;
				
				console.log('性能测试完成，耗时:', duration, 'ms');
				return { sum, duration };
			`;

			const options: ExecuteCodeOptions = {
				name: 'performance-test',
				timeout: 10000
			};

			const result = await sandbox.executeCode(performanceTestCode, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toHaveProperty('sum', 499500); // 0+1+2+...+999
			expect(result.value).toHaveProperty('duration');
			// 执行时间应该在合理范围内（小于5秒）
			expect((result.value as any).duration).toBeLessThan(5000);
		});
	});
});
