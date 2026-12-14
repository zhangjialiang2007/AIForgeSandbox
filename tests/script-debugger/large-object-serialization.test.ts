/**
 * 大型对象序列化测试
 * 
 * 重点测试断点后对象序列化信息的正确性，
 * 特别是大型对象的渐进属性获取能力。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { Serializer, createDebugger, ScriptDebugger } from '@/script-debugger';

describe('大型对象序列化测试', () => {
	let serializer: Serializer;
	let scriptDebugger: ScriptDebugger;

	beforeEach(() => {
		serializer = new Serializer({
			maxDepth: 3,
			maxArrayLength: 50,
			maxObjectProperties: 25
		});
		scriptDebugger = createDebugger();
	});

	afterEach(() => {
		serializer.clearReferences();
		scriptDebugger.dispose();
	});

	describe('复杂嵌套对象序列化', () => {
		it('应该正确序列化深层嵌套的大型对象', () => {
			// 创建一个复杂的嵌套对象
			const complexObject = {
				user: {
					id: 12345,
					profile: {
						personal: {
							firstName: 'Alice',
							lastName: 'Johnson',
							age: 30,
							email: 'alice.johnson@example.com',
							phone: '+1-555-0123',
							address: {
								street: '123 Main St',
								city: 'New York',
								state: 'NY',
								zipCode: '10001',
								country: 'USA',
								coordinates: {
									latitude: 40.7128,
									longitude: -74.0060
								}
							}
						},
						professional: {
							title: 'Senior Software Engineer',
							company: 'Tech Corp',
							department: 'Engineering',
							skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Python'],
							experience: {
								years: 8,
								previousCompanies: [
									{ name: 'StartupCo', duration: '2 years', role: 'Full Stack Developer' },
									{ name: 'MidSizeTech', duration: '3 years', role: 'Frontend Lead' },
									{ name: 'BigCorp', duration: '3 years', role: 'Senior Engineer' }
								]
							}
						},
						preferences: {
							theme: 'dark',
							language: 'en',
							timezone: 'America/New_York',
							notifications: {
								email: true,
								push: false,
								sms: true,
								frequency: 'daily'
							}
						}
					},
					metadata: {
						createdAt: '2023-01-15T10:30:00Z',
						updatedAt: '2024-01-15T15:45:00Z',
						version: 2,
						tags: ['premium', 'verified', 'active'],
						permissions: {
							read: true,
							write: true,
							delete: false,
							admin: false
						}
					}
				},
				session: {
					id: 'sess_abc123',
					startTime: Date.now(),
					activities: Array.from({ length: 100 }, (_, i) => ({
						id: `activity_${i}`,
						type: i % 3 === 0 ? 'click' : i % 3 === 1 ? 'scroll' : 'hover',
						timestamp: Date.now() - (100 - i) * 1000,
						data: {
							x: Math.floor(Math.random() * 1920),
							y: Math.floor(Math.random() * 1080),
							element: `element_${i % 10}`
						}
					}))
				}
			};

			// 序列化对象
			const result = serializer.serialize(complexObject);

			expect(result.type).toBe('object');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();
			expect(result.preview).toContain('user');
			expect(result.preview).toContain('session');

			// 验证第一层属性
			const serializedObj = result.value as Record<string, any>;
			expect(serializedObj.user.type).toBe('object');
			expect(serializedObj.user.isExpandable).toBe(true);
			expect(serializedObj.session.type).toBe('object');
			expect(serializedObj.session.isExpandable).toBe(true);
		});

		it('应该支持渐进式属性获取', () => {
			const largeObject = {
				level1: {
					level2: {
						level3: {
							data: Array.from({ length: 1000 }, (_, i) => ({
								id: i,
								name: `Item ${i}`,
								value: Math.random(),
								metadata: {
									created: new Date().toISOString(),
									tags: [`tag${i % 10}`, `category${i % 5}`],
									properties: Object.fromEntries(
										Array.from({ length: 20 }, (_, j) => [`prop${j}`, `value${j}_${i}`])
									)
								}
							}))
						}
					}
				}
			};

			// 初始序列化
			const result = serializer.serialize(largeObject);
			expect(result.objectId).toBeDefined();

			// 逐步获取深层属性
			const level1 = serializer.getObjectProperty(result.objectId!, 'level1');
			expect(level1.type).toBe('object');
			expect(level1.isExpandable).toBe(true);

			const level2 = serializer.getObjectProperty(result.objectId!, 'level1.level2');
			expect(level2.type).toBe('object');
			expect(level2.isExpandable).toBe(true);

			const level3 = serializer.getObjectProperty(result.objectId!, 'level1.level2.level3');
			expect(level3.type).toBe('object');
			expect(level3.isExpandable).toBe(true);

			const data = serializer.getObjectProperty(result.objectId!, 'level1.level2.level3.data');
			expect(data.type).toBe('array');
			expect(data.isExpandable).toBe(true);

			// 获取数组中的特定元素
			const firstItem = serializer.getObjectProperty(result.objectId!, 'level1.level2.level3.data.0');
			expect(firstItem.type).toBe('object');
			expect(firstItem.isExpandable).toBe(true);

			const itemName = serializer.getObjectProperty(result.objectId!, 'level1.level2.level3.data.0.name');
			expect(itemName.value).toBe('Item 0');

			const itemMetadata = serializer.getObjectProperty(result.objectId!, 'level1.level2.level3.data.0.metadata');
			expect(itemMetadata.type).toBe('object');
			expect(itemMetadata.isExpandable).toBe(true);
		});

		it('应该正确处理大型数组的分页访问', () => {
			const largeArray = Array.from({ length: 500 }, (_, i) => ({
				id: i,
				data: `Data item ${i}`,
				nested: {
					values: Array.from({ length: 10 }, (_, j) => `nested_${i}_${j}`),
					metadata: {
						index: i,
						category: `cat_${i % 10}`,
						properties: Object.fromEntries(
							Array.from({ length: 15 }, (_, k) => [`key${k}`, `val${k}_${i}`])
						)
					}
				}
			}));

			const result = serializer.serialize(largeArray);
			expect(result.type).toBe('array');
			expect(result.preview).toBe('Array(500)');

			// 数组应该被截断
			const serializedArray = result.value as Record<string, any>;
			const keys = Object.keys(serializedArray);
			expect(keys.length).toBeLessThanOrEqual(51); // 50个元素 + "..." 标记
			expect(keys.includes('...')).toBe(true);

			// 通过懒加载访问后面的元素
			const item100 = serializer.getObjectProperty(result.objectId!, '100');
			expect(item100.type).toBe('object');
			expect(item100.isExpandable).toBe(true);

			const item100Data = serializer.getObjectProperty(result.objectId!, '100.data');
			expect(item100Data.value).toBe('Data item 100');

			const item100Nested = serializer.getObjectProperty(result.objectId!, '100.nested.values');
			expect(item100Nested.type).toBe('array');

			const item100NestedFirst = serializer.getObjectProperty(result.objectId!, '100.nested.values.0');
			expect(item100NestedFirst.value).toBe('nested_100_0');
		});
	});

	describe('性能测试', () => {
		it('应该在合理时间内序列化大型对象', () => {
			// 创建一个非常大的对象
			const hugeObject = {
				users: Array.from({ length: 1000 }, (_, i) => ({
					id: i,
					name: `User ${i}`,
					profile: {
						email: `user${i}@example.com`,
						settings: Object.fromEntries(
							Array.from({ length: 50 }, (_, j) => [`setting${j}`, `value${j}_${i}`])
						),
						history: Array.from({ length: 100 }, (_, k) => ({
							action: `action_${k}`,
							timestamp: Date.now() - k * 1000,
							data: { value: Math.random() }
						}))
					}
				})),
				metadata: {
					totalUsers: 1000,
					created: new Date().toISOString(),
					stats: Object.fromEntries(
						Array.from({ length: 100 }, (_, i) => [`stat${i}`, Math.random()])
					)
				}
			};

			const startTime = performance.now();
			const result = serializer.serialize(hugeObject);
			const endTime = performance.now();

			expect(endTime - startTime).toBeLessThan(1000); // 应该在1秒内完成
			expect(result.type).toBe('object');
			expect(result.isExpandable).toBe(true);
			expect(result.objectId).toBeDefined();
		});

		it('应该在合理时间内进行属性访问', () => {
			const complexObject = {
				data: Array.from({ length: 100 }, (_, i) => ({
					section: i,
					items: Array.from({ length: 100 }, (_, j) => ({
						id: `${i}_${j}`,
						properties: Object.fromEntries(
							Array.from({ length: 20 }, (_, k) => [`prop${k}`, `val${k}_${i}_${j}`])
						)
					}))
				}))
			};

			const result = serializer.serialize(complexObject);

			// 测试多次属性访问的性能
			const startTime = performance.now();

			for (let i = 0; i < 10; i++) {
				const section = serializer.getObjectProperty(result.objectId!, `data.${i}`);
				expect(section.type).toBe('object');

				const item = serializer.getObjectProperty(result.objectId!, `data.${i}.items.0`);
				expect(item.type).toBe('object');

				const prop = serializer.getObjectProperty(result.objectId!, `data.${i}.items.0.properties.prop0`);
				expect(prop.value).toBe(`val0_${i}_0`);
			}

			const endTime = performance.now();
			expect(endTime - startTime).toBeLessThan(500); // 应该在500ms内完成
		});
	});

	describe('错误处理', () => {
		it('应该正确处理属性访问错误', () => {
			const obj = { a: { b: { c: 'value' } } };
			const result = serializer.serialize(obj);

			// 访问不存在的属性
			expect(() => {
				serializer.getObjectProperty(result.objectId!, 'a.b.d');
			}).toThrow();

			// 访问 null 对象的属性
			const objWithNull = { a: null };
			const nullResult = serializer.serialize(objWithNull);

			expect(() => {
				serializer.getObjectProperty(nullResult.objectId!, 'a.b');
			}).toThrow();
		});

		it('应该正确处理循环引用的属性访问', () => {
			const obj: any = { name: 'root' };
			obj.child = { name: 'child', parent: obj };
			obj.child.sibling = { name: 'sibling', parent: obj };

			const result = serializer.serialize(obj);

			// 访问循环引用的属性
			const child = serializer.getObjectProperty(result.objectId!, 'child');
			expect(child.type).toBe('object');

			const parent = serializer.getObjectProperty(result.objectId!, 'child.parent');
			expect(parent.value).toBe('[Circular Reference]');
			expect(parent.objectId).toBe(result.objectId);
		});
	});

	describe('内存管理', () => {
		it('应该正确清理对象引用', () => {
			const obj = { data: 'test' };
			const result = serializer.serialize(obj);

			expect(result.objectId).toBeDefined();

			// 清理引用
			serializer.clearReferences();

			// 清理后应该无法访问对象
			expect(() => {
				serializer.getObjectProperty(result.objectId!, 'data');
			}).toThrow();
		});

		it('应该支持多个对象的独立管理', () => {
			const obj1 = { name: 'object1', data: [1, 2, 3] };
			const obj2 = { name: 'object2', data: [4, 5, 6] };

			const result1 = serializer.serialize(obj1);
			const result2 = serializer.serialize(obj2);

			expect(result1.objectId).not.toBe(result2.objectId);

			const name1 = serializer.getObjectProperty(result1.objectId!, 'name');
			const name2 = serializer.getObjectProperty(result2.objectId!, 'name');

			expect(name1.value).toBe('object1');
			expect(name2.value).toBe('object2');
		});
	});
});
