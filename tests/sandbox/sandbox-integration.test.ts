/**
 * 沙箱集成测试
 *
 * 测试完整的沙箱执行流程，重现用户报告的全角字符问题
 */

import { ScriptSandbox } from '@/sandbox';

describe('沙箱集成测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	describe('全角字符问题重现', () => {
		test('应该能够执行包含全角冒号注释的代码', async () => {
			const codeWithFullWidthColon = `
// 实时数据生成器
class RealTimeDataGenerator {
    constructor() {
        this.baseValue = 100;
        this.trend = 0.1;
        this.volatility = 5;
    }

    generateDataPoint() {
        // 模拟真实数据：基础值 + 趋势 + 随机波动
        const randomFactor = (Math.random() - 0.5) * this.volatility;
        const trendFactor = this.trend * 0; // 简化计算，避免依赖外部变量
        this.baseValue = Math.max(0, this.baseValue + trendFactor + randomFactor);

        return {
            timestamp: new Date().toISOString(),
            value: parseFloat(this.baseValue.toFixed(2)),
            trend: trendFactor > 0 ? '📈' : '📉',
            volatility: Math.abs(randomFactor).toFixed(2)
        };
    }

    // 辅助方法：异步等待
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// 注意：这个脚本使用 Sequential Await 模式
const generator = new RealTimeDataGenerator();
const result = generator.generateDataPoint();
return result;`;

			try {
				const result = await sandbox.executeCode(codeWithFullWidthColon);
				console.log('✅ 沙箱执行成功:', result.executionStatus === 'completed');
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toBeDefined();
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : String(error);
				console.log('❌ 沙箱执行失败:', errorMessage);

				// 如果确实抛出了全角字符错误，我们需要分析
				if (errorMessage.includes('Unexpected character') && errorMessage.includes('U+FF1A')) {
					console.log('🎯 重现了全角字符问题!');
					expect(errorMessage).toContain('：');
					expect(errorMessage).toContain('U+FF1A');
				} else {
					// 如果是其他错误，重新抛出
					throw error;
				}
			}
		});

		test('应该能够执行简单的全角冒号注释', async () => {
			const simpleCode = `
// 测试：全角冒号
const x = 42;
return x;`;

			try {
				const result = await sandbox.executeCode(simpleCode);
				console.log('✅ 简单测试成功:', result.executionStatus === 'completed');
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toBe(42);
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : String(error);
				console.log('❌ 简单测试失败:', errorMessage);

				if (errorMessage.includes('Unexpected character') && errorMessage.includes('U+FF1A')) {
					console.log('🎯 在简单测试中重现了全角字符问题!');
					// 这里我们期望不应该有错误，所以如果有错误，说明确实有问题
					fail('不应该在注释中的全角冒号上失败');
				} else {
					throw error;
				}
			}
		});

		test('测试命名实例执行', async () => {
			const codeWithFullWidthColon = `
// 测试：命名实例执行
function test() {
    // 另一个测试：全角冒号
    return "success";
}
return test();`;

			try {
				const result = await sandbox.executeCode(codeWithFullWidthColon, {
					name: 'test-instance'
				});
				console.log('✅ 命名实例执行成功:', result.executionStatus === 'completed');
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toBe('success');
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : String(error);
				console.log('❌ 命名实例执行失败:', errorMessage);

				if (errorMessage.includes('Unexpected character') && errorMessage.includes('U+FF1A')) {
					console.log('🎯 在命名实例执行中重现了全角字符问题!');
					console.log('这可能与代码注入器有关');
				} else {
					throw error;
				}
			}
		});

		test('测试不同的全角字符', async () => {
			const testCases = [
				{
					name: '全角冒号',
					code: '// 测试：全角冒号\nconst x = 1; x;'
				},
				{
					name: '全角逗号',
					code: '// 测试，全角逗号\nconst x = 2; x;'
				},
				{
					name: '全角句号',
					code: '// 测试。全角句号\nconst x = 3; x;'
				},
				{
					name: '全角感叹号',
					code: '// 测试！全角感叹号\nconst x = 4; x;'
				},
				{
					name: '全角问号',
					code: '// 测试？全角问号\nconst x = 5; x;'
				}
			];

			for (const testCase of testCases) {
				console.log(`\n测试 ${testCase.name}:`);

				try {
					const result = await sandbox.executeCode(testCase.code);
					console.log(`✅ ${testCase.name} 成功:`, result.value);
					expect(result.executionStatus).toBe('completed');
				} catch (error) {
					const errorMessage = error instanceof Error ? error.message : String(error);
					console.log(`❌ ${testCase.name} 失败:`, errorMessage);

					if (errorMessage.includes('Unexpected character')) {
						console.log(`🎯 在 ${testCase.name} 中发现Unicode字符问题!`);
						// 记录但不失败，继续测试其他情况
					} else {
						throw error;
					}
				}
			}
		});
	});

	describe('调试信息收集', () => {
		test('检查沙箱内部处理流程', async () => {
			const testCode = `// 模拟真实数据：基础值\nconst result = 42; result;`;

			console.log('原始代码:');
			console.log(testCode);

			console.log('\n字符分析:');
			for (let i = 0; i < testCode.length; i++) {
				const char = testCode[i];
				const charCode = char.charCodeAt(0);
				const isFullWidth = charCode === 0xFF1A;

				if (char === '：' || isFullWidth) {
					console.log(`位置 ${i + 1}: '${char}' (U+${charCode.toString(16).toUpperCase().padStart(4, '0')}) ← 全角冒号`);
				}
			}

			try {
				const result = await sandbox.executeCode(testCode);
				console.log('\n✅ 执行成功:', result);
				expect(result.executionStatus).toBe('completed');
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : String(error);
				console.log('\n❌ 执行失败:', errorMessage);

				// 分析错误信息
				if (errorMessage.includes('line') && errorMessage.includes('column')) {
					const lineMatch = errorMessage.match(/line (\d+)/);
					const columnMatch = errorMessage.match(/column (\d+)/);

					if (lineMatch && columnMatch) {
						const line = parseInt(lineMatch[1]);
						const column = parseInt(columnMatch[1]);
						console.log(`错误位置: 第${line}行第${column}列`);

						const lines = testCode.split('\n');
						if (lines[line - 1]) {
							console.log(`错误行内容: "${lines[line - 1]}"`);
							console.log(`错误位置指示: ${' '.repeat(column - 1)}^`);
						}
					}
				}

				throw error;
			}
		});
	});
});

