/**
 * try-catch-finally 语句解析和执行测试
 * 
 * 测试沙箱对 try-catch-finally 语句的支持，包括：
 * - 基本的 try-catch 语句
 * - try-catch-finally 语句
 * - throw 语句
 * - 嵌套的 try-catch 语句
 * - 错误传播和处理
 * 
 * @author AI Forge Team
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { JsLexer, JsParser, ASTNodeType, TryStatementNode, ThrowStatementNode } from 'ai-forge-parser';

describe('try-catch-finally 语句解析和执行', () => {
	let sandbox: ScriptSandbox;
	let lexer: JsLexer;
	let parser: JsParser;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
		lexer = new JsLexer();
		parser = new JsParser();
	});

	describe('词法分析', () => {
		it('应该正确识别 try、catch、finally、throw 关键字', () => {
			const code = 'try { } catch (e) { } finally { } throw new Error();';
			lexer.setInput(code);
			const tokens = lexer.tokenize();

			const keywords = tokens.filter(token => token.type === 'KEYWORD');
			const keywordValues = keywords.map(token => token.value);

			expect(keywordValues).toContain('try');
			expect(keywordValues).toContain('catch');
			expect(keywordValues).toContain('finally');
			expect(keywordValues).toContain('throw');
			expect(keywordValues).toContain('new');
		});
	});

	describe('语法解析', () => {
		it('应该正确解析基本的 try-catch 语句', () => {
			const code = `
				try {
					console.log('try block');
				} catch (error) {
					console.log('catch block');
				}
			`;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			expect(ast.type).toBe(ASTNodeType.PROGRAM);
			expect(ast.body).toHaveLength(1);

			const tryStatement = ast.body[0] as TryStatementNode;
			expect(tryStatement.type).toBe(ASTNodeType.TRY_STATEMENT);
			expect(tryStatement.block).toBeDefined();
			expect(tryStatement.handler).toBeDefined();
			expect(tryStatement.finalizer).toBeUndefined();

			// 检查 catch 子句
			expect(tryStatement.handler?.type).toBe(ASTNodeType.CATCH_CLAUSE);
			expect(tryStatement.handler?.param?.name).toBe('error');
		});

		it('应该正确解析 try-catch-finally 语句', () => {
			const code = `
				try {
					console.log('try block');
				} catch (error) {
					console.log('catch block');
				} finally {
					console.log('finally block');
				}
			`;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			const tryStatement = ast.body[0] as TryStatementNode;
			expect(tryStatement.type).toBe(ASTNodeType.TRY_STATEMENT);
			expect(tryStatement.block).toBeDefined();
			expect(tryStatement.handler).toBeDefined();
			expect(tryStatement.finalizer).toBeDefined();
		});

		it('应该正确解析只有 try-finally 的语句', () => {
			const code = `
				try {
					console.log('try block');
				} finally {
					console.log('finally block');
				}
			`;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			const tryStatement = ast.body[0] as TryStatementNode;
			expect(tryStatement.type).toBe(ASTNodeType.TRY_STATEMENT);
			expect(tryStatement.block).toBeDefined();
			expect(tryStatement.handler).toBeUndefined();
			expect(tryStatement.finalizer).toBeDefined();
		});

		it('应该正确解析 throw 语句', () => {
			const code = `throw new Error('test error');`;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			expect(ast.body).toHaveLength(1);
			const throwStatement = ast.body[0] as ThrowStatementNode;
			expect(throwStatement.type).toBe(ASTNodeType.THROW_STATEMENT);
			expect(throwStatement.argument).toBeDefined();
		});

		it('应该在缺少 catch 或 finally 时报错', () => {
			const code = `
				try {
					console.log('try block');
				}
			`;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const validation = parser.validate(ast);

			expect(validation.valid).toBe(false);
			expect(validation.errors).toHaveLength(1);
			expect(validation.errors[0].message).toContain('Missing catch or finally after try');
		});
	});

	describe('代码执行', () => {
		it('应该正确执行基本的 try-catch 语句', async () => {
			const code = `
				let result = '';
				try {
					result += 'try ';
					throw new Error('test error');
					result += 'unreachable ';
				} catch (error) {
					result += 'catch ';
				}
				return result;
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('try catch ');
		});

		it('应该正确执行 try-catch-finally 语句', async () => {
			const code = `
				let result = '';
				try {
					result += 'try ';
					throw new Error('test error');
				} catch (error) {
					result += 'catch ';
				} finally {
					result += 'finally ';
				}
				return result;
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('try catch finally ');
		});

		it('应该在没有错误时跳过 catch 块', async () => {
			const code = `
				let result = '';
				try {
					result += 'try ';
				} catch (error) {
					result += 'catch ';
				} finally {
					result += 'finally ';
				}
				return result;
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('try finally ');
		});

		it('应该正确执行 throw 语句', async () => {
			const code = `
				let result = '';
				try {
					result += 'before throw ';
					throw new Error('custom error');
					result += 'after throw ';
				} catch (error) {
					result += 'caught: ' + error.message;
				}
				return result;
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('before throw caught: custom error');
		});

		it('应该正确处理嵌套的 try-catch 语句', async () => {
			const code = `
				let result = '';
				try {
					result += 'outer try ';
					try {
						result += 'inner try ';
						throw new Error('inner error');
					} catch (innerError) {
						result += 'inner catch ';
						throw new Error('rethrown error');
					}
				} catch (outerError) {
					result += 'outer catch ';
				}
				return result;
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('outer try inner try inner catch outer catch ');
		});

		it('应该正确处理不同类型的错误', async () => {
			const code = `
				let results = [];

				// JSON 解析错误
				try {
					JSON.parse('invalid json');
				} catch (error) {
					results.push('JSON error: ' + error.name);
				}

				// 空引用错误
				try {
					const obj = null;
					obj.someProperty;
				} catch (error) {
					results.push('Null error: ' + error.name);
				}

				// 函数调用错误
				try {
					const func = undefined;
					func();
				} catch (error) {
					results.push('Function error: ' + error.name);
				}

				return results;
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(Array.isArray(executionResult.value)).toBe(true);
			const results = executionResult.value as string[];
			expect(results).toHaveLength(3);
			expect(results[0]).toContain('JSON error:');
			expect(results[1]).toContain('Null error:');
			expect(results[2]).toContain('Function error:');
		});
	});

	describe('重现原始问题', () => {
		it('应该能够解析和执行原始的错误处理测试代码', async () => {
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

				return '测试完成';
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('测试完成');
		});

		it('应该正确处理对象属性访问中包含关键字的情况', async () => {
			// 这个测试重现了 "Expected property name after '.'. Got 'catch'" 错误
			const code = `
				const obj = {
					catch: function() { return 'catch method'; },
					finally: function() { return 'finally method'; },
					try: function() { return 'try method'; }
				};

				let result = '';
				result += obj.catch() + ' ';
				result += obj.finally() + ' ';
				result += obj.try();

				return result;
			`;

			const executionResult = await sandbox.executeCode(code);

			if (executionResult.executionStatus !== 'completed') {
				console.error('执行失败:', executionResult.error);
			}

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('catch method finally method try method');
		});

		it('应该正确处理复杂的错误处理测试代码', async () => {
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

				return '所有错误处理测试完成';
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('所有错误处理测试完成');
		});

		it('应该正确处理所有JavaScript关键字作为属性名', async () => {
			const code = `
				const obj = {
					// 控制流关键字
					if: 'if value',
					else: 'else value',
					for: 'for value',
					while: 'while value',
					do: 'do value',
					switch: 'switch value',
					case: 'case value',
					default: 'default value',
					break: 'break value',
					continue: 'continue value',
					return: 'return value',

					// 异常处理关键字
					try: 'try value',
					catch: 'catch value',
					finally: 'finally value',
					throw: 'throw value',

					// 函数和类关键字
					function: 'function value',
					class: 'class value',
					extends: 'extends value',
					super: 'super value',
					this: 'this value',
					new: 'new value',

					// 变量声明关键字
					var: 'var value',
					let: 'let value',
					const: 'const value',

					// 其他关键字
					typeof: 'typeof value',
					instanceof: 'instanceof value',
					in: 'in value',
					of: 'of value',
					async: 'async value',
					await: 'await value'
				};

				let result = '';
				result += obj.try + ' ';
				result += obj.catch + ' ';
				result += obj.finally + ' ';
				result += obj.throw + ' ';
				result += obj.if + ' ';
				result += obj.else + ' ';
				result += obj.function + ' ';
				result += obj.class;

				return result;
			`;

			const executionResult = await sandbox.executeCode(code);

			expect(executionResult.executionStatus).toBe('completed');
			expect(executionResult.value).toBe('try value catch value finally value throw value if value else value function value class value');
		});
	});
});
