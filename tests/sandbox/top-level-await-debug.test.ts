import { CodeInjector } from '@/sandbox/code-injector';
import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('顶层 Await 调试测试', () => {
	let codeInjector: CodeInjector;
	let sandbox: ScriptSandbox;
	let parser: JsParser;
	let lexer: JsLexer;

	// 辅助函数：安全地注入检查点
	const injectCheckpointsWithAST = (code: string, instanceName: string) => {
		lexer.setInput(code);
		const tokens = lexer.tokenize();
		const ast = parser.parse(tokens);
		return codeInjector.injectCheckpoints(code, instanceName, ast);
	};

	beforeEach(() => {
		codeInjector = new CodeInjector();
		sandbox = new ScriptSandbox();
		parser = new JsParser();
		lexer = new JsLexer();
	});

	afterEach(async () => {
		// ScriptSandbox 不需要手动清理
	});

	describe('顶层 await 支持测试', () => {
		it('应该支持最简单的顶层 await', async () => {
			const simpleAwaitCode = `
console.log('开始');
await new Promise(resolve => setTimeout(resolve, 100));
console.log('结束');
			`;

			console.log('🧪 测试最简单的顶层 await...');

			// 测试注入
			const injectionResult = injectCheckpointsWithAST(simpleAwaitCode, 'simple-await-test');
			expect(injectionResult.success).toBe(true);

			console.log('注入的代码:');
			console.log(injectionResult.injectedCode);

			// 测试执行
			const result = await sandbox.executeCode(simpleAwaitCode, { name: 'simple-await-test' });

			console.log('执行结果:');
			console.log('  - 成功:', result.executionStatus === 'completed');
			console.log('  - 错误:', result.error);

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 10000);

		it('应该支持顶层 await 函数调用', async () => {
			const awaitFunctionCode = `
async function testFunc() {
    console.log('异步函数执行');
    return 'success';
}

console.log('调用前');
const result = await testFunc();
console.log('调用后:', result);
			`;

			console.log('🧪 测试顶层 await 函数调用...');

			// 测试注入
			const injectionResult = injectCheckpointsWithAST(awaitFunctionCode, 'await-function-test');
			expect(injectionResult.success).toBe(true);

			console.log('注入的代码:');
			console.log(injectionResult.injectedCode);

			// 测试执行
			const result = await sandbox.executeCode(awaitFunctionCode, { name: 'await-function-test' });

			console.log('执行结果:');
			console.log('  - 成功:', result.executionStatus === 'completed');
			console.log('  - 错误:', result.error);

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 10000);

		it('应该支持顶层 await 与 catch 组合', async () => {
			const awaitCatchCode = `
async function maybeThrow() {
    console.log('可能抛出错误的函数');
    return 'no error';
}

console.log('开始 await catch 测试');
await maybeThrow().catch(error => {
    console.error('捕获错误:', error);
});
console.log('await catch 测试完成');
			`;

			console.log('🧪 测试顶层 await 与 catch 组合...');

			// 测试注入
			const injectionResult = injectCheckpointsWithAST(awaitCatchCode, 'await-catch-test');
			expect(injectionResult.success).toBe(true);

			console.log('注入的代码:');
			console.log(injectionResult.injectedCode);

			// 测试执行
			const result = await sandbox.executeCode(awaitCatchCode, { name: 'await-catch-test' });

			console.log('执行结果:');
			console.log('  - 成功:', result.executionStatus === 'completed');
			console.log('  - 错误:', result.error);

			if (result.executionStatus !== 'completed') {
				console.error('❌ 执行失败详情:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 10000);

		it('应该支持复杂的顶层 await 场景', async () => {
			const complexAwaitCode = `
// 定义一些异步函数
async function step1() {
    console.log('步骤1');
    await new Promise(resolve => setTimeout(resolve, 50));
    return 'step1-done';
}

async function step2() {
    console.log('步骤2');
    await new Promise(resolve => setTimeout(resolve, 50));
    return 'step2-done';
}

// 顶层 await 调用
console.log('开始复杂测试');
const result1 = await step1();
console.log('结果1:', result1);

const result2 = await step2();
console.log('结果2:', result2);

// 顶层 await 与 catch
await step1().catch(error => {
    console.error('步骤1错误:', error);
});

console.log('复杂测试完成');
			`;

			console.log('🧪 测试复杂的顶层 await 场景...');

			// 测试注入
			const injectionResult = injectCheckpointsWithAST(complexAwaitCode, 'complex-await-test');
			expect(injectionResult.success).toBe(true);

			console.log('注入的代码:');
			console.log(injectionResult.injectedCode);

			// 测试执行
			const result = await sandbox.executeCode(complexAwaitCode, { name: 'complex-await-test' });

			console.log('执行结果:');
			console.log('  - 成功:', result.executionStatus === 'completed');
			console.log('  - 错误:', result.error);

			if (result.executionStatus !== 'completed') {
				console.error('❌ 执行失败详情:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 15000);
	});
});
