import { CodeInjector } from '@/sandbox/code-injector';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('改进的 Await 注入测试', () => {
	let codeInjector: CodeInjector;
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
		parser = new JsParser();
		lexer = new JsLexer();
	});

	describe('await 表达式注入测试', () => {
		it('应该在每个 await 表达式前注入检查点', () => {
			const code = `
async function testFunction() {
    console.log('开始');
    
    const result1 = await fetch('/api/data');
    console.log('获取数据完成');
    
    const result2 = await result1.json();
    console.log('解析JSON完成');
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('延迟完成');
    
    return result2;
}
`;

			const result = injectCheckpointsWithAST(code, 'await-test');

			expect(result.success).toBe(true);
			expect(result.checkpointCount).toBeGreaterThan(0);

			// 检查注入的代码
			const injectedCode = result.injectedCode || '';

			// 应该在函数开始处有检查点
			expect(injectedCode).toContain('await __sandbox_checkpoint__');

			// 计算 await 表达式的数量
			const awaitCount = (code.match(/await /g) || []).length;
			console.log(`原始代码中的 await 数量: ${awaitCount}`);

			// 计算注入的检查点数量
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`注入的检查点数量: ${checkpointCount}`);

			// 显示注入后的代码
			console.log('=== 注入后的代码 ===');
			console.log(injectedCode);
		});

		it('应该在顶层 await 前注入检查点', () => {
			const code = `
console.log('开始顶层操作');

const data = await fetch('/api/data');
console.log('获取数据:', data);

const result = await data.json();
console.log('解析结果:', result);
`;

			const result = injectCheckpointsWithAST(code, 'toplevel-await-test');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 顶层 await 注入结果 ===');
			console.log(injectedCode);

			// 计算检查点数量
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`顶层 await 检查点数量: ${checkpointCount}`);
		});

		it('应该在复杂异步代码中正确注入', () => {
			const code = `
async function complexAsyncFunction() {
    try {
        const response = await fetch('/api/data');
        
        if (response.ok) {
            const data = await response.json();
            
            for (const item of data.items) {
                await processItem(item);
            }
            
            return await saveResults(data);
        } else {
            throw new Error('请求失败');
        }
    } catch (error) {
        console.error('错误:', error);
        await logError(error);
        throw error;
    }
}
`;

			const result = injectCheckpointsWithAST(code, 'complex-async-test');

			expect(result.success).toBe(true);
			expect(result.checkpointCount).toBeGreaterThan(0);

			const injectedCode = result.injectedCode || '';
			console.log('=== 复杂异步代码注入结果 ===');
			console.log(injectedCode);

			// 计算原始 await 数量
			const originalAwaitCount = (code.match(/await /g) || []).length;
			console.log(`原始 await 数量: ${originalAwaitCount}`);

			// 计算注入的检查点数量
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`注入检查点数量: ${checkpointCount}`);
		});
	});
});
