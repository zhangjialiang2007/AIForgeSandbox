/**
 * 执行控制器
 * 
 * 负责控制代码的执行流程，包括继续执行、步进、步入、步出等操作。
 * 与断点管理器和事件发射器协同工作，提供完整的调试控制功能。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
	DebuggerState,
	StepType,
	BreakpointLocation,
	CallStackFrame
} from './types';

/**
 * 执行状态
 */
interface ExecutionState {
	/** 当前调试器状态 */
	state: DebuggerState;
	/** 当前位置 */
	currentLocation?: BreakpointLocation;
	/** 当前调用栈深度 */
	callStackDepth: number;
	/** 步进类型 */
	stepType?: StepType;
	/** 步进起始调用栈深度 */
	stepStartDepth?: number;
	/** 是否等待步进完成 */
	waitingForStep: boolean;
	/** 暂停原因 */
	pauseReason?: string;
}

/**
 * 执行控制器类
 * 
 * 管理代码执行的控制逻辑，处理各种调试命令。
 */
export class ExecutionController {
	private executionState: ExecutionState;
	private executionPromise: Promise<void> | null;
	private executionResolve: (() => void) | null;
	private sessionTimeout: ReturnType<typeof setTimeout> | null;
	private readonly sessionTimeoutMs: number;

	constructor(sessionTimeoutMs = 30 * 60 * 1000) { // 默认30分钟超时
		this.sessionTimeoutMs = sessionTimeoutMs;
		this.executionState = {
			state: DebuggerState.UNINITIALIZED,
			callStackDepth: 0,
			waitingForStep: false
		};
		this.executionPromise = null;
		this.executionResolve = null;
		this.sessionTimeout = null;
	}

	/**
	 * 初始化执行控制器
	 */
	initialize(): void {
		this.executionState.state = DebuggerState.INITIALIZED;
		this.startSessionTimeout();
	}

	/**
	 * 开始执行
	 */
	startExecution(): void {
		if (this.executionState.state === DebuggerState.INITIALIZED ||
			this.executionState.state === DebuggerState.PAUSED) {
			this.executionState.state = DebuggerState.RUNNING;
			this.executionState.waitingForStep = false;
			this.resumeExecution();
		}
	}

	/**
	 * 暂停执行
	 */
	pauseExecution(reason?: string): void {
		if (this.executionState.state === DebuggerState.RUNNING) {
			this.executionState.state = DebuggerState.PAUSED;
			this.executionState.pauseReason = reason;
			this.pauseExecutionInternal();
		}
	}

	/**
	 * 停止执行
	 */
	stopExecution(): void {
		this.executionState.state = DebuggerState.STOPPED;
		this.executionState.waitingForStep = false;
		this.clearSessionTimeout();
		this.resumeExecution();
	}

	/**
	 * 继续执行
	 */
	continueExecution(): void {
		if (this.executionState.state === DebuggerState.PAUSED) {
			this.executionState.state = DebuggerState.RUNNING;
			this.executionState.stepType = StepType.CONTINUE;
			this.executionState.waitingForStep = false;
			this.resumeExecution();
		}
	}

	/**
	 * 步过（Step Over）
	 */
	stepOver(): void {
		if (this.executionState.state === DebuggerState.PAUSED) {
			this.executionState.state = DebuggerState.RUNNING;
			this.executionState.stepType = StepType.STEP_OVER;
			this.executionState.stepStartDepth = this.executionState.callStackDepth;
			this.executionState.waitingForStep = true;
			this.resumeExecution();
		}
	}

	/**
	 * 步入（Step Into）
	 */
	stepInto(): void {
		if (this.executionState.state === DebuggerState.PAUSED) {
			this.executionState.state = DebuggerState.RUNNING;
			this.executionState.stepType = StepType.STEP_INTO;
			this.executionState.stepStartDepth = this.executionState.callStackDepth;
			this.executionState.waitingForStep = true;
			this.resumeExecution();
		}
	}

	/**
	 * 步出（Step Out）
	 */
	stepOut(): void {
		if (this.executionState.state === DebuggerState.PAUSED) {
			this.executionState.state = DebuggerState.RUNNING;
			this.executionState.stepType = StepType.STEP_OUT;
			this.executionState.stepStartDepth = this.executionState.callStackDepth;
			this.executionState.waitingForStep = true;
			this.resumeExecution();
		}
	}

	/**
	 * 检查是否应该在指定位置暂停
	 */
	shouldPauseAt(location: BreakpointLocation, callStack: CallStackFrame[]): boolean {
		// 更新当前位置和调用栈深度
		this.executionState.currentLocation = location;
		this.executionState.callStackDepth = callStack.length;

		// 如果已停止，不暂停
		if (this.executionState.state === DebuggerState.STOPPED) {
			return false;
		}

		// 如果正在等待步进完成
		if (this.executionState.waitingForStep && this.executionState.stepType) {
			return this.shouldPauseForStep(location, callStack);
		}

		// 默认不暂停（断点检查由断点管理器处理）
		return false;
	}

	/**
	 * 处理断点命中
	 */
	handleBreakpointHit(location: BreakpointLocation): void {
		this.executionState.state = DebuggerState.PAUSED;
		this.executionState.currentLocation = location;
		this.executionState.pauseReason = 'Breakpoint hit';
		this.executionState.waitingForStep = false;
	}

	/**
	 * 处理步进完成
	 */
	handleStepComplete(location: BreakpointLocation): void {
		this.executionState.state = DebuggerState.PAUSED;
		this.executionState.currentLocation = location;
		this.executionState.pauseReason = 'Step complete';
		this.executionState.waitingForStep = false;
		this.executionState.stepType = undefined;
		this.executionState.stepStartDepth = undefined;
	}

	/**
	 * 处理执行错误
	 */
	handleExecutionError(error: Error): void {
		this.executionState.state = DebuggerState.ERROR;
		this.executionState.pauseReason = `Error: ${error.message}`;
		this.executionState.waitingForStep = false;
		this.clearSessionTimeout();
	}

	/**
	 * 等待执行暂停
	 */
	async waitForPause(): Promise<void> {
		if (this.executionState.state !== DebuggerState.RUNNING) {
			return;
		}

		return new Promise<void>((resolve) => {
			this.executionPromise = new Promise<void>((execResolve) => {
				this.executionResolve = execResolve;
			});

			this.executionPromise.then(() => {
				resolve();
			});
		});
	}

	/**
	 * 获取当前执行状态
	 */
	getExecutionState(): Readonly<ExecutionState> {
		return { ...this.executionState };
	}

	/**
	 * 获取当前调试器状态
	 */
	getDebuggerState(): DebuggerState {
		return this.executionState.state;
	}

	/**
	 * 检查是否正在调试
	 */
	isDebugging(): boolean {
		return this.executionState.state !== DebuggerState.UNINITIALIZED &&
			this.executionState.state !== DebuggerState.STOPPED;
	}

	/**
	 * 检查是否已暂停
	 */
	isPaused(): boolean {
		return this.executionState.state === DebuggerState.PAUSED;
	}

	/**
	 * 检查是否正在运行
	 */
	isRunning(): boolean {
		return this.executionState.state === DebuggerState.RUNNING;
	}

	/**
	 * 清理资源
	 */
	dispose(): void {
		this.stopExecution();
		this.clearSessionTimeout();
	}

	/**
	 * 检查步进是否应该暂停
	 */
	private shouldPauseForStep(location: BreakpointLocation, callStack: CallStackFrame[]): boolean {
		const currentDepth = callStack.length;
		const startDepth = this.executionState.stepStartDepth || 0;

		switch (this.executionState.stepType) {
			case StepType.STEP_OVER:
				// 步过：在相同或更浅的调用栈深度暂停
				return currentDepth <= startDepth;

			case StepType.STEP_INTO:
				// 步入：在任何位置暂停（包括更深的调用栈）
				return true;

			case StepType.STEP_OUT:
				// 步出：在更浅的调用栈深度暂停
				return currentDepth < startDepth;

			default:
				return false;
		}
	}

	/**
	 * 恢复执行
	 */
	private resumeExecution(): void {
		if (this.executionResolve) {
			this.executionResolve();
			this.executionResolve = null;
			this.executionPromise = null;
		}
	}

	/**
	 * 暂停执行（内部方法）
	 */
	private pauseExecutionInternal(): void {
		// 暂停逻辑由 waitForPause 方法处理
		// 这里主要是状态更新
	}

	/**
	 * 开始会话超时
	 */
	private startSessionTimeout(): void {
		this.clearSessionTimeout();
		this.sessionTimeout = setTimeout(() => {
			console.warn('Debug session timeout reached, stopping execution');
			this.stopExecution();
		}, this.sessionTimeoutMs);
	}

	/**
	 * 清除会话超时
	 */
	private clearSessionTimeout(): void {
		if (this.sessionTimeout) {
			clearTimeout(this.sessionTimeout);
			this.sessionTimeout = null;
		}
	}
}
