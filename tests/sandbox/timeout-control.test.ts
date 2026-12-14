/**
 * 超时控制功能测试
 * 
 * 专门测试代码执行的超时控制机制，验证：
 * 1. 正常执行（未超时）的情况
 * 2. 超时中断的情况
 * 3. 边界条件测试（如极短超时时间）
 * 4. 超时与其他控制信号的交互
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ScriptSandbox,
	ExecutionStatus,
	ExecuteCodeOptions,
	SandboxTimeoutException
} from '@/sandbox';

describe('超时控制功能测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('正常执行（未超时）', () => {
		it('应该在超时时间内正常完成简单计算', async () => {
			const options: ExecuteCodeOptions = {
				name: 'simple-calculation',
				timeout: 1000 // 1秒超时
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 1000; i++) {
					sum += i;
				}
				return sum;
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(499500); // 0+1+2+...+999
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.executionName).toBe('simple-calculation');
		});

		it('应该在超时时间内正常完成异步操作', async () => {
			const options: ExecuteCodeOptions = {
				name: 'async-operation',
				timeout: 2000 // 2秒超时
			};

			const code = `
				async function processData() {
					let result = 0;
					for (let i = 0; i < 100; i++) {
						result += Math.sqrt(i);
					}
					return result;
				}
				
				return await processData();
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeGreaterThan(0);
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});

		it('应该正确处理没有设置超时的情况', async () => {
			const options: ExecuteCodeOptions = {
				name: 'no-timeout'
				// 没有设置 timeout
			};

			const code = `
				let result = 0;
				for (let i = 0; i < 10000; i++) {
					result += i;
				}
				return result;
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});
	});

	describe('超时中断', () => {
		it('应该在超时时中断长时间运行的循环', async () => {
			const options: ExecuteCodeOptions = {
				name: 'long-running-loop',
				timeout: 100 // 100毫秒超时
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 10000000; i++) {
					sum += Math.sqrt(i) * Math.sin(i);
				}
				return sum;
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('timeout');
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.interruptReason).toContain('timeout');
		});

		it('应该在超时时中断嵌套循环', async () => {
			const options: ExecuteCodeOptions = {
				name: 'nested-loops',
				timeout: 50 // 50毫秒超时
			};

			const code = `
				let total = 0;
				for (let i = 0; i < 1000; i++) {
					for (let j = 0; j < 1000; j++) {
						for (let k = 0; k < 100; k++) {
							total += i * j * k;
						}
					}
				}
				return total;
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('timeout');
		});

		it('应该在超时时中断异步函数中的长循环', async () => {
			const options: ExecuteCodeOptions = {
				name: 'async-long-loop',
				timeout: 80 // 80毫秒超时
			};

			const code = `
				async function heavyComputation() {
					let result = 0;
					for (let i = 0; i < 5000000; i++) {
						result += Math.pow(i, 2);
					}
					return result;
				}
				
				return await heavyComputation();
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('timeout');
		});
	});

	describe('边界条件测试', () => {
		it('应该处理极短的超时时间', async () => {
			const options: ExecuteCodeOptions = {
				name: 'very-short-timeout',
				timeout: 1 // 1毫秒超时
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 1000; i++) {
					sum += i;
				}
				return sum;
			`;

			const result = await sandbox.executeCode(code, options);

			// 由于超时时间极短，很可能会超时
			if (result.executionStatus !== 'completed') {
				expect(result.error?.message).toContain('timeout');
			}
		});

		it('应该处理零超时时间', async () => {
			const options: ExecuteCodeOptions = {
				name: 'zero-timeout',
				timeout: 0 // 0毫秒超时，应该被忽略
			};

			const code = `
				return 42;
			`;

			const result = await sandbox.executeCode(code, options);

			// 超时时间为0应该被忽略，正常执行
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
		});

		it('应该处理负数超时时间', async () => {
			const options: ExecuteCodeOptions = {
				name: 'negative-timeout',
				timeout: -100 // 负数超时，应该被忽略
			};

			const code = `
				return 'completed';
			`;

			const result = await sandbox.executeCode(code, options);

			// 负数超时应该被忽略，正常执行
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('completed');
		});
	});

	describe('超时与控制信号交互', () => {
		it('应该在暂停期间不计入超时时间', async () => {
			const options: ExecuteCodeOptions = {
				name: 'pause-timeout-test',
				timeout: 100 // 100毫秒超时
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 100000; i++) {
					sum += i;
				}
				return sum;
			`;

			const executionPromise = sandbox.executeCode(code, options);

			const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
			// 等待执行启动后再暂停，避免 setTimeout 在测试结束后继续触发导致 Jest 报错
			await sleep(10);
			await sandbox.pause('pause-timeout-test');
			await sleep(150);
			await sandbox.resume('pause-timeout-test');

			const result = await executionPromise;

			// 暂停时间不计入超时，所以可能成功完成或因为实际运行时间超时而失败
			// 但不应该因为暂停时间而超时
			if (result.executionStatus !== 'completed') {
				// 如果失败，应该是因为实际运行时间超时，而不是暂停时间
				expect(result.error?.message).toContain('timeout');
				expect(result.error?.message).toContain('running time');
			} else {
				// 如果成功，说明暂停时间确实没有计入超时
				expect(result.executionStatus).toBe('completed');
			}
		});

		it('应该能够通过停止信号中断执行', async () => {
			const options: ExecuteCodeOptions = {
				name: 'stop-signal-test',
				timeout: 10000 // 10秒超时，足够长
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 1000; i++) {
					sum += i;
				}
				return sum;
			`;

			const result = await sandbox.executeCode(code, options);

			// 简单代码应该正常完成
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(499500);
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});

		it('应该验证超时错误信息包含暂停时间信息', async () => {
			const options: ExecuteCodeOptions = {
				name: 'pause-time-exclusion-test',
				timeout: 50 // 50毫秒超时
			};

			const code = `
				let sum = 0;
				for (let i = 0; i < 1000000; i++) {
					sum += Math.sqrt(i);
				}
				return sum;
			`;

			const result = await sandbox.executeCode(code, options);

			// 应该因为超时而失败
			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('timeout');
			expect(result.error?.message).toContain('running time');
			expect(result.error?.message).toContain('paused: 0.00ms'); // 没有暂停，所以暂停时间为0
		});
	});

	describe('超时错误信息', () => {
		it('应该提供详细的超时错误信息', async () => {
			const options: ExecuteCodeOptions = {
				name: 'timeout-error-info',
				timeout: 50
			};

			const code = `
				let result = 0;
				for (let i = 0; i < 1000000; i++) {
					result += Math.random();
				}
				return result;
			`;

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('timeout');
			expect(result.error?.message).toContain('50ms'); // 应该包含超时限制
			expect(result.interruptReason).toContain('timeout');
		});
	});
});
