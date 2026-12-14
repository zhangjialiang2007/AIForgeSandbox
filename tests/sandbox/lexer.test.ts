/**
 * Lexer 词法分析器测试
 * 
 * 测试词法分析器的标记识别、位置跟踪、错误处理等功能。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { JsLexer, TokenType } from 'ai-forge-parser';

describe('Lexer', () => {
	let lexer: JsLexer;

	beforeEach(() => {
		lexer = new JsLexer();
	});

	describe('基本标记识别', () => {
		it('应该识别数字字面量', () => {
			lexer.setInput('123 45.67 0xFF 0b1010 123n');
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.NUMBER);
			expect(tokens[0].value).toBe('123');

			expect(tokens[1].type).toBe(TokenType.NUMBER);
			expect(tokens[1].value).toBe('45.67');

			expect(tokens[2].type).toBe(TokenType.NUMBER);
			expect(tokens[2].value).toBe('0xFF');

			expect(tokens[3].type).toBe(TokenType.NUMBER);
			expect(tokens[3].value).toBe('0b1010');

			expect(tokens[4].type).toBe(TokenType.BIGINT);
			expect(tokens[4].value).toBe('123n');
		});

		it('应该识别字符串字面量', () => {
			lexer.setInput('"hello" \'world\' `template`');
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.STRING);
			expect(tokens[0].value).toBe('"hello"');

			expect(tokens[1].type).toBe(TokenType.STRING);
			expect(tokens[1].value).toBe('\'world\'');

			expect(tokens[2].type).toBe(TokenType.STRING);
			expect(tokens[2].value).toBe('`template`');
		});

		it('应该将包含嵌套模板字符串的模板字面量识别为单个模板 token', () => {
			const code = 'const t = `outer ${flag ? `inner ${x}` : \'no\'} end`;';
			lexer.setInput(code);

			const tokens = lexer.tokenize();
			const templateTokens = tokens.filter(t => t.type === TokenType.TEMPLATE_START);

			expect(templateTokens).toHaveLength(1);
			expect(templateTokens[0].value).toContain('`outer ${flag ? `inner ${x}` : \'no\'} end`');
		});

		it('应该识别布尔值和特殊值', () => {
			lexer.setInput('true false null undefined');
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.BOOLEAN);
			expect(tokens[0].value).toBe('true');

			expect(tokens[1].type).toBe(TokenType.BOOLEAN);
			expect(tokens[1].value).toBe('false');

			expect(tokens[2].type).toBe(TokenType.NULL);
			expect(tokens[2].value).toBe('null');

			expect(tokens[3].type).toBe(TokenType.UNDEFINED);
			expect(tokens[3].value).toBe('undefined');
		});

		it('应该识别标识符和关键字', () => {
			lexer.setInput('let const var if else function');
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.KEYWORD);
			expect(tokens[0].value).toBe('let');

			expect(tokens[1].type).toBe(TokenType.KEYWORD);
			expect(tokens[1].value).toBe('const');

			expect(tokens[2].type).toBe(TokenType.KEYWORD);
			expect(tokens[2].value).toBe('var');

			expect(tokens[3].type).toBe(TokenType.KEYWORD);
			expect(tokens[3].value).toBe('if');

			expect(tokens[4].type).toBe(TokenType.KEYWORD);
			expect(tokens[4].value).toBe('else');

			expect(tokens[5].type).toBe(TokenType.KEYWORD);
			expect(tokens[5].value).toBe('function');
		});

		it('应该识别普通标识符', () => {
			lexer.setInput('myVariable _private $jquery');
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.IDENTIFIER);
			expect(tokens[0].value).toBe('myVariable');

			expect(tokens[1].type).toBe(TokenType.IDENTIFIER);
			expect(tokens[1].value).toBe('_private');

			expect(tokens[2].type).toBe(TokenType.IDENTIFIER);
			expect(tokens[2].value).toBe('$jquery');
		});
	});

	describe('操作符识别', () => {
		it('应该识别算术操作符', () => {
			lexer.setInput('+ - * / % **');
			const tokens = lexer.tokenize();

			const nonEofTokens = tokens.filter(t => t.type !== TokenType.EOF);
			nonEofTokens.forEach(token => {
				expect(token.type).toBe(TokenType.ARITHMETIC);
			});

			expect(nonEofTokens.map(t => t.value)).toEqual(['+', '-', '*', '/', '%', '**']);
		});

		it('应该识别比较操作符', () => {
			lexer.setInput('== === != !== < > <= >=');
			const tokens = lexer.tokenize();

			const nonEofTokens = tokens.filter(t => t.type !== TokenType.EOF);
			nonEofTokens.forEach(token => {
				expect(token.type).toBe(TokenType.COMPARISON);
			});

			expect(nonEofTokens.map(t => t.value)).toEqual(['==', '===', '!=', '!==', '<', '>', '<=', '>=']);
		});

		it('应该识别逻辑操作符', () => {
			lexer.setInput('&& || ! ??');
			const tokens = lexer.tokenize();

			const nonEofTokens = tokens.filter(t => t.type !== TokenType.EOF);
			nonEofTokens.forEach(token => {
				expect(token.type).toBe(TokenType.LOGICAL);
			});

			expect(nonEofTokens.map(t => t.value)).toEqual(['&&', '||', '!', '??']);
		});

		it('应该识别赋值操作符', () => {
			lexer.setInput('= += -= *= /= %= **=');
			const tokens = lexer.tokenize();

			const nonEofTokens = tokens.filter(t => t.type !== TokenType.EOF);
			nonEofTokens.forEach(token => {
				expect(token.type).toBe(TokenType.ASSIGNMENT);
			});

			expect(nonEofTokens.map(t => t.value)).toEqual(['=', '+=', '-=', '*=', '/=', '%=', '**=']);
		});

		it('应该识别位运算操作符', () => {
			lexer.setInput('& | ^ ~ << >> >>>');
			const tokens = lexer.tokenize();

			const nonEofTokens = tokens.filter(t => t.type !== TokenType.EOF);
			nonEofTokens.forEach(token => {
				expect(token.type).toBe(TokenType.BITWISE);
			});

			expect(nonEofTokens.map(t => t.value)).toEqual(['&', '|', '^', '~', '<<', '>>', '>>>']);
		});

		it('应该识别箭头操作符', () => {
			lexer.setInput('=>');
			const tokens = lexer.tokenize();

			const nonEofTokens = tokens.filter(t => t.type !== TokenType.EOF);
			expect(nonEofTokens).toHaveLength(1);
			expect(nonEofTokens[0].type).toBe(TokenType.ARROW);
			expect(nonEofTokens[0].value).toBe('=>');
		});

		it('应该正确区分箭头操作符和大于等于操作符', () => {
			lexer.setInput('=> >=');
			const tokens = lexer.tokenize();

			const nonEofTokens = tokens.filter(t => t.type !== TokenType.EOF);
			expect(nonEofTokens).toHaveLength(2);

			expect(nonEofTokens[0].type).toBe(TokenType.ARROW);
			expect(nonEofTokens[0].value).toBe('=>');

			expect(nonEofTokens[1].type).toBe(TokenType.COMPARISON);
			expect(nonEofTokens[1].value).toBe('>=');
		});
	});

	describe('标点符号识别', () => {
		it('应该识别括号', () => {
			lexer.setInput('() [] {}');
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.PAREN_OPEN);
			expect(tokens[1].type).toBe(TokenType.PAREN_CLOSE);
			expect(tokens[2].type).toBe(TokenType.BRACKET_OPEN);
			expect(tokens[3].type).toBe(TokenType.BRACKET_CLOSE);
			expect(tokens[4].type).toBe(TokenType.BRACE_OPEN);
			expect(tokens[5].type).toBe(TokenType.BRACE_CLOSE);
		});

		it('应该识别其他标点符号', () => {
			lexer.setInput('; , . : ?');
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.SEMICOLON);
			expect(tokens[1].type).toBe(TokenType.COMMA);
			expect(tokens[2].type).toBe(TokenType.DOT);
			expect(tokens[3].type).toBe(TokenType.COLON);
			expect(tokens[4].type).toBe(TokenType.QUESTION);
		});
	});

	describe('注释处理', () => {
		it('应该跳过单行注释', () => {
			lexer.setInput('let x = 1; // this is a comment\nlet y = 2;');
			const tokens = lexer.tokenize();

			// 应该只包含代码标记，不包含注释
			const codeTokens = tokens.filter(t => t.type !== TokenType.EOF);
			expect(codeTokens.length).toBe(10); // let x = 1 ; let y = 2 ;
		});

		it('应该跳过多行注释', () => {
			lexer.setInput('let x = 1; /* this is a\nmulti-line comment */ let y = 2;');
			const tokens = lexer.tokenize();

			// 应该只包含代码标记，不包含注释
			const codeTokens = tokens.filter(t => t.type !== TokenType.EOF);
			expect(codeTokens.length).toBe(10); // let x = 1 ; let y = 2 ;
		});
	});

	describe('位置跟踪', () => {
		it('应该正确跟踪行号和列号', () => {
			lexer.setInput('let x = 1;\nlet y = 2;');
			const tokens = lexer.tokenize();

			// 第一行的标记
			expect(tokens[0].line).toBe(1); // let
			expect(tokens[0].column).toBe(1);

			expect(tokens[1].line).toBe(1); // x
			expect(tokens[1].column).toBe(5);

			// 第二行的标记
			const secondLineTokens = tokens.filter(t => t.line === 2);
			expect(secondLineTokens.length).toBeGreaterThan(0);
			expect(secondLineTokens[0].value).toBe('let');
		});

		it('应该正确跟踪起始和结束位置', () => {
			lexer.setInput('hello world');
			const tokens = lexer.tokenize();

			expect(tokens[0].start).toBe(0);
			expect(tokens[0].end).toBe(5);
			expect(tokens[0].value).toBe('hello');

			expect(tokens[1].start).toBe(6);
			expect(tokens[1].end).toBe(11);
			expect(tokens[1].value).toBe('world');
		});
	});

	describe('错误处理', () => {
		it('应该处理意外字符', () => {
			lexer.setInput('let x = @invalid;');

			expect(() => {
				lexer.tokenize();
			}).toThrow(/Unexpected character/);
		});

		it('应该提供错误位置信息', () => {
			lexer.setInput('let x = \n@invalid;');

			try {
				lexer.tokenize();
			} catch (error) {
				expect(error).toBeInstanceOf(Error);
				expect((error as Error).message).toContain('line 2');
			}
		});
	});

	describe('边界条件', () => {
		it('应该处理空输入', () => {
			lexer.setInput('');
			const tokens = lexer.tokenize();

			expect(tokens).toHaveLength(1);
			expect(tokens[0].type).toBe(TokenType.EOF);
		});

		it('应该处理只有空白字符的输入', () => {
			lexer.setInput('   \n\t  \r\n  ');
			const tokens = lexer.tokenize();

			expect(tokens).toHaveLength(1);
			expect(tokens[0].type).toBe(TokenType.EOF);
		});

		it('应该处理长字符串', () => {
			const longString = '"' + 'a'.repeat(1000) + '"';
			lexer.setInput(longString);
			const tokens = lexer.tokenize();

			expect(tokens[0].type).toBe(TokenType.STRING);
			expect(tokens[0].value).toBe(longString);
		});
	});

	describe('API 方法', () => {
		it('nextToken 应该逐个返回标记', () => {
			lexer.setInput('let x = 1;');

			expect(lexer.nextToken().value).toBe('let');
			expect(lexer.nextToken().value).toBe('x');
			expect(lexer.nextToken().value).toBe('=');
			expect(lexer.nextToken().value).toBe('1');
			expect(lexer.nextToken().value).toBe(';');
			expect(lexer.nextToken().type).toBe(TokenType.EOF);
		});

		it('peekToken 应该查看下一个标记但不消费', () => {
			lexer.setInput('let x');

			expect(lexer.peekToken().value).toBe('let');
			expect(lexer.peekToken().value).toBe('let'); // 再次查看应该返回相同标记
			expect(lexer.nextToken().value).toBe('let'); // 现在消费
			expect(lexer.peekToken().value).toBe('x');
		});

		it('isAtEnd 应该正确检查是否到达末尾', () => {
			lexer.setInput('x');

			expect(lexer.isAtEnd()).toBe(false);
			lexer.nextToken(); // 消费 'x'
			expect(lexer.isAtEnd()).toBe(true);
		});

		it('getCurrentPosition 应该返回当前位置', () => {
			lexer.setInput('hello world');

			expect(lexer.getCurrentPosition()).toBe(0);
			lexer.nextToken(); // 消费 'hello'
			expect(lexer.getCurrentPosition()).toBeGreaterThan(0);
		});
	});

	describe('静态方法', () => {
		it('isKeyword 应该正确识别关键字', () => {
			expect(JsLexer.isKeyword('let')).toBe(true);
			expect(JsLexer.isKeyword('const')).toBe(true);
			expect(JsLexer.isKeyword('if')).toBe(true);
			expect(JsLexer.isKeyword('myVariable')).toBe(false);
		});

		it('isOperator 应该正确识别操作符', () => {
			expect(JsLexer.isOperator('+')).toBe(true);
			expect(JsLexer.isOperator('==')).toBe(true);
			expect(JsLexer.isOperator('&&')).toBe(true);
			expect(JsLexer.isOperator('abc')).toBe(false);
		});

		it('getOperatorType 应该返回正确的操作符类型', () => {
			expect(JsLexer.getOperatorType('+')).toBe(TokenType.ARITHMETIC);
			expect(JsLexer.getOperatorType('==')).toBe(TokenType.COMPARISON);
			expect(JsLexer.getOperatorType('&&')).toBe(TokenType.LOGICAL);
			expect(JsLexer.getOperatorType('=')).toBe(TokenType.ASSIGNMENT);
		});
	});
});
