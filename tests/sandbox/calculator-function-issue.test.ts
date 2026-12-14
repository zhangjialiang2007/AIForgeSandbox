/**
 * 计算器函数问题重现测试
 * 用于重现和修复用户报告的计算器函数在sandbox中执行失败的问题
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('计算器函数问题重现', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	it('应该能够执行用户提供的计算器函数', async () => {
		const calculatorCode = `
function simpleCalculator(num1, num2, operator) {
    if (typeof num1 !== 'number' || typeof num2 !== 'number') {
        throw new Error('两个参数必须都是数字');
    }

    if (operator !== '+' && operator !== '-' && operator !== '*' && operator !== '/') {
        throw new Error('运算符必须是 +, -, * 或 /');
    }

    let result;
    switch (operator) {
        case '+': result = num1 + num2; break;
        case '-': result = num1 - num2; break;
        case '*': result = num1 * num2; break;
        case '/':
            if (num2 === 0) { throw new Error('除数不能为0'); }
            result = num1 / num2;
            break;

        default: throw new Error('无效的运算符');
    }

    return result;
}

// 测试函数调用
return simpleCalculator(10, 5, '+');
		`;

		console.log('开始执行计算器函数测试...');
		const result = await sandbox.executeCode(calculatorCode);

		console.log('计算器函数测试结果:', {
			executionStatus: result.executionStatus,
			value: result.value,
			error: result.error,
			executionDuration: result.executionDuration
		});

		// 期望执行成功并返回正确结果
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(15);
		expect(result.error).toBeUndefined();
	});

	it('应该能够执行计算器函数的各种运算', async () => {
		const calculatorCode = `
function simpleCalculator(num1, num2, operator) {
    if (typeof num1 !== 'number' || typeof num2 !== 'number') {
        throw new Error('两个参数必须都是数字');
    }

    if (operator !== '+' && operator !== '-' && operator !== '*' && operator !== '/') {
        throw new Error('运算符必须是 +, -, * 或 /');
    }

    let result;
    switch (operator) {
        case '+': result = num1 + num2; break;
        case '-': result = num1 - num2; break;
        case '*': result = num1 * num2; break;
        case '/':
            if (num2 === 0) { throw new Error('除数不能为0'); }
            result = num1 / num2;
            break;

        default: throw new Error('无效的运算符');
    }

    return result;
}

// 测试多种运算
const results = [];
results.push(simpleCalculator(10, 5, '+'));  // 15
results.push(simpleCalculator(10, 5, '-'));  // 5
results.push(simpleCalculator(10, 5, '*'));  // 50
results.push(simpleCalculator(10, 5, '/'));  // 2

return results;
		`;

		console.log('开始执行计算器函数多运算测试...');
		const result = await sandbox.executeCode(calculatorCode);

		console.log('计算器函数多运算测试结果:', {
			executionStatus: result.executionStatus,
			value: result.value,
			error: result.error
		});

		// 期望执行成功并返回正确结果
		expect(result.executionStatus).toBe('completed');
		expect(Array.isArray(result.value)).toBe(true);
		expect(result.value).toEqual([15, 5, 50, 2]);
		expect(result.error).toBeUndefined();
	});

	it('应该能够正确处理计算器函数的错误情况', async () => {
		const calculatorCode = `
function simpleCalculator(num1, num2, operator) {
    if (typeof num1 !== 'number' || typeof num2 !== 'number') {
        throw new Error('两个参数必须都是数字');
    }

    if (operator !== '+' && operator !== '-' && operator !== '*' && operator !== '/') {
        throw new Error('运算符必须是 +, -, * 或 /');
    }

    let result;
    switch (operator) {
        case '+': result = num1 + num2; break;
        case '-': result = num1 - num2; break;
        case '*': result = num1 * num2; break;
        case '/':
            if (num2 === 0) { throw new Error('除数不能为0'); }
            result = num1 / num2;
            break;

        default: throw new Error('无效的运算符');
    }

    return result;
}

// 测试除零错误
try {
    simpleCalculator(10, 0, '/');
    return 'should not reach here';
} catch (error) {
    return error.message;
}
		`;

		console.log('开始执行计算器函数错误处理测试...');
		const result = await sandbox.executeCode(calculatorCode);

		console.log('计算器函数错误处理测试结果:', {
			executionStatus: result.executionStatus,
			value: result.value,
			error: result.error
		});

		// 期望执行成功并正确捕获错误
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe('除数不能为0');
		expect(result.error).toBeUndefined();
	});
});
