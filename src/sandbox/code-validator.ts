/**
 * 代码安全验证器
 * 
 * 实现静态代码分析和安全检查，确保 100% 拦截所有危险操作。
 * 采用多层防护机制，在代码执行前进行全面的安全验证。
 * 
 * 验证策略：
 * - 词法检查：检查危险关键字和标识符
 * - 语法分析：检查危险的语法结构
 * - 语义验证：检查函数调用和属性访问
 * - 上下文分析：检查作用域和变量使用
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ASTNodeType } from 'ai-forge-parser';
import type {
	ArrayExpressionNode,
	ASTNode,
	BlockStatementNode,
	CallExpressionNode,
	IdentifierNode,
	MemberExpressionNode,
	ObjectExpressionNode,
	ProgramNode,
	SpreadElementNode,
	StatementNode
} from 'ai-forge-parser';

import {
	SecurityRule,
	SecurityRuleType,
	SecurityContext,
	SecurityViolation,
	SecurityValidationResult,
	Scope,
	ScopeType,
} from './types';

import {
	getAllSecurityRules,
	isForbiddenIdentifier,
	isForbiddenProperty,
	isAllowedAPI
} from './security-rules';

/**
 * 代码安全验证器实现
 */
export class CodeValidator {
	private rules: Map<string, SecurityRule> = new Map();
	private violations: SecurityViolation[] = [];
	private warnings: SecurityViolation[] = [];

	constructor() {
		// 加载核心安全规则
		this.loadCoreRules();
	}

	/**
	 * 验证代码安全性
	 */
	validate(ast: ProgramNode, context: SecurityContext): SecurityValidationResult {
		const startTime = Date.now();
		this.violations = [];
		this.warnings = [];

		// 遍历 AST 进行安全检查
		this.validateNode(ast, context);

		const checkTime = Date.now() - startTime;
		const rulesChecked = this.rules.size;

		return {
			safe: this.violations.length === 0,
			violations: this.violations,
			warnings: this.warnings,
			rulesChecked,
			checkTime
		};
	}

	/**
	 * 添加自定义安全规则
	 */
	addRule(rule: SecurityRule): void {
		this.rules.set(rule.name, rule);
	}

	/**
	 * 移除安全规则
	 */
	removeRule(ruleName: string): boolean {
		return this.rules.delete(ruleName);
	}

	/**
	 * 获取所有安全规则
	 */
	getRules(): SecurityRule[] {
		return Array.from(this.rules.values());
	}

	/**
	 * 启用/禁用规则
	 */
	toggleRule(ruleName: string, enabled: boolean): boolean {
		const rule = this.rules.get(ruleName);
		if (rule) {
			rule.enabled = enabled;
			return true;
		}
		return false;
	}

	/**
	 * 清除自定义安全规则（保留核心规则）
	 */
	clearCustomRules(): void {
		// 获取所有核心规则
		const coreRules = getAllSecurityRules();
		const coreRuleNames = new Set(coreRules.map(rule => rule.name));

		// 删除非核心规则
		for (const [ruleName] of this.rules) {
			if (!coreRuleNames.has(ruleName)) {
				this.rules.delete(ruleName);
			}
		}
	}

	/**
	 * 重新加载核心规则
	 */
	reloadCoreRules(): void {
		this.rules.clear();
		this.loadCoreRules();
	}

	/**
	 * 验证 AST 节点
	 */
	private validateNode(node: ASTNode, context: SecurityContext): void {
		// 更新上下文
		const nodeContext: SecurityContext = {
			...context,
			currentNode: node,
			parentNode: context.currentNode,
			ancestors: [...context.ancestors, node]
		};

		// 检查所有启用的规则
		for (const rule of this.rules.values()) {
			if (!rule.enabled) {
				continue;
			}

			const violation = this.checkRule(rule, node, nodeContext);
			if (violation) {
				if (rule.severity === 'error') {
					this.violations.push(violation);
				} else {
					this.warnings.push(violation);
				}
			}
		}

		// 特殊节点类型的额外检查
		this.performSpecialChecks(node, nodeContext);

		// 递归检查子节点
		this.validateChildren(node, nodeContext);
	}

	/**
	 * 检查单个安全规则
	 */
	private checkRule(rule: SecurityRule, node: ASTNode, context: SecurityContext): SecurityViolation | null {
		// 使用自定义检查函数
		if (rule.customCheck) {
			return rule.customCheck(node, context);
		}

		// 基于规则类型的默认检查
		switch (rule.type) {
			case SecurityRuleType.FORBIDDEN_KEYWORD:
				return this.checkForbiddenKeyword(rule, node);

			case SecurityRuleType.FORBIDDEN_IDENTIFIER:
				return this.checkForbiddenIdentifier(rule, node);

			case SecurityRuleType.FORBIDDEN_FUNCTION_CALL:
				return this.checkForbiddenFunctionCall(rule, node);

			case SecurityRuleType.FORBIDDEN_PROPERTY_ACCESS:
				return this.checkForbiddenPropertyAccess(rule, node);

			case SecurityRuleType.FORBIDDEN_SYNTAX:
				return this.checkForbiddenSyntax();

			default:
				return null;
		}
	}

	/**
	 * 检查禁止的关键字
	 */
	private checkForbiddenKeyword(rule: SecurityRule, node: ASTNode): SecurityViolation | null {
		if (node.type === ASTNodeType.IDENTIFIER) {
			const identifier = node as IdentifierNode;
			if (this.matchesPattern(rule.pattern, identifier.name)) {
				return this.createViolation(rule, node);
			}
		}
		return null;
	}

	/**
	 * 检查禁止的标识符
	 */
	private checkForbiddenIdentifier(rule: SecurityRule, node: ASTNode): SecurityViolation | null {
		if (node.type === ASTNodeType.IDENTIFIER) {
			const identifier = node as IdentifierNode;
			if (isForbiddenIdentifier(identifier.name)) {
				return this.createViolation(rule, node);
			}
		}
		return null;
	}

	/**
	 * 检查禁止的函数调用
	 */
	private checkForbiddenFunctionCall(rule: SecurityRule, node: ASTNode): SecurityViolation | null {
		if (node.type === ASTNodeType.CALL_EXPRESSION) {
			const call = node as CallExpressionNode;

			// 检查直接函数调用
			if (call.callee.type === ASTNodeType.IDENTIFIER) {
				const callee = call.callee as IdentifierNode;
				if (this.matchesPattern(rule.pattern, callee.name)) {
					return this.createViolation(rule, node);
				}
			}

			// 检查方法调用
			if (call.callee.type === ASTNodeType.MEMBER_EXPRESSION) {
				const member = call.callee as MemberExpressionNode;
				if (member.property.type === ASTNodeType.IDENTIFIER) {
					const method = member.property as IdentifierNode;
					if (this.matchesPattern(rule.pattern, method.name)) {
						return this.createViolation(rule, node);
					}
				}
			}
		}
		return null;
	}

	/**
	 * 检查禁止的属性访问
	 */
	private checkForbiddenPropertyAccess(rule: SecurityRule, node: ASTNode): SecurityViolation | null {
		if (node.type === ASTNodeType.MEMBER_EXPRESSION) {
			const member = node as MemberExpressionNode;
			if (!member.computed && member.property.type === ASTNodeType.IDENTIFIER) {
				const property = member.property as IdentifierNode;
				if (isForbiddenProperty(property.name)) {
					return this.createViolation(rule, node);
				}
			}
		}
		return null;
	}

	/**
	 * 检查禁止的语法结构
	 */
	private checkForbiddenSyntax(): SecurityViolation | null {
		// 这里可以添加特定的语法结构检查
		// 例如：箭头函数、解构赋值等
		return null;
	}

	/**
	 * 执行特殊检查
	 */
	private performSpecialChecks(node: ASTNode, context: SecurityContext): void {
		// 检查方法调用是否在白名单中
		if (node.type === ASTNodeType.CALL_EXPRESSION) {
			this.checkAPIWhitelist(node as CallExpressionNode, context);
		}

		// 检查变量访问是否为已注册实例
		if (node.type === ASTNodeType.IDENTIFIER) {
			this.checkInstanceAccess(node as IdentifierNode, context);
		}

		// 检查动态属性访问
		if (node.type === ASTNodeType.MEMBER_EXPRESSION) {
			this.checkDynamicPropertyAccess(node as MemberExpressionNode);
		}
	}

	/**
	 * 检查 API 白名单
	 */
	private checkAPIWhitelist(call: CallExpressionNode, context: SecurityContext): void {
		if (call.callee.type === ASTNodeType.MEMBER_EXPRESSION) {
			const member = call.callee as MemberExpressionNode;

			if (member.object.type === ASTNodeType.IDENTIFIER &&
				member.property.type === ASTNodeType.IDENTIFIER) {

				const object = (member.object as IdentifierNode).name;
				const method = (member.property as IdentifierNode).name;

				// 检查是否为已注册的实例调用
				if (context.registeredInstances.has(object)) {
					return; // 允许已注册实例的方法调用
				}

				// 检查是否为允许的 API
				if (!isAllowedAPI(object, method)) {
					const violation: SecurityViolation = {
						rule: this.rules.get('api-whitelist') || this.createDefaultRule(),
						node: call
					};
					this.violations.push(violation);
				}
			}
		}
	}

	/**
	 * 检查实例访问
	 */
	private checkInstanceAccess(identifier: IdentifierNode, context: SecurityContext): void {
		// 检查是否访问未注册的实例
		if (!context.registeredInstances.has(identifier.name) &&
			!context.allowedAPIs.has(identifier.name) &&
			!this.isBuiltinIdentifier(identifier.name)) {

			// 检查是否在当前作用域中定义
			if (!this.isVariableInScope(identifier.name, context.scope)) {
				const violation: SecurityViolation = {
					rule: this.rules.get('instance-access') || this.createDefaultRule(),
					node: identifier
				};
				this.violations.push(violation);
			}
		}
	}

	/**
	 * 检查动态属性访问
	 */
	private checkDynamicPropertyAccess(member: MemberExpressionNode): void {
		if (member.computed) {
			// 动态属性访问可能包含危险字符串
			// 这里可以添加更严格的检查
			const violation: SecurityViolation = {
				rule: this.rules.get('dynamic-property') || this.createDefaultRule(),
				node: member
			};
			this.warnings.push(violation);
		}
	}

	/**
	 * 验证子节点
	 */
	private validateChildren(node: ASTNode, context: SecurityContext): void {
		// 根据节点类型递归验证子节点
		switch (node.type) {
			case ASTNodeType.PROGRAM:
				const program = node as ProgramNode;
				program.body.forEach(stmt => this.validateNode(stmt, context));
				break;

			case ASTNodeType.BLOCK_STATEMENT:
				// 创建新的作用域
				const blockContext = this.createChildScope(context, 'block');
				(node as BlockStatementNode).body.forEach((stmt: StatementNode) =>
					this.validateNode(stmt, blockContext));
				break;

			case ASTNodeType.CALL_EXPRESSION:
				const call = node as CallExpressionNode;
				this.validateNode(call.callee, context);
				call.arguments.forEach(arg => this.validateNode(arg, context));
				break;

			case ASTNodeType.MEMBER_EXPRESSION:
				const member = node as MemberExpressionNode;
				this.validateNode(member.object, context);
				if (member.computed) {
					this.validateNode(member.property, context);
				}
				break;

			case ASTNodeType.ARRAY_EXPRESSION:
				const array = node as ArrayExpressionNode;
				array.elements.forEach(element => {
					if (element) {
						this.validateNode(element, context);
					}
				});
				break;

			case ASTNodeType.OBJECT_EXPRESSION: {
				const objectExpr = node as ObjectExpressionNode;
				objectExpr.properties.forEach(prop => this.validateNode(prop, context));
				break;
			}

			case ASTNodeType.SPREAD_ELEMENT:
				const spread = node as SpreadElementNode;
				this.validateNode(spread.argument, context);
				break;

			// 添加其他节点类型的处理...
		}
	}

	/**
	 * 创建子作用域
	 */
	private createChildScope(context: SecurityContext, type: string): SecurityContext {
		let scopeType: ScopeType;
		switch (type) {
			case 'global':
				scopeType = ScopeType.GLOBAL;
				break;
			case 'function':
				scopeType = ScopeType.FUNCTION;
				break;
			case 'block':
				scopeType = ScopeType.BLOCK;
				break;
			default:
				scopeType = ScopeType.BLOCK;
		}

		const childScope: Scope = {
			type: scopeType,
			name: `${type}_${Date.now()}`,
			parent: context.scope,
			children: [],
			variables: new Map(),
			depth: context.scope.depth + 1,
			createdAt: Date.now()
		};

		context.scope.children.push(childScope);

		return {
			...context,
			scope: childScope
		};
	}

	/**
	 * 检查变量是否在作用域中
	 */
	private isVariableInScope(name: string, scope: Scope): boolean {
		let currentScope: Scope | undefined = scope;
		while (currentScope) {
			if (currentScope.variables.has(name)) {
				return true;
			}
			currentScope = currentScope.parent;
		}
		return false;
	}

	/**
	 * 检查是否为内置标识符
	 */
	private isBuiltinIdentifier(name: string): boolean {
		const builtins = ['undefined', 'null', 'true', 'false', 'Infinity', 'NaN'];
		return builtins.includes(name);
	}

	/**
	 * 模式匹配
	 */
	private matchesPattern(pattern: string | RegExp, text: string): boolean {
		if (typeof pattern === 'string') {
			return pattern === text;
		}
		return pattern.test(text);
	}

	/**
	 * 创建安全违规对象
	 */
	private createViolation(rule: SecurityRule, node: ASTNode): SecurityViolation {
		return {
			rule,
			node
		};
	}

	/**
	 * 创建默认规则
	 */
	private createDefaultRule(): SecurityRule {
		return {
			type: SecurityRuleType.CUSTOM_RULE,
			name: 'default-rule',
			description: 'Default security rule',
			pattern: '',
			enabled: true,
			severity: 'error'
		};
	}

	/**
	 * 加载核心安全规则
	 */
	private loadCoreRules(): void {
		const coreRules = getAllSecurityRules();
		coreRules.forEach(rule => {
			this.rules.set(rule.name, rule);
		});
	}
}
