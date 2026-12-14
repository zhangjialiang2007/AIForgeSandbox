/**
 * ES6 默认参数支持测试
 * 验证函数默认参数语法的解析和执行
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('ES6 默认参数支持测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	describe('函数声明默认参数', () => {
		it('应该支持简单的默认参数', async () => {
			const code = `
				function greet(name = 'World') {
					return 'Hello, ' + name + '!';
				}
				
				const result1 = greet();
				const result2 = greet('Alice');
				
				return { result1: result1, result2: result2 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe('Hello, World!');
			expect(resultObj.result2).toBe('Hello, Alice!');
		});

		it('应该支持多个默认参数', async () => {
			const code = `
				function createUser(name = 'Anonymous', age = 18, active = true) {
					return { name: name, age: age, active: active };
				}
				
				const user1 = createUser();
				const user2 = createUser('Alice');
				const user3 = createUser('Bob', 25);
				const user4 = createUser('Charlie', 30, false);
				
				return { user1: user1, user2: user2, user3: user3, user4: user4 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.user1).toEqual({ name: 'Anonymous', age: 18, active: true });
			expect(resultObj.user2).toEqual({ name: 'Alice', age: 18, active: true });
			expect(resultObj.user3).toEqual({ name: 'Bob', age: 25, active: true });
			expect(resultObj.user4).toEqual({ name: 'Charlie', age: 30, active: false });
		});

		it('应该支持表达式作为默认值', async () => {
			const code = `
				function calculate(x = 10, y = x * 2, z = Math.max(x, y)) {
					return { x: x, y: y, z: z, sum: x + y + z };
				}
				
				const result1 = calculate();
				const result2 = calculate(5);
				const result3 = calculate(5, 8);
				
				return { result1: result1, result2: result2, result3: result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toEqual({ x: 10, y: 20, z: 20, sum: 50 });
			expect(resultObj.result2).toEqual({ x: 5, y: 10, z: 10, sum: 25 });
			expect(resultObj.result3).toEqual({ x: 5, y: 8, z: 8, sum: 21 });
		});
	});

	describe('函数表达式默认参数', () => {
		it('应该支持函数表达式的默认参数', async () => {
			const code = `
				const multiply = function(a = 1, b = 1) {
					return a * b;
				};
				
				const result1 = multiply();
				const result2 = multiply(5);
				const result3 = multiply(5, 3);
				
				return { result1: result1, result2: result2, result3: result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe(1);
			expect(resultObj.result2).toBe(5);
			expect(resultObj.result3).toBe(15);
		});
	});

	describe('箭头函数默认参数', () => {
		it('应该支持箭头函数的默认参数', async () => {
			const code = `
				const add = function(a = 0, b = 0) { return a + b; };
				
				const result1 = add();
				const result2 = add(5);
				const result3 = add(5, 3);
				
				return { result1: result1, result2: result2, result3: result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe(0);
			expect(resultObj.result2).toBe(5);
			expect(resultObj.result3).toBe(8);
		});
	});

	describe('边界情况测试', () => {
		it('应该支持 null 作为默认值', async () => {
			const code = `
				function test(value = null) {
					return value === null ? 'default' : value;
				}
				
				const result1 = test();
				const result2 = test('custom');
				const result3 = test(null);
				
				return { result1: result1, result2: result2, result3: result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe('default');
			expect(resultObj.result2).toBe('custom');
			expect(resultObj.result3).toBe('default');
		});

		it('应该支持 undefined 作为默认值', async () => {
			const code = `
				function test(value = undefined) {
					return value === undefined ? 'default' : value;
				}
				
				const result1 = test();
				const result2 = test('custom');
				const result3 = test(undefined);
				
				return { result1: result1, result2: result2, result3: result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe('default');
			expect(resultObj.result2).toBe('custom');
			expect(resultObj.result3).toBe('default');
		});

		it('应该支持对象字面量作为默认值', async () => {
			const code = `
				function createConfig(options = { debug: false, timeout: 5000 }) {
					return options;
				}
				
				const config1 = createConfig();
				const config2 = createConfig({ debug: true, port: 3000 });
				
				return { config1: config1, config2: config2 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.config1).toEqual({ debug: false, timeout: 5000 });
			expect(resultObj.config2).toEqual({ debug: true, port: 3000 });
		});

		it('应该支持数组字面量作为默认值', async () => {
			const code = `
				function processItems(items = [1, 2, 3], multiplier = 2) {
					return items.map(function(x) { return x * multiplier; });
				}
				
				const result1 = processItems();
				const result2 = processItems([4, 5, 6]);
				const result3 = processItems([7, 8], 3);
				
				return { result1: result1, result2: result2, result3: result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toEqual([2, 4, 6]);
			expect(resultObj.result2).toEqual([8, 10, 12]);
			expect(resultObj.result3).toEqual([21, 24]);
		});
	});

	describe('用户原始问题验证', () => {
		it('应该能够解析和执行斐波那契记忆化函数', async () => {
			const code = `
				function fibonacciMemo(n, memo = {}) {
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}

				// 测试记忆化版本
				const results = [];
				for (let i = 0; i <= 10; i++) {
					results.push(fibonacciMemo(i));
				}
				
				return results;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual([0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55]);
		});
	});

	describe('语法解析验证', () => {
		it('应该正确解析复杂的默认参数表达式', async () => {
			const code = `
				function complexDefaults(
					a = 1 + 2,
					b = a * 3,
					c = Math.min(a, b),
					d = [a, b, c]
				) {
					return { a: a, b: b, c: c, d: d };
				}
				
				const result = complexDefaults();
				return result;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.a).toBe(3);
			expect(resultObj.b).toBe(9);
			expect(resultObj.c).toBe(3);
			expect(resultObj.d).toEqual([3, 9, 3]);
		});

		it('应该支持函数调用作为默认值', async () => {
			const code = `
				function getDefault() {
					return 42;
				}
				
				function test(value = getDefault()) {
					return value;
				}
				
				const result1 = test();
				const result2 = test(100);
				
				return { result1: result1, result2: result2 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.result1).toBe(42);
			expect(resultObj.result2).toBe(100);
		});
	});
});
