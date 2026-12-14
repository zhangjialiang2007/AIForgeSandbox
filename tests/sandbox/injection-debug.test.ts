import { CodeInjector } from '@/sandbox/code-injector';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('代码注入调试测试', () => {
	let codeInjector: CodeInjector;

	beforeEach(() => {
		codeInjector = new CodeInjector();
	});

	describe('特定问题调试', () => {
		it('应该正确处理对象字面量中的方法调用', () => {
			const problematicCode = `
class DataMonitor {
    getReport() {
        return {
            totalPoints: this.data.length,
            averageValue: this.data.reduce((sum, point) => sum + point.value, 0) / this.data.length,
            lastUpdate: this.data[this.data.length - 1]?.timestamp
        };
    }
}
`;

			console.log('原始代码:');
			console.log(problematicCode);

			const parser = new JsParser();
			const lexer = new JsLexer();
			lexer.setInput(problematicCode);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			const injectionResult = codeInjector.injectCheckpoints(problematicCode, 'debug-test', ast);

			console.log('注入结果:');
			console.log('成功:', injectionResult.success);
			console.log('错误:', injectionResult.error);
			console.log('注入的代码:');
			console.log(injectionResult.injectedCode);

			expect(injectionResult.success).toBe(true);

			// 检查注入的代码不应该破坏原始的语法结构
			if (injectionResult.injectedCode) {
				// 不应该有连续的点号
				expect(injectionResult.injectedCode).not.toMatch(/\.\s*\n\s*\./);
				// 不应该有破坏的 this.data.length 模式
				expect(injectionResult.injectedCode).not.toMatch(/this\.\s*\n\s*\.data/);
			}
		});

		it('应该正确处理简单的 this.property 访问', () => {
			const simpleCode = `
			class Test {
				method() {
					const value = this.data.length;
					return this.data.reduce((a, b) => a + b, 0);
				}
			}
			`;

			console.log('简单代码测试:');
			console.log(simpleCode);

			const parser = new JsParser();
			const lexer = new JsLexer();
			lexer.setInput(simpleCode);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			const injectionResult = codeInjector.injectCheckpoints(simpleCode, 'simple-test', ast);

			console.log('注入结果:');
			console.log(injectionResult.injectedCode);

			expect(injectionResult.success).toBe(true);

			if (injectionResult.injectedCode) {
				// 不应该破坏 this.property 访问
				expect(injectionResult.injectedCode).not.toMatch(/this\.\s*\n\s*\./);
			}
		});

		it('应该正确处理链式方法调用', () => {
			const chainCode = `
			const result = this.data
				.filter(item => item.active)
				.map(item => item.value)
				.reduce((sum, value) => sum + value, 0);
			`;

			console.log('链式调用测试:');
			console.log(chainCode);

			const parser = new JsParser();
			const lexer = new JsLexer();
			lexer.setInput(chainCode);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			const injectionResult = codeInjector.injectCheckpoints(chainCode, 'chain-test', ast);

			console.log('注入结果:');
			console.log(injectionResult.injectedCode);

			expect(injectionResult.success).toBe(true);
		});
	});
});
