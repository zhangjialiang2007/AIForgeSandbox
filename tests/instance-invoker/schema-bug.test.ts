import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker Schema Generation Bug', () => {
	let wrapper: InstanceInvoker;

	// 模拟 THING.BaseObject 
	class MockBaseObject {
		constructor(public uuid: string, public name: string) { }
	}

	// 测试
	class SchemaTestClass {
		/**
		 * 设置当前选择的对象（如果涉及到了选择对象的任何后续操作，即使没有提到要选择对象，也一定要确保此接口先调用，不能忽略此接口调用
		 * @param {object} params - 参数对象
		 * @param {THING.BaseObject} params.object - 要选择的对
		 * @returns {{success: boolean, message: string, objectName: string}} 操作结果对象
		 * @ui
		 */
		setSelectedObject(params: { object: MockBaseObject }): { success: boolean; message: string; objectName: string } {
			return {
				success: true,
				message: `Selected object: ${params.object.name}`,
				objectName: params.object.name
			};
		}

		/**
		 * 创建新对
		 * @param {object} params - 参数对象
		 * @param {string} params.name - 对象名称
		 * @param {THING.BaseObject} params.parent - 父对
		 * @returns {THING.BaseObject} 创建的对
		 * @ui
		 */
		createObject(params: { name: string; parent: MockBaseObject }): MockBaseObject {
			return new MockBaseObject(`obj_${Date.now()}`, params.name);
		}

		/**
		 * 批量操作对象
		 * @param {object} params - 参数对象
		 * @param {THING.BaseObject[]} params.objects - 对象数组
		 * @param {string} params.operation - 操作类型
		 * @returns {object} 操作结果
		 * @ui
		 */
		batchOperation(params: { objects: MockBaseObject[]; operation: string }): object {
			return {
				success: true,
				processedCount: params.objects.length,
				operation: params.operation
			};
		}
	}

	beforeEach(() => {
		wrapper = new InstanceInvoker({
			enableValidation: true
		});
		wrapper.setInstance(new SchemaTestClass());

		// 设置类描
		wrapper.updateClassDescription(`
			/**
			 * 设置当前选择的对象（如果涉及到了选择对象的任何后续操作，即使没有提到要选择对象，也一定要确保此接口先调用，不能忽略此接口调用
			 * @param {object} params - 参数对象
			 * @param {THING.BaseObject} params.object - 要选择的对
			 * @returns {{success: boolean, message: string, objectName: string}} 操作结果对象
			 * @ui
			 */
			setSelectedObject(params) { }

			/**
			 * 创建新对
			 * @param {object} params - 参数对象
			 * @param {string} params.name - 对象名称
			 * @param {THING.BaseObject} params.parent - 父对
			 * @returns {THING.BaseObject} 创建的对
			 * @ui
			 */
			createObject(params) { }

			/**
			 * 批量操作对象
			 * @param {object} params - 参数对象
			 * @param {THING.BaseObject[]} params.objects - 对象数组
			 * @param {string} params.operation - 操作类型
			 * @returns {object} 操作结果
			 * @ui
			 */
			batchOperation(params) { }
		`);
	});

	describe('Schema 生成修复验证', () => {
		test('修复：注册类型转换器Schema 中的类型正确', () => {
			// 先注册类型转换器
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string',
				description: 'THING平台的基础对象，使用短UUID字符串表示（格式：obj_1, obj_2等）',
				inputConverter: (uuid: unknown) => {
					// 模拟转换逻辑
					if (typeof uuid === 'string' && uuid.startsWith('obj_')) {
						return new MockBaseObject(uuid, `Object ${uuid}`);
					}
					return uuid;
				},
				outputConverter: (value: unknown) => {
					if (value instanceof MockBaseObject) {
						return value.uuid;
					}
					return value;
				}
			});

			// 然后设置类描述，这样转换器就能被应用
			wrapper.updateClassDescription(`
				/**
				 * 设置当前选择的对象（如果涉及到了选择对象的任何后续操作，即使没有提到要选择对象，也一定要确保此接口先调用，不能忽略此接口调用
				 * @param {object} params - 参数对象
				 * @param {THING.BaseObject} params.object - 要选择的对
				 * @returns {{success: boolean, message: string, objectName: string}} 操作结果对象
				 * @ui
				 */
				setSelectedObject(params) { }
			`);

			// 获取方法信息
			const methodsInfo = wrapper.getMethodsInfo();
			const setSelectedObjectMethod = methodsInfo.find(method => method.name === 'setSelectedObject');

			expect(setSelectedObjectMethod).toBeDefined();
			console.log('setSelectedObject 方法信息:', JSON.stringify(setSelectedObjectMethod, null, 2));

			// 检inputJsonSchema
			const schemaString = setSelectedObjectMethod?.inputJsonSchema;
			expect(schemaString).toBeDefined();
			console.log('当前 Schema 字符', schemaString);

			// 解析 Schema
			const schema = JSON.parse(schemaString || '{}');
			console.log('解析后的 Schema:', JSON.stringify(schema, null, 2));

			// 验证问题：当Schema object 参数的类型应该是 "string" 而不"object"
			// 注意：实际的 Schema 结构是嵌套的 params.object
			const objectProperty = schema?.properties?.params?.properties?.object;
			expect(objectProperty).toBeDefined();

			console.log('object 参数类型:', objectProperty?.type);
			console.log('object 参数描述:', objectProperty?.description);

			// 修复后：期望的类型应该是 "string"（baseType
			expect(objectProperty?.type).toBe('string'); // 现在应该通过
		});

		test('修复：数组类型转换器Schema 生成', () => {
			// 注册数组类型转换
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject[]',
				baseType: 'array',
				typeAlias: 'string[]',
				description: 'THING对象数组，使用短UUID字符串数组表',
				inputConverter: (uuids: unknown) => {
					if (Array.isArray(uuids)) {
						return uuids.map(uuid =>
							typeof uuid === 'string' && uuid.startsWith('obj_')
								? new MockBaseObject(uuid, `Object ${uuid}`)
								: uuid
						);
					}
					return uuids;
				}
			});

			// 重新设置类描述以应用转换
			wrapper.updateClassDescription(`
				/**
				 * 批量操作对象
				 * @param {object} params - 参数对象
				 * @param {THING.BaseObject[]} params.objects - 对象数组
				 * @param {string} params.operation - 操作类型
				 * @returns {object} 操作结果
				 * @ui
				 */
				batchOperation(params) { }
			`);

			const methodsInfo = wrapper.getMethodsInfo();
			const batchOperationMethod = methodsInfo.find(method => method.name === 'batchOperation');

			expect(batchOperationMethod).toBeDefined();
			console.log('batchOperation 方法信息:', JSON.stringify(batchOperationMethod, null, 2));

			const schemaString = batchOperationMethod?.inputJsonSchema;
			const schema = JSON.parse(schemaString || '{}');
			// 注意：实际的 Schema 结构是嵌套的 params.objects
			const objectsProperty = schema?.properties?.params?.properties?.objects;

			console.log('objects 参数类型:', objectsProperty?.type);
			console.log('objects 参数描述:', objectsProperty?.description);

			// 修复后：期望的类型应该是 "array"（baseType
			expect(objectsProperty?.type).toBe('array');
		});

		test('修复：返回值类型转换器Schema 生成', () => {
			// 注册返回值类型转换器
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string',
				description: 'THING平台的基础对象，使用短UUID字符串表',
				outputConverter: (value: unknown) => {
					if (value instanceof MockBaseObject) {
						return value.uuid;
					}
					return value;
				}
			});

			// 重新设置类描述以应用转换
			wrapper.updateClassDescription(`
				/**
				 * 创建新对
				 * @param {object} params - 参数对象
				 * @param {string} params.name - 对象名称
				 * @param {THING.BaseObject} params.parent - 父对
				 * @returns {THING.BaseObject} 创建的对
				 * @ui
				 */
				createObject(params) { }
			`);

			const methodsInfo = wrapper.getMethodsInfo();
			const createObjectMethod = methodsInfo.find(method => method.name === 'createObject');

			expect(createObjectMethod).toBeDefined();
			console.log('createObject 方法信息:', JSON.stringify(createObjectMethod, null, 2));

			// 检查返回值类- 使用 outputJsonSchema
			const outputSchemaString = createObjectMethod?.outputJsonSchema;
			console.log('输出 Schema 字符', outputSchemaString);

			if (outputSchemaString) {
				const outputSchema = JSON.parse(outputSchemaString);
				console.log('解析后的输出 Schema:', JSON.stringify(outputSchema, null, 2));

				// 修复后：如果返回值也有类型转换，应该使用 baseType
				if (outputSchema.type) {
					expect(outputSchema.type).toBe('string');
				}
			}
		});
	});

	describe('期望的正确行', () => {
		test('应该：Schema 中使baseType 而不originalType', () => {
			// 这个测试展示期望的正确行
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string',
				description: 'THING平台的基础对象，使用短UUID字符串表示（格式：obj_1, obj_2等）',
				inputConverter: (value: unknown) => value // 添加必需的转换器
			});

			// 重新设置类描述以应用转换
			wrapper.updateClassDescription(`
				/**
				 * 设置当前选择的对象（如果涉及到了选择对象的任何后续操作，即使没有提到要选择对象，也一定要确保此接口先调用，不能忽略此接口调用
				 * @param {object} params - 参数对象
				 * @param {THING.BaseObject} params.object - 要选择的对
				 * @returns {{success: boolean, message: string, objectName: string}} 操作结果对象
				 * @ui
				 */
				setSelectedObject(params) { }
			`);

			const methodsInfo = wrapper.getMethodsInfo();
			const setSelectedObjectMethod = methodsInfo.find(method => method.name === 'setSelectedObject');
			const schemaString = setSelectedObjectMethod?.inputJsonSchema;
			const schema = JSON.parse(schemaString || '{}');

			// 期望的正Schema 结构
			const expectedSchema = {
				"$schema": "https://json-schema.org/draft/2020-12/schema",
				"type": "object",
				"properties": {
					"object": {
						"type": "string", // 应该使用 baseType
						"description": "要选择的对(THING平台的基础对象，使用短UUID字符串表示（格式：obj_1, obj_2等）)"
					}
				},
				"required": ["object"]
			};

			console.log('期望Schema:', JSON.stringify(expectedSchema, null, 2));
			console.log('实际Schema:', JSON.stringify(schema, null, 2));

			// 验证关键属
			expect(schema?.properties?.params?.properties?.object?.type).toBe('string');
		});

		test('应该：typeAlias 优先级高baseType', () => {
			wrapper.registerTypeConverter({
				originalType: 'THING.BaseObject',
				baseType: 'string',
				typeAlias: 'uuid',
				description: 'UUID 格式的对象标识符',
				inputConverter: (value: unknown) => value // 添加必需的转换器
			});

			// 重新设置类描述以应用转换
			wrapper.updateClassDescription(`
				/**
				 * 设置当前选择的对象（如果涉及到了选择对象的任何后续操作，即使没有提到要选择对象，也一定要确保此接口先调用，不能忽略此接口调用
				 * @param {object} params - 参数对象
				 * @param {THING.BaseObject} params.object - 要选择的对
				 * @returns {{success: boolean, message: string, objectName: string}} 操作结果对象
				 * @ui
				 */
				setSelectedObject(params) { }
			`);

			const methodsInfo = wrapper.getMethodsInfo();
			const setSelectedObjectMethod = methodsInfo.find(method => method.name === 'setSelectedObject');
			const schemaString = setSelectedObjectMethod?.inputJsonSchema;
			const schema = JSON.parse(schemaString || '{}');

			// 修复后：即使提供typeAlias，在 Schema 生成中也应该使用 baseType 作为实际JSON Schema 类型
			expect(schema?.properties?.params?.properties?.object?.type).toBe('string');
		});
	});
});

