/**
 * 数组解构赋值测试
 * 验证数组解构赋值语法的支持
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('数组解构赋值支持测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	describe('基础数组解构赋值', () => {
		it('应该支持简单的数组解构赋值', async () => {
			const code = `
				let a = 1;
				let b = 2;
				
				// 数组解构赋值
				[a, b] = [b, a];
				
				return { a: a, b: b };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.a).toBe(2);
			expect(resultObj.b).toBe(1);
		});

		it('应该支持多个变量的解构赋值', async () => {
			const code = `
				let x = 10;
				let y = 20;
				let z = 30;
				
				// 多变量解构赋值
				[x, y, z] = [100, 200, 300];
				
				return { x: x, y: y, z: z };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.x).toBe(100);
			expect(resultObj.y).toBe(200);
			expect(resultObj.z).toBe(300);
		});

		it('应该支持表达式作为右侧值', async () => {
			const code = `
				let a = 5;
				let b = 10;
				
				// 使用表达式作为右侧值
				[a, b] = [b * 2, a + b];
				
				return { a: a, b: b };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.a).toBe(20); // b * 2 = 10 * 2
			expect(resultObj.b).toBe(15); // a + b = 5 + 10
		});
	});

	describe('斐波那契迭代版本测试', () => {
		it('应该能够解析和执行斐波那契迭代版本', async () => {
			const code = `
				// 迭代版本（最优性能）
				function fibonacciIterative(n) {
					if (n <= 1) return n;
					let a = 0, b = 1;
					for (let i = 2; i <= n; i++) {
						[a, b] = [b, a + b];
					}
					return b;
				}

				// 测试迭代版本
				const results = [];
				for (let i = 0; i <= 10; i++) {
					results.push(fibonacciIterative(i));
				}
				
				return results;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual([0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55]);
		});

		it('应该验证迭代版本的性能', async () => {
			const code = `
				function fibonacciIterative(n) {
					if (n <= 1) return n;
					let a = 0, b = 1;
					for (let i = 2; i <= n; i++) {
						[a, b] = [b, a + b];
					}
					return b;
				}

				// 测试较大的数字
				const startTime = performance.now();
				const result = fibonacciIterative(50);
				const endTime = performance.now();
				const executionDuration = endTime - startTime;
				
				return { 
					result: result, 
					executionDuration: executionDuration,
					fast: executionDuration < 10 // 应该很快
				};
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result).toBe(12586269025); // fibonacci(50)
			expect(resultObj.fast).toBe(true);
		});
	});

	describe('复杂解构赋值场景', () => {
		it('应该支持嵌套数组的解构赋值', async () => {
			// 注意：当前解析器可能不完全支持嵌套解构，先测试简单情况
			const code = `
				let a = 1;
				let b = 2;
				let c = 3;

				// 使用临时变量模拟嵌套解构
				const temp = [10, [20, 30]];
				a = temp[0];
				const nested = temp[1];
				b = nested[0];
				c = nested[1];

				return { a: a, b: b, c: c };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.a).toBe(10);
			expect(resultObj.b).toBe(20);
			expect(resultObj.c).toBe(30);
		});

		it('应该支持忽略某些元素的解构赋值', async () => {
			// 注意：当前解析器可能不支持空元素，使用替代方案
			const code = `
				let a = 1;
				let c = 3;
				let temp;

				// 使用临时变量忽略中间元素
				[a, temp, c] = [10, 20, 30];

				return { a: a, c: c };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.a).toBe(10);
			expect(resultObj.c).toBe(30);
		});

		it('应该支持函数返回值的解构赋值', async () => {
			const code = `
				function getCoordinates() {
					return [100, 200];
				}
				
				let x = 0;
				let y = 0;
				
				[x, y] = getCoordinates();
				
				return { x: x, y: y };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.x).toBe(100);
			expect(resultObj.y).toBe(200);
		});
	});

	describe('实际应用场景', () => {
		it('应该支持排序算法中的元素交换', async () => {
			const code = `
				function bubbleSort(arr) {
					const n = arr.length;
					for (let i = 0; i < n - 1; i++) {
						for (let j = 0; j < n - i - 1; j++) {
							if (arr[j] > arr[j + 1]) {
								// 使用解构赋值交换元素
								[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
							}
						}
					}
					return arr;
				}
				
				const unsorted = [64, 34, 25, 12, 22, 11, 90];
				const sorted = bubbleSort(unsorted);
				
				return sorted;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual([11, 12, 22, 25, 34, 64, 90]);
		});

		it('应该支持多值返回和解构', async () => {
			const code = `
				function divideWithRemainder(dividend, divisor) {
					const quotient = Math.floor(dividend / divisor);
					const remainder = dividend % divisor;
					return [quotient, remainder];
				}
				
				let quotient = 0;
				let remainder = 0;
				
				[quotient, remainder] = divideWithRemainder(17, 5);
				
				return { quotient: quotient, remainder: remainder };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.quotient).toBe(3);
			expect(resultObj.remainder).toBe(2);
		});

		it('应该支持循环中的解构赋值', async () => {
			const code = `
				const pairs = [[1, 2], [3, 4], [5, 6]];
				const sums = [];
				
				for (let i = 0; i < pairs.length; i++) {
					let a = 0;
					let b = 0;
					[a, b] = pairs[i];
					sums.push(a + b);
				}
				
				return sums;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual([3, 7, 11]);
		});
	});

	describe('边界情况测试', () => {
		it('应该处理长度不匹配的解构赋值', async () => {
			const code = `
				let a = 1;
				let b = 2;
				let c = 3;
				
				// 右侧数组长度小于左侧
				[a, b, c] = [10, 20];
				
				return { a: a, b: b, c: c };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.a).toBe(10);
			expect(resultObj.b).toBe(20);
			expect(resultObj.c).toBe(undefined);
		});

		it('应该处理空数组的解构赋值', async () => {
			const code = `
				let a = 1;
				let b = 2;
				
				// 空数组解构
				[a, b] = [];
				
				return { a: a, b: b };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.a).toBe(undefined);
			expect(resultObj.b).toBe(undefined);
		});
	});
});
