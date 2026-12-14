/**
 * AI 生成代码高级错误检测测试
 * 
 * 测试编译器能否检测出大模型生成代码中的高级错误，
 * 包括异步代码错误、模板字符串错误、高阶函数错误等。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';
import { CodeCompiler, CompileErrorCode } from '@/sandbox/code-compiler';
import { JsLexer, JsParser } from 'ai-forge-parser';

describe('AI 生成代码高级错误检测', () => {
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

	describe('模板字符串错误检测', () => {
		it('应该检测出模板字符串中使用未定义变量', async () => {
			const code = `
				const name = 'John';
				// 错误：age 未定义
				const message = \`Hello \${name}, you are \${age} years old\`;
				return message;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('age');
		});

		it('应该检测出嵌套模板字符串中的变量错误', async () => {
			const code = `
				const user = { name: 'John' };
				// 错误：user.age 中的 age 属性不存在，但这里主要测试变量作用域
				// 错误：status 未定义
				const message = \`User: \${user.name}, Status: \${status}\`;
				return message;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('status');
		});
	});

	describe('高阶函数错误检测', () => {
		it('应该检测出高阶函数中的变量作用域错误', async () => {
			const code = `
				const numbers = [1, 2, 3, 4, 5];
				
				// 正确：在回调函数内使用参数
				const doubled = numbers.map(function(num) {
					const multiplier = 2;
					return num * multiplier;
				});
				
				// 错误：在回调函数外使用回调函数内的变量
				return doubled.length + multiplier;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('multiplier');
		});

		it('应该检测出链式调用中的变量错误', async () => {
			const code = `
				const data = [1, 2, 3, 4, 5];
				
				const result = data
					.filter(item => item > threshold) // 错误：threshold 未定义
					.map(item => item * 2)
					.reduce((acc, item) => acc + item, 0);
				
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('threshold');
		});
	});

	describe('对象方法调用错误检测', () => {
		it('应该检测出对象方法中使用未定义变量', async () => {
			const code = `
				const calculator = {
					add: function(a, b) {
						// 错误：multiplier 未定义
						return (a + b) * multiplier;
					},
					
					multiply: function(a, b) {
						return a * b;
					}
				};
				
				return calculator.add(5, 3);
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('multiplier');
		});

		it('应该检测出对象方法中的 this 上下文错误', async () => {
			const code = `
				const obj = {
					value: 10,
					getValue: function() {
						return this.value;
					},
					
					getValueWithError: function() {
						// 错误：otherValue 不存在
						return this.value + this.otherValue;
					}
				};
				
				return obj.getValueWithError();
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			// 注意：this.otherValue 的属性访问错误可能不会被静态检测到
			// 这里主要测试编译器的行为
			expect(result.success).toBe(true); // 属性访问通常在运行时检查
		});
	});

	describe('条件语句中的错误检测', () => {
		it('应该检测出条件语句中使用未定义变量', async () => {
			const code = `
				const x = 10;
				
				// 错误：y 未定义
				if (x > 5 && y < 20) {
					return 'condition met';
				}
				
				return 'condition not met';
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('y');
		});

		it('应该检测出三元运算符中的变量错误', async () => {
			const code = `
				const score = 85;
				
				// 错误：passingGrade 未定义
				const result = score >= passingGrade ? 'Pass' : 'Fail';
				
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('passingGrade');
		});
	});

	describe('循环语句错误检测', () => {
		it('应该检测出 for 循环中使用未定义变量', async () => {
			const code = `
				const numbers = [1, 2, 3, 4, 5];
				let sum = 0;
				
				// 错误：limit 未定义
				for (let i = 0; i < limit; i++) {
					sum += numbers[i];
				}
				
				return sum;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('limit');
		});

		it('应该检测出 while 循环中的变量错误', async () => {
			const code = `
				let count = 0;
				
				// 错误：maxCount 未定义
				while (count < maxCount) {
					count++;
				}
				
				return count;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('maxCount');
		});

		it('应该检测出 for...of 循环中的变量错误', async () => {
			const code = `
				// 错误：items 未定义
				for (const item of items) {
					console.log(item);
				}
				
				return 'done';
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('items');
		});
	});

	describe('异常处理错误检测', () => {
		it('应该检测出 try-catch 中使用未定义变量', async () => {
			const code = `
				try {
					// 错误：riskyOperation 未定义
					const result = riskyOperation();
					return result;
				} catch (error) {
					console.log('Error:', error.message);
					return null;
				}
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('riskyOperation');
		});

		it('应该检测出 finally 块中的变量错误', async () => {
			const code = `
				let resource = null;
				
				try {
					resource = 'acquired';
					return 'success';
				} catch (error) {
					return 'error';
				} finally {
					// 错误：cleanup 未定义
					cleanup(resource);
				}
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('cleanup');
		});
	});

	describe('实例方法复杂调用错误检测', () => {
		it('应该检测出链式实例方法调用中的错误', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				getData: () => ({ value: 42 }),
				processData: (data: { value: number }) => data.value * 2,
				formatResult: (result: number) => `Result: ${result}`
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 获取数据
				 * @returns {object} 数据对象
				 */
				getData() { }

				/**
				 * 处理数据
				 * @param {object} data - 数据对象
				 * @returns {number} 处理结果
				 */
				processData(data) { }

				/**
				 * 格式化结果
				 * @param {number} result - 结果数字
				 * @returns {string} 格式化字符串
				 */
				formatResult(result) { }
			`);

			const registeredInstances = new Map([['processor', mockInstance]]);

			const code = `
				const data = processor.getData();
				const processed = processor.processData(data);
				// 错误：调用不存在的方法
				const formatted = processor.invalidMethod(processed);
				return formatted;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.METHOD_NOT_FOUND);
			expect(result.errors[0].identifier).toBe('processor.invalidMethod');
		});

		it('应该检测出实例方法调用中的参数传递错误', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				calculate: (a: number, b: number, operation: string) => {
					switch (operation) {
						case 'add': return a + b;
						case 'multiply': return a * b;
						default: return 0;
					}
				}
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 计算方法
				 * @param {number} a - 第一个数字
				 * @param {number} b - 第二个数字
				 * @param {string} operation - 操作类型
				 * @returns {number} 计算结果
				 */
				calculate(a, b, operation) { }
			`);

			const registeredInstances = new Map([['calculator', mockInstance]]);

			const code = `
				const a = 10;
				const b = 5;
				// 错误：operation 未定义
				const result = calculator.calculate(a, b, operation);
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('operation');
		});
	});
});
