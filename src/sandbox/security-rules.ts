/**
 * 沙箱安全规则定义
 * 
 * 定义了 JavaScript 代码执行沙箱的所有安全规则，
 * 实现零容忍的安全策略，确保 100% 拦截所有危险操作。
 * 
 * 安全原则：
 * - 默认拒绝：所有未明确允许的操作都被禁止
 * - 白名单机制：只允许预定义的安全 API
 * - 静态检查：在解析阶段就拦截危险语法
 * - 运行时验证：执行时进行二次安全检查
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ASTNodeType } from 'ai-forge-parser';
import type { ASTNode, IdentifierNode, MemberExpressionNode } from 'ai-forge-parser';

import {
	SecurityRule,
	SecurityRuleType
} from './types';

/**
 * 禁止的关键字列表
 */
export const FORBIDDEN_KEYWORDS = new Set([
	// 函数定义
	'function',
	'async',
	'yield',
	'generator',

	// 类和构造器
	'class',
	'extends',
	'super',
	'static',
	'new',

	// 模块系统
	'import',
	'export',
	'require',
	'module',

	// 错误处理（部分）
	'throw', // 允许在特定上下文中使用

	// 调试
	'debugger',

	// 严格模式控制
	'with',

	// 其他危险关键字
	'eval'
]);

/**
 * 禁止的全局标识符列表
 */
export const FORBIDDEN_GLOBALS = new Set([
	// 全局对象
	'window',
	'document',
	'global',
	'globalThis',
	'self',
	'parent',
	'top',
	'frames',

	// Node.js 全局变量
	'process',
	'Buffer',
	'__dirname',
	'__filename',
	'require',
	'module',
	'exports',

	// 危险函数
	'eval',
	'Function',
	'setTimeout',
	'setInterval',
	'setImmediate',
	'clearTimeout',
	'clearInterval',
	'clearImmediate',
	'requestAnimationFrame',
	'cancelAnimationFrame',

	// 构造器
	'Error',
	'TypeError',
	'ReferenceError',
	'SyntaxError',
	'RangeError',
	'URIError',
	'EvalError',

	// 反射 API
	'Reflect',
	'Proxy',

	// WebAssembly
	'WebAssembly',

	// 其他危险 API
	'XMLHttpRequest',
	'fetch',
	'WebSocket',
	'EventSource',
	'Worker',
	'SharedWorker',
	'ServiceWorker',
	'importScripts'
]);

/**
 * 禁止的对象属性访问
 */
export const FORBIDDEN_PROPERTIES = new Set([
	// 原型操作
	'__proto__',
	'prototype',
	'constructor',

	// 函数属性
	'call',
	'apply',
	'bind',
	'caller',
	'callee',
	'arguments',

	// 对象描述符
	'defineProperty',
	'defineProperties',
	'getOwnPropertyDescriptor',
	'getOwnPropertyDescriptors',
	'getPrototypeOf',
	'setPrototypeOf',
	'isExtensible',
	'preventExtensions',
	'seal',
	'freeze',
	'isFrozen',
	'isSealed',

	// 危险的字符串方法
	'fontcolor',
	'fontsize',
	'link',
	'anchor',

	// 其他危险属性
	'valueOf',
	'toString' // 在某些上下文中可能危险
]);

/**
 * 允许的安全 API 白名单
 */
export const ALLOWED_APIS = new Map([
	// 控制台输出
	['console', new Set(['log', 'warn', 'error', 'info', 'debug', 'trace'])],

	// JSON 操作
	['JSON', new Set(['parse', 'stringify'])],

	// 数学运算
	['Math', new Set([
		'abs', 'acos', 'acosh', 'asin', 'asinh', 'atan', 'atan2', 'atanh',
		'cbrt', 'ceil', 'clz32', 'cos', 'cosh', 'exp', 'expm1', 'floor',
		'fround', 'hypot', 'imul', 'log', 'log10', 'log1p', 'log2',
		'max', 'min', 'pow', 'random', 'round', 'sign', 'sin', 'sinh',
		'sqrt', 'tan', 'tanh', 'trunc', 'E', 'LN10', 'LN2', 'LOG10E',
		'LOG2E', 'PI', 'SQRT1_2', 'SQRT2'
	])],

	// 数字操作
	['Number', new Set([
		'isFinite', 'isInteger', 'isNaN', 'isSafeInteger', 'parseFloat', 'parseInt',
		'EPSILON', 'MAX_SAFE_INTEGER', 'MAX_VALUE', 'MIN_SAFE_INTEGER', 'MIN_VALUE',
		'NEGATIVE_INFINITY', 'POSITIVE_INFINITY', 'NaN'
	])],

	// 字符串方法（安全子集）
	['String', new Set([
		'charAt', 'charCodeAt', 'codePointAt', 'concat', 'endsWith', 'includes',
		'indexOf', 'lastIndexOf', 'localeCompare', 'match', 'normalize',
		'padEnd', 'padStart', 'repeat', 'replace', 'search', 'slice',
		'split', 'startsWith', 'substring', 'toLowerCase', 'toUpperCase',
		'trim', 'trimEnd', 'trimStart', 'valueOf', 'fromCharCode', 'fromCodePoint'
	])],

	// 数组方法（安全子集）
	['Array', new Set([
		'concat', 'every', 'filter', 'find', 'findIndex', 'forEach', 'includes',
		'indexOf', 'join', 'lastIndexOf', 'map', 'reduce', 'reduceRight',
		'reverse', 'slice', 'some', 'sort', 'splice', 'push', 'pop',
		'shift', 'unshift', 'isArray', 'from', 'of'
	])],

	// 对象方法（安全子集）
	['Object', new Set([
		'assign', 'create', 'entries', 'keys', 'values', 'hasOwnProperty',
		'propertyIsEnumerable', 'is', 'getOwnPropertyNames'
	])],

	// 日期操作（只读）
	['Date', new Set([
		'now', 'parse', 'UTC', 'getDate', 'getDay', 'getFullYear',
		'getHours', 'getMilliseconds', 'getMinutes', 'getMonth',
		'getSeconds', 'getTime', 'getTimezoneOffset', 'getUTCDate',
		'getUTCDay', 'getUTCFullYear', 'getUTCHours', 'getUTCMilliseconds',
		'getUTCMinutes', 'getUTCMonth', 'getUTCSeconds', 'toDateString',
		'toISOString', 'toJSON', 'toLocaleDateString', 'toLocaleString',
		'toLocaleTimeString', 'toString', 'toTimeString', 'toUTCString',
		'valueOf'
	])],

	// Promise 操作（受限）
	['Promise', new Set(['resolve', 'reject', 'all', 'race', 'allSettled'])]
]);

/**
 * 核心安全规则定义
 */
export const CORE_SECURITY_RULES: SecurityRule[] = [
	// 禁止函数定义
	{
		type: SecurityRuleType.FORBIDDEN_KEYWORD,
		name: 'no-function-definition',
		description: 'Function definitions are not allowed',
		pattern: /\b(?:function|async\s+function|function\*|async\s+function\*)\b/,
		enabled: true,
		severity: 'error',
		customCheck: (node: ASTNode) => {
			if (node.type === ASTNodeType.IDENTIFIER) {
				const identifier = node as IdentifierNode;
				if (identifier.name === 'function' || identifier.name === 'async') {
					return {
						rule: CORE_SECURITY_RULES.find(r => r.name === 'no-function-definition')!,
						node
					};
				}
			}
			return null;
		}
	},

	// 禁止箭头函数
	{
		type: SecurityRuleType.FORBIDDEN_SYNTAX,
		name: 'no-arrow-function',
		description: 'Arrow functions are not allowed',
		pattern: /=>/,
		enabled: true,
		severity: 'error'
	},

	// 禁止类定义
	{
		type: SecurityRuleType.FORBIDDEN_KEYWORD,
		name: 'no-class-definition',
		description: 'Class definitions are not allowed',
		pattern: /\bclass\b/,
		enabled: true,
		severity: 'error'
	},

	// 禁止 new 操作符（除了基本类型）
	{
		type: SecurityRuleType.FORBIDDEN_KEYWORD,
		name: 'no-new-operator',
		description: '`new` operator is not allowed',
		pattern: /\bnew\b/,
		enabled: true,
		severity: 'error',
		customCheck: (node: ASTNode) => {
			// 只检查包含 'new' 关键字的节点
			if (node.type === ASTNodeType.IDENTIFIER) {
				const identifier = node as IdentifierNode;
				if (identifier.name === 'new') {
					return {
						rule: CORE_SECURITY_RULES.find(r => r.name === 'no-new-operator')!,
						node
					};
				}
			}

			// 对于其他节点类型，不进行检查
			return null;
		}
	},

	// 禁止全局对象访问
	{
		type: SecurityRuleType.FORBIDDEN_IDENTIFIER,
		name: 'no-global-access',
		description: 'Access to global objects is not allowed',
		pattern: '',
		enabled: true,
		severity: 'error',
		customCheck: (node: ASTNode) => {
			if (node.type === ASTNodeType.IDENTIFIER) {
				const identifier = node as IdentifierNode;
				if (FORBIDDEN_GLOBALS.has(identifier.name)) {
					return {
						rule: CORE_SECURITY_RULES.find(r => r.name === 'no-global-access')!,
						node
					};
				}
			}
			return null;
		}
	},

	// 禁止危险属性访问
	{
		type: SecurityRuleType.FORBIDDEN_PROPERTY_ACCESS,
		name: 'no-dangerous-property',
		description: 'Access to dangerous properties is not allowed',
		pattern: '',
		enabled: true,
		severity: 'error',
		customCheck: (node: ASTNode) => {
			if (node.type === ASTNodeType.MEMBER_EXPRESSION) {
				const member = node as MemberExpressionNode;
				if (!member.computed && member.property.type === ASTNodeType.IDENTIFIER) {
					const property = member.property as IdentifierNode;
					if (FORBIDDEN_PROPERTIES.has(property.name)) {
						return {
							rule: CORE_SECURITY_RULES.find(r => r.name === 'no-dangerous-property')!,
							node
						};
					}
				}
			}
			return null;
		}
	},

	// 禁止 eval 和动态代码执行
	{
		type: SecurityRuleType.FORBIDDEN_FUNCTION_CALL,
		name: 'no-eval',
		description: '`eval` and dynamic code execution are not allowed',
		pattern: /\beval\b/,
		enabled: true,
		severity: 'error'
	},

	// 禁止 with 语句
	{
		type: SecurityRuleType.FORBIDDEN_KEYWORD,
		name: 'no-with-statement',
		description: '`with` statements are not allowed',
		pattern: /\bwith\b/,
		enabled: true,
		severity: 'error'
	},

	// 禁止 debugger 语句
	{
		type: SecurityRuleType.FORBIDDEN_KEYWORD,
		name: 'no-debugger',
		description: '`debugger` statements are not allowed',
		pattern: /\bdebugger\b/,
		enabled: true,
		severity: 'error'
	}
];

/**
 * 获取所有安全规则
 */
export function getAllSecurityRules(): SecurityRule[] {
	return [...CORE_SECURITY_RULES];
}

/**
 * 检查标识符是否被禁止
 */
export function isForbiddenIdentifier(name: string): boolean {
	return FORBIDDEN_GLOBALS.has(name) || FORBIDDEN_KEYWORDS.has(name);
}

/**
 * 检查属性访问是否被禁止
 */
export function isForbiddenProperty(property: string): boolean {
	return FORBIDDEN_PROPERTIES.has(property);
}

/**
 * 检查 API 调用是否被允许
 */
export function isAllowedAPI(object: string, method: string): boolean {
	const allowedMethods = ALLOWED_APIS.get(object);
	return allowedMethods ? allowedMethods.has(method) : false;
}

/**
 * 获取允许的 API 列表
 */
export function getAllowedAPIs(): Map<string, Set<string>> {
	return new Map(ALLOWED_APIS);
}
