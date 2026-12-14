import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试类，用于调试UUID类型检查器干扰问题
 */
class UUIDInterferenceTestClass {
	/**
	 * 设置实体颜色
	 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setEntityColor(color: string): { success: boolean; message: string; receivedType: string; receivedValue: any } {
		return {
			success: true,
			message: `Color set to ${color}`,
			receivedType: typeof color,
			receivedValue: color
		};
	}

	/**
	 * 设置实体ID
	 * @param {UUID} id - 实体ID，应该是UUID格式
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setEntityId(id: string): { success: boolean; message: string; receivedType: string; receivedValue: any } {
		return {
			success: true,
			message: `ID set to ${id}`,
			receivedType: typeof id,
			receivedValue: id
		};
	}
}

describe('Debug UUID Type Checker Interference', () => {
	let wrapper: InstanceInvoker;
	let testInstance: UUIDInterferenceTestClass;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		testInstance = new UUIDInterferenceTestClass();
		wrapper.setInstance(testInstance);

		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(color) { }

			/**
			 * 设置实体ID
			 * @param {string} id - 实体ID，应该是UUID格式
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityId(id) { }
		`);
	});

	test('基线测试：无类型转换器时的单参数提取', async () => {
		console.log('=== 基线测试：无类型转换器 ===');

		// 测试颜色参数提取
		const colorResult = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: '#ff0000' }));
		console.log('颜色结果:', JSON.stringify(colorResult, null, 2));

		// 测试UUID参数提取
		const uuidResult = await wrapper.callMethod('setEntityId', JSON.stringify({ id: '123e4567-e89b-12d3-a456-426614174000' }));
		console.log('UUID结果:', JSON.stringify(uuidResult, null, 2));

		expect(colorResult.success).toBe(true);
		expect(uuidResult.success).toBe(true);

		const colorData = colorResult.value as any;
		const uuidData = uuidResult.value as any;

		expect(colorData.receivedType).toBe('string');
		expect(colorData.receivedValue).toBe('#ff0000');
		expect(uuidData.receivedType).toBe('string');
		expect(uuidData.receivedValue).toBe('123e4567-e89b-12d3-a456-426614174000');
	});

	test('UUID类型检查器干扰测试：广泛字符串匹配', async () => {
		console.log('=== UUID类型检查器干扰测试 ===');

		// 为这个测试设置特定的类型定义
		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {string} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(color) { }

			/**
			 * 设置实体ID
			 * @param {UUID} id - 实体ID，应该是UUID格式
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityId(id) { }
		`);

		// 注册一个UUID转换器，使用广泛的字符串类型检查器
		wrapper.registerTypeConverter({
			originalType: 'UUID',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: any) => {
				console.log('UUID类型检查器被调用，值:', value, '类型:', typeof value);
				return typeof value === 'string'; // 匹配所有字符串
			},
			inputConverter: (value: any) => {
				console.log('UUID转换器被调用，值:', value);
				// 只转换UUID格式的字符串
				const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
				if (typeof value === 'string' && uuidRegex.test(value)) {
					console.log('UUID转换器：检测到UUID格式，进行转换');
					return `UUID:${value.toUpperCase()}`;
				}
				console.log('UUID转换器：非UUID格式，返回undefined');
				return undefined; // 非UUID格式返回undefined
			}
		});

		// 测试1: 非UUID字符串（颜色代码）- 应该不受影响
		console.log('\n--- 测试非UUID字符串（颜色代码）---');
		const colorResult = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: '#ff0000' }));
		console.log('颜色结果:', JSON.stringify(colorResult, null, 2));

		// 测试2: UUID格式字符串 - 应该被转换
		console.log('\n--- 测试UUID格式字符串 ---');
		const uuidResult = await wrapper.callMethod('setEntityId', JSON.stringify({ id: '123e4567-e89b-12d3-a456-426614174000' }));
		console.log('UUID结果:', JSON.stringify(uuidResult, null, 2));

		// 测试3: 非UUID但是字符串的ID - 应该不受影响
		console.log('\n--- 测试非UUID字符串ID ---');
		const nonUuidIdResult = await wrapper.callMethod('setEntityId', JSON.stringify({ id: 'simple-id-123' }));
		console.log('非UUID ID结果:', JSON.stringify(nonUuidIdResult, null, 2));

		// 验证结果
		expect(colorResult.success).toBe(true);
		expect(uuidResult.success).toBe(true);
		expect(nonUuidIdResult.success).toBe(true);

		const colorData = colorResult.value as any;
		const uuidData = uuidResult.value as any;
		const nonUuidIdData = nonUuidIdResult.value as any;

		// 颜色代码应该保持不变（UUID转换器返回undefined，应该使用原值）
		console.log('\n--- 验证结果 ---');
		console.log('颜色数据:', colorData.receivedValue, '类型:', colorData.receivedType);
		console.log('UUID数据:', uuidData.receivedValue, '类型:', uuidData.receivedType);
		console.log('非UUID ID数据:', nonUuidIdData.receivedValue, '类型:', nonUuidIdData.receivedType);

		expect(colorData.receivedType).toBe('string');
		expect(colorData.receivedValue).toBe('#ff0000'); // 应该保持原值

		expect(uuidData.receivedType).toBe('string');
		expect(uuidData.receivedValue).toBe('UUID:123E4567-E89B-12D3-A456-426614174000'); // 应该被转换

		expect(nonUuidIdData.receivedType).toBe('string');
		expect(nonUuidIdData.receivedValue).toBe('simple-id-123'); // 应该保持原值
	});

	test('多个字符串类型转换器的干扰测试', async () => {
		console.log('=== 多个字符串类型转换器干扰测试 ===');

		// 为这个测试设置特定的类型定义
		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {Color} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(color) { }
		`);

		// 注册第一个转换器：URL转换器
		wrapper.registerTypeConverter({
			originalType: 'URL',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: any) => {
				console.log('URL类型检查器被调用，值:', value);
				return typeof value === 'string';
			},
			inputConverter: (value: any) => {
				console.log('URL转换器被调用，值:', value);
				if (typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'))) {
					console.log('URL转换器：检测到URL格式，进行转换');
					return `VALIDATED_URL:${value}`;
				}
				console.log('URL转换器：非URL格式，返回undefined');
				return undefined;
			}
		});

		// 注册第二个转换器：邮箱转换器
		wrapper.registerTypeConverter({
			originalType: 'Email',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: any) => {
				console.log('邮箱类型检查器被调用，值:', value);
				return typeof value === 'string';
			},
			inputConverter: (value: any) => {
				console.log('邮箱转换器被调用，值:', value);
				if (typeof value === 'string' && value.includes('@')) {
					console.log('邮箱转换器：检测到邮箱格式，进行转换');
					return `VALIDATED_EMAIL:${value}`;
				}
				console.log('邮箱转换器：非邮箱格式，返回undefined');
				return undefined;
			}
		});

		// 注册第三个转换器：颜色转换器（兜底）
		wrapper.registerTypeConverter({
			originalType: 'Color',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: any) => {
				console.log('颜色类型检查器被调用，值:', value);
				return typeof value === 'string';
			},
			inputConverter: (value: any) => {
				console.log('颜色转换器被调用，值:', value);
				if (typeof value === 'string' && value.startsWith('#')) {
					console.log('颜色转换器：检测到颜色格式，进行转换');
					return `VALIDATED_COLOR:${value}`;
				}
				console.log('颜色转换器：非颜色格式，返回undefined');
				return undefined;
			}
		});

		// 测试颜色代码 - 应该被颜色转换器处理
		console.log('\n--- 测试颜色代码（多转换器环境）---');
		const colorResult = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: '#ff0000' }));
		console.log('颜色结果:', JSON.stringify(colorResult, null, 2));

		// 测试普通字符串 - 所有转换器都应该返回undefined，保持原值
		console.log('\n--- 测试普通字符串（多转换器环境）---');
		const plainResult = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: 'red' }));
		console.log('普通字符串结果:', JSON.stringify(plainResult, null, 2));

		expect(colorResult.success).toBe(true);
		expect(plainResult.success).toBe(true);

		const colorData = colorResult.value as any;
		const plainData = plainResult.value as any;

		console.log('\n--- 验证多转换器结果 ---');
		console.log('颜色数据:', colorData.receivedValue, '类型:', colorData.receivedType);
		console.log('普通字符串数据:', plainData.receivedValue, '类型:', plainData.receivedType);

		expect(colorData.receivedType).toBe('string');
		expect(colorData.receivedValue).toBe('VALIDATED_COLOR:#ff0000'); // 应该被颜色转换器处理

		expect(plainData.receivedType).toBe('string');
		expect(plainData.receivedValue).toBe('red'); // 应该保持原值（所有转换器都返回undefined）
	});

	test('CRITICAL BUG INVESTIGATION: 详细参数流追踪', async () => {
		console.log('=== CRITICAL BUG INVESTIGATION: 详细参数流追踪 ===');

		// 为这个测试设置特定的类型定义
		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {DebugTracer} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(color) { }
		`);

		// 注册一个详细的调试转换器
		wrapper.registerTypeConverter({
			originalType: 'DebugTracer',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: any) => {
				console.log('🔍 DEBUG TYPE CHECKER - 接收到的值:');
				console.log('  - 值:', JSON.stringify(value));
				console.log('  - 类型:', typeof value);
				console.log('  - 是否为字符串:', typeof value === 'string');
				console.log('  - 构造函数:', value?.constructor?.name);
				if (typeof value === 'object' && value !== null) {
					console.log('  - 对象键:', Object.keys(value));
					console.log('  - 对象值:', Object.values(value));
				}
				return typeof value === 'string';
			},
			inputConverter: (value: any) => {
				console.log('🔧 DEBUG CONVERTER - 转换器被调用:');
				console.log('  - 输入值:', JSON.stringify(value));
				console.log('  - 输入类型:', typeof value);

				// 如果是颜色代码，进行转换
				if (typeof value === 'string' && value.startsWith('#')) {
					const converted = `TRACED_COLOR:${value}`;
					console.log('  - 转换结果:', converted);
					return converted;
				}

				console.log('  - 不匹配，返回undefined');
				return undefined;
			}
		});

		console.log('\n--- 测试1: 使用 JSON.stringify() 格式 ---');
		const jsonStringifyResult = await wrapper.callMethod('setEntityColor', JSON.stringify({ color: '#ff0000' }));
		console.log('JSON.stringify 结果:', JSON.stringify(jsonStringifyResult, null, 2));

		console.log('\n--- 测试2: 使用原始 JSON 字符串格式（LLM 实际发送的格式）---');
		const rawJsonResult = await wrapper.callMethod('setEntityColor', '{"color":"#ff0000"}');
		console.log('原始 JSON 结果:', JSON.stringify(rawJsonResult, null, 2));

		console.log('\n--- 测试3: 使用无引号属性名的 JSON 格式 ---');
		const unquotedPropertyResult = await wrapper.callMethod('setEntityColor', '{color:"#ff0000"}');
		console.log('无引号属性名 JSON 结果:', JSON.stringify(unquotedPropertyResult, null, 2));

		console.log('\n--- 测试4: 使用直接字符串格式 ---');
		const directStringResult = await wrapper.callMethod('setEntityColor', '"#ff0000"');
		console.log('直接字符串结果:', JSON.stringify(directStringResult, null, 2));

		console.log('\n--- 测试5: 使用无引号字符串格式 ---');
		const unquotedResult = await wrapper.callMethod('setEntityColor', '#ff0000');
		console.log('无引号字符串结果:', JSON.stringify(unquotedResult, null, 2));

		// 验证所有格式都应该产生相同的最终结果
		expect(jsonStringifyResult.success).toBe(true);
		expect(rawJsonResult.success).toBe(true);
		expect(unquotedPropertyResult.success).toBe(true);
		expect(directStringResult.success).toBe(true);
		expect(unquotedResult.success).toBe(true);

		const data1 = jsonStringifyResult.value as any;
		const data2 = rawJsonResult.value as any;
		const data3 = unquotedPropertyResult.value as any;
		const data4 = directStringResult.value as any;
		const data5 = unquotedResult.value as any;

		console.log('\n--- 最终结果对比 ---');
		console.log('JSON.stringify 最终值:', data1.receivedValue, '类型:', data1.receivedType);
		console.log('原始 JSON 最终值:', data2.receivedValue, '类型:', data2.receivedType);
		console.log('无引号属性名 JSON 最终值:', data3.receivedValue, '类型:', data3.receivedType);
		console.log('直接字符串最终值:', data4.receivedValue, '类型:', data4.receivedType);
		console.log('无引号字符串最终值:', data5.receivedValue, '类型:', data5.receivedType);

		// 关键验证：所有格式都应该产生相同的转换结果
		expect(data1.receivedValue).toBe('TRACED_COLOR:#ff0000');
		expect(data2.receivedValue).toBe('TRACED_COLOR:#ff0000');
		expect(data3.receivedValue).toBe('TRACED_COLOR:#ff0000');
		expect(data4.receivedValue).toBe('TRACED_COLOR:#ff0000');
		expect(data5.receivedValue).toBe('TRACED_COLOR:#ff0000');
	});

	test('CRITICAL BUG INVESTIGATION: 参数重构逻辑验证', async () => {
		console.log('=== CRITICAL BUG INVESTIGATION: 参数重构逻辑验证 ===');

		// 为这个测试设置特定的类型定义
		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {StructureValidator} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(color) { }
		`);

		// 注册一个专门检查参数结构的转换器
		wrapper.registerTypeConverter({
			originalType: 'StructureValidator',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: any) => {
				console.log('🏗️ STRUCTURE VALIDATOR TYPE CHECKER:');
				console.log('  - 接收到的完整参数对象类型:', typeof value);
				console.log('  - 接收到的完整参数对象:', JSON.stringify(value, null, 2));

				if (typeof value === 'object' && value !== null) {
					console.log('  - 这是一个对象，键:', Object.keys(value));
					for (const [key, val] of Object.entries(value)) {
						console.log(`  - 键 "${key}" 的值:`, JSON.stringify(val), '类型:', typeof val);
					}
				}

				return typeof value === 'string';
			},
			inputConverter: (value: any, paramName: string) => {
				console.log('🏗️ STRUCTURE VALIDATOR CONVERTER:');
				console.log('  - 参数名:', paramName);
				console.log('  - 参数值:', JSON.stringify(value));
				console.log('  - 参数类型:', typeof value);

				// 检查是否存在双重包装问题
				if (typeof value === 'string') {
					try {
						const parsed = JSON.parse(value);
						console.log('  - ⚠️ 警告：参数值是可解析的JSON字符串!');
						console.log('  - 解析后的值:', JSON.stringify(parsed));
						console.log('  - 这可能表示存在双重包装问题!');
					} catch {
						console.log('  - ✅ 参数值是普通字符串，不是JSON');
					}
				}

				return undefined; // 不进行转换，只是验证结构
			}
		});

		console.log('\n--- 验证参数重构逻辑 ---');

		// 测试关键场景：LLM发送的原始JSON格式
		const result = await wrapper.callMethod('setEntityColor', '{"color":"#ff0000"}');

		console.log('\n参数重构验证结果:', JSON.stringify(result, null, 2));

		expect(result.success).toBe(true);

		const data = result.value as any;
		console.log('\n最终方法接收到的值:', data.receivedValue, '类型:', data.receivedType);

		// 验证没有双重包装问题
		expect(data.receivedType).toBe('string');
		expect(data.receivedValue).toBe('#ff0000'); // 应该是提取的值，不是JSON字符串
	});

	test('CRITICAL BUG INVESTIGATION: applyRegisteredInputTypeConversions 详细追踪', async () => {
		console.log('=== CRITICAL BUG INVESTIGATION: applyRegisteredInputTypeConversions 详细追踪 ===');

		// 为这个测试设置特定的类型定义
		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {DetailedTracer} color - 颜色值，支持十六进制颜色码（如 '#ff0000'）或颜色名称
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(color) { }
		`);

		// 注册一个详细追踪转换器，记录传入的完整参数对象
		wrapper.registerTypeConverter({
			originalType: 'DetailedTracer',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: unknown) => {
				console.log('🔍 DETAILED TYPE CHECKER - 完整调用信息:');
				console.log('  - 当前参数值:', JSON.stringify(value));
				console.log('  - 当前参数类型:', typeof value);
				console.log('  - 构造函数:', value?.constructor?.name);

				if (typeof value === 'object' && value !== null) {
					console.log('  - 对象键:', Object.keys(value));
					console.log('  - 对象值:', Object.values(value));
				}

				return typeof value === 'string';
			},
			inputConverter: (value: unknown, paramName: string) => {
				console.log('🔧 DETAILED CONVERTER - 转换器详细信息:');
				console.log('  - 转换参数名:', paramName);
				console.log('  - 转换参数值:', JSON.stringify(value));
				console.log('  - 转换参数类型:', typeof value);

				// 检查参数结构是否正确
				if (paramName === 'color' && typeof value === 'string' && value.startsWith('#')) {
					console.log('  - ✅ 检测到正确的颜色参数结构');
					return `DETAILED_TRACED:${value}`;
				}

				console.log('  - ❌ 参数结构不匹配，返回undefined');
				return undefined;
			}
		});

		console.log('\n--- 测试 applyRegisteredInputTypeConversions 的参数传递 ---');

		// 测试1: 标准JSON对象格式
		console.log('\n🧪 测试1: 标准JSON对象格式');
		const result1 = await wrapper.callMethod('setEntityColor', '{"color":"#ff0000"}');
		console.log('结果1:', JSON.stringify(result1, null, 2));

		// 测试2: 直接字符串格式
		console.log('\n🧪 测试2: 直接字符串格式');
		const result2 = await wrapper.callMethod('setEntityColor', '"#ff0000"');
		console.log('结果2:', JSON.stringify(result2, null, 2));

		// 测试3: 无引号字符串格式
		console.log('\n🧪 测试3: 无引号字符串格式');
		const result3 = await wrapper.callMethod('setEntityColor', '#ff0000');
		console.log('结果3:', JSON.stringify(result3, null, 2));

		expect(result1.success).toBe(true);
		expect(result2.success).toBe(true);
		expect(result3.success).toBe(true);

		const data1 = result1.value as any;
		const data2 = result2.value as any;
		const data3 = result3.value as any;

		console.log('\n--- applyRegisteredInputTypeConversions 追踪结果分析 ---');
		console.log('标准JSON结果:', data1.receivedValue);
		console.log('直接字符串结果:', data2.receivedValue);
		console.log('无引号字符串结果:', data3.receivedValue);

		// 验证所有格式都应该产生相同的转换结果
		expect(data1.receivedValue).toBe('DETAILED_TRACED:#ff0000');
		expect(data2.receivedValue).toBe('DETAILED_TRACED:#ff0000');
		expect(data3.receivedValue).toBe('DETAILED_TRACED:#ff0000');
	});

	test('CRITICAL BUG INVESTIGATION: 参数重构逻辑的边界情况', async () => {
		console.log('=== CRITICAL BUG INVESTIGATION: 参数重构逻辑的边界情况 ===');

		// 注册一个边界情况检测器
		wrapper.registerTypeConverter({
			originalType: 'EdgeCaseDetector',
			baseType: 'string',
			typeAlias: 'string',
			inputTypeChecker: (value: unknown) => {
				console.log('🚨 EDGE CASE DETECTOR - 边界情况检测:');
				console.log('  - 参数值:', JSON.stringify(value));
				console.log('  - 参数类型:', typeof value);
				console.log('  - 参数值长度:', typeof value === 'string' ? value.length : 'N/A');

				// 检查是否存在嵌套JSON字符串
				if (typeof value === 'string') {
					try {
						const parsed = JSON.parse(value);
						console.log('  - ⚠️ 警告: 参数值是可解析的JSON!');
						console.log('  - 解析结果:', JSON.stringify(parsed));
						console.log('  - 这可能表示存在参数包装问题!');

						// 检查是否是双重包装的颜色参数
						if (parsed && typeof parsed === 'object' && 'color' in parsed) {
							console.log('  - 🔥 严重警告: 检测到双重包装的颜色参数!');
							console.log('  - 内部颜色值:', parsed.color);
						}
					} catch {
						console.log('  - ✅ 参数值是普通字符串');
					}
				}

				return typeof value === 'string';
			},
			inputConverter: (value: unknown, paramName: string) => {
				console.log('🚨 EDGE CASE CONVERTER - 边界情况转换:');
				console.log('  - 转换参数名:', paramName);
				console.log('  - 转换输入:', JSON.stringify(value));

				// 不进行实际转换，只是检测
				return undefined;
			}
		});

		console.log('\n--- 测试边界情况 ---');

		// 测试1: 嵌套JSON字符串（可能的双重包装）
		console.log('\n🧪 测试1: 嵌套JSON字符串');
		const nestedJsonResult = await wrapper.callMethod('setEntityColor', '{"color":"{\\"color\\":\\"#ff0000\\"}"}');
		console.log('嵌套JSON结果:', JSON.stringify(nestedJsonResult, null, 2));

		// 测试2: 空字符串
		console.log('\n🧪 测试2: 空字符串');
		const emptyResult = await wrapper.callMethod('setEntityColor', '{"color":""}');
		console.log('空字符串结果:', JSON.stringify(emptyResult, null, 2));

		// 测试3: 特殊字符
		console.log('\n🧪 测试3: 特殊字符');
		const specialResult = await wrapper.callMethod('setEntityColor', '{"color":"#ff0000\\n\\t"}');
		console.log('特殊字符结果:', JSON.stringify(specialResult, null, 2));

		// 验证边界情况处理
		expect(nestedJsonResult.success).toBe(true);
		expect(emptyResult.success).toBe(true);
		expect(specialResult.success).toBe(true);
	});
});
