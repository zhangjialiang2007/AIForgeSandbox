/**
 * 编译器错误信息质量测试
 * 
 * 测试编译器生成的错误信息是否准确、详细且有助于大模型自行修复代码问题。
 * 重点测试错误位置、错误描述、上下文信息等的准确性。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';
import { CodeCompiler, CompileErrorCode } from '@/sandbox/code-compiler';
import { JsLexer, JsParser } from 'ai-forge-parser';

describe('编译器错误信息质量测试', () => {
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

	describe('错误位置准确性测试', () => {
		it('应该准确报告单行错误的位置', async () => {
			const code = `const result = undefinedVar + 10;`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].location.line).toBe(1);
			expect(result.errors[0].location.column).toBeGreaterThan(0);
			expect(result.errors[0].location.start).toBeGreaterThan(0);
			expect(result.errors[0].location.end).toBeGreaterThan(result.errors[0].location.start);
		});

		it('应该准确报告多行代码中错误的位置', async () => {
			const code = `
				const a = 1;
				const b = 2;
				const c = undefinedVar; // 错误在第4行
				const d = 4;
				return a + b + c + d;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].location.line).toBe(4);
			expect(result.errors[0].identifier).toBe('undefinedVar');
		});

		it('应该准确报告复杂表达式中错误的位置', async () => {
			const code = `
				const x = 10;
				const y = 20;
				const result = x + y * undefinedVar - 5; // 错误在第4行
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].location.line).toBe(4);
			expect(result.errors[0].identifier).toBe('undefinedVar');
		});

		it('应该准确报告函数调用中错误的位置', async () => {
			const code = `
				function test() {
					return 42;
				}
				
				const result = test() + undefinedFunction(); // 错误在第6行
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].location.line).toBe(6);
			expect(result.errors[0].identifier).toBe('undefinedFunction');
		});
	});

	describe('错误上下文信息测试', () => {
		it('应该提供实例方法错误的详细上下文', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				validMethod1: () => 'result1',
				validMethod2: (param: string) => `result: ${param}`,
				validMethod3: (a: number, b: number) => a + b
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 有效方法1
				 * @returns {string} 返回值
				 */
				validMethod1() { }

				/**
				 * 有效方法2
				 * @param {string} param - 参数
				 * @returns {string} 返回值
				 */
				validMethod2(param) { }

				/**
				 * 有效方法3
				 * @param {number} a - 第一个数字
				 * @param {number} b - 第二个数字
				 * @returns {number} 返回值
				 */
				validMethod3(a, b) { }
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

			const error = result.errors[0];
			expect(error.code).toBe(CompileErrorCode.METHOD_NOT_FOUND);
			expect(error.identifier).toBe('testInstance.invalidMethod');
			expect(error.context?.instanceName).toBe('testInstance');
			expect(error.context?.methodName).toBe('invalidMethod');
			expect(error.context?.availableMethods).toEqual(['validMethod1', 'validMethod2', 'validMethod3']);
		});

		it('应该提供方法参数错误的详细上下文', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				methodWithParams: (param1: string, param2: number, param3: boolean) => `${param1}: ${param2}, ${param3}`
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 需要三个参数的方法
				 * @param {string} param1 - 第一个参数
				 * @param {number} param2 - 第二个参数
				 * @param {boolean} param3 - 第三个参数
				 * @returns {string} 返回值
				 */
				methodWithParams(param1, param2, param3) { }
			`);

			const registeredInstances = new Map([['testInstance', mockInstance]]);

			const code = `
				// 错误：只提供了一个参数，但需要三个
				const result = testInstance.methodWithParams('only one');
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);

			const error = result.errors[0];
			expect(error.code).toBe(CompileErrorCode.INVALID_METHOD_ARGUMENTS);
			expect(error.identifier).toBe('testInstance.methodWithParams');
			expect(error.context?.instanceName).toBe('testInstance');
			expect(error.context?.methodName).toBe('methodWithParams');
			expect(error.context?.expectedParams).toBe(3);
			expect(error.context?.providedParams).toBe(1);
		});
	});

	describe('多个错误的处理测试', () => {
		it('应该检测并报告多个独立的错误', async () => {
			const code = `
				const a = undefinedVar1; // 错误1
				const b = undefinedVar2; // 错误2
				const c = undefinedVar3; // 错误3
				return a + b + c;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(3);

			const errorIdentifiers = result.errors.map(e => e.identifier);
			expect(errorIdentifiers).toContain('undefinedVar1');
			expect(errorIdentifiers).toContain('undefinedVar2');
			expect(errorIdentifiers).toContain('undefinedVar3');
		});

		it('应该检测并报告同一行中的多个错误', async () => {
			const code = `
				const result = undefinedVar1 + undefinedVar2 * undefinedVar3;
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(3);

			// 所有错误都应该在第2行
			result.errors.forEach(error => {
				expect(error.location.line).toBe(2);
			});
		});

		it('应该检测并报告不同类型的错误', async () => {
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
				const a = undefinedVar; // 变量未定义错误
				const b = testInstance.invalidMethod(); // 方法不存在错误
				return a + b;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(2);

			const errorCodes = result.errors.map(e => e.code);
			expect(errorCodes).toContain(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(errorCodes).toContain(CompileErrorCode.METHOD_NOT_FOUND);
		});
	});

	describe('错误信息的可读性测试', () => {
		it('应该为变量未定义错误提供清晰的标识符', async () => {
			const code = `
				const result = someUndefinedVariable + 10;
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('someUndefinedVariable');
		});

		it('应该为方法调用错误提供完整的方法标识符', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				existingMethod: () => 'exists'
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 存在的方法
				 * @returns {string} 返回值
				 */
				existingMethod() { }
			`);

			const registeredInstances = new Map([['myInstance', mockInstance]]);

			const code = `
				const result = myInstance.nonExistentMethod();
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.METHOD_NOT_FOUND);
			expect(result.errors[0].identifier).toBe('myInstance.nonExistentMethod');
		});
	});

	describe('边界情况错误检测', () => {
		it('应该正确处理空代码', async () => {
			const code = '';

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});

		it('应该正确处理只有注释的代码', async () => {
			const code = `
				// 这是一个注释
				/* 这是另一个注释 */
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});

		it('应该正确处理复杂的嵌套结构', async () => {
			const code = `
				function outer() {
					function inner() {
						if (true) {
							for (let i = 0; i < 3; i++) {
								try {
									// 错误：undefinedVar 未定义
									return undefinedVar;
								} catch (e) {
									console.log(e);
								}
							}
						}
					}
					return inner();
				}
				return outer();
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('undefinedVar');
			expect(result.errors[0].location.line).toBeGreaterThan(0);
		});
	});

	describe('实际场景错误检测', () => {
		it('应该检测出实际AI生成代码中的典型错误', async () => {
			// 模拟AI生成的有问题的代码
			const code = `
				// AI 经常生成这样的代码：使用了未定义的变量
				function processUserData() {
					const userData = getUserData(); // getUserData 未定义
					
					if (userData && userData.isValid) {
						const processedData = {
							id: userData.id,
							name: userData.name,
							email: userData.email,
							timestamp: currentTimestamp // currentTimestamp 未定义
						};
						
						return processedData;
					}
					
					return null;
				}
				
				return processUserData();
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map());

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(2);

			const errorIdentifiers = result.errors.map(e => e.identifier);
			expect(errorIdentifiers).toContain('getUserData');
			expect(errorIdentifiers).toContain('currentTimestamp');
		});

		it('应该检测出AI生成的实例方法调用错误', async () => {
			const mockInstance = new InstanceInvoker();
			const mockService = {
				getData: () => ({ id: 1, name: 'test' }),
				saveData: (data: { id: number; name: string }) => `Saved: ${data.name}`
			};

			mockInstance.setInstance(mockService);
			mockInstance.updateClassDescription(`
				/**
				 * 获取数据
				 * @returns {object} 数据对象
				 */
				getData() { }

				/**
				 * 保存数据
				 * @param {object} data - 数据对象
				 * @returns {string} 保存结果
				 */
				saveData(data) { }
			`);

			const registeredInstances = new Map([['dataService', mockInstance]]);

			// AI 经常生成这样的代码：调用不存在的方法
			const code = `
				const data = dataService.getData();
				const validated = dataService.validateData(data); // validateData 方法不存在
				const result = dataService.saveData(validated);
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.METHOD_NOT_FOUND);
			expect(result.errors[0].identifier).toBe('dataService.validateData');
			expect(result.errors[0].context?.availableMethods).toEqual(['getData', 'saveData']);
		});
	});
});
