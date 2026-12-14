/**
 * 沙箱调试器测试
 * 测试沙箱调试适配器的功能
 * @author AI Assistant
 * @date 2024
 */

import { SandboxDebugger } from '@/sandbox/sandbox-debugger';
import { ExecutionInstance } from '@/sandbox/execution-instance-manager';
import { ExecutionStatus } from '@/sandbox/types';

describe('沙箱调试器测试', () => {
	let sandboxDebugger: SandboxDebugger;

	// 辅助函数：创建测试实例
	const createTestInstance = (id: string, name: string): ExecutionInstance => ({
		id,
		name,
		startTime: Date.now(),
		status: ExecutionStatus.RUNNING,
		controlSignal: {
			shouldStop: false,
			shouldPause: false
		}
	});

	beforeEach(() => {
		sandboxDebugger = new SandboxDebugger({
			enableBreakpoints: true,
			enableVariableTracking: true,
			enableStepExecution: true,
			maxSerializationDepth: 5,
			sessionTimeout: 30000
		});
	});

	afterEach(() => {
		sandboxDebugger.dispose();
	});

	describe('实例管理', () => {
		it('应该能够为执行实例创建调试器', () => {
			const instance = createTestInstance('test_instance_1', 'TestInstance1');
			const code = `
				let x = 10;
				let y = 20;
				let result = x + y;
			`;

			const instanceDebugger = sandboxDebugger.createDebuggerForInstance(instance, code);

			expect(instanceDebugger).toBeDefined();
			expect(sandboxDebugger.getDebugger('TestInstance1')).toBe(instanceDebugger);
			expect(sandboxDebugger.getActiveInstances()).toContain('TestInstance1');
		});

		it('应该能够移除调试器', () => {
			const instance = createTestInstance('test_instance_2', 'TestInstance2');
			const code = `let x = 10;`;

			sandboxDebugger.createDebuggerForInstance(instance, code);
			expect(sandboxDebugger.getActiveInstances()).toContain('TestInstance2');

			const removed = sandboxDebugger.removeDebugger('TestInstance2');
			expect(removed).toBe(true);
			expect(sandboxDebugger.getActiveInstances()).not.toContain('TestInstance2');
			expect(sandboxDebugger.getDebugger('TestInstance2')).toBeUndefined();
		});

		it('应该能够管理多个实例', () => {
			const instance1 = createTestInstance('test_instance_1', 'TestInstance1');
			const instance2 = createTestInstance('test_instance_2', 'TestInstance2');

			const code1 = `let x = 10;`;
			const code2 = `let y = 20;`;

			sandboxDebugger.createDebuggerForInstance(instance1, code1);
			sandboxDebugger.createDebuggerForInstance(instance2, code2);

			expect(sandboxDebugger.getActiveInstances()).toHaveLength(2);
			expect(sandboxDebugger.getActiveInstances()).toContain('TestInstance1');
			expect(sandboxDebugger.getActiveInstances()).toContain('TestInstance2');

			const debugger1 = sandboxDebugger.getDebugger('TestInstance1');
			const debugger2 = sandboxDebugger.getDebugger('TestInstance2');

			expect(debugger1).toBeDefined();
			expect(debugger2).toBeDefined();
			expect(debugger1).not.toBe(debugger2);
		});
	});

	describe('断点管理', () => {
		it('应该能够设置和移除断点', () => {
			const instance = createTestInstance('test_instance_5', 'TestInstance5');
			const code = `
				let x = 10;
				let y = 20;
				let result = x + y;
			`;

			sandboxDebugger.createDebuggerForInstance(instance, code);

			// 设置断点
			const set = sandboxDebugger.setBreakpoint('TestInstance5', 3);
			expect(set).toBe(true);
			expect(sandboxDebugger.getBreakpoints('TestInstance5')).toContain(3);

			// 移除断点
			const removed = sandboxDebugger.removeBreakpoint('TestInstance5', 3);
			expect(removed).toBe(true);
			expect(sandboxDebugger.getBreakpoints('TestInstance5')).not.toContain(3);
		});

		it('应该处理不存在的实例', () => {
			// 尝试为不存在的实例设置断点
			const set = sandboxDebugger.setBreakpoint('NonExistentInstance', 10);
			expect(set).toBe(false);

			const removed = sandboxDebugger.removeBreakpoint('NonExistentInstance', 10);
			expect(removed).toBe(false);

			const breakpoints = sandboxDebugger.getBreakpoints('NonExistentInstance');
			expect(breakpoints).toEqual([]);
		});
	});

	describe('执行控制', () => {
		it('应该能够控制执行流程', () => {
			const instance = createTestInstance('test_instance_6', 'TestInstance6');
			const code = `
				let x = 10;
				let y = 20;
				let result = x + y;
			`;

			sandboxDebugger.createDebuggerForInstance(instance, code);

			expect(sandboxDebugger.stepOver('TestInstance6')).toBe(true);
			expect(sandboxDebugger.stepInto('TestInstance6')).toBe(true);
			expect(sandboxDebugger.stepOut('TestInstance6')).toBe(true);
			expect(sandboxDebugger.continueExecution('TestInstance6')).toBe(true);
		});

		it('应该处理不存在的实例', () => {
			expect(sandboxDebugger.stepOver('NonExistentInstance')).toBe(false);
			expect(sandboxDebugger.stepInto('NonExistentInstance')).toBe(false);
			expect(sandboxDebugger.stepOut('NonExistentInstance')).toBe(false);
			expect(sandboxDebugger.continueExecution('NonExistentInstance')).toBe(false);
		});
	});

	describe('调试状态管理', () => {
		it('应该能够检查调试状态', () => {
			const instance = createTestInstance('test_instance_9', 'TestInstance9');

			expect(sandboxDebugger.isDebugging('TestInstance9')).toBe(false);

			sandboxDebugger.createDebuggerForInstance(instance, 'let x = 10;');
			expect(sandboxDebugger.isDebugging('TestInstance9')).toBe(true);

			sandboxDebugger.removeDebugger('TestInstance9');
			expect(sandboxDebugger.isDebugging('TestInstance9')).toBe(false);
		});
	});

	describe('统计和配置', () => {
		it('应该提供调试统计信息', () => {
			const instance1 = createTestInstance('test_instance_10', 'TestInstance10');
			const instance2 = createTestInstance('test_instance_11', 'TestInstance11');

			sandboxDebugger.createDebuggerForInstance(instance1, 'let x = 10;');
			sandboxDebugger.createDebuggerForInstance(instance2, 'let y = 20;');

			const stats = sandboxDebugger.getDebugStats();
			expect(stats.totalInstances).toBe(2);
			expect(stats.activeInstances).toBe(2);
		});

		it('应该能够更新配置', () => {
			const originalConfig = sandboxDebugger.getConfig();
			expect(originalConfig.enableBreakpoints).toBe(true);

			sandboxDebugger.updateConfig({
				enableBreakpoints: false,
				maxSerializationDepth: 10
			});

			const updatedConfig = sandboxDebugger.getConfig();
			expect(updatedConfig.enableBreakpoints).toBe(false);
			expect(updatedConfig.maxSerializationDepth).toBe(10);
		});
	});

	describe('资源清理', () => {
		it('应该能够清理所有资源', () => {
			const instance1 = createTestInstance('test_instance_13', 'TestInstance13');
			const instance2 = createTestInstance('test_instance_14', 'TestInstance14');

			sandboxDebugger.createDebuggerForInstance(instance1, 'let x = 10;');
			sandboxDebugger.createDebuggerForInstance(instance2, 'let y = 20;');

			expect(sandboxDebugger.getActiveInstances()).toHaveLength(2);

			sandboxDebugger.dispose();

			expect(sandboxDebugger.getActiveInstances()).toHaveLength(0);
			expect(sandboxDebugger.getDebugStats().totalInstances).toBe(0);
		});
	});
});
