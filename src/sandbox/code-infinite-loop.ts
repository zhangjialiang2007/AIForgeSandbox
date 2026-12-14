/**
 * 无限循环静态检测
 *
 * 在严格模式下检测 AST 中的无界循环（如 while(true)、for(;;)、do...while(true)），
 * 通过回调上报，供 CodeCompiler 汇总为编译错误。
 *
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ASTNodeType } from 'ai-forge-parser';
import type {
	ASTNode,
	DoWhileStatementNode,
	ExpressionNode,
	ForStatementNode,
	LiteralNode,
	ProgramNode,
	WhileStatementNode
} from 'ai-forge-parser';

/**
 * 发现无限循环时的回调，由调用方负责写入 errors 等
 */
export type InfiniteLoopCallback = (node: ASTNode, identifier: string) => void;

/**
 * 判断条件是否在静态分析下“恒为真”（用于识别无限循环）
 * 当前只对 while / do-while 的字面量 true 进行判断。
 */
export function isAlwaysTrueCondition(test: ExpressionNode | undefined): boolean {
	if (!test || test.type !== ASTNodeType.LITERAL) {
		return false;
	}
	const value = (test as LiteralNode).value;
	// 仅将字面量 true 视为“恒真”；像 while(1) 这类情况交给调用方结合循环体再判断
	return value === true;
}

/**
 * 粗略判断循环体中是否存在“显式退出”的可能：
 * - BreakStatement / ReturnStatement / ThrowStatement
 *
 * 为保持实现简单，这里不做严格控制流分析：
 * - 只要循环体子树中出现上述语句之一，即认为“存在退出可能”，不再视为必然死循环。
 */
function hasPossibleExit(body: ASTNode): boolean {
	let found = false;

	function walk(node: ASTNode | null | undefined): void {
		if (!node || found) {
			return;
		}
		const t = node.type;
		if (
			t === ASTNodeType.BREAK_STATEMENT ||
			t === ASTNodeType.RETURN_STATEMENT ||
			t === ASTNodeType.THROW_STATEMENT
		) {
			found = true;
			return;
		}

		const obj = node as ASTNode & { [key: string]: unknown };
		for (const key in obj) {
			const value = obj[key];
			if (Array.isArray(value)) {
				for (const item of value) {
					if (item && typeof item === 'object' && 'type' in item) {
						walk(item as ASTNode);
						if (found) {
							return;
						}
					}
				}
			} else if (value && typeof value === 'object' && 'type' in value) {
				walk(value as ASTNode);
				if (found) {
					return;
				}
			}
		}
	}

	walk(body);
	return found;
}

/**
 * 遍历 AST，对每个“条件恒真”的 while/for/do-while 调用 onInfiniteLoop。
 * 会进入函数体、块语句等，不依赖 CodeCompiler 内部。
 */
export function detectInfiniteLoops(ast: ProgramNode, onInfiniteLoop: InfiniteLoopCallback): void {
	function visit(node: ASTNode | null | undefined): void {
		if (!node || typeof node !== 'object' || !('type' in node)) {
			return;
		}
		const n = node as ASTNode;
		const t = n.type;

		if (t === ASTNodeType.WHILE_STATEMENT) {
			const stmt = n as WhileStatementNode;
			if (isAlwaysTrueCondition(stmt.test) && !hasPossibleExit(stmt.body as ASTNode)) {
				onInfiniteLoop(n, 'while(true)');
			}
		} else if (t === ASTNodeType.DO_WHILE_STATEMENT) {
			const stmt = n as DoWhileStatementNode;
			if (isAlwaysTrueCondition(stmt.test) && !hasPossibleExit(stmt.body as ASTNode)) {
				onInfiniteLoop(n, 'do...while(true)');
			}
		} else if (t === ASTNodeType.FOR_STATEMENT) {
			const stmt = n as ForStatementNode;
			// for(;;) 或等价形式：条件缺失即视为“始终继续”
			const conditionAlwaysTrue = stmt.test === undefined;
			if (conditionAlwaysTrue && !hasPossibleExit(stmt.body as ASTNode)) {
				onInfiniteLoop(n, 'for(;;)');
			}
		}

		// 递归遍历子节点；Program 显式遍历 body 确保进入顶层语句
		if (t === ASTNodeType.PROGRAM) {
			const program = n as ProgramNode;
			if (Array.isArray(program.body)) {
				for (const st of program.body) {
					visit(st as ASTNode);
				}
			}
		}

		const obj = n as ASTNode & { [key: string]: unknown };
		for (const key in obj) {
			if (key === 'body' && t === ASTNodeType.PROGRAM) {
				continue;
			}
			const value = obj[key];
			if (Array.isArray(value)) {
				for (const item of value) {
					if (item && typeof item === 'object' && 'type' in item) {
						visit(item as ASTNode);
					}
				}
			} else if (value && typeof value === 'object' && 'type' in value) {
				visit(value as ASTNode);
			}
		}
	}

	visit(ast);
}
