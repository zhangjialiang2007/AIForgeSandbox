/**
 * InstanceInvoker 文件元数据解析问题测
 * 测试 getFileMetadata() 方法对复JSDoc 格式的解析能
 */

import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker - 文件元数据解析问题修', () => {
	let wrapper: InstanceInvoker;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
	});

	describe('复杂 JSDoc 格式解析测试', () => {
		it('应该正确解析包含多行描述和多个方法的 JSDoc', () => {
			const complexClassDescription = `
/**
 * @file 曙光项目的场景桥API
 *
 * 本模块提供与 3D 场景交互的统一接口，包括：
 * 1.切换主题菜单接口：switchToMenu
 * 2.液冷管理主题相关的接口：switchToLiquidCool
 * 3.配电管理主题相关的接口：switchToBladeBoxPowerConsumption
 *
 * 全局约定
 * - 目前都是UI方法，均没有参数
 *
 * 适用场景
 * - BPSceneBridge 蓝图节点的调用封
 * - 前端 AI Agent 的工具函数集成
 */

/**
 * 切换主题菜单
 * @param {'综合概览'|'液冷管理'|'配电管理'|'网络管理'} menu 业务主题菜单名称 (必填)
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToMenu(menu)

/**
 *  查看刀片液
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCool()

/**
 * 查看刀片温
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolTemperature()

/**
 * 查看漏氟检
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLeakDetection()

/**
 * 查看电磁阀状
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToValveStatus()

/**
 * 液冷循环展示
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoop()

/**
 * 液冷循环 整体循环
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoopAll()

/**
 * 液冷循环 节点供液
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoopNode()

/**
 * 液冷循环 变相散热
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoopChangePhase()

/**
 * 液冷循环 节点回气
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoopNodeGas()

/**
 * 液冷循环 后舱冷却
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoopAfterCabinet()

/**
 * 液冷循环 前舱冷凝
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoopBeforeCabinet()

/**
 * 液冷循环 冷却回液
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCoolLoopCoolingReturn()

/**
 * 配电管理 刀箱功
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToBladeBoxPowerConsumption()

/**
 * 配电管理 刀片功
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToBladePowerConsumption()

/**
 * 配电管理 节点功
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToNodePowerConsumption()

/**
 * 配电管理，电源状
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToPowerStatus()
`;

			// 更新类描
			wrapper.updateClassDescription(complexClassDescription, { validateInterface: false });

			// 获取文件元数
			const metadata = wrapper.getFileMetadata();

			// 验证文件描述解析（现在支持多行描述）
			const expectedDescription = `曙光项目的场景桥API

本模块提供与 3D 场景交互的统一接口，包括：
1.切换主题菜单接口：switchToMenu
2.液冷管理主题相关的接口：switchToLiquidCool
3.配电管理主题相关的接口：switchToBladeBoxPowerConsumption

全局约定
- 目前都是UI方法，均没有参数

适用场景
- BPSceneBridge 蓝图节点的调用封
- 前端 AI Agent 的工具函数集成`;
			expect(metadata.fileDescription).toBe(expectedDescription);

			// 验证方法数量
			expect(metadata.methodDescriptions.length).toBeGreaterThan(0);

			// 验证特定方法是否被正确解
			const switchToMenuMethod = metadata.methodDescriptions.find(m => m.name === 'switchToMenu');
			expect(switchToMenuMethod).toBeDefined();
			expect(switchToMenuMethod?.description).toBe('切换主题菜单');

			const switchToLiquidCoolMethod = metadata.methodDescriptions.find(m => m.name === 'switchToLiquidCool');
			expect(switchToLiquidCoolMethod).toBeDefined();
			expect(switchToLiquidCoolMethod?.description).toBe('查看刀片液');

			// 验证所有预期的方法都被解析
			const expectedMethods = [
				'switchToMenu',
				'switchToLiquidCool',
				'switchToLiquidCoolTemperature',
				'switchToLeakDetection',
				'switchToValveStatus',
				'switchToLiquidCoolLoop',
				'switchToLiquidCoolLoopAll',
				'switchToLiquidCoolLoopNode',
				'switchToLiquidCoolLoopChangePhase',
				'switchToLiquidCoolLoopNodeGas',
				'switchToLiquidCoolLoopAfterCabinet',
				'switchToLiquidCoolLoopBeforeCabinet',
				'switchToLiquidCoolLoopCoolingReturn',
				'switchToBladeBoxPowerConsumption',
				'switchToBladePowerConsumption',
				'switchToNodePowerConsumption',
				'switchToPowerStatus'
			];

			const actualMethodNames = metadata.methodDescriptions.map(m => m.name);
			for (const expectedMethod of expectedMethods) {
				expect(actualMethodNames).toContain(expectedMethod);
			}

			expect(metadata.methodDescriptions.length).toBe(expectedMethods.length);
		});

		it('应该正确解析带有枚举类型参数的方', () => {
			const classDescriptionWithEnum = `
/**
 * @file 测试枚举参数解析
 */

/**
 * 切换主题菜单
 * @param {'综合概览'|'液冷管理'|'配电管理'|'网络管理'} menu 业务主题菜单名称 (必填)
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToMenu(menu)
`;

			wrapper.updateClassDescription(classDescriptionWithEnum, { validateInterface: false });
			const metadata = wrapper.getFileMetadata();

			expect(metadata.fileDescription).toBe('测试枚举参数解析');

			const switchToMenuMethod = metadata.methodDescriptions.find(m => m.name === 'switchToMenu');
			expect(switchToMenuMethod).toBeDefined();
			expect(switchToMenuMethod?.description).toBe('切换主题菜单');
		});

		it('应该正确处理方法名前的空', () => {
			const classDescriptionWithSpaces = `
/**
 * @file 测试空格处理
 */

/**
 *  查看刀片液
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToLiquidCool()
`;

			wrapper.updateClassDescription(classDescriptionWithSpaces, { validateInterface: false });
			const metadata = wrapper.getFileMetadata();

			expect(metadata.fileDescription).toBe('测试空格处理');

			const method = metadata.methodDescriptions.find(m => m.name === 'switchToLiquidCool');
			expect(method).toBeDefined();
			expect(method?.description).toBe('查看刀片液');
		});
	});
});

