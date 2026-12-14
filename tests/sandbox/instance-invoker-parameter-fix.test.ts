/**
 * InstanceInvoker 参数传递问题修复测试
 * 
 * 测试场景：
 * - 接口定义：sendSteamMessage(msg: string, time: number, finished: boolean) - 需要3个独立参数
 * - 实际调用：sendSteamMessage({msg: "...", time: 3000, finished: true}) - 传递了1个对象参数
 * - 期望：InstanceInvoker 能够自动处理这种参数转换
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { InstanceInvoker } from '@/instance-invoker/instance-invoker';

describe('InstanceInvoker 参数传递问题修复测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('多参数方法的对象参数转换', () => {
		/**
		 * 模拟的测试类，包含需要多个独立参数的方法
		 */
		class TestInstance {
			private messages: Array<{ msg: string; time: number; finished: boolean }> = [];

			/**
			 * 发送蒸汽消息
			 * @param {string} msg - 消息内容
			 * @param {number} time - 显示时间（毫秒）
			 * @param {boolean} finished - 是否完成
			 * @returns {Promise<boolean>} 发送结果
			 */
			async sendSteamMessage(msg: string, time: number, finished: boolean): Promise<boolean> {
				this.messages.push({ msg, time, finished });
				return true;
			}

			/**
			 * 获取所有消息
			 * @returns {Array} 消息列表
			 */
			getMessages(): Array<{ msg: string; time: number; finished: boolean }> {
				return [...this.messages];
			}

			/**
			 * 清空消息
			 */
			clearMessages(): void {
				this.messages = [];
			}

			/**
			 * 检查刀片液位
			 * @param {object} liquidInfo - 液位信息对象
			 * @returns {boolean} 是否超限
			 */
			checkBladeLiquid(liquidInfo: { level: number; threshold: number }): boolean {
				return liquidInfo.level > liquidInfo.threshold;
			}

			/**
			 * 获取刀片液位数据
			 * @returns {object} 液位数据
			 */
			getBladeLiquidLevelData(): { data: { level: number; threshold: number } } {
				return {
					data: {
						level: 85,
						threshold: 80
					}
				};
			}

			/**
			 * 切换到液冷模式
			 * @returns {Promise<object>} 切换结果
			 */
			async switchToLiquidCool(): Promise<{ success: boolean; mode: string }> {
				return { success: true, mode: 'liquid_cool' };
			}
		}

		it('应该能够将对象参数转换为多个独立参数', async () => {
			// 注册测试实例
			const testInstance = new TestInstance();
			const invoker = new InstanceInvoker();
			invoker.setInstance(testInstance);

			// 提供 JSDoc 格式的类描述
			const jsdocContent = `
				/**
				 * 发送蒸汽消息
				 * @param {string} msg - 消息内容
				 * @param {number} time - 显示时间（毫秒）
				 * @param {boolean} finished - 是否完成
				 * @returns {Promise<boolean>} 发送结果
				 */
				async sendSteamMessage(msg, time, finished) {}

				/**
				 * 获取所有消息
				 * @returns {Array} 消息列表
				 */
				getMessages() {}

				/**
				 * 清空消息
				 */
				clearMessages() {}

				/**
				 * 检查刀片液位
				 * @param {object} liquidInfo - 液位信息对象
				 * @returns {boolean} 是否超限
				 */
				checkBladeLiquid(liquidInfo) {}

				/**
				 * 获取刀片液位数据
				 * @returns {object} 液位数据
				 */
				getBladeLiquidLevelData() {}

				/**
				 * 切换到液冷模式
				 * @returns {Promise<object>} 切换结果
				 */
				async switchToLiquidCool() {}
			`;

			invoker.updateClassDescription(jsdocContent);
			sandbox.registerInstance('instance', invoker);

			// 测试代码：使用对象参数调用多参数方法
			const code = `
				const result = await instance.sendSteamMessage({
					msg: "测试消息",
					time: 3000,
					finished: true
				});
				return result;
			`;

			const result = await sandbox.executeCode(code);

			// 验证执行成功
			if (result.executionStatus !== 'completed') {
				console.error('执行失败:', result.error);
			}
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(true);

			// 验证参数正确传递
			const messages = testInstance.getMessages();
			expect(messages).toHaveLength(1);
			expect(messages[0]).toEqual({
				msg: "测试消息",
				time: 3000,
				finished: true
			});
		});

		it('应该能够处理复杂的业务场景', async () => {
			// 注册测试实例
			const testInstance = new TestInstance();
			const invoker = new InstanceInvoker();
			invoker.setInstance(testInstance);

			// 提供 JSDoc 格式的类描述
			const jsdocContent = `
				/**
				 * 发送蒸汽消息
				 * @param {string} msg - 消息内容
				 * @param {number} time - 显示时间（毫秒）
				 * @param {boolean} finished - 是否完成
				 * @returns {Promise<boolean>} 发送结果
				 */
				async sendSteamMessage(msg, time, finished) {}

				/**
				 * 获取所有消息
				 * @returns {Array} 消息列表
				 */
				getMessages() {}

				/**
				 * 检查刀片液位
				 * @param {object} liquidInfo - 液位信息对象
				 * @returns {boolean} 是否超限
				 */
				checkBladeLiquid(liquidInfo) {}

				/**
				 * 获取刀片液位数据
				 * @returns {object} 液位数据
				 */
				getBladeLiquidLevelData() {}

				/**
				 * 切换到液冷模式
				 * @returns {Promise<object>} 切换结果
				 */
				async switchToLiquidCool() {}
			`;

			invoker.updateClassDescription(jsdocContent);
			sandbox.registerInstance('instance', invoker);

			// 测试用户提供的实际代码场景
			const code = `
				const liquidLevelData = await instance.switchToLiquidCool(); 
				const liquidInfo = await instance.getBladeLiquidLevelData(); 
				const isExceed = await instance.checkBladeLiquid(liquidInfo.data); 
				if (isExceed) { 
					await instance.sendSteamMessage({
						msg: "经过观察，刀片液位数据超限，请尽快采取有效措施！", 
						time: 3000, 
						finished: true
					}); 
				} else { 
					await instance.sendSteamMessage({
						msg: "经过观察，刀片液位未见明显异常", 
						time: 3000, 
						finished: true
					}); 
				}
				
				return instance.getMessages();
			`;

			const result = await sandbox.executeCode(code);

			// 验证执行成功
			expect(result.executionStatus).toBe('completed');
			expect(Array.isArray(result.value)).toBe(true);

			// 验证业务逻辑正确
			const messages = result.value as Array<{ msg: string; time: number; finished: boolean }>;
			expect(messages).toHaveLength(1);
			expect(messages[0].msg).toBe("经过观察，刀片液位数据超限，请尽快采取有效措施！");
			expect(messages[0].time).toBe(3000);
			expect(messages[0].finished).toBe(true);
		});

		it('应该能够处理混合参数类型', async () => {
			// 注册测试实例
			const testInstance = new TestInstance();
			const invoker = new InstanceInvoker();
			invoker.setInstance(testInstance);

			// 提供 JSDoc 格式的类描述
			const jsdocContent = `
				/**
				 * 发送蒸汽消息
				 * @param {string} msg - 消息内容
				 * @param {number} time - 显示时间（毫秒）
				 * @param {boolean} finished - 是否完成
				 * @returns {Promise<boolean>} 发送结果
				 */
				async sendSteamMessage(msg, time, finished) {}

				/**
				 * 获取所有消息
				 * @returns {Array} 消息列表
				 */
				getMessages() {}
			`;

			invoker.updateClassDescription(jsdocContent);
			sandbox.registerInstance('instance', invoker);

			// 测试混合参数类型：字符串、数字、布尔值
			const code = `
				const results = [];
				
				// 测试不同的参数组合
				await instance.sendSteamMessage({
					msg: "警告消息", 
					time: 5000, 
					finished: false
				});
				
				await instance.sendSteamMessage({
					msg: "完成消息", 
					time: 2000, 
					finished: true
				});
				
				return instance.getMessages();
			`;

			const result = await sandbox.executeCode(code);

			// 验证执行成功
			expect(result.executionStatus).toBe('completed');
			expect(Array.isArray(result.value)).toBe(true);

			// 验证所有消息都正确处理
			const messages = result.value as Array<{ msg: string; time: number; finished: boolean }>;
			expect(messages).toHaveLength(2);

			expect(messages[0]).toEqual({
				msg: "警告消息",
				time: 5000,
				finished: false
			});

			expect(messages[1]).toEqual({
				msg: "完成消息",
				time: 2000,
				finished: true
			});
		});

		it('应该能够处理参数顺序问题', async () => {
			// 注册测试实例
			const testInstance = new TestInstance();
			const invoker = new InstanceInvoker();
			invoker.setInstance(testInstance);

			// 提供 JSDoc 格式的类描述
			const jsdocContent = `
				/**
				 * 发送蒸汽消息
				 * @param {string} msg - 消息内容
				 * @param {number} time - 显示时间（毫秒）
				 * @param {boolean} finished - 是否完成
				 * @returns {Promise<boolean>} 发送结果
				 */
				async sendSteamMessage(msg, time, finished) {}

				/**
				 * 获取所有消息
				 * @returns {Array} 消息列表
				 */
				getMessages() {}
			`;

			invoker.updateClassDescription(jsdocContent);
			sandbox.registerInstance('instance', invoker);

			// 测试参数顺序不同的情况
			const code = `
				// 参数顺序与方法定义不同
				await instance.sendSteamMessage({
					finished: true,
					msg: "顺序测试", 
					time: 1500
				});
				
				return instance.getMessages();
			`;

			const result = await sandbox.executeCode(code);

			// 验证执行成功
			expect(result.executionStatus).toBe('completed');
			expect(Array.isArray(result.value)).toBe(true);

			// 验证参数正确映射
			const messages = result.value as Array<{ msg: string; time: number; finished: boolean }>;
			expect(messages).toHaveLength(1);
			expect(messages[0]).toEqual({
				msg: "顺序测试",
				time: 1500,
				finished: true
			});
		});
	});

	describe('错误处理测试', () => {
		it('应该在参数不匹配时提供清晰的错误信息', async () => {
			const testInstance = new (class {
				/**
				 * 测试方法
				 * @param {string} param1 - 参数1
				 * @param {number} param2 - 参数2
				 */
				testMethod(param1: string, param2: number): string {
					return `${param1}-${param2}`;
				}
			})();

			const invoker = new InstanceInvoker();
			invoker.setInstance(testInstance);

			// 提供 JSDoc 格式的类描述
			const jsdocContent = `
				/**
				 * 测试方法
				 * @param {string} param1 - 参数1
				 * @param {number} param2 - 参数2
				 */
				testMethod(param1, param2) {}
			`;

			invoker.updateClassDescription(jsdocContent);
			sandbox.registerInstance('instance', invoker);

			// 测试缺少参数的情况
			const code = `
				return await instance.testMethod({
					param1: "test"
					// 缺少 param2
				});
			`;

			const result = await sandbox.executeCode(code);

			// 应该执行失败并提供清晰的错误信息
			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('INVALID_METHOD_ARGUMENTS');
		});
	});
});
