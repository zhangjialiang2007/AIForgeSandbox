/**
 * 重复检查点问题重现测试
 * 
 * 重现用户报告的问题：异步函数开头插入了重复的checkpoint
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { CodeInjector } from '@/sandbox/code-injector';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('重复检查点问题重现测试', () => {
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

	describe('重现重复检查点问题', () => {
		it('应该在异步函数开头只插入一个检查点 - 用户示例代码', () => {
			const code = `
class Monitor {
    // 新的监控循环实现 - 使用 async/await 而不是 setInterval
    async runMonitoringLoop() {
        const updateInterval = 1000; // 每秒更新一次

        while (monitoringState.isRunning && !monitoringState.shouldStop) {
            const updateStart = Date.now();

            if (!monitoringState.isPaused) {
                const dataPoint = this.generator.generateDataPoint();
                monitoringState.dataPoints.push(dataPoint);
                monitoringState.updateCount++;

                // 保持最近100个数据点
                if (monitoringState.dataPoints.length > 100) {
                    monitoringState.dataPoints.shift();
                }

                this.notify(dataPoint);
                this.displayUpdate(dataPoint);
            }

            // 等待到下一次更新时间
            const updateTime = Date.now() - updateStart;
            const waitTime = Math.max(0, updateInterval - updateTime);
            await this.sleep(waitTime);
        }

        console.log('监控循环已结束');
    }
}
`;

			const result = injectCheckpointsWithAST(code, 'monitoring-test');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 用户示例代码注入结果 ===');
			console.log(injectedCode);

			// 分析函数开头的检查点
			const lines = injectedCode.split('\n');
			let functionStartLine = -1;
			let checkpointCount = 0;

			for (let i = 0; i < lines.length; i++) {
				const line = lines[i].trim();
				if (line.includes('async runMonitoringLoop()')) {
					functionStartLine = i;
					// 检查函数开头后的几行是否有重复的检查点
					for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
						if (lines[j].includes('__sandbox_checkpoint__')) {
							checkpointCount++;
						}
						// 如果遇到实际的业务代码，停止计数
						if (lines[j].includes('const updateInterval') || lines[j].includes('while')) {
							break;
						}
					}
					break;
				}
			}

			console.log(`函数开始行: ${functionStartLine}`);
			console.log(`函数开头检查点数量: ${checkpointCount}`);

			// 问题：当前实现在异步函数开头插入了重复的检查点
			// 期望：函数开头应该只有一个检查点
			expect(checkpointCount).toBe(1);
		});

		it('应该在简单异步函数开头只插入一个检查点', () => {
			const code = `
async function simpleAsyncFunction() {
    const data = await fetch('/api/data');
    return data.json();
}
`;

			const result = injectCheckpointsWithAST(code, 'simple-async-test');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 简单异步函数注入结果 ===');
			console.log(injectedCode);

			// 分析函数开头的检查点
			const lines = injectedCode.split('\n');
			let functionStartLine = -1;
			let checkpointCount = 0;

			for (let i = 0; i < lines.length; i++) {
				const line = lines[i].trim();
				if (line.includes('async function simpleAsyncFunction()')) {
					functionStartLine = i;
					// 检查函数开头后的几行是否有重复的检查点
					for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
						if (lines[j].includes('__sandbox_checkpoint__')) {
							checkpointCount++;
						}
						// 如果遇到实际的业务代码，停止计数
						if (lines[j].includes('const data') || lines[j].includes('return')) {
							break;
						}
					}
					break;
				}
			}

			console.log(`函数开始行: ${functionStartLine}`);
			console.log(`函数开头检查点数量: ${checkpointCount}`);

			// 期望：函数开头应该只有一个检查点
			expect(checkpointCount).toBe(1);
		});

		it('应该在箭头函数中正确注入检查点（不重复）', () => {
			const code = `
const asyncArrowFunction = async () => {
    const result = await processData();
    await saveResult(result);
    return result;
};
`;

			const result = injectCheckpointsWithAST(code, 'arrow-async-test');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 异步箭头函数注入结果 ===');
			console.log(injectedCode);

			// 计算总的检查点数量
			const totalCheckpoints = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`总检查点数量: ${totalCheckpoints}`);

			// 期望：应该有合理数量的检查点，不应该有重复
			// 这里我们主要关注不要有重复的检查点，而不是具体的数量
			expect(totalCheckpoints).toBeGreaterThan(0);
			expect(totalCheckpoints).toBeLessThanOrEqual(3); // 合理的上限
		});
	});

	describe('分析重复注入的原因', () => {
		it('分析当前注入逻辑的重复问题', () => {
			const code = `
async function testFunction() {
    const firstStatement = 'first';
    await someAsyncCall();
    const secondStatement = 'second';
}
`;

			const result = injectCheckpointsWithAST(code, 'analysis-test');

			expect(result.success).toBe(true);

			const injectedCode = result.injectedCode || '';
			console.log('=== 注入逻辑分析 ===');
			console.log(injectedCode);

			// 计算总的检查点数量
			const totalCheckpoints = (injectedCode.match(/__sandbox_checkpoint__/g) || []).length;
			console.log(`总检查点数量: ${totalCheckpoints}`);

			// 分析每个检查点的位置
			const lines = injectedCode.split('\n');
			const checkpointLines: number[] = [];

			lines.forEach((line, index) => {
				if (line.includes('__sandbox_checkpoint__')) {
					checkpointLines.push(index + 1);
					console.log(`检查点 ${checkpointLines.length}: 行 ${index + 1} - ${line.trim()}`);
				}
			});

			// 记录当前实现的行为，用于后续修复参考
			expect(result.checkpointCount).toBe(totalCheckpoints);
		});
	});
});
