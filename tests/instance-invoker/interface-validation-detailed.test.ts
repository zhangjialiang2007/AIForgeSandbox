import {
	InstanceInvoker,
	InterfaceValidationError
} from '@/instance-invoker';
import { InterfaceValidationErrorType } from '@/instance-invoker/types';

/**
 * 复杂的测试类，用于测试各种接口验证场景
 */
class ComplexTestClass {
	/**
	 * 简单方法
	 * @param message 消息
	 * @returns 处理后的消息
	 */
	simpleMethod(message: string): string {
		return `Processed: ${message}`;
	}

	/**
	 * 多参数方法
	 * @param a 第一个参数
	 * @param b 第二个参数
	 * @param c 可选参数
	 * @returns 结果
	 */
	multiParamMethod(a: number, b: string, c?: boolean): string {
		return `${a}-${b}-${c || false}`;
	}

	/**
	 * 异步方法
	 * @param data 数据
	 * @returns Promise 结果
	 */
	async asyncMethod(data: unknown): Promise<unknown> {
		return { processed: data };
	}
}

/**
 * 部分实现的测试类
 */
class PartialTestClass {
	/**
	 * 简单方法
	 * @param message 消息
	 * @returns 处理后的消息
	 */
	simpleMethod(message: string): string {
		return `Processed: ${message}`;
	}

	// 缺少 multiParamMethod 和 asyncMethod
}

const complexJSDocContent = `
/**
 * 简单方法
 * @param {string} message - 消息
 * @returns {string} 处理后的消息
 * @public
 */
simpleMethod(message) { }

/**
 * 多参数方法
 * @param {number} a - 第一个参数
 * @param {string} b - 第二个参数
 * @param {boolean} [c] - 可选参数
 * @returns {string} 结果
 * @public
 */
multiParamMethod(a, b, c) { }

/**
 * 异步方法
 * @param {*} data - 数据
 * @returns {Promise<*>} Promise 结果
 * @async
 * @public
 */
asyncMethod(data) { }
`;

describe('InstanceInvoker - 详细接口验证测试', () => {
	let wrapper: InstanceInvoker;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
	});

	describe('错误信息质量测试', () => {
		test('应该提供清晰的缺失方法错误信息', () => {
			const testInstance = new PartialTestClass();
			wrapper.setInstance(testInstance);

			try {
				wrapper.updateClassDescription(complexJSDocContent, {
					validateInterface: true,
					throwOnValidationFailure: true
				});
				fail('应该抛出异常');
			} catch (error) {
				expect(error).toBeInstanceOf(InterfaceValidationError);
				const validationError = error as InterfaceValidationError;

				// 检查错误数据的结构化信息
				const validationResult = validationError.validationResult;
				expect(validationResult.isValid).toBe(false);
				expect(validationResult.errors.length).toBeGreaterThan(0);
				expect(validationResult.missingMethods).toContain('multiParamMethod');
				expect(validationResult.missingMethods).toContain('asyncMethod');

				// 检查错误统计
				const errorCounts = validationError.getErrorCounts();
				expect(errorCounts.missingMethods).toBeGreaterThan(0);

				// 检查错误详情
				const missingMethodErrors = validationResult.errors.filter(
					error => error.type === InterfaceValidationErrorType.MISSING_METHOD
				);
				expect(missingMethodErrors.length).toBeGreaterThan(0);

				const multiParamError = missingMethodErrors.find(error => error.name === 'multiParamMethod');
				expect(multiParamError).toBeDefined();
				expect(multiParamError?.expected).toContain('multiParamMethod');
				expect(multiParamError?.type).toBe(InterfaceValidationErrorType.MISSING_METHOD);
			}
		});

		test('应该提供结构化的错误数据', () => {
			const testInstance = new PartialTestClass();
			wrapper.setInstance(testInstance);

			try {
				wrapper.updateClassDescription(complexJSDocContent, {
					validateInterface: true,
					throwOnValidationFailure: true
				});
				fail('应该抛出异常');
			} catch (error) {
				const validationError = error as InterfaceValidationError;
				const errorCounts = validationError.getErrorCounts();

				expect(errorCounts.missingMethods).toBeGreaterThan(0);
				expect(validationError.getMissingMethods()).toContain('multiParamMethod');
				expect(validationError.getMissingMethods()).toContain('asyncMethod');
				expect(validationError.validationResult.errors.length).toBeGreaterThan(0);
			}
		});

		test('应该正确识别可用的方法和属性', () => {
			const testInstance = new PartialTestClass();
			wrapper.setInstance(testInstance);

			const result = wrapper.updateClassDescription(complexJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			});

			expect(result.validation.availableMethods).toContain('simpleMethod');
			expect(result.validation.availableMethods.length).toBeGreaterThan(0);

			// 验证可用方法列表
			expect(result.validation.availableMethods).toContain('simpleMethod');
			expect(result.validation.missingMethods.length).toBeGreaterThan(0);
			expect(result.validation.errors.length).toBeGreaterThan(0);
		});
	});

	describe('接口验证器独立测试', () => {
		test('应该正确创建期望的方法签名', () => {
			wrapper.setInstance(new ComplexTestClass());
			wrapper.updateClassDescription(complexJSDocContent, {
				validateInterface: false
			});

			// 获取解析的方法信息
			const methodNames = wrapper.getMethodNames();
			expect(methodNames).toContain('simpleMethod');
			expect(methodNames).toContain('multiParamMethod');
			expect(methodNames).toContain('asyncMethod');

			// 验证方法信息的正确性
			const methodInfo = wrapper.getMethodInfo('multiParamMethod');
			expect(methodInfo).toBeDefined();
			expect(typeof methodInfo).toBe('object');
		});

		test('应该正确检测方法签名不匹配', () => {
			// 创建一个方法参数数量不匹配的类
			class WrongSignatureClass {
				simpleMethod(): string { // 缺少参数
					return 'test';
				}
				multiParamMethod(a: number): string { // 参数数量不足
					return String(a);
				}
				async asyncMethod(data: unknown): Promise<unknown> {
					return { processed: data };
				}
			}

			const testInstance = new WrongSignatureClass();
			wrapper.setInstance(testInstance);

			const result = wrapper.updateClassDescription(complexJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			});

			// 应该检测到签名不匹配
			expect(result.success).toBe(false);
			const signatureErrors = result.validation.errors.filter(
				error => error.type === InterfaceValidationErrorType.SIGNATURE_MISMATCH
			);
			expect(signatureErrors.length).toBeGreaterThan(0);
		});
	});

	describe('边界情况测试', () => {
		test('应该处理空的 JSDoc 内容', () => {
			const testInstance = new ComplexTestClass();
			wrapper.setInstance(testInstance);

			const result = wrapper.updateClassDescription('', {
				validateInterface: true,
				throwOnValidationFailure: false
			});
			expect(result.success).toBe(true);
			expect(result.parsedMethodsCount).toBe(0);
		});

		test('应该处理无效的 JSDoc 内容', () => {
			const testInstance = new ComplexTestClass();
			wrapper.setInstance(testInstance);

			const invalidJSDoc = 'this is not valid jsdoc content';
			const result = wrapper.updateClassDescription(invalidJSDoc, {
				validateInterface: true,
				throwOnValidationFailure: false
			});

			// 应该能够处理无效内容而不崩溃
			expect(result).toBeDefined();
			expect(result.parsedMethodsCount).toBe(0);
		});

		test('应该处理原始类型实例', () => {
			wrapper.setInstance('string instance');

			const result = wrapper.updateClassDescription(complexJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			});
			expect(result.success).toBe(false);
			expect(result.validation.errors.some(
				error => error.type === InterfaceValidationErrorType.INVALID_INSTANCE
			)).toBe(true);
		});

		test('应该处理 undefined 实例', () => {
			wrapper.setInstance(undefined);

			const result = wrapper.updateClassDescription(complexJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			});
			expect(result.success).toBe(false);
			expect(result.validation.errors.some(
				error => error.type === InterfaceValidationErrorType.INVALID_INSTANCE
			)).toBe(true);
		});
	});

	describe('性能和稳定性测试', () => {
		test('应该能够处理大量方法的验证', () => {
			// 创建一个有很多方法的类
			class LargeClass {
				method1() { return 'test'; }
				method2() { return 'test'; }
				method3() { return 'test'; }
				method4() { return 'test'; }
				method5() { return 'test'; }
				// ... 可以添加更多方法
			}

			const testInstance = new LargeClass();
			wrapper.setInstance(testInstance);

			// 创建大量方法的 JSDoc
			const largeJSDoc = Array.from({ length: 10 }, (_, i) => `
/**
 * Method ${i + 1}
 * @returns {string} result
 * @public
 */
method${i + 1}() { }
			`).join('\n');

			const startTime = Date.now();
			const result = wrapper.updateClassDescription(largeJSDoc, {
				validateInterface: true,
				throwOnValidationFailure: false
			});
			const endTime = Date.now();

			expect(result).toBeDefined();
			expect(endTime - startTime).toBeLessThan(1000); // 应该在1秒内完成
		});

		test('应该能够多次调用验证而不出错', () => {
			const testInstance = new ComplexTestClass();
			wrapper.setInstance(testInstance);

			// 多次调用应该都成功
			for (let i = 0; i < 5; i++) {
				const result = wrapper.updateClassDescription(complexJSDocContent, {
					validateInterface: false
				});
				expect(result.success).toBe(true);
				expect(result.validation.isValid).toBe(true);
			}
		});
	});
});
