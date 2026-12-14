/**
 * compile / execute 接口测试
 *
 * 验证预编译与分离执行：compile 返回带 sourceURL 的可执行脚本，execute 执行该脚本。
 * executeCode 与 compile + execute 行为一致。
 *
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';
import { ExecutionStatus } from '@/sandbox/types';

class TestService {
	/**
	 * @param {string} name
	 * @returns {string}
	 */
	greet(name: string) {
		return `Hello, ${name}`;
	}
	/**
	 * @param {number} a
	 * @param {number} b
	 * @returns {number}
	 */
	add(a: number, b: number) {
		return a + b;
	}
}

describe('compile / execute', () => {
	let sandbox: ScriptSandbox;
	let testService: InstanceInvoker;

	beforeEach(() => {
		sandbox = createSandbox();
		testService = new InstanceInvoker();
		testService.setInstance(new TestService());
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('compile 成功', () => {
		it('应返回 success: true 且 compiled 含 func 与 sandboxKeys', () => {
			const code = 'return 1 + 2;';
			const result = sandbox.compile(code);

			expect(result.success).toBe(true);
			if (result.success) {
				expect(result.compiled.func).toBeDefined();
				expect(typeof result.compiled.func).toBe('function');
				expect(Array.isArray(result.compiled.sandboxKeys)).toBe(true);
			}
		});

		it('有注册实例时 sandboxKeys 应包含实例名', () => {
			sandbox.registerInstance('testService', testService);
			const result = sandbox.compile('return 1;');

			expect(result.success).toBe(true);
			if (result.success) {
				expect(result.compiled.sandboxKeys).toContain('testService');
			}
		});
	});

	describe('execute(compiled) 执行成功', () => {
		it('执行结果与 executeCode 一致', async () => {
			const code = 'return 1 + 2;';
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const runResult = await sandbox.execute(compileResult.compiled);
			expect(runResult.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(runResult.value).toBe(3);

			const directResult = await sandbox.executeCode(code);
			expect(directResult.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(directResult.value).toBe(3);
		});

		it('有注册实例时 compile 的 sandboxKeys 包含实例名且 execute 可多次运行', async () => {
			sandbox.registerInstance('testService', testService);
			const code = 'return 10 + 20;';
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;
			expect(compileResult.compiled.sandboxKeys).toContain('testService');

			const runResult = await sandbox.execute(compileResult.compiled);
			expect(runResult.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(runResult.value).toBe(30);
		});
	});

	describe('compile 失败', () => {
		it('语法错误应返回 success: false 且带 error', () => {
			const result = sandbox.compile('return (;');
			expect(result.success).toBe(false);
			if (!result.success) {
				expect(result.error).toBeDefined();
				expect(result.error?.message).toBeDefined();
			}
		});

		it('静态编译错误（未定义变量 strictMode）应返回 success: false', () => {
			const result = sandbox.compile('return undefinedVar;', { strictMode: true });
			expect(result.success).toBe(false);
			if (!result.success) {
				expect(result.error).toBeDefined();
				expect(result.error?.message).toContain('COMPILE_ERROR');
			}
		});

		it('三维场景示例代码中 compile 不应在错误信息里包含箭头函数参数的 UNDEFINED_VARIABLE', () => {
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

			const result = sandbox.compile(code, {
				strictMode: true,
				globals: {
					ENV: {} as never,
					window: {} as never,
					ThreeJsObjectCreateSkill: function () {} as never,
					ThreeJsObjectTransformSkill: function () {} as never
				}
			});

			expect(result.success).toBe(false);
			if (!result.success) {
				const msg = result.error?.message ?? '';
				// 仍然允许有 INFINITE_LOOP 等真实错误
				expect(msg).toContain('INFINITE_LOOP');
				// 但不应把箭头函数参数或局部 helper 标成 UNDEFINED_VARIABLE
				expect(msg).not.toContain('UNDEFINED_VARIABLE:shoulderId');
				expect(msg).not.toContain('UNDEFINED_VARIABLE:duration');
				expect(msg).not.toContain('UNDEFINED_VARIABLE:waveLeftArm');
				expect(msg).not.toContain('UNDEFINED_VARIABLE:animatePersons');
			}
		});
	});

	describe('sourceURL', () => {
		it('compile 时传入 sourceURL，执行抛错时堆栈应包含 sourceURL', async () => {
			const compileResult = sandbox.compile('throw new Error("test");', { sourceURL: 'myScript.js' });
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const runResult = await sandbox.execute(compileResult.compiled);
			expect(runResult.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(runResult.error).toBeDefined();
			const stack = runResult.error?.context ?? runResult.callStack?.join('\n') ?? '';
			expect(stack).toContain('myScript.js');
		});
	});

	describe('多次执行同一 compiled', () => {
		it('同一 compiled 连续两次 execute 均成功且结果一致', async () => {
			const compileResult = sandbox.compile('return 42;');
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const r1 = await sandbox.execute(compileResult.compiled);
			const r2 = await sandbox.execute(compileResult.compiled);

			expect(r1.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(r2.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(r1.value).toBe(42);
			expect(r2.value).toBe(42);
		});
	});

	describe('executeCode 与 compile + execute 行为一致', () => {
		it('executeCode 与先 compile 再 execute 结果相同', async () => {
			const code = 'return 100 + 200;';

			const viaExecuteCode = await sandbox.executeCode(code);
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;
			const viaCompileExecute = await sandbox.execute(compileResult.compiled);

			expect(viaExecuteCode.executionStatus).toBe(viaCompileExecute.executionStatus);
			expect(viaExecuteCode.value).toBe(viaCompileExecute.value);
			expect(viaExecuteCode.value).toBe(300);
		});
	});

	describe('execute 指定 functionName 调用脚本中的函数', () => {
		it('调用无参函数并返回结果', async () => {
			const code = `
				function greet() {
					return "hello";
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, { functionName: 'greet' });
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe('hello');
		});

		it('调用带参数的函数', async () => {
			const code = `
				function add(a, b) {
					return a + b;
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'add',
				functionArgs: [3, 7]
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(10);
		});

		it('调用 async 函数', async () => {
			const code = `
				async function asyncDouble(n) {
					return n * 2;
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'asyncDouble',
				functionArgs: [21]
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(42);
		});

		it('调用返回复杂对象的函数', async () => {
			const code = `
				function buildUser(name, age) {
					return { name: name, age: age, active: true };
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'buildUser',
				functionArgs: ['Alice', 30]
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toEqual({ name: 'Alice', age: 30, active: true });
		});

		it('函数不存在时应返回错误', async () => {
			const code = `
				function existing() { return 1; }
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'nonExistent'
			});
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
			expect(result.error?.message).toContain('nonExistent');
		});

		it('目标名称不是函数时应返回错误', async () => {
			const code = `
				let notAFunction = 42;
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'notAFunction'
			});
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error).toBeDefined();
			expect(result.error?.message).toContain('notAFunction');
		});

		it('同一 compiled 多次调用同一函数并传入不同参数', async () => {
			const code = `
				function multiply(a, b) {
					return a * b;
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const r1 = await sandbox.execute(compileResult.compiled, {
				functionName: 'multiply',
				functionArgs: [3, 4]
			});
			const r2 = await sandbox.execute(compileResult.compiled, {
				functionName: 'multiply',
				functionArgs: [5, 6]
			});

			expect(r1.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(r1.value).toBe(12);
			expect(r2.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(r2.value).toBe(30);
		});

		it('函数使用脚本级变量（闭包）', async () => {
			const code = `
				let prefix = "Result: ";
				function format(value) {
					return prefix + value;
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'format',
				functionArgs: [42]
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe('Result: 42');
		});

		it('函数通过 globals 使用外部对象', async () => {
			const myApi = {
				greet(name: string) { return `Hello, ${name}`; },
				add(a: number, b: number) { return a + b; }
			};

			const code = `
				function callApi(name) {
					return myApi.greet(name);
				}
			`;
			const result = await sandbox.executeCode(code, {
				functionName: 'callApi',
				functionArgs: ['World'],
				globals: { myApi: myApi as never }
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe('Hello, World');
		});

		it('脚本中定义多个函数时可选择调用其中一个', async () => {
			const code = `
				function square(n) { return n * n; }
				function cube(n) { return n * n * n; }
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const r1 = await sandbox.execute(compileResult.compiled, {
				functionName: 'square',
				functionArgs: [5]
			});
			const r2 = await sandbox.execute(compileResult.compiled, {
				functionName: 'cube',
				functionArgs: [3]
			});

			expect(r1.value).toBe(25);
			expect(r2.value).toBe(27);
		});

		it('不传 functionArgs 时以空参数调用', async () => {
			const code = `
				function noArgs() {
					return "called";
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'noArgs'
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe('called');
		});

		it('通过 executeCode 直接使用 functionName', async () => {
			const code = `
				function double(n) { return n * 2; }
			`;
			const result = await sandbox.executeCode(code, {
				functionName: 'double',
				functionArgs: [15]
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(30);
		});

		it('函数内部抛出异常时正确返回错误', async () => {
			const code = `
				function willThrow() {
					throw new Error("intentional error");
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'willThrow'
			});
			expect(result.executionStatus).toBe(ExecutionStatus.ERROR);
			expect(result.error?.message).toContain('intentional error');
		});

		it('支持 export default function 并通过 functionName: \"default\" 调用', async () => {
			const code = `
				export default function main(a, b) {
					return a + b;
				}
			`;
			const compileResult = sandbox.compile(code, { allowExport: true });
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'default',
				functionArgs: [5, 7]
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(12);
		});

		it('支持 export default 匿名 async function 并通过 functionName: \"default\" 调用', async () => {
			const code = `
				export default async function (a, b) {
					return a + b;
				}
			`;
			const compileResult = sandbox.compile(code, { allowExport: true });
			expect(compileResult.success).toBe(true);
			if (!compileResult.success) return;

			const result = await sandbox.execute(compileResult.compiled, {
				functionName: 'default',
				functionArgs: [3, 9]
			});
			expect(result.executionStatus).toBe(ExecutionStatus.COMPLETED);
			expect(result.value).toBe(12);
		});

		it('allowExport 未开启时使用 export 语法应在 compile 阶段失败', () => {
			const code = `
				export default function main() {
					return 1;
				}
			`;
			const compileResult = sandbox.compile(code);
			expect(compileResult.success).toBe(false);
			if (!compileResult.success) {
				expect(compileResult.error).toBeDefined();
			}
		});
	});
});
