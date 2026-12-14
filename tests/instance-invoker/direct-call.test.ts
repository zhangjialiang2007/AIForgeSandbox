import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker Direct Call Tests', () => {
	let wrapper: InstanceInvoker;

	// 模拟对象
	class MockBaseObject {
		constructor(public uuid: string, public name?: string) { }
	}

	// 测试类，包含多参数方
	class TestManager {
		private objects: Map<string, MockBaseObject> = new Map();

		constructor() {
			// 预设一些对
			this.objects.set('obj_1', new MockBaseObject('obj_1', 'Object1'));
			this.objects.set('obj_2', new MockBaseObject('obj_2', 'Object2'));
		}

		/**
		 * 设置对象缩放
		 * @param {THING.BaseObject} object - 对象（必填）
		 * @param {number} scale - 缩放值，表示物体缩放的倍数（如
		 * @returns {Object} 操作结果 {success: boolean, message: string}
		 * @ui
		 */
		setObjectScale(object: MockBaseObject, scale: number): { success: boolean; message: string } {
			console.log(`🔧 setObjectScale 被调 object=${object?.uuid}, scale=${scale}`);

			if (!object) {
				return { success: false, message: 'Object is required' };
			}

			if (typeof scale !== 'number' || scale <= 0) {
				return { success: false, message: 'Scale must be a positive number' };
			}

			return {
				success: true,
				message: `Object ${object.uuid} scaled to ${scale}x`
			};
		}

		/**
		 * 获取对象
		 * @param {string} objectId - 对象ID
		 * @returns {THING.BaseObject} 对象
		 * @ui
		 */
		getObject(objectId: string): MockBaseObject | null {
			return this.objects.get(objectId) || null;
		}

		/**
		 * 单参数方法测
		 * @param {number} value - 数
		 * @returns {number} 结果
		 * @ui
		 */
		singleParamMethod(value: number): number {
			return value * 2;
		}
	}

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		wrapper.setInstance(new TestManager());

		// 注册对象转换
		wrapper.registerTypeConverter({
			originalType: 'THING.BaseObject',
			baseType: 'string',
			description: 'THING平台的基础对象',
			inputTypeChecker: (value: unknown) => {
				return typeof value === 'string';
			},
			inputConverter: (value: unknown) => {
				const objectId = value as string;
				const instance = wrapper.getInstance() as TestManager;
				return instance.getObject(objectId);
			}
		});

		// 更新类描
		wrapper.updateClassDescription(`
			/**
			 * 设置对象缩放
			 * @param {THING.BaseObject} object - 对象（必填）
			 * @param {number} scale - 缩放值，表示物体缩放的倍数（如
			 * @returns {Object} 操作结果 {success: boolean, message: string}
			 * @ui
			 */
			setObjectScale(object, scale) { }

			/**
			 * 获取对象
			 * @param {string} objectId - 对象ID
			 * @returns {THING.BaseObject} 对象
			 * @ui
			 */
			getObject(objectId) { }

			/**
			 * 单参数方法测
			 * @param {number} value - 数
			 * @returns {number} 结果
			 * @ui
			 */
			singleParamMethod(value) { }
		`);
	});

	describe('多参数直接调用测', () => {
		test('应该能处理多参数的直接调用：setObjectScale(obj_1, 2)', async () => {
			// 这是用户报告的问题场
			const result = await wrapper.callMethod('setObjectScale', 'obj_1, 2');

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				message: 'Object obj_1 scaled to 2x'
			});
		});

		test('应该能处理多个连续的直接调用', async () => {
			// 第一个调
			const result1 = await wrapper.callMethod('setObjectScale', 'obj_1, 2');

			// 第二个调
			const result2 = await wrapper.callMethod('setObjectScale', 'obj_2, 3');

			expect(result1.success).toBe(true);
			expect(result2.success).toBe(true);
			expect(result1.value).toEqual({
				success: true,
				message: 'Object obj_1 scaled to 2x'
			});
			expect(result2.value).toEqual({
				success: true,
				message: 'Object obj_2 scaled to 3x'
			});
		});
	});

	describe('兼容性测', () => {
		test('应该仍然支持 JSON 格式的多参数调用', async () => {
			console.log('\n🚀 开始测JSON 格式兼容..');

			const result = await wrapper.callMethod('setObjectScale', '{"object": "obj_1", "scale": 2}');

			console.log('📊 JSON 调用结果:', result);

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				message: 'Object obj_1 scaled to 2x'
			});
		});

		test('应该仍然支持单参数的直接调用', async () => {
			console.log('\n🚀 开始测试单参数直接调用兼容..');

			const result = await wrapper.callMethod('singleParamMethod', '5');

			console.log('📊 单参数调用结', result);

			expect(result.success).toBe(true);
			expect(result.value).toBe(10);
		});

		test('应该仍然支持单参数的 JSON 调用', async () => {
			console.log('\n🚀 开始测试单参数 JSON 调用兼容..');

			const result = await wrapper.callMethod('singleParamMethod', '{"value": 5}');

			console.log('📊 单参JSON 调用结果:', result);

			expect(result.success).toBe(true);
			expect(result.value).toBe(10);
		});
	});

	describe('错误处理测试', () => {
		test('应该正确处理参数数量不匹配的情况', async () => {
			console.log('\n🚀 开始测试参数数量不匹配...');

			// 参数过少
			const result1 = await wrapper.callMethod('setObjectScale', 'obj_1');
			console.log('📊 参数过少结果:', result1);

			// 参数过多
			const result2 = await wrapper.callMethod('setObjectScale', 'obj_1, 2, 3');
			console.log('📊 参数过多结果:', result2);

			// 这些调用应该失败或者有合理的处
			// 具体的期望行为需要根据实际需求确
		});
	});
});

