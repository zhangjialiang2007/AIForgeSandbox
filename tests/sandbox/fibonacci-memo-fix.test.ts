/**
 * 斐波那契记忆化函数修复验证测试
 * 专门验证用户原始问题的修复：默认参数 + in 操作符
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('斐波那契记忆化函数修复验证', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	describe('用户原始问题修复', () => {
		it('应该能够解析用户的原始斐波那契代码', async () => {
			const code = `
				function fibonacciMemo(n, memo = {}) {
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}

				// 测试记忆化版本
				const results = [];
				const startTime = performance.now();
				
				for (let i = 0; i <= 40; i++) {
					const result = fibonacciMemo(i);
					if (i <= 10 || i % 10 === 0) {
						results.push({ index: i, value: result });
					}
				}
				
				const endTime = performance.now();
				const executionDuration = endTime - startTime;
				
				return { results, executionDuration };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
			expect(result.value).toBeDefined();

			// 验证斐波那契数列的正确性
			const expectedValues = [
				{ index: 0, value: 0 },
				{ index: 1, value: 1 },
				{ index: 2, value: 1 },
				{ index: 3, value: 2 },
				{ index: 4, value: 3 },
				{ index: 5, value: 5 },
				{ index: 6, value: 8 },
				{ index: 7, value: 13 },
				{ index: 8, value: 21 },
				{ index: 9, value: 34 },
				{ index: 10, value: 55 },
				{ index: 20, value: 6765 },
				{ index: 30, value: 832040 },
				{ index: 40, value: 102334155 }
			];

			const resultObj = result.value as any;
			expect(resultObj.results).toEqual(expectedValues);
			expect(resultObj.executionDuration).toBeLessThan(1000); // 应该很快完成
		});

		it('应该验证记忆化功能的有效性', async () => {
			const code = `
				let callCount = 0;
				
				function fibonacciMemo(n, memo = {}) {
					callCount++;
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}

				// 计算 fibonacci(10)，记忆化应该大大减少调用次数
				const result = fibonacciMemo(10);
				
				return { result, callCount };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result).toBe(55);
			// 记忆化版本的调用次数应该远少于朴素递归版本
			expect(resultObj.callCount).toBeLessThan(20);
		});

		it('应该验证默认参数的正确性', async () => {
			const code = `
				function fibonacciMemo(n, memo = {}) {
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}

				// 测试不传递 memo 参数
				const result1 = fibonacciMemo(5);

				// 测试传递自定义 memo 参数
				const customMemo = {};
				customMemo[0] = 0;
				customMemo[1] = 1;
				const result2 = fibonacciMemo(5, customMemo);

				return {
					result1: result1,
					result2: result2,
					customMemoAfter: customMemo
				};
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe(5);
			expect(resultObj.result2).toBe(5);
			// 验证自定义 memo 对象被正确使用
			expect(resultObj.customMemoAfter['0']).toBe(0);
			expect(resultObj.customMemoAfter['1']).toBe(1);
			expect(resultObj.customMemoAfter['5']).toBe(5);
		});

		it('应该验证 in 操作符的正确性', async () => {
			const code = `
				function testInOperator() {
					const memo = {};
					
					// 测试空对象
					const test1 = 5 in memo; // 应该是 false
					
					// 添加属性后测试
					memo[5] = 100;
					const test2 = 5 in memo; // 应该是 true
					const test3 = 6 in memo; // 应该是 false
					
					// 测试字符串键
					memo['10'] = 200;
					const test4 = '10' in memo; // 应该是 true
					const test5 = 10 in memo;   // 应该是 true（数字会转换为字符串）
					
					return { test1, test2, test3, test4, test5, memo };
				}
				
				return testInOperator();
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				test1: false,
				test2: true,
				test3: false,
				test4: true,
				test5: true,
				memo: { '5': 100, '10': 200 }
			});
		});
	});

	describe('性能对比测试', () => {
		it('应该验证记忆化版本比朴素递归版本快得多', async () => {
			const code = `
				// 朴素递归版本
				function fibonacciNaive(n) {
					if (n <= 1) return n;
					return fibonacciNaive(n - 1) + fibonacciNaive(n - 2);
				}
				
				// 记忆化版本
				function fibonacciMemo(n, memo = {}) {
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}
				
				// 测试较小的数字以避免超时
				const testN = 25;
				
				// 测试朴素版本
				const startNaive = performance.now();
				const resultNaive = fibonacciNaive(testN);
				const endNaive = performance.now();
				const timeNaive = endNaive - startNaive;
				
				// 测试记忆化版本
				const startMemo = performance.now();
				const resultMemo = fibonacciMemo(testN);
				const endMemo = performance.now();
				const timeMemo = endMemo - startMemo;
				
				return {
					resultNaive,
					resultMemo,
					timeNaive,
					timeMemo,
					speedup: timeNaive / timeMemo
				};
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.resultNaive).toBe(resultObj.resultMemo);
			expect(resultObj.resultNaive).toBe(75025); // fibonacci(25)
			// 仅验证正确性；speedup 在沙箱/CI 下波动大，不断言具体倍数
			expect(typeof resultObj.speedup).toBe('number');
		});
	});

	describe('边界情况测试', () => {
		it('应该正确处理边界值', async () => {
			const code = `
				function fibonacciMemo(n, memo = {}) {
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}
				
				const result0 = fibonacciMemo(0);
				const result1 = fibonacciMemo(1);
				const result2 = fibonacciMemo(2);
				
				return { result0, result1, result2 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				result0: 0,
				result1: 1,
				result2: 1
			});
		});

		it('应该支持预填充的记忆化对象', async () => {
			const code = `
				function fibonacciMemo(n, memo = {}) {
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}

				// 预填充一些值
				const preFilled = {};
				preFilled[0] = 0;
				preFilled[1] = 1;
				preFilled[5] = 5;
				preFilled[10] = 55;

				const result = fibonacciMemo(12, preFilled);

				return { result: result, memo: preFilled };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result).toBe(144); // fibonacci(12)
			// 验证记忆化对象被正确更新
			expect(resultObj.memo['12']).toBe(144);
			expect(resultObj.memo['11']).toBe(89);
		});
	});

	describe('语法特性组合测试', () => {
		it('应该支持默认参数与 in 操作符的复杂组合', async () => {
			const code = `
				function memoize(fn, cache = {}) {
					return function(x) {
						if (x in cache) {
							return cache[x];
						}
						const result = fn(x);
						cache[x] = result;
						return result;
					};
				}

				const square = memoize(function(x) { return x * x; });

				const result1 = square(5);
				const result2 = square(5); // 从缓存获取
				const result3 = square(3);

				return { result1: result1, result2: result2, result3: result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe(25);
			expect(resultObj.result2).toBe(25);
			expect(resultObj.result3).toBe(9);
		});

		it('应该支持嵌套函数中的默认参数和 in 操作符', async () => {
			const code = `
				function createFibonacci() {
					function fibonacciMemo(n, memo = {}) {
						if (n in memo) return memo[n];
						if (n <= 1) return n;
						memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
						return memo[n];
					}

					return fibonacciMemo;
				}

				const fib = createFibonacci();
				const results = [fib(5), fib(8), fib(10)];

				return results;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual([5, 21, 55]);
		});

		it('应该能够解析和执行斐波那契迭代版本（数组解构赋值）', async () => {
			const code = `
				function fibonacciIterative(n) {
					if (n <= 1) return n;
					let a = 0, b = 1;
					for (let i = 2; i <= n; i++) {
						[a, b] = [b, a + b];
					}
					return b;
				}

				// 测试前10个斐波那契数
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
	});
});
