import { InterfaceValidationResult, InterfaceValidationErrorDetail } from './types';

/**
 * 接口验证错误类
 * 当类实例不满足期望的接口时抛出此错误
 */
export class InterfaceValidationError extends Error {
	/** 验证结果详情 */
	public readonly validationResult: InterfaceValidationResult;

	/** 错误代码 */
	public readonly code: string = 'INTERFACE_VALIDATION_FAILED';

	/** 错误类别 */
	public readonly category: string = 'validation';

	constructor(validationResult: InterfaceValidationResult, customMessage?: string) {
		const message = customMessage || InterfaceValidationError.createDefaultMessage(validationResult);
		super(message);

		this.name = 'InterfaceValidationError';
		this.validationResult = validationResult;

		// 确保错误堆栈正确显示（Node.js 环境）
		try {
			const errorConstructor = Error as ErrorConstructor & {
				// 使用宽泛的构造函数类型，避免对错误类构造签名做过度假设
				captureStackTrace?: (target: object, constructor: new (...args: never[]) => Error) => void;
			};

			// 仅用于标记构造函数，不依赖其参数签名
			errorConstructor.captureStackTrace?.(this, InterfaceValidationError);
		} catch {
			// 忽略错误，在某些环境中可能不支持
		}
	}

	/**
	 * 创建默认错误消息
	 * @private
	 */
	private static createDefaultMessage(validationResult: InterfaceValidationResult): string {
		const { errors, missingMethods, missingProperties } = validationResult;

		if (errors.length === 0) {
			return 'INTERFACE_VALIDATION_FAILED';
		}

		const parts: string[] = [];

		if (missingMethods.length > 0) {
			parts.push(`MISSING_METHODS:${missingMethods.join(',')}`);
		}

		if (missingProperties.length > 0) {
			parts.push(`MISSING_PROPERTIES:${missingProperties.join(',')}`);
		}

		// 添加其他类型的错误
		const otherErrors = errors.filter(e =>
			e.type !== 'MISSING_METHOD' && e.type !== 'MISSING_PROPERTY'
		);

		if (otherErrors.length > 0) {
			const errorCodes = otherErrors.map(e => `${e.type}:${e.name}`).join(',');
			parts.push(`OTHER_ERRORS:${errorCodes}`);
		}

		return parts.join('|');
	}

	/**
	 * 获取错误统计信息
	 */
	getErrorCounts(): { missingMethods: number; missingProperties: number; otherErrors: number } {
		const { missingMethods, missingProperties, errors } = this.validationResult;

		const otherErrorCount = errors.length - missingMethods.length - missingProperties.length;

		return {
			missingMethods: missingMethods.length,
			missingProperties: missingProperties.length,
			otherErrors: otherErrorCount
		};
	}



	/**
	 * 获取缺失的方法列表
	 */
	getMissingMethods(): string[] {
		return this.validationResult.missingMethods;
	}

	/**
	 * 获取缺失的属性列表
	 */
	getMissingProperties(): string[] {
		return this.validationResult.missingProperties;
	}

	/**
	 * 检查是否有特定类型的错误
	 */
	hasErrorType(errorType: string): boolean {
		return this.validationResult.errors.some(error => error.type === errorType);
	}

	/**
	 * 获取特定类型的错误
	 */
	getErrorsByType(errorType: string): InterfaceValidationErrorDetail[] {
		return this.validationResult.errors.filter(error => error.type === errorType);
	}

	/**
	 * 转换为 JSON 格式（用于序列化）
	 */
	toJSON(): Record<string, unknown> {
		return {
			name: this.name,
			message: this.message,
			code: this.code,
			category: this.category,
			validationResult: {
				isValid: this.validationResult.isValid,
				errors: this.validationResult.errors,
				missingMethods: this.validationResult.missingMethods,
				missingProperties: this.validationResult.missingProperties,
				availableMethods: this.validationResult.availableMethods,
				availableProperties: this.validationResult.availableProperties
			},
			errorCounts: this.getErrorCounts()
		};
	}

}
