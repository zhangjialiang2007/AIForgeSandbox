/**
 * 字符串引号处理问题测试
 * 
 * 测试场景：
 * - 重现用户报告的字符串中包含单引号导致字符串被意外终止的问题
 * - 验证 sandbox 自动修复代码功能对引号问题的处理
 * - 测试将单引号替换为反引号的解决方案
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';
import { StringUtil } from 'ai-forge-core';

describe('字符串引号处理问题测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox({
			customSecurityRules: []
		});
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('StringUtil 字符串修复功能测试', () => {
		it('应该检测到包含嵌套引号的字符串', () => {
			const problematicCode = `
await MySceneBridge.sendStreamMessage('当您问'系统状态如何'时，我不是简单罗列参数，而是综合分析后告诉您：'当前40个刀片液位正常，温度控制精准，第3号刀片负载最高但散热充分，整体运行状态优秀，预计可连续运行72小时无需干预。'', true);
			`;

			// 使用 StringUtil 检测嵌套引号问题
			expect(StringUtil.hasNestedQuoteIssues(problematicCode)).toBe(true);
		});

		it('应该能够修复嵌套引号问题', () => {
			const problematicCode = `const msg = 'Hello 'world' from AI';`;

			// 检测问题
			expect(StringUtil.hasNestedQuoteIssues(problematicCode)).toBe(true);

			// 修复问题
			const fixedCode = StringUtil.fixNestedQuotes(problematicCode);
			expect(fixedCode).toContain('`Hello \'world\' from AI`');

			// 修复后应该没有嵌套引号问题
			expect(StringUtil.hasNestedQuoteIssues(fixedCode)).toBe(false);
		});

		it('应该能够修复用户报告的复杂字符串问题', () => {
			const problematicCode = `
await MySceneBridge.sendStreamMessage('当您问'系统状态如何'时，我不是简单罗列参数，而是综合分析后告诉您：'当前40个刀片液位正常，温度控制精准，第3号刀片负载最高但散热充分，整体运行状态优秀，预计可连续运行72小时无需干预。'', true);
			`;

			// 修复代码
			const fixedCode = StringUtil.fixNestedQuotes(problematicCode);

			// 修复后应该使用模板字符串，保持原始内容不变
			expect(fixedCode).toContain('`当您问\'系统状态如何\'时');
			expect(fixedCode).toContain('告诉您：\'当前40个刀片液位正常');
			expect(fixedCode).toContain('预计可连续运行72小时无需干预。\'`');
		});
	});

	describe('Sandbox 自动修复功能测试', () => {
		it('应该能够自动修复嵌套引号问题并执行代码', async () => {
			// 用户报告的问题代码
			const problematicCode = `
await MySceneBridge.sendStreamMessage('当您问'系统状态如何'时，我不是简单罗列参数，而是综合分析后告诉您：'当前40个刀片液位正常，温度控制精准，第3号刀片负载最高但散热充分，整体运行状态优秀，预计可连续运行72小时无需干预。'', true);
			`;

			// 创建模拟的业务类
			class MockSceneBridge {
				async sendStreamMessage(message: string, flag: boolean): Promise<string> {
					return `Message sent: ${message}, flag: ${flag}`;
				}
			}

			// 注册模拟的 MySceneBridge 实例
			const mockBridge = new InstanceInvoker();
			mockBridge.setInstance(new MockSceneBridge());
			mockBridge.updateClassDescription(`
				/**
				 * 发送流消息
				 * @param {string} message - 消息内容
				 * @param {boolean} flag - 标志位
				 * @returns {Promise<string>} 发送结果
				 */
				async sendStreamMessage(message, flag) {}
			`);
			sandbox.registerInstance('MySceneBridge', mockBridge);

			// sandbox 应该能够自动修复并执行代码
			const result = await sandbox.executeCode(problematicCode, { name: 'quote-fix-test' });

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		});

		it('应该能够自动修复用户报告的嵌套引号问题（保留全角字符）', async () => {
			// 包含全角字符和嵌套引号的问题代码
			const codeWithFullWidthChars = `
await MySceneBridge.switchToMenu('网络管理');
await MySceneBridge.showSwitchPullOut('A06交换机1');
await MySceneBridge.showSwitchPortInfo('01');
await MySceneBridge.sendStreamMessage('传统监控需要运维人员在多个专业界面间切换查看数据。而我作为智能孪生体，可以将分散在不同系统中的8557个传感器数据统一呈现。', false);
await MySceneBridge.sendStreamMessage('当您问'系统状态如何'时，我不是简单罗列参数，而是综合分析后告诉您：'当前40个刀片液位正常，温度控制精准，第3号刀片负载最高但散热充分，整体运行状态优秀，预计可连续运行72小时无需干预。'', true);
			`;

			// 创建模拟的业务类
			class MockSceneBridge {
				async switchToMenu(menu: string): Promise<string> {
					return `Switched to ${menu}`;
				}
				async showSwitchPullOut(switchName: string): Promise<string> {
					return `Showing ${switchName}`;
				}
				async showSwitchPortInfo(port: string): Promise<string> {
					return `Port info for ${port}`;
				}
				async sendStreamMessage(message: string, flag: boolean): Promise<string> {
					return `Message: ${message}, flag: ${flag}`;
				}
			}

			// 注册模拟的 MySceneBridge 实例
			const mockBridge = new InstanceInvoker();
			mockBridge.setInstance(new MockSceneBridge());
			mockBridge.updateClassDescription(`
				/**
				 * 切换到菜单
				 * @param {string} menu - 菜单名称
				 * @returns {Promise<string>} 切换结果
				 */
				async switchToMenu(menu) {}

				/**
				 * 显示交换机拉出
				 * @param {string} switchName - 交换机名称
				 * @returns {Promise<string>} 显示结果
				 */
				async showSwitchPullOut(switchName) {}

				/**
				 * 显示交换机端口信息
				 * @param {string} port - 端口号
				 * @returns {Promise<string>} 端口信息
				 */
				async showSwitchPortInfo(port) {}

				/**
				 * 发送流消息
				 * @param {string} message - 消息内容
				 * @param {boolean} flag - 标志位
				 * @returns {Promise<string>} 发送结果
				 */
				async sendStreamMessage(message, flag) {}
			`);
			sandbox.registerInstance('MySceneBridge', mockBridge);

			// sandbox 应该能够自动修复并执行代码
			const result = await sandbox.executeCode(codeWithFullWidthChars, { name: 'fullwidth-fix-test' });

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		});
	});
});
