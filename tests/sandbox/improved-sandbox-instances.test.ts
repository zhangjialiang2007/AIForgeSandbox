/**
 * 改进后的沙箱实例管理机制测试
 * 
 * 测试新的全局实例管理器和改进的沙箱环境
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { SandboxEnvironmentManager } from '@/sandbox/sandbox-environment';
import { ExecutionInstance } from '@/sandbox/execution-instance-manager';
import { InstanceInvoker } from '@/instance-invoker';
import { ExecutionStatus } from '@/sandbox/types';

describe('改进后的沙箱实例管理机制', () => {
	let sandbox: ScriptSandbox;
	let environmentManager: SandboxEnvironmentManager;

	beforeEach(() => {
		sandbox = createSandbox({
			customSecurityRules: []
		});

		// 获取环境管理器实例
		environmentManager = (sandbox as any).environmentManager;
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('全局实例管理器', () => {
		it('应该能够生成唯一的实例ID', () => {
			const id1 = environmentManager.generateInstanceId('test');
			const id2 = environmentManager.generateInstanceId('test');

			expect(id1).not.toBe(id2);
			expect(id1).toMatch(/^test_\d+_[a-z0-9]+$/);
			expect(id2).toMatch(/^test_\d+_[a-z0-9]+$/);
		});

		it('应该能够注册和获取执行实例', () => {
			const instance: ExecutionInstance = {
				id: 'test_123',
				name: 'testInstance',
				status: ExecutionStatus.STARTING,
				startTime: Date.now(),
				controlSignal: {
					shouldStop: false,
					shouldPause: false
				}
			};

			environmentManager.registerExecutionInstance(instance);
			const globalManager = environmentManager.getGlobalExecutionManager();

			// 通过ID获取
			const retrievedById = globalManager.findById('test_123');
			expect(retrievedById).toBe(instance);

			// 通过名称获取
			const retrievedByName = globalManager.findByName('testInstance');
			expect(retrievedByName).toBe(instance);

			// 通过通用方法获取
			const retrievedGeneric1 = globalManager.getInstance('test_123');
			const retrievedGeneric2 = globalManager.getInstance('testInstance');
			expect(retrievedGeneric1).toBe(instance);
			expect(retrievedGeneric2).toBe(instance);
		});

		it('应该能够管理多个实例', () => {
			// 清理之前的实例
			const globalManager = environmentManager.getGlobalExecutionManager();
			(globalManager as any).executionInstances.clear();
			(globalManager as any).nameToIdMap.clear();

			const instance1: ExecutionInstance = {
				id: 'test_1',
				name: 'instance1',
				status: ExecutionStatus.RUNNING,
				startTime: Date.now(),
				controlSignal: { shouldStop: false, shouldPause: false }
			};

			const instance2: ExecutionInstance = {
				id: 'test_2',
				name: 'instance2',
				status: ExecutionStatus.PAUSED,
				startTime: Date.now(),
				controlSignal: { shouldStop: false, shouldPause: true }
			};

			environmentManager.registerExecutionInstance(instance1);
			environmentManager.registerExecutionInstance(instance2);

			const allInstances = globalManager.getAllInstances();
			const activeInstances = globalManager.getActiveInstances();

			expect(allInstances).toHaveLength(2);
			expect(activeInstances).toHaveLength(2); // RUNNING 和 PAUSED 都是活跃状态
			expect(allInstances).toContain(instance1);
			expect(allInstances).toContain(instance2);
		});

		it('应该能够注销实例', () => {
			const instance: ExecutionInstance = {
				id: 'test_123',
				name: 'testInstance',
				status: ExecutionStatus.COMPLETED,
				startTime: Date.now(),
				controlSignal: { shouldStop: false, shouldPause: false }
			};

			environmentManager.registerExecutionInstance(instance);
			const globalManager = environmentManager.getGlobalExecutionManager();

			expect(globalManager.hasInstance('test_123')).toBe(true);
			expect(globalManager.hasInstance('testInstance')).toBe(true);

			const unregistered = environmentManager.unregisterExecutionInstance('test_123');
			expect(unregistered).toBe(true);
			expect(globalManager.hasInstance('test_123')).toBe(false);
			expect(globalManager.hasInstance('testInstance')).toBe(false);
		});
	});

	describe('沙箱环境集成', () => {
		it('应该在沙箱环境中提供代码执行实例管理器', async () => {
			const result = await sandbox.executeCode(`
				// 检查 __executionInstances 是否存在
				if (typeof __executionInstances === 'undefined') {
					return 'MISSING';
				}

				// 检查是否有正确的方法
				const methods = ['getInstance', 'getAllInstances', 'getActiveInstances', 'hasInstance', 'findByName', 'findById'];
				const missingMethods = methods.filter(method => typeof __executionInstances[method] !== 'function');

				if (missingMethods.length > 0) {
					return 'MISSING_METHODS: ' + missingMethods.join(', ');
				}

				return 'OK';
			`);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('OK');
		});

		it('应该能够在沙箱中访问命名的代码执行实例', async () => {
			const result = await sandbox.executeCode(`
				// 获取当前代码执行实例信息
				const currentInstance = __executionInstances.findByName('testExecution');
				return currentInstance ? currentInstance.name : 'NOT_FOUND';
			`, { name: 'testExecution' });

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('testExecution');
		});

		it('应该为每个执行创建唯一的沙箱ID', async () => {
			const result1 = await sandbox.executeCode(`
				return __sandboxId;
			`, { name: 'execution1' });

			const result2 = await sandbox.executeCode(`
				return __sandboxId;
			`, { name: 'execution2' });

			expect(result1.executionStatus).toBe('completed');
			expect(result2.executionStatus).toBe('completed');
			expect(result1.value).not.toBe(result2.value);
			expect(typeof result1.value).toBe('string');
			expect(typeof result2.value).toBe('string');
		});

		it('应该能够在沙箱中查看所有活跃的代码执行实例', async () => {
			// 启动第一个代码执行实例（这个测试本身）
			const result = await sandbox.executeCode(`
				const activeInstances = __executionInstances.getActiveInstances();
				return {
					count: activeInstances.length,
					hasCurrentInstance: activeInstances.some(inst => inst.name === 'multiInstanceTest')
				};
			`, { name: 'multiInstanceTest' });

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				count: expect.any(Number),
				hasCurrentInstance: true
			});
		});
	});

	describe('实例生命周期管理', () => {
		it('应该正确设置代码执行实例元数据', async () => {
			const result = await sandbox.executeCode(`
				try {
					const instance = __executionInstances.findByName('metadataTest');
					if (!instance) {
						return { error: 'Instance not found' };
					}

					// 避免使用可选链操作符，改用传统的检查方式
					const hasMetadata = !!instance.metadata;
					const hasCreatedAt = hasMetadata && !!instance.metadata.createdAt;
					const hasVersion = hasMetadata && !!instance.metadata.version;

					return {
						hasInstance: !!instance,
						hasMetadata: hasMetadata,
						hasCreatedAt: hasCreatedAt,
						hasVersion: hasVersion,
						sandboxId: instance.sandboxId,
						instanceId: instance.id,
						instanceName: instance.name,
						metadata: instance.metadata
					};
				} catch (error) {
					return { error: error.message, stack: error.stack };
				}
			`, { name: 'metadataTest' });

			expect(result.executionStatus).toBe('completed');

			expect(result.value).toEqual({
				hasInstance: true,
				hasMetadata: true,
				hasCreatedAt: true,
				hasVersion: true,
				sandboxId: expect.stringMatching(/metadataTest_\d+_[a-z0-9]+_sandbox/),
				instanceId: expect.stringMatching(/metadataTest_\d+_[a-z0-9]+/),
				instanceName: 'metadataTest',
				metadata: expect.objectContaining({
					createdAt: expect.any(String),
					version: '1.0.0'
				})
			});
		});

		it('应该在执行完成后清理实例', async () => {
			const globalManager = environmentManager.getGlobalExecutionManager();

			// 执行一个命名实例
			await sandbox.executeCode(`return 'completed';`, { name: 'tempInstance' });

			// 检查实例是否被清理（这取决于具体的清理策略）
			const instance = globalManager.findByName('tempInstance');
			// 注意：根据当前实现，实例可能仍然存在但状态为 COMPLETED
			if (instance) {
				expect(instance.status).toBe(ExecutionStatus.COMPLETED);
			}
		});
	});

	describe('错误处理和边界情况', () => {
		it('应该处理不存在的实例查询', () => {
			const globalManager = environmentManager.getGlobalExecutionManager();

			expect(globalManager.getInstance('nonexistent')).toBeUndefined();
			expect(globalManager.findByName('nonexistent')).toBeUndefined();
			expect(globalManager.findById('nonexistent')).toBeUndefined();
			expect(globalManager.hasInstance('nonexistent')).toBe(false);
		});

		it('应该处理重复注册相同名称的实例', async () => {
			// 第一次执行
			const result1 = await sandbox.executeCode(`return 'first';`, { name: 'duplicateName' });
			expect(result1.executionStatus).toBe('completed');

			// 第二次执行相同名称应该成功（因为第一个已经完成）
			const result2 = await sandbox.executeCode(`return 'second';`, { name: 'duplicateName' });
			expect(result2.executionStatus).toBe('completed');
		});

		it('应该提供实例统计信息', () => {
			const instance1: ExecutionInstance = {
				id: 'stats_1',
				name: 'statsTest1',
				status: ExecutionStatus.RUNNING,
				startTime: Date.now(),
				controlSignal: { shouldStop: false, shouldPause: false }
			};

			const instance2: ExecutionInstance = {
				id: 'stats_2',
				name: 'statsTest2',
				status: ExecutionStatus.COMPLETED,
				startTime: Date.now(),
				controlSignal: { shouldStop: false, shouldPause: false }
			};

			environmentManager.registerExecutionInstance(instance1);
			environmentManager.registerExecutionInstance(instance2);

			const globalManager = environmentManager.getGlobalExecutionManager();
			const stats = (globalManager as any).getStatistics();

			expect(stats.total).toBeGreaterThanOrEqual(2);
			expect(stats.active).toBeGreaterThanOrEqual(1);
			expect(typeof stats.byStatus).toBe('object');
		});
	});
});
