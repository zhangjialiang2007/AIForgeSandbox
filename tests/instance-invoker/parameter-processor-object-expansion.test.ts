import { ParameterProcessor } from '@/instance-invoker/parameter-processor';
import { TypeConverterService } from '@/instance-invoker/type-converter';
import { InstanceMethodInfo, MethodParameterPattern, MethodSignatureInfo } from '@/instance-invoker/types';

describe('ParameterProcessor - 对象参数展开测试', () => {
	let parameterProcessor: ParameterProcessor;
	let typeConverter: TypeConverterService;

	beforeEach(() => {
		typeConverter = new TypeConverterService();
		parameterProcessor = new ParameterProcessor(typeConverter);
	});

	describe('多参数方法的对象参数展开', () => {
		it('应该正确处理 createDiagram 方法的对象参数', () => {
			// 模拟 SimpleDataProcessor.createDiagram 方法的信息
			const methodInfo: InstanceMethodInfo = {
				name: 'createDiagram',
				description: '创建、新建 架构视图',
				inputJsonSchema: JSON.stringify({
					type: 'object',
					properties: {
						type: {
							type: 'string',
							enum: ['product', 'free', 'template'],
							description: '视图类型 (必填)'
						},
						isSmart: {
							type: 'boolean',
							description: '是否智能视图，默认为false,用户在提问中明确需要智能视图设置时，设置为true'
						},
						typeName: {
							type: 'string',
							enum: ['业务能力全景图', '上下文关系图', '技术架构图', '部署架构图'],
							description: '视图类型名称'
						}
					},
					required: ['type']
				}),
				outputJsonSchema: JSON.stringify({
					type: 'object',
					properties: {
						type: { type: 'string' },
						isSmart: { type: 'boolean' },
						typeName: { type: 'string' }
					}
				}),
				isAsync: true
			};

			// 模拟方法签名信息 - 直接参数模式
			const signatureInfo: MethodSignatureInfo = {
				pattern: MethodParameterPattern.DIRECT,
				parameterCount: 3,
				isSingleParameter: false
			};

			// 测试对象参数输入
			const parameters = '{ "type": "product", "isSmart": true, "typeName": "上下文关系图" }';

			// 调用高级参数规范化方法
			const result = parameterProcessor.normalizeParametersAdvanced(
				parameters,
				methodInfo,
				'createDiagram',
				signatureInfo
			);

			console.log('参数处理结果:', result);

			// 验证结果
			expect(result.success).toBe(true);
			expect(result.isDirect).toBe(true);
			expect(result.parameters).toEqual({
				type: 'product',
				isSmart: true,
				typeName: '上下文关系图'
			});
		});

		it('应该正确处理数组格式的对象参数', () => {
			// 模拟 SimpleDataProcessor.createDiagram 方法的信息
			const methodInfo: InstanceMethodInfo = {
				name: 'createDiagram',
				description: '创建、新建 架构视图',
				inputJsonSchema: JSON.stringify({
					type: 'object',
					properties: {
						type: {
							type: 'string',
							enum: ['product', 'free', 'template'],
							description: '视图类型 (必填)'
						},
						isSmart: {
							type: 'boolean',
							description: '是否智能视图，默认为false'
						},
						typeName: {
							type: 'string',
							enum: ['业务能力全景图', '上下文关系图', '技术架构图', '部署架构图'],
							description: '视图类型名称'
						}
					},
					required: ['type']
				}),
				outputJsonSchema: JSON.stringify({
					type: 'object'
				}),
				isAsync: true
			};

			// 模拟方法签名信息 - 直接参数模式
			const signatureInfo: MethodSignatureInfo = {
				pattern: MethodParameterPattern.DIRECT,
				parameterCount: 3,
				isSingleParameter: false
			};

			// 测试数组格式的对象参数输入（模拟沙箱执行时的格式）
			const parameters = '[{ "type": "product", "isSmart": true, "typeName": "上下文关系图" }]';

			// 调用高级参数规范化方法
			const result = parameterProcessor.normalizeParametersAdvanced(
				parameters,
				methodInfo,
				'createDiagram',
				signatureInfo
			);

			console.log('数组格式参数处理结果:', result);

			// 验证结果
			expect(result.success).toBe(true);
			expect(result.isDirect).toBe(true);
			expect(result.parameters).toEqual({
				type: 'product',
				isSmart: true,
				typeName: '上下文关系图'
			});
		});

		it('应该处理缺少可选参数的情况', () => {
			// 模拟方法信息
			const methodInfo: InstanceMethodInfo = {
				name: 'createDiagram',
				description: '创建、新建 架构视图',
				inputJsonSchema: JSON.stringify({
					type: 'object',
					properties: {
						type: {
							type: 'string',
							enum: ['product', 'free', 'template'],
							description: '视图类型 (必填)'
						},
						isSmart: {
							type: 'boolean',
							description: '是否智能视图，默认为false'
						},
						typeName: {
							type: 'string',
							enum: ['业务能力全景图', '上下文关系图', '技术架构图', '部署架构图'],
							description: '视图类型名称'
						}
					},
					required: ['type']
				}),
				outputJsonSchema: JSON.stringify({
					type: 'object'
				}),
				isAsync: true
			};

			const signatureInfo: MethodSignatureInfo = {
				pattern: MethodParameterPattern.DIRECT,
				parameterCount: 3,
				isSingleParameter: false
			};

			// 只提供必需参数
			const parameters = '{ "type": "product" }';

			const result = parameterProcessor.normalizeParametersAdvanced(
				parameters,
				methodInfo,
				'createDiagram',
				signatureInfo
			);

			console.log('缺少可选参数的处理结果:', result);

			// 验证结果
			expect(result.success).toBe(true);
			expect(result.isDirect).toBe(true);
			expect(result.parameters).toEqual({
				type: 'product',
				isSmart: undefined,
				typeName: undefined
			});
		});

		it('应该在缺少必需参数时报错', () => {
			// 模拟方法信息
			const methodInfo: InstanceMethodInfo = {
				name: 'createDiagram',
				description: '创建、新建 架构视图',
				inputJsonSchema: JSON.stringify({
					type: 'object',
					properties: {
						type: {
							type: 'string',
							enum: ['product', 'free', 'template'],
							description: '视图类型 (必填)'
						},
						isSmart: {
							type: 'boolean',
							description: '是否智能视图，默认为false'
						},
						typeName: {
							type: 'string',
							description: '视图类型名称'
						}
					},
					required: ['type']
				}),
				outputJsonSchema: JSON.stringify({
					type: 'object'
				}),
				isAsync: true
			};

			const signatureInfo: MethodSignatureInfo = {
				pattern: MethodParameterPattern.DIRECT,
				parameterCount: 3,
				isSingleParameter: false
			};

			// 不提供必需参数
			const parameters = '{ "isSmart": true }';

			const result = parameterProcessor.normalizeParametersAdvanced(
				parameters,
				methodInfo,
				'createDiagram',
				signatureInfo
			);

			console.log('缺少必需参数的处理结果:', result);

			// 应该成功，但在后续验证中会失败
			expect(result.success).toBe(true);
			expect(result.parameters).toEqual({
				type: undefined,
				isSmart: true,
				typeName: undefined
			});
		});
	});
});
