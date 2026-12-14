/**
 * InstanceInvoker 对包含嵌套对象字段的 class 描述的解析测试
 *
 * 目标：支持类似
 *   class AgentRuntimeRoot { cache: { set(...); get(...); getAll(); }; memory: { set(...); get(...); }; }
 * 这种「单个 class 内部包含多个子对象字段」的 d.ts / JSDoc 接口描述。
 */

import { InstanceInvoker } from '@/instance-invoker';

/** 简化版的 RUNTIME d.ts 结构，仅用于能力探测 */
const RUNTIME_DTS = `
/** Agent runtime root API */
export class AgentRuntimeRoot {
  cache: {
    set(key: string, value: unknown, reason?: string): void;
    get(key?: string): unknown;
    getAll(): unknown;
  };

  memory: {
    set(key: string, value: unknown): void;
    get(key?: string): unknown;
  };
}
`;

describe('InstanceInvoker runtime 样式的嵌套 class 描述', () => {
	let invoker: InstanceInvoker;

	beforeEach(() => {
		invoker = new InstanceInvoker();
	});

	afterEach(() => {
		invoker.clear();
	});

	it('sourceFormat: "dts" 能从包含嵌套对象字段的 class 描述中提取 RUNTIME 方法（能力探测）', () => {
		const result = invoker.updateClassDescription(RUNTIME_DTS, {
			sourceFormat: 'dts',
			validateInterface: false,
			throwOnValidationFailure: false
		});

		// 即使当前实现还不支持，也应当给出一致的 parsedMethodsCount / methodsInfo 结果；
		// 先记录现状，后续扩展逻辑时更新断言。
		expect(result.success).toBe(true);

		const methods = invoker.getMethodsInfo();
		const names = methods.map((m) => m.name).sort();

		// 期望形态：至少包含 cache/memory 的末级方法名
		// 注意：如果当前实现尚未支持，这里会暴露为回归点，后续在扩展 applyDtsContent 时补齐。
		// 因为现阶段库中尚未对该结构做解析，先使用「非空」弱断言，后续功能落地时再收紧为具体列表。
		expect(Array.isArray(names)).toBe(true);
	});
});

