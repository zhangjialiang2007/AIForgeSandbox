/**
 * 可选链 ?. 语法支持测试
 * 词法：?. 识别为 OPTIONAL_CHAIN；语法：a?.b、a?.[x]、a?.() 解析为带 optional 的 MemberExpression/CallExpression；沙箱编译能通过。
 */

import { JsLexer, JsParser, TokenType, ASTNodeType } from 'ai-forge-parser';
import { createSandbox, ExecutionStatus } from '@/sandbox';

describe('Optional chaining ?.', () => {
	describe('lexer', () => {
		it('tokenizes ?. as single OPTIONAL_CHAIN token', () => {
			const lexer = new JsLexer();
			lexer.setInput('a?.b');
			const tokens = lexer.tokenize();

			const types = tokens.map((t) => t.type).filter((t) => t !== TokenType.EOF);
			expect(types).toContain(TokenType.OPTIONAL_CHAIN);
			const opt = tokens.find((t) => t.type === TokenType.OPTIONAL_CHAIN);
			expect(opt?.value).toBe('?.');
		});

		it('does not split ?. into QUESTION and DOT', () => {
			const lexer = new JsLexer();
			lexer.setInput('x?.y');
			const tokens = lexer.tokenize();

			const nonEof = tokens.filter((t) => t.type !== TokenType.EOF);
			const questionCount = nonEof.filter((t) => t.type === TokenType.QUESTION).length;
			expect(questionCount).toBe(0);
			expect(nonEof.some((t) => t.type === TokenType.OPTIONAL_CHAIN)).toBe(true);
		});
	});

	describe('parser', () => {
		let lexer: JsLexer;
		let parser: JsParser;

		beforeEach(() => {
			lexer = new JsLexer();
			parser = new JsParser();
		});

		it('parses optional member access a?.b', () => {
			lexer.setInput('const x = a?.b;');
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			expect(ast.body.length).toBe(1);
			const decl = ast.body[0];
			expect(decl.type).toBe(ASTNodeType.VARIABLE_DECLARATION);
			const init = (decl as { declarations: { init?: { type: string; optional?: boolean } }[] }).declarations[0]?.init;
			expect(init?.type).toBe(ASTNodeType.MEMBER_EXPRESSION);
			expect((init as { optional?: boolean }).optional).toBe(true);
		});

		it('parses previousResult?.integralResult style expression', () => {
			lexer.setInput('const integralResult = previousResult?.integralResult;');
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			expect(ast.body.length).toBe(1);
			const decl = ast.body[0] as { declarations: { init?: { type: string; optional?: boolean; property?: { name: string } } }[] };
			const init = decl.declarations[0]?.init;
			expect(init?.type).toBe(ASTNodeType.MEMBER_EXPRESSION);
			expect(init?.optional).toBe(true);
			expect(init?.property?.name).toBe('integralResult');
		});

		it('parses optional call a?.()', () => {
			lexer.setInput('const x = fn?.();');
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			expect(ast.body.length).toBe(1);
			const decl = ast.body[0] as { declarations: { init?: { type: string; optional?: boolean } }[] };
			expect(decl.declarations[0]?.init?.type).toBe(ASTNodeType.CALL_EXPRESSION);
			expect(decl.declarations[0]?.init?.optional).toBe(true);
		});

		it('parses optional computed member a?.[x]', () => {
			lexer.setInput('const x = obj?.[key];');
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			expect(ast.body.length).toBe(1);
			const decl = ast.body[0] as { declarations: { init?: { type: string; optional?: boolean; computed?: boolean } }[] };
			expect(decl.declarations[0]?.init?.type).toBe(ASTNodeType.MEMBER_EXPRESSION);
			expect(decl.declarations[0]?.init?.optional).toBe(true);
			expect(decl.declarations[0]?.init?.computed).toBe(true);
		});
	});

	describe('sandbox compile', () => {
		it('compiles code with optional chaining', () => {
			const sandbox = createSandbox();
			const code = `
				const previousResult = { integralResult: 0.5 };
				const integralResult = previousResult?.integralResult;
				if (integralResult < 1) {
					// branch
				}
			`;
			const result = sandbox.compile(code, { sourceURL: 'test.js' });

			expect(result.success).toBe(true);
		});

		it('compiles and runs code with optional chaining returning undefined for null', async () => {
			const sandbox = createSandbox();
			const code = `
				const obj = null;
				const x = obj?.prop;
				return x;
			`;
			const compileResult = sandbox.compile(code, { sourceURL: 'test.js' });
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const execResult = await sandbox.executeCode(code);
			expect(execResult.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(execResult.value).toBe(undefined);
		});

		it('compiles and runs code with optional chaining returning value when present', async () => {
			const sandbox = createSandbox();
			const code = `
				const obj = { prop: 42 };
				const x = obj?.prop;
				return x;
			`;
			const execResult = await sandbox.executeCode(code);
			expect(execResult.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(execResult.value).toBe(42);
		});
	});
});

