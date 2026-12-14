/**
 * JavaScript 字符串语法修复测试
 * 
 * 测试场景：
 * - 检测和修复无效引号（如中文引号""）为标准引号（""）
 * - 检测和修复多行字符串语法错误，转换为模板字符串
 * - 验证修复后的代码能够正确执行
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { SyntaxFixer } from 'ai-forge-parser';

describe('JavaScript 字符串语法修复测试', () => {
	let sandbox: ScriptSandbox;
	let syntaxFixer: SyntaxFixer;

	beforeEach(() => {
		sandbox = createSandbox({
			customSecurityRules: []
		});
		syntaxFixer = new SyntaxFixer();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('无效引号修复', () => {
		it('应该能够检测和修复无效双引号', async () => {
			const codeWithInvalidQuotes = `
				const message = \u201c这是一个测试消息\u201d;
				return message;
			`;

			// 沙箱应该自动修复无效引号并成功执行
			const directResult = await sandbox.executeCode(codeWithInvalidQuotes);
			expect(directResult.executionStatus).toBe('completed');
			expect(directResult.value).toBe('这是一个测试消息');

			// 验证语法修复器能够检测无效引号
			const suggestions = syntaxFixer.analyzeInvalidQuotes(codeWithInvalidQuotes);
			expect(suggestions.length).toBe(2); // 应该检测到两个无效引号

			// 验证修复建议的正确性
			expect(suggestions[0].type).toBe('FIX_INVALID_QUOTES');
			expect(suggestions[0].originalCode).toBe('\u201c'); // 左双引号
			expect(suggestions[0].fixedCode).toBe('"'); // 标准双引号

			expect(suggestions[1].type).toBe('FIX_INVALID_QUOTES');
			expect(suggestions[1].originalCode).toBe('\u201d'); // 右双引号
			expect(suggestions[1].fixedCode).toBe('"'); // 标准双引号

			// 验证修复功能
			const fixResult = syntaxFixer.applyFixes(codeWithInvalidQuotes, suggestions);
			expect(fixResult.success).toBe(true);
			expect(fixResult.fixedCode).toBeDefined();

			// 修复后的代码应该包含标准引号
			const fixedCode = fixResult.fixedCode!;
			expect(fixedCode).toContain('"这是一个测试消息"');
			expect(fixedCode).not.toContain('\u201c这是一个测试消息\u201d');
		});

		it('应该能够检测和修复无效单引号', async () => {
			const codeWithInvalidSingleQuotes = `
				const name = \u2018张三\u2019;
				const greeting = \u2018你好，\u2019 + name;
				return greeting;
			`;

			// 沙箱应该自动修复无效单引号并成功执行
			const directResult = await sandbox.executeCode(codeWithInvalidSingleQuotes);
			expect(directResult.executionStatus).toBe('completed');
			expect(directResult.value).toBe('你好，张三');

			// 验证语法修复器能够检测无效单引号
			const suggestions = syntaxFixer.analyzeInvalidQuotes(codeWithInvalidSingleQuotes);
			expect(suggestions.length).toBe(4); // 应该检测到四个无效单引号

			// 验证修复建议的正确性
			suggestions.forEach(suggestion => {
				expect(suggestion.type).toBe('FIX_INVALID_QUOTES');
				expect(suggestion.fixedCode).toBe("'"); // 标准单引号
			});

			// 验证修复功能
			const fixResult = syntaxFixer.applyFixes(codeWithInvalidSingleQuotes, suggestions);
			expect(fixResult.success).toBe(true);

			// 修复后应该包含标准单引号
			const fixedCode = fixResult.fixedCode!;
			expect(fixedCode).toContain("'张三'");
			expect(fixedCode).toContain("'你好，'");
		});

		it('应该能够处理混合的无效和标准引号', async () => {
			const codeWithMixedQuotes = `
				const invalid = \u201c中文内容\u201d;
				const standard = "English content";
				const mixed = invalid + " and " + standard;
				return mixed;
			`;

			const suggestions = syntaxFixer.analyzeInvalidQuotes(codeWithMixedQuotes);
			expect(suggestions.length).toBeGreaterThan(0);

			const fixResult = syntaxFixer.applyFixes(codeWithMixedQuotes, suggestions);
			expect(fixResult.success).toBe(true);

			const fixedCode = fixResult.fixedCode!;
			expect(fixedCode).toContain('"中文内容"');
			expect(fixedCode).toContain('"English content"');

			const fixedResult = await sandbox.executeCode(fixedCode);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(fixedResult.value).toBe('中文内容 and English content');
		});
	});

	describe('多行字符串修复', () => {
		it('应该能够检测和修复跨行字符串语法错误', async () => {
			// 用户报告的具体问题代码
			const problematicCode = `
				const message = "基于我对数千个项目的分析，我可以明确告诉您三大核心价值：
经济效益方面：您的电费支出将降低30%以上，机房空间需求减少85%，这对于租金昂贵的核心区域数据中心意义重大。我们在马来西亚61MW项目的实际运行数据显示，客户的单位算力成本降低了10到25%。";
				return message;
			`;

			// 验证语法修复器能够检测多行字符串
			const suggestions = syntaxFixer.analyzeMultilineStrings(problematicCode);
			expect(suggestions.length).toBeGreaterThan(0);

			// 验证修复建议的正确性
			expect(suggestions[0].type).toBe('FIX_MULTILINE_STRING');

			// 验证修复功能
			const fixResult = syntaxFixer.applyFixes(problematicCode, suggestions);
			expect(fixResult.success).toBe(true);
			expect(fixResult.fixedCode).toBeDefined();

			// 修复后应该使用模板字符串
			const fixedCode = fixResult.fixedCode!;
			expect(fixedCode).toContain('`基于我对数千个项目的分析');
			expect(fixedCode).toContain('降低了10到25%。`');

			// 修复后的代码应该能够正确执行
			const fixedResult = await sandbox.executeCode(fixedCode);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(fixedResult.value).toContain('基于我对数千个项目的分析');
		});

		it('应该能够修复包含变量插值的多行字符串', async () => {
			const codeWithMultilineAndVariables = `
				const name = "用户";
				const value = 42;
				const message = "尊敬的" + name + "：
				您的数据值为：" + value + "
				感谢您的使用！";
				return message;
			`;

			// 直接执行应该失败
			const directResult = await sandbox.executeCode(codeWithMultilineAndVariables);
			expect(directResult.executionStatus).toBe('error');

			// 使用语法修复器修复
			const suggestions = syntaxFixer.analyzeMultilineStrings(codeWithMultilineAndVariables);
			expect(suggestions.length).toBeGreaterThan(0);

			const fixResult = syntaxFixer.applyFixes(codeWithMultilineAndVariables, suggestions);
			expect(fixResult.success).toBe(true);

			// 修复后应该转换为模板字符串
			const fixedCode = fixResult.fixedCode!;
			// 验证多行字符串被转换为模板字符串
			expect(fixedCode).toContain('`：');
			expect(fixedCode).toContain('您的数据值为：');
			expect(fixedCode).toContain('感谢您的使用！`');
			// 验证变量插值
			expect(fixedCode).toContain('${value}');

			// 修复后的代码应该能够正确执行
			const fixedResult = await sandbox.executeCode(fixedCode);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(fixedResult.value).toContain('尊敬的用户：');
			expect(fixedResult.value).toContain('您的数据值为：42');
			expect(fixedResult.value).toContain('感谢您的使用！');
		});

		it('应该能够修复复杂的多行字符串场景', async () => {
			const complexMultilineCode = `
				const template = "性能提升方面：由于温控精确，芯片可以持续在最佳状态运行，性能提升10到30%。
				特别是AI训练任务，能够连续72小时不降频，这对于追求极致性能的场景非常关键。";
				const compliance = "合规和可持续方面：我的PUE表现完全满足国家政策要求，还能实现余热回收。
				对于注重ESG的企业来说，这是重要的加分项。";
				return { template, compliance };
			`;

			// 直接执行应该失败
			const directResult = await sandbox.executeCode(complexMultilineCode);
			expect(directResult.executionStatus).toBe('error');

			// 使用语法修复器修复
			const suggestions = syntaxFixer.analyzeMultilineStrings(complexMultilineCode);
			expect(suggestions.length).toBeGreaterThan(0);

			const fixResult = syntaxFixer.applyFixes(complexMultilineCode, suggestions);
			expect(fixResult.success).toBe(true);

			// 修复后应该使用模板字符串
			const fixedCode = fixResult.fixedCode!;
			expect(fixedCode).toContain('`性能提升方面：');
			expect(fixedCode).toContain('`合规和可持续方面：');

			// 修复后的代码应该能够正确执行
			const fixedResult = await sandbox.executeCode(fixedCode);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(fixedResult.value).toHaveProperty('template');
			expect(fixedResult.value).toHaveProperty('compliance');
		});
	});

	describe('综合修复场景', () => {
		it('应该能够同时修复无效引号和多行字符串', async () => {
			const complexCode = `
				await MySceneBridge.switchToMenu("配电管理");
				await MySceneBridge.sendStreamMessage("基于我对数千个项目的分析，我可以明确告诉您三大核心价值：
				经济效益方面：您的电费支出将降低30%以上，机房空间需求减少85%，这对于租金昂贵的核心区域数据中心意义重大。我们在马来西亚61MW项目的实际运行数据显示，客户的单位算力成本降低了10到25%。", false);
				await MySceneBridge.sendStreamMessage("性能提升方面：由于温控精确，芯片可以持续在最佳状态运行，性能提升10到30%。特别是AI训练任务，能够连续72小时不降频，这对于追求极致性能的场景非常关键。", false);
				await MySceneBridge.sendStreamMessage("合规和可持续方面：我的PUE表现完全满足国家政策要求，还能实现余热回收。对于注重ESG的企业来说，这是重要的加分项。", true);
			`;

			// 直接执行应该失败
			const directResult = await sandbox.executeCode(complexCode);
			expect(directResult.executionStatus).toBe('error');

			// 使用语法修复器进行综合修复
			const invalidQuoteSuggestions = syntaxFixer.analyzeInvalidQuotes(complexCode);
			const multilineSuggestions = syntaxFixer.analyzeMultilineStrings(complexCode);

			const allSuggestions = [...invalidQuoteSuggestions, ...multilineSuggestions];
			expect(allSuggestions.length).toBeGreaterThan(0);

			const fixResult = syntaxFixer.applyFixes(complexCode, allSuggestions);
			expect(fixResult.success).toBe(true);
			expect(fixResult.fixedCode).toBeDefined();

			// 修复后的代码应该同时包含标准引号和模板字符串
			const fixedCode = fixResult.fixedCode!;
			expect(fixedCode).toContain('"配电管理"'); // 无效引号修复为标准引号
			expect(fixedCode).toContain('`基于我对数千个项目的分析'); // 多行字符串转为模板字符串

			// 简化测试，移除 MySceneBridge 调用
			const simplifiedCode = fixedCode.replace(/await MySceneBridge\.[^;]+;/g, '// mocked call;');
			const simplifiedResult = await sandbox.executeCode(simplifiedCode);
			expect(simplifiedResult.executionStatus).toBe('completed');
		});

		it('应该能够处理嵌套引号的复杂场景', async () => {
			const nestedQuotesCode = `
				const message = \u201c这是一个测试消息\u201d;
				const config = \u201c配置信息\u201d;
				return message + config;
			`;

			// 使用语法修复器修复无效引号
			const invalidQuoteSuggestions = syntaxFixer.analyzeInvalidQuotes(nestedQuotesCode);
			expect(invalidQuoteSuggestions.length).toBe(4); // 四个无效引号

			const fixResult = syntaxFixer.applyFixes(nestedQuotesCode, invalidQuoteSuggestions);
			expect(fixResult.success).toBe(true);

			// 修复后的代码应该能够正确执行
			const fixedResult = await sandbox.executeCode(fixResult.fixedCode!);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(fixedResult.value).toBe('这是一个测试消息配置信息');
		});
	});

	describe('边界情况测试', () => {
		it('应该能够处理只包含无效引号但无多行字符串的代码', async () => {
			const onlyInvalidQuotes = `
				const msg1 = \u201c消息1\u201d;
				const msg2 = \u201c消息2\u201d;
				return msg1 + msg2;
			`;

			const suggestions = syntaxFixer.analyzeInvalidQuotes(onlyInvalidQuotes);
			expect(suggestions.length).toBe(4); // 四个无效引号

			const fixResult = syntaxFixer.applyFixes(onlyInvalidQuotes, suggestions);
			expect(fixResult.success).toBe(true);

			const fixedResult = await sandbox.executeCode(fixResult.fixedCode!);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(fixedResult.value).toBe('消息1消息2');
		});

		it('应该能够处理只包含多行字符串但无无效引号的代码', async () => {
			const onlyMultiline = `
				const longText = "This is a very long text that spans
				multiple lines and should be converted to template string";
				return longText.length;
			`;

			const suggestions = syntaxFixer.analyzeMultilineStrings(onlyMultiline);
			expect(suggestions.length).toBeGreaterThan(0);

			const fixResult = syntaxFixer.applyFixes(onlyMultiline, suggestions);
			expect(fixResult.success).toBe(true);

			const fixedResult = await sandbox.executeCode(fixResult.fixedCode!);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(typeof fixedResult.value).toBe('number');
		});

		it('应该能够处理空字符串和特殊字符', async () => {
			const specialCharsCode = `
				const empty = "";
				const special = "包含特殊字符：@#$%^&*()
				换行后的内容";
				return { empty, special };
			`;

			const invalidQuoteSuggestions = syntaxFixer.analyzeInvalidQuotes(specialCharsCode);
			const multilineSuggestions = syntaxFixer.analyzeMultilineStrings(specialCharsCode);

			const allSuggestions = [...invalidQuoteSuggestions, ...multilineSuggestions];
			const fixResult = syntaxFixer.applyFixes(specialCharsCode, allSuggestions);

			expect(fixResult.success).toBe(true);

			const fixedResult = await sandbox.executeCode(fixResult.fixedCode!);
			expect(fixedResult.executionStatus).toBe('completed');
			expect(fixedResult.value).toHaveProperty('empty');
			expect(fixedResult.value).toHaveProperty('special');
		});
	});

	describe('性能和稳定性测试', () => {
		it('应该能够处理大量字符串修复而不影响性能', async () => {
			const manyStringsCode = Array.from({ length: 10 }, (_, i) =>
				`const str${i} = "字符串${i}内容
				第二行内容${i}";`
			).join('\n') + '\nreturn "completed";';

			const startTime = performance.now();

			const invalidQuoteSuggestions = syntaxFixer.analyzeInvalidQuotes(manyStringsCode);
			const multilineSuggestions = syntaxFixer.analyzeMultilineStrings(manyStringsCode);

			const allSuggestions = [...invalidQuoteSuggestions, ...multilineSuggestions];
			const fixResult = syntaxFixer.applyFixes(manyStringsCode, allSuggestions);

			const endTime = performance.now();
			const processingTime = endTime - startTime;

			expect(fixResult.success).toBe(true);
			expect(processingTime).toBeLessThan(1000); // 应该在1秒内完成

			const fixedResult = await sandbox.executeCode(fixResult.fixedCode!);
			expect(fixedResult.executionStatus).toBe('completed');
		});
	});
});