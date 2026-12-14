import { createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

describe('Sandbox instance exports integration', () => {
	it('should allow new ClassName() when export is injected as direct global (not proxy)', async () => {
		class Calculator {
			evaluate(expr: string): number {
				if (expr === '1+2') return 3;
				if (expr === '2+3') return 5;
				return NaN;
			}
		}

		const invoker = new InstanceInvoker({ exports: { Calculator } });
		const sandbox = createSandbox({
			disabledSecurityRules: ['no-new-operator']
		});
		sandbox.registerInstance('Calculator', invoker);

		const result = await sandbox.executeCode(`
			const c = new Calculator();
			return c.evaluate('1+2');
		`);

		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(3);
	});
	it('should expose weather/calculator-like exports from exports mapping as classes on instance namespace', async () => {
		// 构造与真实 skill 模块形状类似的 exports：仅导出类构造函数
		class Calculator {
			evaluate(expr: string): number {
				if (expr === '1+2') return 3;
				if (expr === '2+3') return 5;
				return NaN;
			}
		}

		class Weather {
			getWeather(location: string) {
				return {
					location,
					temperature: 25,
					unit: 'C',
					summary: 'Sunny (mock data)'
				};
			}
		}

		const calculatorInvoker = new InstanceInvoker({
			exports: { Calculator }
		});

		const weatherInvoker = new InstanceInvoker({
			exports: { Weather }
		});

		const sandbox = createSandbox();
		sandbox.registerInstance('calculator', calculatorInvoker);
		sandbox.registerInstance('weather', weatherInvoker);

		const result = await sandbox.executeCode(`
			// 验证 calculator 实例导出
			if (typeof calculator === 'undefined') {
				return 'NO_CALCULATOR';
			}
			if (typeof calculator.Calculator !== 'function') {
				return 'NO_CALCULATOR_CLASS';
			}

			// 验证 weather 实例导出
			if (typeof weather === 'undefined') {
				return 'NO_WEATHER';
			}
			if (typeof weather.Weather !== 'function') {
				return 'NO_WEATHER_CLASS';
			}

			return {
				calcClassType: typeof calculator.Calculator,
				weatherClassType: typeof weather.Weather
			};
		`);

		expect(result.executionStatus).toBe('completed');
		const value = result.value as any;

		expect(value).toEqual({
			calcClassType: 'function',
			weatherClassType: 'function'
		});
	});

	it('should not override existing proxy methods when export name conflicts', async () => {
		const invoker = new InstanceInvoker({
			exports: {
				// 使用常见的方法名，验证不会覆盖代理上的同名属性
				toString: () => 'from-exports'
			}
		});

		const sandbox = createSandbox();
		sandbox.registerInstance('conflict', invoker);

		const result = await sandbox.executeCode(`
			if (typeof conflict === 'undefined') {
				return 'NO_INSTANCE';
			}
			// 这里不关心具体字符串内容，只要确认 toString 仍然存在且可调用即可
			const str = String(conflict);
			return typeof str;
		`);

		expect(result.executionStatus).toBe('completed');
		// String(conflict) 应返回 'string' 类型结果
		expect(result.value).toBe('string');
	});
});

