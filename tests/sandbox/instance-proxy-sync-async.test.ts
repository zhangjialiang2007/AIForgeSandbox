/**
 * 测试 InstanceProxy 同步/异步方法调用问题
 * 
 * 问题描述：
 * createInstanceProxy 中的代理函数总是使用 async，导致同步方法也返回 Promise
 * 这与预期的行为不符，同步方法应该返回同步结果
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { InstanceInvoker } from '@/instance-invoker';
import { SandboxEnvironmentManager } from '@/sandbox/sandbox-environment';

/**
 * 测试用的业务类，包含同步和异步方法
 */
class TestBusinessClass {
	/**
	 * 同步方法：计算两个数的和
	 * @param a 第一个数字
	 * @param b 第二个数字
	 * @returns 两数之和
	 */
	addNumbers(a: number, b: number): number {
		return a + b;
	}

	/**
	 * 同步方法：获取用户信息
	 * @param userId 用户ID
	 * @returns 用户信息对象
	 */
	getUserInfo(userId: string): { id: string; name: string; email: string } {
		return {
			id: userId,
			name: `User ${userId}`,
			email: `user${userId}@example.com`
		};
	}

	/**
	 * 异步方法：模拟网络请求
	 * @async
	 * @param url 请求URL
	 * @returns Promise<响应数据>
	 */
	async fetchData(url: string): Promise<{ url: string; data: string; timestamp: number }> {
		// 模拟异步操作
		await new Promise(resolve => setTimeout(resolve, 10));
		return {
			url,
			data: `Data from ${url}`,
			timestamp: Date.now()
		};
	}

	/**
	 * 异步方法：发送邮件
	 * @async
	 * @param to 收件人
	 * @param subject 邮件主题
	 * @returns Promise<发送结果>
	 */
	async sendEmail(to: string, subject: string): Promise<{ success: boolean; messageId: string }> {
		// 模拟异步操作
		await new Promise(resolve => setTimeout(resolve, 5));
		return {
			success: true,
			messageId: `msg_${Date.now()}`
		};
	}
}

const testClassJSDoc = `
/**
 * 测试用的业务类
 */
class TestBusinessClass {
	/**
	 * 同步方法：计算两个数的和
	 * @param {number} a 第一个数字
	 * @param {number} b 第二个数字
	 * @returns {number} 两数之和
	 */
	addNumbers(a, b) {}

	/**
	 * 同步方法：获取用户信息
	 * @param {string} userId 用户ID
	 * @returns {object} 用户信息对象
	 */
	getUserInfo(userId) {}

	/**
	 * 异步方法：模拟网络请求
	 * @async
	 * @param {string} url 请求URL
	 * @returns {Promise<object>} Promise<响应数据>
	 */
	async fetchData(url) {}

	/**
	 * 异步方法：发送邮件
	 * @async
	 * @param {string} to 收件人
	 * @param {string} subject 邮件主题
	 * @returns {Promise<object>} Promise<发送结果>
	 */
	async sendEmail(to, subject) {}
}
`;

describe('InstanceProxy 同步/异步方法调用测试', () => {
	let invoker: InstanceInvoker;
	let sandboxManager: SandboxEnvironmentManager;
	let testInstance: TestBusinessClass;

	beforeEach(() => {
		// 创建测试实例
		testInstance = new TestBusinessClass();

		// 创建 InstanceInvoker
		invoker = new InstanceInvoker({
			enableValidation: true
		});

		// 设置实例和描述
		invoker.setInstance(testInstance);
		invoker.updateClassDescription(testClassJSDoc);

		// 创建沙箱环境管理器
		const registeredInstances = new Map();
		registeredInstances.set('testService', invoker);
		sandboxManager = new SandboxEnvironmentManager(registeredInstances);
	});

	describe('同步方法调用测试', () => {
		test('同步方法应该返回同步结果，而不是 Promise', () => {
			const sandbox = sandboxManager.createSandboxEnvironment();
			const testService = sandbox.testService as any;

			// 确保 testService 存在
			expect(testService).toBeDefined();

			// 调用同步方法
			const result = testService.addNumbers(5, 3);

			// 验证结果不是 Promise
			expect(result).not.toBeInstanceOf(Promise);
			expect(typeof result).toBe('number');
			expect(result).toBe(8);
		});

		test('同步方法 getUserInfo 应该返回同步结果', () => {
			const sandbox = sandboxManager.createSandboxEnvironment();
			const testService = sandbox.testService as any;

			// 确保 testService 存在
			expect(testService).toBeDefined();

			// 调用同步方法
			const result = testService.getUserInfo('123');

			// 验证结果不是 Promise
			expect(result).not.toBeInstanceOf(Promise);
			expect(typeof result).toBe('object');
			expect(result).toEqual({
				id: '123',
				name: 'User 123',
				email: 'user123@example.com'
			});
		});
	});

	describe('异步方法调用测试', () => {
		test('异步方法应该返回 Promise', async () => {
			const sandbox = sandboxManager.createSandboxEnvironment();
			const testService = sandbox.testService as any;

			// 确保 testService 存在
			expect(testService).toBeDefined();

			// 调用异步方法
			const result = testService.fetchData('https://api.example.com');

			// 验证结果是 Promise
			expect(result).toBeInstanceOf(Promise);

			// 等待 Promise 完成并验证结果
			const resolvedResult = await result;
			expect(resolvedResult).toEqual({
				url: 'https://api.example.com',
				data: 'Data from https://api.example.com',
				timestamp: expect.any(Number)
			});
		});

		test('异步方法 sendEmail 应该返回 Promise', async () => {
			const sandbox = sandboxManager.createSandboxEnvironment();
			const testService = sandbox.testService as any;

			// 确保 testService 存在
			expect(testService).toBeDefined();

			// 调用异步方法
			const result = testService.sendEmail('test@example.com', 'Test Subject');

			// 验证结果是 Promise
			expect(result).toBeInstanceOf(Promise);

			// 等待 Promise 完成并验证结果
			const resolvedResult = await result;
			expect(resolvedResult).toEqual({
				success: true,
				messageId: expect.stringMatching(/^msg_\d+$/)
			});
		});
	});

	describe('方法信息验证', () => {
		test('应该正确识别同步和异步方法', () => {
			// 验证同步方法
			const addNumbersInfo = invoker.getMethodInfo('addNumbers');
			expect(addNumbersInfo?.isAsync).toBe(false);

			const getUserInfoInfo = invoker.getMethodInfo('getUserInfo');
			expect(getUserInfoInfo?.isAsync).toBe(false);

			// 验证异步方法
			const fetchDataInfo = invoker.getMethodInfo('fetchData');
			expect(fetchDataInfo?.isAsync).toBe(true);

			const sendEmailInfo = invoker.getMethodInfo('sendEmail');
			expect(sendEmailInfo?.isAsync).toBe(true);
		});
	});
});
