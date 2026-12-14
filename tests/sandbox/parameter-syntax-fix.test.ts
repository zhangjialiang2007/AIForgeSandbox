/**
 * JavaScript 风格参数语法修复测试
 * 
 * 测试场景：
 * - 检测和修复 JavaScript 风格的命名参数语法错误
 * - 将 `method(param1: value1, param2: value2)` 转换为 `method({param1: value1, param2: value2})`
 * - 验证修复后的代码能够正确执行
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { InstanceInvoker } from '@/instance-invoker/instance-invoker';
import { SyntaxFixer, JsParser, JsLexer } from 'ai-forge-parser';

describe('JavaScript 风格参数语法修复测试', () => {
	let sandbox: ScriptSandbox;
	let syntaxFixer: SyntaxFixer;
	let parser: JsParser;
	let lexer: JsLexer;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
		syntaxFixer = new SyntaxFixer();
		parser = new JsParser();
		lexer = new JsLexer();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('检测 JavaScript 风格参数语法错误', () => {
		/**
		 * 模拟的测试类，包含需要对象参数的方法
		 */
		class TestLiquidCoolInstance {
			private messages: Array<{ msg: string; time: number; finished: boolean }> = [];
			private currentMenu = '';
			private currentNode = '';

			/**
			 * 切换到指定菜单
			 * @param {string} menuName - 菜单名称
			 * @returns {Promise<boolean>} 切换结果
			 */
			async switchToMenu(menuName: string): Promise<boolean> {
				this.currentMenu = menuName;
				return true;
			}

			/**
			 * 发送蒸汽消息
			 * @param {object} options - 消息选项
			 * @param {string} options.msg - 消息内容
			 * @param {number} options.time - 显示时间（毫秒）
			 * @param {boolean} options.finished - 是否完成
			 * @returns {Promise<boolean>} 发送结果
			 */
			async sendSteamMessage(options: { msg: string; time: number; finished: boolean }): Promise<boolean> {
				this.messages.push(options);
				return true;
			}

			/**
			 * 切换到液冷循环节点
			 * @returns {Promise<boolean>} 切换结果
			 */
			async switchToLiquidCoolLoopNode(): Promise<boolean> {
				this.currentNode = 'liquidCoolLoopNode';
				return true;
			}

			/**
			 * 切换到液冷循环相变
			 * @returns {Promise<boolean>} 切换结果
			 */
			async switchToLiquidCoolLoopChangePhase(): Promise<boolean> {
				this.currentNode = 'liquidCoolLoopChangePhase';
				return true;
			}

			/**
			 * 切换到液冷循环节点气体
			 * @returns {Promise<boolean>} 切换结果
			 */
			async switchToLiquidCoolLoopNodeGas(): Promise<boolean> {
				this.currentNode = 'liquidCoolLoopNodeGas';
				return true;
			}

			/**
			 * 切换到液冷循环机柜后
			 * @returns {Promise<boolean>} 切换结果
			 */
			async switchToLiquidCoolLoopAfterCabinet(): Promise<boolean> {
				this.currentNode = 'liquidCoolLoopAfterCabinet';
				return true;
			}

			/**
			 * 切换到液冷循环机柜前
			 * @returns {Promise<boolean>} 切换结果
			 */
			async switchToLiquidCoolLoopBeforeCabinet(): Promise<boolean> {
				this.currentNode = 'liquidCoolLoopBeforeCabinet';
				return true;
			}

			/**
			 * 切换到液冷循环冷却回流
			 * @returns {Promise<boolean>} 切换结果
			 */
			async switchToLiquidCoolLoopCoolingReturn(): Promise<boolean> {
				this.currentNode = 'liquidCoolLoopCoolingReturn';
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
			 * 获取当前菜单
			 * @returns {string} 当前菜单
			 */
			getCurrentMenu(): string {
				return this.currentMenu;
			}

			/**
			 * 获取当前节点
			 * @returns {string} 当前节点
			 */
			getCurrentNode(): string {
				return this.currentNode;
			}

			/**
			 * 清空消息
			 */
			clearMessages(): void {
				this.messages = [];
			}
		}

		it('应该检测到 JavaScript 风格的参数语法错误', () => {
			// 包含 JavaScript 风格参数语法的错误代码
			const problematicCode = `
				await instance.switchToMenu('液冷管理'); 
				await instance.sendSteamMessage(msg: "很高兴您问到这个问题。我最大的亮点是：用极致的技术，为您带来极致的商业回报。", time: 10000, finished: true); 
				await instance.switchToLiquidCoolLoopNode(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true); 
				await instance.switchToLiquidCoolLoopChangePhase(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true);
			`;

			// 使用语法修复器检测问题
			const suggestions = syntaxFixer.analyzeInvalidNamedParameters(problematicCode);

			// 验证检测到了无效的命名参数语法错误
			expect(suggestions.length).toBeGreaterThan(0);

			// 验证检测到的是正确的错误类型
			const parameterSuggestions = suggestions.filter((s: any) =>
				s.type === 'FIX_INVALID_NAMED_PARAMETERS'
			);
			expect(parameterSuggestions.length).toBeGreaterThan(0);

			// 验证修复建议包含正确的函数名
			const sendSteamMessageSuggestions = parameterSuggestions.filter((s: any) =>
				s.description.includes('sendSteamMessage')
			);
			expect(sendSteamMessageSuggestions.length).toBeGreaterThan(0);
		});

		it('应该能够修复 JavaScript 风格的参数语法', async () => {
			// 包含错误语法的代码
			const problematicCode = `
				await instance.sendSteamMessage(msg: "测试消息", time: 3000, finished: true);
			`;

			// 使用语法修复器分析和修复
			const suggestions = syntaxFixer.analyzeInvalidNamedParameters(problematicCode);
			expect(suggestions.length).toBeGreaterThan(0);

			// 应用修复
			const fixResult = syntaxFixer.applyFixes(problematicCode, suggestions);
			expect(fixResult.success).toBe(true);
			expect(fixResult.fixedCode).toBeDefined();

			// 验证修复后的代码包含正确的对象字面量语法
			const fixedCode = fixResult.fixedCode!;
			expect(fixedCode).toContain('sendSteamMessage({');
			expect(fixedCode).toContain('msg: "测试消息"');
			expect(fixedCode).toContain('time: 3000');
			expect(fixedCode).toContain('finished: true');
			expect(fixedCode).toContain('})');
		});

		it('应该能够处理用户提供的完整业务场景', async () => {
			// 注册测试实例
			const testInstance = new TestLiquidCoolInstance();
			const invoker = new InstanceInvoker();
			invoker.setInstance(testInstance);

			// 提供 JSDoc 格式的类描述
			const jsdocContent = `
				/**
				 * 切换到指定菜单
				 * @param {string} menuName - 菜单名称
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToMenu(menuName) {}

				/**
				 * 发送蒸汽消息
				 * @param {object} options - 消息选项
				 * @param {string} options.msg - 消息内容
				 * @param {number} options.time - 显示时间（毫秒）
				 * @param {boolean} options.finished - 是否完成
				 * @returns {Promise<boolean>} 发送结果
				 */
				async sendSteamMessage(options) {}

				/**
				 * 切换到液冷循环节点
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToLiquidCoolLoopNode() {}

				/**
				 * 切换到液冷循环相变
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToLiquidCoolLoopChangePhase() {}

				/**
				 * 切换到液冷循环节点气体
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToLiquidCoolLoopNodeGas() {}

				/**
				 * 切换到液冷循环机柜后
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToLiquidCoolLoopAfterCabinet() {}

				/**
				 * 切换到液冷循环机柜前
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToLiquidCoolLoopBeforeCabinet() {}

				/**
				 * 切换到液冷循环冷却回流
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToLiquidCoolLoopCoolingReturn() {}

				/**
				 * 获取所有消息
				 * @returns {Array} 消息列表
				 */
				getMessages() {}

				/**
				 * 获取当前菜单
				 * @returns {string} 当前菜单
				 */
				getCurrentMenu() {}

				/**
				 * 获取当前节点
				 * @returns {string} 当前节点
				 */
				getCurrentNode() {}
			`;

			invoker.updateClassDescription(jsdocContent);
			sandbox.registerInstance('instance', invoker);

			// 先测试直接调用 InstanceInvoker 方法
			console.log('=== 直接测试 InstanceInvoker 方法调用 ===');
			const directMenuResult = invoker.callMethod('getCurrentMenu', '');
			console.log('直接调用 getCurrentMenu 结果:', directMenuResult);

			const directNodeResult = invoker.callMethod('getCurrentNode', '');
			console.log('直接调用 getCurrentNode 结果:', directNodeResult);

			// 用户提供的原始错误代码（包含 JavaScript 风格参数语法）
			const originalProblematicCode = `
				await instance.switchToMenu('液冷管理'); 
				await instance.sendSteamMessage(msg: "很高兴您问到这个问题。我最大的亮点是：用极致的技术，为您带来极致的商业回报。传统数据中心正面临能耗和空间的巨大挑战，而我，就是为了解决这两个问题而生。请允许我向您展示我的'超能力。\\n\\n我极致节能。传统风冷机柜一半的电费都消耗在了风扇和空调上。而我，几乎没有这些损耗。请看我的核心工作原理——高效液冷循环。", time: 10000, finished: true); 
				await instance.switchToLiquidCoolLoopNode(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true); 
				await instance.switchToLiquidCoolLoopChangePhase(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true); 
				await instance.switchToLiquidCoolLoopNodeGas(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true); 
				await instance.switchToLiquidCoolLoopAfterCabinet(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true); 
				await instance.switchToLiquidCoolLoopBeforeCabinet(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true); 
				await instance.switchToLiquidCoolLoopCoolingReturn(); 
				await instance.sendSteamMessage(msg: "", time: 5000, finished: true);
				
				return {
					messages: await instance.getMessages(),
					currentMenu: await instance.getCurrentMenu(),
					currentNode: await instance.getCurrentNode()
				};
			`;

			// 清空之前的消息，确保测试的准确性
			testInstance.clearMessages();
			console.log('清空后的消息数量:', testInstance.getMessages().length);

			// 使用语法修复器分析代码，验证能够检测到无效的命名参数语法
			const suggestions = syntaxFixer.analyzeInvalidNamedParameters(originalProblematicCode);
			console.log('检测到的语法问题数量:', suggestions.length);

			// 执行修复后的代码
			let finalResult: any;
			if (suggestions.length > 0) {
				console.log('检测到的问题类型:', suggestions.map(s => s.type));

				// 应用修复
				const fixResult = syntaxFixer.applyFixes(originalProblematicCode, suggestions);
				expect(fixResult.success).toBe(true);
				expect(fixResult.fixedCode).toBeDefined();

				console.log('修复后的代码片段:', fixResult.fixedCode?.substring(0, 200) + '...');

				console.log('执行修复后的代码...');
				finalResult = await sandbox.executeCode(fixResult.fixedCode!);
			} else {
				console.log('未检测到语法问题，直接执行原始代码...');
				finalResult = await sandbox.executeCode(originalProblematicCode);
			}

			expect(finalResult.executionStatus).toBe('completed');
			expect(finalResult.value).toBeDefined();

			// 验证执行结果
			const result = finalResult.value as {
				messages: Array<{ msg: string; time: number; finished: boolean }>;
				currentMenu: string;
				currentNode: string;
			};

			console.log('最终执行结果:', {
				currentMenu: result.currentMenu,
				currentNode: result.currentNode,
				messageCount: result.messages?.length
			});

			expect(result.currentMenu).toBe('液冷管理');
			expect(result.currentNode).toBe('liquidCoolLoopCoolingReturn');

			// 验证消息数量（原始代码中有 6 次 sendSteamMessage 调用）
			console.log('实际消息数量:', result.messages.length);
			expect(result.messages.length).toBeGreaterThanOrEqual(6); // 至少 6 次 sendSteamMessage 调用

			// 验证第一条消息内容
			expect(result.messages[0].msg).toContain('很高兴您问到这个问题');
			expect(result.messages[0].time).toBe(10000);
			expect(result.messages[0].finished).toBe(true);

			// 验证其他消息
			for (let i = 1; i < result.messages.length; i++) {
				expect(result.messages[i].msg).toBe('');
				expect(result.messages[i].time).toBe(5000);
				expect(result.messages[i].finished).toBe(true);
			}
		});
	});
});
