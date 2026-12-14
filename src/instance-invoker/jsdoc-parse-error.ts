/**
 * JSDoc 解析错误类
 * 当解析 JSDoc 注释时遇到错误（如参数名无效）时抛出此错误
 */
export class JSDocParseError extends Error {
	/** 错误代码 */
	public readonly code: string = 'JSDOC_PARSE_ERROR';

	/** 错误类别 */
	public readonly category: string = 'parsing';

	/** 方法名（如果已知） */
	public readonly methodName?: string;

	/** 参数名（如果错误与参数相关） */
	public readonly parameterName?: string;

	constructor(message: string, methodName?: string, parameterName?: string) {
		super(message);
		this.name = 'JSDocParseError';
		this.methodName = methodName;
		this.parameterName = parameterName;

		// 确保错误堆栈正确显示（Node.js 环境）
		try {
			const errorConstructor = Error as ErrorConstructor & {
				// 使用宽泛的构造函数类型，避免对错误类构造签名做过度假设
				captureStackTrace?: (target: object, constructor: new (...args: never[]) => Error) => void;
			};

			// 仅用于标记构造函数，不依赖其参数签名
			errorConstructor.captureStackTrace?.(this, JSDocParseError);
		} catch {
			// 忽略错误，在某些环境中可能不支持
		}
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
			methodName: this.methodName,
			parameterName: this.parameterName
		};
	}
}

