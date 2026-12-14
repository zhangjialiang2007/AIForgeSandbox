/**
 * 执行实例管理器
 * 
 * 负责管理命名执行实例的生命周期，包括：
 * - 实例注册和重名检查
 * - 状态管理和回调
 * - 执行控制（stop/pause/resume）
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	ExecutionStatus,
	ExecutionInstanceError
} from './types';
import type { ExecutionInstance } from './execution-instance-manager';

// 重新导出 ExecutionInstance 接口，保持向后兼容
export type { ExecutionInstance } from './execution-instance-manager';

/**
 * 执行实例管理器
 */
export class ExecutionManager {
	/** 命名执行实例管理器 */
	private readonly namedExecutions: Map<string, ExecutionInstance>;

	constructor() {
		this.namedExecutions = new Map();
	}

	/**
	 * 注册命名执行实例
	 */
	registerInstance(name: string, instance: ExecutionInstance): void {
		// 检查是否已存在同名且正在运行的实例
		const existingInstance = this.namedExecutions.get(name);
		if (existingInstance && this.isInstanceActive(existingInstance.status)) {
			throw new ExecutionInstanceError(
				`Execution instance '${name}' already exists and is running`
			);
		}

		// 注册新实例
		this.namedExecutions.set(name, instance);
	}

	/**
	 * 获取执行实例
	 */
	getInstance(name: string): ExecutionInstance | undefined {
		return this.namedExecutions.get(name);
	}

	/**
	 * 清理已完成的实例
	 */
	cleanupInstance(name: string): void {
		const instance = this.namedExecutions.get(name);
		if (instance && !this.isInstanceActive(instance.status)) {
			this.namedExecutions.delete(name);
		}
	}

	/**
	 * 停止指定名称的执行实例
	 */
	async stop(name: string, reason?: string): Promise<boolean> {
		const instance = this.namedExecutions.get(name);
		if (!instance || !this.isInstanceActive(instance.status)) {
			console.warn(`Execution instance '${name}' not found or not active`);
			return false;
		}

		// 设置停止信号
		instance.controlSignal.shouldStop = true;
		instance.controlSignal.stopReason = reason || 'Execution stopped';

		// 如果实例正在暂停，也需要清除暂停状态以便停止信号能够生效
		if (instance.status === ExecutionStatus.PAUSED) {
			instance.controlSignal.shouldPause = false;
		}

		this.updateInstanceStatus(instance, ExecutionStatus.STOPPING, reason);

		// 给一些时间让检查点响应停止信号
		await new Promise(resolve => setTimeout(resolve, 10));

		this.updateInstanceStatus(instance, ExecutionStatus.STOPPED, reason);
		return true;
	}

	/**
	 * 暂停指定名称的执行实例
	 */
	async pause(name: string, reason?: string): Promise<boolean> {
		const instance = this.namedExecutions.get(name);
		if (!instance || instance.status !== ExecutionStatus.RUNNING) {
			console.warn(`Execution instance '${name}' not found or not running`);
			return false;
		}

		// 设置暂停信号
		instance.controlSignal.shouldPause = true;
		instance.controlSignal.pauseReason = reason || 'Execution paused';

		this.updateInstanceStatus(instance, ExecutionStatus.PAUSING, reason);

		// 给一些时间让检查点响应暂停信号
		await new Promise(resolve => setTimeout(resolve, 10));

		this.updateInstanceStatus(instance, ExecutionStatus.PAUSED, reason);
		return true;
	}

	/**
	 * 恢复指定名称的执行实例
	 */
	async resume(name: string, reason?: string): Promise<boolean> {
		const instance = this.namedExecutions.get(name);
		if (!instance || instance.status !== ExecutionStatus.PAUSED) {
			console.warn(`Execution instance '${name}' not found or not paused`);
			return false;
		}

		// 清除暂停信号
		instance.controlSignal.shouldPause = false;
		instance.controlSignal.pauseReason = undefined;

		this.updateInstanceStatus(instance, ExecutionStatus.RESUMING, reason);

		// 给一些时间让检查点响应恢复信号
		await new Promise(resolve => setTimeout(resolve, 10));

		this.updateInstanceStatus(instance, ExecutionStatus.RUNNING, reason);
		return true;
	}

	/**
	 * 检查实例是否处于活跃状态
	 */
	private isInstanceActive(status: ExecutionStatus): boolean {
		return status === ExecutionStatus.STARTING ||
			status === ExecutionStatus.RUNNING ||
			status === ExecutionStatus.PAUSED;
	}

	/**
	 * 触发状态变化回调
	 */
	private triggerStatusChange(instance: ExecutionInstance, status: ExecutionStatus, reason?: string): void {
		try {
			if (instance.onStatusChange) {
				instance.onStatusChange(status, reason);
			}
		} catch (error) {
			console.error('Error in status change callback:', error);
		}
	}

	/**
	 * 更新实例状态
	 */
	updateInstanceStatus(instance: ExecutionInstance, status: ExecutionStatus, reason?: string): void {
		const previousStatus = instance.status;
		instance.status = status;

		// 跟踪暂停时间
		this.updatePauseTimeTracking(instance, previousStatus, status);

		this.triggerStatusChange(instance, status, reason);
	}

	/**
	 * 更新暂停时间跟踪
	 */
	private updatePauseTimeTracking(instance: ExecutionInstance, previousStatus: ExecutionStatus, newStatus: ExecutionStatus): void {
		// 初始化暂停时间跟踪
		if (!instance.pauseTimeTracking) {
			instance.pauseTimeTracking = {
				totalPausedTime: 0
			};
		}

		const currentTime = performance.now();

		// 从运行状态进入暂停状态
		if (previousStatus === ExecutionStatus.RUNNING && newStatus === ExecutionStatus.PAUSED) {
			instance.pauseTimeTracking.pauseStartTime = currentTime;
		} else if (previousStatus === ExecutionStatus.PAUSED && newStatus === ExecutionStatus.RUNNING) {
			// 从暂停状态恢复到运行状态
			if (instance.pauseTimeTracking.pauseStartTime !== undefined) {
				const pauseDuration = currentTime - instance.pauseTimeTracking.pauseStartTime;
				instance.pauseTimeTracking.totalPausedTime += pauseDuration;
				instance.pauseTimeTracking.pauseStartTime = undefined;
			}
		}
	}

	/**
	 * 获取所有活跃实例
	 */
	getActiveInstances(): ExecutionInstance[] {
		return Array.from(this.namedExecutions.values())
			.filter(instance => this.isInstanceActive(instance.status));
	}

	/**
	 * 获取所有实例
	 */
	getAllInstances(): ExecutionInstance[] {
		return Array.from(this.namedExecutions.values());
	}

	/**
	 * 清理所有已完成的实例
	 */
	cleanupAllCompletedInstances(): void {
		for (const [name, instance] of this.namedExecutions.entries()) {
			if (!this.isInstanceActive(instance.status)) {
				this.namedExecutions.delete(name);
			}
		}
	}

	/**
	 * 强制停止所有活跃实例
	 */
	async stopAllActiveInstances(reason?: string): Promise<void> {
		const activeInstances = this.getActiveInstances();
		const stopPromises = activeInstances.map(instance =>
			this.stop(instance.name, reason || 'Force stop all instances')
		);
		await Promise.all(stopPromises);
	}

	/**
	 * 获取实例统计信息
	 */
	getStatistics(): {
		total: number;
		active: number;
		completed: number;
		failed: number;
		byStatus: Record<ExecutionStatus, number>;
	} {
		const instances = this.getAllInstances();
		const byStatus: Record<ExecutionStatus, number> = {} as Record<ExecutionStatus, number>;

		// 初始化状态计数
		Object.values(ExecutionStatus).forEach(status => {
			byStatus[status] = 0;
		});

		// 统计各状态的实例数量
		instances.forEach(instance => {
			byStatus[instance.status]++;
		});

		return {
			total: instances.length,
			active: this.getActiveInstances().length,
			completed: byStatus[ExecutionStatus.COMPLETED] || 0,
			failed: byStatus[ExecutionStatus.ERROR] || 0,
			byStatus
		};
	}
}
