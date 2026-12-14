import { ScriptSandbox } from '@/sandbox/script-sandbox';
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

describe('CreateDiagram 参数修复测试', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = new ScriptSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('SimpleDataProcessor.createDiagram 方法调用', () => {
		it('应该正确处理对象参数调用', async () => {
			// 创建 InstanceInvoker 实例
			const invoker = new InstanceInvoker();
			invoker.setInstance(new SimpleDataProcessor());
			invoker.updateClassDescription(SimpleDataProcessor.getJSDocDescription());

			// 注册实例到沙箱
			sandbox.registerInstance('simple_data_processor', invoker);

			// 测试对象参数调用
			const code = `
let result = await simple_data_processor.createDiagram({ "type": 'product', "isSmart": true, "typeName": '上下文关系图' });
console.log(result);
return result;
			`;

			const result = await sandbox.executeCode(code);
			console.log('执行结果:', result);

			if (result.executionStatus === 'error') {
				console.error('执行错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				type: 'product',
				isSmart: true,
				typeName: '上下文关系图'
			});
		});

		it('应该正确处理直接参数调用', async () => {
			// 创建 InstanceInvoker 实例
			const invoker = new InstanceInvoker();
			invoker.setInstance(new SimpleDataProcessor());
			invoker.updateClassDescription(SimpleDataProcessor.getJSDocDescription());

			// 注册实例到沙箱
			sandbox.registerInstance('simple_data_processor', invoker);

			// 测试直接参数调用
			const code = `
let result = await simple_data_processor.createDiagram('product', true, '上下文关系图');
console.log(result);
return result;
			`;

			const result = await sandbox.executeCode(code);
			console.log('执行结果:', result);

			if (result.executionStatus === 'error') {
				console.error('执行错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				type: 'product',
				isSmart: true,
				typeName: '上下文关系图'
			});
		});

		it('应该重现用户报告的错误', async () => {
			// 创建 InstanceInvoker 实例
			const invoker = new InstanceInvoker();
			invoker.setInstance(new SimpleDataProcessor());
			invoker.updateClassDescription(SimpleDataProcessor.getJSDocDescription());

			// 注册实例到沙箱
			sandbox.registerInstance('simple_data_processor', invoker);

			// 重现用户报告的错误代码
			const code = `
let result = await simple_data_processor.createDiagram({ "type": 'product', "isSmart": true, "typeName": '上下文关系图' });
console.log(result);
return result;
			`;

			const result = await sandbox.executeCode(code);
			console.log('重现错误的执行结果:', result);

			// 如果有错误，打印详细信息
			if (result.executionStatus === 'error') {
				console.error('执行错误:', result.error);
				console.error('错误消息:', result.error?.message);
			}

			// 这个测试应该成功，如果失败说明我们重现了问题
			if (result.executionStatus === 'error') {
				// 检查是否是我们期望的错误
				expect(result.error?.message).toContain('COMPILE_ERROR:INVALID_METHOD_ARGUMENTS');
			} else {
				// 如果成功了，说明问题已经被修复
				expect(result.executionStatus).toBe('completed');
				expect(result.value).toEqual({
					type: 'product',
					isSmart: true,
					typeName: '上下文关系图'
				});
			}
		});
	});
});
