import { CodeInjector } from '@/sandbox/code-injector';
import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('Realtime Monitor 修复测试', () => {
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

	describe('顶层 await 调用处理', () => {
		it('应该正确处理顶层的 await 调用', async () => {
			const topLevelAwaitCode = `
// 顶层 await 调用测试
console.log('🚀 启动测试...');

async function testFunction() {
    console.log('异步函数开始');
    await new Promise(resolve => setTimeout(resolve, 100));
    console.log('异步函数完成');
    return 'success';
}

// 顶层 await 调用
await testFunction().catch(error => {
    console.error('❌ 错误:', error);
});

console.log('✅ 测试完成');
			`;

			// 首先测试注入是否成功
			const injectionResult = injectCheckpointsWithAST(topLevelAwaitCode, 'top-level-await-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.injectedCode).toContain('__sandbox_checkpoint__');

			// 然后测试执行是否成功
			const result = await sandbox.executeCode(topLevelAwaitCode, { name: 'top-level-await-test' });
			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 10000);

		it('应该正确处理复杂的顶层 await 场景', async () => {
			const complexTopLevelAwaitCode = `
// 复杂顶层 await 场景
console.log('🔄 启动复杂异步操作...');

// 异步函数定义
async function step1() {
    console.log('步骤1开始');
    await new Promise(resolve => setTimeout(resolve, 50));
    console.log('步骤1完成');
    return 'step1-result';
}

async function step2(input) {
    console.log('步骤2开始，输入:', input);
    await new Promise(resolve => setTimeout(resolve, 50));
    console.log('步骤2完成');
    return 'step2-result';
}

// 顶层 await 链式调用
const result1 = await step1();
const result2 = await step2(result1);

console.log('最终结果:', result2);

// 顶层 await Promise.all
const parallelResults = await Promise.all([
    step1(),
    step2('parallel-input')
]);

console.log('并行结果:', parallelResults);

console.log('✅ 复杂异步操作完成');
			`;

			// 首先测试注入是否成功
			const injectionResult = injectCheckpointsWithAST(complexTopLevelAwaitCode, 'complex-top-level-await-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.injectedCode).toContain('__sandbox_checkpoint__');

			// 然后测试执行是否成功
			const result = await sandbox.executeCode(complexTopLevelAwaitCode, { name: 'complex-top-level-await-test' });
			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 15000);

		it('应该正确处理类似 realtime-monitor.js 的代码结构', async () => {
			const realtimeMonitorLikeCode = `
// 类似 realtime-monitor.js 的代码结构
console.log('🔄 启动实时监控系统...');

class DataMonitor {
    constructor() {
        this.isRunning = false;
    }

    async start() {
        console.log('🚀 监控启动');
        this.isRunning = true;
        
        // 模拟监控循环
        for (let i = 0; i < 3; i++) {
            if (!this.isRunning) break;
            
            console.log(\`监控数据点 \${i + 1}\`);
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        console.log('监控循环结束');
    }

    stop() {
        console.log('🛑 监控停止');
        this.isRunning = false;
    }
}

// 创建监控实例
const monitor = new DataMonitor();

// 主要演示函数
async function runDemo() {
    console.log('🎬 开始演示...');
    
    // 启动监控
    const monitorPromise = monitor.start();
    
    // 等待一段时间后停止
    await new Promise(resolve => setTimeout(resolve, 250));
    monitor.stop();
    
    // 等待监控完全结束
    await monitorPromise;
    
    console.log('✅ 演示完成');
}

// 顶层 await 调用 - 这是问题的关键
await runDemo().catch(error => {
    console.error('❌ 演示出错:', error);
});

console.log('🎉 所有操作完成');
			`;

			// 首先测试注入是否成功
			const injectionResult = injectCheckpointsWithAST(realtimeMonitorLikeCode, 'realtime-monitor-like-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.injectedCode).toContain('__sandbox_checkpoint__');

			// 然后测试执行是否成功
			const result = await sandbox.executeCode(realtimeMonitorLikeCode, { name: 'realtime-monitor-like-test' });
			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 15000);

		it('应该正确处理顶层 await 与 try-catch 的组合', async () => {
			const topLevelAwaitTryCatchCode = `
// 顶层 await 与 try-catch 组合
console.log('🔧 开始错误处理测试...');

async function maybeThrow(shouldThrow) {
    await new Promise(resolve => setTimeout(resolve, 50));
    if (shouldThrow) {
        throw new Error('故意抛出的错误');
    }
    return 'success';
}

// 顶层 try-catch 与 await
try {
    const result1 = await maybeThrow(false);
    console.log('✅ 第一次调用成功:', result1);
    
    const result2 = await maybeThrow(true);
    console.log('这行不应该执行');
} catch (error) {
    console.log('❌ 捕获到错误:', error.message);
}

// 顶层 await 与 .catch()
await maybeThrow(true).catch(error => {
    console.log('✅ .catch() 处理错误:', error.message);
});

console.log('🎉 错误处理测试完成');
			`;

			// 首先测试注入是否成功
			const injectionResult = injectCheckpointsWithAST(topLevelAwaitTryCatchCode, 'top-level-await-try-catch-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.injectedCode).toContain('__sandbox_checkpoint__');

			// 然后测试执行是否成功
			const result = await sandbox.executeCode(topLevelAwaitTryCatchCode, { name: 'top-level-await-try-catch-test' });
			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 10000);
	});
});
