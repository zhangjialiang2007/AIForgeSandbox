/**
 * asyncAwaitCheck 编译选项测试
 *
 * 验证严格模式下「async 函数未 await」静态检查的独立开关：
 * - 默认（未设置 asyncAwaitCheck）时严格模式会报 ASYNC_IGNORED_RESULT
 * - asyncAwaitCheck: false 时即使严格模式也不做该检查，可编译执行
 * - 非严格模式下不进行该检查
 */

import { createSandbox } from '@/sandbox';

describe('asyncAwaitCheck 选项', () => {
	const asyncIifeCode = `
(async () => {
	return 42;
})();
return 0;
	`.trim();

	it('strictMode: true 且未关闭 asyncAwaitCheck 时，顶层 async IIFE 未 await 导致编译失败', async () => {
		const sandbox = createSandbox();
		const result = await sandbox.executeCode(asyncIifeCode, {
			name: 'test',
			strictMode: true
		});

		expect(result.executionStatus).toBe('error');
		expect(result.error?.message).toBeDefined();
		expect(result.error?.message).toContain('COMPILE_ERROR');
		expect(result.error?.message).toContain('ASYNC_IGNORED_RESULT');
		sandbox.clearAllInstances();
	});

	it('strictMode: true 且 asyncAwaitCheck: false 时，不进行 async 未 await 检查，可编译执行', async () => {
		const sandbox = createSandbox();
		const result = await sandbox.executeCode(asyncIifeCode, {
			name: 'test',
			strictMode: true,
			asyncAwaitCheck: false
		});

		expect(result.executionStatus).toBe('completed');
		expect(result.error).toBeUndefined();
		expect(result.value).toBe(0);
		sandbox.clearAllInstances();
	});

	it('strictMode: false 时无论 asyncAwaitCheck 是否 true 都不做该检查', async () => {
		const sandbox = createSandbox();
		const result = await sandbox.executeCode(asyncIifeCode, {
			name: 'test',
			strictMode: false,
			asyncAwaitCheck: true
		});

		expect(result.executionStatus).toBe('completed');
		expect(result.error).toBeUndefined();
		sandbox.clearAllInstances();
	});
});
