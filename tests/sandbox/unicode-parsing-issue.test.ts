/**
 * Unicode 字符解析问题测试
 * 
 * 测试沙箱在处理包含特殊字符和 Unicode 字符的代码时的解析能力。
 * 重现用户报告的解析错误问题。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { JsLexer, JsParser } from 'ai-forge-parser';

describe('Unicode 字符解析问题', () => {
	let sandbox: ScriptSandbox;
	let lexer: JsLexer;
	let parser: JsParser;

	beforeEach(() => {
		sandbox = createSandbox();
		lexer = new JsLexer();
		parser = new JsParser();
	});

	describe('重现用户报告的解析错误', () => {
		it('应该能够解析包含中文注释和 emoji 的代码', async () => {
			const problematicCode = `// 在这里编写您的 JavaScript 代码
// 支持现代 JavaScript 语法和异步操作

console.log("Hello, Sandbox!");

// === 实例使用示例 ===
// 以下代码展示如何在沙箱中使用已注册的实例
// 注意：这些实例已通过 sandbox.registerInstance() 注册到沙箱中

// 使用 A 实例（已注册到沙箱）
// 获取实例状态
const status = await A.getStatus();
console.log('📦 A 实例状态:', status);

// 调用其他方法（请根据实际API调整）
// const result = await A.someMethod();
// console.log('结果:', result);

// 注意事项：
// 1. 所有实例方法调用都需要使用 await 关键字
// 2. 实例已经注册到沙箱，可以直接使用实例名称调用
// 3. 确保在调用前实例已经正确初始化

// === 实例使用示例结束 ===`;

			// 测试词法分析
			expect(() => {
				lexer.setInput(problematicCode);
				const tokens = lexer.tokenize();
				expect(tokens.length).toBeGreaterThan(0);
			}).not.toThrow();

			// 测试语法解析
			expect(() => {
				lexer.setInput(problematicCode);
				const tokens = lexer.tokenize();
				const ast = parser.parse(tokens);
				expect(ast).toBeDefined();
			}).not.toThrow();

			// 测试沙箱执行 - 应该是运行时错误，不是解析错误
			const result = await sandbox.executeCode(problematicCode);
			expect(result.executionStatus).toBe('error'); // 预期失败，因为 A 实例未注册
			// 检查是否是运行时错误而不是解析错误
			expect(result.error?.message).not.toContain('Parse error');
			expect(result.error?.message).not.toContain('Unexpected token');
		});

		it('应该能够逐行解析问题代码', async () => {
			// 分别测试每一行，找出具体的问题行
			const lines = [
				`console.log('📦 A 实例状态:', 'test');`,
				`// 📦 这是包含 emoji 的注释`,
				`const message = '📦 A 实例状态:';`,
				`console.log('结果:', 'test');` // 修改为不依赖未定义变量
			];

			for (let i = 0; i < lines.length; i++) {
				const line = lines[i];
				const result = await sandbox.executeCode(line);
				if (result.executionStatus !== 'completed' && result.error?.message?.includes('Parse error')) {
					console.log(`问题行 ${i + 1}: ${line}`);
					console.log(`错误: ${result.error}`);
				}
				// 所有行都应该成功解析
				expect(result.executionStatus).toBe('completed');
			}
		});

		it('应该能够找到原始问题的具体位置', async () => {
			// 测试原始问题代码的第24行附近
			const problematicLine = `console.log('📦 A 实例状态:', status);`;

			// 先测试词法分析
			lexer.setInput(problematicLine);
			const tokens = lexer.tokenize();
			console.log('Tokens:', tokens.map(t => ({ type: t.type, value: t.value })));

			// 再测试语法解析
			const ast = parser.parse(tokens);
			console.log('AST parsed successfully');

			// 最后测试执行（预期编译时错误，因为 status 未定义）
			const result = await sandbox.executeCode(problematicLine);
			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).toContain('COMPILE_ERROR:UNDEFINED_VARIABLE:status');
		});

		it('应该能够测试完整的原始代码', async () => {
			// 测试完整的原始代码，逐步缩小范围
			const fullCode = `// 在这里编写您的 JavaScript 代码
// 支持现代 JavaScript 语法和异步操作

console.log("Hello, Sandbox!");

// === 实例使用示例 ===
// 以下代码展示如何在沙箱中使用已注册的实例
// 注意：这些实例已通过 sandbox.registerInstance() 注册到沙箱中

// 使用 A 实例（已注册到沙箱）
// 获取实例状态
const status = await A.getStatus();
console.log('📦 A 实例状态:', status);

// 调用其他方法（请根据实际API调整）
// const result = await A.someMethod();
// console.log('结果:', result);

// 注意事项：
// 1. 所有实例方法调用都需要使用 await 关键字
// 2. 实例已经注册到沙箱，可以直接使用实例名称调用
// 3. 确保在调用前实例已经正确初始化

// === 实例使用示例结束 ===`;

			// 先测试词法分析
			try {
				lexer.setInput(fullCode);
				const tokens = lexer.tokenize();
				console.log(`词法分析成功，生成了 ${tokens.length} 个 tokens`);

				// 打印包含 emoji 的 tokens
				const emojiTokens = tokens.filter(t => t.value.includes('📦'));
				console.log('包含 emoji 的 tokens:', emojiTokens);
			} catch (error) {
				console.log('词法分析失败:', error);
				throw error;
			}

			// 再测试语法解析
			try {
				lexer.setInput(fullCode);
				const tokens = lexer.tokenize();
				const ast = parser.parse(tokens);
				console.log('语法解析成功');

				// 检查解析器的错误
				const validation = parser.validate(ast);
				console.log('解析验证结果:', validation);
				if (!validation.valid) {
					console.log('解析错误:', validation.errors);
				}
			} catch (error) {
				console.log('语法解析失败:', error);
				throw error;
			}

			// 最后测试执行
			const result = await sandbox.executeCode(fullCode);
			console.log('执行结果:', { success: result.executionStatus === 'completed', error: result.error });

			// 应该是运行时错误，不是解析错误
			expect(result.executionStatus).toBe('error');
			expect(result.error?.message).not.toContain('Parse error');
			expect(result.error?.message).not.toContain('Unexpected token');
		});

		it('应该能够定位具体的问题字符', () => {
			const fullCode = `// 在这里编写您的 JavaScript 代码
// 支持现代 JavaScript 语法和异步操作

console.log("Hello, Sandbox!");

// === 实例使用示例 ===
// 以下代码展示如何在沙箱中使用已注册的实例
// 注意：这些实例已通过 sandbox.registerInstance() 注册到沙箱中

// 使用 A 实例（已注册到沙箱）
// 获取实例状态
const status = await A.getStatus();
console.log('📦 A 实例状态:', status);

// 调用其他方法（请根据实际API调整）
// const result = await A.someMethod();
// console.log('结果:', result);

// 注意事项：
// 1. 所有实例方法调用都需要使用 await 关键字
// 2. 实例已经注册到沙箱，可以直接使用实例名称调用
// 3. 确保在调用前实例已经正确初始化

// === 实例使用示例结束 ===`;

			// 分析第 24 行第 20 列的字符
			const lines = fullCode.split('\n');
			console.log(`总共 ${lines.length} 行`);

			if (lines.length >= 24) {
				const line24 = lines[23]; // 0-based index
				console.log(`第 24 行: "${line24}"`);
				console.log(`第 24 行长度: ${line24.length}`);

				if (line24.length >= 20) {
					const char20 = line24[19]; // 0-based index
					console.log(`第 20 列字符: "${char20}" (charCode: ${char20.charCodeAt(0)})`);

					// 显示周围的字符
					const start = Math.max(0, 19 - 5);
					const end = Math.min(line24.length, 19 + 6);
					const context = line24.slice(start, end);
					console.log(`周围字符: "${context}"`);
				}
			}

			// 计算位置 482 的字符
			let position = 0;
			let lineNum = 1;
			let colNum = 1;

			for (let i = 0; i < fullCode.length && position < 482; i++) {
				if (fullCode[i] === '\n') {
					lineNum++;
					colNum = 1;
				} else {
					colNum++;
				}
				position++;
			}

			if (position < fullCode.length) {
				const charAtPos482 = fullCode[482];
				console.log(`位置 482 的字符: "${charAtPos482}" (charCode: ${charAtPos482.charCodeAt(0)})`);
				console.log(`位置 482 对应行列: ${lineNum}:${colNum}`);
			}
		});

		it('应该能够逐步调试词法分析过程', () => {
			const fullCode = `// 在这里编写您的 JavaScript 代码
// 支持现代 JavaScript 语法和异步操作

console.log("Hello, Sandbox!");

// === 实例使用示例 ===
// 以下代码展示如何在沙箱中使用已注册的实例
// 注意：这些实例已通过 sandbox.registerInstance() 注册到沙箱中

// 使用 A 实例（已注册到沙箱）
// 获取实例状态
const status = await A.getStatus();
console.log('📦 A 实例状态:', status);

// 调用其他方法（请根据实际API调整）
// const result = await A.someMethod();
// console.log('结果:', result);

// 注意事项：
// 1. 所有实例方法调用都需要使用 await 关键字
// 2. 实例已经注册到沙箱，可以直接使用实例名称调用
// 3. 确保在调用前实例已经正确初始化

// === 实例使用示例结束 ===`;

			lexer.setInput(fullCode);
			const tokens: any[] = [];

			try {
				let tokenCount = 0;
				while (!lexer.isAtEnd() && tokenCount < 100) { // 限制循环次数防止无限循环
					const token = lexer.nextToken();
					tokens.push(token);

					if (token.type === 'EOF') {
						break;
					}
					tokenCount++;
				}
			} catch (error) {
				console.log(`词法分析在第 ${tokens.length + 1} 个 token 时失败:`, error);
				console.log(`已解析的 tokens:`, tokens);
			}

			console.log(`总共解析了 ${tokens.length} 个 tokens`);
		});

		it('应该能够处理包含特殊 Unicode 字符的字符串', async () => {
			const codeWithUnicode = `
// 测试各种 Unicode 字符
const emoji = '📦';
const chinese = '实例状态';
const mixed = '📦 A 实例状态:';
console.log(mixed);
return mixed;
			`;

			const result = await sandbox.executeCode(codeWithUnicode);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('📦 A 实例状态:');
		});

		it('应该能够处理包含冒号的字符串字面量', async () => {
			const codeWithColon = `
const message = '📦 A 实例状态:';
console.log('结果:', message);
return message;
			`;

			const result = await sandbox.executeCode(codeWithColon);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('📦 A 实例状态:');
		});

		it('应该能够处理复杂的中文注释', async () => {
			const codeWithChineseComments = `
// 注意事项：
// 1. 所有实例方法调用都需要使用 await 关键字
// 2. 实例已经注册到沙箱，可以直接使用实例名称调用
// 3. 确保在调用前实例已经正确初始化
const test = '测试成功';
return test;
			`;

			const result = await sandbox.executeCode(codeWithChineseComments);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('测试成功');
		});

		it('应该能够处理包含特殊字符的标识符', async () => {
			// 测试 Unicode 标识符支持（中文字符）
			const codeWithChineseIdentifiers = `
const 测试变量 = '测试值';
const 另一个变量 = 'another value';
return 测试变量 + ' ' + 另一个变量;
			`;

			const result = await sandbox.executeCode(codeWithChineseIdentifiers);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('测试值 another value');
		});

		it('应该能够处理 emoji 标识符的限制', async () => {
			// 注意：JavaScript 的 Function 构造函数可能不支持 emoji 作为标识符
			// 这是一个已知的限制，我们测试词法分析器能正确解析，但执行可能失败
			const codeWithEmojiIdentifiers = `
const emoji📦 = 'emoji value';
return emoji📦;
			`;

			// 测试词法分析
			lexer.setInput(codeWithEmojiIdentifiers);
			const tokens = lexer.tokenize();
			const emojiTokens = tokens.filter(t => t.value.includes('📦'));
			expect(emojiTokens.length).toBeGreaterThan(0);

			// 测试语法解析
			lexer.setInput(codeWithEmojiIdentifiers);
			const tokens2 = lexer.tokenize();
			const ast = parser.parse(tokens2);
			expect(ast).toBeDefined();

			// 执行可能失败，这是 JavaScript 引擎的限制
			const result = await sandbox.executeCode(codeWithEmojiIdentifiers);
			// 不强制要求成功，因为这是 JavaScript 引擎的限制
			if (result.executionStatus !== 'completed') {
				console.log('Emoji 标识符执行失败（这是预期的）:', result.error);
			}
		});
	});

	describe('词法分析器 Unicode 支持', () => {
		it('应该正确识别包含 Unicode 字符的字符串', () => {
			const input = `'📦 A 实例状态:'`;
			lexer.setInput(input);
			const tokens = lexer.tokenize();

			expect(tokens).toHaveLength(2); // 字符串 + EOF
			expect(tokens[0].type).toBe('STRING');
			expect(tokens[0].value).toBe(`'📦 A 实例状态:'`);
		});

		it('应该正确识别 Unicode 标识符', () => {
			const input = `测试变量 emoji📦`;
			lexer.setInput(input);
			const tokens = lexer.tokenize();

			const identifierTokens = tokens.filter(t => t.type === 'IDENTIFIER');
			expect(identifierTokens).toHaveLength(2);
			expect(identifierTokens[0].value).toBe('测试变量');
			expect(identifierTokens[1].value).toBe('emoji📦');
		});

		it('应该正确处理包含冒号的字符串', () => {
			const input = `console.log('📦 A 实例状态:', status);`;
			lexer.setInput(input);

			expect(() => {
				const tokens = lexer.tokenize();
				expect(tokens.length).toBeGreaterThan(0);
			}).not.toThrow();
		});
	});

	describe('语法解析器 Unicode 支持', () => {
		it('应该正确解析包含 Unicode 字符的表达式', () => {
			const input = `const message = '📦 A 实例状态:';`;
			lexer.setInput(input);
			const tokens = lexer.tokenize();

			expect(() => {
				const ast = parser.parse(tokens);
				expect(ast).toBeDefined();
				expect(ast.body).toHaveLength(1);
			}).not.toThrow();
		});

		it('应该正确解析复杂的 Unicode 表达式', () => {
			const input = `console.log('📦 A 实例状态:', status);`;
			lexer.setInput(input);
			const tokens = lexer.tokenize();

			expect(() => {
				const ast = parser.parse(tokens);
				expect(ast).toBeDefined();
			}).not.toThrow();
		});
	});

	describe('边界情况测试', () => {
		it('应该处理空字符串', async () => {
			const result = await sandbox.executeCode('');
			expect(result.executionStatus).toBe('completed');
		});

		it('应该处理只有注释的代码', async () => {
			const result = await sandbox.executeCode('// 这是一个注释\n/* 多行注释 */');
			expect(result.executionStatus).toBe('completed');
		});

		it('应该处理包含特殊字符的注释', async () => {
			const result = await sandbox.executeCode('// 📦 这是包含 emoji 的注释\nreturn "success";');
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('success');
		});
	});
});
