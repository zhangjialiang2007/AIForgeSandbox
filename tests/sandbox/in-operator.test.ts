/**
 * in 操作符解析和执行测试
 * 验证 in 和 instanceof 操作符的支持
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('in 操作符支持测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	describe('in 操作符基础功能', () => {
		it('应该支持对象属性检查', async () => {
			const code = `
				const obj = { name: 'Alice', age: 25 };
				
				const hasName = 'name' in obj;
				const hasAge = 'age' in obj;
				const hasEmail = 'email' in obj;
				
				return { hasName, hasAge, hasEmail };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				hasName: true,
				hasAge: true,
				hasEmail: false
			});
		});

		it('应该支持数组索引检查', async () => {
			const code = `
				const arr = ['a', 'b', 'c'];
				
				const has0 = 0 in arr;
				const has1 = 1 in arr;
				const has3 = 3 in arr;
				const hasLength = 'length' in arr;
				
				return { has0, has1, has3, hasLength };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				has0: true,
				has1: true,
				has3: false,
				hasLength: true
			});
		});

		it('应该支持动态属性名检查', async () => {
			const code = `
				const obj = { x: 1, y: 2, z: 3 };
				const props = ['x', 'y', 'w'];
				
				const results = props.map(prop => prop in obj);
				
				return results;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual([true, true, false]);
		});

		it('应该支持嵌套对象的属性检查', async () => {
			const code = `
				const user = {
					profile: {
						name: 'Alice',
						settings: {
							theme: 'dark'
						}
					}
				};
				
				const hasProfile = 'profile' in user;
				const hasName = 'name' in user.profile;
				const hasSettings = 'settings' in user.profile;
				const hasTheme = 'theme' in user.profile.settings;
				const hasColor = 'color' in user.profile.settings;
				
				return { hasProfile, hasName, hasSettings, hasTheme, hasColor };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				hasProfile: true,
				hasName: true,
				hasSettings: true,
				hasTheme: true,
				hasColor: false
			});
		});
	});

	describe('in 操作符在条件语句中的使用', () => {
		it('应该支持在 if 语句中使用 in 操作符', async () => {
			const code = `
				function checkProperty(obj, prop) {
					if (prop in obj) {
						return 'found: ' + obj[prop];
					} else {
						return 'not found';
					}
				}
				
				const obj = { name: 'Alice', age: 25 };
				
				const result1 = checkProperty(obj, 'name');
				const result2 = checkProperty(obj, 'email');
				
				return { result1, result2 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				result1: 'found: Alice',
				result2: 'not found'
			});
		});

		it('应该支持在三元运算符中使用 in 操作符', async () => {
			const code = `
				const obj = { x: 10, y: 20 };
				
				const result1 = 'x' in obj ? obj.x : 'default';
				const result2 = 'z' in obj ? obj.z : 'default';
				
				return { result1, result2 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				result1: 10,
				result2: 'default'
			});
		});

		it('应该支持在循环中使用 in 操作符', async () => {
			const code = `
				const obj = { a: 1, b: 2, c: 3 };
				const props = ['a', 'b', 'c', 'd', 'e'];
				const found = [];
				
				for (let i = 0; i < props.length; i++) {
					if (props[i] in obj) {
						found.push(props[i]);
					}
				}
				
				return found;
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual(['a', 'b', 'c']);
		});
	});

	describe('in 操作符与其他操作符的组合', () => {
		it('应该支持 in 操作符与逻辑操作符的组合', async () => {
			const code = `
				const obj = { name: 'Alice', age: 25 };
				
				const result1 = 'name' in obj && 'age' in obj;
				const result2 = 'name' in obj || 'email' in obj;
				const result3 = !('email' in obj);
				const result4 = 'name' in obj && obj.name === 'Alice';
				
				return { result1, result2, result3, result4 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				result1: true,
				result2: true,
				result3: true,
				result4: true
			});
		});

		it('应该支持 in 操作符与比较操作符的组合', async () => {
			const code = `
				const obj1 = { count: 5 };
				const obj2 = { count: 10 };
				
				const result1 = 'count' in obj1 && obj1.count > 3;
				const result2 = 'count' in obj2 && obj2.count < 8;
				const result3 = ('count' in obj1) === ('count' in obj2);
				
				return { result1, result2, result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				result1: true,
				result2: false,
				result3: true
			});
		});
	});

	describe('instanceof 操作符支持', () => {
		it('应该支持基本的 instanceof 检查', async () => {
			const code = `
				const arr = [1, 2, 3];
				const obj = { x: 1 };

				const isArrayArray = arr instanceof Array;
				const isObjectArray = obj instanceof Array;
				const isArrayObject = arr instanceof Object;
				const isObjectObject = obj instanceof Object;

				return { isArrayArray, isObjectArray, isArrayObject, isObjectObject };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				isArrayArray: true,
				isObjectArray: false,
				isArrayObject: true,
				isObjectObject: true
			});
		});

		it('应该支持自定义构造函数的 instanceof 检查', async () => {
			const code = `
				function Person(name) {
					this.name = name;
				}
				
				function Animal(type) {
					this.type = type;
				}
				
				const person = new Person('Alice');
				const animal = new Animal('Dog');
				
				const isPersonPerson = person instanceof Person;
				const isPersonAnimal = person instanceof Animal;
				const isAnimalAnimal = animal instanceof Animal;
				const isAnimalPerson = animal instanceof Person;
				
				return { isPersonPerson, isPersonAnimal, isAnimalAnimal, isAnimalPerson };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				isPersonPerson: true,
				isPersonAnimal: false,
				isAnimalAnimal: true,
				isAnimalPerson: false
			});
		});
	});

	describe('实际应用场景测试', () => {
		it('应该支持记忆化函数中的 in 操作符', async () => {
			const code = `
				function memoize(fn) {
					const cache = {};
					return function(x) {
						if (x in cache) {
							return cache[x];
						}
						const result = fn(x);
						cache[x] = result;
						return result;
					};
				}
				
				const square = memoize(function(x) {
					return x * x;
				});
				
				const result1 = square(5);
				const result2 = square(5); // 应该从缓存获取
				const result3 = square(3);
				
				return { result1, result2, result3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				result1: 25,
				result2: 25,
				result3: 9
			});
		});

		it('应该支持对象属性验证', async () => {
			const code = `
				function validateUser(user) {
					const required = ['name', 'email', 'age'];
					const missing = [];
					
					for (let i = 0; i < required.length; i++) {
						if (!(required[i] in user)) {
							missing.push(required[i]);
						}
					}
					
					return {
						valid: missing.length === 0,
						missing: missing
					};
				}
				
				const user1 = { name: 'Alice', email: 'alice@example.com', age: 25 };
				const user2 = { name: 'Bob', email: 'bob@example.com' };
				const user3 = { name: 'Charlie' };
				
				const validation1 = validateUser(user1);
				const validation2 = validateUser(user2);
				const validation3 = validateUser(user3);
				
				return { validation1, validation2, validation3 };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				validation1: { valid: true, missing: [] },
				validation2: { valid: false, missing: ['age'] },
				validation3: { valid: false, missing: ['email', 'age'] }
			});
		});

		it('应该支持用户原始的斐波那契记忆化函数', async () => {
			const code = `
				function fibonacciMemo(n, memo = {}) {
					if (n in memo) return memo[n];
					if (n <= 1) return n;
					memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
					return memo[n];
				}

				// 测试前10个斐波那契数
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

	describe('边界情况和错误处理', () => {
		it('应该正确处理 null 和 undefined', async () => {
			const code = `
				const obj = { a: null, b: undefined };
				
				const hasA = 'a' in obj;
				const hasB = 'b' in obj;
				const hasC = 'c' in obj;
				
				return { hasA, hasB, hasC };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				hasA: true,
				hasB: true,
				hasC: false
			});
		});

		it('应该正确处理数字和字符串属性名', async () => {
			const code = `
				const obj = {};
				obj[0] = 'zero';
				obj['1'] = 'one';
				obj[2] = 'two';

				const has0 = 0 in obj;
				const has1 = '1' in obj;
				const has2 = 2 in obj;
				const has3 = 3 in obj;

				return { has0, has1, has2, has3, obj };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			const resultObj = result.value as any;
			expect(resultObj.has0).toBe(true);
			expect(resultObj.has1).toBe(true);
			expect(resultObj.has2).toBe(true);
			expect(resultObj.has3).toBe(false);
		});

		it('应该正确处理原型链上的属性', async () => {
			const code = `
				function Parent() {
					this.parentProp = 'parent';
				}
				Parent.prototype.protoProp = 'proto';
				
				function Child() {
					Parent.call(this);
					this.childProp = 'child';
				}
				Child.prototype = Object.create(Parent.prototype);
				
				const child = new Child();
				
				const hasChildProp = 'childProp' in child;
				const hasParentProp = 'parentProp' in child;
				const hasProtoProp = 'protoProp' in child;
				const hasNonExistent = 'nonExistent' in child;
				
				return { hasChildProp, hasParentProp, hasProtoProp, hasNonExistent };
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				hasChildProp: true,
				hasParentProp: true,
				hasProtoProp: true,
				hasNonExistent: false
			});
		});
	});
});
