/**
 * 调试函数表达式问题
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('函数表达式问题调试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	it('测试函数表达式', async () => {
		const result = await sandbox.executeCode(`
			const functionExpression = function(x) {
				return x * x;
			};
			return functionExpression(5);
		`);

		console.log('函数表达式测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
		expect(result.executionStatus).toBe('completed');
	});

	it('测试闭包函数', async () => {
		const result = await sandbox.executeCode(`
			function createCounter() {
				let count = 0;
				return function() {
					count++;
					return count;
				};
			}
			const counter = createCounter();
			counter()
		`);

		console.log('闭包函数测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
		expect(result.executionStatus).toBe('completed');
	});

	it('测试用户代码的前半部分', async () => {
		const result = await sandbox.executeCode(`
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

			'completed'
		`);

		console.log('用户代码前半部分测试结果:', result);
		if (result.executionStatus !== 'completed') {
			console.log('错误:', result.error);
		}
		expect(result.executionStatus).toBe('completed');
	});
});
