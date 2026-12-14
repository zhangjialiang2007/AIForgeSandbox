/**
 * 错误信息测试
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('错误信息测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	it('应该提供详细的 const 声明错误信息', async () => {
		const code = `
			const a;
			return a;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('error');
		expect(result.error).toBeDefined();

		// 检查错误信息是否包含行号和列号
		expect(result.error?.message).toContain('line');
		expect(result.error?.message).toContain('column');
		expect(result.error?.message).toContain('Missing initializer in const declaration');
	});

	it('应该正确解析 for...of 循环中的 const 声明', async () => {
		const code = `
			const array = [1, 2, 3];
			let sum = 0;
			
			for (const item of array) {
				sum += item;
			}
			
			return sum;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(6);
	});

	it('应该正确解析 for...in 循环中的 const 声明', async () => {
		const code = `
			const obj = { a: 1, b: 2, c: 3 };
			let keys = [];
			
			for (const key in obj) {
				keys.push(key);
			}
			
			return keys.sort();
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toEqual(['a', 'b', 'c']);
	});

	it('应该在普通 const 声明中要求初始化器', async () => {
		const code = `
			let x = 1;
			const y; // 这应该报错
			return x + y;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('error');
		expect(result.error?.message).toContain('Missing initializer in const declaration');
		expect(result.error?.message).toContain('line 3'); // 错误在第3行
	});

	it('应该在多行代码中正确报告错误位置', async () => {
		const code = `
			let a = 1;
			let b = 2;
			const c; // 错误在第4行
			return a + b + c;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('error');
		expect(result.error?.message).toContain('line 4');
		expect(result.error?.message).toContain('Missing initializer in const declaration');
	});
});
