/**
 * 用户原始代码最终验证测试
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('用户原始代码最终验证', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	it('应该能够完美运行用户的完整原始代码', async () => {
		const userOriginalCode = `
// 测试变量声明和作用域
const globalVar = '全局变量';
let localVar = '局部变量';
var oldStyleVar = '旧式变量';

console.log('变量声明测试:');
console.log('const globalVar:', globalVar);
console.log('let localVar:', localVar);
console.log('var oldStyleVar:', oldStyleVar);

// 测试块级作用域
{
    let blockScoped = '块级作用域变量';
    const blockConst = '块级常量';
    console.log('块内访问:', blockScoped, blockConst);
}

// 测试函数定义和调用
function traditionalFunction(name) {
    return \`传统函数: Hello, \${name}!\`;
}

const arrowFunction = (a, b) => {
    console.log(\`箭头函数: \${a} + \${b} = \${a + b}\`);
    return a + b;
};

// 测试函数表达式
const functionExpression = function(x) {
    return x * x;
};

// 测试闭包
function createCounter() {
    let count = 0;
    return function() {
        count++;
        return count;
    };
}

function createMultiplier(factor) {
    return function(number) {
        return number * factor;
    };
}

// 测试高阶函数
function applyOperation(a, b, operation) {
    return operation(a, b);
}

const add = (x, y) => x + y;
const multiply = (x, y) => x * y;

// 执行测试
console.log('\\n函数调用测试:');
console.log(traditionalFunction('沙箱'));
console.log('计算结果:', arrowFunction(10, 20));
console.log('平方计算:', functionExpression(5));

console.log('\\n闭包测试:');
const counter = createCounter();
console.log('计数器:', counter(), counter(), counter());

const double = createMultiplier(2);
const triple = createMultiplier(3);
console.log('翻倍:', double(5));
console.log('三倍:', triple(5));

console.log('\\n高阶函数测试:');
console.log('加法操作:', applyOperation(10, 5, add));
console.log('乘法操作:', applyOperation(10, 5, multiply));

// 测试解构赋值
const array = [1, 2, 3, 4, 5];
const [first, second, ...rest] = array;
console.log('\\n数组解构:');
console.log('第一个:', first);
console.log('第二个:', second);
console.log('剩余:', rest);

const obj = { name: '李四', age: 30, city: '上海' };
const { name, age, city } = obj;
console.log('\\n对象解构:');
console.log('姓名:', name);
console.log('年龄:', age);
console.log('城市:', city);

// 测试模板字符串
const template = \`
姓名: \${name}
年龄: \${age}
城市: \${city}
计算: \${2 + 3} = 5
\`;
console.log('\\n模板字符串:', template);

console.log('🎉 变量和函数测试完成！');
		`;

		const result = await sandbox.executeCode(userOriginalCode);

		// 验证执行成功
		expect(result.executionStatus).toBe('completed');

		// 验证没有错误
		expect(result.error).toBeUndefined();

		// 验证执行时间合理（小于1秒）
		if (result.executionDuration !== undefined) {
			expect(result.executionDuration).toBeLessThan(1000);
		}

		console.log('✅ 用户原始代码执行成功！');
		if (result.executionDuration !== undefined) {
			console.log(`⏱️ 执行时间: ${result.executionDuration.toFixed(2)}ms`);
		}
		console.log('🎯 所有语法特性都正常工作！');
	});

	it('应该支持用户代码中的所有关键语法特性', async () => {
		// 分别测试每个关键特性
		const features = [
			{
				name: '变量声明',
				code: `
					const globalVar = '全局变量';
					let localVar = '局部变量';
					var oldStyleVar = '旧式变量';
					return [globalVar, localVar, oldStyleVar];
				`
			},
			{
				name: '块级作用域',
				code: `
					{
						let blockScoped = '块级作用域变量';
						const blockConst = '块级常量';
					}
					return '块级作用域测试完成';
				`
			},
			{
				name: '箭头函数',
				code: `
					const arrowFunction = (a, b) => a + b;
					return arrowFunction(10, 20);
				`
			},
			{
				name: '函数表达式',
				code: `
					const functionExpression = function(x) {
						return x * x;
					};
					return functionExpression(5);
				`
			},
			{
				name: '数组解构',
				code: `
					const array = [1, 2, 3, 4, 5];
					const [first, second, ...rest] = array;
					return { first, second, restLength: rest.length };
				`
			},
			{
				name: '对象解构',
				code: `
					const obj = { name: '李四', age: 30, city: '上海' };
					const { name, age, city } = obj;
					return { name, age, city };
				`
			},
			{
				name: '模板字符串',
				code: `
					const name = '测试';
					const age = 25;
					const template = \`姓名: \${name}, 年龄: \${age}\`;
					return template.includes('测试') && template.includes('25');
				`
			}
		];

		for (const feature of features) {
			const result = await sandbox.executeCode(feature.code);

			if (result.executionStatus !== 'completed') {
				console.error(`❌ ${feature.name} 测试失败:`, result.error);
			}

			expect(result.executionStatus).toBe('completed');
			console.log(`✅ ${feature.name} 测试通过`);
		}

		console.log('🎉 所有关键语法特性测试完成！');
	});
});
