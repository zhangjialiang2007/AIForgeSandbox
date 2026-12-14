/**
 * 全角字符修复测试
 *
 * 测试沙箱系统对全角字符的预处理和修复功能
 */

import { ScriptSandbox } from '@/sandbox';

describe('全角字符修复测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	describe('全角字符预处理', () => {
		test('应该能够处理包含全角冒号的注释', async () => {
			const codeWithFullWidthColon = `
// 模拟真实数据：基础值 + 趋势 + 随机波动
const result = 42;
return result;`;

			console.log('测试全角冒号注释:');
			console.log(`原始代码: ${JSON.stringify(codeWithFullWidthColon)}`);

			const result = await sandbox.executeCode(codeWithFullWidthColon);

			console.log('执行结果:', result);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
		});

		test('应该能够处理各种全角标点符号', async () => {
			const testCases = [
				{
					name: '全角冒号',
					code: '// 测试：全角冒号\nconst x = 1; return x;',
					expected: 1
				},
				{
					name: '全角逗号',
					code: '// 测试，全角逗号\nconst x = 2; return x;',
					expected: 2
				},
				{
					name: '全角句号',
					code: '// 测试。全角句号\nconst x = 3; return x;',
					expected: 3
				},
				{
					name: '全角感叹号',
					code: '// 测试！全角感叹号\nconst x = 4; return x;',
					expected: 4
				},
				{
					name: '全角问号',
					code: '// 测试？全角问号\nconst x = 5; return x;',
					expected: 5
				},
				{
					name: '全角分号',
					code: '// 测试；全角分号\nconst x = 6; return x;',
					expected: 6
				},
				{
					name: '全角括号',
					code: '// 测试（全角括号）\nconst x = 7; return x;',
					expected: 7
				}
			];

			for (const testCase of testCases) {
				console.log(`\n测试 ${testCase.name}:`);
				console.log(`代码: ${JSON.stringify(testCase.code)}`);

				const result = await sandbox.executeCode(testCase.code);

				console.log(`结果: success=${result.executionStatus === 'completed'}, result=${result.value}`);
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toBe(testCase.expected);
			}
		});

		test('应该能够处理用户报告的realtime-monitor.js代码', async () => {
			const realtimeMonitorCode = `
class RealTimeDataGenerator {
    constructor() {
        this.baseValue = 100;
        this.trend = 0.1;
        this.volatility = 5;
    }

    generateDataPoint() {
        // 模拟真实数据：基础值 + 趋势 + 随机波动
        const randomFactor = (Math.random() - 0.5) * this.volatility;
        const trendFactor = this.trend * 0; // 简化计算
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

			console.log('\n测试用户报告的realtime-monitor.js代码:');
			console.log('代码长度:', realtimeMonitorCode.length);

			const result = await sandbox.executeCode(realtimeMonitorCode);

			console.log('执行结果:', {
				success: result.executionStatus === 'completed',
				hasResult: !!result.value,
				resultType: typeof result.value,
				error: result.error
			});

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBeDefined();
			expect(typeof result.value).toBe('object');

			// 验证返回的对象结构
			if (result.value && typeof result.value === 'object') {
				const dataPoint = result.value as any;
				expect(dataPoint).toHaveProperty('timestamp');
				expect(dataPoint).toHaveProperty('value');
				expect(dataPoint).toHaveProperty('trend');
				expect(dataPoint).toHaveProperty('volatility');
			}
		});

		test('应该能够处理复杂的混合全角字符代码', async () => {
			const complexCode = `
// 复杂测试：包含多种全角字符
class TestClass {
    constructor() {
        // 初始化：设置默认值
        this.value = 0;
    }
    
    // 方法一：计算结果
    calculate() {
        // 步骤一：基础计算
        let result = this.value + 10;
        
        // 步骤二：应用修正
        result = result * 2;
        
        // 步骤三：返回结果
        return result;
    }
    
    // 方法二：设置值
    setValue(newValue) {
        // 验证：检查输入
        if (typeof newValue !== 'number') {
            throw new Error('输入必须是数字！');
        }
        
        // 设置：更新值
        this.value = newValue;
        
        // 返回：确认设置
        return true;
    }
}

// 使用示例：创建实例并测试
const instance = new TestClass();
instance.setValue(5);
const result = instance.calculate();
return result;`;

			console.log('\n测试复杂的混合全角字符代码:');
			console.log('代码行数:', complexCode.split('\n').length);

			const result = await sandbox.executeCode(complexCode);

			console.log('执行结果:', result);
			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(30); // (5 + 10) * 2 = 30
		});
	});

	describe('边界情况测试', () => {
		test('应该能够处理只有全角字符注释的代码', async () => {
			const onlyCommentsCode = `
// 这是一个测试：包含全角冒号
// 另一个注释，包含全角逗号
// 最后一个注释。包含全角句号
return 42;`;

			const result = await sandbox.executeCode(onlyCommentsCode);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe(42);
		});

		test('应该能够处理字符串中的全角字符（不应被替换）', async () => {
			const stringWithFullWidth = `
// 注释中的全角冒号：应该被替换
const message = "字符串中的全角冒号：不应该被替换";
return message;`;

			const result = await sandbox.executeCode(stringWithFullWidth);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toBe('字符串中的全角冒号：不应该被替换');
		});

		test('应该能够处理空代码和只有注释的代码', async () => {
			const testCases = [
				{
					name: '空代码',
					code: ''
				},
				{
					name: '只有全角注释',
					code: '// 这是一个注释：包含全角字符'
				},
				{
					name: '多行全角注释',
					code: `// 第一行：全角冒号
// 第二行，全角逗号
// 第三行。全角句号`
				}
			];

			for (const testCase of testCases) {
				console.log(`\n测试 ${testCase.name}:`);

				const result = await sandbox.executeCode(testCase.code);

				console.log(`结果: success=${result.executionStatus === 'completed'}`);
				expect(result.executionStatus).toBe('completed');
				// 空代码或只有注释的代码应该返回undefined
				expect(result.value).toBeUndefined();
			}
		});
	});
});

