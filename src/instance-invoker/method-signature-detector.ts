import { MethodParameterPattern, MethodSignatureInfo } from './types';

/**
 * 详细的方法签名信息接口（用于内部分析）
 */
export interface DetailedMethodSignatureInfo {
	exists: boolean;
	isFunction: boolean;
	isAsync: boolean;
	parameterCount: number;
	hasRestParameters: boolean;
	isArrowFunction: boolean;
	isNativeFunction: boolean;
	parameterNames?: string[];
}

/**
 * 参数分析结果接口
 */
interface ParameterAnalysisResult {
	count: number;
	hasRest: boolean;
	names: string[];
}

/**
 * Method Signature Detector for analyzing method signatures and determining parameter requirements
 * 方法签名检测器，用于分析方法签名和确定参数要求
 */
export class MethodSignatureDetector {
	/**
	 * 检测方法签名
	 * @param obj 目标对象
	 * @param methodName 方法名
	 * @returns 方法签名信息
	 */
	detectMethodSignature(obj: unknown, methodName: string): MethodSignatureInfo {
		// This method returns the simple interface for backward compatibility
		const detailedSignature = this.detectDetailedMethodSignature(obj, methodName);

		// Convert detailed signature to simple signature
		return {
			pattern: MethodParameterPattern.WRAPPER, // Default pattern
			parameterCount: detailedSignature.parameterCount,
			isSingleParameter: detailedSignature.parameterCount === 1
		};
	}

	/**
	 * 检测详细的方法签名信息
	 * @param obj 目标对象
	 * @param methodName 方法名
	 * @returns 详细的方法签名信息
	 */
	detectDetailedMethodSignature(obj: unknown, methodName: string): DetailedMethodSignatureInfo {
		const result: DetailedMethodSignatureInfo = {
			exists: false,
			isFunction: false,
			isAsync: false,
			parameterCount: 0,
			hasRestParameters: false,
			isArrowFunction: false,
			isNativeFunction: false
		};

		if (!obj || typeof obj !== 'object') {
			return result;
		}

		// 检查方法是否存在
		const method = (obj as Record<string, unknown>)[methodName];
		if (!method) {
			return result;
		}

		result.exists = true;

		// 检查是否为函数
		if (typeof method !== 'function') {
			return result;
		}

		result.isFunction = true;

		// 获取函数字符串表示
		const funcStr = method.toString();

		// 检测函数类型
		result.isArrowFunction = this.isArrowFunction(funcStr);
		result.isNativeFunction = this.isNativeFunction(funcStr);
		result.isAsync = this.isAsyncFunction(funcStr);

		// 检测参数信息
		const paramInfo = this.analyzeParameters(method as (...args: unknown[]) => unknown, funcStr);
		result.parameterCount = paramInfo.count;
		result.hasRestParameters = paramInfo.hasRest;
		result.parameterNames = paramInfo.names;

		return result;
	}

	/**
	 * 检查是否为箭头函数
	 * @private
	 */
	private isArrowFunction(funcStr: string): boolean {
		// 箭头函数包含 '=>' 且不是在字符串或注释中
		return funcStr.includes('=>') && !funcStr.startsWith('function');
	}

	/**
	 * 检查是否为原生函数
	 * @private
	 */
	private isNativeFunction(funcStr: string): boolean {
		return funcStr.includes('[native code]');
	}

	/**
	 * 检查是否为异步函数
	 * @private
	 */
	private isAsyncFunction(funcStr: string): boolean {
		// 检查函数字符串是否以 'async' 开头
		const trimmed = funcStr.trim();
		return trimmed.startsWith('async ') || trimmed.startsWith('async(') || trimmed.startsWith('async\n');
	}

	/**
	 * 分析函数参数
	 * @private
	 */
	private analyzeParameters(func: (...args: unknown[]) => unknown, funcStr: string): ParameterAnalysisResult {
		const result: ParameterAnalysisResult = {
			count: 0,
			hasRest: false,
			names: []
		};

		try {
			// 使用 Function.length 获取参数数量（不包括剩余参数）
			result.count = func.length;

			// 解析参数名称
			const paramNames = this.extractParameterNames(funcStr);
			result.names = paramNames;

			// 检查是否有剩余参数
			result.hasRest = this.hasRestParameters(funcStr);

			// 如果有剩余参数，实际参数数量可能更多
			if (result.hasRest) {
				result.count = Math.max(result.count, paramNames.length - 1);
			}

		} catch {
			// 如果解析失败，使用默认值
		}

		return result;
	}

	/**
	 * 提取参数名称
	 * @private
	 */
	private extractParameterNames(funcStr: string): string[] {
		try {
			// 移除注释和多余空白
			const cleaned = this.cleanFunctionString(funcStr);

			// 查找参数列表
			const paramMatch = this.findParameterList(cleaned);
			if (!paramMatch) {
				return [];
			}

			// 解析参数
			return this.parseParameterList(paramMatch);

		} catch {
			return [];
		}
	}

	/**
	 * 清理函数字符串
	 * @private
	 */
	private cleanFunctionString(funcStr: string): string {
		// 移除单行注释
		let cleaned = funcStr.replace(/\/\/.*$/gm, '');

		// 移除多行注释
		cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, '');

		// 规范化空白字符
		cleaned = cleaned.replace(/\s+/g, ' ').trim();

		return cleaned;
	}

	/**
	 * 查找参数列表
	 * @private
	 */
	private findParameterList(funcStr: string): string | null {
		// 对于箭头函数
		if (funcStr.includes('=>')) {
			const arrowIndex = funcStr.indexOf('=>');
			const beforeArrow = funcStr.substring(0, arrowIndex).trim();

			// 单参数箭头函数 (param => ...)
			if (!beforeArrow.includes('(')) {
				const parts = beforeArrow.split(/\s+/);
				const lastPart = parts[parts.length - 1];
				if (lastPart && !['async', 'function'].includes(lastPart)) {
					return lastPart;
				}
			}

			// 多参数箭头函数 ((param1, param2) => ...)
			const parenMatch = beforeArrow.match(/\(([^)]*)\)$/);
			if (parenMatch) {
				return parenMatch[1];
			}
		}

		// 对于普通函数
		const funcMatch = funcStr.match(/function[^(]*\(([^)]*)\)/);
		if (funcMatch) {
			return funcMatch[1];
		}

		// 对于方法定义
		const methodMatch = funcStr.match(/^\s*(?:async\s+)?[a-zA-Z_$][a-zA-Z0-9_$]*\s*\(([^)]*)\)/);
		if (methodMatch) {
			return methodMatch[1];
		}

		return null;
	}

	/**
	 * 解析参数列表
	 * @private
	 */
	private parseParameterList(paramStr: string): string[] {
		if (!paramStr || paramStr.trim() === '') {
			return [];
		}

		const params: string[] = [];
		const parts = paramStr.split(',');

		for (const part of parts) {
			const trimmed = part.trim();
			if (!trimmed) {
				continue;
			}

			// 提取参数名（移除默认值、类型注解等）
			const paramName = this.extractParameterName(trimmed);
			if (paramName) {
				params.push(paramName);
			}
		}

		return params;
	}

	/**
	 * 提取单个参数名
	 * @private
	 */
	private extractParameterName(paramStr: string): string | null {
		// 移除剩余参数标记
		let cleaned = paramStr.replace(/^\.\.\./, '');

		// 移除默认值 (param = defaultValue)
		const eqIndex = cleaned.indexOf('=');
		if (eqIndex !== -1) {
			cleaned = cleaned.substring(0, eqIndex);
		}

		// 移除类型注解 (param: type)
		const colonIndex = cleaned.indexOf(':');
		if (colonIndex !== -1) {
			cleaned = cleaned.substring(0, colonIndex);
		}

		// 移除解构赋值的大括号和中括号
		cleaned = cleaned.replace(/[{}[\]]/g, '');

		// 提取有效的标识符
		const match = cleaned.match(/[a-zA-Z_$][a-zA-Z0-9_$]*/);
		return match ? match[0] : null;
	}

	/**
	 * 检查是否有剩余参数
	 * @private
	 */
	private hasRestParameters(funcStr: string): boolean {
		const paramList = this.findParameterList(funcStr);
		return paramList ? paramList.includes('...') : false;
	}

	/**
	 * 获取方法签名的描述性信息
	 * @param signature 方法签名信息
	 * @returns 描述信息
	 */
	getSignatureDescription(signature: DetailedMethodSignatureInfo): string {
		if (!signature.exists) {
			return 'Method does not exist';
		}

		if (!signature.isFunction) {
			return 'Property is not a function';
		}

		const parts: string[] = [];

		if (signature.isAsync) {
			parts.push('async');
		}

		if (signature.isArrowFunction) {
			parts.push('arrow function');
		} else if (signature.isNativeFunction) {
			parts.push('native function');
		} else {
			parts.push('function');
		}

		const paramDesc = signature.hasRestParameters
			? `${signature.parameterCount}+ parameters`
			: `${signature.parameterCount} parameters`;

		parts.push(`(${paramDesc})`);

		if (signature.parameterNames && signature.parameterNames.length > 0) {
			parts.push(`[${signature.parameterNames.join(', ')}]`);
		}

		return parts.join(' ');
	}

	/**
	 * 判断多参数方法是否应该使用直接参数模式
	 * 这是关键的向后兼容性逻辑：只有在特定条件下才启用新的参数解包功能
	 * @param methodName 方法名
	 * @param typedMethod 方法函数
	 * @param jsdocParameterCount JSDoc定义的参数数量
	 * @returns 是否应该使用直接参数模式
	 */
	shouldUseDirectModeForMultiParameter(typedMethod: (...args: unknown[]) => unknown, jsdocParameterCount: number): boolean {
		// 策略1：如果函数参数数量与JSDoc参数数量匹配，且函数参数数量>1，使用DIRECT模式
		// 这表明方法确实期望多个独立参数，而不是包装器对象
		const functionParameterCount = typedMethod.length;

		// 核心判断：函数签名必须与JSDoc定义匹配
		// 例如：playAnimation(animationName, options) - 函数有2个参数，JSDoc也定义2个参数 → DIRECT
		// 例如：createUser(params) - 函数有1个参数，但JSDoc定义5个参数 → WRAPPER

		// 最终决策：智能策略，考虑默认参数的情况
		// 条件1：函数参数数量与JSDoc参数数量完全匹配且都>1 (理想情况)
		const exactMatch = functionParameterCount === jsdocParameterCount && functionParameterCount > 1;

		// 条件2：函数参数数量小于JSDoc参数数量，但JSDoc参数数量>1且函数参数数量>0 (有默认值的情况)
		// 这种情况下，如果JSDoc定义了多个参数，但函数只接受部分参数(其他有默认值)，仍然可能是DIRECT模式
		const hasDefaultParams = functionParameterCount < jsdocParameterCount &&
			jsdocParameterCount > 1 &&
			functionParameterCount > 0;

		// 条件3：特殊情况 - JSDoc参数数量为1且函数参数数量为0，单一可选参数的DIRECT模式
		// 条件4：特殊情况 - JSDoc参数数量为2且函数参数数量为0-1，很可能是有默认参数的DIRECT模式
		// 条件5：扩展情况 - JSDoc参数数量为3且函数参数数量为0-2，很可能是有默认参数的DIRECT模式
		// 条件6：更多情况 - JSDoc参数数量为4且函数参数数量为0-3，很可能是有默认参数的DIRECT模式
		const likelyDirectWithDefaults = (jsdocParameterCount === 1 && functionParameterCount === 0) || // 单一可选参数
			(jsdocParameterCount === 2 && functionParameterCount <= 1) ||
			(jsdocParameterCount === 3 && functionParameterCount <= 2) ||
			(jsdocParameterCount === 4 && functionParameterCount <= 3) ||
			(jsdocParameterCount > 1 && functionParameterCount === 0); // 所有参数都有默认值的情况

		// 关键修复：检查函数源码以确定是否为包装器模式
		// 如果函数使用解构赋值或参数名为'params'，则应该使用WRAPPER模式
		if (hasDefaultParams && likelyDirectWithDefaults) {
			try {
				const functionSource = typedMethod.toString();

				// 检查是否有解构赋值模式，这通常表示包装器模式
				if (functionSource.includes('const {') || functionSource.includes('let {') || functionSource.includes('var {')) {
					return false; // 使用WRAPPER模式
				}

				// 检查参数名是否为 'params'，这通常表示包装器模式
				const paramMatch = functionSource.match(/function\s*\([^)]*\)|^\s*\([^)]*\)\s*=>|\w+\s*\([^)]*\)/);
				if (paramMatch) {
					const paramSection = paramMatch[0];
					if (paramSection.includes('params')) {
						return false; // 使用WRAPPER模式
					}
				}
			} catch {
				// 如果无法分析源码，默认使用包装器模式（向后兼容）
				return false;
			}
		}

		let shouldUseDirect = exactMatch || (hasDefaultParams && likelyDirectWithDefaults) || likelyDirectWithDefaults;

		// 特殊处理：对于多参数方法，如果我们希望支持对象参数展开，
		// 应该优先使用 WRAPPER 模式，除非明确知道方法不支持对象参数
		//
		// 这里我们采用保守策略：对于多参数方法，默认使用 WRAPPER 模式
		// 以支持对象参数展开，除非有明确的证据表明应该使用 DIRECT 模式
		if (jsdocParameterCount > 1 && exactMatch) {
			// 对于多参数方法，即使参数数量匹配，也优先使用 WRAPPER 模式
			// 这样可以同时支持直接参数调用和对象参数展开
			shouldUseDirect = false;
		}

		return shouldUseDirect;
	}

	/**
	 * 检测单参数方法的参数模式
	 * @param methodName 方法名
	 * @param method 方法函数
	 * @returns 参数模式
	 */
	detectSingleParameterPattern(method: (...args: unknown[]) => unknown): MethodParameterPattern {
		// 分析函数源码来判断参数模式
		const functionSource = method.toString();

		// 检查是否有解构赋值模式，这通常表示包装器模式
		// 例如: function(params) { const { color } = params; }
		if (functionSource.includes('const {') || functionSource.includes('let {') || functionSource.includes('var {')) {
			return MethodParameterPattern.WRAPPER;
		}

		// 检查参数名是否为 'params'，这通常表示包装器模式
		const paramMatch = functionSource.match(/function\s*\([^)]*\)|^\s*\([^)]*\)\s*=>|\w+\s*\([^)]*\)/);
		if (paramMatch) {
			const paramSection = paramMatch[0];
			if (paramSection.includes('params')) {
				return MethodParameterPattern.WRAPPER;
			}
		}

		// 默认假设是直接参数模式（新的增强功能）
		return MethodParameterPattern.DIRECT;
	}
}