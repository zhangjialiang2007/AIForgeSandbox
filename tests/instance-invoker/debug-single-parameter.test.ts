import { InstanceInvoker } from '@/instance-invoker';

/**
 * 调试测试类，用于重现单参数方法问题
 */
class DebugTestClass {
	/**
	 * 设置实体颜色
	 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
	 * @returns {Object} 操作结果 {success: boolean, message: string}
	 * @ui
	 */
	setEntityColor(color: string): { success: boolean; message: string; receivedType: string; receivedValue: any } {
		return {
			success: true,
			message: `Color set to ${color}`,
			receivedType: typeof color,
			receivedValue: color
		};
	}
}

describe('Debug Single Parameter Issue', () => {
	let wrapper: InstanceInvoker;
	let testInstance: DebugTestClass;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		testInstance = new DebugTestClass();
		wrapper.setInstance(testInstance);

		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
			 * @returns {Object} 操作结果 {success: boolean, message: string}
			 * @ui
			 */
			setEntityColor(color) { }
		`);
	});

	test('应该从对象格式中提取字符串参数 - 调试版本', async () => {
		console.log('=== 调试单参数方法调用 ===');

		// 测试输入
		const input = JSON.stringify({ color: '#ff0000' });
		console.log('输入参数:', input);

		// 调用方法
		const result = await wrapper.callMethod('setEntityColor', input);

		console.log('调用结果:', JSON.stringify(result, null, 2));

		// 验证结果
		expect(result.success).toBe(true);

		const resultData = result.value as {
			success: boolean;
			message: string;
			receivedType: string;
			receivedValue: any
		};

		console.log('方法接收到的参数类型:', resultData.receivedType);
		console.log('方法接收到的参数值:', resultData.receivedValue);

		// 期望：方法应该接收到字符串 '#ff0000'，而不是对象 { color: '#ff0000' }
		expect(resultData.receivedType).toBe('string');
		expect(resultData.receivedValue).toBe('#ff0000');
		expect(resultData.message).toBe('Color set to #ff0000');
	});

	test('检查方法签名检测', () => {
		console.log('=== 检查方法签名检测 ===');

		// 获取方法信息
		const methodInfo = wrapper.getMethodInfo('setEntityColor');
		console.log('方法信息:', JSON.stringify(methodInfo, null, 2));

		// 检查方法名列表
		const methodNames = wrapper.getMethodNames();
		console.log('可用方法:', methodNames);

		expect(methodInfo).toBeDefined();
		expect(methodNames).toContain('setEntityColor');
	});

	test('测试不同的输入格式', async () => {
		console.log('=== 测试不同的输入格式 ===');

		// 测试1: 对象格式
		const result1 = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: '#ff0000' }));
		console.log('对象格式结果:', JSON.stringify(result1, null, 2));

		// 测试2: 直接字符串格式
		const result2 = await wrapper.callMethod('setEntityColor', '"#ff0000"');
		console.log('直接字符串格式结果:', JSON.stringify(result2, null, 2));

		// 测试3: 无引号字符串
		const result3 = await wrapper.callMethod('setEntityColor', '#ff0000');
		console.log('无引号字符串格式结果:', JSON.stringify(result3, null, 2));

		// 验证所有格式都应该产生相同的结果
		expect(result1.success).toBe(true);
		expect(result2.success).toBe(true);
		expect(result3.success).toBe(true);

		const data1 = result1.value as any;
		const data2 = result2.value as any;
		const data3 = result3.value as any;

		console.log('对象格式接收值:', data1.receivedValue, '类型:', data1.receivedType);
		console.log('直接字符串接收值:', data2.receivedValue, '类型:', data2.receivedType);
		console.log('无引号字符串接收值:', data3.receivedValue, '类型:', data3.receivedType);
	});

	test('测试可能导致问题的边缘情况', async () => {
		console.log('=== 测试边缘情况 ===');

		// 测试1: 参数名不匹配
		const result1 = await wrapper.callMethod('setEntityColor', JSON.stringify({ wrongName: '#ff0000' }));
		console.log('参数名不匹配结果:', JSON.stringify(result1, null, 2));

		// 测试2: 多个参数
		const result2 = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: '#ff0000', opacity: 0.5 }));
		console.log('多个参数结果:', JSON.stringify(result2, null, 2));

		// 测试3: 嵌套对象
		const result3 = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: { hex: '#ff0000' } }));
		console.log('嵌套对象结果:', JSON.stringify(result3, null, 2));

		// 测试4: 空对象
		const result4 = await wrapper.callMethod('setEntityColor', JSON.stringify({}));
		console.log('空对象结果:', JSON.stringify(result4, null, 2));

		// 验证结果
		expect(result1.success).toBe(true);
		expect(result2.success).toBe(true);
		expect(result3.success).toBe(true);
		expect(result4.success).toBe(true);

		const data1 = result1.value as any;
		const data2 = result2.value as any;
		const data3 = result3.value as any;
		const data4 = result4.value as any;

		console.log('参数名不匹配接收值:', data1.receivedValue, '类型:', data1.receivedType);
		console.log('多个参数接收值:', data2.receivedValue, '类型:', data2.receivedType);
		console.log('嵌套对象接收值:', data3.receivedValue, '类型:', data3.receivedType);
		console.log('空对象接收值:', data4.receivedValue, '类型:', data4.receivedType);
	});
});
