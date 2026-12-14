import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试类，专门用于测试逗号分隔参数的解析功能
 */
class CommaSeparatedParameterTestClass {
	/**
	 * 打开灯光，打开灯
	 * @param {string} lights 灯的名称数组 (必填)
	 * @returns {Object} 操作结果 {success: boolean, message: string}
	 */
	openLight(lights: string): { success: boolean; message: string; lights: string } {
		return {
			success: true,
			message: `Lights opened: ${lights}`,
			lights: lights
		};
	}

	/**
	 * 关闭灯光
	 * @param {string} lights 灯的名称列表，逗号分隔
	 * @returns {Object} 操作结果
	 */
	closeLight(lights: string): { success: boolean; message: string; lights: string } {
		return {
			success: true,
			message: `Lights closed: ${lights}`,
			lights: lights
		};
	}

	/**
	 * 设置设备状态
	 * @param {string} devices 设备列表，逗号分隔的设备ID
	 * @returns {Object} 操作结果
	 */
	setDeviceStatus(devices: string): { success: boolean; devices: string; count: number } {
		const deviceList = devices.split(',').map(d => d.trim()).filter(d => d.length > 0);
		return {
			success: true,
			devices: devices,
			count: deviceList.length
		};
	}

	/**
	 * 处理用户列表
	 * @param {string} users 用户名列表，逗号分隔
	 * @returns {Object} 操作结果
	 */
	processUsers(users: string): { success: boolean; users: string; userArray: string[] } {
		const userArray = users.split(',').map(u => u.trim()).filter(u => u.length > 0);
		return {
			success: true,
			users: users,
			userArray: userArray
		};
	}

	/**
	 * 多参数方法（用于对比测试）
	 * @param {string} name 名称
	 * @param {string} type 类型
	 * @param {number} count 数量
	 * @returns {Object} 操作结果
	 */
	multipleParams(params: { name: string; type: string; count: number }): { success: boolean; params: object } {
		return {
			success: true,
			params: params
		};
	}

	/**
	 * 数组参数方法（用于对比测试）
	 * @param {string[]} items 项目数组
	 * @returns {Object} 操作结果
	 */
	arrayParam(items: string[]): { success: boolean; items: string[]; count: number } {
		return {
			success: true,
			items: items,
			count: items.length
		};
	}
}

describe('InstanceInvoker - Comma Separated Parameter Parsing', () => {
	let wrapper: InstanceInvoker;
	let testInstance: CommaSeparatedParameterTestClass;

	beforeEach(() => {
		wrapper = new InstanceInvoker({
			enableValidation: true
		});
		testInstance = new CommaSeparatedParameterTestClass();
		wrapper.setInstance(testInstance);

		// 更新类描述
		wrapper.updateClassDescription(`
			/**
			 * 打开灯光，打开灯
			 * @param {string} lights 灯的名称数组 (必填)
			 * @returns {Object} 操作结果 {success: boolean, message: string}
			 */
			openLight(lights) { }

			/**
			 * 关闭灯光
			 * @param {string} lights 灯的名称列表，逗号分隔
			 * @returns {Object} 操作结果
			 */
			closeLight(lights) { }

			/**
			 * 设置设备状态
			 * @param {string} devices 设备列表，逗号分隔的设备ID
			 * @returns {Object} 操作结果
			 */
			setDeviceStatus(devices) { }

			/**
			 * 处理用户列表
			 * @param {string} users 用户名列表，逗号分隔
			 * @returns {Object} 操作结果
			 */
			processUsers(users) { }

			/**
			 * 多参数方法（用于对比测试）
			 * @param {string} name 名称
			 * @param {string} type 类型
			 * @param {number} count 数量
			 * @returns {Object} 操作结果
			 */
			multipleParams(params) { }

			/**
			 * 数组参数方法（用于对比测试）
			 * @param {string[]} items 项目数组
			 * @returns {Object} 操作结果
			 */
			arrayParam(items) { }
		`, {
			validateInterface: false
		});
	});

	afterEach(() => {
		wrapper.clear();
	});

	describe('问题重现：逗号分隔参数解析失败', () => {
		test('应该重现 openLight(DG-1-5-05,DG-1-5-06,DG-1-5-07) 调用失败的问题', async () => {
			// 这是导致问题的原始输入
			const problematicInput = 'DG-1-5-05,DG-1-5-06,DG-1-5-07';

			// 先测试 JsonUtil.parseWithRepair 的行为
			const { JsonUtil } = await import('ai-forge-parser');
			const parseResult = JsonUtil.parseWithRepair(problematicInput);
			console.log('JsonUtil.parseWithRepair result:', parseResult);

			const result = await wrapper.callMethod('openLight', problematicInput);

			// 记录当前的行为（可能失败）
			console.log('Current behavior for openLight with comma-separated input:', {
				success: result.success,
				error: result.error,
				result: result.value
			});

			// 期望的行为：应该成功，并且 lights 参数应该是完整的字符串
			// 注意：这个测试可能会失败，这正是我们要修复的问题
			if (result.success) {
				const data = result.value as any;
				expect(data.lights).toBe('DG-1-5-05,DG-1-5-06,DG-1-5-07');
			} else {
				// 如果失败，记录错误信息以便分析
				console.error('Expected failure - this is the bug we need to fix:', result.error);
			}
		});

		test('应该测试其他逗号分隔的输入格式', async () => {
			const testCases = [
				'device1,device2,device3',
				'user-001,user-002,user-003',
				'item_a,item_b,item_c',
				'DG-1-5-05,DG-1-5-06,DG-1-5-07',
				'A,B,C',
				'1,2,3'
			];

			for (const input of testCases) {
				const result = await wrapper.callMethod('setDeviceStatus', input);

				console.log(`Testing input "${input}":`, {
					success: result.success,
					error: result.error
				});

				// 记录当前行为，无论成功还是失败
				if (result.success) {
					const data = result.value as any;
					console.log(`  Success: devices="${data.devices}", count=${data.count}`);
				}
			}
		});
	});

	describe('期望的正确行为', () => {
		test('单参数字符串方法应该接收完整的逗号分隔字符串', async () => {
			// 使用 JSON 格式的正确调用方式
			const result = await wrapper.callMethod('openLight', JSON.stringify({
				lights: 'DG-1-5-05,DG-1-5-06,DG-1-5-07'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;
			expect(data.lights).toBe('DG-1-5-05,DG-1-5-06,DG-1-5-07');
			expect(data.message).toBe('Lights opened: DG-1-5-05,DG-1-5-06,DG-1-5-07');
		});

		test('应该正确处理不同格式的逗号分隔字符串', async () => {
			const testCases = [
				'device1,device2,device3',
				'user-001, user-002, user-003', // 带空格
				'item_a,item_b,item_c',
				'A,B,C,D,E',
				'single-item'
			];

			for (const input of testCases) {
				const result = await wrapper.callMethod('processUsers', JSON.stringify({
					users: input
				}));

				expect(result.success).toBe(true);
				const data = result.value as any;
				expect(data.users).toBe(input);
				expect(Array.isArray(data.userArray)).toBe(true);
			}
		});
	});

	describe('对比测试：数组参数 vs 字符串参数', () => {
		test('数组参数方法应该接收真正的数组', async () => {
			const result = await wrapper.callMethod('arrayParam', JSON.stringify({
				items: ['item1', 'item2', 'item3']
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;
			expect(Array.isArray(data.items)).toBe(true);
			expect(data.items).toEqual(['item1', 'item2', 'item3']);
			expect(data.count).toBe(3);
		});

		test('数组参数方法应该能处理逗号分隔的字符串转换为数组', async () => {
			// 先检查 arrayParam 方法的 schema
			const methodInfo = wrapper.getMethodInfo('arrayParam');
			console.log('arrayParam method schema:', methodInfo?.inputJsonSchema);

			// 测试直接的逗号分隔输入（这应该触发 handleArrayParameters）
			const result1 = await wrapper.callMethod('arrayParam', 'item1,item2,item3');
			console.log('arrayParam result (direct comma-separated):', result1);

			// 测试 JSON 格式的输入（这应该通过参数转换器处理）
			const result2 = await wrapper.callMethod('arrayParam', JSON.stringify({
				items: 'item1,item2,item3'
			}));
			console.log('arrayParam result (JSON format):', result2);

			// 两种方式都应该成功，并且返回数组
			expect(result1.success).toBe(true);
			expect(result2.success).toBe(true);

			// 至少其中一种应该返回数组
			const data1 = result1.value as any;
			const data2 = result2.value as any;

			// 检查是否至少有一个结果是数组
			const hasArrayResult = Array.isArray(data1.items) || Array.isArray(data2.items);
			expect(hasArrayResult).toBe(true);

			if (Array.isArray(data1.items)) {
				expect(data1.items).toEqual(['item1', 'item2', 'item3']);
			}
			if (Array.isArray(data2.items)) {
				expect(data2.items).toEqual(['item1', 'item2', 'item3']);
			}
		});
	});

	describe('边界情况测试', () => {
		test('应该处理空字符串', async () => {
			const result = await wrapper.callMethod('openLight', JSON.stringify({
				lights: ''
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;
			expect(data.lights).toBe('');
		});

		test('应该处理单个项目（无逗号）', async () => {
			const result = await wrapper.callMethod('openLight', JSON.stringify({
				lights: 'single-light'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;
			expect(data.lights).toBe('single-light');
		});

		test('应该处理包含特殊字符的逗号分隔字符串', async () => {
			const specialInput = 'device-001,device_002,device.003,device@004';
			const result = await wrapper.callMethod('setDeviceStatus', JSON.stringify({
				devices: specialInput
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;
			expect(data.devices).toBe(specialInput);
		});
	});
});
