/**
 * 沙箱工具函数
 * 
 * 提供沙箱执行相关的工具函数，包括：
 * - AST 分析工具
 * - 代码包装工具
 * - 执行结果创建
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import type { ProgramNode } from 'ai-forge-parser';

/**
 * 沙箱工具类
 */
export class SandboxUtil {
	/**
	 * 判断变量名是否可安全作为 `new Function(...params)` 的形参名：
	 * - 必须是合法标识符
	 * - 不能是 JS 保留关键字（例如 default）
	 */
	static isSafeFunctionParamName(name: string): boolean {
		if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) {
			return false;
		}
		return !SandboxUtil.isReservedWord(name);
	}

	/**
	 * 过滤沙箱对象条目，得到可用于 Function 构造器的参数名与对应值。
	 * 返回的 entries/params/values 始终一一对应，避免参数错位。
	 */
	static buildSafeFunctionParamsFromSandbox(sandbox: Record<string, unknown>): {
		entries: Array<[string, unknown]>;
		params: string[];
		values: unknown[];
		sandbox: Record<string, unknown>;
	} {
		const entries = Object.entries(sandbox).filter(([k]) =>
			SandboxUtil.isSafeFunctionParamName(k)
		);
		return {
			entries,
			params: entries.map(([k]) => k),
			values: entries.map(([, v]) => v),
			sandbox: Object.fromEntries(entries)
		};
	}

	/**
	 * 检查 AST 是否包含 await 表达式或其他异步操作
	 */
	static containsAsyncOperations(ast: ProgramNode): boolean {
		return SandboxUtil.hasAwaitInNode(ast);
	}

	/**
	 * 递归检查节点是否包含 await 表达式
	 */
	static hasAwaitInNode(node: unknown): boolean {
		if (!node || typeof node !== 'object') {
			return false;
		}

		const nodeObj = node as Record<string, unknown>;

		// 检查当前节点是否是 await 表达式
		if (nodeObj.type === 'AwaitExpression') {
			return true;
		}

		// 递归检查所有子节点
		for (const key in nodeObj) {
			if (this.isMetadataField(key)) {
				continue; // 跳过元数据字段
			}

			const value = nodeObj[key];
			if (this.hasAwaitInNodeValue(value)) {
				return true;
			}
		}

		return false;
	}

	/**
	 * 包装代码以便执行
	 * 完全不自动添加 return 语句，保持 JavaScript 原生行为
	 */
	static wrapCodeForExecution(code: string, checkpointFunction?: string): string {
		const trimmedCode = code.trim();

		// 如果有检查点函数，添加到代码前面
		if (checkpointFunction) {
			return checkpointFunction + '\n' + trimmedCode;
		}

		// 直接返回原始代码，不做任何修改，保持 JavaScript 原生行为
		return trimmedCode;
	}

	/**
	 * 格式化错误消息
	 */
	static formatErrorMessage(error: unknown): string {
		// 更好的错误消息处理
		let errorMessage: string;
		if (error instanceof Error) {
			errorMessage = error.message || 'Unknown error';
		} else if (typeof error === 'string') {
			errorMessage = error;
		} else if (error && typeof error === 'object') {
			// 尝试从对象中提取错误信息
			if ('message' in error) {
				errorMessage = String(error.message);
			} else if ('toString' in error && typeof error.toString === 'function') {
				errorMessage = error.toString();
			} else {
				errorMessage = JSON.stringify(error);
			}
		} else {
			errorMessage = String(error);
		}

		return `Execution error: ${errorMessage}`;
	}

	/**
	 * 解析错误调用栈
	 * 简单提取调用栈信息，保留用户代码相关的调用栈
	 */
	static parseCallStack(error: Error): string[] {
		if (!error.stack) {
			return [];
		}

		const stackLines = error.stack.split('\n');
		const callStack: string[] = [];

		for (const line of stackLines) {
			const trimmedLine = line.trim();

			// 跳过错误消息行
			if (trimmedLine === error.message || trimmedLine.startsWith('Error:')) {
				continue;
			}

			// 保留调用栈信息
			if (trimmedLine.startsWith('at ')) {
				// 跳过 Node.js 内部调用栈
				if (trimmedLine.includes('node:internal') ||
					trimmedLine.includes('processTicksAndRejections')) {
					continue;
				}

				callStack.push(trimmedLine);
			}
		}

		return callStack;
	}



	/**
	 * 验证代码安全性（基础检查）
	 */
	static validateCodeSafety(code: string): { safe: boolean; issues: string[] } {
		return SandboxUtil.performSecurityCheck(code, SandboxUtil.getDangerousPatterns());
	}

	/**
	 * 获取危险模式列表
	 */
	private static getDangerousPatterns(): Array<{ pattern: RegExp; description: string }> {
		return [
			{ pattern: /\bprocess\b/, description: 'Process object access' },
			{ pattern: /\brequire\b/, description: 'Require function call' },
			{ pattern: /\bimport\b/, description: 'Import statement' },
			{ pattern: /\beval\b/, description: 'Eval function call' },
			{ pattern: /\bFunction\b/, description: 'Function constructor' },
			{ pattern: /\b__dirname\b/, description: 'Directory name access' },
			{ pattern: /\b__filename\b/, description: 'Filename access' },
			{ pattern: /\bglobal\b/, description: 'Global object access' },
			{ pattern: /\bwindow\b/, description: 'Window object access' },
			{ pattern: /\bdocument\b/, description: 'Document object access' },
			{ pattern: /\bsetTimeout\b/, description: 'SetTimeout function' },
			{ pattern: /\bsetInterval\b/, description: 'SetInterval function' },
			{ pattern: /\bfunction\b/, description: 'Function declaration' },
			{ pattern: /\bclass\b/, description: 'Class declaration' },
			{ pattern: /\bnew\b/, description: 'New operator' },
			{ pattern: /\bwith\b/, description: 'With statement' },
			{ pattern: /\bdebugger\b/, description: 'Debugger statement' }
		];
	}

	/**
	 * 执行安全检查
	 */
	private static performSecurityCheck(
		code: string,
		patterns: Array<{ pattern: RegExp; description: string }>
	): { safe: boolean; issues: string[] } {
		const issues: string[] = [];

		for (const { pattern, description } of patterns) {
			if (pattern.test(code)) {
				issues.push(`Potentially dangerous pattern detected: ${description}`);
			}
		}

		// 检查原型操作
		if (code.includes('__proto__') || code.includes('prototype')) {
			issues.push('Prototype manipulation detected');
		}

		return {
			safe: issues.length === 0,
			issues
		};
	}

	/**
	 * 计算代码复杂度（简单指标）
	 */
	static calculateCodeComplexity(code: string): {
		lines: number;
		characters: number;
		functions: number;
		loops: number;
		conditions: number;
	} {
		const lines = code.split('\n').length;
		const characters = code.length;

		// 简单的模式匹配来估算复杂度
		const functionMatches = code.match(/\bfunction\b|\=\>/g) || [];
		const loopMatches = code.match(/\b(for|while|do)\b/g) || [];
		const conditionMatches = code.match(/\b(if|switch|case)\b/g) || [];

		return {
			lines,
			characters,
			functions: functionMatches.length,
			loops: loopMatches.length,
			conditions: conditionMatches.length
		};
	}

	/**
	 * 提取代码中的依赖项
	 */
	static extractDependencies(code: string): string[] {
		const dependencies: string[] = [];

		// 提取 require 调用
		const requireMatches = code.match(/require\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g) || [];
		for (const match of requireMatches) {
			const moduleMatch = match.match(/['"`]([^'"`]+)['"`]/);
			if (moduleMatch) {
				dependencies.push(moduleMatch[1]);
			}
		}

		// 提取 import 语句
		const importMatches = code.match(/import\s+.*?\s+from\s+['"`]([^'"`]+)['"`]/g) || [];
		for (const match of importMatches) {
			const moduleMatch = match.match(/from\s+['"`]([^'"`]+)['"`]/);
			if (moduleMatch) {
				dependencies.push(moduleMatch[1]);
			}
		}

		return [...new Set(dependencies)]; // 去重
	}

	/**
	 * 估算代码执行时间（基于复杂度）
	 */
	static estimateExecutionTime(code: string): number {
		const complexity = SandboxUtil.calculateCodeComplexity(code);

		// 简单的时间估算公式（毫秒）
		let estimatedTime = 1; // 基础时间

		estimatedTime += complexity.lines * 0.1;
		estimatedTime += complexity.functions * 2;
		estimatedTime += complexity.loops * 5;
		estimatedTime += complexity.conditions * 1;

		return Math.max(1, Math.round(estimatedTime));
	}

	/**
	 * 清理代码（移除注释和多余空白）
	 */
	static cleanCode(code: string): string {
		return code
			.replace(/\/\/.*$/gm, '') // 移除单行注释
			.replace(/\/\*[\s\S]*?\*\//g, '') // 移除多行注释
			.replace(/^\s*\n/gm, '') // 移除空行
			.trim();
	}

	/**
	 * 检查是否为元数据字段
	 * @param key - 字段名
	 * @returns 是否为元数据字段
	 * @private
	 */
	private static isMetadataField(key: string): boolean {
		return key === 'type' || key === 'range' || key === 'loc';
	}

	/**
	 * 检查节点值是否包含 await 表达式
	 * @param value - 节点值
	 * @returns 是否包含 await 表达式
	 * @private
	 */
	private static hasAwaitInNodeValue(value: unknown): boolean {
		if (Array.isArray(value)) {
			// 检查数组中的每个元素
			return value.some(item => SandboxUtil.hasAwaitInNode(item));
		}

		return SandboxUtil.hasAwaitInNode(value);
	}

	private static isReservedWord(name: string): boolean {
		// 统一在此维护，避免各处重复
		const reserved = new Set([
			'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do',
			'else', 'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof',
			'new', 'return', 'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while',
			'with', 'yield', 'let', 'static', 'enum', 'await', 'implements', 'package', 'protected',
			'interface', 'private', 'public'
		]);
		return reserved.has(name);
	}
}
