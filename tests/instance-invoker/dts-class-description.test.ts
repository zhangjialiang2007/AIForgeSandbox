/**
 * InstanceInvoker 从 .d.ts 解析接口描述测试
 *
 * 验证 sourceFormat: 'dts' 与 sourceFormat: 'auto' 时，能从 .d.ts 内容解析出方法信息，
 * getMethodsInfo() 返回预期方法列表，供沙箱编译阶段做接口检测。
 */

import { InstanceInvoker } from '@/instance-invoker';

/** 与 public calculator.d.ts 结构一致的最小 d.ts 片段 */
const CALCULATOR_DTS = `
/** Calculator 实例接口。 */
export class Calculator {
	evaluate(expression: string): number;
	integrate(expressionInX: string, a: number, b: number, steps?: number): number;
}
`;

/**
 * 与 public weather.d.ts 结构一致：WeatherResult 是 getWeather 的返回值类型，
 * 应被展开到 outputJsonSchema（properties/required），供编译检测与参数校验使用。
 */
const WEATHER_DTS = `
export interface WeatherResult {
	location: string;
	temperature: number | null;
	unit: string;
	summary: string;
	humidity?: number;
}
export class Weather {
	getWeather(location: string): Promise<WeatherResult>;
}
`;

/** 仅 interface、无 class 的 d.ts，不应解析出方法 */
const INTERFACE_ONLY_DTS = `
export interface Foo {
	bar(x: string): number;
}
`;

describe('InstanceInvoker d.ts 接口描述', () => {
	let invoker: InstanceInvoker;

	beforeEach(() => {
		invoker = new InstanceInvoker();
	});

	afterEach(() => {
		invoker.clear();
	});

	describe('sourceFormat: "dts"', () => {
		it('从 .d.ts 解析出类方法列表，getMethodsInfo() 与声明一致', () => {
			const result = invoker.updateClassDescription(CALCULATOR_DTS, {
				sourceFormat: 'dts',
				validateInterface: false
			});

			expect(result.success).toBe(true);
			expect(result.parsedMethodsCount).toBe(2);

			const methods = invoker.getMethodsInfo();
			expect(methods).toHaveLength(2);
			const names = methods.map((m) => m.name).sort();
			expect(names).toEqual(['evaluate', 'integrate']);

			const evaluate = methods.find((m) => m.name === 'evaluate');
			expect(evaluate).toBeDefined();
			expect(evaluate?.isAsync).toBe(false);
			expect(evaluate?.inputJsonSchema).toBeDefined();
			expect(evaluate?.outputJsonSchema).toBeDefined();

			const integrate = methods.find((m) => m.name === 'integrate');
			expect(integrate).toBeDefined();
			expect(integrate?.isAsync).toBe(false);
		});

		it('从含 interface + class 的 .d.ts 只解析 class 的方法，返回值类型展开 interface 到 outputJsonSchema', () => {
			invoker.updateClassDescription(WEATHER_DTS, {
				sourceFormat: 'dts',
				validateInterface: false
			});

			const methods = invoker.getMethodsInfo();
			expect(methods).toHaveLength(1);
			expect(methods[0].name).toBe('getWeather');
			expect(methods[0].isAsync).toBe(true);
			expect(methods[0].outputJsonSchema).toBeDefined();

			const outSchema = JSON.parse(methods[0].outputJsonSchema!);
			expect(outSchema.type).toBe('object');
			expect(outSchema.properties).toBeDefined();
			expect(Object.keys(outSchema.properties)).toEqual(
				expect.arrayContaining(['location', 'temperature', 'unit', 'summary', 'humidity'])
			);
			expect(outSchema.required).toEqual(
				expect.arrayContaining(['location', 'temperature', 'unit', 'summary'])
			);
			expect(outSchema.required).not.toContain('humidity'); // 可选
		});

		it('参数与返回值对 interface 的依赖会并入 schema，供编译检测参数/返回值形状', () => {
			// 参数为 interface：options: QueryOptions；返回值为 Promise<Result>
			const DTS_WITH_PARAM_INTERFACE = `
export interface QueryOptions {
	city: string;
	unit?: string;
}
export interface Result {
	ok: boolean;
}
export class Service {
	query(options: QueryOptions): Promise<Result>;
}
`;
			invoker.updateClassDescription(DTS_WITH_PARAM_INTERFACE, {
				sourceFormat: 'dts',
				validateInterface: false
			});

			const methods = invoker.getMethodsInfo();
			expect(methods).toHaveLength(1);
			expect(methods[0].name).toBe('query');

			const inSchema = JSON.parse(methods[0].inputJsonSchema!);
			expect(inSchema.type).toBe('object');
			expect(inSchema.properties.options).toBeDefined();
			expect(inSchema.properties.options.type).toBe('object');
			expect(inSchema.properties.options.properties).toEqual(
				expect.objectContaining({
					city: expect.objectContaining({ type: 'string' }),
					unit: expect.objectContaining({ type: 'string' })
				})
			);
			expect(inSchema.properties.options.required).toContain('city');
			expect(inSchema.properties.options.required).not.toContain('unit');

			const outSchema = JSON.parse(methods[0].outputJsonSchema!);
			expect(outSchema.type).toBe('object');
			expect(outSchema.properties).toEqual(
				expect.objectContaining({
					ok: expect.objectContaining({ type: 'boolean' })
				})
			);
		});

		it('仅有 interface 无 class 时解析出 0 个方法', () => {
			invoker.updateClassDescription(INTERFACE_ONLY_DTS, {
				sourceFormat: 'dts',
				validateInterface: false
			});

			const methods = invoker.getMethodsInfo();
			expect(methods).toHaveLength(0);
		});
	});

	describe('sourceFormat: "auto"', () => {
		it('内容为 .d.ts 风格时自动走 d.ts 解析', () => {
			invoker.updateClassDescription(CALCULATOR_DTS, {
				sourceFormat: 'auto',
				validateInterface: false
			});

			const methods = invoker.getMethodsInfo();
			expect(methods).toHaveLength(2);
			expect(methods.map((m) => m.name).sort()).toEqual(['evaluate', 'integrate']);
		});
	});

	describe('hasMethod 与编译检测一致', () => {
		it('仅声明中存在的方法 hasMethod 为 true，未声明的方法为 false', () => {
			invoker.updateClassDescription(CALCULATOR_DTS, {
				sourceFormat: 'dts',
				validateInterface: false
			});

			expect(invoker.hasMethod('evaluate')).toBe(true);
			expect(invoker.hasMethod('integrate')).toBe(true);
			expect(invoker.hasMethod('nonExistentMethod')).toBe(false);
		});
	});
});
