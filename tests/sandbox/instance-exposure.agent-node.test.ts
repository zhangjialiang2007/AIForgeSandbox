import { createSandboxWithInstances } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

describe('ScriptSandbox - instanceExposure (agent-node-like)', () => {
	it('should avoid injecting skill instances/exports and __instances__ as function params', () => {
		const calculatorInvoker = new InstanceInvoker({
			exports: {
				Calculator: class Calculator {}
			}
		});
		calculatorInvoker.updateClassDescription(
			'export declare class calculator { integrate(expr: string, a: number, b: number): Promise<number>; }',
			{ sourceFormat: 'dts', validateInterface: false }
		);

		const runtimeInvoker = new InstanceInvoker();
		runtimeInvoker.updateClassDescription(
			'export declare class RUNTIME { cache: { set(key: string, value: unknown): void }; memory: { set(key: string, value: unknown, reason: string): void }; }',
			{ sourceFormat: 'dts', validateInterface: false }
		);

		const sandbox = createSandboxWithInstances({
			calculator: calculatorInvoker,
			RUNTIME: runtimeInvoker
		});

		const code = `
			const integralResult = await SKILLS.calculator.integrate("x", 0, 1);
			RUNTIME.cache.set("k", integralResult);
		`;

		const result = sandbox.compile(code, {
			strictMode: true,
			globals: {
				ENV: {},
				SKILLS: {}
			},
			instanceNamespaces: {
				SKILLS: ['calculator']
			},
			instanceExposure: {
				exposeInstanceProxiesAsGlobals: true,
				exposeInstanceExportsAsGlobals: false,
				exposeInstanceGlobalsAllowList: ['RUNTIME'],
				exposeInternalInstanceMapAsParam: false
			}
		});

		expect(result.success).toBe(true);
		if (!result.success) return;

		expect(result.compiled.sandboxKeys).toContain('RUNTIME');
		expect(result.compiled.sandboxKeys).toContain('SKILLS');
		expect(result.compiled.sandboxKeys).toContain('ENV');

		expect(result.compiled.sandboxKeys).not.toContain('calculator');
		expect(result.compiled.sandboxKeys).not.toContain('Calculator');
		expect(result.compiled.sandboxKeys).not.toContain('__instances__');
	});
});

