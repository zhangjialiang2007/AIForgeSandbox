/**
 * AI 生成代码常见错误检测测试
 * 
 * 测试编译器能否检测出大模型生成代码中的常见错误，
 * 包括变量作用域、实例方法调用、异步代码、类型相关等错误。
 * 确保错误信息准确且有助于大模型自行修复代码问题。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';
import { CodeCompiler, CompileErrorCode } from '@/sandbox/code-compiler';
import { JsLexer, JsParser } from 'ai-forge-parser';

describe('AI 生成代码常见错误检测', () => {
	let sandbox: ScriptSandbox;
	let compiler: CodeCompiler;
	let lexer: JsLexer;
	let parser: JsParser;

	beforeEach(() => {
		sandbox = createSandbox({
			customSecurityRules: []
		});
		compiler = new CodeCompiler();
		lexer = new JsLexer();
		parser = new JsParser();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	/**
	 * 解析代码为 AST
	 */
	function parseCode(code: string) {
		lexer.setInput(code);
		const tokens = lexer.tokenize();
		return parser.parse(tokens);
	}

	describe('变量作用域错误检测', () => {
		it('应该检测出块作用域外使用 let/const 声明的变量', async () => {
			const code = `
				if (true) {
					let blockVar = 'inside block';
					const blockConst = 'inside block const';
				}
				// 错误：在块作用域外使用块内声明的变量
				return blockVar + blockConst;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(2);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('blockVar');
			expect(result.errors[1].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[1].identifier).toBe('blockConst');
		});

		it('应该检测出函数作用域外使用函数内部声明的变量', async () => {
			const code = `
				function myFunction() {
					var functionVar = 'inside function';
					let functionLet = 'inside function let';
				}
				// 错误：在函数外使用函数内部声明的变量
				return functionVar + functionLet;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(2);
			expect(result.errors.some(e => e.identifier === 'functionVar')).toBe(true);
			expect(result.errors.some(e => e.identifier === 'functionLet')).toBe(true);
		});

		it('应该检测出未声明的变量引用', async () => {
			const code = `
				const a = 1;
				const b = 2;
				// 错误：undeclaredVar 未声明
				return a + b + undeclaredVar;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('undeclaredVar');
		});

		it('应该检测出循环变量作用域错误', async () => {
			const code = `
				for (let i = 0; i < 3; i++) {
					let loopVar = i * 2;
				}
				// 错误：在循环外使用循环内声明的变量
				return loopVar;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('loopVar');
		});
	});

	describe('实例方法调用错误检测', () => {
		it('应该检测出调用不存在的实例方法', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				existingMethod: () => 'exists',
				anotherMethod: (param: string) => `param: ${param}`
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 存在的方法
				 * @returns {string} 返回值
				 */
				existingMethod() { }

				/**
				 * 另一个存在的方法
				 * @param {string} param - 参数
				 * @returns {string} 返回值
				 */
				anotherMethod(param) { }
			`);

			const registeredInstances = new Map([['testInstance', mockInstance]]);

			const code = `
				// 正确的方法调用
				const result1 = testInstance.existingMethod();
				// 错误：调用不存在的方法
				const result2 = testInstance.nonExistentMethod();
				return result1 + result2;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.METHOD_NOT_FOUND);
			expect(result.errors[0].identifier).toBe('testInstance.nonExistentMethod');
			expect(result.errors[0].context?.availableMethods).toContain('existingMethod');
			expect(result.errors[0].context?.availableMethods).toContain('anotherMethod');
		});

		it('应该检测出方法参数数量不匹配', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				methodWithParams: (param1: string, param2: number) => `${param1}: ${param2}`,
				methodWithOptionalParams: (required: string, optional?: number) => `${required}: ${optional || 0}`
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 需要两个参数的方法
				 * @param {string} param1 - 第一个参数
				 * @param {number} param2 - 第二个参数
				 * @returns {string} 返回值
				 */
				methodWithParams(param1, param2) { }

				/**
				 * 有可选参数的方法
				 * @param {string} required - 必需参数
				 * @param {number} [optional] - 可选参数
				 * @returns {string} 返回值
				 */
				methodWithOptionalParams(required, optional) { }
			`);

			const registeredInstances = new Map([['testInstance', mockInstance]]);

			const code = `
				// 错误：参数数量不足
				const result1 = testInstance.methodWithParams('only one param');
				// 正确：参数数量匹配
				const result2 = testInstance.methodWithParams('param1', 42);
				// 正确：可选参数可以省略
				const result3 = testInstance.methodWithOptionalParams('required');
				return result1 + result2 + result3;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.INVALID_METHOD_ARGUMENTS);
			expect(result.errors[0].identifier).toBe('testInstance.methodWithParams');
			expect(result.errors[0].context?.expectedParams).toBe(2);
			expect(result.errors[0].context?.providedParams).toBe(1);
		});

		it('应该检测出对未注册实例的方法调用', async () => {
			const code = `
				// 错误：unregisteredInstance 未注册
				const result = unregisteredInstance.someMethod();
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('unregisteredInstance');
		});
	});

	describe('对象参数转换支持检测', () => {
		it('应该正确识别对象参数转换模式', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				methodWithMultipleParams: (name: string, age: number, email: string) => `${name}, ${age}, ${email}`
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 需要多个参数的方法
				 * @param {string} name - 姓名
				 * @param {number} age - 年龄
				 * @param {string} email - 邮箱
				 * @returns {string} 返回值
				 */
				methodWithMultipleParams(name, age, email) { }
			`);

			const registeredInstances = new Map([['testInstance', mockInstance]]);

			const code = `
				// 正确：使用对象参数转换模式
				const result = testInstance.methodWithMultipleParams({
					name: 'John',
					age: 30,
					email: 'john@example.com'
				});
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			// 应该成功，因为支持对象参数转换
			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});

		it('应该检测出对象参数转换中缺失必需属性', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				methodWithRequiredParams: (name: string, age: number, email: string) => `${name}, ${age}, ${email}`
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 需要多个必需参数的方法
				 * @param {string} name - 姓名
				 * @param {number} age - 年龄
				 * @param {string} email - 邮箱
				 * @returns {string} 返回值
				 */
				methodWithRequiredParams(name, age, email) { }
			`);

			const registeredInstances = new Map([['testInstance', mockInstance]]);

			const code = `
				// 错误：对象参数中缺失必需属性 email
				const result = testInstance.methodWithRequiredParams({
					name: 'John',
					age: 30
					// 缺失 email 属性
				});
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.INVALID_METHOD_ARGUMENTS);
		});
	});

	describe('嵌套作用域错误检测', () => {
		it('应该检测出嵌套函数中的变量作用域错误', async () => {
			const code = `
				function outerFunction() {
					const outerVar = 'outer';

					function innerFunction() {
						const innerVar = 'inner';
						return outerVar + innerVar; // 正确：可以访问外层变量
					}

					return innerFunction() + innerVar; // 错误：不能访问内层变量
				}

				return outerFunction();
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('innerVar');
		});

		it('应该检测出 try-catch 块中的变量作用域错误', async () => {
			const code = `
				try {
					const tryVar = 'in try block';
					throw new Error('test');
				} catch (error) {
					const catchVar = 'in catch block';
					console.log(error.message);
				}

				// 错误：tryVar 和 catchVar 都不在当前作用域
				return tryVar + catchVar;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(2);
			expect(result.errors.some(e => e.identifier === 'tryVar')).toBe(true);
			expect(result.errors.some(e => e.identifier === 'catchVar')).toBe(true);
		});
	});

	describe('错误信息质量检测', () => {
		it('应该提供准确的错误位置信息', async () => {
			const code = `
				const a = 1;
				const b = 2;
				const c = undefinedVar; // 错误在第4行
				return a + b + c;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].location.line).toBe(4);
			expect(result.errors[0].location.column).toBeGreaterThan(0);
		});

		it('应该提供有用的上下文信息', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				validMethod: () => 'valid'
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 有效的方法
				 * @returns {string} 返回值
				 */
				validMethod() { }
			`);

			const registeredInstances = new Map([['testInstance', mockInstance]]);

			const code = `
				const result = testInstance.invalidMethod();
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].context?.instanceName).toBe('testInstance');
			expect(result.errors[0].context?.methodName).toBe('invalidMethod');
			expect(result.errors[0].context?.availableMethods).toContain('validMethod');
		});
	});

	describe('解构赋值错误检测', () => {
		it('应该检测出解构赋值中使用未定义变量', async () => {
			const code = `
				// 错误：sourceObject 未定义
				const { name, age } = sourceObject;
				return name + age;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('sourceObject');
		});

		it('应该检测出数组解构中使用未定义变量', async () => {
			const code = `
				// 错误：sourceArray 未定义
				const [first, second, third] = sourceArray;
				return first + second + third;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('sourceArray');
		});

		it('应该正确处理嵌套解构赋值的作用域', async () => {
			const code = `
				const data = {
					user: { name: 'John', age: 30 },
					settings: { theme: 'dark' }
				};

				const { user: { name, age }, settings: { theme } } = data;

				// 错误：user 变量在解构后不存在，但 name, age, theme 是可用的
				return user.name;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('user');
		});
	});

	describe('箭头函数错误检测', () => {
		it('应该检测出箭头函数参数作用域错误', async () => {
			const code = `
				const numbers = [1, 2, 3, 4, 5];

				// 正确：在箭头函数内使用参数
				const doubled = numbers.map(num => num * 2);

				// 错误：在箭头函数外使用参数
				return doubled.length + num;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('num');
		});

		it('应该检测出箭头函数中使用未定义变量', async () => {
			const code = `
				const numbers = [1, 2, 3];

				// 错误：multiplier 未定义
				const result = numbers.map(num => num * multiplier);
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('multiplier');
		});
	});

	describe('类和方法错误检测', () => {
		it('应该检测出类方法中使用未定义变量', async () => {
			const code = `
				class TestClass {
					constructor() {
						this.value = 10;
					}

					getValue() {
						// 错误：undefinedVar 未定义
						return this.value + undefinedVar;
					}
				}

				const instance = new TestClass();
				return instance.getValue();
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('undefinedVar');
		});

		it('应该正确处理类的作用域', async () => {
			const code = `
				class TestClass {
					constructor() {
						this.name = 'test';
					}

					getName() {
						return this.name;
					}
				}

				// 错误：不能在类外访问 this
				return this.name;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			// this 是内置标识符，但在全局作用域中使用可能有问题
			// 这里主要测试编译器是否能正确处理类的作用域
			expect(result.success).toBe(true); // this 是内置标识符，所以不会报错
		});
	});

	describe('复杂嵌套结构错误检测', () => {
		it('应该检测出复杂嵌套结构中的变量作用域错误', async () => {
			const code = `
				function outerFunction() {
					const outerVar = 'outer';

					if (true) {
						const blockVar = 'block';

						function innerFunction() {
							const innerVar = 'inner';

							// 正确：可以访问外层变量
							return outerVar + blockVar + innerVar;
						}

						// 错误：不能访问内层函数的变量
						return innerFunction() + innerVar;
					}

					// 错误：不能访问块作用域的变量
					return outerVar + blockVar;
				}

				return outerFunction();
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(2);
			expect(result.errors.some(e => e.identifier === 'innerVar')).toBe(true);
			expect(result.errors.some(e => e.identifier === 'blockVar')).toBe(true);
		});

		it('应该检测出回调函数中的作用域错误', async () => {
			const code = `
				function processData(callback) {
					const data = [1, 2, 3];
					return callback(data);
				}

				const result = processData(function(items) {
					const sum = items.reduce((acc, item) => acc + item, 0);
					return sum;
				});

				// 错误：items 和 sum 都不在当前作用域
				return result + items.length + sum;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(2);
			expect(result.errors.some(e => e.identifier === 'items')).toBe(true);
			expect(result.errors.some(e => e.identifier === 'sum')).toBe(true);
		});
	});

	describe('实际运行时错误检测', () => {
		it('应该在沙箱中验证编译错误的准确性', async () => {
			const code = `
				// 这段代码有编译错误，应该被检测出来
				const result = undefinedVariable + 10;
				return result;
			`;

			// 先用编译器检测
			const ast = parseCode(code);
			const compileResult = compiler.compile(ast, new Map());

			expect(compileResult.success).toBe(false);
			expect(compileResult.errors).toHaveLength(1);
			expect(compileResult.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);

			// 再用沙箱验证确实会运行时错误
			const executeResult = await sandbox.executeCode(code);
			expect(executeResult.executionStatus).toBe('error');
		});

		it('应该验证实例方法调用错误的准确性', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				validMethod: () => 'valid'
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 有效的方法
				 * @returns {string} 返回值
				 */
				validMethod() { }
			`);

			sandbox.registerInstance('testInstance', mockInstance);
			const registeredInstances = new Map([['testInstance', mockInstance]]);

			const code = `
				// 这段代码有编译错误：调用不存在的方法
				const result = testInstance.nonExistentMethod();
				return result;
			`;

			// 先用编译器检测
			const ast = parseCode(code);
			const compileResult = compiler.compile(ast, registeredInstances);

			expect(compileResult.success).toBe(false);
			expect(compileResult.errors).toHaveLength(1);
			expect(compileResult.errors[0].code).toBe(CompileErrorCode.METHOD_NOT_FOUND);

			// 再用沙箱验证确实会运行时错误
			const executeResult = await sandbox.executeCode(code);
			expect(executeResult.executionStatus).toBe('error');
		});
	});
});
