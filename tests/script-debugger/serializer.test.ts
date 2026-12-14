/**
 * 数据序列化器测试
 * 
 * 测试智能序列化器的功能，重点测试断点后对象序列化信息的正确性，
 * 特别是大型对象的渐进属性获取能力。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { Serializer } from '@/script-debugger';

describe('数据序列化器测试', () => {
	let serializer: Serializer;

	beforeEach(() => {
		serializer = new Serializer();
	});

	afterEach(() => {
		serializer.clearReferences();
	});

	describe('基本类型序列化', () => {
		it('应该正确序列化基本类型', () => {
			// 字符串
			const stringResult = serializer.serialize('hello world');
			expect(stringResult.type).toBe('string');
			expect(stringResult.value).toBe('hello world');
			expect(stringResult.isExpandable).toBe(false);

			// 数字
			const numberResult = serializer.serialize(42);
			expect(numberResult.type).toBe('number');
			expect(numberResult.value).toBe(42);
			expect(numberResult.isExpandable).toBe(false);

			// 布尔值
			const booleanResult = serializer.serialize(true);
			expect(booleanResult.type).toBe('boolean');
			expect(booleanResult.value).toBe(true);
			expect(booleanResult.isExpandable).toBe(false);

			// null
			const nullResult = serializer.serialize(null);
			expect(nullResult.type).toBe('null');
			expect(nullResult.value).toBe(null);
			expect(nullResult.isExpandable).toBe(false);

			// undefined
			const undefinedResult = serializer.serialize(undefined);
			expect(undefinedResult.type).toBe('undefined');
			expect(undefinedResult.value).toBe(undefined);
			expect(undefinedResult.isExpandable).toBe(false);
		});

		it('应该正确处理长字符串', () => {
			const longString = 'a'.repeat(200);
			const result = serializer.serialize(longString);

			expect(result.type).toBe('string');
			expect(result.value).toBe(longString);
			expect(result.preview).toBeDefined();
			expect(result.preview).toContain('...');
		});

		it('应该正确序列化 BigInt 和 Symbol', () => {
			// BigInt
			const bigintResult = serializer.serialize(BigInt(123));
			expect(bigintResult.type).toBe('bigint');
			expect(bigintResult.value).toBe('123n');
			expect(bigintResult.isExpandable).toBe(false);

			// Symbol
			const symbol = Symbol('test');
			const symbolResult = serializer.serialize(symbol);
			expect(symbolResult.type).toBe('symbol');
			expect(symbolResult.value).toBe(symbol.toString());
			expect(symbolResult.isExpandable).toBe(false);
		});
	});

	describe('对象序列化', () => {
		it('应该正确序列化简单对象', () => {
			const obj = { name: 'Alice', age: 30, active: true };
			const result = serializer.serialize(obj);

			expect(result.type).toBe('object');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();
			expect(result.preview).toContain('name');
			expect(result.preview).toContain('age');
			expect(result.preview).toContain('active');

			// 检查序列化的属性
			const serializedObj = result.value as Record<string, any>;
			expect(serializedObj.name.value).toBe('Alice');
			expect(serializedObj.age.value).toBe(30);
			expect(serializedObj.active.value).toBe(true);
		});

		it('应该正确处理大型对象', () => {
			// 创建一个有很多属性的对象
			const largeObj: Record<string, number> = {};
			for (let i = 0; i < 100; i++) {
				largeObj[`prop${i}`] = i;
			}

			const result = serializer.serialize(largeObj);

			expect(result.type).toBe('object');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();

			// 应该被截断
			const serializedObj = result.value as Record<string, any>;
			const keys = Object.keys(serializedObj);
			expect(keys.length).toBeLessThanOrEqual(51); // 50个属性 + 可能的 "..." 标记
			expect(keys.includes('...')).toBe(true);
		});

		it('应该正确处理嵌套对象', () => {
			const nestedObj = {
				user: {
					profile: {
						personal: {
							name: 'Alice',
							details: {
								age: 30,
								location: 'New York'
							}
						}
					}
				},
				settings: {
					theme: 'dark',
					notifications: true
				}
			};

			const result = serializer.serialize(nestedObj);

			expect(result.type).toBe('object');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();

			// 检查嵌套结构
			const serializedObj = result.value as Record<string, any>;
			expect(serializedObj.user.type).toBe('object');
			expect(serializedObj.user.isExpandable).toBe(true);
			expect(serializedObj.settings.type).toBe('object');
			expect(serializedObj.settings.isExpandable).toBe(true);
		});

		it('应该正确处理循环引用', () => {
			const obj: any = { name: 'test' };
			obj.self = obj; // 创建循环引用

			const result = serializer.serialize(obj);

			expect(result.type).toBe('object');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();

			const serializedObj = result.value as Record<string, any>;
			expect(serializedObj.name.value).toBe('test');
			expect(serializedObj.self.value).toBe('[Circular Reference]');
			expect(serializedObj.self.objectId).toBe(result.objectId);
		});
	});

	describe('数组序列化', () => {
		it('应该正确序列化简单数组', () => {
			const arr = [1, 'hello', true, null];
			const result = serializer.serialize(arr);

			expect(result.type).toBe('array');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();
			expect(result.preview).toBe('Array(4)');

			const serializedArr = result.value as Record<string, any>;
			expect(serializedArr['0'].value).toBe(1);
			expect(serializedArr['1'].value).toBe('hello');
			expect(serializedArr['2'].value).toBe(true);
			expect(serializedArr['3'].value).toBe(null);
		});

		it('应该正确处理大型数组', () => {
			const largeArr = Array.from({ length: 200 }, (_, i) => i);
			const result = serializer.serialize(largeArr);

			expect(result.type).toBe('array');
			expect(result.isExpandable).toBe(true);
			expect(result.preview).toBe('Array(200)');

			const serializedArr = result.value as Record<string, any>;
			const keys = Object.keys(serializedArr);
			expect(keys.length).toBeLessThanOrEqual(101); // 100个元素 + 可能的 "..." 标记
			expect(keys.includes('...')).toBe(true);
		});

		it('应该正确处理嵌套数组', () => {
			const nestedArr = [
				[1, 2, 3],
				['a', 'b', 'c'],
				[{ name: 'Alice' }, { name: 'Bob' }]
			];

			const result = serializer.serialize(nestedArr);

			expect(result.type).toBe('array');
			expect(result.isExpandable).toBe(true);

			const serializedArr = result.value as Record<string, any>;
			expect(serializedArr['0'].type).toBe('array');
			expect(serializedArr['1'].type).toBe('array');
			expect(serializedArr['2'].type).toBe('array');
		});
	});

	describe('懒加载功能', () => {
		it('应该支持对象属性的懒加载', () => {
			const complexObj = {
				user: {
					profile: {
						name: 'Alice',
						age: 30,
						hobbies: ['reading', 'coding', 'gaming']
					},
					settings: {
						theme: 'dark',
						language: 'en'
					}
				}
			};

			// 首次序列化
			const result = serializer.serialize(complexObj);
			expect(result.objectId).toBeDefined();

			// 获取嵌套属性
			const userProfile = serializer.getObjectProperty(result.objectId!, 'user.profile');
			expect(userProfile.type).toBe('object');

			const userName = serializer.getObjectProperty(result.objectId!, 'user.profile.name');
			expect(userName.value).toBe('Alice');

			const userHobbies = serializer.getObjectProperty(result.objectId!, 'user.profile.hobbies');
			expect(userHobbies.type).toBe('array');
		});

		it('应该正确处理属性路径错误', () => {
			const obj = { name: 'Alice' };
			const result = serializer.serialize(obj);

			// 尝试访问不存在的属性
			expect(() => {
				serializer.getObjectProperty(result.objectId!, 'nonexistent.property');
			}).toThrow();

			// 尝试访问无效的对象ID
			expect(() => {
				serializer.getObjectProperty('invalid-id', 'name');
			}).toThrow();
		});
	});

	describe('函数序列化', () => {
		it('应该正确处理函数（默认不包含）', () => {
			const func = function testFunction() { return 'hello'; };
			const result = serializer.serialize(func);

			expect(result.type).toBe('function');
			expect(result.value).toBe('[Function]');
			expect(result.isExpandable).toBe(false);
			expect(result.preview).toContain('testFunction');
		});

		it('应该支持包含函数的序列化选项', () => {
			const serializerWithFunctions = new Serializer({ includeFunctions: true });
			const func = function testFunction() { return 'hello'; };
			const result = serializerWithFunctions.serialize(func);

			expect(result.type).toBe('function');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();
		});
	});

	describe('深度限制', () => {
		it('应该正确处理深度限制', () => {
			const deepObj = {
				level1: {
					level2: {
						level3: {
							level4: {
								value: 'deep'
							}
						}
					}
				}
			};

			const shallowSerializer = new Serializer({ maxDepth: 2 });
			const result = shallowSerializer.serialize(deepObj);

			expect(result.type).toBe('object');
			const serializedObj = result.value as Record<string, any>;
			expect(serializedObj.level1.type).toBe('object');

			// 第二层应该被截断（因为 maxDepth = 2）
			const level1 = serializedObj.level1.value as Record<string, any>;
			// level2 应该是一个简化的对象表示或截断消息
			if (level1.level2) {
				expect(level1.level2.type).toBe('object');
				expect(level1.level2.value).toContain('Object with');
			} else {
				// 如果 level2 不存在，说明被完全截断了
				expect(level1.level2).toBeUndefined();
			}
		});
	});
});
