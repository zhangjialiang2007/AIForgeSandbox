import { InstanceInvoker } from '@/instance-invoker';

describe('Debug Sync Method', () => {
	it('should debug testSyncMethod', () => {
		const serviceJSDoc = `
/**
 * @file Test Service
 */

/**
 * 测试用例4: 既没有 @async 也没有 Promise 类型的普通方法
 * @param {string} data - 输入数据
 * @returns {Object} 处理结果
 */
testSyncMethod(data)
`;

		class TestService {
			testSyncMethod(data: string) {
				return { result: data };
			}
		}

		const testService = new InstanceInvoker();
		testService.setInstance(new TestService());
		testService.updateClassDescription(serviceJSDoc);

		const methods = testService.getMethodsInfo();
		const method = methods.find(m => m.name === 'testSyncMethod');

		console.log('🔍 调试 testSyncMethod:');
		console.log(`  方法名: ${method?.name}`);
		console.log(`  描述: ${method?.description}`);
		console.log(`  isAsync: ${method?.isAsync}`);
		console.log(`  标签: ${JSON.stringify(method?.tags)}`);
		console.log(`  输出Schema: ${method?.outputJsonSchema}`);

		expect(method).toBeDefined();
		expect(method?.isAsync).toBe(false);
	});
});
