import { CodeInjector } from '@/sandbox/code-injector';
import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('Realtime Monitor Bug 重现测试', () => {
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

	describe('真实文件测试', () => {
		it('应该能够处理真实的 realtime-monitor.js 文件', async () => {
			// 使用真实的 realtime-monitor.js 文件内容（最后几行是关键）
			const realtimeMonitorCode = `// 实时数据监控模板 - 使用 Sequential Await 模式
// 这个模板演示了如何创建长时间运行的监控任务，使用 await 模式确保正确的生命周期管理

console.log('🔄 启动实时数据监控系统...');

// 全局状态管理
let monitoringState = {
    isRunning: false,
    isPaused: false,
    startTime: null,
    dataPoints: [],
    updateCount: 0,
    shouldStop: false // 用于控制监控循环的停止
};

// 实时数据生成器
class RealTimeDataGenerator {
    constructor() {
        this.baseValue = 100;
        this.trend = 0.1;
        this.volatility = 5;
    }

    generateDataPoint() {
        // 模拟真实数据: 基础值 + 趋势 + 随机波动
        const randomFactor = (Math.random() - 0.5) * this.volatility;
        const trendFactor = this.trend * monitoringState.updateCount;
        this.baseValue = Math.max(0, this.baseValue + trendFactor + randomFactor);

        return {
            timestamp: new Date().toISOString(),
            value: parseFloat(this.baseValue.toFixed(2)),
            trend: trendFactor > 0 ? '📈' : '📉',
            volatility: Math.abs(randomFactor).toFixed(2)
        };
    }
}

// 数据监控器
class DataMonitor {
    constructor() {
        this.generator = new RealTimeDataGenerator();
        this.subscribers = [];
    }

    subscribe(callback) {
        this.subscribers.push(callback);
    }

    notify(data) {
        this.subscribers.forEach(callback => callback(data));
    }

    async start() {
        if (monitoringState.isRunning) {
            console.log('⚠️ 监控系统已在运行中');
            return;
        }

        monitoringState.isRunning = true;
        monitoringState.isPaused = false;
        monitoringState.shouldStop = false;
        monitoringState.startTime = new Date();
        monitoringState.updateCount = 0;

        console.log('🚀 数据监控已启动');

        // 启动监控循环 (使用 await 模式)
        await this.runMonitoringLoop();
    }

    pause() {
        if (!monitoringState.isRunning) {
            console.log('⚠️ 监控系统未运行');
            return;
        }

        monitoringState.isPaused = !monitoringState.isPaused;
        const status = monitoringState.isPaused ? '暂停' : '恢复';
        console.log(\`⏸️ 监控系统已\${status}\`);
    }

    stop() {
        if (!monitoringState.isRunning) {
            console.log('⚠️ 监控系统未运行');
            return;
        }

        monitoringState.isRunning = false;
        monitoringState.isPaused = false;
        monitoringState.shouldStop = true;

        const duration = new Date() - monitoringState.startTime;
        console.log(\`🛑 监控系统已停止，运行时长: \${Math.round(duration / 1000)}秒\`);
        console.log(\`📊 总共收集了 \${monitoringState.updateCount} 个数据点\`);

        this.showSummary();
    }

    // 新的监控循环实现 - 使用 async/await 而不是 setInterval
    async runMonitoringLoop() {
        const updateInterval = 100; // 缩短到100ms以便测试

        while (monitoringState.isRunning && !monitoringState.shouldStop) {
            const updateStart = Date.now();

            if (!monitoringState.isPaused) {
                const dataPoint = this.generator.generateDataPoint();
                monitoringState.dataPoints.push(dataPoint);
                monitoringState.updateCount++;

                // 保持最近10个数据点（缩短以便测试）
                if (monitoringState.dataPoints.length > 10) {
                    monitoringState.dataPoints.shift();
                }

                this.notify(dataPoint);
                this.displayUpdate(dataPoint);
            }

            // 等待到下一次更新时间
            const updateTime = Date.now() - updateStart;
            const waitTime = Math.max(0, updateInterval - updateTime);
            await this.sleep(waitTime);

            // 限制测试时间，避免无限循环
            if (monitoringState.updateCount >= 5) {
                break;
            }
        }

        console.log('监控循环已结束');
    }

    // 辅助方法: 异步等待
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    displayUpdate(dataPoint) {
        const runTime = Math.round((new Date() - monitoringState.startTime) / 1000);
        const status = monitoringState.isPaused ? '[暂停]' : '[运行]';

        console.log(\`\${status} [\${runTime}s] 数据更新 #\${monitoringState.updateCount}:
            值: \${dataPoint.value} \${dataPoint.trend}
            波动: ±\${dataPoint.volatility}
            时间: \${dataPoint.timestamp.split('T')[1].split('.')[0]}\`);
    }

    showSummary() {
        if (monitoringState.dataPoints.length === 0) {
            console.log('📊 暂无数据');
            return;
        }

        const values = monitoringState.dataPoints.map(d => d.value);
        const min = Math.min(...values);
        const max = Math.max(...values);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;

        console.log('\\n📈 数据监控摘要:');
        console.log(\`   最小值: \${min.toFixed(2)}\`);
        console.log(\`   最大值: \${max.toFixed(2)}\`);
        console.log(\`   平均值: \${avg.toFixed(2)}\`);
        console.log(\`   数据点: \${monitoringState.dataPoints.length}\`);
        console.log(\`   最新值: \${values[values.length - 1].toFixed(2)}\`);
    }

    getStatus() {
        return {
            isRunning: monitoringState.isRunning,
            isPaused: monitoringState.isPaused,
            updateCount: monitoringState.updateCount,
            dataPointsCount: monitoringState.dataPoints.length,
            startTime: monitoringState.startTime,
            currentValue: monitoringState.dataPoints.length > 0 ?
                monitoringState.dataPoints[monitoringState.dataPoints.length - 1].value : null
        };
    }
}

// 创建监控实例
const monitor = new DataMonitor();

// 添加数据订阅者
monitor.subscribe((dataPoint) => {
    // 可以在这里添加自定义的数据处理逻辑
    if (monitoringState.updateCount % 3 === 0) {
        console.log(\`🔔 里程碑: 已收集 \${monitoringState.updateCount} 个数据点\`);
    }
});

// 主要演示函数 - 使用 Sequential Await 模式
async function runMonitoringDemo() {
    console.log('\\n🎬 开始监控演示...');

    // 任务1: 启动监控
    console.log('\\n📋 任务1: 启动监控系统');
    const monitorPromise = monitor.start();

    // 任务2: 等待500ms后停止监控（缩短测试时间）
    console.log('\\n📋 任务2: 等待500ms后停止监控');
    await new Promise(resolve => setTimeout(resolve, 500));
    monitor.stop();

    // 等待监控循环完全结束
    await monitorPromise;

    console.log('\\n✅ 监控演示完成，所有进程已正确终止');
}

// 导出控制接口供外部使用
if (typeof window !== 'undefined') {
    window.realtimeMonitor = monitor;
    window.monitoringState = monitoringState;
    window.runMonitoringDemo = runMonitoringDemo;
}

// 启动演示 - 这里是问题所在：顶层 await
console.log('\\n🚀 启动监控演示...');
await runMonitoringDemo().catch(error => {
    console.error('❌ 监控演示出错:', error);
});
`;

			console.log('📄 文件大小:', realtimeMonitorCode.length, '字符');

			// 首先解析 AST
			lexer.setInput(realtimeMonitorCode);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 然后测试注入是否成功
			const injectionResult = codeInjector.injectCheckpoints(realtimeMonitorCode, 'realtime-monitor-test', ast);

			console.log('💉 注入结果:');
			console.log('  - 成功:', injectionResult.success);
			console.log('  - 错误:', injectionResult.error);

			if (injectionResult.injectedCode) {
				const checkpointCount = (injectionResult.injectedCode.split('__sandbox_checkpoint__').length - 1);
				console.log('  - 检查点数量:', checkpointCount);
			}

			expect(injectionResult.success).toBe(true);
			expect(injectionResult.injectedCode).toContain('__sandbox_checkpoint__');

			// 然后测试执行是否成功
			console.log('🚀 开始执行代码...');
			const result = await sandbox.executeCode(realtimeMonitorCode, { name: 'realtime-monitor-test' });

			console.log('📊 执行结果:');
			console.log('  - 成功:', result.executionStatus === 'completed');
			console.log('  - 错误:', result.error);
			console.log('  - 执行时间:', result.executionDuration, 'ms');

			if (result.executionStatus !== 'completed') {
				console.error('❌ 执行失败详情:', result.error);
				// 显示注入的代码以便调试
				console.log('🔍 注入的代码:');
				console.log(injectionResult.injectedCode);
			}

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 30000); // 30秒超时

		it('应该能够处理简化的顶层 await 问题', async () => {
			// 简化版本的问题代码
			const problematicCode = `
			// 简化的顶层 await 问题
			console.log('🚀 启动测试...');

			async function testFunction() {
				console.log('异步函数执行');
				await new Promise(resolve => setTimeout(resolve, 100));
				return 'success';
			}

			// 这里是问题所在：顶层 await
			await testFunction().catch(error => {
				console.error('错误:', error);
			});

			console.log('✅ 测试完成');
			`;

			console.log('🧪 测试简化的顶层 await 代码...');

			// 首先解析 AST
			lexer.setInput(problematicCode);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 测试注入
			const injectionResult = codeInjector.injectCheckpoints(problematicCode, 'simplified-test', ast);
			expect(injectionResult.success).toBe(true);

			// 测试执行
			const result = await sandbox.executeCode(problematicCode, { name: 'simplified-test' });

			console.log('📊 简化测试结果:');
			console.log('  - 成功:', result.executionStatus === 'completed');
			console.log('  - 错误:', result.error);

			if (result.executionStatus !== 'completed') {
				console.error('❌ 简化测试失败:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 15000);
	});
});
