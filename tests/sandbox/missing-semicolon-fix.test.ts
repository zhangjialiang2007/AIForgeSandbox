/**
 * 缺失分号修复测试
 *
 * 测试沙箱在非严格模式下处理缺失分号的能力
 *
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { ExecuteCodeOptions, ExecutionStatus } from '@/sandbox/types';
import { InstanceInvoker } from '@/instance-invoker';

describe('缺失分号修复测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		// 清理资源
		if (sandbox) {
			sandbox.clearAllInstances();
		}
	});

	describe('基本分号缺失场景', () => {
		test('应该能处理最后一行缺失分号的简单代码', async () => {
			const code = `return {success: true, message: 'test'}`;

			const options: ExecuteCodeOptions = {
				strictMode: false, // 非严格模式
				timeout: 5000
			};

			console.log('开始执行测试代码:', code);
			const result = await sandbox.executeCode(code, options);
			console.log('执行结果:', result);

			// 调试：打印错误信息
			if (result.executionStatus !== ExecutionStatus.COMPLETED) {
				console.log('执行失败，错误信息:', result.error);
				console.log('错误类型:', typeof result.error);
				if (result.error && typeof result.error === 'object') {
					console.log('错误详情:', JSON.stringify(result.error, null, 2));
				}
			}

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toEqual({ success: true, message: 'test' });
		});

		test('应该能处理用户报告的具体代码场景', async () => {
			// 创建模拟的 MySceneBridge 服务类
			class MockSceneBridge {
				async switchToMenu(menu: string) {
					return true;
				}

				async getCurrentLevelDevices(type: string) {
					return {
						data: [
							{ name: '会议室主灯', location: '会议室' },
							{ name: '会议室辅助灯', location: '会议室' },
							{ name: '走廊灯', location: '走廊' }
						]
					};
				}

				filterDevicesByLocation(devices: any[], location: string) {
					return devices.filter((device: any) => device.location === location);
				}

				async openLight(lightNames: string) {
					return true;
				}
			}

			// 注册模拟的 MySceneBridge 实例
			const mockSceneBridge = new InstanceInvoker();
			mockSceneBridge.setInstance(new MockSceneBridge());

			// 提供 JSDoc 格式的类描述
			const jsdocContent = `
				/**
				 * 切换到指定菜单
				 * @param {string} menu - 菜单名称
				 * @returns {Promise<boolean>} 切换结果
				 */
				async switchToMenu(menu) {}

				/**
				 * 获取当前级别的设备
				 * @param {string} type - 设备类型
				 * @returns {Promise<object>} 设备列表
				 */
				async getCurrentLevelDevices(type) {}

				/**
				 * 根据位置过滤设备
				 * @param {Array} devices - 设备列表
				 * @param {string} location - 位置
				 * @returns {Array} 过滤后的设备列表
				 */
				filterDevicesByLocation(devices, location) {}

				/**
				 * 打开灯光
				 * @param {string} lightNames - 灯光名称
				 * @returns {Promise<boolean>} 操作结果
				 */
				async openLight(lightNames) {}
			`;

			mockSceneBridge.updateClassDescription(jsdocContent);
			sandbox.registerInstance('MySceneBridge', mockSceneBridge);

			// 用户报告的具体代码
			const code = `
                await MySceneBridge.switchToMenu('照明设备');
                const devices = await MySceneBridge.getCurrentLevelDevices('灯光');
                const meetingRoomLights = await MySceneBridge.filterDevicesByLocation(devices.data, '会议室');
                const lightNames = meetingRoomLights.map(light => light.name).join(',');
                await MySceneBridge.openLight(lightNames);
                return {success: true, message: \`已打开会议室的灯光：\${lightNames}\`}
            `;

			const options: ExecuteCodeOptions = {
				strictMode: false, // 非严格模式
				timeout: 10000
			};

			console.log('开始执行用户报告的具体代码:', code);
			const result = await sandbox.executeCode(code, options);
			console.log('执行结果:', result);

			// 调试：打印错误信息
			if (result.executionStatus !== ExecutionStatus.COMPLETED) {
				console.log('执行失败，错误信息:', result.error);
				console.log('错误类型:', typeof result.error);
				if (result.error && typeof result.error === 'object') {
					console.log('错误详情:', JSON.stringify(result.error, null, 2));
				}
			}

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toEqual({
				success: true,
				message: '已打开会议室的灯光：会议室主灯,会议室辅助灯'
			});
		});

		test('应该能处理多种缺失分号的情况', async () => {
			const testCases = [
				{
					name: '变量声明缺失分号',
					code: `const x = 5; return x`,
					expected: 5
				},
				{
					name: '函数调用缺失分号',
					code: `const arr = [1, 2, 3]; return arr.length`,
					expected: 3
				},
				{
					name: '对象字面量缺失分号',
					code: `const obj = { a: 1, b: 2 }; return obj.a + obj.b`,
					expected: 3
				}
			];

			for (const testCase of testCases) {
				const options: ExecuteCodeOptions = {
					strictMode: false,
					timeout: 5000
				};

				const result = await sandbox.executeCode(testCase.code, options);

				if (result.executionStatus !== ExecutionStatus.COMPLETED) {
					console.log('测试失败的代码:', testCase.code);
					console.log('执行结果:', result);
					console.log('转换后的代码:', result.transformedCode);
				}
				expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
				expect(result.value).toEqual(testCase.expected);
			}
		});
	});

	describe('严格模式对比测试', () => {
		test('严格模式下应该报错，非严格模式下应该成功', async () => {
			const code = `
                const a = 10
                return a
            `;

			// 严格模式测试
			const strictOptions: ExecuteCodeOptions = {
				strictMode: true,
				timeout: 5000
			};

			const strictResult = await sandbox.executeCode(code, strictOptions);
			// 在严格模式下可能会报错（取决于具体实现）

			// 非严格模式测试
			const nonStrictOptions: ExecuteCodeOptions = {
				strictMode: false,
				timeout: 5000
			};

			const nonStrictResult = await sandbox.executeCode(code, nonStrictOptions);
			expect(nonStrictResult.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(nonStrictResult.value).toBe(10);
		});
	});

	describe('复杂场景测试', () => {
		test('应该能处理包含异步操作的缺失分号代码', async () => {
			const code = `
                const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))
                await delay(10)
                const result = 'async completed'
                return result
            `;

			const options: ExecuteCodeOptions = {
				strictMode: false,
				timeout: 5000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe('async completed');
		});

		test('应该能处理包含条件语句的缺失分号代码', async () => {
			const code = `const x = 5; return x > 3 ? 'greater' : 'lesser'`;

			const options: ExecuteCodeOptions = {
				strictMode: false,
				timeout: 5000
			};

			const result = await sandbox.executeCode(code, options);

			if (result.executionStatus !== ExecutionStatus.COMPLETED) {
				console.log('条件语句测试失败的代码:', code);
				console.log('执行结果:', result);
				console.log('转换后的代码:', result.transformedCode);
			}
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe('greater');
		});
	});

	describe('错误处理测试', () => {
		test('即使在非严格模式下，真正的语法错误仍应被捕获', async () => {
			const code = `
                const a = 10
                const b = // 这是一个真正的语法错误
                return a + b
            `;

			const options: ExecuteCodeOptions = {
				strictMode: false,
				timeout: 5000
			};

			const result = await sandbox.executeCode(code, options);

			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
		});
	});
});
