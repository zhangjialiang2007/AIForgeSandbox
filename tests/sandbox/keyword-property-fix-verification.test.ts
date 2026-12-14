/**
 * 验证关键字作为属性名的修复
 * 
 * 这个测试专门验证修复的问题：
 * "Parse error: Expected property name after '.'. Got 'catch' at line 99, column 6"
 * 
 * @author AI Forge Team
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { JsLexer, JsParser } from 'ai-forge-parser';

describe('关键字作为属性名修复验证', () => {
	let sandbox: ScriptSandbox;
	let lexer: JsLexer;
	let parser: JsParser;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
		lexer = new JsLexer();
		parser = new JsParser();
	});

	describe('对象字面量中的关键字属性', () => {
		it('应该支持 try-catch-finally 关键字作为属性名', async () => {
			const code = `
				const errorHandlers = {
					try: function() { return 'try handler'; },
					catch: function() { return 'catch handler'; },
					finally: function() { return 'finally handler'; },
					throw: function() { return 'throw handler'; }
				};

				return {
					try: errorHandlers.try(),
					catch: errorHandlers.catch(),
					finally: errorHandlers.finally(),
					throw: errorHandlers.throw()
				};
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				try: 'try handler',
				catch: 'catch handler',
				finally: 'finally handler',
				throw: 'throw handler'
			});
		});

		it('应该支持所有控制流关键字作为属性名', async () => {
			const code = `
				const controlFlow = {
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
					return: 'return value'
				};

				return controlFlow.if + ' ' + controlFlow.else + ' ' + controlFlow.for;
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('if value else value for value');
		});

		it('应该支持函数和类相关关键字作为属性名', async () => {
			const code = `
				const keywords = {
					function: 'function value',
					class: 'class value',
					extends: 'extends value',
					super: 'super value',
					this: 'this value',
					new: 'new value',
					async: 'async value',
					await: 'await value'
				};

				return keywords.function + ' ' + keywords.class + ' ' + keywords.new;
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('function value class value new value');
		});
	});

	describe('属性访问中的关键字', () => {
		it('应该支持点操作符访问关键字属性', async () => {
			const code = `
				const obj = {
					catch: 'caught',
					finally: 'finished',
					try: 'attempted'
				};

				let result = '';
				result += obj.catch + ' ';
				result += obj.finally + ' ';
				result += obj.try;

				return result;
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('caught finished attempted');
		});

		it('应该支持方括号访问关键字属性', async () => {
			const code = `
				const obj = {
					catch: 'caught',
					finally: 'finished',
					try: 'attempted'
				};

				return obj['catch'] + ' ' + obj['finally'] + ' ' + obj['try'];
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('caught finished attempted');
		});
	});

	describe('重现原始错误场景', () => {
		it('应该能够解析包含关键字属性访问的复杂代码', async () => {
			const code = `
				// 模拟原始错误场景
				const errorUtils = {
					catch: function(error) {
						return 'Error caught: ' + error.message;
					},
					finally: function() {
						return 'Cleanup completed';
					}
				};

				try {
					throw new Error('Test error');
				} catch (error) {
					const catchResult = errorUtils.catch(error);
					const finallyResult = errorUtils.finally();
					return catchResult + '; ' + finallyResult;
				}
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('Error caught: Test error; Cleanup completed');
		});

		it('应该能够处理嵌套的关键字属性访问', async () => {
			const code = `
				const config = {
					handlers: {
						try: { action: 'attempt' },
						catch: { action: 'handle' },
						finally: { action: 'cleanup' }
					}
				};

				return config.handlers.try.action + ' -> ' + 
				       config.handlers.catch.action + ' -> ' + 
				       config.handlers.finally.action;
			`;

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('attempt -> handle -> cleanup');
		});
	});

	describe('语法解析验证', () => {
		it('应该正确解析包含关键字属性的对象字面量', () => {
			const code = `
				const obj = {
					catch: 'value1',
					finally: 'value2',
					try: 'value3'
				};
			`;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);
			const validation = parser.validate(ast);

			expect(validation.valid).toBe(true);
			expect(validation.errors).toHaveLength(0);
		});

		it('应该正确解析包含关键字属性访问的表达式', () => {
			const code = `obj.catch + obj.finally + obj.try`;

			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parseExpression(tokens);

			expect(ast.type).toBe('BinaryExpression');
		});

		// 解析错误相关的详细行列信息由语法修复模块统一生成，
		// 此处仅在实现中补充了必要的位置信息，后续如有回归可在专门的 parser 测试中补充更精细的用例。
	});
});
