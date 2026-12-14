/**
 * Windows行结束符修复验证测试
 *
 * 这个测试验证了词法分析器对Windows风格行结束符(\r\n)的正确处理，
 * 特别是单行注释的解析问题修复。
 */

import { JsLexer } from 'ai-forge-parser';
import { ScriptSandbox } from '@/sandbox';

describe('Windows Line Ending Fix', () => {
	let lexer: JsLexer;
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		lexer = new JsLexer();
		sandbox = new ScriptSandbox();
	});

	describe('单行注释解析修复', () => {
		it('应该正确解析以\\r结尾的单行注释', () => {
			const code = '// 这是注释\r';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			// 应该跳过注释，直接返回EOF
			expect(firstToken.type).toBe('EOF');
		});

		it('应该正确解析以\\r\\n结尾的单行注释', () => {
			const code = '// 这是注释\r\nconsole.log("test");';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			// 应该跳过注释，第一个标记是console
			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});

		it('应该正确解析混合行结束符的代码', () => {
			const code = '// 第一行注释\r\n// 第二行注释\r\nconsole.log("test");';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			// 应该跳过所有注释，第一个标记是console
			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});

		it('应该正确处理只有\\r的注释行', () => {
			const code = '// 注释1\r// 注释2\rconsole.log("test");';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			// 应该跳过所有注释，第一个标记是console
			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});
	});

	describe('沙箱执行修复', () => {
		it('应该能够执行包含Windows行结束符的代码', async () => {
			const code = '// Windows风格注释\r\nconsole.log("Hello World");';

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		});

		it('应该能够执行只有\\r结尾的注释代码', async () => {
			const code = '// 只有\\r结尾\rconsole.log("test");';

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		});

		it('应该能够执行复杂的Windows风格代码', async () => {
			const code = [
				'// 第一行注释\r',
				'// 第二行注释\r\n',
				'let value = 42;\r',
				'console.log(value);\r\n'
			].join('');

			const result = await sandbox.executeCode(code);

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		});
	});

	describe('实际场景测试', () => {
		it('应该能够解析和执行包含Windows行结束符的复杂代码', async () => {
			// 模拟realtime-monitor.js文件的开头部分（包含Windows行结束符）
			const fileContent = [
				'// 实时数据监控模板 - 使用 Sequential Await 模式\r',
				'// 这个模板演示了如何创建长时间运行的监控任务,使用 await 模式确保正确的生命周期管理\r\n',
				'\r\n',
				'console.log(\'🔄 启动实时数据监控系统...\');\r',
				'\r\n',
				'// 全局状态管理\r',
				'let monitoringState = {\r\n',
				'    isRunning: false,\r',
				'    isPaused: false,\r\n',
				'    startTime: null\r',
				'};\r\n'
			].join('');

			// 验证代码确实包含Windows行结束符
			expect(fileContent).toMatch(/\r\n|\r/);

			// 词法分析应该成功
			lexer.setInput(fileContent);
			const firstToken = lexer.nextToken();

			// 第一个标记应该不是ARITHMETIC "/"（这表明注释被正确跳过）
			expect(firstToken.type).not.toBe('ARITHMETIC');
			expect(firstToken.value).not.toBe('/');

			// 第一个标记应该是console（跳过了所有注释和空行）
			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');

			// 沙箱执行应该成功
			const result = await sandbox.executeCode(fileContent);

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		});
	});

	describe('边界情况测试', () => {
		it('应该处理空注释行', () => {
			const code = '//\rconsole.log("test");';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});

		it('应该处理注释中的特殊字符', () => {
			const code = '// 注释中的特殊字符：！@#$%^&*()\rconsole.log("test");';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});

		it('应该处理注释中的Unicode字符', () => {
			const code = '// 中文注释：测试Unicode字符 🚀\rconsole.log("test");';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});

		it('应该处理多行注释和Windows行结束符的组合', () => {
			const code = '/* 多行注释\r\n包含Windows行结束符 */\rconsole.log("test");';

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});
	});

	describe('性能验证', () => {
		it('应该高效处理大量Windows风格注释', () => {
			// 生成大量Windows风格注释
			const comments = Array.from({ length: 1000 }, (_, i) => `// 注释 ${i}\r`).join('');
			const code = comments + 'console.log("test");';

			const startTime = performance.now();

			lexer.setInput(code);
			const firstToken = lexer.nextToken();

			const endTime = performance.now();

			// 应该在合理时间内完成（小于100ms）
			expect(endTime - startTime).toBeLessThan(100);

			// 应该正确跳过所有注释
			expect(firstToken.type).toBe('IDENTIFIER');
			expect(firstToken.value).toBe('console');
		});
	});
});

