/**
 * 断点管理器
 * 
 * 负责管理调试器中的断点，包括断点的设置、移除、查询、
 * 条件断点、命中计数等功能。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	BreakpointInfo
} from './types';

/**
 * 断点管理器类
 * 
 * 提供完整的断点管理功能，支持条件断点、命中计数等高级特性。
 */
export class BreakpointManager {
	private breakpoints: Map<string, BreakpointInfo>;
	private lineToBreakpointId: Map<number, string>;
	private nextBreakpointId: number;

	constructor() {
		this.breakpoints = new Map();
		this.lineToBreakpointId = new Map();
		this.nextBreakpointId = 1;
	}

	/**
	 * 设置断点
	 */
	setBreakpoint(line: number, condition?: string): string {
		// 检查该行是否已有断点
		const existingId = this.lineToBreakpointId.get(line);
		if (existingId) {
			// 更新现有断点
			const existing = this.breakpoints.get(existingId);
			if (existing) {
				existing.condition = condition;
				existing.enabled = true;
				return existingId;
			}
		}

		// 创建新断点
		const breakpointId = `bp_${this.nextBreakpointId++}`;
		const breakpoint: BreakpointInfo = {
			id: breakpointId,
			location: { line },
			enabled: true,
			condition,
			hitCount: 0
		};

		this.breakpoints.set(breakpointId, breakpoint);
		this.lineToBreakpointId.set(line, breakpointId);

		return breakpointId;
	}

	/**
	 * 移除断点
	 */
	removeBreakpoint(line: number): boolean {
		const breakpointId = this.lineToBreakpointId.get(line);
		if (!breakpointId) {
			return false;
		}

		this.breakpoints.delete(breakpointId);
		this.lineToBreakpointId.delete(line);
		return true;
	}

	/**
	 * 根据ID移除断点
	 */
	removeBreakpointById(breakpointId: string): boolean {
		const breakpoint = this.breakpoints.get(breakpointId);
		if (!breakpoint) {
			return false;
		}

		this.breakpoints.delete(breakpointId);
		this.lineToBreakpointId.delete(breakpoint.location.line);
		return true;
	}

	/**
	 * 清空所有断点
	 */
	clearAllBreakpoints(): void {
		this.breakpoints.clear();
		this.lineToBreakpointId.clear();
	}

	/**
	 * 获取所有断点行号
	 */
	getBreakpoints(): number[] {
		return Array.from(this.lineToBreakpointId.keys()).sort((a, b) => a - b);
	}

	/**
	 * 获取所有断点信息
	 */
	getAllBreakpointInfo(): BreakpointInfo[] {
		return Array.from(this.breakpoints.values()).sort((a, b) => a.location.line - b.location.line);
	}

	/**
	 * 获取指定行的断点信息
	 */
	getBreakpointInfo(line: number): BreakpointInfo | undefined {
		const breakpointId = this.lineToBreakpointId.get(line);
		return breakpointId ? this.breakpoints.get(breakpointId) : undefined;
	}

	/**
	 * 根据ID获取断点信息
	 */
	getBreakpointInfoById(breakpointId: string): BreakpointInfo | undefined {
		return this.breakpoints.get(breakpointId);
	}

	/**
	 * 检查指定行是否有断点
	 */
	hasBreakpoint(line: number): boolean {
		return this.lineToBreakpointId.has(line);
	}

	/**
	 * 检查指定行的断点是否启用
	 */
	isBreakpointEnabled(line: number): boolean {
		const breakpoint = this.getBreakpointInfo(line);
		return breakpoint ? breakpoint.enabled : false;
	}

	/**
	 * 启用断点
	 */
	enableBreakpoint(line: number): boolean {
		const breakpoint = this.getBreakpointInfo(line);
		if (breakpoint) {
			breakpoint.enabled = true;
			return true;
		}
		return false;
	}

	/**
	 * 禁用断点
	 */
	disableBreakpoint(line: number): boolean {
		const breakpoint = this.getBreakpointInfo(line);
		if (breakpoint) {
			breakpoint.enabled = false;
			return true;
		}
		return false;
	}

	/**
	 * 切换断点启用状态
	 */
	toggleBreakpoint(line: number): boolean {
		const breakpoint = this.getBreakpointInfo(line);
		if (breakpoint) {
			breakpoint.enabled = !breakpoint.enabled;
			return breakpoint.enabled;
		}
		return false;
	}

	/**
	 * 设置断点条件
	 */
	setBreakpointCondition(line: number, condition?: string): boolean {
		const breakpoint = this.getBreakpointInfo(line);
		if (breakpoint) {
			breakpoint.condition = condition;
			return true;
		}
		return false;
	}

	/**
	 * 获取断点条件
	 */
	getBreakpointCondition(line: number): string | undefined {
		const breakpoint = this.getBreakpointInfo(line);
		return breakpoint?.condition;
	}

	/**
	 * 检查断点是否应该触发
	 */
	shouldBreakAt(line: number, context?: Record<string, unknown>): boolean {
		const breakpoint = this.getBreakpointInfo(line);
		if (!breakpoint || !breakpoint.enabled) {
			return false;
		}

		// 增加命中计数
		breakpoint.hitCount++;

		// 检查条件断点
		if (breakpoint.condition && context) {
			try {
				return this.evaluateCondition(breakpoint.condition, context);
			} catch (error) {
				console.warn(`Breakpoint condition evaluation failed: ${error instanceof Error ? error.message : String(error)}`);
				// 条件评估失败时，默认触发断点
				return true;
			}
		}

		return true;
	}

	/**
	 * 获取断点命中次数
	 */
	getBreakpointHitCount(line: number): number {
		const breakpoint = this.getBreakpointInfo(line);
		return breakpoint ? breakpoint.hitCount : 0;
	}

	/**
	 * 重置断点命中次数
	 */
	resetBreakpointHitCount(line: number): boolean {
		const breakpoint = this.getBreakpointInfo(line);
		if (breakpoint) {
			breakpoint.hitCount = 0;
			return true;
		}
		return false;
	}

	/**
	 * 重置所有断点命中次数
	 */
	resetAllHitCounts(): void {
		for (const breakpoint of this.breakpoints.values()) {
			breakpoint.hitCount = 0;
		}
	}

	/**
	 * 获取断点统计信息
	 */
	getBreakpointStats(): {
		total: number;
		enabled: number;
		disabled: number;
		withConditions: number;
	} {
		const breakpoints = Array.from(this.breakpoints.values());
		return {
			total: breakpoints.length,
			enabled: breakpoints.filter(bp => bp.enabled).length,
			disabled: breakpoints.filter(bp => !bp.enabled).length,
			withConditions: breakpoints.filter(bp => bp.condition).length
		};
	}

	/**
	 * 导出断点配置
	 */
	exportBreakpoints(): BreakpointInfo[] {
		return Array.from(this.breakpoints.values()).map(bp => ({ ...bp }));
	}

	/**
	 * 导入断点配置
	 */
	importBreakpoints(breakpoints: BreakpointInfo[]): void {
		this.clearAllBreakpoints();

		for (const bp of breakpoints) {
			const breakpointId = `bp_${this.nextBreakpointId++}`;
			const breakpoint: BreakpointInfo = {
				...bp,
				id: breakpointId,
				hitCount: 0 // 重置命中次数
			};

			this.breakpoints.set(breakpointId, breakpoint);
			this.lineToBreakpointId.set(breakpoint.location.line, breakpointId);
		}
	}

	/**
	 * 评估断点条件
	 */
	private evaluateCondition(condition: string, context: Record<string, unknown>): boolean {
		try {
			// 创建一个安全的评估环境
			const contextKeys = Object.keys(context);
			const contextValues = Object.values(context);

			// 使用 Function 构造器创建条件评估函数
			const evaluator = new Function(...contextKeys, `return !!(${condition});`);
			return evaluator(...contextValues);
		} catch (error) {
			// 条件评估失败，记录错误并返回 true（触发断点以便调试）
			console.error(`Failed to evaluate breakpoint condition "${condition}":`, error);
			return true;
		}
	}
}
