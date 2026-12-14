/**
 * 全局代码执行实例管理器
 * 
 * 负责管理所有沙箱中的代码执行实例，提供统一的访问接口。
 * 注意：这里管理的是代码执行实例（ExecutionInstance），而不是沙箱实例本身。
 * 一个沙箱可以包含多个代码执行实例。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ExecutionStatus } from './types';

// 执行实例信息
export interface ExecutionInstance {
	/** 实例唯一标识符 */
	id: string;
	/** 实例名称 */
	name: string;
	/** 当前状态 */
	status: ExecutionStatus;
	/** 状态回调函数 */
	onStatusChange?: (status: ExecutionStatus, reason?: string) => void;
	/** 开始时间 */
	startTime: number;
	/** 超时时间 */
	timeout?: number;
	/** 控制信号 */
	controlSignal: {
		shouldStop: boolean;
		shouldPause: boolean;
		stopReason?: string;
		pauseReason?: string;
	};
	/** 关联的沙箱环境ID */
	sandboxId?: string;
	/** 实例元数据 */
	metadata?: Record<string, unknown>;
	/** 暂停时间跟踪 */
	pauseTimeTracking?: {
		/** 暂停开始时间 */
		pauseStartTime?: number;
		/** 累计暂停时间 */
		totalPausedTime: number;
	};
}

// 代码执行实例管理器接口
export interface IExecutionInstanceManager {
	/** 获取执行实例 */
	getInstance(nameOrId: string): ExecutionInstance | undefined;
	/** 获取所有执行实例 */
	getAllInstances(): ExecutionInstance[];
	/** 获取活跃的执行实例 */
	getActiveInstances(): ExecutionInstance[];
	/** 检查执行实例是否存在 */
	hasInstance(nameOrId: string): boolean;
	/** 通过名称查找执行实例 */
	findByName(name: string): ExecutionInstance | undefined;
	/** 通过ID查找执行实例 */
	findById(id: string): ExecutionInstance | undefined;
}

/**
 * 代码执行实例管理器
 *
 * 使用单例模式管理所有沙箱中的代码执行实例，提供统一的访问接口。
 * 该管理器负责：
 * - 注册和注销代码执行实例
 * - 提供多种方式查找执行实例（按ID、名称等）
 * - 管理执行实例的生命周期
 * - 提供执行实例的统计信息
 */
export class ExecutionInstanceManager implements IExecutionInstanceManager {
	private static instance: ExecutionInstanceManager;
	private readonly executionInstances: Map<string, ExecutionInstance> = new Map();
	private readonly nameToIdMap: Map<string, string> = new Map();

	private constructor() { }

	/**
	 * 获取执行实例管理器的单例实例
	 */
	static getInstance(): ExecutionInstanceManager {
		if (!ExecutionInstanceManager.instance) {
			ExecutionInstanceManager.instance = new ExecutionInstanceManager();
		}
		return ExecutionInstanceManager.instance;
	}

	/**
	 * 注册代码执行实例
	 * @param instance 要注册的执行实例
	 */
	registerInstance(instance: ExecutionInstance): void {
		this.executionInstances.set(instance.id, instance);
		this.nameToIdMap.set(instance.name, instance.id);
	}

	/**
	 * 注销代码执行实例
	 * @param nameOrId 实例名称或ID
	 * @returns 是否成功注销
	 */
	unregisterInstance(nameOrId: string): boolean {
		const instance = this.getInstance(nameOrId);
		if (!instance) {
			return false;
		}

		this.executionInstances.delete(instance.id);
		this.nameToIdMap.delete(instance.name);
		return true;
	}

	/**
	 * 获取代码执行实例（通过名称或ID）
	 * @param nameOrId 实例名称或ID
	 * @returns 执行实例或undefined
	 */
	getInstance(nameOrId: string): ExecutionInstance | undefined {
		// 首先尝试作为ID查找
		const instance = this.executionInstances.get(nameOrId);
		if (instance) {
			return instance;
		}

		// 然后尝试作为名称查找
		const id = this.nameToIdMap.get(nameOrId);
		if (id) {
			return this.executionInstances.get(id);
		}

		return undefined;
	}

	/**
	 * 获取所有代码执行实例
	 * @returns 所有执行实例的数组
	 */
	getAllInstances(): ExecutionInstance[] {
		return Array.from(this.executionInstances.values());
	}

	/**
	 * 获取活跃的代码执行实例
	 * @returns 活跃执行实例的数组
	 */
	getActiveInstances(): ExecutionInstance[] {
		return this.getAllInstances().filter(instance =>
			this.isInstanceActive(instance.status)
		);
	}

	/**
	 * 检查代码执行实例是否存在
	 * @param nameOrId 实例名称或ID
	 * @returns 是否存在
	 */
	hasInstance(nameOrId: string): boolean {
		return this.getInstance(nameOrId) !== undefined;
	}

	/**
	 * 通过名称查找代码执行实例
	 * @param name 实例名称
	 * @returns 执行实例或undefined
	 */
	findByName(name: string): ExecutionInstance | undefined {
		const id = this.nameToIdMap.get(name);
		return id ? this.executionInstances.get(id) : undefined;
	}

	/**
	 * 通过ID查找代码执行实例
	 * @param id 实例ID
	 * @returns 执行实例或undefined
	 */
	findById(id: string): ExecutionInstance | undefined {
		return this.executionInstances.get(id);
	}

	/**
	 * 更新代码执行实例状态
	 * @param nameOrId 实例名称或ID
	 * @param status 新状态
	 * @returns 是否成功更新
	 */
	updateInstanceStatus(nameOrId: string, status: ExecutionStatus): boolean {
		const instance = this.getInstance(nameOrId);
		if (!instance) {
			return false;
		}

		instance.status = status;
		return true;
	}

	/**
	 * 清理已完成的代码执行实例
	 */
	cleanupCompletedInstances(): void {
		for (const [id, instance] of this.executionInstances.entries()) {
			if (!this.isInstanceActive(instance.status)) {
				this.executionInstances.delete(id);
				this.nameToIdMap.delete(instance.name);
			}
		}
	}

	/**
	 * 检查代码执行实例是否处于活跃状态
	 * @param status 实例状态
	 * @returns 是否活跃
	 */
	private isInstanceActive(status: ExecutionStatus): boolean {
		return status === ExecutionStatus.STARTING ||
			status === ExecutionStatus.RUNNING ||
			status === ExecutionStatus.PAUSED;
	}

	/**
	 * 获取代码执行实例的统计信息
	 * @returns 统计信息对象
	 */
	getStatistics(): {
		total: number;
		active: number;
		byStatus: Record<string, number>;
	} {
		const instances = this.getAllInstances();
		const byStatus: Record<string, number> = {};

		instances.forEach(instance => {
			const status = instance.status.toString();
			byStatus[status] = (byStatus[status] || 0) + 1;
		});

		return {
			total: instances.length,
			active: this.getActiveInstances().length,
			byStatus
		};
	}

	/**
	 * 重置管理器状态（主要用于测试）
	 * 清除所有注册的执行实例
	 */
	reset(): void {
		this.executionInstances.clear();
		this.nameToIdMap.clear();
	}
}
