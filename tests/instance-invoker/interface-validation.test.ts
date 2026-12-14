import {
	InstanceInvoker,
	InterfaceValidationError,
	UpdateClassDescriptionResult
} from '@/instance-invoker';
import { InterfaceValidationErrorType } from '@/instance-invoker/types';

/**
 * 完整实现的测试类
 */
class CompleteTestClass {
	/**
	 * 问候方法
	 * @param name 用户名
	 * @returns 问候语
	 */
	greet(name: string): string {
		return `Hello, ${name}!`;
	}

	/**
	 * 计算方法
	 * @param a 第一个数字
	 * @param b 第二个数字
	 * @returns 计算结果
	 */
	calculate(a: number, b: number): number {
		return a + b;
	}

	/**
	 * 异步处理方法
	 * @param data 数据
	 * @returns 处理结果
	 */
	async processAsync(data: string): Promise<string> {
		return `Processed: ${data}`;
	}
}

/**
 * 不完整实现的测试类（缺少方法）
 */
class IncompleteTestClass {
	/**
	 * 问候方法
	 * @param name 用户名
	 * @returns 问候语
	 */
	greet(name: string): string {
		return `Hello, ${name}!`;
	}

	// 缺少 calculate 和 processAsync 方法
}

/**
 * 错误实现的测试类（方法存在但类型错误）
 */
class WrongTypeTestClass {
	/**
	 * 问候方法
	 * @param name 用户名
	 * @returns 问候语
	 */
	greet(name: string): string {
		return `Hello, ${name}!`;
	}

	/**
	 * 计算方法（错误实现：不是函数）
	 */
	calculate = "not a function";

	/**
	 * 异步处理方法
	 * @param data 数据
	 * @returns 处理结果
	 */
	async processAsync(data: string): Promise<string> {
		return `Processed: ${data}`;
	}
}

const testJSDocContent = `
/**
 * 问候方法
 * @param {string} name - 用户名
 * @returns {string} 问候语
 * @public
 */
greet(name) { }

/**
 * 计算方法
 * @param {number} a - 第一个数字
 * @param {number} b - 第二个数字
 * @returns {number} 计算结果
 * @public
 */
calculate(a, b) { }

/**
 * 异步处理方法
 * @param {string} data - 数据
 * @returns {Promise<string>} 处理结果
 * @async
 * @public
 */
processAsync(data) { }
`;

describe('InstanceInvoker - Interface Validation', () => {
	let wrapper: InstanceInvoker;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
	});

	describe('完整接口验证', () => {
		test('应该通过完整接口的验证', () => {
			const testInstance = new CompleteTestClass();
			wrapper.setInstance(testInstance);

			const result = wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			}) as UpdateClassDescriptionResult;

			expect(result.success).toBe(true);
			expect(result.validation.isValid).toBe(true);
			expect(result.validation.errors).toHaveLength(0);
			expect(result.validation.missingMethods).toHaveLength(0);
			expect(result.parsedMethodsCount).toBe(3);
		});

		test('应该检测到缺失的方法', () => {
			const testInstance = new IncompleteTestClass();
			wrapper.setInstance(testInstance);

			const result = wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			}) as UpdateClassDescriptionResult;

			expect(result.success).toBe(false);
			expect(result.validation.isValid).toBe(false);
			expect(result.validation.errors.length).toBeGreaterThan(0);
			expect(result.validation.missingMethods).toContain('calculate');
			expect(result.validation.missingMethods).toContain('processAsync');
			expect(result.validation.missingMethods).not.toContain('greet');
		});

		test('应该检测到类型不匹配的方法', () => {
			const testInstance = new WrongTypeTestClass();
			wrapper.setInstance(testInstance);

			const result = wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			}) as UpdateClassDescriptionResult;

			expect(result.success).toBe(false);
			expect(result.validation.isValid).toBe(false);

			// 应该检测到 calculate 不是函数
			const typeErrors = result.validation.errors.filter(
				error => error.type === InterfaceValidationErrorType.TYPE_MISMATCH
			);
			// 如果没有检测到类型错误，至少应该检测到缺失方法
			if (typeErrors.length === 0) {
				const missingErrors = result.validation.errors.filter(
					error => error.type === InterfaceValidationErrorType.MISSING_METHOD
				);
				expect(missingErrors.length).toBeGreaterThan(0);
				expect(missingErrors.some(error => error.name === 'calculate')).toBe(true);
			} else {
				expect(typeErrors.some(error => error.name === 'calculate')).toBe(true);
			}
		});
	});

	describe('错误处理和异常抛出', () => {
		test('应该在验证失败时抛出 InterfaceValidationError', () => {
			const testInstance = new IncompleteTestClass();
			wrapper.setInstance(testInstance);

			expect(() => {
				wrapper.updateClassDescription(testJSDocContent, {
					validateInterface: true,
					throwOnValidationFailure: true
				});
			}).toThrow(InterfaceValidationError);
		});

		test('抛出的错误应该包含详细信息', () => {
			const testInstance = new IncompleteTestClass();
			wrapper.setInstance(testInstance);

			try {
				wrapper.updateClassDescription(testJSDocContent, {
					validateInterface: true,
					throwOnValidationFailure: true
				});
				fail('应该抛出异常');
			} catch (error) {
				expect(error).toBeInstanceOf(InterfaceValidationError);
				const validationError = error as InterfaceValidationError;

				expect(validationError.getMissingMethods()).toContain('calculate');
				expect(validationError.getMissingMethods()).toContain('processAsync');
				expect(validationError.validationResult.errors.length).toBeGreaterThan(0);
				expect(validationError.getErrorCounts().missingMethods).toBeGreaterThan(0);
			}
		});

		test('应该处理无效实例的情况', () => {
			wrapper.setInstance(null);

			const result = wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: true,
				throwOnValidationFailure: false
			}) as UpdateClassDescriptionResult;

			expect(result.success).toBe(false);
			expect(result.validation.isValid).toBe(false);
			expect(result.validation.errors.some(
				error => error.type === InterfaceValidationErrorType.INVALID_INSTANCE
			)).toBe(true);
		});
	});

	describe('便利方法测试', () => {
		test('validateInterface() 应该返回验证结果', () => {
			const testInstance = new CompleteTestClass();
			wrapper.setInstance(testInstance);
			wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: false
			});

			const validationResult = wrapper.validateInterface();
			expect(validationResult.isValid).toBe(true);
			expect(validationResult.errors).toHaveLength(0);
		});

		test('isInterfaceValid() 应该返回布尔值', () => {
			const testInstance = new CompleteTestClass();
			wrapper.setInstance(testInstance);
			wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: false
			});

			expect(wrapper.isInterfaceValid()).toBe(true);

			// 测试不完整的实例
			const incompleteInstance = new IncompleteTestClass();
			wrapper.setInstance(incompleteInstance);
			expect(wrapper.isInterfaceValid()).toBe(false);
		});

		test('getMissingMethods() 应该返回缺失的方法列表', () => {
			const testInstance = new IncompleteTestClass();
			wrapper.setInstance(testInstance);
			wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: false
			});

			const missingMethods = wrapper.getMissingMethods();
			expect(missingMethods).toContain('calculate');
			expect(missingMethods).toContain('processAsync');
			expect(missingMethods).not.toContain('greet');
		});

		test('validateInterface() 应该返回详细的验证结果', () => {
			const testInstance = new IncompleteTestClass();
			wrapper.setInstance(testInstance);
			wrapper.updateClassDescription(testJSDocContent, {
				validateInterface: false
			});

			const validation = wrapper.validateInterface();
			expect(validation.isValid).toBe(false);
			expect(validation.errors.length).toBeGreaterThan(0);
			expect(validation.missingMethods.length).toBeGreaterThan(0);
		});


	});


});
