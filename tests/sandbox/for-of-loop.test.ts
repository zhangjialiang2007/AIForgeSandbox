/**
 * for...of 循环测试
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('for...of 循环测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	it('应该支持基本的 for...of 循环', async () => {
		const code = `
			const array = [1, 2, 3, 4, 5];
			let sum = 0;
			
			for (const item of array) {
				sum += item;
			}
			
			return sum;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(15);
	});

	it('应该支持 let 声明的 for...of 循环', async () => {
		const code = `
			const array = ['a', 'b', 'c'];
			let result = '';
			
			for (let item of array) {
				result += item;
			}
			
			return result;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe('abc');
	});

	it('应该支持 var 声明的 for...of 循环', async () => {
		const code = `
			const array = [10, 20, 30];
			let product = 1;
			
			for (var item of array) {
				product *= item;
			}
			
			return product;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(6000);
	});

	it('应该支持遍历字符串的 for...of 循环', async () => {
		const code = `
			const str = 'hello';
			let result = '';
			
			for (const char of str) {
				result += char.toUpperCase();
			}
			
			return result;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe('HELLO');
	});

	it('应该支持嵌套的 for...of 循环', async () => {
		const code = `
			const matrix = [[1, 2], [3, 4], [5, 6]];
			let sum = 0;
			
			for (const row of matrix) {
				for (const item of row) {
					sum += item;
				}
			}
			
			return sum;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(21);
	});

	it('应该支持在 for...of 循环中使用 break', async () => {
		const code = `
			const array = [1, 2, 3, 4, 5];
			let sum = 0;
			
			for (const item of array) {
				if (item > 3) break;
				sum += item;
			}
			
			return sum;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(6); // 1 + 2 + 3
	});

	it('应该支持在 for...of 循环中使用 continue', async () => {
		const code = `
			const array = [1, 2, 3, 4, 5];
			let sum = 0;
			
			for (const item of array) {
				if (item % 2 === 0) continue;
				sum += item;
			}
			
			return sum;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(9); // 1 + 3 + 5
	});

	it('应该支持用户的原始循环性能测试代码', async () => {
		const code = `
			function testLoopPerformance(size) {
				const array = Array.from({ length: size }, (_, i) => i);
				let sum = 0;
				
				// for...of 循环
				const start = performance.now();
				sum = 0;
				for (const item of array) {
					sum += item;
				}
				const end = performance.now();
				
				return {
					sum: sum,
					time: end - start,
					expected: (size - 1) * size / 2 // 等差数列求和公式
				};
			}

			return testLoopPerformance(1000);
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBeDefined();

		const resultObj = result.value as any;
		expect(resultObj.sum).toBe(resultObj.expected);
		expect(resultObj.time).toBeGreaterThanOrEqual(0);
	});
});
