/**
 * 测试沙箱在存在 SKILLS 命名空间时，对方法调用做编译期接口检测。
 *
 * 注意：这里直接使用 ScriptSandbox + 注册实例名称，模拟 Agent 节点在运行时构造的环境。
 * 我们不关心真实的 InstanceInvoker 实现，只关心「未知方法名」是否会在 compile 阶段报错。
 */

import { ScriptSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

describe('ScriptSandbox - SKILLS namespace compile-time checking', () => {
	it('should report compile error for unknown method on SKILLS instance with clear context', () => {
		const sandbox = new ScriptSandbox();
		// 此处不提供任何 globals.SKILLS，模拟未按约定构造 SKILLS 命名空间的错误场景。
		// 编排代码按约定通过 SKILLS.Calculator 调用方法，其中 foo 是不存在的方法名。
		const code = `
			await SKILLS.Calculator.foo(1, 2);
		`;

		const result = sandbox.compile(code, {
			name: 'skills_namespace_compile_test_unknown',
			sourceURL: 'skills_namespace_compile_test_unknown.js',
			instanceNamespaces: {
				SKILLS: ['Calculator']
			}
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const msg = result.error?.message || '';
			// 1) 必须是 COMPILE_ERROR 级别
			expect(msg).toContain('COMPILE_ERROR');
			// 2) 错误信息中应明确指出是 SKILLS 标识符未定义的问题
			expect(msg).toContain('UNDEFINED_VARIABLE');
			expect(msg).toContain('SKILLS');
		}
	});

	it('should allow calling a known method on SKILLS instance when interface is described', () => {
		const sandbox = new ScriptSandbox();
		const invoker = new InstanceInvoker();

		// 为 Calculator 配置一个简单的接口描述，让 InstanceInvoker 知道 foo 方法的签名。
		invoker.updateClassDescription(
			'export declare class Calculator { foo(a: number, b: number): number; }',
			{ sourceFormat: 'dts', validateInterface: false }
		);

		// 注册实例名称，与 SKILLS.Calculator 中的 Calculator 对应
		sandbox.registerInstance('Calculator', invoker);

		const code = `
			// 正确的方法名 foo，参数个数/形状与 d.ts 描述一致
			await SKILLS.Calculator.foo(1, 2);
		`;

		const result = sandbox.compile(code, {
			name: 'skills_namespace_compile_test_known',
			sourceURL: 'skills_namespace_compile_test_known.js',
			globals: {
				SKILLS: {}
			},
			instanceNamespaces: {
				SKILLS: ['Calculator']
			}
		});

		// 预期：compile 成功（InstanceInvoker 已识别 foo 方法）
		expect(result.success).toBe(true);
	});

	it('should allow calling a known method via alias x = SKILLS.Calculator', () => {
		const sandbox = new ScriptSandbox();
		const invoker = new InstanceInvoker();

		invoker.updateClassDescription(
			'export declare class Calculator { foo(a: number, b: number): number; }',
			{ sourceFormat: 'dts', validateInterface: false }
		);

		sandbox.registerInstance('Calculator', invoker);

		const code = `
			const x = SKILLS.Calculator;
			await x.foo(1, 2);
		`;

		const result = sandbox.compile(code, {
			name: 'skills_namespace_compile_test_alias',
			sourceURL: 'skills_namespace_compile_test_alias.js',
			globals: {
				SKILLS: {}
			},
			instanceNamespaces: {
				SKILLS: ['Calculator']
			}
		});

		expect(result.success).toBe(true);
	});

	it('should report UNREGISTERED_INSTANCE when using unknown SKILLS instance name', () => {
		const sandbox = new ScriptSandbox();
		const invoker = new InstanceInvoker();

		// 仅注册 Calculator 实例，但编排代码中访问 SKILLS.Weather，模拟未知实例名称场景。
		invoker.updateClassDescription(
			'export declare class Calculator { foo(a: number, b: number): number; }',
			{ sourceFormat: 'dts', validateInterface: false }
		);
		sandbox.registerInstance('Calculator', invoker);

		const code = `
			// Weather 未作为实例名称注册，也未出现在 instanceNamespaces.SKILLS 中
			await SKILLS.Weather.foo(1, 2);
		`;

		const result = sandbox.compile(code, {
			name: 'skills_namespace_compile_test_unknown_instance',
			sourceURL: 'skills_namespace_compile_test_unknown_instance.js',
			globals: {
				SKILLS: {}
			},
			instanceNamespaces: {
				SKILLS: ['Calculator']
			}
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const msg = result.error?.message || '';
			expect(msg).toContain('COMPILE_ERROR');
			expect(msg).toContain('UNREGISTERED_INSTANCE');
			expect(msg).toContain('SKILLS.Weather.foo');
		}
	});
});


