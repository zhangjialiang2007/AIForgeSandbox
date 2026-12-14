/**
 * 沙箱代码注入适配器
 *
 * 负责在 JavaScript 代码的关键执行点注入检查点代码，
 * 以支持 pause/stop 控制功能。现在作为调用 script-debugger 模块的适配器。
 *
 * @author AI Forge Team
 * @version 3.0.0
 */

import type { ProgramNode } from 'ai-forge-parser';
import { DebugCodeInjector, InjectionContentProvider } from '@/script-debugger/code-injector';

/**
 * 代码注入结果
 */
export interface SandboxCodeInjectionResult {
	/** 注入是否成功 */
	success: boolean;
	/** 注入后的代码 */
	injectedCode?: string;
	/** 错误信息 */
	error?: string;
	/** 注入的检查点数量 */
	checkpointCount: number;
}

/**
 * 沙箱代码注入适配器类
 *
 * 作为调用 script-debugger 模块的适配器，
 * 将原有的检查点注入功能委托给新的调试器模块。
 */
export class CodeInjector {
	private debugInjector: DebugCodeInjector;

	constructor() {
		// 创建沙箱特定的内容提供器
		const sandboxContentProvider: InjectionContentProvider = {
			getBreakpointCode: (_line: number, isAsync: boolean, context?: string) => {
				const instanceName = context || 'sandbox';
				const comment =
					'// Breakpoint checkpoint - inserted before await expressions, at loop starts, and at async function starts';
				// 只在异步上下文中生成checkpoint，同步的不生成
				return isAsync ? `${comment}\nawait __sandbox_checkpoint__('${instanceName}');` : '';
			},
			getVariableTrackingCode: (_variableName: string, _line: number, _context?: string) => {
				// 变量跟踪不生成checkpoint
				return '';
			},
			getStepExecutionCode: (_line: number, isAsync: boolean, context?: string) => {
				const instanceName = context || 'sandbox';
				const comment =
					'// Step execution checkpoint - inserted at loop starts and async function starts';
				// 只在异步上下文中生成checkpoint，同步的不生成
				return isAsync ? `${comment}\nawait __sandbox_checkpoint__('${instanceName}');` : '';
			},
			getCustomCode: (context: string, _line: number, isAsync: boolean) => {
				const comment =
					'// Custom checkpoint - inserted at loop starts and async function starts';
				// 只在异步上下文中生成checkpoint，同步的不生成
				return isAsync ? `${comment}\nawait __sandbox_checkpoint__('${context}');` : '';
			}
		};

		// 创建调试代码注入器实例
		this.debugInjector = new DebugCodeInjector(sandboxContentProvider);
	}

	/**
	 * 注入检查点代码
	 */
	injectCheckpoints(code: string, instanceName: string, ast: ProgramNode): SandboxCodeInjectionResult {
		try {
			// 使用新的调试器模块的 AST 方法
			const result = this.debugInjector.injectCode(code, ast, instanceName);

			return {
				success: result.success,
				injectedCode: result.injectedCode,
				error: result.error,
				checkpointCount: result.hookCount // 映射 hookCount 到 checkpointCount
			};
		} catch (error) {
			console.warn('Code injection failed:', error);
			return {
				success: false,
				error: error instanceof Error ? error.message : String(error),
				checkpointCount: 0
			};
		}
	}
}
