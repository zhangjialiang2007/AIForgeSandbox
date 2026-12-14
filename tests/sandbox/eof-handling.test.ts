/**
 * EOF 处理测试
 * 
 * 测试词法分析器和解析器对文件末尾（End of File）的正确处理。
 * 修复用户报告的 "Unexpected token ''" 错误。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { JsLexer, JsParser, TokenType } from 'ai-forge-parser';
import { ScriptSandbox } from '@/sandbox/script-sandbox';

describe('EOF 处理', () => {
	let lexer: JsLexer;
	let parser: JsParser;
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		lexer = new JsLexer();
		parser = new JsParser();
		sandbox = new ScriptSandbox({
			customSecurityRules: []
		});
	});

	describe('词法分析器 EOF 处理', () => {
		it('应该正确处理空文件', () => {
			lexer.setInput('');
			const tokens = lexer.tokenize();

			expect(tokens).toHaveLength(1);
			expect(tokens[0].type).toBe(TokenType.EOF);
		});

		it('应该正确处理没有换行符结尾的代码', () => {
			lexer.setInput('console.log("test")');
			const tokens = lexer.tokenize();

			// 最后一个token应该是EOF
			const lastToken = tokens[tokens.length - 1];
			expect(lastToken.type).toBe(TokenType.EOF);
		});

		it('应该正确处理只有注释的文件', () => {
			lexer.setInput('// 这是注释\n/* 多行注释 */');
			const tokens = lexer.tokenize();

			// 应该只有EOF token（注释被跳过）
			expect(tokens).toHaveLength(1);
			expect(tokens[0].type).toBe(TokenType.EOF);
		});

		it('应该正确处理以中文注释结尾的代码', () => {
			lexer.setInput('console.log("test");\n// 这是中文注释');
			const tokens = lexer.tokenize();

			const lastToken = tokens[tokens.length - 1];
			expect(lastToken.type).toBe(TokenType.EOF);
		});

		it('应该正确处理包含Unicode字符的代码', () => {
			lexer.setInput('// 📦 Emoji注释 🎉\nconst emoji = "🧪";');
			const tokens = lexer.tokenize();

			const lastToken = tokens[tokens.length - 1];
			expect(lastToken.type).toBe(TokenType.EOF);
		});
	});

	describe('解析器 EOF 处理', () => {
		it('应该正确解析空文件', () => {
			const tokens = [
				{ type: TokenType.EOF, value: '', start: 0, end: 0, line: 1, column: 1 }
			];

			expect(() => {
				parser.parse(tokens);
			}).not.toThrow();
		});

		it('应该正确处理peek()方法的边界检查', () => {
			const tokens = [
				{ type: TokenType.IDENTIFIER, value: 'test', start: 0, end: 4, line: 1, column: 1 },
				{ type: TokenType.EOF, value: '', start: 4, end: 4, line: 1, column: 5 }
			];

			expect(() => {
				parser.parse(tokens);
			}).not.toThrow();
		});
	});

	describe('沙箱 EOF 处理', () => {
		it('应该正确执行用户报告的问题代码', async () => {
			const userReportedCode = `// 在这里编写您的 JavaScript 代码
// 支持现代 JavaScript 语法和异步操作

console.log("Hello, Sandbox!");

// === 实例使用示例 ===
// 以下代码展示如何在沙箱中使用已注册的实例
// 注意：这些实例已通过 sandbox.registerInstance() 注册到沙箱中

console.log('测试完成');
return '用户问题代码测试成功';`;

			const result = await sandbox.executeCode(userReportedCode);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('用户问题代码测试成功');
		});

		it('应该正确处理没有换行符结尾的代码', async () => {
			const code = `console.log('测试');
return 'success';`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('success');
		});

		it('应该正确处理只有注释的文件', async () => {
			const code = `// 这是一个注释
// 另一个注释
/* 多行注释 */`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeUndefined();
		});

		it('应该正确处理空文件', async () => {
			const code = ``;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeUndefined();
		});

		it('应该正确处理以中文注释结尾的代码', async () => {
			const code = `console.log('开始');
const result = '测试结果';
// 这是中文注释结尾`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该正确处理以字符串结尾的代码', async () => {
			const code = `const message = "测试消息";
return message;`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('测试消息');
		});

		it('应该正确处理以分号结尾的代码', async () => {
			const code = `console.log('测试');
const result = 42;
return result;`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
		});

		it('应该正确处理以大括号结尾的代码块', async () => {
			const code = `function test() {
    return 'success';
}
return test();`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('success');
		});

		it('应该正确处理混合Unicode字符', async () => {
			const code = `// 📦 Emoji注释 🎉
const emoji = '🧪';
console.log('Unicode测试:', emoji);
return '✅ Unicode测试成功';`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('✅ Unicode测试成功');
		});

		it('应该正确处理复杂的嵌套结构', async () => {
			const code = `function createNested() {
    return 'nested';
}
const data = {
    nested: {
        array: [1, 2, 3],
        value: 'test'
    }
};
return createNested();`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('nested');
		});
	});

	describe('边界条件测试', () => {
		it('应该正确处理超长的注释', async () => {
			const longComment = '// ' + 'a'.repeat(10000);
			const code = `${longComment}
return 'success';`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('success');
		});

		it('应该正确处理多层嵌套的代码块', async () => {
			const code = `{
    {
        {
            const result = 'deeply nested';
            return result;
        }
    }
}`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('deeply nested');
		});

		it('应该正确处理混合语言注释', async () => {
			const code = `// English comment
// 中文注释
/* Multi-line
   多行注释 */
console.log('混合测试');
return 'mixed test success';`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('mixed test success');
		});
	});

	describe('错误恢复测试', () => {
		it('应该在遇到真正的语法错误时给出清晰的错误信息', async () => {
			const code = `const x = ;`; // 真正的语法错误

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('error');
			expect(result.error).toBeDefined();
			// 确保错误信息不是 "Unexpected token ''"
			expect(result.error?.message).not.toContain("Unexpected token ''");
		});

		it('应该正确区分EOF和语法错误', async () => {
			const validCode = `return 'valid';`;
			const invalidCode = `return 'invalid' +;`; // 语法错误

			const validResult = await sandbox.executeCode(validCode);
			expect(validResult.executionStatus).toBe('completed');

			const invalidResult = await sandbox.executeCode(invalidCode);
			expect(invalidResult.executionStatus).toBe('error');
			expect(invalidResult.error).toBeDefined();
		});
	});
});
