/**
 * 调试当前沙箱语法支持问题
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('沙箱语法支持问题调试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	it('测试块级作用域', async () => {
		const result = await sandbox.executeCode(`
			{
				let blockScoped = '块级作用域变量';
				const blockConst = '块级常量';
				console.log('块内访问:', blockScoped, blockConst);
			}
			return 'completed';
		`);

		console.log('块级作用域测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});

	it('测试数组解构赋值', async () => {
		const result = await sandbox.executeCode(`
			const array = [1, 2, 3, 4, 5];
			const [first, second] = array;
			return first + second;
		`);

		console.log('数组解构测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});

	it('测试对象解构赋值', async () => {
		const result = await sandbox.executeCode(`
			const obj = { name: '李四', age: 30, city: '上海' };
			const { name, age } = obj;
			return name + ' is ' + age + ' years old';
		`);

		console.log('对象解构测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});

	it('测试剩余参数', async () => {
		const result = await sandbox.executeCode(`
			const array = [1, 2, 3, 4, 5];
			const [first, second, ...rest] = array;
			return rest.length;
		`);

		console.log('剩余参数测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});

	it('测试多行模板字符串', async () => {
		const result = await sandbox.executeCode(`
			const name = '李四';
			const age = 30;
			const template = \`
姓名: \${name}
年龄: \${age}
计算: \${2 + 3} = 5
\`;
			template.length > 0
		`);

		console.log('多行模板字符串测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});

	it('测试用户的完整代码', async () => {
		const userCode = `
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

		const result = await sandbox.executeCode(userCode);
		console.log('用户完整代码测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
	});
});
