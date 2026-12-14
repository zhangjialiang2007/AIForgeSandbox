/**
 * 调试对象解构参数问题
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('调试对象解构参数问题', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	it('应该能够处理简单的对象解构', async () => {
		const result = await sandbox.executeCode(`
			const obj = { name: 'Alice', age: 30 };
			const { name, age } = obj;
			return name + ' is ' + age + ' years old';
		`);

		console.log('简单对象解构结果:', result);
		expect(result.executionStatus).toBe('completed');
	});

	it('应该能够处理对象解构参数的箭头函数', async () => {
		const result = await sandbox.executeCode(`
			const fn = ({ name, age }) => name + ' is ' + age + ' years old';
			return fn({ name: 'Alice', age: 30 });
		`);

		console.log('对象解构参数箭头函数结果:', result);
		expect(result.executionStatus).toBe('completed');
	});

	it('应该能够处理数组map中的对象解构', async () => {
		const result = await sandbox.executeCode(`
			const data = [{ name: 'Alice', age: 30 }];
			return data.map(({ name, age }) => name + ' is ' + age + ' years old');
		`);

		console.log('数组map对象解构结果:', result);
		expect(result.executionStatus).toBe('completed');
	});

	it('测试代码包装逻辑', async () => {
		// 直接测试有问题的代码
		const code = `
			const data = [
				{ name: 'Alice', age: 30 },
				{ name: 'Bob', age: 25 }
			];
			return data.map(({ name, age }) => name + ' is ' + age + ' years old');
		`;

		console.log('原始代码:', code);

		const result = await sandbox.executeCode(code);
		console.log('执行结果:', result);

		if (result.executionStatus !== 'completed') {
			console.log('错误详情:', result.error);
		}

		expect(result.executionStatus).toBe('completed');
	});
});
