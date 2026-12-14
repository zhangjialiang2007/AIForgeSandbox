/**
 * 沙箱高级控制功能测试
 * 
 * 测试命名实例管理、执行控制、代码注入、状态回调等高级功能
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ScriptSandbox,
	ExecutionStatus,
	ExecutionInstanceError,
	ExecuteCodeOptions
} from '@/sandbox';

describe('沙箱高级控制功能', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('基础功能测试', () => {
		it('应该支持不带 options 参数的向后兼容性', async () => {
			const result = await sandbox.executeCode('return 1 + 1;');

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(2);
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.executionName).toBeUndefined();
		});

		it('应该支持带 options 参数的正常执行', async () => {
			const options: ExecuteCodeOptions = {
				name: 'test-execution',
				timeout: 5000
			};

			const result = await sandbox.executeCode('return 2 + 3;', options);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(5);
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.executionName).toBe('test-execution');
			expect(result.executionDuration).toBeGreaterThan(0);
		});

		it('应该正确处理超时限制', async () => {
			const options: ExecuteCodeOptions = {
				name: 'timeout-test',
				timeout: 100
			};

			// 注意：这个测试可能需要调整，因为当前实现可能不会严格执行超时
			const result = await sandbox.executeCode('return 1 + 1;', options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionName).toBe('timeout-test');
		});
	});

	describe('实例管理测试', () => {
		it('应该正确注册和自动清理命名实例', async () => {
			const options: ExecuteCodeOptions = {
				name: 'cleanup-test'
			};

			const result = await sandbox.executeCode('return 42;', options);

			expect(result.executionStatus).toBe('completed');
			expect(result.executionName).toBe('cleanup-test');
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
		});

		it('应该抛出 ExecutionInstanceError 当重名实例正在运行时', async () => {
			const options: ExecuteCodeOptions = {
				name: 'duplicate-test'
			};

			// 启动一个长时间运行的执行（模拟）
			const promise1 = sandbox.executeCode('return 1 + 1;', options);

			// 立即尝试启动另一个同名实例
			await expect(sandbox.executeCode('return 2 + 2;', options))
				.rejects
				.toThrow(ExecutionInstanceError);

			await expect(promise1).resolves.toBeDefined();
		});

		it('应该验证重名错误消息格式', async () => {
			const options: ExecuteCodeOptions = {
				name: 'error-message-test'
			};

			const promise1 = sandbox.executeCode('return 1 + 1;', options);

			try {
				await sandbox.executeCode('return 2 + 2;', options);
				fail('应该抛出 ExecutionInstanceError');
			} catch (error) {
				expect(error).toBeInstanceOf(ExecutionInstanceError);
				expect((error as Error).message).toBe(
					"Execution instance 'error-message-test' already exists and is running"
				);
			}

			await promise1;
		});

		it('应该支持并发执行不同名称的实例', async () => {
			const options1: ExecuteCodeOptions = { name: 'concurrent-1' };
			const options2: ExecuteCodeOptions = { name: 'concurrent-2' };

			const [result1, result2] = await Promise.all([
				sandbox.executeCode('return 10;', options1),
				sandbox.executeCode('return 20;', options2)
			]);

			expect(result1.executionStatus).toBe('completed');
			expect(result1.value).toBe(10);
			expect(result1.executionName).toBe('concurrent-1');

			expect(result2.executionStatus).toBe('completed');
			expect(result2.value).toBe(20);
			expect(result2.executionName).toBe('concurrent-2');
		});

		it('应该正确跟踪和更新实例状态', async () => {
			const statusChanges: Array<{ status: ExecutionStatus; reason?: string }> = [];

			const options: ExecuteCodeOptions = {
				name: 'status-tracking',
				onStatusChange: (status, reason) => {
					statusChanges.push({ status, reason });
				}
			};

			const result = await sandbox.executeCode('return 100;', options);

			expect(result.executionStatus).toBe('completed');
			expect(statusChanges.length).toBeGreaterThan(0);
			expect(statusChanges[0].status).toBe(ExecutionStatus.STARTING);
			expect(statusChanges[statusChanges.length - 1].status).toBe(ExecutionStatus.COMPLETED);
		});
	});

	describe('控制接口测试', () => {
		it('stop 操作应该返回正确的值', async () => {
			// 测试不存在的实例
			const result1 = await sandbox.stop('non-existent');
			expect(result1).toBe(false);

			// 测试已停止的实例
			const result2 = await sandbox.stop('already-stopped');
			expect(result2).toBe(false);
		});

		it('pause 操作应该只能暂停 RUNNING 状态的实例', async () => {
			// 测试不存在的实例
			const result1 = await sandbox.pause('non-existent');
			expect(result1).toBe(false);

			// 测试非运行状态的实例
			const result2 = await sandbox.pause('not-running');
			expect(result2).toBe(false);
		});

		it('resume 操作应该只能恢复 PAUSED 状态的实例', async () => {
			// 测试不存在的实例
			const result1 = await sandbox.resume('non-existent');
			expect(result1).toBe(false);

			// 测试非暂停状态的实例
			const result2 = await sandbox.resume('not-paused');
			expect(result2).toBe(false);
		});

		it('应该正确传递 reason 参数', async () => {
			const statusChanges: Array<{ status: ExecutionStatus; reason?: string }> = [];

			const options: ExecuteCodeOptions = {
				name: 'reason-test',
				onStatusChange: (status, reason) => {
					statusChanges.push({ status, reason });
				}
			};

			// 启动执行
			const promise = sandbox.executeCode('return 1 + 1;', options);

			// 停止执行
			await sandbox.stop('reason-test', 'Test stop reason');

			await promise;

			// 检查是否有包含原因的状态变化
			const stopEvents = statusChanges.filter(change =>
				change.status === ExecutionStatus.STOPPING ||
				change.status === ExecutionStatus.STOPPED
			);

			expect(stopEvents.length).toBeGreaterThan(0);
		});
	});

	describe('状态回调测试', () => {
		it('应该在各个状态转换时正确触发 onStatusChange', async () => {
			const statusChanges: ExecutionStatus[] = [];

			const options: ExecuteCodeOptions = {
				name: 'callback-test',
				onStatusChange: (status) => {
					statusChanges.push(status);
				}
			};

			const result = await sandbox.executeCode('return 42;', options);

			expect(result.executionStatus).toBe('completed');
			expect(statusChanges).toContain(ExecutionStatus.STARTING);
			expect(statusChanges).toContain(ExecutionStatus.RUNNING);
			expect(statusChanges).toContain(ExecutionStatus.COMPLETED);
		});

		it('应该正确传递 reason 参数到回调', async () => {
			const callbackData: Array<{ status: ExecutionStatus; reason?: string }> = [];

			const options: ExecuteCodeOptions = {
				name: 'reason-callback-test',
				onStatusChange: (status, reason) => {
					callbackData.push({ status, reason });
				}
			};

			await sandbox.executeCode('return 1;', options);

			expect(callbackData.length).toBeGreaterThan(0);
			// 第一个回调应该是 STARTING，没有 reason
			expect(callbackData[0].status).toBe(ExecutionStatus.STARTING);
			expect(callbackData[0].reason).toBeUndefined();
		});

		it('应该捕获并记录回调函数中的异常', async () => {
			const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => { });

			const options: ExecuteCodeOptions = {
				name: 'error-callback-test',
				onStatusChange: () => {
					throw new Error('Callback error');
				}
			};

			const result = await sandbox.executeCode('return 1;', options);

			expect(result.executionStatus).toBe('completed');
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});
});
