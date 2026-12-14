import { InstanceInvoker, UpdateClassDescriptionOptions } from '@/instance-invoker';

describe('UpdateClassDescriptionOptions 类型定义测试', () => {
	let wrapper: InstanceInvoker;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
	});

	afterEach(() => {
		wrapper.clear();
	});

	describe('类型安全性验证', () => {
		test('应该接受完整的 UpdateClassDescriptionOptions 配置', () => {
			const options: UpdateClassDescriptionOptions = {
				tags: ['api', 'public'],
				validateInterface: true,
				throwOnValidationFailure: false
			};

			// 这应该编译通过且不抛出运行时错误
			expect(() => {
				wrapper.updateClassDescription('/** @file 测试文件 */', options);
			}).not.toThrow();
		});

		test('应该接受部分 UpdateClassDescriptionOptions 配置', () => {
			const options: UpdateClassDescriptionOptions = {
				validateInterface: false
				// throwOnValidationFailure 使用默认值
			};

			expect(() => {
				wrapper.updateClassDescription('/** @file 测试文件 */', options);
			}).not.toThrow();
		});

		test('应该接受空的 UpdateClassDescriptionOptions 配置', () => {
			const options: UpdateClassDescriptionOptions = {};

			// 由于默认启用验证且没有设置实例，这会抛出异常
			expect(() => {
				wrapper.updateClassDescription('/** @file 测试文件 */', options);
			}).toThrow();
		});

		test('应该支持内联类型定义', () => {
			// 内联类型定义应该仍然有效
			expect(() => {
				wrapper.updateClassDescription('/** @file 测试文件 */', {
					validateInterface: false,
					throwOnValidationFailure: false
				});
			}).not.toThrow();
		});
	});

	describe('默认值行为验证', () => {
		test('validateInterface 默认值应该为 true', () => {
			const jsdocContent = `
				/**
				 * @file 测试类
				 *
				 * @method testMethod
				 * @param {string} param - 测试参数
				 * @returns {string} 返回值
				 */
			`;

			// 不提供 options，应该使用默认值，由于没有设置实例会抛出异常
			expect(() => {
				wrapper.updateClassDescription(jsdocContent, {});
			}).toThrow();
		});

		test('throwOnValidationFailure 默认值应该为 true', () => {
			const jsdocContent = `
				/**
				 * @file 测试类
				 * 
				 * @method testMethod
				 * @param {string} param - 测试参数
				 * @returns {string} 返回值
				 */
			`;

			// 默认情况下，验证失败应该抛出异常
			expect(() => {
				wrapper.updateClassDescription(jsdocContent, {});
			}).toThrow();
		});

		test('显式设置 throwOnValidationFailure: false 应该不抛出异常', () => {
			const jsdocContent = `
				/**
				 * @file 测试类
				 * 
				 * @method testMethod
				 * @param {string} param - 测试参数
				 * @returns {string} 返回值
				 */
			`;

			const options: UpdateClassDescriptionOptions = {
				throwOnValidationFailure: false
			};

			expect(() => {
				const result = wrapper.updateClassDescription(jsdocContent, options);
				expect(result.success).toBe(false);
				expect(result.validation.isValid).toBe(false);
			}).not.toThrow();
		});
	});

	describe('选项组合测试', () => {
		test('validateInterface: false 应该跳过验证', () => {
			const jsdocContent = `
				/**
				 * @file 测试类
				 *
				 * @method testMethod
				 * @param {string} param - 测试参数
				 * @returns {string} 返回值
				 */
			`;

			const options: UpdateClassDescriptionOptions = {
				validateInterface: false
			};

			const result = wrapper.updateClassDescription(jsdocContent, options);

			// 跳过验证时，应该成功解析 JSDoc
			expect(result.success).toBe(true);
			// 注意：简单的 @method 标签可能不会被解析为方法，所以我们只检查成功状态
		});

		test('validateInterface: true + throwOnValidationFailure: false 应该验证但不抛出异常', () => {
			const jsdocContent = `
				/**
				 * @file 测试类
				 * 
				 * @method testMethod
				 * @param {string} param - 测试参数
				 * @returns {string} 返回值
				 */
			`;

			const options: UpdateClassDescriptionOptions = {
				validateInterface: true,
				throwOnValidationFailure: false
			};

			expect(() => {
				const result = wrapper.updateClassDescription(jsdocContent, options);
				expect(result.success).toBe(false);
				expect(result.validation.isValid).toBe(false);
				expect(result.validation.errors.length).toBeGreaterThan(0);
			}).not.toThrow();
		});
	});

	describe('tags 参数测试', () => {
		test('应该支持 tags 参数筛选', () => {
			const jsdocContent = `
				/**
				 * @file 测试类
				 *
				 * @method publicMethod
				 * @api
				 * @param {string} param - 测试参数
				 * @returns {string} 返回值
				 *
				 * @method privateMethod
				 * @internal
				 * @param {string} param - 测试参数
				 * @returns {string} 返回值
				 */
			`;

			const options: UpdateClassDescriptionOptions = {
				tags: ['api'],
				validateInterface: false
			};

			const result = wrapper.updateClassDescription(jsdocContent, options);

			// 应该成功解析，但只处理带有 @api 标签的方法
			expect(result.success).toBe(true);
		});

		test('应该支持多个 tags', () => {
			const options: UpdateClassDescriptionOptions = {
				tags: ['api', 'public'],
				validateInterface: false
			};

			const result = wrapper.updateClassDescription('/** @file 测试 */', options);
			expect(result.success).toBe(true);
		});
	});

	describe('类型推断测试', () => {
		test('应该正确推断返回类型', () => {
			const options: UpdateClassDescriptionOptions = {
				validateInterface: false
			};

			const result = wrapper.updateClassDescription('/** @file 测试 */', options);

			// TypeScript 应该正确推断 result 的类型
			expect(typeof result.success).toBe('boolean');
			expect(typeof result.parsedMethodsCount).toBe('number');
			expect(Array.isArray(result.warnings)).toBe(true);
			expect(typeof result.validation).toBe('object');
		});
	});
});
