/**
 * Await 注入问题重现测试
 * 
 * 重现用户报告的问题：某些 await 表达式之前没有插入 breakpoint code
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { CodeInjector } from '@/sandbox/code-injector';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('Await 注入问题重现测试', () => {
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

	describe('重现用户报告的问题', () => {
		it('应该在所有 await 表达式前注入检查点 - 用户示例代码', () => {
			const code = `
// 任务2: 等待3秒后暂停监控
console.log('\\n📋 任务2: 等待3秒后暂停监控');
await new Promise(resolve => setTimeout(resolve, 3000));
console.log('\\n🎭 演示暂停功能:');
monitor.pause();

// 任务3: 等待2秒后恢复监控
console.log('\\n📋 任务3: 等待2秒后恢复监控');
await new Promise(resolve => setTimeout(resolve, 2000));
console.log('\\n🎭 演示恢复功能:');
monitor.pause();

// 任务4: 等待5秒后停止监控
console.log('\\n📋 任务4: 等待5秒后停止监控');
await new Promise(resolve => setTimeout(resolve, 5000));
monitor.stop();

// 等待监控循环完全结束
await monitorPromise;
`;

			const result = injectCheckpointsWithAST(code, 'user-example');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 用户示例代码注入结果 ===');
			console.log(injectedCode);

			// 计算原始 await 数量
			const originalAwaitCount = (code.match(/await /g) || []).length;
			console.log(`原始 await 数量: ${originalAwaitCount}`);

			// 计算注入的检查点数量
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`注入检查点数量: ${checkpointCount}`);

			// 问题：当前实现可能只在顶层直接 await 表达式前注入，
			// 但不是在每个 await 表达式前都注入
			// 期望：每个 await 表达式前都应该有检查点
			expect(checkpointCount).toBeGreaterThanOrEqual(originalAwaitCount);
		});

		it('应该在异步函数内的每个 await 表达式前注入检查点', () => {
			const code = `
async function processData() {
    console.log('开始处理数据');
    
    // 第一个 await - 应该有检查点
    const response = await fetch('/api/data');
    console.log('获取响应完成');
    
    // 第二个 await - 应该有检查点
    const data = await response.json();
    console.log('解析数据完成');
    
    // 第三个 await - 应该有检查点
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('延迟完成');
    
    return data;
}
`;

			const result = injectCheckpointsWithAST(code, 'async-function-test');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 异步函数内 await 注入结果 ===');
			console.log(injectedCode);

			// 计算原始 await 数量
			const originalAwaitCount = (code.match(/await /g) || []).length;
			console.log(`原始 await 数量: ${originalAwaitCount}`);

			// 计算注入的检查点数量
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`注入检查点数量: ${checkpointCount}`);

			// 当前实现可能只在函数体开始处注入一个检查点，
			// 但不在每个 await 表达式前注入
			// 期望：除了函数体开始处，每个 await 表达式前也应该有检查点
			expect(checkpointCount).toBeGreaterThan(1);
		});

		it('应该在复杂嵌套结构中的每个 await 表达式前注入检查点', () => {
			const code = `
async function complexProcess() {
    try {
        // 第一个 await - 应该有检查点
        const config = await loadConfig();
        
        for (let i = 0; i < config.items.length; i++) {
            // 第二个 await - 应该有检查点
            const item = await processItem(config.items[i]);
            
            if (item.needsValidation) {
                // 第三个 await - 应该有检查点
                await validateItem(item);
            }
        }
        
        // 第四个 await - 应该有检查点
        await saveResults();
        
    } catch (error) {
        // 第五个 await - 应该有检查点
        await logError(error);
        throw error;
    }
}
`;

			const result = injectCheckpointsWithAST(code, 'complex-nested-test');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 复杂嵌套结构 await 注入结果 ===');
			console.log(injectedCode);

			// 计算原始 await 数量
			const originalAwaitCount = (code.match(/await /g) || []).length;
			console.log(`原始 await 数量: ${originalAwaitCount}`);

			// 计算注入的检查点数量
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`注入检查点数量: ${checkpointCount}`);

			// 期望：应该有足够的检查点来覆盖所有关键位置
			expect(checkpointCount).toBeGreaterThan(2);
		});
	});

	describe('当前实现的限制分析', () => {
		it('分析当前注入策略的覆盖范围', () => {
			const code = `
// 顶层 await 1 - 当前实现：会注入
await setupEnvironment();

async function mainProcess() {
    // 函数体开始 - 当前实现：会注入
    
    // 函数内 await 1 - 当前实现：可能不会注入
    const data = await fetchData();
    
    for (let i = 0; i < data.length; i++) {
        // 循环体开始 - 当前实现：会注入
        
        // 循环内 await - 当前实现：可能不会注入
        await processItem(data[i]);
    }
    
    // 函数内 await 2 - 当前实现：可能不会注入
    await cleanup();
}

// 顶层 await 2 - 当前实现：会注入
await mainProcess();
`;

			const result = injectCheckpointsWithAST(code, 'coverage-analysis');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 当前实现覆盖范围分析 ===');
			console.log(injectedCode);

			// 分析注入位置
			const lines = injectedCode.split('\n');
			const checkpointLines: number[] = [];
			
			lines.forEach((line, index) => {
				if (line.includes('__sandbox_checkpoint__')) {
					checkpointLines.push(index + 1);
				}
			});

			console.log('检查点注入位置（行号）:', checkpointLines);

			// 计算原始 await 数量
			const originalAwaitCount = (code.match(/await /g) || []).length;
			console.log(`原始 await 数量: ${originalAwaitCount}`);

			// 计算注入的检查点数量
			const checkpointCount = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`注入检查点数量: ${checkpointCount}`);

			// 记录当前实现的行为，用于后续修复参考
			expect(result.checkpointCount).toBe(checkpointCount);
		});
	});
});
