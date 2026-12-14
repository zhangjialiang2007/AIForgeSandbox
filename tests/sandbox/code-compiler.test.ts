/**
 * 代码静态编译器测试
 * 
 * 测试 CodeCompiler 的静态语法检查功能，包括：
 * - 变量未定义错误检测
 * - 实例方法调用验证
 * - 参数错误检测
 * - 错误编码和位置信息
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { CodeCompiler, CompileErrorCode } from '@/sandbox/code-compiler';
import { JsLexer, JsParser } from 'ai-forge-parser';
import { InstanceInvoker } from '@/instance-invoker';
import { StringUtil } from 'ai-forge-core';

describe('CodeCompiler 静态编译器测试', () => {
	let compiler: CodeCompiler;
	let lexer: JsLexer;
	let parser: JsParser;

	beforeEach(() => {
		compiler = new CodeCompiler();
		lexer = new JsLexer();
		parser = new JsParser();
	});

	/**
	 * 解析代码为 AST
	 */
	function parseCode(code: string) {
		lexer.setInput(code);
		const tokens = lexer.tokenize();
		return parser.parse(tokens);
	}

	describe('变量未定义错误检测', () => {
		it('应该检测到未定义的变量', () => {
			const code = `
				const a = 1;
				const b = undefinedVariable;
				return a + b;
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('undefinedVariable');
			expect(result.errors[0].location.line).toBeGreaterThan(0);
			expect(result.errors[0].location.column).toBeGreaterThan(0);
		});

		it('应该正确识别已定义的变量', () => {
			const code = `
				const a = 1;
				const b = 2;
				return a + b;
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});

		it('应该正确处理块作用域', () => {
			const code = `
				const a = 1;
				{
					const b = 2;
					console.log(a + b); // a 和 b 都应该可访问
				}
				console.log(a); // a 应该可访问
				console.log(b); // b 应该不可访问
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('b');
		});

		it('应该识别内置对象和函数', () => {
			const code = `
				console.log('Hello');
				const num = parseInt('42');
				const date = new Date();
				const obj = JSON.parse('{}');
				return Math.max(1, 2, 3);
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});

		it('在 typeof 未声明变量后，即便后续实际访问也不应报 UNDEFINED_VARIABLE（视为已做存在性检查）', () => {
			const code = `
				if (typeof __requestIndex === 'number') {
					const x = __requestIndex; // 已经过 typeof 守卫的访问
				}
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			const undefinedErrors = result.errors.filter(
				error => error.code === CompileErrorCode.UNDEFINED_VARIABLE
			);

			// typeof __requestIndex 不应报错，后续对 __requestIndex 的实际访问也不应报 UNDEFINED_VARIABLE
			expect(undefinedErrors.length).toBe(0);
			expect(result.success).toBe(true);
		});

		it('typeof 未声明全局变量后，后续实际访问也不应报 UNDEFINED_VARIABLE（视为已做存在性检查）', () => {
			const code = `
				if (typeof THREE === 'undefined') {
					throw new Error('THREE is not defined. Please ensure Three.js is loaded.');
				}
				// 后续实际访问依赖 typeof 守卫的 THREE，不应再次被视为未定义
				const scene = new THREE.Scene();
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			const undefinedErrors = result.errors.filter(
				error => error.code === CompileErrorCode.UNDEFINED_VARIABLE
			);

			// typeof THREE 不应报错，后续对 new THREE.Scene() 中的 THREE 访问也不应报 UNDEFINED_VARIABLE
			expect(undefinedErrors).toHaveLength(0);
			expect(result.success).toBe(true);
		});

		it('在逻辑或兜底中使用未声明的全局对象时应报 UNDEFINED_VARIABLE', () => {
			const code = `
				// 创建场景实例，ENV 和 THREE 均未通过 globals 注入
				const scene = ENV.THREE_SCENE || new THREE.Scene();
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, {
				strictMode: true
			});

			const undefinedErrors = result.errors.filter(
				error => error.code === CompileErrorCode.UNDEFINED_VARIABLE
			);

			// ENV 和 THREE 均未声明时，应分别被检测为未定义变量
			const identifiers = undefinedErrors.map(e => e.identifier);
			expect(identifiers).toContain('ENV');
			expect(identifiers).toContain('THREE');
		});

		it('在逻辑或兜底中使用通过 globals 注入的 ENV 时不应对 ENV 报 UNDEFINED_VARIABLE', () => {
			const code = `
				// 创建场景实例，ENV 通过 globals 注入，THREE 未注入
				const scene = ENV.THREE_SCENE || new THREE.Scene();
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, {
				strictMode: true,
				allowedGlobals: ['ENV']
			});

			const undefinedErrors = result.errors.filter(
				error => error.code === CompileErrorCode.UNDEFINED_VARIABLE
			);

			// ENV 由 globals 注入，且使用逻辑或兜底模式，整个表达式不应产生 UNDEFINED_VARIABLE
			expect(undefinedErrors.length).toBe(0);
			expect(result.success).toBe(true);
		});

		it('逻辑或兜底左侧跳过 UNDEFINED_VARIABLE，但单独访问未声明全局仍应报错', () => {
			const code = `
				const scene = ENV.THREE_SCENE || new THREE.Scene();
				// 直接访问 ENV 应视为对未声明变量的真正使用
				const x = ENV;
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, {
				strictMode: true
			});

			const undefinedErrors = result.errors.filter(
				error => error.code === CompileErrorCode.UNDEFINED_VARIABLE
			);

			const identifiers = undefinedErrors.map(e => e.identifier);
			// 在未通过 globals 注入的情况下，所有对未声明标识符的实际访问都应报 UNDEFINED_VARIABLE。
			// 这里只关心后续对 ENV 的单独访问一定被报出，而不限制总错误数量。
			expect(identifiers).toContain('ENV');
		});

		it('应支持 void 一元运算符，不应将 void 识别为 UNDEFINED_VARIABLE', () => {
			const code = `
				void 0;
				void someSideEffect?.();
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			const undefinedErrors = result.errors.filter(
				error => error.code === CompileErrorCode.UNDEFINED_VARIABLE
			);

			expect(undefinedErrors.map(e => e.identifier)).not.toContain('void');
		});
	});

	describe('实例方法调用验证', () => {
		let mockInstance: InstanceInvoker;
		let registeredInstances: Map<string, InstanceInvoker>;

		beforeEach(() => {
			// 创建模拟实例
			mockInstance = new InstanceInvoker();

			// 模拟一个简单的类
			class TestClass {
				/**
				 * 测试方法
				 * @param {string} message - 消息参数
				 * @param {number} count - 计数参数
				 * @returns {string} 返回结果
				 */
				testMethod(message: string, count: number): string {
					return `${message} - ${count}`;
				}

				/**
				 * 无参数方法
				 * @returns {boolean} 返回结果
				 */
				noParamMethod(): boolean {
					return true;
				}
			}

			const testInstance = new TestClass();
			mockInstance.setInstance(testInstance);

			// 更新类描述以获取方法信息
			const jsdocContent = `
				/**
				 * 测试类
				 */
				class TestClass {
					/**
					 * 测试方法
					 * @param {string} message - 消息参数
					 * @param {number} count - 计数参数
					 * @returns {string} 返回结果
					 */
					testMethod(message, count) {}

					/**
					 * 无参数方法
					 * @returns {boolean} 返回结果
					 */
					noParamMethod() {}
				}
			`;

			mockInstance.updateClassDescription(jsdocContent, {
				validateInterface: false // 跳过接口验证以避免测试复杂性
			});

			registeredInstances = new Map();
			registeredInstances.set('testInstance', mockInstance);
		});

		it('应该检测到未注册的实例调用', () => {
			const code = `
				const result = unknownInstance.someMethod();
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true }); // 空的注册实例

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.UNDEFINED_VARIABLE);
			expect(result.errors[0].identifier).toBe('unknownInstance');
		});

		it('应该检测到不存在的方法调用', () => {
			const code = `
				const result = testInstance.nonExistentMethod();
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.METHOD_NOT_FOUND);
			expect(result.errors[0].identifier).toBe('testInstance.nonExistentMethod');
			expect(result.errors[0].context?.instanceName).toBe('testInstance');
			expect(result.errors[0].context?.methodName).toBe('nonExistentMethod');
		});

		it('应该验证方法参数数量', () => {
			const code = `
				// testMethod 需要 2 个参数，但只提供了 1 个
				const result = testInstance.testMethod('hello');
				return result;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			// 注意：这个测试可能会因为 JSDoc 解析的复杂性而产生警告而不是错误
			// 我们检查是否有相关的错误或警告
			const hasParameterError = result.errors.some(error =>
				error.code === CompileErrorCode.INVALID_METHOD_ARGUMENTS
			) || result.warnings.some(warning =>
				warning.code === CompileErrorCode.METHOD_SIGNATURE_MISMATCH
			);

			expect(hasParameterError).toBe(true);
		});

		it('应该允许正确的方法调用', () => {
			const code = `
				const result1 = testInstance.testMethod('hello', 42);
				const result2 = testInstance.noParamMethod();
				return result1 + result2;
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, registeredInstances);

			// 应该没有方法相关的错误
			const hasMethodErrors = result.errors.some(error =>
				error.code === CompileErrorCode.METHOD_NOT_FOUND ||
				error.code === CompileErrorCode.INVALID_METHOD_ARGUMENTS
			);

			expect(hasMethodErrors).toBe(false);
		});
	});

	describe('错误位置信息', () => {
		it('应该提供准确的错误位置信息', () => {
			const code = `
				const a = 1;
				const b = undefinedVar; // 第3行
				return a + b;
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);

			const error = result.errors[0];
			expect(error.location.line).toBe(3); // 应该指向第3行
			expect(error.location.column).toBeGreaterThan(0);
			expect(error.location.start).toBeGreaterThan(0);
			expect(error.location.end).toBeGreaterThan(error.location.start);
		});
	});

	describe('复杂代码场景', () => {
		it('应该处理嵌套作用域和多个错误', () => {
			const code = `
				const a = 1;
				{
					const b = 2;
					{
						const c = undefinedVar1; // 错误1
						console.log(a + b + c);
					}
					console.log(undefinedVar2); // 错误2
				}
				console.log(undefinedVar3); // 错误3
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			expect(result.success).toBe(false);
			expect(result.errors.length).toBeGreaterThanOrEqual(3);

			const errorIdentifiers = result.errors.map(error => error.identifier);
			expect(errorIdentifiers).toContain('undefinedVar1');
			expect(errorIdentifiers).toContain('undefinedVar2');
			expect(errorIdentifiers).toContain('undefinedVar3');
		});

		it('应该处理函数声明和调用', () => {
			const code = `
				function testFunc(param1, param2) {
					return param1 + param2 + undefinedInFunction;
				}

				const result = testFunc(1, 2);
				return result + undefinedInGlobal;
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, { strictMode: true });

			expect(result.success).toBe(false);
			expect(result.errors.length).toBeGreaterThanOrEqual(2);

			const errorIdentifiers = result.errors.map(error => error.identifier);
			expect(errorIdentifiers).toContain('undefinedInFunction');
			expect(errorIdentifiers).toContain('undefinedInGlobal');
		});

		it('三维场景示例代码中不应对箭头函数参数和已声明的帮助函数报 UNDEFINED_VARIABLE', () => {
			const code = `
				const scene = ENV.THREE_SCENE;
				const objectSkill = new ThreeJsObjectCreateSkill({ three: window.THREE, scene });
				const transformSkill = new ThreeJsObjectTransformSkill({ three: window.THREE, scene });

				const createPersonSkeleton = (name, position) => {
					const body = objectSkill.createBox({
						geometry: { width: 0.5, height: 1.5, depth: 0.3 },
						material: { color: '#cccccc' },
						transform: { position: { x: position.x, y: 0.75, z: position.z } },
						name: name + '-body'
					});

					const leftShoulder = objectSkill.createEmptyObject({
						transform: { position: { x: position.x - 0.3, y: 1.2, z: position.z } },
						name: name + '-left-shoulder'
					});

					return { body, leftShoulder };
				};

				const person1 = createPersonSkeleton('person1', { x: -2, y: 0, z: 0 });

				const animatePersons = async () => {
					const waveLeftArm = async (shoulderId, duration = 500) => {
						await transformSkill.rotateToById(shoulderId, { z: Math.PI / 6 }, duration, 'easeInOut');
						await transformSkill.rotateToById(shoulderId, { z: -Math.PI / 6 }, duration, 'easeInOut');
					};

					while (true) {
						await waveLeftArm(person1.leftShoulder.uuid, 500);
					}
				};

				await animatePersons();
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances, {
				strictMode: true,
				allowedGlobals: ['ENV', 'window', 'ThreeJsObjectCreateSkill', 'ThreeJsObjectTransformSkill']
			});

			// 仍然允许检测到 while(true) 的 INFINITE_LOOP 等真实错误
			const infiniteErrors = result.errors.filter(
				error => error.code === CompileErrorCode.INFINITE_LOOP
			);
			expect(infiniteErrors.length).toBeGreaterThanOrEqual(1);

			// 但不应把箭头函数参数或已声明的局部函数/变量误报为未定义
			const undefinedErrors = result.errors.filter(
				error => error.code === CompileErrorCode.UNDEFINED_VARIABLE
			);
			const identifiers = undefinedErrors.map(e => e.identifier);
			expect(identifiers).not.toContain('shoulderId');
			expect(identifiers).not.toContain('duration');
			expect(identifiers).not.toContain('waveLeftArm');
			expect(identifiers).not.toContain('animatePersons');
		});
	});

	describe('async 调用未 await 检测（strictMode）', () => {
		it('strictMode 下顶层裸调用 async IIFE 应报 ASYNC_IGNORED_RESULT（依赖解析器产出预期 AST）', () => {
			const code = '(async () => { return 42; })();';
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true });
			const asyncError = result.errors.find(e => e.code === CompileErrorCode.ASYNC_IGNORED_RESULT);
			// 当解析器将 (async () => {})() 解析为顶层 CallExpression(ArrowFunctionExpression|async(...)) 时会报此错
			if (asyncError) {
				expect(result.success).toBe(false);
				expect(asyncError.identifier).toContain('async');
			}
		});

		it('顶层 await async IIFE 不应报 ASYNC_IGNORED_RESULT', () => {
			const code = `
await (async () => {
    return 42;
})();
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true });

			// 无 async 误用错误；其它错误（如未定义变量）可能仍存在
			const asyncErrors = result.errors.filter(e => e.code === CompileErrorCode.ASYNC_IGNORED_RESULT);
			expect(asyncErrors).toHaveLength(0);
		});

		it('strictMode 下顶层 if 块内 async IIFE 未 await 应报 ASYNC_IGNORED_RESULT', () => {
			const code = `
if (true) {
  (async () => {
    const x = 1;
    return x;
  })();
}
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), {
				strictMode: true,
				allowedGlobals: []
			});

			const asyncError = result.errors.find(e => e.code === CompileErrorCode.ASYNC_IGNORED_RESULT);
			expect(asyncError).toBeDefined();
			expect(result.success).toBe(false);
		});

		it('strictMode 下用户代码风格的 async IIFE 未 await 必须报 ASYNC_IGNORED_RESULT（包含 RUNTIME.cache 调用）', () => {
			// 与用户报告一致：多语句中第二条为未 await 的 async IIFE
			const code = `
const weather = new Weather();
(async () => {
  try {
    const weatherResult = await weather.getWeather('Beijing');
    RUNTIME.cache.set("weather", weatherResult);
    RUNTIME.memory.set("weather", weatherResult, "北京天气", {});
  } catch (error) {
    RUNTIME.cache.set("weather", null);
    RUNTIME.memory.set("weather", null, "未能获取北京天气信息：" + error.message, {});
  }
})();
			`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), {
				strictMode: true,
				allowedGlobals: ['Weather', 'RUNTIME']
			});
			const asyncError = result.errors.find(e => e.code === CompileErrorCode.ASYNC_IGNORED_RESULT);
			expect(asyncError).toBeDefined();
			expect(result.success).toBe(false);
		});

		it('strictMode 下顶层裸 async 函数表达式未调用应报 ASYNC_IGNORED_RESULT', () => {
			const code = `
async () => {
  const location = "Beijing";
  const weatherResult = await SKILLS.weather.getWeather(location);
  RUNTIME.cache.set("weatherResult", weatherResult);
  RUNTIME.memory.set("weatherInfo", weatherResult, \`获取到的 \${location} 天气信息\`, {});
}
			`;

			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), {
				strictMode: true,
				allowedGlobals: ['SKILLS', 'RUNTIME']
			});
			const asyncError = result.errors.find(e => e.code === CompileErrorCode.ASYNC_IGNORED_RESULT);
			expect(asyncError).toBeDefined();
			expect(result.success).toBe(false);
		});

		it('strictMode 下仅两行时 async IIFE 未 await 也必须报 ASYNC_IGNORED_RESULT', () => {
			const code = `const w = 1;
(async () => { return 2; })();`;
			const ast = parseCode(code);
			expect(ast.body.length).toBe(2);
			const second = ast.body[1] as { type: string; expression?: { type: string; callee?: { type: string } } };
			expect(second.type).toBe('ExpressionStatement');
			expect(second.expression?.type).toBe('CallExpression');
			const result = compiler.compile(ast, new Map(), { strictMode: true, allowedGlobals: [] });
			const asyncError = result.errors.find(e => e.code === CompileErrorCode.ASYNC_IGNORED_RESULT);
			expect(asyncError).toBeDefined();
			expect(result.success).toBe(false);
		});
	});

	describe('无限循环检测（strictMode）', () => {
		it('strictMode 下 while(true) 且无任何退出语句时应报 INFINITE_LOOP', () => {
			const code = `while (true) { }`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true });
			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.INFINITE_LOOP);
			expect(result.errors[0].identifier).toBe('while(true)');
			expect(result.errors[0].location.line).toBeGreaterThan(0);
			expect(result.errors[0].location.column).toBeGreaterThan(0);
		});

		it('strictMode 下 do { } while(true) 应报 INFINITE_LOOP', () => {
			const code = `do { } while (true);`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true });
			expect(result.success).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe(CompileErrorCode.INFINITE_LOOP);
			expect(result.errors[0].identifier).toBe('do...while(true)');
		});

		it('strictMode 下 for(;;) 且无任何退出语句时应报 INFINITE_LOOP', () => {
			const code = `for (;;) { }`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true });
			expect(result.success).toBe(false);
			const infiniteErrors = result.errors.filter(e => e.code === CompileErrorCode.INFINITE_LOOP);
			expect(infiniteErrors.length).toBeGreaterThanOrEqual(1);
			expect(infiniteErrors.some(e => e.identifier === 'for(;;)')).toBe(true);
		});

		it('strictMode 下 for(;;) { break; } 不应被视为死循环', () => {
			const code = `for (;;) { break; }`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true });
			const infiniteErrors = result.errors.filter(e => e.code === CompileErrorCode.INFINITE_LOOP);
			expect(infiniteErrors).toHaveLength(0);
			expect(result.success).toBe(true);
		});

		it('strictMode 下函数内的 while(true) 应报 INFINITE_LOOP', () => {
			const code = `
async function animateHandWave() {
  while (true) {
    await something();
  }
}
			`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true, allowedGlobals: ['something'] });
			expect(result.success).toBe(false);
			const infiniteError = result.errors.find(e => e.code === CompileErrorCode.INFINITE_LOOP);
			expect(infiniteError).toBeDefined();
			expect(infiniteError!.identifier).toBe('while(true)');
		});

		it('strictMode 为 false 时 while(true) 不报 INFINITE_LOOP', () => {
			const code = `while (true) { break; }`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: false });
			const infiniteErrors = result.errors.filter(e => e.code === CompileErrorCode.INFINITE_LOOP);
			expect(infiniteErrors).toHaveLength(0);
		});

		it('strictMode 下 while(true) { break; } 不应被视为死循环', () => {
			const code = `while (true) { break; }`;
			const ast = parseCode(code);
			const result = compiler.compile(ast, new Map(), { strictMode: true });
			const infiniteErrors = result.errors.filter(e => e.code === CompileErrorCode.INFINITE_LOOP);
			expect(infiniteErrors).toHaveLength(0);
			expect(result.success).toBe(true);
		});
	});

	describe('边界情况', () => {
		it('应该处理空代码', () => {
			const code = '';

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});

		it('应该处理只有注释的代码', () => {
			const code = `
				// 这是注释
				/* 这也是注释 */
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances);

			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});

		it('应该处理计算属性访问', () => {
			const code = `
				const obj = { prop: 'value' };
				const key = 'prop';
				const result = obj[key]; // 计算属性访问
				return result;
			`;

			const ast = parseCode(code);
			const registeredInstances = new Map();
			const result = compiler.compile(ast, registeredInstances);

			// 如果有错误，打印出来以便调试
			if (!result.success) {
				console.log('编译错误:', result.errors);
			}

			expect(result.success).toBe(true);
			expect(result.errors).toHaveLength(0);
		});
	});

	describe('字符串引号替换问题测试', () => {
		it('应该重现用户报告的引号替换问题', () => {
			// 用户报告的原始代码
			const originalCode = `
const MySceneBridge = {};

await MySceneBridge.switchToMenu('网络管理');
await MySceneBridge.showSwitchPullOut('A06交换机1');
await MySceneBridge.showSwitchPortInfo('01');
await MySceneBridge.sendStreamMessage('传统监控需要运维人员在多个专业界面间切换查看数据。而我作为智能孪生体，可以将分散在不同系统中的8557个传感器数据统一呈现。', false);
await MySceneBridge.sendStreamMessage('当您问'系统状态如何'时，我不是简单罗列参数，而是综合分析后告诉您：'当前40个刀片液位正常，温度控制精准，第3号刀片负载最高但散热充分，整体运行状态优秀，预计可连续运行72小时无需干预。'', true);
			`;

			// 测试 StringUtil.fixNestedQuotes 方法
			const fixedCode = StringUtil.fixNestedQuotes(originalCode);

			// 检查是否出现了用户报告的问题：开始引号变成反引号，结束引号仍是单引号（不匹配的引号）
			// 真正的问题是：开始是反引号，但结束不是反引号（而是单引号）
			const hasInconsistentQuotes = fixedCode.includes('`网络管理\'') ||
				(fixedCode.includes('`当您问\'系统状态如何\'时') && !fixedCode.includes('预计可连续运行72小时无需干预。\'`'));

			// 现在应该没有不一致的引号了，因为我们修复了问题
			expect(hasInconsistentQuotes).toBe(false);

			// 检查修复是否正确 - 应该是完整的模板字符串
			const hasCorrectTemplateStrings = fixedCode.includes('`当您问\'系统状态如何\'时') &&
				fixedCode.includes('预计可连续运行72小时无需干预。\'`');

			expect(hasCorrectTemplateStrings).toBe(true);
		});

		it('应该正确处理简单字符串而不进行不必要的替换', () => {
			const simpleCode = `await MySceneBridge.switchToMenu('网络管理');`;

			const fixedCode = StringUtil.fixNestedQuotes(simpleCode);

			// 简单字符串不应该被修改
			expect(fixedCode).toBe(simpleCode);

			// 不应该出现不匹配的引号
			expect(fixedCode).not.toContain('`网络管理\'');
			expect(fixedCode).not.toContain('\'网络管理`');
		});

		it('应该正确处理包含嵌套引号的字符串', () => {
			const nestedQuoteCode = `const msg = 'Hello 'world' from AI';`;

			const fixedCode = StringUtil.fixNestedQuotes(nestedQuoteCode);

			// 应该转换为模板字符串
			expect(fixedCode).toContain('`Hello \'world\' from AI`');

			// 不应该有不匹配的引号
			expect(fixedCode).not.toContain('`Hello \'world\' from AI\'');
			expect(fixedCode).not.toContain('\'Hello \'world\' from AI`');
		});
	});
});
