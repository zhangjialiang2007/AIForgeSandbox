import { CodeInjector } from '@/sandbox/code-injector';
import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('实际 Realtime Monitor 文件测试', () => {
	let codeInjector: CodeInjector;
	let sandbox: ScriptSandbox;
	let parser: JsParser;
	let lexer: JsLexer;

	beforeEach(() => {
		codeInjector = new CodeInjector();
		sandbox = new ScriptSandbox();
		parser = new JsParser();
		lexer = new JsLexer();
	});

	afterEach(async () => {
		// ScriptSandbox 不需要手动清理
	});

	describe('realtime-monitor.js 文件处理', () => {
		it('应该正确处理类似 realtime-monitor.js 的顶层 await 代码', async () => {
			// 模拟 realtime-monitor.js 的关键部分，特别是顶层 await 调用
			const realtimeMonitorLikeCode = `
// 实时监控系统演示
console.log('🔄 启动实时监控系统...');

// 数据监控类
class DataMonitor {
    constructor() {
        this.isRunning = false;
        this.data = [];
    }

    async start() {
        console.log('🚀 监控启动');
        this.isRunning = true;

        // 模拟数据收集循环
        while (this.isRunning) {
            const dataPoint = {
                timestamp: Date.now(),
                value: Math.random() * 100,
                status: 'active'
            };

            this.data.push(dataPoint);
            console.log(\`📊 收集数据: \${dataPoint.value.toFixed(2)}\`);

            // 等待一段时间
            await new Promise(resolve => setTimeout(resolve, 100));

            // 限制数据点数量
            if (this.data.length >= 5) {
                break;
            }
        }

        console.log('监控循环结束');
    }

    stop() {
        console.log('🛑 监控停止');
        this.isRunning = false;
    }

    getReport() {
        const totalPoints = this.data.length;
        const sum = this.data.reduce((acc, point) => acc + point.value, 0);
        const averageValue = totalPoints > 0 ? sum / totalPoints : 0;
        const lastItem = this.data[this.data.length - 1];
        const lastUpdate = lastItem ? lastItem.timestamp : null;

        return {
            totalPoints,
            averageValue,
            lastUpdate
        };
    }
}

// 主要演示函数
async function runMonitoringDemo() {
    console.log('🎬 开始监控演示...');

    const monitor = new DataMonitor();

    // 启动监控
    const monitorPromise = monitor.start();

    // 等待一段时间后停止
    setTimeout(() => {
        monitor.stop();
    }, 350);

    // 等待监控完全结束
    await monitorPromise;

    // 生成报告
    const report = monitor.getReport();
    console.log('📈 监控报告:', report);

    console.log('✅ 演示完成');
    return report;
}

// 顶层 await 调用 - 这是问题的关键所在
await runMonitoringDemo().catch(error => {
    console.error('❌ 监控演示出错:', error);
});

console.log('🎉 所有操作完成');
`;

			// 首先解析 AST
			lexer.setInput(realtimeMonitorLikeCode);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 首先测试注入是否成功
			const injectionResult = codeInjector.injectCheckpoints(realtimeMonitorLikeCode, 'realtime-monitor-like-test', ast);
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.injectedCode).toContain('__sandbox_checkpoint__');

			console.log(`✅ 成功注入 ${(injectionResult.injectedCode?.split('__sandbox_checkpoint__').length ?? 1) - 1} 个检查点`);

			// 然后测试执行是否成功
			const result = await sandbox.executeCode(realtimeMonitorLikeCode, { name: 'realtime-monitor-like-test' });

			if (result.executionStatus !== 'completed') {
				console.error('❌ 执行失败，错误信息:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 30000); // 30秒超时，因为这是一个复杂的实时监控测试
	});
});
