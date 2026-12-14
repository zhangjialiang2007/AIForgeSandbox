/**
 * ScriptSandbox 核心功能测试
 * 
 * 测试沙箱的基本功能，包括实例注册、代码执行、安全验证等。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox, createSecureSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试用的简单服务类
 */
class TestService {
	/**
	 * 创建用户
	 * @param {Object} userData 用户数据
	 * @returns {Object} 创建的用户信息
	 */
	createUser(userData: { name: string; email: string }) {
		return {
			id: Math.floor(Math.random() * 1000),
			name: userData.name,
			email: userData.email,
			createdAt: new Date().toISOString()
		};
	}

	/**
	 * 获取用户信息
	 * @param {number} userId 用户ID
	 * @returns {Object|null} 用户信息
	 */
	getUser(userId: number) {
		if (userId === 1) {
			return {
				id: 1,
				name: 'Test User',
				email: 'test@example.com',
				createdAt: '2023-01-01T00:00:00.000Z'
			};
		}
		return null;
	}

	/**
	 * 异步方法测试
	 * @param {string} message 消息
	 * @returns {Promise<string>} 处理后的消息
	 */
	async processMessage(message: string): Promise<string> {
		// 模拟异步处理
		await new Promise(resolve => setTimeout(resolve, 10));
		return `Processed: ${message}`;
	}

	/**
	 * 复杂参数方法
	 * @param {Object} config 配置对象
	 * @param {Array} items 项目数组
	 * @returns {Object} 处理结果
	 */
	complexMethod(config: { enabled: boolean; timeout: number }, items: string[]) {
		return {
			config,
			items,
			processed: items.map(item => item.toUpperCase()),
			timestamp: Date.now()
		};
	}
}

describe('ScriptSandbox', () => {
	let sandbox: ScriptSandbox;
	let testService: InstanceInvoker;

	beforeEach(() => {
		// 创建沙箱实例
		sandbox = createSandbox();

		// 创建测试服务
		testService = new InstanceInvoker();
		testService.setInstance(new TestService());
	});

	afterEach(() => {
		// 清理资源
		if (sandbox) {
			sandbox.clearAllInstances();
		}
	});

	describe('实例管理', () => {
		it('应该能够注册 InstanceInvoker 实例', () => {
			expect(() => {
				sandbox.registerInstance('testService', testService);
			}).not.toThrow();

			const registeredInstance = sandbox.getInstance('testService');
			expect(registeredInstance).toBe(testService);
		});

		it('应该能够获取已注册的实例', () => {
			sandbox.registerInstance('testService', testService);
			const instance = sandbox.getInstance('testService');
			expect(instance).toBe(testService);
		});

		it('应该能够移除已注册的实例', () => {
			sandbox.registerInstance('testService', testService);
			expect(sandbox.getInstance('testService')).toBe(testService);

			sandbox.unregisterInstance('testService');
			expect(sandbox.getInstance('testService')).toBeUndefined();
		});

		it('应该能够清空所有实例', () => {
			sandbox.registerInstance('service1', testService);
			sandbox.registerInstance('service2', testService);

			expect(sandbox.getInstance('service1')).toBe(testService);
			expect(sandbox.getInstance('service2')).toBe(testService);

			sandbox.clearAllInstances();
			expect(sandbox.getInstance('service1')).toBeUndefined();
			expect(sandbox.getInstance('service2')).toBeUndefined();
		});

		it('应该拒绝无效的实例注册', () => {
			// 直接测试 registerInstance 方法
			expect(() => {
				sandbox.registerInstance('invalid', { test: 'value' } as any);
			}).toThrow();
		});

		it('应该验证实例名称为合法的 JavaScript 变量名', () => {
			// 测试空名称
			expect(() => {
				sandbox.registerInstance('', testService);
			}).toThrow('Instance name must be a non-empty string');

			// 测试以数字开头的名称
			expect(() => {
				sandbox.registerInstance('123invalid', testService);
			}).toThrow('Invalid instance name');

			// 测试包含特殊字符的名称
			expect(() => {
				sandbox.registerInstance('invalid-name', testService);
			}).toThrow('Invalid instance name');

			// 测试包含中文字符的名称
			expect(() => {
				sandbox.registerInstance('测试实例', testService);
			}).toThrow('Invalid instance name');

			// 测试 JavaScript 保留字
			expect(() => {
				sandbox.registerInstance('function', testService);
			}).toThrow('Invalid instance name');

			expect(() => {
				sandbox.registerInstance('class', testService);
			}).toThrow('Invalid instance name');

			// 测试合法的名称应该成功
			expect(() => {
				sandbox.registerInstance('validName', testService);
			}).not.toThrow();

			expect(() => {
				sandbox.registerInstance('valid_name', testService);
			}).not.toThrow();

			expect(() => {
				sandbox.registerInstance('$validName', testService);
			}).not.toThrow();

			expect(() => {
				sandbox.registerInstance('_validName', testService);
			}).not.toThrow();

			expect(() => {
				sandbox.registerInstance('validName123', testService);
			}).not.toThrow();
		});
	});

	describe('导出成员注入与保留字', () => {
		it('不应将 default 导出注入为顶层变量（避免 new Function 参数为保留字导致解析错误）', async () => {
			// Arrange: 注册一个仅用于提供 exports 的实例
			const invoker = new InstanceInvoker({
				exports: { default: class DefaultExportMock {} }
			});
			invoker.setInstance({}); // 实例本体无关紧要

			sandbox.registerInstance('svc', invoker);

			// Act: 执行一段与 exports 无关的代码；若 default 被注入顶层，会在 new Function 时报 ParseError
			const result = await sandbox.executeCode('return 1;');

			// Assert
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(1);
		});
	});

	describe('基本代码执行', () => {
		it('应该能够执行简单的表达式', async () => {
			const result = await sandbox.executeCode('return 1 + 2;');
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(3);
		});

		it('应该能够执行变量声明和赋值', async () => {
			const result = await sandbox.executeCode(`
				let x = 10;
				let y = 20;
				return x + y;
			`);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(30);
		});

		it('应该能够执行控制流语句', async () => {
			const result = await sandbox.executeCode(`
				let sum = 0;
				for (let i = 1; i <= 5; i++) {
					sum += i;
				}
				return sum;
			`);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(15);
		});

		it('应该支持通过 globals 注入自定义全局变量', async () => {
			const result = await sandbox.executeCode(
				`
        if (typeof InjectedValue === 'undefined') {
          throw new Error('InjectedValue is not defined');
        }
        return InjectedValue * 2;
      `,
				{
					globals: {
						InjectedValue: 21
					}
				}
			);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
		});

		it('应该允许使用常见的全局 API（如 fetch）而不触发未定义变量编译错误', async () => {
			const result = await sandbox.executeCode(`
        // 不要求当前环境一定实现 fetch，只要能通过静态检查并正常执行即可
        if (typeof fetch === 'function') {
          return 'has-fetch';
        }
        return 'no-fetch';
      `);

			expect(result.executionStatus).toBe('completed');
			// 具体返回值不重要，只要不因 UNDEFINED_VARIABLE:fetch 编译失败即可
			expect(result.value === 'has-fetch' || result.value === 'no-fetch').toBe(true);
		});

		it('应该能够使用 console.log', async () => {
			const result = await sandbox.executeCode(`
				console.log('Hello, World!');
				return 'executed';
			`);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('executed');
		});

		it('应该支持不带分号的代码', async () => {
			const result = await sandbox.executeCode(`
let a = 1;
let b = 2;
return a + b;
			`);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(3);
		});

		it('应该根据代码内容优化 async 函数创建', async () => {
			// 测试同步代码
			const syncResult = await sandbox.executeCode('return Math.max(1, 2, 3);');
			expect(syncResult.executionStatus).toBe('completed');
			expect(syncResult.value).toBe(3);

			// 测试包含 await 的代码
			const asyncResult = await sandbox.executeCode(`
				const promise = Promise.resolve(42);
				return await promise;
			`);
			expect(asyncResult.executionStatus).toBe('completed');
			expect(asyncResult.value).toBe(42);
		});
	});

	describe('InstanceInvoker 集成', () => {
		beforeEach(() => {
			sandbox.registerInstance('testService', testService);
		});

		it('应该能够访问已注册的实例', async () => {
			const result = await sandbox.executeCode(`
				return typeof testService;
			`);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('object');
		});

		it('应该能够检查实例的方法', async () => {
			const result = await sandbox.executeCode(`
				return typeof testService.callMethod;
			`);

			expect(result.executionStatus).toBe('completed');
			// 新行为：沙箱中的实例仅暴露按 JSDoc 注册的方法名，
			// 不再自动提供通用的 callMethod 接口
			expect(result.value).toBe('undefined');
		});

		it('应该能够直接调用实例方法（如果实例支持）', async () => {
			// 这个测试验证实例是否正确注册，但不依赖于特定的调用方式
			const result = await sandbox.executeCode(`
				return testService ? 'exists' : 'not exists';
			`);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('exists');
		});
	});

	describe('错误处理', () => {
		it('应该处理语法错误', async () => {
			const result = await sandbox.executeCode('let x = ;');
			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
		});

		it('应该处理运行时错误', async () => {
			const result = await sandbox.executeCode('undefined.property');
			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
		});

		it('应该提供详细错误信息', async () => {
			const result = await sandbox.executeCode('invalid syntax here');

			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			expect(typeof result.error).toBe('object');
		});
	});

	describe('性能监控', () => {
		it('应该记录执行时间', async () => {
			const result = await sandbox.executeCode('1 + 1');
			expect(result.executionStatus).toBe('completed');
			expect(result.executionDuration).toBeDefined();
			expect(typeof result.executionDuration).toBe('number');
			expect(result.executionDuration).toBeGreaterThan(0);
		});
	});

	describe('工厂函数', () => {
		it('createSandbox 应该创建标准沙箱', () => {
			const standardSandbox = createSandbox();
			expect(standardSandbox).toBeInstanceOf(ScriptSandbox);
			expect(standardSandbox.getOptions().customSecurityRules).toEqual([]);
		});

		it('createSecureSandbox 应该创建安全沙箱', () => {
			const secureSandbox = createSecureSandbox();
			expect(secureSandbox).toBeInstanceOf(ScriptSandbox);
			expect(secureSandbox.getOptions().customSecurityRules).toEqual([]);
		});
	});

	describe('配置更新', () => {
		it('应该能够更新自定义安全规则', () => {
			const customRule = {
				name: 'test-rule',
				description: '测试规则',
				enabled: true,
				type: 'FORBIDDEN_KEYWORD' as any,
				pattern: /test/,
				severity: 'error' as const,
				check: () => ({ valid: true, errors: [] })
			};

			sandbox.updateOptions({
				customSecurityRules: [customRule]
			});

			const options = sandbox.getOptions();
			expect(options.customSecurityRules).toHaveLength(1);
			expect(options.customSecurityRules![0].name).toBe('test-rule');
		});

		it('应该能够清空自定义安全规则', () => {
			// 先添加规则
			const customRule = {
				name: 'test-rule-2',
				description: '测试规则2',
				enabled: true,
				type: 'FORBIDDEN_KEYWORD' as any,
				pattern: /test2/,
				severity: 'error' as const,
				check: () => ({ valid: true, errors: [] })
			};
			sandbox.updateOptions({ customSecurityRules: [customRule] });

			// 然后清空
			sandbox.updateOptions({ customSecurityRules: [] });

			const options = sandbox.getOptions();
			expect(options.customSecurityRules).toEqual([]);
		});
	});
});
