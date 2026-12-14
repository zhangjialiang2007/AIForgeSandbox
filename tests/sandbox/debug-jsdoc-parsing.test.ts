import { InstanceInvoker } from '@/instance-invoker/instance-invoker';

// 模拟 SimpleDataProcessor 类
class SimpleDataProcessor {
	constructor() {
	}

	async createDiagram(type: string, isSmart: boolean, typeName?: string) {
		return { type, isSmart, typeName };
	}

	getStatus() {
		return { status: 'active' };
	}

	// 静态方法：获取JSDoc描述
	static getJSDocDescription() {
		return `
/**
 * 创建、新建 架构视图
 * product: 制品视图，对视图有明确的描述，如：绘制一张QuickEA系统的上下游关系图
 * free: 自由视图
 * template: 基于模板视图,新建模板视图
 *
 * @param {'product'|'free'|'template' } type 视图类型 (必填)
 * @param {boolean} isSmart 是否智能视图，默认为false,用户在提问中明确需要智能视图设置时，设置为true
 * @param {'业务能力全景图'|'上下文关系图'|'技术架构图'|'部署架构图'} [typeName] 视图类型名称
 * @async
 */
createDiagram( type: 'string', isSmart: 'boolean', typeName: 'string' )

/**
 * 获取实例状态
 * @returns {Object} 实例的当前状态信息
 * @public
 * @status
 */
getStatus(params);
`;
	}
}

describe('JSDoc 解析调试', () => {
	it('应该正确解析 createDiagram 方法的参数信息', () => {
		// 创建 InstanceInvoker 实例
		const invoker = new InstanceInvoker();
		invoker.setInstance(new SimpleDataProcessor());
		invoker.updateClassDescription(SimpleDataProcessor.getJSDocDescription());

		// 获取方法信息
		const methodInfo = invoker.getMethodInfo('createDiagram');
		console.log('createDiagram 方法信息:', JSON.stringify(methodInfo, null, 2));

		// 解析输入 Schema
		if (methodInfo) {
			const inputSchema = JSON.parse(methodInfo.inputJsonSchema);
			console.log('输入 Schema:', JSON.stringify(inputSchema, null, 2));

			// 检查必需参数
			console.log('必需参数:', inputSchema.required);
			console.log('所有参数:', Object.keys(inputSchema.properties || {}));

			// 检查每个参数的详细信息
			if (inputSchema.properties) {
				for (const [paramName, paramSchema] of Object.entries(inputSchema.properties)) {
					console.log(`参数 ${paramName}:`, paramSchema);
				}
			}
		}

		expect(methodInfo).toBeDefined();
	});

	it('应该正确解析 getStatus 方法的参数信息', () => {
		// 创建 InstanceInvoker 实例
		const invoker = new InstanceInvoker();
		invoker.setInstance(new SimpleDataProcessor());
		invoker.updateClassDescription(SimpleDataProcessor.getJSDocDescription());

		// 获取方法信息
		const methodInfo = invoker.getMethodInfo('getStatus');
		console.log('getStatus 方法信息:', JSON.stringify(methodInfo, null, 2));

		// 解析输入 Schema
		if (methodInfo) {
			const inputSchema = JSON.parse(methodInfo.inputJsonSchema);
			console.log('getStatus 输入 Schema:', JSON.stringify(inputSchema, null, 2));
		}

		expect(methodInfo).toBeDefined();
	});
});
