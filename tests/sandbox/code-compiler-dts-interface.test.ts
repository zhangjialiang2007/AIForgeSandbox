/**
 * 沙箱编译阶段：基于 .d.ts 的实例接口检测
 *
 * 验证当 InstanceInvoker 通过 sourceFormat: 'dts' 从 .d.ts 填充方法信息后，
 * CodeCompiler 在编译阶段能正确检测：合法方法调用通过，不存在的方法报 METHOD_NOT_FOUND。
 */

import { CodeCompiler, CompileErrorCode } from '@/sandbox/code-compiler';
import { JsLexer, JsParser } from 'ai-forge-parser';
import { InstanceInvoker } from '@/instance-invoker';

/** 最小 Calculator 风格 .d.ts，仅用于编译期接口检测 */
const CALCULATOR_DTS = `
export class Calculator {
	evaluate(expression: string): number;
	integrate(expressionInX: string, a: number, b: number, steps?: number): number;
}
`;

function parseCode(code: string) {
	const lexer = new JsLexer();
	const parser = new JsParser();
	lexer.setInput(code);
	const tokens = lexer.tokenize();
	return parser.parse(tokens);
}

describe('CodeCompiler 基于 d.ts 的实例接口检测', () => {
	let compiler: CodeCompiler;
	let calculatorInvoker: InstanceInvoker;
	let registeredInstances: Map<string, InstanceInvoker>;

	beforeEach(() => {
		compiler = new CodeCompiler();
		calculatorInvoker = new InstanceInvoker();
		calculatorInvoker.updateClassDescription(CALCULATOR_DTS, {
			sourceFormat: 'dts',
			validateInterface: false
		});
		registeredInstances = new Map();
		registeredInstances.set('calc', calculatorInvoker);
	});

	it('调用 d.ts 中声明的方法应编译通过', () => {
		const code = `
			const v = calc.evaluate("1+2");
			const area = calc.integrate("x**2", 0, 1);
			return v + area;
		`;
		const ast = parseCode(code);
		const result = compiler.compile(ast, registeredInstances, { strictMode: true });

		const methodErrors = result.errors.filter(
			(e) => e.code === CompileErrorCode.METHOD_NOT_FOUND || e.code === CompileErrorCode.INVALID_METHOD_ARGUMENTS
		);
		expect(methodErrors).toHaveLength(0);
		expect(result.success).toBe(true);
	});

	it('调用 d.ts 中未声明的方法应报 METHOD_NOT_FOUND', () => {
		const code = `
			const x = calc.nonExistentMethod();
			return x;
		`;
		const ast = parseCode(code);
		const result = compiler.compile(ast, registeredInstances, { strictMode: true });

		expect(result.success).toBe(false);
		expect(result.errors.length).toBeGreaterThanOrEqual(1);
		const methodError = result.errors.find((e) => e.code === CompileErrorCode.METHOD_NOT_FOUND);
		expect(methodError).toBeDefined();
		expect(methodError?.identifier).toBe('calc.nonExistentMethod');
		expect(methodError?.context?.instanceName).toBe('calc');
		expect(methodError?.context?.methodName).toBe('nonExistentMethod');
	});

	it('错误信息中应包含可用方法列表（来自 d.ts 解析结果）', () => {
		const code = `return calc.wrongMethod();`;
		const ast = parseCode(code);
		const result = compiler.compile(ast, registeredInstances, { strictMode: true });

		const methodError = result.errors.find((e) => e.code === CompileErrorCode.METHOD_NOT_FOUND);
		expect(methodError?.context?.availableMethods).toBeDefined();
		const available = methodError!.context!.availableMethods as string[];
		expect(available).toContain('evaluate');
		expect(available).toContain('integrate');
		expect(available).toHaveLength(2);
	});

	it('调用时缺少必需参数应报 INVALID_METHOD_ARGUMENTS（d.ts 中声明的 required 参与编译检测）', () => {
		const code = `
			const v = calc.evaluate();
			return v;
		`;
		const ast = parseCode(code);
		const result = compiler.compile(ast, registeredInstances, { strictMode: true });

		expect(result.success).toBe(false);
		const argError = result.errors.find((e) => e.code === CompileErrorCode.INVALID_METHOD_ARGUMENTS);
		expect(argError).toBeDefined();
		expect(argError?.identifier).toBe('calc.evaluate');
	});
});
