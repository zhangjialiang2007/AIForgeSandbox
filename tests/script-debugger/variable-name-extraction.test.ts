/**
 * 变量名提取测试
 *
 * 验证 DebugCodeInjector 能够正确提取变量名并传递给 getVariableTrackingCode
 */

import { DebugCodeInjector, InjectionContentProvider } from '@/script-debugger/code-injector';
import { JsParser, JsLexer, ASTNodeType } from 'ai-forge-parser';

describe('变量名提取测试', () => {
	let parser: JsParser;
	let lexer: JsLexer;
	let capturedVariableNames: string[];
	let capturedLines: number[];
	let capturedContexts: string[];

	// 模拟内容提供者，捕获传递的变量名
	const mockContentProvider: InjectionContentProvider = {
		getBreakpointCode: (line: number, isAsync: boolean, context?: string) => {
			return `__debug_breakpoint_check__(${line}, ${isAsync}, '${context}');`;
		},
		getVariableTrackingCode: (variableName: string, line: number, context?: string) => {
			// 捕获传递的变量名
			capturedVariableNames.push(variableName);
			capturedLines.push(line);
			capturedContexts.push(context || '');
			return `__debug_variable_track__('${variableName}', ${line}, '${context}');`;
		},
		getStepExecutionCode: (line: number, isAsync: boolean, context?: string) => {
			return `__debug_step_execution__(${line}, ${isAsync}, '${context}');`;
		},
		getCustomCode: (context: string, line: number, isAsync: boolean) => {
			return `__debug_custom__('${context}', ${line}, ${isAsync});`;
		}
	};

	beforeEach(() => {
		parser = new JsParser();
		lexer = new JsLexer();
		capturedVariableNames = [];
		capturedLines = [];
		capturedContexts = [];
	});

	describe('简单变量声明', () => {
		it('应该正确提取单个变量名', () => {
			const code = `
                let x = 10;
                const y = 20;
                var z = 30;
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			const result = injector.injectCode(code, ast, 'test-context');
			const injectedCode = result.injectedCode || '';

			// 验证捕获的变量名
			expect(capturedVariableNames).toContain('x');
			expect(capturedVariableNames).toContain('y');
			expect(capturedVariableNames).toContain('z');

			// 验证注入的代码包含正确的变量名
			expect(injectedCode).toContain("__debug_variable_track__('x', 1, 'test-context')");
			expect(injectedCode).toContain("__debug_variable_track__('y', 1, 'test-context')");
			expect(injectedCode).toContain("__debug_variable_track__('z', 1, 'test-context')");
		});

		it('应该正确提取多个变量声明', () => {
			const code = `
                let a = 1, b = 2, c = 3;
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			const result = injector.injectCode(code, ast, 'multi-var-test');
			const injectedCode = result.injectedCode || '';

			// 验证捕获的变量名
			expect(capturedVariableNames).toContain('a');
			expect(capturedVariableNames).toContain('b');
			expect(capturedVariableNames).toContain('c');

			// 验证注入的代码包含正确的变量名
			expect(injectedCode).toContain("__debug_variable_track__('a', 1, 'multi-var-test')");
			expect(injectedCode).toContain("__debug_variable_track__('b', 1, 'multi-var-test')");
			expect(injectedCode).toContain("__debug_variable_track__('c', 1, 'multi-var-test')");
		});
	});

	describe('解构赋值', () => {
		it('应该正确提取数组解构中的变量名', () => {
			const code = `
                const [first, second, third] = array;
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			const result = injector.injectCode(code, ast, 'array-destructure-test');
			const injectedCode = result.injectedCode || '';

			// 验证捕获的变量名
			expect(capturedVariableNames).toContain('first');
			expect(capturedVariableNames).toContain('second');
			expect(capturedVariableNames).toContain('third');

			// 验证注入的代码包含正确的变量名
			expect(injectedCode).toContain("__debug_variable_track__('first', 1, 'array-destructure-test')");
			expect(injectedCode).toContain("__debug_variable_track__('second', 1, 'array-destructure-test')");
			expect(injectedCode).toContain("__debug_variable_track__('third', 1, 'array-destructure-test')");
		});

		it('应该正确提取对象解构中的变量名', () => {
			const code = `
                const { name, age, city } = person;
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			const result = injector.injectCode(code, ast, 'object-destructure-test');
			const injectedCode = result.injectedCode || '';

			// 验证捕获的变量名
			expect(capturedVariableNames).toContain('name');
			expect(capturedVariableNames).toContain('age');
			expect(capturedVariableNames).toContain('city');

			// 验证注入的代码包含正确的变量名
			expect(injectedCode).toContain("__debug_variable_track__('name', 1, 'object-destructure-test')");
			expect(injectedCode).toContain("__debug_variable_track__('age', 1, 'object-destructure-test')");
			expect(injectedCode).toContain("__debug_variable_track__('city', 1, 'object-destructure-test')");
		});
	});

	describe('复杂场景', () => {
		it('应该正确处理混合变量声明', () => {
			const code = `
                let x = 10;
                const [a, b] = array;
                var { name, age } = person;
                let y = 20, z = 30;
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			const result = injector.injectCode(code, ast, 'mixed-test');
			const injectedCode = result.injectedCode || '';

			// 验证捕获的所有变量名
			const expectedVariables = ['x', 'a', 'b', 'name', 'age', 'y', 'z'];
			for (const varName of expectedVariables) {
				expect(capturedVariableNames).toContain(varName);
				expect(injectedCode).toContain(`__debug_variable_track__('${varName}', 1, 'mixed-test')`);
			}
		});

		it('应该正确传递上下文信息', () => {
			const code = `
                let testVar = 42;
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			injector.injectCode(code, ast, 'context-test');

			// 验证上下文信息正确传递
			expect(capturedContexts).toContain('context-test');
		});
	});

	describe('边界情况', () => {
		it('应该处理空变量声明', () => {
			const code = `
                // 没有变量声明的代码
                console.log('hello');
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			injector.injectCode(code, ast, 'empty-test');

			// 应该没有捕获到变量名
			expect(capturedVariableNames).toHaveLength(0);
		});

		it('应该处理函数内的变量声明', () => {
			const code = `
                function testFunction() {
                    let localVar = 100;
                    const localConst = 200;
                }
            `;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const injector = new DebugCodeInjector(mockContentProvider);
			const result = injector.injectCode(code, ast, 'function-test');
			const injectedCode = result.injectedCode || '';

			// 验证函数内变量被正确捕获
			expect(capturedVariableNames).toContain('localVar');
			expect(capturedVariableNames).toContain('localConst');

			expect(injectedCode).toContain("__debug_variable_track__('localVar', 1, 'function-test')");
			expect(injectedCode).toContain("__debug_variable_track__('localConst', 1, 'function-test')");
		});
	});
});
