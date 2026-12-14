/**
 * 调试事件发射器
 * 
 * 负责管理调试过程中的事件发射和监听，支持断点命中、
 * 步进完成、执行完成、错误等各种调试事件。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import {
  DebugEventCallback,
  BreakpointLocation,
  DebuggerExecutionContext,
  ExecutionResult,
  DebugError,
  SerializedProperty
} from './types';

/**
 * 事件类型枚举
 */
export enum DebugEventType {
  BREAKPOINT_HIT = 'breakpoint_hit',
  STEP_COMPLETE = 'step_complete',
  EXECUTION_COMPLETE = 'execution_complete',
  ERROR = 'error',
  VARIABLE_CHANGED = 'variable_changed',
  SESSION_STARTED = 'session_started',
  SESSION_STOPPED = 'session_stopped',
  PAUSE_REQUESTED = 'pause_requested',
  RESUME_REQUESTED = 'resume_requested'
}

/**
 * 事件监听器类型
 */
type EventListener = (...args: unknown[]) => void;

/**
 * 调试事件发射器类
 * 
 * 提供类型安全的事件发射和监听机制，支持调试器的各种事件。
 */
export class DebugEventEmitter {
  private listeners: Map<DebugEventType, Set<EventListener>>;
  private callback: DebugEventCallback | null;
  private isActive: boolean;

  constructor() {
    this.listeners = new Map();
    this.callback = null;
    this.isActive = false;
  }

  /**
   * 设置调试事件回调
   */
  setCallback(callback: DebugEventCallback): void {
    this.callback = callback;
    this.isActive = true;
  }

  /**
   * 移除调试事件回调
   */
  removeCallback(): void {
    this.callback = null;
    this.isActive = false;
  }

  /**
   * 检查是否有活跃的回调
   */
  hasActiveCallback(): boolean {
    return this.isActive && this.callback !== null;
  }

  /**
   * 添加事件监听器
   */
  on(eventType: DebugEventType, listener: EventListener): void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)!.add(listener);
  }

  /**
   * 移除事件监听器
   */
  off(eventType: DebugEventType, listener: EventListener): void {
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.listeners.delete(eventType);
      }
    }
  }

  /**
   * 移除所有事件监听器
   */
  removeAllListeners(eventType?: DebugEventType): void {
    if (eventType) {
      this.listeners.delete(eventType);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * 发射断点命中事件
   */
  emitBreakpointHit(location: BreakpointLocation, context: DebuggerExecutionContext): void {
    this.emit(DebugEventType.BREAKPOINT_HIT, location, context);
    
    if (this.callback) {
      try {
        this.callback.onBreakpointHit(location, context);
      } catch (error) {
        console.error('Error in breakpoint hit callback:', error);
      }
    }
  }

  /**
   * 发射步进完成事件
   */
  emitStepComplete(location: BreakpointLocation, context: DebuggerExecutionContext): void {
    this.emit(DebugEventType.STEP_COMPLETE, location, context);
    
    if (this.callback) {
      try {
        this.callback.onStepComplete(location, context);
      } catch (error) {
        console.error('Error in step complete callback:', error);
      }
    }
  }

  /**
   * 发射执行完成事件
   */
  emitExecutionComplete(result: ExecutionResult): void {
    this.emit(DebugEventType.EXECUTION_COMPLETE, result);
    
    if (this.callback) {
      try {
        this.callback.onExecutionComplete(result);
      } catch (error) {
        console.error('Error in execution complete callback:', error);
      }
    }
  }

  /**
   * 发射错误事件
   */
  emitError(error: DebugError): void {
    this.emit(DebugEventType.ERROR, error);
    
    if (this.callback) {
      try {
        this.callback.onError(error);
      } catch (callbackError) {
        console.error('Error in error callback:', callbackError);
      }
    }
  }

  /**
   * 发射变量变化事件
   */
  emitVariableChanged(variableName: string, newValue: SerializedProperty, line: number): void {
    this.emit(DebugEventType.VARIABLE_CHANGED, variableName, newValue, line);
    
    if (this.callback) {
      try {
        this.callback.onVariableChanged(variableName, newValue, line);
      } catch (error) {
        console.error('Error in variable changed callback:', error);
      }
    }
  }

  /**
   * 发射会话开始事件
   */
  emitSessionStarted(): void {
    this.emit(DebugEventType.SESSION_STARTED);
  }

  /**
   * 发射会话停止事件
   */
  emitSessionStopped(): void {
    this.emit(DebugEventType.SESSION_STOPPED);
  }

  /**
   * 发射暂停请求事件
   */
  emitPauseRequested(): void {
    this.emit(DebugEventType.PAUSE_REQUESTED);
  }

  /**
   * 发射恢复请求事件
   */
  emitResumeRequested(): void {
    this.emit(DebugEventType.RESUME_REQUESTED);
  }

  /**
   * 通用事件发射方法
   */
  private emit(eventType: DebugEventType, ...args: unknown[]): void {
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      for (const listener of listeners) {
        try {
          listener(...args);
        } catch (error) {
          console.error(`Error in event listener for ${eventType}:`, error);
        }
      }
    }
  }

  /**
   * 获取事件监听器数量
   */
  getListenerCount(eventType?: DebugEventType): number {
    if (eventType) {
      const listeners = this.listeners.get(eventType);
      return listeners ? listeners.size : 0;
    } else {
      let total = 0;
      for (const listeners of this.listeners.values()) {
        total += listeners.size;
      }
      return total;
    }
  }

  /**
   * 获取所有事件类型
   */
  getEventTypes(): DebugEventType[] {
    return Array.from(this.listeners.keys());
  }

  /**
   * 检查是否有指定事件的监听器
   */
  hasListeners(eventType: DebugEventType): boolean {
    const listeners = this.listeners.get(eventType);
    return listeners ? listeners.size > 0 : false;
  }

  /**
   * 清理所有资源
   */
  dispose(): void {
    this.removeAllListeners();
    this.removeCallback();
  }

  /**
   * 创建事件快照（用于调试）
   */
  createEventSnapshot(): {
    hasCallback: boolean;
    isActive: boolean;
    listenerCounts: Record<string, number>;
    totalListeners: number;
  } {
    const listenerCounts: Record<string, number> = {};
    for (const [eventType, listeners] of this.listeners.entries()) {
      listenerCounts[eventType] = listeners.size;
    }

    return {
      hasCallback: this.callback !== null,
      isActive: this.isActive,
      listenerCounts,
      totalListeners: this.getListenerCount()
    };
  }
}
