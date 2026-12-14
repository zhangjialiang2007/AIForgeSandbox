/**
 * 简单函数测试
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('简单函数测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	it('测试最简单的函数表达式', async () => {
		const result = await sandbox.executeCode(`
			const f = function() { return 42; };
			return f();
		`);

		console.log('最简单函数表达式测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});

	it('测试单独的函数表达式', async () => {
		const result = await sandbox.executeCode(`function() { return 42; }`);

		console.log('单独函数表达式测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});

	it('测试函数声明', async () => {
		const result = await sandbox.executeCode(`
			function test() { return 42; }
			test()
		`);

		console.log('函数声明测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});
});
