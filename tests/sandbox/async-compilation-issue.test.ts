/**
 * async 关键字编译问题测试
 * 
 * 测试场景：
 * - 重现用户报告的 async 关键字没有加入到 compile 编译过程中导致编译报错的问题
 * - 验证 setTimeout 中的 async 函数能够正确编译和执行
 * - 验证顶层 await 表达式的编译和执行
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { CodeCompiler } from '@/sandbox/code-compiler';
import { JsParser, JsLexer } from 'ai-forge-parser';
import { InstanceInvoker } from '@/instance-invoker';

describe('async 关键字编译问题测试', () => {
	let sandbox: ScriptSandbox;
	let compiler: CodeCompiler;
	let parser: JsParser;
	let lexer: JsLexer;

	beforeEach(() => {
		sandbox = createSandbox({
			customSecurityRules: []
		});
		compiler = new CodeCompiler();
		parser = new JsParser();
		lexer = new JsLexer();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('重现用户报告的问题', () => {
		it('应该正确编译包含 setTimeout 中 async 函数的代码', async () => {
			// 用户报告的问题代码
			const problematicCode = `
await MySceneBridge.showBladePullOut('A01r2');
setTimeout(async () => {
  await MySceneBridge.showBladeNodeLevel('A01r2');
}, 3000);
			`;

			// 解析代码
			lexer.setInput(problematicCode);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 编译检查
			const compileResult = compiler.compile(ast, new Map(), { strictMode: false });

			// 验证编译结果 - 由于没有注册实例，编译会失败，这是预期的
			expect(compileResult.success).toBe(false);
			if (!compileResult.success) {
				console.log('编译错误详情:', compileResult.errors);
				// 应该包含未定义变量或方法未找到的错误
				const hasExpectedError = compileResult.errors.some(error =>
					error.code === 'METHOD_NOT_FOUND' ||
					error.code === 'UNDEFINED_VARIABLE' ||
					error.identifier.includes('MySceneBridge') ||
					error.identifier.includes('showBladePullOut') ||
					error.identifier.includes('showBladeNodeLevel')
				);
				expect(hasExpectedError).toBe(true);
			}
		});

		it('应该正确编译和执行包含 setTimeout 中 async 函数的代码', async () => {
			// 模拟 MySceneBridge 对象
			const mockMySceneBridge = {
				showBladePullOut: jest.fn().mockResolvedValue('success'),
				showBladeNodeLevel: jest.fn().mockResolvedValue('success')
			};

			// 创建 InstanceInvoker 并注册模拟对象
			const mySceneBridgeInvoker = new InstanceInvoker();
			mySceneBridgeInvoker.setInstance(mockMySceneBridge);

			// 添加方法描述
			mySceneBridgeInvoker.updateClassDescription(`
				/**
				 * 显示刀片拉出动画
				 * @param {string} bladeId - 刀片ID
				 * @returns {Promise<string>} 操作结果
				 */
				showBladePullOut(bladeId) {}

				/**
				 * 显示刀片节点级别
				 * @param {string} bladeId - 刀片ID
				 * @returns {Promise<string>} 操作结果
				 */
				showBladeNodeLevel(bladeId) {}
			`);

			sandbox.registerInstance('MySceneBridge', mySceneBridgeInvoker);

			const codeWithAsyncInTimeout = `
await MySceneBridge.showBladePullOut('A01r2');
setTimeout(async () => {
  await MySceneBridge.showBladeNodeLevel('A01r2');
}, 100); // 使用较短的延时以便测试
return 'completed';
			`;

			// 执行代码
			const result = await sandbox.executeCode(codeWithAsyncInTimeout, {
				timeout: 5000,
				name: 'async-timeout-test'
			});

			// 验证执行结果
			expect(result.error).toBeUndefined();
			expect(result.value).toBe('completed');
			expect(mockMySceneBridge.showBladePullOut).toHaveBeenCalledWith('A01r2');

			// 等待 setTimeout 执行
			await new Promise(resolve => setTimeout(resolve, 200));
			expect(mockMySceneBridge.showBladeNodeLevel).toHaveBeenCalledWith('A01r2');
		});

		it('应该正确编译包含多个顶层 await 的代码', async () => {
			const codeWithMultipleAwaits = `
await MySceneBridge.switchToMenu('网络管理');
await MySceneBridge.showSwitchPullOut('A06交换机1');
await MySceneBridge.showSwitchPortInfo('01');
			`;

			// 解析代码
			lexer.setInput(codeWithMultipleAwaits);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 编译检查
			const compileResult = compiler.compile(ast, new Map(), { strictMode: false });

			// 验证编译结果 - 由于没有注册实例，编译会失败，这是预期的
			expect(compileResult.success).toBe(false);
			if (!compileResult.success) {
				// 应该包含未定义变量或方法未找到的错误
				const hasExpectedError = compileResult.errors.some(error =>
					error.code === 'METHOD_NOT_FOUND' ||
					error.code === 'UNDEFINED_VARIABLE' ||
					error.identifier.includes('MySceneBridge') ||
					error.identifier.includes('switchToMenu') ||
					error.identifier.includes('showSwitchPullOut') ||
					error.identifier.includes('showSwitchPortInfo')
				);
				expect(hasExpectedError).toBe(true);
			}
		});

		it('应该正确编译和执行包含多个顶层 await 的代码', async () => {
			// 模拟 MySceneBridge 对象
			const mockMySceneBridge = {
				switchToMenu: jest.fn().mockResolvedValue('success'),
				showSwitchPullOut: jest.fn().mockResolvedValue('success'),
				showSwitchPortInfo: jest.fn().mockResolvedValue('success')
			};

			// 创建 InstanceInvoker 并注册模拟对象
			const mySceneBridgeInvoker = new InstanceInvoker();
			mySceneBridgeInvoker.setInstance(mockMySceneBridge);

			// 添加方法描述
			mySceneBridgeInvoker.updateClassDescription(`
				/**
				 * 切换到菜单
				 * @param {string} menuName - 菜单名称
				 * @returns {Promise<string>} 操作结果
				 */
				switchToMenu(menuName) {}

				/**
				 * 显示交换机拉出动画
				 * @param {string} switchId - 交换机ID
				 * @returns {Promise<string>} 操作结果
				 */
				showSwitchPullOut(switchId) {}

				/**
				 * 显示交换机端口信息
				 * @param {string} portId - 端口ID
				 * @returns {Promise<string>} 操作结果
				 */
				showSwitchPortInfo(portId) {}
			`);

			sandbox.registerInstance('MySceneBridge', mySceneBridgeInvoker);

			const codeWithMultipleAwaits = `
await MySceneBridge.switchToMenu('网络管理');
await MySceneBridge.showSwitchPullOut('A06交换机1');
await MySceneBridge.showSwitchPortInfo('01');
return 'all operations completed';
			`;

			// 执行代码
			const result = await sandbox.executeCode(codeWithMultipleAwaits, {
				timeout: 5000,
				name: 'multiple-awaits-test'
			});

			// 验证执行结果
			expect(result.error).toBeUndefined();
			expect(result.value).toBe('all operations completed');
			expect(mockMySceneBridge.switchToMenu).toHaveBeenCalledWith('网络管理');
			expect(mockMySceneBridge.showSwitchPullOut).toHaveBeenCalledWith('A06交换机1');
			expect(mockMySceneBridge.showSwitchPortInfo).toHaveBeenCalledWith('01');
		});

		it('应该正确编译包含嵌套 async 函数的代码', async () => {
			const codeWithNestedAsync = `
async function outerFunction() {
  await MySceneBridge.showBladePullOut('A01r2');
  
  const innerFunction = async () => {
    await MySceneBridge.showBladeNodeLevel('A01r2');
  };
  
  await innerFunction();
  return 'nested async completed';
}

await outerFunction();
			`;

			// 解析代码
			lexer.setInput(codeWithNestedAsync);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 编译检查
			const compileResult = compiler.compile(ast, new Map(), { strictMode: false });

			// 验证编译结果 - 由于没有注册实例，编译会失败，这是预期的
			expect(compileResult.success).toBe(false);
			if (!compileResult.success) {
				// 应该包含未定义变量或方法未找到的错误
				const hasExpectedError = compileResult.errors.some(error =>
					error.code === 'METHOD_NOT_FOUND' ||
					error.code === 'UNDEFINED_VARIABLE' ||
					error.identifier.includes('MySceneBridge') ||
					error.identifier.includes('showBladePullOut') ||
					error.identifier.includes('showBladeNodeLevel')
				);
				expect(hasExpectedError).toBe(true);
			}
		});

		it('应该正确编译和执行包含嵌套 async 函数的代码', async () => {
			// 模拟 MySceneBridge 对象
			const mockMySceneBridge = {
				showBladePullOut: jest.fn().mockResolvedValue('success'),
				showBladeNodeLevel: jest.fn().mockResolvedValue('success')
			};

			// 创建 InstanceInvoker 并注册模拟对象
			const mySceneBridgeInvoker = new InstanceInvoker();
			mySceneBridgeInvoker.setInstance(mockMySceneBridge);

			// 添加方法描述
			mySceneBridgeInvoker.updateClassDescription(`
				/**
				 * 显示刀片拉出动画
				 * @param {string} bladeId - 刀片ID
				 * @returns {Promise<string>} 操作结果
				 */
				showBladePullOut(bladeId) {}

				/**
				 * 显示刀片节点级别
				 * @param {string} bladeId - 刀片ID
				 * @returns {Promise<string>} 操作结果
				 */
				showBladeNodeLevel(bladeId) {}
			`);

			sandbox.registerInstance('MySceneBridge', mySceneBridgeInvoker);

			const codeWithNestedAsync = `
async function outerFunction() {
  await MySceneBridge.showBladePullOut('A01r2');
  
  const innerFunction = async () => {
    await MySceneBridge.showBladeNodeLevel('A01r2');
  };
  
  await innerFunction();
  return 'nested async completed';
}

const result = await outerFunction();
return result;
			`;

			// 执行代码
			const result = await sandbox.executeCode(codeWithNestedAsync, {
				timeout: 5000,
				name: 'nested-async-test'
			});

			// 验证执行结果
			expect(result.error).toBeUndefined();
			expect(result.value).toBe('nested async completed');
			expect(mockMySceneBridge.showBladePullOut).toHaveBeenCalledWith('A01r2');
			expect(mockMySceneBridge.showBladeNodeLevel).toHaveBeenCalledWith('A01r2');
		});
	});

	describe('async 关键字检测', () => {
		it('应该正确检测 setTimeout 中的 async 函数', () => {
			const code = `
setTimeout(async () => {
  await MySceneBridge.showBladeNodeLevel('A01r2');
}, 3000);
			`;

			// 解析代码
			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 遍历 AST 查找 async 函数
			let foundAsyncFunction = false;
			const traverseAST = (node: any) => {
				if (node && typeof node === 'object') {
					if (node.type === 'ArrowFunctionExpression' && node.async === true) {
						foundAsyncFunction = true;
					}
					for (const key in node) {
						if (Array.isArray(node[key])) {
							node[key].forEach(traverseAST);
						} else if (typeof node[key] === 'object') {
							traverseAST(node[key]);
						}
					}
				}
			};

			traverseAST(ast);
			expect(foundAsyncFunction).toBe(true);
		});

		it('应该正确检测函数声明中的 async 关键字', () => {
			const code = `
async function testFunction() {
  await MySceneBridge.showBladePullOut('A01r2');
}
			`;

			// 解析代码
			lexer.setInput(code);
			const tokens = lexer.tokenize();
			const ast = parser.parse(tokens);

			// 遍历 AST 查找 async 函数
			let foundAsyncFunction = false;
			const traverseAST = (node: any) => {
				if (node && typeof node === 'object') {
					if (node.type === 'FunctionDeclaration' && node.async === true) {
						foundAsyncFunction = true;
					}
					for (const key in node) {
						if (Array.isArray(node[key])) {
							node[key].forEach(traverseAST);
						} else if (typeof node[key] === 'object') {
							traverseAST(node[key]);
						}
					}
				}
			};

			traverseAST(ast);
			expect(foundAsyncFunction).toBe(true);
		});
	});
});
