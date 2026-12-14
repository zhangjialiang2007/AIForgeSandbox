/**
 * 基于 AST 的通用代码注入器
 *
 * 提供通用的代码注入功能，支持自定义注入内容和位置。
 * 不包含任何特定环境的代码，通过回调函数提供注入内容。
 * 基于 AST 进行精确的代码注入，避免破坏代码结构。
 *
 * @author AI Forge Team
 * @version 3.0.0
 */

import { ASTNodeType } from 'ai-forge-parser';
import type { ASTNode, ProgramNode } from 'ai-forge-parser';
import {
	DebuggerCodeInjectionResult
} from './types';

/**
 * 注入点信息
 */
interface InjectionPoint {
	position: number;
	code: string;
	type: 'breakpoint' | 'variable' | 'step' | 'custom';
}

/**
 * 注入内容提供器
 */
export interface InjectionContentProvider {
	/** 提供断点检查代码 */
	getBreakpointCode(line: number, isAsync: boolean, context?: string): string;
	/** 提供变量跟踪代码 */
	getVariableTrackingCode(variableName: string, line: number, context?: string): string;
	/** 提供步进执行代码 */
	getStepExecutionCode(line: number, isAsync: boolean, context?: string): string;
	/** 提供自定义注入代码 */
	getCustomCode(context: string, line: number, isAsync: boolean): string;
}

/**
 * 基于 AST 的通用代码注入器类
 */
export class DebugCodeInjector {
	private hookCount = 0;
	private contentProvider: InjectionContentProvider;

	constructor(contentProvider: InjectionContentProvider) {
		this.contentProvider = contentProvider;
	}

	/**
	 * 注入检查点代码 - 主要方法（基于 AST）
	 */
	injectCode(code: string, ast: ProgramNode, context: string = 'default'): DebuggerCodeInjectionResult {
		try {
			this.hookCount = 0;

			// 检查代码是否已经包含注入的钩子，避免重复注入
			if (this.hasExistingHooks(ast, context)) {
				return {
					success: true,
					injectedCode: code,
					hookCount: 0
				};
			}

			// 使用 AST 进行精确注入
			const injectedCode = this.injectWithAST(code, ast, context);

			return {
				success: true,
				injectedCode,
				hookCount: this.hookCount
			};
		} catch (error) {
			return {
				success: false,
				error: error instanceof Error ? error.message : String(error),
				hookCount: 0
			};
		}
	}

	/**
	 * 检查 AST 中是否已经存在钩子调用
	 */
	private hasExistingHooks(ast: ProgramNode, context: string): boolean {
		return this.findExistingHookCalls(ast, context).length > 0;
	}

	/**
	 * 递归查找现有的钩子调用
	 */
	private findExistingHookCalls(node: ASTNode, context: string): ASTNode[] {
		const hookCalls: ASTNode[] = [];

		if (!node) {
			return hookCalls;
		}

		// 检查当前节点是否为钩子调用
		if (this.isHookCall(node, context)) {
			hookCalls.push(node);
		}

		// 递归检查子节点
		this.traverseChildNodes(node, (childNode) => {
			hookCalls.push(...this.findExistingHookCalls(childNode, context));
		});

		return hookCalls;
	}

	/**
	 * 检查节点是否为钩子调用
	 */
	private isHookCall(node: ASTNode, context: string): boolean {
		if (node.type !== ASTNodeType.CALL_EXPRESSION) {
			return false;
		}

		const callee = this.getNodeProperty(node, 'callee');
		if (!this.isASTNode(callee)) {
			return false;
		}

		// 检查是否为标识符调用
		if (callee.type === ASTNodeType.IDENTIFIER) {
			const name = this.getNodeProperty(callee, 'name') as string;
			// 检查是否包含常见的钩子函数名模式
			return Boolean(name && (
				name.includes('checkpoint') ||
				name.includes('hook') ||
				name.includes('debug') ||
				name.includes(context)
			));
		}

		return false;
	}

	/**
	 * 基于 AST 的精确注入
	 */
	private injectWithAST(code: string, ast: ProgramNode, context: string): string {
		const injectionPoints: InjectionPoint[] = [];

		// 遍历 AST 找到注入点，顶层代码默认不在异步上下文中
		// 只有在明确的异步函数或包含await的语句中才被视为异步上下文
		this.findInjectionPoints(ast, injectionPoints, context, false);

		// 按位置从大到小排序，从后往前注入避免位置偏移
		injectionPoints.sort((a, b) => b.position - a.position);

		// 应用注入
		let injectedCode = code;
		for (const point of injectionPoints) {
			injectedCode = injectedCode.slice(0, point.position) + point.code + injectedCode.slice(point.position);
			this.hookCount++;
		}

		return injectedCode;
	}

	/**
	 * 递归遍历 AST 节点，找到合适的注入点 - 保守策略
	 */
	private findInjectionPoints(node: ASTNode, injectionPoints: InjectionPoint[], context: string, isInAsyncContext: boolean): void {
		if (!node) {
			return;
		}

		// 如果是程序节点，处理顶层语句
		if (node.type === ASTNodeType.PROGRAM) {
			const body = this.getNodeProperty(node, 'body');
			if (Array.isArray(body)) {
				for (const stmt of body) {
					if (this.isASTNode(stmt)) {
						// 对于顶层语句，只在包含 await 的表达式语句前注入
						if (stmt.type === ASTNodeType.EXPRESSION_STATEMENT) {
							const expression = this.getNodeProperty(stmt, 'expression');
							if (this.isASTNode(expression) && this.containsDirectAwaitExpression(expression)) {
								// 在 await 表达式前注入检查点
								const checkpointCode = this.contentProvider.getBreakpointCode(1, true, context);
								if (checkpointCode && String(checkpointCode).trim().length > 0) {
									injectionPoints.push({
										position: stmt.start,
										code: `${checkpointCode}\n`,
										type: 'breakpoint'
									});
								}
							}
						}
						// 继续递归处理，顶层在沙箱中算异步上下文（因为被包装在 async function 中）
						this.findInjectionPoints(stmt, injectionPoints, context, true);
					}
				}
			}
			return;
		}

		// 处理循环节点（只在异步上下文中注入）
		switch (node.type) {
			case ASTNodeType.FOR_STATEMENT:
			case ASTNodeType.FOR_IN_STATEMENT:
			case ASTNodeType.FOR_OF_STATEMENT:
			case ASTNodeType.WHILE_STATEMENT:
			case ASTNodeType.DO_WHILE_STATEMENT:
				if (isInAsyncContext) {
					this.injectInLoopBody(node, injectionPoints, context, isInAsyncContext);
				}
				break;

			case ASTNodeType.FUNCTION_DECLARATION:
			case ASTNodeType.FUNCTION_EXPRESSION:
			case ASTNodeType.ARROW_FUNCTION_EXPRESSION:
				// 检查是否为异步函数
				const isAsync = this.getNodeProperty(node, 'async') === true;
				if (isAsync) {
					this.injectInAsyncFunction(node, injectionPoints, context);
				}
				// 递归处理函数体，传递正确的异步上下文
				const functionBody = this.getNodeProperty(node, 'body');
				if (this.isASTNode(functionBody)) {
					this.findInjectionPoints(functionBody, injectionPoints, context, isAsync);
				}
				return; // 避免重复递归

			case ASTNodeType.METHOD_DEFINITION:
				// 检查是否为异步方法
				const value = this.getNodeProperty(node, 'value');
				if (this.isASTNode(value)) {
					const isAsyncMethod = this.getNodeProperty(value, 'async') === true;
					if (isAsyncMethod) {
						this.injectInAsyncMethod(node, injectionPoints, context);
					}
					// 递归处理方法体
					const methodBody = this.getNodeProperty(value, 'body');
					if (this.isASTNode(methodBody)) {
						this.findInjectionPoints(methodBody, injectionPoints, context, isAsyncMethod);
					}
				}
				return; // 避免重复递归
		}

		// 处理循环 - 只在异步上下文中注入
		if (node.type === ASTNodeType.FOR_STATEMENT ||
			node.type === ASTNodeType.FOR_IN_STATEMENT ||
			node.type === ASTNodeType.FOR_OF_STATEMENT ||
			node.type === ASTNodeType.WHILE_STATEMENT ||
			node.type === ASTNodeType.DO_WHILE_STATEMENT) {

			if (isInAsyncContext) {
				this.injectInLoopBody(node, injectionPoints, context, isInAsyncContext);
			}

			// 继续处理循环体
			const body = this.getNodeProperty(node, 'body');
			if (this.isASTNode(body)) {
				this.findInjectionPoints(body, injectionPoints, context, isInAsyncContext);
			}
			return;
		}

		// 处理块语句
		if (node.type === ASTNodeType.BLOCK_STATEMENT) {
			const body = this.getNodeProperty(node, 'body');
			if (Array.isArray(body)) {
				for (const stmt of body) {
					if (this.isASTNode(stmt)) {
						// 在异步上下文中，对包含 await 的表达式语句注入检查点
						if (isInAsyncContext && stmt.type === ASTNodeType.EXPRESSION_STATEMENT) {
							const expression = this.getNodeProperty(stmt, 'expression');
							if (this.isASTNode(expression) && expression.type === ASTNodeType.AWAIT_EXPRESSION) {
								// 这是一个独立的 await 表达式语句，可以安全地在前面注入检查点
								const checkpointCode = this.contentProvider.getBreakpointCode(1, true, context);
								if (checkpointCode && String(checkpointCode).trim().length > 0) {
									// 检查是否已经在这个位置注入过
									const alreadyInjected = injectionPoints.some(point => point.position === stmt.start);
									if (!alreadyInjected) {
										injectionPoints.push({
											position: stmt.start,
											code: `${checkpointCode}\n`,
											type: 'breakpoint'
										});
									}
								}
							}
						}
						this.findInjectionPoints(stmt, injectionPoints, context, isInAsyncContext);
					}
				}
			}
			return;
		}

		// 处理变量声明 - 为 script-debugger 注入调试钩子
		if (node.type === ASTNodeType.VARIABLE_DECLARATION) {
			this.injectInVariableDeclaration(node, injectionPoints, context, isInAsyncContext);
		}

		// 对于其他节点类型，递归处理子节点
		this.traverseChildNodes(node, (childNode) => {
			this.findInjectionPoints(childNode, injectionPoints, context, isInAsyncContext);
		});
	}

	/**
	 * 在变量声明中注入调试钩子（用于通用调试器）
	 */
	/**
	 * 从变量声明节点中提取变量名
	 * @private
	 */
	private extractVariableNames(node: ASTNode): string[] {
		const variableNames: string[] = [];

		// 获取 declarations 属性
		const declarations = this.getNodeProperty(node, 'declarations');
		if (Array.isArray(declarations)) {
			for (const declarator of declarations) {
				if (this.isASTNode(declarator)) {
					const id = this.getNodeProperty(declarator, 'id');
					if (this.isASTNode(id)) {
						const names = this.extractNamesFromPattern(id);
						variableNames.push(...names);
					}
				}
			}
		}

		return variableNames;
	}

	/**
	 * 从模式节点中提取变量名（支持解构）
	 * @private
	 */
	private extractNamesFromPattern(pattern: ASTNode): string[] {
		const names: string[] = [];

		if (pattern.type === ASTNodeType.IDENTIFIER) {
			// 简单标识符：const x = 1
			const name = this.getNodeProperty(pattern, 'name');
			if (typeof name === 'string') {
				names.push(name);
			}
		} else if (pattern.type === ASTNodeType.ARRAY_PATTERN) {
			// 数组解构：const [a, b] = arr
			const elements = this.getNodeProperty(pattern, 'elements');
			if (Array.isArray(elements)) {
				for (const element of elements) {
					if (this.isASTNode(element)) {
						names.push(...this.extractNamesFromPattern(element));
					}
				}
			}
		} else if (pattern.type === ASTNodeType.OBJECT_PATTERN) {
			// 对象解构：const {x, y} = obj；const { a, ...rest } = obj
			const properties = this.getNodeProperty(pattern, 'properties');
			if (Array.isArray(properties)) {
				for (const property of properties) {
					if (this.isASTNode(property)) {
						if (property.type === ASTNodeType.REST_ELEMENT) {
							const arg = this.getNodeProperty(property, 'argument');
							if (this.isASTNode(arg)) {
								names.push(...this.extractNamesFromPattern(arg));
							}
						} else {
							const value = this.getNodeProperty(property, 'value');
							if (this.isASTNode(value)) {
								names.push(...this.extractNamesFromPattern(value));
							}
						}
					}
				}
			}
		} else if (pattern.type === ASTNodeType.ASSIGNMENT_PATTERN) {
			const left = this.getNodeProperty(pattern, 'left');
			if (this.isASTNode(left)) {
				names.push(...this.extractNamesFromPattern(left));
			}
		}

		return names;
	}

	private injectInVariableDeclaration(node: ASTNode, injectionPoints: InjectionPoint[], context: string, isAsync: boolean): void {
		// 在变量声明开始处注入检查点
		const insertPosition = node.start;

		// 检查是否已经在这个位置注入过
		const alreadyInjected = injectionPoints.some(point => point.position === insertPosition);
		if (!alreadyInjected && insertPosition !== undefined) {
			// 提取变量声明中的所有变量名
			const variableNames = this.extractVariableNames(node);

			const parts: string[] = [];

			// 为每个变量生成跟踪代码
			for (const variableName of variableNames) {
				const variableCode = this.contentProvider.getVariableTrackingCode(variableName, 1, context);

				// 如果变量跟踪代码为空，说明是 sandbox 场景，不需要在变量声明处注入断点检查点
				// 只有在 script-debugger 场景下才需要断点检查点
				const isSandboxScenario = !variableCode || String(variableCode).trim().length === 0;

				// 只在非 sandbox 场景下注入断点检查点（只需要注入一次）
				if (!isSandboxScenario && parts.length === 0) {
					const checkpointCode = this.contentProvider.getBreakpointCode(1, isAsync, context);
					if (checkpointCode && String(checkpointCode).trim().length > 0) {
						parts.push(checkpointCode);
					}
				}

				// 总是尝试注入变量跟踪代码（如果有的话）
				if (variableCode && String(variableCode).trim().length > 0) {
					parts.push(variableCode);
				}
			}

			if (parts.length > 0) {
				injectionPoints.push({
					position: insertPosition,
					code: parts.join('\n') + '\n',
					type: 'breakpoint'
				});
			}
		}
	}
	/**
	 * 在循环体中注入检查点
	 */
	private injectInLoopBody(node: ASTNode, injectionPoints: InjectionPoint[], context: string, isAsync: boolean): void {
		const body = this.getNodeProperty(node, 'body');
		if (this.isASTNode(body) && body.type === ASTNodeType.BLOCK_STATEMENT) {
			// 在块语句开始处注入
			const insertPosition = body.start + 1; // 在 { 后面

			// 检查是否已经在这个位置注入过
			const alreadyInjected = injectionPoints.some(point => point.position === insertPosition);
			if (!alreadyInjected) {
				const checkpointCode = this.contentProvider.getBreakpointCode(1, isAsync, context);
				if (checkpointCode && String(checkpointCode).trim().length > 0) {
					injectionPoints.push({
						position: insertPosition,
						code: `\n\t${checkpointCode}\n`,
						type: 'breakpoint'
					});
				}
			}
		}
	}

	/**
	 * 在异步函数中注入检查点
	 */
	private injectInAsyncFunction(node: ASTNode, injectionPoints: InjectionPoint[], context: string): void {
		// 检查是否为异步函数
		if (this.isAsyncFunction(node)) {
			const body = this.getNodeProperty(node, 'body');
			if (this.isASTNode(body) && body.type === ASTNodeType.BLOCK_STATEMENT) {
				// 在函数体开始处注入
				const insertPosition = body.start + 1; // 在 { 后面
				const checkpointCode = this.contentProvider.getBreakpointCode(1, true, context);
				const variableTrackingCode = this.contentProvider.getVariableTrackingCode('async_var', 1, context);
				const parts: string[] = [];
				if (checkpointCode && String(checkpointCode).trim().length > 0) {
					parts.push(checkpointCode);
				}
				if (variableTrackingCode && String(variableTrackingCode).trim().length > 0) {
					parts.push(variableTrackingCode);
				}
				if (parts.length > 0) {
					injectionPoints.push({
						position: insertPosition,
						code: `\n\t${parts.join('\n\t')}\n`,
						type: 'breakpoint'
					});
				}
			}
		}
	}

	/**
	 * 在异步方法中注入检查点
	 */
	private injectInAsyncMethod(node: ASTNode, injectionPoints: InjectionPoint[], context: string): void {
		// 检查方法的函数值是否为异步
		if (this.isAsyncMethod(node)) {
			const value = this.getNodeProperty(node, 'value');
			if (this.isASTNode(value)) {
				const body = this.getNodeProperty(value, 'body');
				if (this.isASTNode(body) && body.type === ASTNodeType.BLOCK_STATEMENT) {
					// 在方法体开始处注入
					const insertPosition = body.start + 1; // 在 { 后面
					const checkpointCode = this.contentProvider.getBreakpointCode(1, true, context);
					if (checkpointCode && String(checkpointCode).trim().length > 0) {
						injectionPoints.push({
							position: insertPosition,
							code: `\n\t${checkpointCode}\n`,
							type: 'breakpoint'
						});
					}
				}
			}
		}
	}

	/**
	 * 检查节点是否为异步函数
	 */
	private isAsyncFunction(node: ASTNode): boolean {
		return Boolean(this.getNodeProperty(node, 'async'));
	}

	/**
	 * 检查节点是否为异步方法
	 */
	private isAsyncMethod(node: ASTNode): boolean {
		const value = this.getNodeProperty(node, 'value');
		return Boolean(this.isASTNode(value) && this.getNodeProperty(value, 'async'));
	}

	/**
	 * 递归遍历子节点
	 */
	private traverseChildNodes(node: ASTNode, callback: (childNode: ASTNode) => void): void {
		// 遍历所有可能的子节点属性
		for (const key in node) {
			const value = this.getNodeProperty(node, key);

			if (Array.isArray(value)) {
				// 如果是数组，遍历每个元素
				for (const item of value) {
					if (this.isASTNode(item)) {
						callback(item);
					}
				}
			} else if (this.isASTNode(value)) {
				// 如果是单个 AST 节点
				callback(value);
			}
		}
	}

	/**
	 * 安全地获取节点属性
	 */
	private getNodeProperty(node: ASTNode, key: string): unknown {
		// 这里访问的是任意 AST 节点属性，为了兼容多种结构，使用更宽松的索引访问类型
		return (node as ASTNode & { [prop: string]: unknown })[key];
	}

	/**
	 * 检查对象是否为 AST 节点
	 */
	private isASTNode(value: unknown): value is ASTNode {
		return value !== null && typeof value === 'object' && 'type' in value;
	}

	/**
	 * 检查节点是否直接包含 await 表达式（只检查直接子节点，避免深度递归）
	 */
	private containsDirectAwaitExpression(node: ASTNode): boolean {
		// 如果当前节点就是 await 表达式
		if (node.type === ASTNodeType.AWAIT_EXPRESSION) {
			return true;
		}

		// 只检查直接子节点，避免在嵌套结构中误判
		for (const key in node) {
			const value = this.getNodeProperty(node, key);

			if (Array.isArray(value)) {
				for (const item of value) {
					if (this.isASTNode(item) && item.type === ASTNodeType.AWAIT_EXPRESSION) {
						return true;
					}
				}
			} else if (this.isASTNode(value) && value.type === ASTNodeType.AWAIT_EXPRESSION) {
				return true;
			}
		}

		return false;
	}

}
