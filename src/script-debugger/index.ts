/**
 * 脚本调试器模块桶式导出
 * 
 * 导出脚本调试系统的所有公共接口、类型和实现，
 * 提供统一的模块入口点。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

// ================================
// 类型定义导出
// ================================

export type {
	// 核心接口
	DebugEventCallback,

	// 代码信息类型
	CodeInfo,
	FunctionInfo,
	DebuggerVariableInfo,

	// 序列化相关类型
	SerializedProperty,
	SerializationOptions,
	ObjectReferenceMap,
	VariableScope,

	// 调试注入相关类型
	DebuggerCodeInjectionResult,

	// 断点和位置相关类型
	BreakpointLocation,
	BreakpointInfo,

	// 执行上下文相关类型
	DebuggerExecutionContext,
	CallStackFrame,

	// 执行结果相关类型
	ExecutionResult,
	DebugError,

	// 配置相关类型
	DebuggerConfig
} from './types';

// ================================
// 枚举导出
// ================================

export {
	DebuggerState,
	StepType
} from './types';

// ================================
// 实现类导出
// ================================

// 数据序列化器
export { Serializer } from './serializer';

// 断点管理器
export { BreakpointManager } from './breakpoint-manager';

// 事件发射器
export { DebugEventEmitter, DebugEventType } from './event-emitter';

// 执行控制器
export { ExecutionController } from './execution-controller';

// 代码注入器
export { DebugCodeInjector } from './code-injector';

// 主调试服务
export { ScriptDebugger } from './script-debugger';

// ================================
// 工具函数导出
// ================================

// 创建调试器实例的工厂函数
export { createDebugger } from './script-debugger';

// 默认配置
export { DEFAULT_DEBUGGER_CONFIG } from './script-debugger';

// ================================
// 临时导出（开发阶段）
// ================================

// 在开发阶段，我们先导出类型定义
// 随着实现的完成，将逐步启用上述注释的导出
