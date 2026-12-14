/**
 * 测试 async function 表达式解析
 */

import { ScriptSandbox, createSandbox } from '@/sandbox/script-sandbox';
import { JsLexer, JsParser } from 'ai-forge-parser';

describe('Async Function Expression 解析测试', () => {
	let sandbox: ScriptSandbox;
	let lexer: JsLexer;
	let parser: JsParser;

	beforeEach(() => {
		sandbox = createSandbox();
		lexer = new JsLexer();
		parser = new JsParser();
	});

	it('应该能够解析 async function 表达式', () => {
		const code = `async function() { return 42; }`;
		lexer.setInput(code);
		const tokens = lexer.tokenize();

		console.log('Tokens:', tokens.map(t => ({ type: t.type, value: t.value })));

		const ast = parser.parseExpression(tokens);
		console.log('AST:', JSON.stringify(ast, null, 2));

		expect(ast.type).toBe('FunctionExpression');
		expect((ast as any).async).toBe(true);
		expect((ast as any).id).toBeUndefined(); // 匿名函数
	});

	it('应该能够解析命名的 async function 表达式', () => {
		const code = `async function myFunc() { return 42; }`;
		lexer.setInput(code);
		const tokens = lexer.tokenize();

		const ast = parser.parseExpression(tokens);
		console.log('Named async function AST:', JSON.stringify(ast, null, 2));

		expect(ast.type).toBe('FunctionExpression');
		expect((ast as any).async).toBe(true);
		expect((ast as any).id).toBeDefined();
		expect((ast as any).id.name).toBe('myFunc');
	});

	it('应该能够执行 async function 表达式', async () => {
		const code = `
			const asyncFunc = async function() {
				return new Promise(resolve => {
					setTimeout(() => resolve(42), 10);
				});
			};
			return asyncFunc();
		`;

		const result = await sandbox.executeCode(code);
		console.log('Execution result:', result);

		expect(result.executionStatus).toBe('completed');
		// 注意：这里可能需要处理 Promise 的返回值
	});

	it('应该能够解析带参数的 async function 表达式', () => {
		const code = `async function(a, b) { return a + b; }`;
		lexer.setInput(code);
		const tokens = lexer.tokenize();

		const ast = parser.parseExpression(tokens);
		console.log('Async function with params AST:', JSON.stringify(ast, null, 2));

		expect(ast.type).toBe('FunctionExpression');
		expect((ast as any).async).toBe(true);
		expect((ast as any).params).toHaveLength(2);
		expect((ast as any).params[0].name).toBe('a');
		expect((ast as any).params[1].name).toBe('b');
	});

	it('应该能够在变量声明中使用 async function 表达式', async () => {
		const code = `
			const myAsyncFunc = async function(delay) {
				return new Promise(resolve => {
					setTimeout(() => resolve('done'), delay || 10);
				});
			};
			return typeof myAsyncFunc;
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe('function');
	});

	it('应该能够区分普通 function 和 async function', () => {
		// 普通函数
		const normalCode = `function() { return 42; }`;
		lexer.setInput(normalCode);
		const normalTokens = lexer.tokenize();
		const normalAst = parser.parseExpression(normalTokens);

		expect(normalAst.type).toBe('FunctionExpression');
		expect((normalAst as any).async).toBe(false);

		// async 函数
		const asyncCode = `async function() { return 42; }`;
		lexer.setInput(asyncCode);
		const asyncTokens = lexer.tokenize();
		const asyncAst = parser.parseExpression(asyncTokens);

		expect(asyncAst.type).toBe('FunctionExpression');
		expect((asyncAst as any).async).toBe(true);
	});

	it('应该能够在对象字面量中使用 async function 表达式', async () => {
		const code = `
			const obj = {
				normalMethod: function() { return 'normal'; },
				asyncMethod: async function() { return 'async'; }
			};
			return [typeof obj.normalMethod, typeof obj.asyncMethod];
		`;

		const result = await sandbox.executeCode(code);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toEqual(['function', 'function']);
	});
});
