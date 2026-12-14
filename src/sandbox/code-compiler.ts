/**
 * 代码静态编译器
 * 
 * 用于按照静态语法的方式检查代码中的错误，包括：
 * - 变量未定义错误
 * - 实例调用接口错误（包括参数错误）
 * - 其他静态语法错误
 * 
 * 返回具体的错误信息，包括位置、行列号等，使用错误编码避免文本拼接。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ASTNodeType } from 'ai-forge-parser';
import type {
	ArrowFunctionExpressionNode,
	ArrayPatternNode,
	ASTNode,
	AwaitExpressionNode,
	BlockStatementNode,
	CallExpressionNode,
	CatchClauseNode,
	ClassDeclarationNode,
	ClassExpressionNode,
	ExportDefaultDeclarationNode,
	ExpressionStatementNode,
	FunctionDeclarationNode,
	FunctionExpressionNode,
	IdentifierNode,
	MemberExpressionNode,
	MethodDefinitionNode,
	ObjectExpressionNode,
	ObjectPatternNode,
	ProgramNode,
	PropertyNode,
	PropertyPatternNode,
	RestElementNode,
	ReturnStatementNode,
	TemplateLiteralNode,
	TryStatementNode,
	UnaryExpressionNode,
	VariableDeclarationNode,
	VariableDeclaratorNode,
	AssignmentPatternNode
} from 'ai-forge-parser';
import { InstanceInvoker } from '../instance-invoker';
import { InterfaceValidator } from '../instance-invoker/interface-validator';
import { detectInfiniteLoops } from './code-infinite-loop';

/**
 * 编译错误代码枚举
 */
export enum CompileErrorCode {
	/** 变量未定义 */
	UNDEFINED_VARIABLE = 'UNDEFINED_VARIABLE',
	/** 实例未注册 */
	UNREGISTERED_INSTANCE = 'UNREGISTERED_INSTANCE',
	/** 方法不存在 */
	METHOD_NOT_FOUND = 'METHOD_NOT_FOUND',
	/** 方法参数错误 */
	INVALID_METHOD_ARGUMENTS = 'INVALID_METHOD_ARGUMENTS',
	/** 方法签名不匹配 */
	METHOD_SIGNATURE_MISMATCH = 'METHOD_SIGNATURE_MISMATCH',
	/** 属性不存在 */
	PROPERTY_NOT_FOUND = 'PROPERTY_NOT_FOUND',
	/** 类型不匹配 */
	TYPE_MISMATCH = 'TYPE_MISMATCH',
	/** 作用域错误 */
	SCOPE_ERROR = 'SCOPE_ERROR',
	/** async 函数结果未被 await/return（可能被忽略） */
	ASYNC_IGNORED_RESULT = 'ASYNC_IGNORED_RESULT',
	/** 无限循环（如 while(true)、for(;;)、do...while(true)） */
	INFINITE_LOOP = 'INFINITE_LOOP'
}

/**
 * 编译错误位置信息
 */
export interface CompileErrorLocation {
	/** 行号（从1开始） */
	line: number;
	/** 列号（从1开始） */
	column: number;
	/** 起始位置 */
	start: number;
	/** 结束位置 */
	end: number;
}

/**
 * 编译错误详情
 */
export interface CompileErrorDetail {
	/** 错误代码 */
	code: CompileErrorCode;
	/** 错误位置 */
	location: CompileErrorLocation;
	/** 相关标识符或表达式 */
	identifier: string;
	/** 额外的上下文信息 */
	context?: Record<string, unknown>;
}

/**
 * 编译结果
 */
export interface CompileResult {
	/** 是否编译成功 */
	success: boolean;
	/** 错误列表 */
	errors: CompileErrorDetail[];
	/** 警告列表 */
	warnings: CompileErrorDetail[];
}

/**
 * 编译选项接口（与沙箱 CompileOptions 对齐，此处仅包含编译器所需字段）
 */
export interface CompileOptions {
	/** 是否启用详细错误信息 */
	verbose?: boolean;
	/** 是否启用严格模式（默认 false） */
	strictMode?: boolean;
	/**
	 * 额外允许的全局变量名（例如通过沙箱 globals 注入的标识符）。
	 * 这些标识符在静态检查时不会被视为“变量未定义”错误。
	 */
	allowedGlobals?: string[];
	/**
	 * 是否启用 async 未 await 检查（ASYNC_IGNORED_RESULT）。仅当 strictMode 为 true 时生效；
	 * 设为 false 时即使严格模式也不做该检查。默认 true。
	 */
	asyncAwaitCheck?: boolean;
	/**
	 * 实例命名空间配置：key 为命名空间根标识符，value 为该命名空间下允许映射到 InstanceInvoker 的实例名集合。
	 * 例如：{ NamespaceA: ['Foo', 'Bar'], NamespaceB: ['Baz'] }。
	 */
	instanceNamespaces?: Record<string, string[]>;
}

/**
 * 作用域信息
 */
interface ScopeInfo {
	/** 作用域类型 */
	type: 'global' | 'function' | 'block';
	/** 已声明的变量 */
	variables: Set<string>;
	/** 当前作用域内的实例别名映射：局部变量名 -> 已注册实例名（如 Calculator） */
	instanceAliases?: Map<string, string>;
	/** 父作用域 */
	parent?: ScopeInfo;
}

/**
 * 在作用域链中解析实例别名（用于 x = SomeInstance 或 x = Namespace.Instance 的场景）。
 */
function resolveInstanceAliasInScope(name: string, scope: ScopeInfo | undefined): string | undefined {
	let current: ScopeInfo | undefined = scope;
	while (current) {
		if (current.instanceAliases && current.instanceAliases.has(name)) {
			return current.instanceAliases.get(name);
		}
		current = current.parent;
	}
	return undefined;
}

/**
 * 判断给定标识符是否是配置的实例命名空间根之一。
 */
function isInstanceNamespaceRoot(name: string, options: CompileOptions): boolean {
	const roots = options.instanceNamespaces ? Object.keys(options.instanceNamespaces) : [];
	return roots.includes(name);
}

/**
 * 根据命名空间根与候选实例名，在 CompileOptions 与 registeredInstances 中解析出真实实例名。
 * 若未配置对应命名空间或该命名空间下未声明该实例名，则返回 undefined。
 */
function resolveInstanceFromNamespace(
	namespaceRoot: string,
	candidateInstanceName: string,
	options: CompileOptions,
	registeredInstances: Map<string, InstanceInvoker>
): string | undefined {
	const ns = options.instanceNamespaces;
	if (!ns) {
		return undefined;
	}
	const allowed = ns[namespaceRoot];
	if (!Array.isArray(allowed) || !allowed.includes(candidateInstanceName)) {
		return undefined;
	}
	return registeredInstances.has(candidateInstanceName) ? candidateInstanceName : undefined;
}

/**
 * 代码静态编译器
 */
export class CodeCompiler {
	private static readonly RESERVED_IDENTIFIER_KEYWORDS = new Set<string>([
		'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default',
		'delete', 'do', 'else', 'export', 'extends', 'finally', 'for', 'function',
		'if', 'import', 'in', 'instanceof', 'let', 'new', 'return', 'super', 'switch',
		'this', 'throw', 'try', 'typeof', 'var', 'void', 'while', 'with', 'yield'
	]);

	private readonly interfaceValidator: InterfaceValidator;
	private options: CompileOptions = {};
	private guardedGlobals: Set<string> = new Set();
	private suppressedUndefinedIdentifiers: Set<string> = new Set();

	constructor() {
		this.interfaceValidator = new InterfaceValidator();
	}

	/**
	 * 编译检查代码
	 * @param ast AST 节点
	 * @param registeredInstances 已注册的实例
	 * @param options 编译选项
	 * @returns 编译结果
	 */
	compile(ast: ProgramNode, registeredInstances: Map<string, InstanceInvoker>, options: CompileOptions = {}): CompileResult {
		// 设置编译选项
		this.options = { ...options };
		// 重置 typeof 守卫的全局标识符集合
		this.guardedGlobals = new Set();
		// 重置在本次编译中需要抑制 UNDEFINED_VARIABLE 的标识符集合
		this.suppressedUndefinedIdentifiers = new Set();

		const errors: CompileErrorDetail[] = [];
		const warnings: CompileErrorDetail[] = [];

		// 创建全局作用域
		const globalScope: ScopeInfo = {
			type: 'global',
			variables: new Set(),
			instanceAliases: new Map()
		};

		// 添加已注册的实例到全局作用域
		for (const instanceName of registeredInstances.keys()) {
			globalScope.variables.add(instanceName);
		}

		// 添加内置对象和函数
		this.addBuiltinIdentifiers(globalScope);

		// 添加调用方声明的“额外全局变量”（例如通过沙箱 globals 注入的标识符）
		if (options.allowedGlobals && options.allowedGlobals.length > 0) {
			for (const name of options.allowedGlobals) {
				if (name && typeof name === 'string') {
					globalScope.variables.add(name);
				}
			}
		}

		// 预先收集所有函数声明（处理函数提升）
		this.collectFunctionDeclarations(ast, globalScope);

		// 在遍历 AST 之前，按需做一遍与业务无关的通用 async 误用检查（如 async 函数仅被裸调用且结果从未 await/return）。
		// 仅在 strictMode 为 true 且未关闭 asyncAwaitCheck 时启用。
		const doAsyncCheck = this.options.strictMode && this.options.asyncAwaitCheck !== false;
		if (this.options.strictMode) {
			if (doAsyncCheck) {
				this.detectAsyncIgnoredResults(ast, errors);
			}
			// 检测无限循环（while(true)、for(;;)、do...while(true)），在编译阶段即报错
			detectInfiniteLoops(ast, (node, identifier) => {
				errors.push({
					code: CompileErrorCode.INFINITE_LOOP,
					location: this.createLocation(node),
					identifier
				});
			});
		}

		// 遍历 AST 进行静态检查
		this.analyzeNode(ast, globalScope, registeredInstances, errors, warnings);

		return {
			success: errors.length === 0,
			errors,
			warnings
		};
	}

	/**
	 * 检测通用 async 误用模式：定义了 async 函数但在顶层仅裸调用、从未 await/return。
	 * 该检查不依赖 SKILL 或 Agent 语义，仅基于语法结构进行启发式判断。
	 */
	private detectAsyncIgnoredResults(program: ProgramNode, errors: CompileErrorDetail[]): void {
		if (!program || program.type !== ASTNodeType.PROGRAM) {
			return;
		}

		interface AsyncFuncInfo {
			name: string;
			declNode: IdentifierNode;
			hasTopLevelAwaitOrReturnCall: boolean;
			hasTopLevelBareCall: boolean;
		}

		const asyncFuncs = new Map<string, AsyncFuncInfo>();

		// 收集顶层定义的 async 函数（声明或赋值为 async 函数/箭头函数）
		for (const stmt of program.body) {
			if (stmt.type === ASTNodeType.FUNCTION_DECLARATION) {
				const fn = stmt as FunctionDeclarationNode;
				if (fn.async && fn.id) {
					asyncFuncs.set(fn.id.name, {
						name: fn.id.name,
						declNode: fn.id,
						hasTopLevelAwaitOrReturnCall: false,
						hasTopLevelBareCall: false
					});
				}
			} else if (stmt.type === ASTNodeType.VARIABLE_DECLARATION) {
				const vd = stmt as VariableDeclarationNode;
				for (const decl of vd.declarations) {
					if (
						decl.id.type === ASTNodeType.IDENTIFIER &&
						decl.init &&
						(decl.init.type === ASTNodeType.ARROW_FUNCTION_EXPRESSION ||
							decl.init.type === ASTNodeType.FUNCTION_EXPRESSION)
					) {
						const init = decl.init as ArrowFunctionExpressionNode | FunctionExpressionNode;
						if (init.async) {
							const id = decl.id as IdentifierNode;
							asyncFuncs.set(id.name, {
								name: id.name,
								declNode: id,
								hasTopLevelAwaitOrReturnCall: false,
								hasTopLevelBareCall: false
							});
						}
					}
				}
			}
		}

		if (asyncFuncs.size === 0) {
			return;
		}

		const markAwaitOrReturnCall = (callee: IdentifierNode | null | undefined) => {
			if (!callee || callee.type !== ASTNodeType.IDENTIFIER) {
				return;
			}
			const info = asyncFuncs.get(callee.name);
			if (info) {
				info.hasTopLevelAwaitOrReturnCall = true;
			}
		};

		const markBareCall = (callee: IdentifierNode | null | undefined) => {
			if (!callee || callee.type !== ASTNodeType.IDENTIFIER) {
				return;
			}
			const info = asyncFuncs.get(callee.name);
			if (info) {
				info.hasTopLevelBareCall = true;
			}
		};

		// 扫描顶层语句，识别 async 函数的调用方式
		const checkTopLevelCallForAsyncIgnored = (
			call: CallExpressionNode,
			markBare: (callee: IdentifierNode | null | undefined) => void,
			outErrors: CompileErrorDetail[]
		): void => {
			const calleeTypeStr = String((call.callee as { type?: unknown }).type ?? '');
			if (calleeTypeStr === 'Identifier') {
				markBare(call.callee as IdentifierNode);
				return;
			}
			// 顶层 CallExpression 的 callee 为 async 函数/箭头函数时一律视为未 await 的 IIFE（兼容多语句等场景下 AST 形状）
			if (calleeTypeStr === 'ArrowFunctionExpression' || calleeTypeStr === 'FunctionExpression') {
				outErrors.push({
					code: CompileErrorCode.ASYNC_IGNORED_RESULT,
					location: this.createLocation(call),
					identifier: '(async IIFE or async function expression)'
				});
				return;
			}
			const asyncCalleeNode = this.getAsyncCalleeNode(call);
			if (asyncCalleeNode) {
				outErrors.push({
					code: CompileErrorCode.ASYNC_IGNORED_RESULT,
					location: this.createLocation(asyncCalleeNode),
					identifier: '(async IIFE or async function expression)'
				});
			}
		};

		for (const stmt of program.body) {
			const stmtType = (stmt as { type: string }).type;
			if (stmtType === ASTNodeType.EXPRESSION_STATEMENT) {
				const exprStmt = stmt as ExpressionStatementNode;
				const expr = exprStmt.expression as { type?: string; expression?: unknown };
				// 兼容可能被括号等包装一层的情况：解包一次后再判断
				const wrappedCall = (expr as { expression?: { type?: string } }).expression;
				if (expr && wrappedCall && String((wrappedCall as { type?: string }).type) === 'CallExpression') {
					checkTopLevelCallForAsyncIgnored(wrappedCall as CallExpressionNode, markBareCall, errors);
				} else {
					const exprType = (expr as { type?: string }).type;
					if (exprType === ASTNodeType.AWAIT_EXPRESSION || exprType === 'AwaitExpression') {
						const awaitExpr = expr as AwaitExpressionNode;
						const argType = (awaitExpr.argument as { type: string }).type;
						if (argType === ASTNodeType.CALL_EXPRESSION || argType === 'CallExpression') {
							const call = awaitExpr.argument as CallExpressionNode;
							if (call.callee.type === ASTNodeType.IDENTIFIER) {
								markAwaitOrReturnCall(call.callee as IdentifierNode);
							}
						}
					} else if (exprType === ASTNodeType.CALL_EXPRESSION || exprType === 'CallExpression') {
						const call = expr as CallExpressionNode;
						checkTopLevelCallForAsyncIgnored(call, markBareCall, errors);
					}
				}
			} else if (stmtType === ASTNodeType.RETURN_STATEMENT) {
				const ret = stmt as ReturnStatementNode;
				const arg = ret.argument;
				if (!arg) {
					continue;
				}

				if (arg.type === ASTNodeType.AWAIT_EXPRESSION) {
					const awaitExpr = arg as AwaitExpressionNode;
					if (awaitExpr.argument.type === ASTNodeType.CALL_EXPRESSION) {
						const call = awaitExpr.argument as CallExpressionNode;
						if (call.callee.type === ASTNodeType.IDENTIFIER) {
							markAwaitOrReturnCall(call.callee as IdentifierNode);
						}
					}
				} else if (arg.type === ASTNodeType.CALL_EXPRESSION) {
					const call = arg as CallExpressionNode;
					if (call.callee.type === ASTNodeType.IDENTIFIER) {
						markAwaitOrReturnCall(call.callee as IdentifierNode);
					}
				}
			}
		}

		// 二次扫描：确保顶层任意「表达式语句且表达式为“以函数表达式为 callee 的调用”」均被识别为未 await 的 async IIFE（兼容多语句等场景）
		for (const stmt of program.body) {
			const s = stmt as { type?: string; expression?: { type?: string; callee?: { type?: string; name?: string; arguments?: unknown[]; callee?: { name?: string } } } };
			const ex = s.expression as { type?: string; callee?: { type?: string; arguments?: unknown[]; callee?: { name?: string } } } | undefined;
			if (!ex) {
				continue;
			}
			const exprType = (ex as { type?: string }).type;
			if (exprType !== ASTNodeType.CALL_EXPRESSION && exprType !== 'CallExpression') {
				continue;
			}
			const callee = ex.callee as { type?: string; arguments?: unknown[]; callee?: { name?: string } } | undefined;
			const ct = callee?.type ?? '';
			// 顶层以函数表达式/async 形式为 callee 的调用一律视为未 await 的 async IIFE
			const isAsyncIife =
				ct === ASTNodeType.ARROW_FUNCTION_EXPRESSION || ct === 'ArrowFunctionExpression' ||
				ct === ASTNodeType.FUNCTION_EXPRESSION || ct === 'FunctionExpression' ||
				((ct === ASTNodeType.CALL_EXPRESSION || ct === 'CallExpression') &&
				callee && Array.isArray(callee.arguments) && callee.arguments.length === 1 &&
				callee.callee?.name === 'async');
			if (isAsyncIife) {
				errors.push({
					code: CompileErrorCode.ASYNC_IGNORED_RESULT,
					location: this.createLocation(ex as ASTNode),
					identifier: '(async IIFE or async function expression)'
				});
			}
		}

		// 生成错误：仅在存在裸调用且没有任何 await/return 调用时才报错，避免对“定义但未使用”函数过于激进。
		for (const info of asyncFuncs.values()) {
			if (info.hasTopLevelBareCall && !info.hasTopLevelAwaitOrReturnCall) {
				errors.push({
					code: CompileErrorCode.ASYNC_IGNORED_RESULT,
					location: this.createLocation(info.declNode),
					identifier: info.name
				});
			}
		}
	}

	/**
	 * 若顶层 CallExpression 的 callee 是「async 函数表达式」或「async( ... )」形式（即返回 Promise 的调用），
	 * 返回用于报错位置的节点；否则返回 null。
	 * 支持解析器将 (async () => {})() 解析为 async: true 的箭头函数，或误解析为 (async) => {}（单参名为 async）的启发式判定。
	 */
	private getAsyncCalleeNode(call: CallExpressionNode): ASTNode | null {
		let callee: ASTNode = call.callee as ASTNode;
		// 部分解析器或上下文可能用一层 expression 包装括号表达式，尝试解包一次
		const wrapped = (callee as { expression?: ASTNode }).expression;
		if (wrapped && typeof wrapped === 'object' && (wrapped as { type?: string }).type) {
			callee = wrapped;
		}
		const calleeType = (callee as { type: string }).type;
		if (calleeType === ASTNodeType.ARROW_FUNCTION_EXPRESSION || calleeType === 'ArrowFunctionExpression' ||
			calleeType === ASTNodeType.FUNCTION_EXPRESSION || calleeType === 'FunctionExpression') {
			const fn = callee as ArrowFunctionExpressionNode | FunctionExpressionNode;
			if (fn.async) {
				return call;
			}
			// 解析器可能将 (async () => {})() 解析为箭头函数且 async: false；若唯一参数名为 'async' 则为 (async) => {} 误解析，同样视为 async IIFE
			const isArrow = calleeType === ASTNodeType.ARROW_FUNCTION_EXPRESSION || (calleeType as string) === 'ArrowFunctionExpression';
			if (isArrow) {
				const arrowFn = callee as ArrowFunctionExpressionNode;
				if (arrowFn.params && arrowFn.params.length === 1) {
					const p = arrowFn.params[0];
					if (p && (p as { type?: string }).type === ASTNodeType.IDENTIFIER && (p as IdentifierNode).name === 'async') {
						return call;
					}
				}
			}
			// 顶层「函数表达式 IIFE」一律视为可能未 await，报错以保安全
			return call;
		}
		// (async () => {})() 常被解析为 async(() => {})()，即 callee 为 CallExpression(Identifier("async"), [arg])
		if (calleeType === ASTNodeType.CALL_EXPRESSION || calleeType === 'CallExpression') {
			const inner = callee as CallExpressionNode;
			const innerCalleeType = (inner.callee as { type: string }).type;
			if (inner.arguments.length === 1 && (innerCalleeType === ASTNodeType.IDENTIFIER || innerCalleeType === 'Identifier')) {
				const id = inner.callee as IdentifierNode;
				if (id.name === 'async') {
					return call;
				}
			}
		}
		return null;
	}

	/**
	 * 预先收集所有函数声明（处理函数提升）
	 * @private
	 */
	private collectFunctionDeclarations(node: ASTNode, scope: ScopeInfo): void {
		if (node.type === ASTNodeType.FUNCTION_DECLARATION) {
			const funcNode = node as FunctionDeclarationNode;
			if (funcNode.id) {
				scope.variables.add(funcNode.id.name);
			}
		} else if (node.type === ASTNodeType.EXPORT_DEFAULT_DECLARATION) {
			// 对 export default function 声明，视为导出对应的函数声明
			const exportNode = node as ExportDefaultDeclarationNode;
			const fn = exportNode.declaration;
			if (fn.id) {
				scope.variables.add(fn.id.name);
			}
		}

		// 递归处理子节点
		if ('body' in node && node.body) {
			if (Array.isArray(node.body)) {
				for (const child of node.body) {
					this.collectFunctionDeclarations(child, scope);
				}
			} else if (typeof node.body === 'object' && node.body && 'type' in node.body) {
				this.collectFunctionDeclarations(node.body as ASTNode, scope);
			}
		}

		// 处理其他可能包含子节点的属性
		if ('statements' in node && Array.isArray(node.statements)) {
			for (const statement of node.statements) {
				this.collectFunctionDeclarations(statement, scope);
			}
		}
	}

	/**
	 * 添加内置标识符到作用域
	 * @private
	 */
	private addBuiltinIdentifiers(scope: ScopeInfo): void {
		const builtins = [
			// 全局对象
			'console', 'Math', 'Date', 'JSON', 'Object', 'Array', 'String', 'Number', 'Boolean',
			// 全局函数
			'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent',
			// 定时器函数
			'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate',
			// 构造函数
			'Promise', 'Error', 'RegExp', 'Map', 'Set', 'WeakMap', 'WeakSet',
			// 关键字和特殊标识符
			'this', 'arguments', 'super',
			// 常量
			'undefined', 'null', 'true', 'false', 'Infinity', 'NaN',
			// 其他全局变量（浏览器 / Node 中常见的安全 API）
			'global', 'window', 'document', 'process', 'Buffer', 'performance',
			'fetch', 'Headers', 'Request', 'Response', 'URL', 'URLSearchParams',
			'TextEncoder', 'TextDecoder',
			// 沙箱环境特殊变量
			'__executionInstances', '__sandboxId'
		];

		for (const builtin of builtins) {
			scope.variables.add(builtin);
		}
	}

	/**
	 * 分析 AST 节点
	 * @private
	 */
	private analyzeNode(
		node: ASTNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		switch (node.type) {
			case ASTNodeType.PROGRAM:
				this.analyzeProgramNode(node as ProgramNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.BINARY_EXPRESSION:
				this.analyzeBinaryExpression(node as ASTNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.EXPORT_DEFAULT_DECLARATION: {
				// 导出默认函数：直接分析内部的函数声明
				const exportNode = node as ExportDefaultDeclarationNode;
				this.analyzeFunctionDeclaration(
					exportNode.declaration,
					currentScope,
					registeredInstances,
					errors,
					warnings
				);
				break;
			}
				break;
			case ASTNodeType.BLOCK_STATEMENT:
				this.analyzeBlockStatement(node as BlockStatementNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.VARIABLE_DECLARATION:
				this.analyzeVariableDeclaration(node as VariableDeclarationNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.FUNCTION_DECLARATION:
				this.analyzeFunctionDeclaration(node as FunctionDeclarationNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.FUNCTION_EXPRESSION:
				this.analyzeFunctionExpression(node as FunctionExpressionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.ARROW_FUNCTION_EXPRESSION:
				this.analyzeArrowFunctionExpression(node as ArrowFunctionExpressionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.CLASS_DECLARATION:
				this.analyzeClassDeclaration(node as ClassDeclarationNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.CLASS_EXPRESSION:
				this.analyzeClassExpression(node as ClassExpressionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.METHOD_DEFINITION:
				this.analyzeMethodDefinition(node as MethodDefinitionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.UNARY_EXPRESSION:
				this.analyzeUnaryExpression(node as UnaryExpressionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.TRY_STATEMENT:
				this.analyzeTryStatement(node as TryStatementNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.CATCH_CLAUSE:
				this.analyzeCatchClause(node as CatchClauseNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.IDENTIFIER:
				this.analyzeIdentifier(node as IdentifierNode, currentScope, errors, warnings);
				break;
			case ASTNodeType.CALL_EXPRESSION:
				this.analyzeCallExpression(node as CallExpressionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.MEMBER_EXPRESSION:
				this.analyzeMemberExpression(node as MemberExpressionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.OBJECT_EXPRESSION:
				this.analyzeObjectExpression(node as ObjectExpressionNode, currentScope, registeredInstances, errors, warnings);
				break;
			case ASTNodeType.TEMPLATE_LITERAL:
				this.analyzeTemplateLiteral(node as TemplateLiteralNode, currentScope, registeredInstances, errors, warnings);
				break;
			default:
				// 递归分析子节点
				this.analyzeChildNodes(node, currentScope, registeredInstances, errors, warnings);
				break;
		}
	}

	/**
	 * 分析二元表达式
	 * @private
	 */
	private analyzeBinaryExpression(
		node: ASTNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		const binaryNode = node as ASTNode & {
			operator?: string;
			left?: ASTNode;
			right?: ASTNode;
		};

		const operator = binaryNode.operator;
		const left = binaryNode.left as ASTNode | undefined;
		const right = binaryNode.right as ASTNode | undefined;

		// 针对形如 ENV.SOMETHING || new Something() 的兜底模式：
		// 当左侧对象来自 allowedGlobals 时，认为调用方已经通过 globals 注入管理该依赖，
		// 此时不再对左侧对象标识符和右侧 new 表达式中的标识符做 UNDEFINED_VARIABLE 检查。
		if (operator === '||' && left && left.type === ASTNodeType.MEMBER_EXPRESSION) {
			const memberLeft = left as MemberExpressionNode;

			const obj = memberLeft.object as IdentifierNode | ASTNode;
			const isGlobalObjectIdentifier =
				obj.type === ASTNodeType.IDENTIFIER &&
				Array.isArray(this.options.allowedGlobals) &&
				this.options.allowedGlobals.includes((obj as IdentifierNode).name);

			if (isGlobalObjectIdentifier) {
				// 左侧：仅分析属性表达式（如计算属性），跳过对象标识符的未定义检查。
				if (memberLeft.computed && memberLeft.property) {
					this.analyzeNode(memberLeft.property as ASTNode, currentScope, registeredInstances, errors, warnings);
				}

				// 右侧：将整个右侧表达式子树中的标识符加入“抑制未定义”集合，
				// 然后按正常逻辑递归分析（此时 analyzeIdentifier 会跳过这些标识符的未定义报错）。
				if (right) {
					// 收集右侧表达式中所有标识符名称，并加入抑制未定义集合，避免在本次编译中对其报 UNDEFINED_VARIABLE。
					this.collectIdentifiersForSuppression(right as ASTNode, this.suppressedUndefinedIdentifiers);
					this.analyzeNode(right, currentScope, registeredInstances, errors, warnings);
				}

				return;
			}
		}

		// 其他情况按默认规则递归分析两侧子表达式
		if (left) {
			this.analyzeNode(left, currentScope, registeredInstances, errors, warnings);
		}
		if (right) {
			this.analyzeNode(right, currentScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析一元表达式
	 * @private
	 */
	private analyzeUnaryExpression(
		node: UnaryExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 对 typeof 未声明变量保持 JS 运行时语义：typeof 未声明标识符不会抛 ReferenceError，返回 'undefined'，
		// 因此静态编译阶段不应将其视为 UNDEFINED_VARIABLE；
		// 同时，将被 typeof 守卫过的标识符记录为“已通过运行时存在性检查的全局”，后续实际访问不再视为未定义。
		if (node.operator === 'typeof') {
			const arg = node.argument;
			// 若为简单标识符，跳过未定义检查，仅对更复杂表达式递归分析
			if (arg.type === ASTNodeType.IDENTIFIER) {
				this.guardedGlobals.add((arg as IdentifierNode).name);
				return;
			}
			this.analyzeNode(arg as ASTNode, currentScope, registeredInstances, errors, warnings);
			return;
		}

		// 其他一元运算符（!, +, -, void, delete 等）正常递归分析子表达式
		this.analyzeNode(node.argument as ASTNode, currentScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析程序节点
	 * @private
	 */
	private analyzeProgramNode(
		node: ProgramNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 严格模式且开启 async 检查时：顶层「表达式语句且表达式为以 async 函数/箭头函数为 callee 的调用」视为未 await，报错（与 detectAsyncIgnoredResults 互补）
		const doAsyncCheck = this.options.strictMode && this.options.asyncAwaitCheck !== false;
		if (doAsyncCheck) {
			const isFunctionBoundaryType = (type: string): boolean => {
				return (
					type === ASTNodeType.FUNCTION_DECLARATION || type === 'FunctionDeclaration' ||
					type === ASTNodeType.FUNCTION_EXPRESSION || type === 'FunctionExpression' ||
					type === ASTNodeType.ARROW_FUNCTION_EXPRESSION || type === 'ArrowFunctionExpression' ||
					type === ASTNodeType.METHOD_DEFINITION || type === 'MethodDefinition' ||
					type === ASTNodeType.CLASS_DECLARATION || type === 'ClassDeclaration' ||
					type === ASTNodeType.CLASS_EXPRESSION || type === 'ClassExpression'
				);
			};

			const checkExpressionStatement = (exprStmt: ASTNode): void => {
				const s = exprStmt as { expression?: { type?: string; callee?: { type?: string; name?: string; arguments?: unknown[] } } };
				const ex = s.expression;
				if (!ex || (ex.type !== ASTNodeType.CALL_EXPRESSION && ex.type !== 'CallExpression')) {
					// 兼容：顶层表达式语句直接是 async 函数表达式（例如 `async () => { ... }`）但未调用
					const exType = (ex as { type?: string }).type;
					const isAsyncFuncExpr =
						exType === ASTNodeType.ARROW_FUNCTION_EXPRESSION || exType === 'ArrowFunctionExpression' ||
						exType === ASTNodeType.FUNCTION_EXPRESSION || exType === 'FunctionExpression';
					if (!isAsyncFuncExpr) {
						return;
					}

					const asyncFlag = (ex as { async?: boolean }).async;
					if (!asyncFlag) {
						return;
					}

					errors.push({
						code: CompileErrorCode.ASYNC_IGNORED_RESULT,
						location: this.createLocation(exprStmt),
						identifier: '(async function expression not invoked)'
					});
					return;
				}

				const callee = ex.callee as { type?: string; arguments?: unknown[]; callee?: { name?: string } } | undefined;
				const ct = callee?.type ?? '';
				const isAsyncIife =
					ct === ASTNodeType.ARROW_FUNCTION_EXPRESSION || ct === 'ArrowFunctionExpression' ||
					ct === ASTNodeType.FUNCTION_EXPRESSION || ct === 'FunctionExpression' ||
					((ct === ASTNodeType.CALL_EXPRESSION || ct === 'CallExpression') &&
						callee &&
						Array.isArray(callee.arguments) &&
						callee.arguments.length === 1 &&
						callee.callee?.name === 'async');

				if (!isAsyncIife) {
					return;
				}

				errors.push({
					code: CompileErrorCode.ASYNC_IGNORED_RESULT,
					location: this.createLocation(ex as ASTNode),
					identifier: '(async IIFE or async function expression)'
				});
			};

			// 递归扫描顶层控制流块中的表达式语句，但遇到函数/方法/类边界就停止向下，避免误报到函数内部。
			const visit = (node: unknown): void => {
				if (!node || typeof node !== 'object') {
					return;
				}
				const n = node as { type?: string };
				const t = n.type;
				if (typeof t === 'string') {
					if (isFunctionBoundaryType(t)) {
						return;
					}
					if (t === ASTNodeType.EXPRESSION_STATEMENT || t === 'ExpressionStatement') {
						checkExpressionStatement(node as ASTNode);
					}
				}

				// generic traversal: for object/array child nodes containing `type`
				for (const key of Object.keys(node as object)) {
					const val = (node as Record<string, unknown>)[key];
					if (Array.isArray(val)) {
						for (const item of val) {
							visit(item);
						}
					} else if (val && typeof val === 'object' && 'type' in (val as object)) {
						visit(val);
					}
				}
			};

			for (const stmt of node.body) {
				visit(stmt);
			}
		}
		for (const statement of node.body) {
			this.analyzeNode(statement, currentScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析块语句
	 * @private
	 */
	private analyzeBlockStatement(
		node: BlockStatementNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 创建新的块作用域
		const blockScope: ScopeInfo = {
			type: 'block',
			variables: new Set(),
			instanceAliases: new Map(),
			parent: currentScope
		};

		for (const statement of node.body) {
			this.analyzeNode(statement, blockScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析变量声明
	 * @private
	 */
	private analyzeVariableDeclaration(
		node: VariableDeclarationNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		for (const declarator of node.declarations) {
			this.analyzeVariableDeclarator(declarator, currentScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析变量声明器
	 * @private
	 */
	private analyzeVariableDeclarator(
		node: VariableDeclaratorNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 添加变量到当前作用域
		this.analyzePattern(node.id, currentScope);

		// 分析初始化表达式
		if (node.init) {
			this.analyzeNode(node.init, currentScope, registeredInstances, errors, warnings);

			// 尝试从初始化表达式中解析实例别名，例如：
			// - const x = Calculator;
			// - const x = Namespace.Instance;
			if (node.id.type === ASTNodeType.IDENTIFIER) {
				const varName = (node.id as IdentifierNode).name;
				let targetInstanceName: string | undefined;

				if (node.init.type === ASTNodeType.IDENTIFIER) {
					const id = node.init as IdentifierNode;
					if (registeredInstances.has(id.name)) {
						targetInstanceName = id.name;
					}
				} else if (node.init.type === ASTNodeType.MEMBER_EXPRESSION) {
					const member = node.init as MemberExpressionNode;
					// 仅处理 <Namespace>.<InstanceName> 这一简单形态，且 property 为标识符、非计算属性；
					// 其中 <Namespace> 必须是调用方在 CompileOptions.instanceNamespaces 中声明的命名空间根。
					if (
						member.object.type === ASTNodeType.IDENTIFIER &&
						!member.computed &&
						member.property.type === ASTNodeType.IDENTIFIER
					) {
						const nsRoot = (member.object as IdentifierNode).name;
						const candidate = (member.property as IdentifierNode).name;
						if (isInstanceNamespaceRoot(nsRoot, this.options)) {
							const resolvedInst = resolveInstanceFromNamespace(
								nsRoot,
								candidate,
								this.options,
								registeredInstances
							);
							if (resolvedInst) {
								targetInstanceName = resolvedInst;
							}
						}
					}
				}

				if (targetInstanceName) {
					if (!currentScope.instanceAliases) {
						currentScope.instanceAliases = new Map();
					}
					currentScope.instanceAliases.set(varName, targetInstanceName);
				}
			}
		}
	}

	/**
	 * 分析模式（标识符、数组解构、对象解构）
	 * @private
	 */
	private analyzePattern(
		pattern: IdentifierNode | ArrayPatternNode | ObjectPatternNode,
		currentScope: ScopeInfo
	): void {
		switch (pattern.type) {
			case ASTNodeType.IDENTIFIER:
				const identifier = pattern as IdentifierNode;
				currentScope.variables.add(identifier.name);
				break;
			case ASTNodeType.ARRAY_PATTERN:
				const arrayPattern = pattern as ArrayPatternNode;
				for (const element of arrayPattern.elements) {
					if (element) {
						if (element.type === ASTNodeType.IDENTIFIER) {
							currentScope.variables.add((element as IdentifierNode).name);
						} else if (element.type === ASTNodeType.REST_ELEMENT) {
							// 处理剩余参数 ...rest
							const restElement = element as RestElementNode;
							if (restElement.argument.type === ASTNodeType.IDENTIFIER) {
								currentScope.variables.add((restElement.argument as IdentifierNode).name);
							}
						}
						// TODO: 处理嵌套模式
					}
				}
				break;
			case ASTNodeType.OBJECT_PATTERN:
				const objectPattern = pattern as ObjectPatternNode;
				for (const property of objectPattern.properties) {
					if (property.type === ASTNodeType.REST_ELEMENT) {
						const rest = property as RestElementNode;
						if (rest.argument.type === ASTNodeType.IDENTIFIER) {
							currentScope.variables.add((rest.argument as IdentifierNode).name);
						}
					} else if (property.type === ASTNodeType.PROPERTY_PATTERN) {
						const propPattern = property as PropertyPatternNode;
						const val = propPattern.value;
						if (val.type === ASTNodeType.IDENTIFIER) {
							currentScope.variables.add((val as IdentifierNode).name);
						} else if (val.type === ASTNodeType.ASSIGNMENT_PATTERN) {
							const ap = val as AssignmentPatternNode;
							if (ap.left.type === ASTNodeType.IDENTIFIER) {
								currentScope.variables.add((ap.left as IdentifierNode).name);
							}
						}
					}
				}
				break;
		}
	}

	/**
	 * 分析标识符
	 * @private
	 */
	private analyzeIdentifier(
		node: IdentifierNode,
		currentScope: ScopeInfo,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[],
		context?: { isObjectPropertyKey?: boolean }
	): void {
		// 如果是对象属性键，不需要检查是否已定义
		if (context?.isObjectPropertyKey) {
			return;
		}

		// 关键字容错：部分关键字（如 debugger、void）在当前解析/AST 组合下可能以 Identifier 形式出现。
		// 对这些保留关键字不做 UNDEFINED_VARIABLE 检查，避免误报。
		if (CodeCompiler.RESERVED_IDENTIFIER_KEYWORDS.has(node.name)) {
			return;
		}

		// 检查变量是否已定义；若该标识符被标记为“抑制未定义”，则直接跳过。
		if (this.suppressedUndefinedIdentifiers.has(node.name)) {
			return;
		}

		if (!this.isVariableDefined(node.name, currentScope)) {
			errors.push({
				code: CompileErrorCode.UNDEFINED_VARIABLE,
				location: this.createLocation(node),
				identifier: node.name
			});
		}
	}

	/**
	 * 检查变量是否已定义
	 * @private
	 */
	private isVariableDefined(name: string, scope: ScopeInfo): boolean {
		// 若标识符已经通过 typeof 守卫，视为在当前编译单元中“已被显式存在性检查”，不再报未定义。
		if (this.guardedGlobals.has(name)) {
			return true;
		}
		let currentScope: ScopeInfo | undefined = scope;
		while (currentScope) {
			if (currentScope.variables.has(name)) {
				return true;
			}
			currentScope = currentScope.parent;
		}
		return false;
	}

	/**
	 * 分析调用表达式
	 * @private
	 */
	private analyzeCallExpression(
		node: CallExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 分析被调用的表达式
		this.analyzeNode(node.callee, currentScope, registeredInstances, errors, warnings);

		// 分析参数
		for (const arg of node.arguments) {
			this.analyzeNode(arg, currentScope, registeredInstances, errors, warnings);
		}

		// 检查实例方法调用（支持多级链式调用，如 instance.sub.method(...)）
		if (node.callee.type === ASTNodeType.MEMBER_EXPRESSION) {
			this.analyzeInstanceMethodCall(node, currentScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析实例方法调用
	 * @private
	 */
	private analyzeInstanceMethodCall(
		node: CallExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		const memberExpr = node.callee as MemberExpressionNode;

		// 支持多级链式访问：找到最左侧的实例名和末级方法名
		const resolved = this.resolveInstanceAndMethodFromMemberExpression(
			memberExpr,
			currentScope,
			registeredInstances,
			errors
		);
		if (!resolved) {
			return;
		}

		const { instanceName, methodName, fullIdentifier } = resolved;
		const instance = registeredInstances.get(instanceName);
		if (!instance) {
			return;
		}

		this.validateInstanceMethod(
			instance,
			instanceName,
			methodName,
			node,
			errors,
			warnings,
			fullIdentifier
		);
	}

	/**
	 * 从多级 MemberExpression 链中解析出实例名与方法名。
	 * 例如：
	 *   instance.method(...)        -> { instanceName: 'instance', methodName: 'method', fullIdentifier: 'instance.method' }
	 *   instance.sub.method(...)    -> { instanceName: 'instance', methodName: 'method', fullIdentifier: 'instance.sub.method' }
	 *   some.other.chain()          -> 若最左侧不是已注册实例，则返回 undefined
	 */
	private resolveInstanceAndMethodFromMemberExpression(
		memberExpr: MemberExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[]
	): { instanceName: string; methodName: string; fullIdentifier: string } | undefined {
		// 末级属性名作为方法名，仅在非计算属性且为标识符时生效
		if (memberExpr.property.type !== ASTNodeType.IDENTIFIER || memberExpr.computed) {
			return undefined;
		}
		const methodName = (memberExpr.property as IdentifierNode).name;

		// 追溯最左侧 object：可能是 Identifier，也可能是嵌套 MemberExpression
		let currentObject: ASTNode | undefined = memberExpr.object as ASTNode;
		while (currentObject && currentObject.type === ASTNodeType.MEMBER_EXPRESSION) {
			const objMember = currentObject as MemberExpressionNode;
			currentObject = objMember.object as ASTNode;
		}

		if (!currentObject || currentObject.type !== ASTNodeType.IDENTIFIER) {
			return undefined;
		}

		let instanceName = (currentObject as IdentifierNode).name;

		// 尝试重建完整的链式标识符字符串，用于错误消息中的 identifier（例如 instance.sub.method）
		const buildMemberName = (expr: MemberExpressionNode | IdentifierNode): string => {
			if (expr.type === ASTNodeType.IDENTIFIER) {
				return (expr as IdentifierNode).name;
			}
			const obj = expr.object as MemberExpressionNode | IdentifierNode;
			const base = buildMemberName(obj);
			if (
				!expr.computed &&
				expr.property &&
				expr.property.type === ASTNodeType.IDENTIFIER
			) {
				return `${base}.${(expr.property as IdentifierNode).name}`;
			}
			// 对于计算属性或无法识别的形态，退回到最左侧标识符
			return base;
		};

		let fullIdentifier = `${instanceName}.${methodName}`;
		if (memberExpr.object.type === ASTNodeType.MEMBER_EXPRESSION) {
			const basePath = buildMemberName(memberExpr.object as MemberExpressionNode);
			fullIdentifier = `${basePath}.${methodName}`;
		}

		// 特殊处理 <Namespace>.<InstanceName>.method(...)：当 <Namespace> 是 CompileOptions.instanceNamespaces 中声明的命名空间根时，
		// 需要区分两种情况：
		// 1) <InstanceName> 已在该命名空间下声明且已注册为 InstanceInvoker：视为正常实例，后续走 InstanceInvoker 接口校验；
		// 2) <InstanceName> 未在该命名空间声明或未注册：在编译阶段直接报 UNREGISTERED_INSTANCE，避免运行时才出现
		//    「Cannot read properties of undefined (reading '...')」这类错误。
		if (isInstanceNamespaceRoot(instanceName, this.options)) {
			const parts = fullIdentifier.split('.');
			if (parts.length >= 2) {
				const candidateInstance = parts[1];
				const resolvedInst = resolveInstanceFromNamespace(
					instanceName,
					candidateInstance,
					this.options,
					registeredInstances
				);
				if (resolvedInst) {
					instanceName = resolvedInst;
				} else {
					errors.push({
						code: CompileErrorCode.UNREGISTERED_INSTANCE,
						location: this.createLocation(memberExpr),
						identifier: fullIdentifier,
						context: {
							namespaceRoot: instanceName,
							candidateInstanceName: candidateInstance
						}
					});
					return undefined;
				}
			}
		}

		// 若当前标识符不是直接已注册实例名，尝试通过别名解析（如 const x = Calculator; x.foo()）
		if (!registeredInstances.has(instanceName)) {
			const aliased = resolveInstanceAliasInScope(instanceName, currentScope);
			if (aliased && registeredInstances.has(aliased)) {
				instanceName = aliased;
			}
		}

		return { instanceName, methodName, fullIdentifier };
	}

	/**
	 * 验证实例方法
	 * @private
	 */
	private validateInstanceMethod(
		instance: InstanceInvoker,
		instanceName: string,
		methodName: string,
		callNode: CallExpressionNode,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[],
		fullIdentifier?: string
	): void {
		// 获取实例的方法信息
		const methodsInfoArray = instance.getMethodsInfo();
		const methodInfo = methodsInfoArray.find(method => method.name === methodName);

		if (!methodInfo) {
			// 始终检查方法是否存在（实例方法检测非常重要）
			errors.push({
				code: CompileErrorCode.METHOD_NOT_FOUND,
				location: this.createLocation(callNode),
				identifier: fullIdentifier ?? `${instanceName}.${methodName}`,
				context: {
					instanceName,
					methodName,
					availableMethods: methodsInfoArray.map(method => method.name)
				}
			});
			return;
		}

		// 验证参数数量（基础检查）
		try {
			// 将数组转换为 Map 以供接口验证器使用
			const methodsInfoMap = new Map(methodsInfoArray.map(method => [method.name, method]));
			const expectedSignatures = this.interfaceValidator.createExpectedMethodSignatures(methodsInfoMap);
			const methodSignature = expectedSignatures.find(sig => sig.name === methodName);

			if (methodSignature) {
				const requiredParamCount = methodSignature.parameters.filter(p => p.required).length;
				const providedArgCount = callNode.arguments.length;

				// 检查参数数量，但考虑对象参数转换的情况
				if (providedArgCount < requiredParamCount) {
					// 特殊情况：如果传递了1个对象参数，检查是否为对象参数转换
					if (providedArgCount === 1) {
						const firstArg = callNode.arguments[0];
						// 检查第一个参数是否为对象字面量
						if (firstArg.type === ASTNodeType.OBJECT_EXPRESSION) {
							const objectExpr = firstArg as ObjectExpressionNode;
							const providedProps = objectExpr.properties
								.filter(
									(prop): prop is PropertyNode =>
										prop.type === ASTNodeType.PROPERTY &&
										(prop.key.type === ASTNodeType.IDENTIFIER ||
											prop.key.type === ASTNodeType.LITERAL)
								)
								.map(prop => {
									if (prop.key.type === ASTNodeType.IDENTIFIER) {
										return (prop.key as IdentifierNode).name;
									} else if (prop.key.type === ASTNodeType.LITERAL) {
										return String((prop.key as { value: unknown }).value);
									}
									return 'unknown';
								});

							// 检查是否所有必需参数都在对象中提供
							const requiredParams = methodSignature.parameters.filter(p => p.required);
							const hasAllRequiredProps = requiredParams.every(param =>
								providedProps.includes(param.name)
							);

							// 如果对象包含所有必需参数，则认为参数匹配（支持对象参数转换）
							if (hasAllRequiredProps) {
								return; // 参数匹配，跳过错误报告
							}
						}
					}

					// 如果不是对象参数转换的情况，报告参数数量错误
					errors.push({
						code: CompileErrorCode.INVALID_METHOD_ARGUMENTS,
						location: this.createLocation(callNode),
						identifier: `${instanceName}.${methodName}`,
						context: {
							instanceName,
							methodName,
							expectedParams: requiredParamCount,
							providedParams: providedArgCount,
							signature: methodSignature
						}
					});
				}
			}
		} catch (error) {
			// 如果验证过程中出现错误，记录为警告
			warnings.push({
				code: CompileErrorCode.METHOD_SIGNATURE_MISMATCH,
				location: this.createLocation(callNode),
				identifier: `${instanceName}.${methodName}`,
				context: {
					instanceName,
					methodName,
					error: error instanceof Error ? error.message : String(error)
				}
			});
		}
	}

	/**
	 * 分析成员表达式
	 * @private
	 */
	private analyzeMemberExpression(
		node: MemberExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 分析对象表达式
		this.analyzeNode(node.object, currentScope, registeredInstances, errors, warnings);

		// 分析属性表达式（如果是计算属性）
		if (node.computed && node.property) {
			this.analyzeNode(node.property, currentScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析对象表达式
	 * @private
	 */
	private analyzeObjectExpression(
		node: ObjectExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		for (const property of node.properties) {
			if (property.type === ASTNodeType.SPREAD_ELEMENT) {
				this.analyzeNode(property, currentScope, registeredInstances, errors, warnings);
			} else {
				this.analyzeProperty(property as PropertyNode, currentScope, registeredInstances, errors, warnings);
			}
		}
	}

	/**
	 * 分析属性节点
	 * @private
	 */
	private analyzeProperty(
		node: PropertyNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 分析属性键（如果是计算属性）
		if (node.computed) {
			this.analyzeNode(node.key, currentScope, registeredInstances, errors, warnings);
		} else if (node.key.type === ASTNodeType.IDENTIFIER) {
			// 对于非计算属性，键是标识符但不需要检查是否已定义
			this.analyzeIdentifier(node.key as IdentifierNode, currentScope, errors, warnings, { isObjectPropertyKey: true });
		}

		// 分析属性值
		this.analyzeNode(node.value, currentScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析模板字符串
	 * @private
	 */
	private analyzeTemplateLiteral(
		node: TemplateLiteralNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 分析模板字符串中的表达式
		for (const expression of node.expressions) {
			this.analyzeNode(expression, currentScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析子节点
	 * @private
	 */
	private analyzeChildNodes(
		node: ASTNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 递归分析所有子节点
		// 注意：函数/箭头函数/方法等节点的参数已经在各自的专用分析方法中处理为「声明」，
		// 这里为了避免将参数再次当作「普通 Identifier 使用」而误报 UNDEFINED_VARIABLE，
		// 主动跳过这些节点的 params / id 等声明性字段，仅递归其真正的子语句/表达式。
		const functionLikeTypes = new Set<string>([
			ASTNodeType.FUNCTION_DECLARATION,
			ASTNodeType.FUNCTION_EXPRESSION,
			ASTNodeType.ARROW_FUNCTION_EXPRESSION,
			ASTNodeType.METHOD_DEFINITION
		]);
		if (functionLikeTypes.has((node as { type: string }).type)) {
			for (const key in node) {
				if (key === 'params' || key === 'id') {
					continue;
				}
				const value = (node as ASTNode & { [prop: string]: unknown })[key];
				if (Array.isArray(value)) {
					for (const item of value) {
						if (item && typeof item === 'object' && 'type' in item) {
							this.analyzeNode(item as ASTNode, currentScope, registeredInstances, errors, warnings);
						}
					}
				} else if (value && typeof value === 'object' && 'type' in value) {
					this.analyzeNode(value as ASTNode, currentScope, registeredInstances, errors, warnings);
				}
			}
			return;
		}

		for (const key in node) {
			// 这里访问的是任意 AST 节点属性，为了兼容多种结构，使用更宽松的索引访问类型
			const value = (node as ASTNode & { [prop: string]: unknown })[key];

			if (Array.isArray(value)) {
				for (const item of value) {
					if (item && typeof item === 'object' && 'type' in item) {
						this.analyzeNode(item as ASTNode, currentScope, registeredInstances, errors, warnings);
					}
				}
			} else if (value && typeof value === 'object' && 'type' in value) {
				this.analyzeNode(value as ASTNode, currentScope, registeredInstances, errors, warnings);
			}
		}
	}

	/**
	 * 收集给定节点子树中的所有标识符名称到指定集合中，用于在特定模式下抑制 UNDEFINED_VARIABLE 报错。
	 * @private
	 */
	private collectIdentifiersForSuppression(node: ASTNode, out: Set<string>): void {
		if (node.type === ASTNodeType.IDENTIFIER) {
			out.add((node as IdentifierNode).name);
		}

		for (const key in node) {
			const value = (node as ASTNode & { [prop: string]: unknown })[key];

			if (Array.isArray(value)) {
				for (const item of value) {
					if (item && typeof item === 'object' && 'type' in item) {
						this.collectIdentifiersForSuppression(item as ASTNode, out);
					}
				}
			} else if (value && typeof value === 'object' && 'type' in value) {
				this.collectIdentifiersForSuppression(value as ASTNode, out);
			}
		}
	}

	/**
	 * 分析函数声明
	 * @private
	 */
	private analyzeFunctionDeclaration(
		node: FunctionDeclarationNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 将函数名添加到当前作用域
		if (node.id) {
			currentScope.variables.add(node.id.name);
		}

		// 创建函数作用域
		const functionScope: ScopeInfo = {
			type: 'function',
			variables: new Set(),
			instanceAliases: new Map(),
			parent: currentScope
		};

		// 添加内置标识符到函数作用域
		this.addBuiltinIdentifiers(functionScope);

		// 添加函数参数到函数作用域
		for (const param of node.params) {
			if (param.type === ASTNodeType.IDENTIFIER) {
				functionScope.variables.add((param as IdentifierNode).name);
			} else if (param.type === ASTNodeType.ASSIGNMENT_PATTERN) {
				const assignmentPattern = param as AssignmentPatternNode;
				if (assignmentPattern.left.type === ASTNodeType.IDENTIFIER) {
					functionScope.variables.add((assignmentPattern.left as IdentifierNode).name);
				}
			}
		}

		// 分析函数体
		this.analyzeNode(node.body, functionScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析函数表达式
	 * @private
	 */
	private analyzeFunctionExpression(
		node: FunctionExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 创建函数作用域
		const functionScope: ScopeInfo = {
			type: 'function',
			variables: new Set(),
			instanceAliases: new Map(),
			parent: currentScope
		};

		// 添加内置标识符到函数作用域
		this.addBuiltinIdentifiers(functionScope);

		// 如果有函数名，添加到函数作用域（函数表达式的名称在函数内部可见）
		if (node.id) {
			functionScope.variables.add(node.id.name);
		}

		// 添加函数参数到函数作用域
		for (const param of node.params) {
			if (param.type === ASTNodeType.IDENTIFIER) {
				functionScope.variables.add((param as IdentifierNode).name);
			} else if (param.type === ASTNodeType.ASSIGNMENT_PATTERN) {
				const assignmentPattern = param as AssignmentPatternNode;
				if (assignmentPattern.left.type === ASTNodeType.IDENTIFIER) {
					functionScope.variables.add((assignmentPattern.left as IdentifierNode).name);
				}
			}
		}

		// 分析函数体
		this.analyzeNode(node.body, functionScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析箭头函数表达式
	 * @private
	 */
	private analyzeArrowFunctionExpression(
		node: ArrowFunctionExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 创建函数作用域
		const functionScope: ScopeInfo = {
			type: 'function',
			variables: new Set(),
			instanceAliases: new Map(),
			parent: currentScope
		};

		// 添加内置标识符到函数作用域
		this.addBuiltinIdentifiers(functionScope);

		// 添加函数参数到函数作用域
		for (const param of node.params) {
			if (param.type === ASTNodeType.IDENTIFIER) {
				functionScope.variables.add((param as IdentifierNode).name);
			} else if (param.type === ASTNodeType.ASSIGNMENT_PATTERN) {
				const assignmentPattern = param as AssignmentPatternNode;
				if (assignmentPattern.left.type === ASTNodeType.IDENTIFIER) {
					functionScope.variables.add((assignmentPattern.left as IdentifierNode).name);
				}
			}
		}

		// 分析函数体
		this.analyzeNode(node.body, functionScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析类声明
	 * @private
	 */
	private analyzeClassDeclaration(
		node: ClassDeclarationNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 将类名添加到当前作用域
		currentScope.variables.add(node.id.name);

		// 分析父类（如果有）
		if (node.superClass) {
			this.analyzeNode(node.superClass, currentScope, registeredInstances, errors, warnings);
		}

		// 分析类体
		this.analyzeNode(node.body, currentScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析类表达式
	 * @private
	 */
	private analyzeClassExpression(
		node: ClassExpressionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 如果有类名，添加到当前作用域
		if (node.id) {
			currentScope.variables.add(node.id.name);
		}

		// 分析父类（如果有）
		if (node.superClass) {
			this.analyzeNode(node.superClass, currentScope, registeredInstances, errors, warnings);
		}

		// 分析类体
		this.analyzeNode(node.body, currentScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析方法定义
	 * @private
	 */
	private analyzeMethodDefinition(
		node: MethodDefinitionNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 方法名不需要检查是否已定义，因为它是方法定义的一部分
		// 直接分析方法的函数体
		this.analyzeNode(node.value, currentScope, registeredInstances, errors, warnings);
	}

	/**
	 * 分析 try 语句
	 * @private
	 */
	private analyzeTryStatement(
		node: TryStatementNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 分析 try 块
		this.analyzeNode(node.block, currentScope, registeredInstances, errors, warnings);

		// 分析 catch 子句（如果有）
		if (node.handler) {
			this.analyzeNode(node.handler, currentScope, registeredInstances, errors, warnings);
		}

		// 分析 finally 块（如果有）
		if (node.finalizer) {
			this.analyzeNode(node.finalizer, currentScope, registeredInstances, errors, warnings);
		}
	}

	/**
	 * 分析 catch 子句
	 * @private
	 */
	private analyzeCatchClause(
		node: CatchClauseNode,
		currentScope: ScopeInfo,
		registeredInstances: Map<string, InstanceInvoker>,
		errors: CompileErrorDetail[],
		warnings: CompileErrorDetail[]
	): void {
		// 创建 catch 块作用域
		const catchScope: ScopeInfo = {
			type: 'block',
			variables: new Set(),
			parent: currentScope
		};

		// 如果有 catch 参数，添加到 catch 作用域
		if (node.param) {
			catchScope.variables.add(node.param.name);
		}

		// 分析 catch 块体
		this.analyzeNode(node.body, catchScope, registeredInstances, errors, warnings);
	}

	/**
	 * 创建位置信息
	 * @private
	 */
	private createLocation(node: ASTNode): CompileErrorLocation {
		return {
			line: node.line,
			column: node.column,
			start: node.start,
			end: node.end
		};
	}
}
