/**
 * 测试沙箱对 ES6 class 语法的支持
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('ScriptSandbox - Class Support', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	describe('基本 class 声明', () => {
		it('应该支持最简单的空 class', async () => {
			const code = `
				class TestClass {
				}
				return 'success';
			`;

			const result = await sandbox.executeCode(code);
			if (result.executionStatus !== 'completed') {
				console.log('Error:', result.error);
			}
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('success');
		});

		it('应该支持简单的 class 声明', async () => {
			const code = `
				class TestClass {
					constructor(name) {
						this.name = name;
					}

					getName() {
						return this.name;
					}
				}

				const instance = new TestClass('Alice');
				return instance.getName();
			`;

			const result = await sandbox.executeCode(code);
			if (result.executionStatus !== 'completed') {
				console.log('Error:', result.error);
			}
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Alice');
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

				const dog = new Dog('Rex');
				return dog.speak();
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Rex barks');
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

				return MathUtils.add(5, 3);
			`;

			const result = await sandbox.executeCode(code);
			if (result.executionStatus !== 'completed') {
				console.log('Static method error:', result.error);
			}
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(8);
		});

		it('应该支持 getter 和 setter', async () => {
			const code = `
				class Rectangle {
					constructor(width, height) {
						this._width = width;
						this._height = height;
					}
					
					get area() {
						return this._width * this._height;
					}
					
					set width(value) {
						this._width = value;
					}
					
					get width() {
						return this._width;
					}
				}
				
				const rect = new Rectangle(5, 4);
				return rect.area;
			`;

			const result = await sandbox.executeCode(code);
			if (result.executionStatus !== 'completed') {
				console.log('Getter/Setter error:', result.error);
			}
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(20);
		});
	});

	describe('复杂 class 场景', () => {
		it('应该支持 class 中的箭头函数', async () => {
			const code = `
				class EventHandler {
					constructor(name) {
						this.name = name;
						this.handleClick = () => {
							return 'Clicked by ' + this.name;
						};
					}
				}
				
				const handler = new EventHandler('Alice');
				return handler.handleClick();
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Clicked by Alice');
		});

		it('应该支持 class 中的异步方法', async () => {
			const code = `
				class AsyncService {
					async fetchData(delay) {
						return new Promise(resolve => {
							setTimeout(() => resolve('Data fetched'), delay || 10);
						});
					}
				}

				const service = new AsyncService();
				return await service.fetchData();
			`;

			const result = await sandbox.executeCode(code);
			if (result.executionStatus !== 'completed') {
				console.log('Async method error:', result.error);
			}
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Data fetched');
		});

		it('应该支持 class 表达式', async () => {
			const code = `
				const MyClass = class {
					constructor(value) {
						this.value = value;
					}
					
					getValue() {
						return this.value;
					}
				};
				
				const instance = new MyClass(42);
				return instance.getValue();
			`;

			const result = await sandbox.executeCode(code);
			if (result.executionStatus !== 'completed') {
				console.log('Class expression error:', result.error);
			}
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
		});
	});

	describe('错误处理场景', () => {
		it('应该正确处理 class 中的错误', async () => {
			const code = `
				class ErrorTest {
					constructor() {
						this.data = 'test';
					}
					
					throwError() {
						throw new Error('Class method error');
					}
					
					catchError() {
						try {
							this.throwError();
						} catch (error) {
							return 'Caught: ' + error.message;
						}
					}
				}
				
				const test = new ErrorTest();
				return test.catchError();
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Caught: Class method error');
		});
	});

	describe('原始错误脚本重现', () => {
		it('应该能够执行包含 class 的复杂错误处理脚本', async () => {
			const code = `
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

				try {
					throw new CustomError('自定义错误类型测试', 'E001');
				} catch (error) {
					console.error('自定义错误:', error.name, error.message, '错误代码:', error.code);
				}

				return '测试完成';
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('测试完成');
		});
	});
});
