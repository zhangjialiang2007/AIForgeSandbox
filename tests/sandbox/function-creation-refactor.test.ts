import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('函数创建重构验证', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('基本功能验证', () => {
		it('应该正确执行简单的同步代码', async () => {
			const result = await sandbox.executeCode(`
				const a = 1;
				const b = 2;
				return a + b;
			`);

			console.log('同步代码执行结果:', result);
			expect(result.value).toBe(3);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该正确执行异步代码', async () => {
			const result = await sandbox.executeCode(`
				const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
				await delay(10);
				return 'async completed';
			`);

			console.log('异步代码执行结果:', result);
			expect(result.value).toBe('async completed');
			expect(result.executionStatus).toBe('completed');
		});

		it('应该正确处理错误', async () => {
			const result = await sandbox.executeCode(`
				throw new Error('测试错误');
			`);

			console.log('错误处理结果:', result);
			expect(result.error).toBeDefined();
			expect(result.error?.message).toContain('测试错误');
			expect(result.executionStatus).toBe('error');
		});
	});
});
