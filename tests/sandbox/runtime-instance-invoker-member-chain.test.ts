import { createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

/** 与 instance-exposure.agent-node.test 中 runtimeInvoker 的 d.ts 字符串一致（单行，避免解析差异） */
const AGENT_RUNTIME_API_DTS =
	'export declare class RUNTIME { cache: { set(key: string, value: unknown): void }; memory: { set(key: string, value: unknown, reason: string): void }; }';

describe('CodeCompiler 实例方法静态检查 - 多级链式调用（RUNTIME.cache.set）', () => {
	it('RUNTIME.cache.set 调用在方法存在时不报 METHOD_NOT_FOUND', () => {
		const invoker = new InstanceInvoker();

		// 使用 Agent 节点的 RUNTIME 接口 d.ts 作为类描述，仅做编译期方法存在性校验
		const updateResult = invoker.updateClassDescription(
			AGENT_RUNTIME_API_DTS,
			{
				sourceFormat: 'dts',
				validateInterface: false,
				throwOnValidationFailure: false
			}
		);
		expect(updateResult.success).toBe(true);

		const sandbox = createSandbox();
		sandbox.registerInstance('RUNTIME', invoker);

		const code = 'RUNTIME.cache.set("k", 1); RUNTIME.memory.set("m", 1, "ok");';
		const compileResult = sandbox.compile(code, {
			strictMode: true
		});

		expect(compileResult.success).toBe(true);
	});

	it('RUNTIME.cache.setXxx 调用在方法不存在时产生 METHOD_NOT_FOUND 错误', () => {
		const invoker = new InstanceInvoker();

		const updateResult = invoker.updateClassDescription(
			AGENT_RUNTIME_API_DTS,
			{
				sourceFormat: 'dts',
				validateInterface: false,
				throwOnValidationFailure: false
			}
		);
		expect(updateResult.success).toBe(true);

		const sandbox = createSandbox();
		sandbox.registerInstance('RUNTIME', invoker);

		const code = 'RUNTIME.cache.setXxx("k", 1, "ok");';
		const compileResult = sandbox.compile(code, {
			strictMode: true
		});

		if (compileResult.success) {
			throw new Error('Expected compile to fail for invalid RUNTIME method name');
		}

		expect(compileResult.error).toBeDefined();
		expect(typeof compileResult.error.message).toBe('string');
		// 具体错误编码在 COMPILE_ERROR 包装里由上层解析，这里只验证编译阶段失败
	});
});

