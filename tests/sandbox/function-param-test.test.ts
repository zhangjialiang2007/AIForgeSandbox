/**
 * 函数参数测试
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('函数参数测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	it('测试带参数的函数表达式', async () => {
		const result = await sandbox.executeCode(`
			const functionExpression = function(x) {
				return x * x;
			};
			return functionExpression(5);
		`);

		console.log('带参数函数表达式测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(25);
	});

	it('测试多参数函数表达式', async () => {
		const result = await sandbox.executeCode(`
			const add = function(a, b) {
				return a + b;
			};
			return add(10, 20);
		`);

		console.log('多参数函数表达式测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(30);
	});
});
