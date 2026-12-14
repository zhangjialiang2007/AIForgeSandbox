/**
 * 测试原始问题：class 关键字解析错误
 * 
 * 原始错误：Parse error: Unexpected token 'class' at line 37, column 1
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('原始问题修复验证', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	it('应该能够执行原始的错误处理脚本', async () => {
		// 这是用户提供的原始脚本，之前会报错：Parse error: Unexpected token 'class' at line 37, column 1
		const originalScript = `
			// 测试 try-catch 错误处理
			console.log('🔧 开始错误处理测试...');

			try {
				throw new Error('这是一个故意抛出的错误');
			} catch (error) {
				console.error('捕获到错误:', error.message);
				console.log('✅ 错误处理机制正常工作');
			} finally {
				console.log('🔄 finally 块执行完成');
			}

			// 测试不同类型的错误
			console.log('\\n测试不同类型的错误:');

			try {
				JSON.parse('无效的JSON字符串');
			} catch (error) {
				console.error('JSON解析错误:', error.name, error.message);
			}

			try {
				const obj = null;
				obj.someProperty;
			} catch (error) {
				console.error('空引用错误:', error.name, error.message);
			}

			try {
				const func = undefined;
				func();
			} catch (error) {
				console.error('函数调用错误:', error.name, error.message);
			}

			// 测试自定义错误类型
			class CustomError extends Error {
				constructor(message, code) {
					super(message);
					this.name = 'CustomError';
					this.code = code;
				}
			}

			class ValidationError extends Error {
				constructor(field, value) {
					super('验证失败: 字段 ' + field + ' 的值 ' + value + ' 无效');
					this.name = 'ValidationError';
					this.field = field;
					this.value = value;
				}
			}

			console.log('\\n测试自定义错误类型:');

			try {
				throw new CustomError('自定义错误类型测试', 'E001');
			} catch (error) {
				console.error('自定义错误:', error.name, error.message, '错误代码:', error.code);
			}

			try {
				throw new ValidationError('email', 'invalid-email');
			} catch (error) {
				console.error('验证错误:', error.message);
				console.error('错误字段:', error.field, '错误值:', error.value);
			}

			// 测试错误传播
			function level3() {
				throw new Error('第三层函数错误');
			}

			function level2() {
				try {
					level3();
				} catch (error) {
					console.error('第二层捕获:', error.message);
					throw new Error('第二层重新抛出: ' + error.message);
				}
			}

			function level1() {
				try {
					level2();
				} catch (error) {
					console.error('第一层捕获:', error.message);
				}
			}

			console.log('\\n测试错误传播:');
			level1();

			// 测试边界情况
			console.log('\\n测试边界情况:');

			try {
				const arr = [1, 2, 3];
				console.log('数组越界访问:', arr[10]); // undefined，不会抛错
			} catch (error) {
				console.error('数组越界错误:', error.message);
			}

			try {
				const str = 'test';
				str.nonExistentMethod();
			} catch (error) {
				console.error('方法不存在错误:', error.message);
			}

			return '脚本执行完成';
		`;

		const result = await sandbox.executeCode(originalScript);

		// 验证脚本成功执行
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe('脚本执行完成');
		expect(result.error).toBeUndefined();
	});

	it('应该支持基本的 class 语法', async () => {
		const code = `
			class TestClass {
				constructor(name) {
					this.name = name;
				}
				
				getName() {
					return this.name;
				}
			}
			
			const instance = new TestClass('测试');
			return instance.getName();
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe('测试');
	});

	it('应该支持 class 继承', async () => {
		const code = `
			class Animal {
				constructor(name) {
					this.name = name;
				}
				
				speak() {
					return this.name + ' makes a sound';
				}
			}
			
			class Dog extends Animal {
				speak() {
					return this.name + ' barks';
				}
			}
			
			const dog = new Dog('旺财');
			return dog.speak();
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe('旺财 barks');
	});

	it('应该支持静态方法', async () => {
		const code = `
			class MathUtils {
				static add(a, b) {
					return a + b;
				}
				
				static multiply(a, b) {
					return a * b;
				}
			}
			
			return MathUtils.add(10, 20);
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(30);
	});
});
