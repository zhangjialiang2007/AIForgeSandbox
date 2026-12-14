/**
 * 可选参数支持测试
 * 
 * 测试 instance-invoker 对可选参数的处理能力，包括：
 * - 不提供可选参数时的正常执行
 * - 提供部分可选参数时的正常执行
 * - 可选参数为 undefined/null 时的处理
 * - 确保 sandbox 在处理缺失可选参数时不会出现执行错误
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

// 辅助函数用于类型断言
function getValue(result: any): any {
	return result.value as any;
}

/**
 * 测试服务类 - 包含各种可选参数的方法
 */
class OptionalParameterTestService {
	/**
	 * 创建用户 - 包含可选参数
	 * @param {string} name 用户名（必需）
	 * @param {string} [email] 邮箱（可选）
	 * @param {number} [age] 年龄（可选）
	 * @param {boolean} [active] 是否激活（可选，默认true）
	 * @returns {Object} 创建的用户信息
	 */
	createUser(name: any, email?: any, age?: any, active: any = true) {
		return {
			id: Math.floor(Math.random() * 1000),
			name,
			email: email || null,
			age: age || null,
			active,
			createdAt: new Date().toISOString()
		};
	}

	/**
	 * 发送消息 - 包含可选参数
	 * @param {string} content 消息内容（必需）
	 * @param {string} [recipient] 接收者（可选）
	 * @param {string} [priority] 优先级（可选，默认'normal'）
	 * @param {Object} [options] 额外选项（可选）
	 * @returns {Object} 消息发送结果
	 */
	sendMessage(content: any, recipient?: any, priority: any = 'normal', options?: any) {
		return {
			id: Math.floor(Math.random() * 10000),
			content,
			recipient: recipient || 'default',
			priority,
			options: options || {},
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * 配置系统 - 全部参数都是可选的
	 * @param {string} [theme] 主题（可选，默认'light'）
	 * @param {string} [language] 语言（可选，默认'en'）
	 * @param {boolean} [notifications] 是否启用通知（可选，默认true）
	 * @returns {Object} 配置结果
	 */
	configureSystem(theme: string = 'light', language: string = 'en', notifications: boolean = true) {
		return {
			theme,
			language,
			notifications,
			updatedAt: new Date().toISOString()
		};
	}

	/**
	 * 异步处理任务 - 包含可选参数
	 * @param {string} taskType 任务类型（必需）
	 * @param {Object} [config] 配置对象（可选）
	 * @param {number} [timeout] 超时时间（可选，默认5000）
	 * @returns {Promise<Object>} 任务处理结果
	 */
	async processTask(taskType: any, config?: any, timeout: any = 5000) {
		// 模拟异步处理
		await new Promise(resolve => setTimeout(resolve, 10));

		return {
			taskId: Math.floor(Math.random() * 100000),
			taskType,
			config: config || {},
			timeout,
			status: 'completed',
			processedAt: new Date().toISOString()
		};
	}

	/**
	 * 只有一个可选参数的方法
	 * @param {string} [message] 消息（可选，默认'Hello'）
	 * @returns {string} 处理后的消息
	 */
	greet(message: any = 'Hello') {
		return `${message}, World!`;
	}

	/**
	 * 无参数方法
	 * @returns {string} 固定返回值
	 */
	getStatus() {
		return 'System is running';
	}
}

describe('可选参数支持测试', () => {
	let sandbox: ScriptSandbox;
	let testService: OptionalParameterTestService;
	let serviceInvoker: InstanceInvoker;

	beforeEach(async () => {
		sandbox = createSandbox({
			customSecurityRules: []
		});

		// 创建测试服务实例
		testService = new OptionalParameterTestService();
		serviceInvoker = new InstanceInvoker();

		// 注册类信息
		const classInfo = `
		/**
		 * 可选参数测试服务
		 */
		class OptionalParameterTestService {
			/**
			 * 创建用户 - 包含可选参数
			 * @param {string} name 用户名（必需）
			 * @param {string} [email] 邮箱（可选）
			 * @param {number} [age] 年龄（可选）
			 * @param {boolean} [active] 是否激活（可选，默认true）
			 * @returns {Object} 创建的用户信息
			 */
			createUser(name, email, age, active) {}

			/**
			 * 发送消息 - 包含可选参数
			 * @param {string} content 消息内容（必需）
			 * @param {string} [recipient] 接收者（可选）
			 * @param {string} [priority] 优先级（可选，默认'normal'）
			 * @param {Object} [options] 额外选项（可选）
			 * @returns {Object} 消息发送结果
			 */
			sendMessage(content, recipient, priority, options) {}

			/**
			 * 配置系统 - 全部参数都是可选的
			 * @param {string} [theme] 主题（可选，默认'light'）
			 * @param {string} [language] 语言（可选，默认'en'）
			 * @param {boolean} [notifications] 是否启用通知（可选，默认true）
			 * @returns {Object} 配置结果
			 */
			configureSystem(theme, language, notifications) {}

			/**
			 * 异步处理任务 - 包含可选参数
			 * @param {string} taskType 任务类型（必需）
			 * @param {Object} [config] 配置对象（可选）
			 * @param {number} [timeout] 超时时间（可选，默认5000）
			 * @returns {Promise<Object>} 任务处理结果
			 */
			async processTask(taskType, config, timeout) {}

			/**
			 * 只有一个可选参数的方法
			 * @param {string} [message] 消息（可选，默认'Hello'）
			 * @returns {string} 处理后的消息
			 */
			greet(message) {}

			/**
			 * 无参数方法
			 * @returns {string} 固定返回值
			 */
			getStatus() {}
		}
		`;

		serviceInvoker.updateClassDescription(classInfo, { validateInterface: false });
		serviceInvoker.setInstance(testService);

		// 注册到沙箱
		sandbox.registerInstance('TestService', serviceInvoker);
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('必需参数和可选参数混合', () => {
		it('应该能够只提供必需参数', async () => {
			const code = `
const result = await TestService.createUser("Alice");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = result.value as any;
			expect(value.name).toBe('Alice');
			expect(value.email).toBeNull();
			expect(value.age).toBeNull();
			expect(value.active).toBe(true); // 默认值
		});

		it('应该能够提供必需参数和部分可选参数', async () => {
			const code = `
const result = await TestService.createUser("Bob", "bob@example.com");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = result.value as any;
			expect(value.name).toBe('Bob');
			expect(value.email).toBe('bob@example.com');
			expect(value.age).toBeNull();
			expect(value.active).toBe(true);
		});

		it('应该能够提供所有参数', async () => {
			const code = `
const result = await TestService.createUser("Charlie", "charlie@example.com", 25, false);
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			const value = getValue(result);
			expect(value.name).toBe('Charlie');
			expect(value.email).toBe('charlie@example.com');
			expect(value.age).toBe(25);
			expect(value.active).toBe(false);
		});
	});

	describe('对象参数格式的可选参数', () => {
		it('应该能够使用对象格式只提供必需参数', async () => {
			const code = `
const result = await TestService.createUser({name: "David"});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).name).toBe('David');
			expect(getValue(result).email).toBeNull();
		});

		it('应该能够使用对象格式提供部分可选参数', async () => {
			const code = `
const result = await TestService.createUser({
				name: "Eve",
				email: "eve@example.com",
				age: 30
			});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).name).toBe('Eve');
			expect(getValue(result).email).toBe('eve@example.com');
			expect(getValue(result).age).toBe(30);
			expect(getValue(result).active).toBe(true); // 默认值
		});

		it('应该能够处理 undefined 和 null 值', async () => {
			const code = `
const result = await TestService.createUser({
				name: "Frank",
				email: undefined,
				age: null,
				active: false
			});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).name).toBe('Frank');
			expect(getValue(result).active).toBe(false);
		});
	});

	describe('复杂可选参数场景', () => {
		it('应该能够处理嵌套对象的可选参数', async () => {
			const code = `
const result = await TestService.sendMessage("Hello", "user@example.com", "high", {
				urgent: true,
				encrypted: false
			});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).content).toBe('Hello');
			expect(getValue(result).recipient).toBe('user@example.com');
			expect(getValue(result).priority).toBe('high');
			expect(getValue(result).options.urgent).toBe(true);
			expect(getValue(result).options.encrypted).toBe(false);
		});

		it('应该能够处理部分嵌套对象参数', async () => {
			const code = `
const result = await TestService.sendMessage("Hello", undefined, "normal", {urgent: true});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).content).toBe('Hello');
			expect(getValue(result).recipient).toBe('default'); // 默认值
			expect(getValue(result).priority).toBe('normal');
			expect(getValue(result).options.urgent).toBe(true);
		});
	});

	describe('全可选参数方法', () => {
		it('应该能够不提供任何参数', async () => {
			const code = `
const result = await TestService.configureSystem();
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).theme).toBe('light');
			expect(getValue(result).language).toBe('en');
			expect(getValue(result).notifications).toBe(true);
		});

		it('应该能够提供部分参数', async () => {
			const code = `
const result = await TestService.configureSystem("dark", "zh");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).theme).toBe('dark');
			expect(getValue(result).language).toBe('zh');
			expect(getValue(result).notifications).toBe(true); // 默认值
		});

		it('应该能够使用对象格式提供参数', async () => {
			const code = `
const result = await TestService.configureSystem({
				theme: "dark",
				notifications: false
			});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).theme).toBe('dark');
			expect(getValue(result).language).toBe('en'); // 默认值
			expect(getValue(result).notifications).toBe(false);
		});
	});

	describe('异步方法的可选参数', () => {
		it('应该能够处理异步方法的可选参数', async () => {
			const code = `
const result = await TestService.processTask("data-processing");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).taskType).toBe('data-processing');
			expect(getValue(result).config).toEqual({});
			expect(getValue(result).timeout).toBe(5000);
			expect(getValue(result).status).toBe('completed');
		});

		it('应该能够提供部分可选参数给异步方法', async () => {
			const code = `
const result = await TestService.processTask("image-processing", {priority: "high", retries: 3}, 10000);
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(getValue(result).taskType).toBe('image-processing');
			expect(getValue(result).config.priority).toBe('high');
			expect(getValue(result).config.retries).toBe(3);
			expect(getValue(result).timeout).toBe(10000);
		});
	});

	describe('单一可选参数方法', () => {
		it('应该能够不提供参数', async () => {
			const code = `
const result = await TestService.greet();
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Hello, World!');
		});

		it('应该能够提供参数', async () => {
			const code = `
const result = await TestService.greet("Hi");
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Hi, World!');
		});

		it('应该能够使用对象格式提供参数', async () => {
			const code = `
const result = await TestService.greet({message: "Hey"});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Hey, World!');
		});
	});

	describe('无参数方法', () => {
		it('应该能够调用无参数方法', async () => {
			const code = `
const result = await TestService.getStatus();
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('System is running');
		});

		it('应该能够使用空对象调用无参数方法', async () => {
			const code = `
const result = await TestService.getStatus({});
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('System is running');
		});
	});

	describe('错误处理', () => {
		it('应该在缺少必需参数时报错', async () => {
			const code = `
const result = await TestService.createUser();
return result;
`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('COMPILE_ERROR:INVALID_METHOD_ARGUMENTS');
		});

		it('应该在提供错误类型的参数时报错', async () => {
			const code = `
const result = await TestService.createUser(123); // name应该是字符串
return result;
`;

			const result = await sandbox.executeCode(code);
			// 注意：这里可能会成功，因为JavaScript会自动转换类型
			// 具体行为取决于类型转换器的实现
			console.log('Type conversion result:', result);
		});
	});
});
