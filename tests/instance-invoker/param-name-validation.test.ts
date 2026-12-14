import {
	InstanceInvoker,
	UpdateClassDescriptionResult
} from '@/instance-invoker';

describe('InstanceInvoker - JSDoc @param 参数名验证', () => {
	let invoker: InstanceInvoker;

	beforeEach(() => {
		invoker = new InstanceInvoker();
	});

	afterEach(() => {
		invoker.clear();
	});

	describe('缺少参数名的错误检测', () => {
		test('应该检测到缺少参数名的情况（@param {string} 名字）', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} 名字
 */
queryUsers(name) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(false);
			expect(result.error).toBeDefined();
			expect(result.error).toContain('parameter name');
			expect(result.error).toContain('queryUsers');
		});

		test('应该检测到多个参数中部分缺少参数名的情况', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} name - 用户名
 * @param {number} 年龄
 * @param {boolean} isActive - 是否激活
 */
queryUsers(name, age, isActive) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(false);
			expect(result.error).toBeDefined();
			expect(result.error).toContain('parameter name');
			expect(result.error).toContain('年龄');
		});

		test('应该检测到所有参数都缺少参数名的情况', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} 名字
 * @param {number} 年龄
 */
queryUsers(name, age) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(false);
			expect(result.error).toBeDefined();
			expect(result.error).toContain('parameter name');
		});
	});

	describe('正确格式应该通过验证', () => {
		test('正确的 @param {string} name 名字 格式应该通过', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} name 名字
 */
queryUsers(name) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(true);
			expect(result.error).toBeUndefined();
		});

		test('正确的 @param {string} name - 名字 格式应该通过', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} name - 名字
 */
queryUsers(name) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(true);
			expect(result.error).toBeUndefined();
		});

		test('多个正确参数应该通过验证', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} name - 用户名
 * @param {number} age - 年龄
 * @param {boolean} isActive - 是否激活
 */
queryUsers(name, age, isActive) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(true);
			expect(result.error).toBeUndefined();
		});
	});

	describe('边界情况', () => {
		test('可选参数格式应该通过验证', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} name - 用户名
 * @param {number} [age] - 年龄（可选）
 */
queryUsers(name, age) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(true);
			expect(result.error).toBeUndefined();
		});

		test('带默认值的参数应该通过验证', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} name - 用户名
 * @param {number} [age=18] - 年龄（默认值）
 */
queryUsers(name, age) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(true);
			expect(result.error).toBeUndefined();
		});

		test('无参数的方法应该通过验证', () => {
			const jsdocContent = `
/**
 * 获取用户列表
 */
getUsers() { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.success).toBe(true);
			expect(result.error).toBeUndefined();
		});
	});

	describe('错误信息质量', () => {
		test('错误信息应该明确指出方法名', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} 名字
 */
queryUsers(name) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.error).toContain('queryUsers');
		});

		test('错误信息应该明确指出参数位置', () => {
			const jsdocContent = `
/**
 * 查询用户列表
 * @param {string} 名字
 */
queryUsers(name) { }
			`;

			const result = invoker.updateClassDescription(jsdocContent, {
				validateInterface: false,
				throwOnValidationFailure: false
			});

			expect(result.error).toMatch(/param/i);
		});
	});
});

