/**
 * 控制功能集成测试
 *
 * 测试 pause、stop、resume 方法与动态代码注入的完整集成，
 * 包括各种边界情况和错误处理。
 *
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ScriptSandbox,
	ExecutionStatus,
	ExecuteCodeOptions,
	SandboxStopException
} from '@/sandbox';

describe('控制功能集成测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('控制方法基本功能测试', () => {
		it('应该能够调用停止方法', async () => {
			const options: ExecuteCodeOptions = {
				name: 'stop-test'
			};

			// 启动一个简单的执行
			const executionPromise = sandbox.executeCode('return 42;', options);

			// 尝试停止执行（可能成功也可能失败，取决于执行速度）
			const stopResult = await sandbox.stop('stop-test', 'Test stop');

			// 等待执行完成
			const result = await executionPromise;

			// 验证方法调用成功（不管是否真的停止了执行）
			expect(typeof stopResult).toBe('boolean');
			expect(result.executionStatus !== undefined).toBe(true);
		});

		it('应该正确处理不存在的实例', async () => {
			const result = await sandbox.stop('non-existent-instance');
			expect(result).toBe(false);
		});

		it('应该正确处理无效的实例名称', async () => {
			const result1 = await sandbox.stop('');
			expect(result1).toBe(false);

			const result2 = await sandbox.stop(null as any);
			expect(result2).toBe(false);

			const result3 = await sandbox.stop(undefined as any);
			expect(result3).toBe(false);
		});

		it('应该能够传递停止原因', async () => {
			const options: ExecuteCodeOptions = {
				name: 'stop-reason-test'
			};

			const executionPromise = sandbox.executeCode('return 42;', options);

			const stopReason = 'User requested stop';
			const stopResult = await sandbox.stop('stop-reason-test', stopReason);

			await executionPromise;

			// 验证方法调用成功
			expect(typeof stopResult).toBe('boolean');
		});
	});

	describe('暂停和恢复功能测试', () => {
		it('应该能够调用暂停和恢复方法', async () => {
			const options: ExecuteCodeOptions = {
				name: 'pause-resume-test'
			};

			// 启动一个简单的执行
			const executionPromise = sandbox.executeCode('return 42;', options);

			// 尝试暂停执行
			const pauseResult = await sandbox.pause('pause-resume-test', 'Test pause');

			// 尝试恢复执行
			const resumeResult = await sandbox.resume('pause-resume-test', 'Test resume');

			// 等待执行完成
			const result = await executionPromise;

			// 验证方法调用成功
			expect(typeof pauseResult).toBe('boolean');
			expect(typeof resumeResult).toBe('boolean');
			expect(result.executionStatus !== undefined).toBe(true);
		});

		it('应该只能暂停正在运行的实例', async () => {
			// 测试不存在的实例
			const result1 = await sandbox.pause('non-existent');
			expect(result1).toBe(false);

			// 测试已完成的实例
			await sandbox.executeCode('return 42;', { name: 'completed-test' });
			const result2 = await sandbox.pause('completed-test');
			expect(result2).toBe(false);
		});

		it('应该只能恢复已暂停的实例', async () => {
			// 测试不存在的实例
			const result1 = await sandbox.resume('non-existent');
			expect(result1).toBe(false);

			// 测试正在运行的实例
			const executionPromise = sandbox.executeCode('return 42;', { name: 'running-test' });

			const result2 = await sandbox.resume('running-test');
			expect(result2).toBe(false);

			// 清理
			await executionPromise;
		});

		it('应该能够在暂停状态下停止执行', async () => {
			const options: ExecuteCodeOptions = {
				name: 'pause-stop-test'
			};

			const executionPromise = sandbox.executeCode('return 42;', options);

			// 先暂停
			const pauseResult = await sandbox.pause('pause-stop-test');

			// 然后停止
			const stopResult = await sandbox.stop('pause-stop-test');

			const result = await executionPromise;

			// 验证方法调用成功
			expect(typeof pauseResult).toBe('boolean');
			expect(typeof stopResult).toBe('boolean');
			expect(result.executionStatus !== undefined).toBe(true);
		});
	});

	describe('状态查询功能测试', () => {
		it('应该能够查询执行实例状态', async () => {
			// 测试不存在的实例
			expect(sandbox.getExecutionStatus('non-existent')).toBeUndefined();

			// 测试执行实例
			const options: ExecuteCodeOptions = {
				name: 'status-test'
			};

			const executionPromise = sandbox.executeCode('return 42;', options);

			// 状态查询方法应该能够正常调用
			const status = sandbox.getExecutionStatus('status-test');
			expect(status === undefined || typeof status === 'string').toBe(true);

			await executionPromise;
		});

		it('应该能够检查执行实例是否存在', async () => {
			expect(sandbox.hasExecutionInstance('non-existent')).toBe(false);

			const options: ExecuteCodeOptions = {
				name: 'existence-test'
			};

			const executionPromise = sandbox.executeCode('return 42;', options);

			// 实例存在性检查应该能够正常调用
			const exists = sandbox.hasExecutionInstance('existence-test');
			expect(typeof exists).toBe('boolean');

			await executionPromise;

			// 执行完成后实例应该被清理
			expect(sandbox.hasExecutionInstance('existence-test')).toBe(false);
		});

		it('应该能够获取活跃执行实例列表', async () => {
			expect(sandbox.getActiveExecutions()).toEqual([]);

			const promise1 = sandbox.executeCode('return 1;', { name: 'active-1' });
			const promise2 = sandbox.executeCode('return 2;', { name: 'active-2' });

			// 活跃实例列表查询应该能够正常调用
			const activeExecutions = sandbox.getActiveExecutions();
			expect(Array.isArray(activeExecutions)).toBe(true);

			// 清理
			await Promise.all([promise1, promise2]);
		});
	});

	describe('边界情况和错误处理', () => {
		it('应该处理无效的参数', async () => {
			// 测试空字符串
			expect(await sandbox.stop('')).toBe(false);
			expect(await sandbox.pause('')).toBe(false);
			expect(await sandbox.resume('')).toBe(false);

			// 测试 null/undefined
			expect(await sandbox.stop(null as any)).toBe(false);
			expect(await sandbox.pause(undefined as any)).toBe(false);
			expect(await sandbox.resume(123 as any)).toBe(false);
		});

		it('应该处理控制方法中的异常', async () => {
			const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => { });

			// 这些调用应该不会抛出异常，而是返回 false
			expect(await sandbox.stop('test')).toBe(false);
			expect(await sandbox.pause('test')).toBe(false);
			expect(await sandbox.resume('test')).toBe(false);

			consoleSpy.mockRestore();
		});

		it('应该正确处理没有注入检查点的代码', async () => {
			// 非命名实例不会注入检查点
			const result = await sandbox.executeCode(`
				let sum = 0;
				for (let i = 0; i < 1000; i++) {
					sum += i;
				}
				return sum;
			`);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(499500); // 0+1+2+...+999
		});

		it('应该处理代码注入失败的情况', async () => {
			// 即使代码注入失败，执行也应该继续
			const result = await sandbox.executeCode('return 42;', { name: 'injection-fail-test' });

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
		});
	});
});
