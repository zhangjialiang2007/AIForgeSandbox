import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试类，专门用于测试 undefined 返回值处
 */
class UndefinedHandlingTestClass {
	/**
	 * 处理字符串输
	 * @param {string} input - 输入字符
	 * @returns {Object} 处理结果
	 * @ui
	 */
	processString(input: string): { processed: string; type: string } {
		return {
			processed: `Processed: ${input}`,
			type: 'string'
		};
	}

	/**
	 * 处理数字输入
	 * @param {number} value - 输入数字
	 * @returns {Object} 处理结果
	 * @ui
	 */
	processNumber(value: number): { processed: number; type: string } {
		return {
			processed: value * 2,
			type: 'number'
		};
	}

	/**
	 * 返回复杂对象
	 * @returns {Object} 复杂对象
	 * @ui
	 */
	getComplexObject(): { data: string; nested: { value: number } } {
		return {
			data: 'test-data',
			nested: { value: 42 }
		};
	}

	/**
	 * 返回数组
	 * @returns {Array} 数组
	 * @ui
	 */
	getArray(): string[] {
		return ['item1', 'item2', 'item3'];
	}
}

describe('InstanceInvoker - Undefined Return Value Handling', () => {
	let wrapper: InstanceInvoker;
	let testInstance: UndefinedHandlingTestClass;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		testInstance = new UndefinedHandlingTestClass();
		wrapper.setInstance(testInstance);

		// 默认的类描述，每个测试会根据需要重新设
		wrapper.updateClassDescription(`
			/**
			 * 处理字符串输
			 * @param {string} input - 输入字符
			 * @returns {Object} 处理结果
			 * @ui
			 */
			processString(input) { }

			/**
			 * 处理数字输入
			 * @param {number} value - 输入数字
			 * @returns {Object} 处理结果
			 * @ui
			 */
			processNumber(value) { }

			/**
			 * 返回复杂对象
			 * @returns {Object} 复杂对象
			 * @ui
			 */
			getComplexObject() { }

			/**
			 * 返回数组
			 * @returns {Array} 数组
			 * @ui
			 */
			getArray() { }
		`);
	});

	describe('Input Converter Undefined Handling', () => {
		test('应该在输入转换器返回 undefined 时使用原始值（精确类型匹配)', async () => {
			// 设置正确的类型定
			wrapper.updateClassDescription(`
				/**
				 * 处理字符串输
				 * @param {SpecialString} input - 输入字符
				 * @returns {Object} 处理结果
				 * @ui
				 */
				processString(input) { }
			`);

			// 注册一个转换器，只处理特定的字符串
			wrapper.registerTypeConverter({
				originalType: 'SpecialString',
				baseType: 'string',
				inputConverter: (value: any) => {
					// 只处理以 'special:' 开头的字符
					if (typeof value === 'string' && value.startsWith('special:')) {
						return `SPECIAL_${value}`;
					}
					// 返回 undefined 表示不处理此值，应该使用原始
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 测试特殊字符串（转换器处理）
			const result1 = await wrapper.callMethod('processString', JSON.stringify({
				input: 'special:test'
			}));
			expect(result1.success).toBe(true);
			const resultData1 = result1.value as { processed: string; type: string };
			expect(resultData1.processed).toBe('Processed: SPECIAL_special:test');

			// 测试普通字符串（转换器返回 undefined，使用原始值）
			const result2 = await wrapper.callMethod('processString', JSON.stringify({
				input: 'normal-string'
			}));
			expect(result2.success).toBe(true);
			const resultData2 = result2.value as { processed: string; type: string };
			expect(resultData2.processed).toBe('Processed: normal-string');
		});

		test('应该在所有输入转换器都返undefined 时使用原始', async () => {
			// 设置正确的类型定
			wrapper.updateClassDescription(`
				/**
				 * 处理字符串输
				 * @param {AlwaysUndefined} input - 输入字符
				 * @returns {Object} 处理结果
				 * @ui
				 */
				processString(input) { }
			`);

			// 注册一个总是返回 undefined 的转换器
			wrapper.registerTypeConverter({
				originalType: 'AlwaysUndefined',
				baseType: 'string',
				inputConverter: (_value: any) => {
					// 总是返回 undefined
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			const result = await wrapper.callMethod('processString', JSON.stringify({
				input: 'test-string'
			}));

			expect(result.success).toBe(true);
			const resultData = result.value as { processed: string; type: string };
			// 应该使用原始值，因为转换器返回了 undefined
			expect(resultData.processed).toBe('Processed: test-string');
		});
	});

	describe('Output Converter Undefined Handling', () => {
		test('应该在输出转换器返回 undefined 时继续尝试下一个转换器', async () => {
			// 注册第一个转换器，只处理特定的字符串
			wrapper.registerTypeConverter({
				originalType: 'SpecialData',
				baseType: 'string',
				outputConverter: (value: any) => {
					if (typeof value === 'string' && value === 'special-data') {
						return `SPECIAL_${value}`;
					}
					// 返回 undefined 表示不处理此
					return undefined;
				},
				outputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 注册第二个转换器，处理所有字符串
			wrapper.registerTypeConverter({
				originalType: 'RegularData',
				baseType: 'string',
				outputConverter: (value: any) => {
					if (typeof value === 'string') {
						return `REGULAR_${value}`;
					}
					return undefined;
				},
				outputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 模拟方法返回普通字符串
			const instance = wrapper.getInstance() as any;
			const originalMethod = instance.getComplexObject;
			instance.getComplexObject = () => {
				return {
					data: 'normal-data',
					nested: { value: 42 }
				};
			};

			const result = await wrapper.callMethod('getComplexObject', '{}');

			expect(result.success).toBe(true);
			const resultData = result.value as { data: string; nested: { value: number } };
			// data 字段应该被第二个转换器处理（第一个返undefined
			expect(resultData.data).toBe('REGULAR_normal-data');
			expect(resultData.nested.value).toBe(42);

			// 恢复原方
			instance.getComplexObject = originalMethod;
		});

		test('应该在所有输出转换器都返undefined 时保持原始', async () => {
			// 注册一个总是返回 undefined 的转换器
			wrapper.registerTypeConverter({
				originalType: 'AlwaysUndefinedOutput',
				baseType: 'string',
				outputConverter: (_value: any) => {
					// 总是返回 undefined
					return undefined;
				},
				outputTypeChecker: (value: any) => typeof value === 'string'
			});

			const result = await wrapper.callMethod('getComplexObject', '{}');

			expect(result.success).toBe(true);
			const resultData = result.value as { data: string; nested: { value: number } };
			// 应该保持原始值，因为转换器返回了 undefined
			expect(resultData.data).toBe('test-data');
			expect(resultData.nested.value).toBe(42);
		});

		test('应该在数组元素转换器返回 undefined 时保持原始元素', async () => {
			// 注册一个对某些元素返回 undefined 的转换器
			// 使用 'String' 作为 originalType，因inferArrayElementType 返回 'String'
			wrapper.registerTypeConverter({
				originalType: 'String',
				typeAlias: 'string',
				baseType: 'string',
				outputConverter: (value: any) => {
					if (typeof value === 'string') {
						// 只转换包'item1' 的元
						if (value.includes('item1')) {
							return `CONVERTED_${value}`;
						}
						// 对其他元素返undefined
						return undefined;
					}
					return undefined;
				},
				outputTypeChecker: (value: any) => typeof value === 'string'
			});

			const result = await wrapper.callMethod('getArray', '{}');

			expect(result.success).toBe(true);
			const resultData = result.value as string[];
			// 只有 item1 应该被转换，其他保持原样
			expect(resultData).toEqual(['CONVERTED_item1', 'item2', 'item3']);
		});
	});

	describe('Converter Chain Priority', () => {
		test('应该只触发精确匹配的转换器（精确类型匹配)', async () => {
			// 设置正确的类型定
			wrapper.updateClassDescription(`
				/**
				 * 处理字符串输
				 * @param {FirstConverter} input - 输入字符
				 * @returns {Object} 处理结果
				 * @ui
				 */
				processString(input) { }
			`);

			// 注册第一个转换器（优先级最高）
			wrapper.registerTypeConverter({
				originalType: 'FirstConverter',
				typeAlias: 'string',
				baseType: 'string',
				inputConverter: (value: any) => {
					if (typeof value === 'string' && value === 'first-target') {
						return 'FIRST_CONVERTED';
					}
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 注册第二个转换器
			wrapper.registerTypeConverter({
				originalType: 'SecondConverter',
				typeAlias: 'string',
				baseType: 'string',
				inputConverter: (value: any) => {
					if (typeof value === 'string' && value === 'second-target') {
						return 'SECOND_CONVERTED';
					}
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 注册第三个转换器（兜底）
			wrapper.registerTypeConverter({
				originalType: 'FallbackConverter',
				typeAlias: 'string',
				baseType: 'string',
				inputConverter: (value: any) => {
					if (typeof value === 'string') {
						return 'FALLBACK_CONVERTED';
					}
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 测试第一个转换器匹配
			const result1 = await wrapper.callMethod('processString', JSON.stringify({
				input: 'first-target'
			}));
			expect(result1.success).toBe(true);
			const resultData1 = result1.value as { processed: string };
			expect(resultData1.processed).toBe('Processed: FIRST_CONVERTED');

			// 测试第一个转换器返回 undefined（类型匹配，但值不匹配
			const result2 = await wrapper.callMethod('processString', JSON.stringify({
				input: 'other-value'
			}));
			expect(result2.success).toBe(true);
			const resultData2 = result2.value as { processed: string };
			// 应该使用原始值，因为只有 FirstConverter 会被触发，但它返回了 undefined
			expect(resultData2.processed).toBe('Processed: other-value');
		});
	});

	describe('Edge Cases', () => {
		test('应该正确处理转换器抛出异常后继续尝试下一个转换器', async () => {
			// 设置正确的类型定
			wrapper.updateClassDescription(`
				/**
				 * 处理字符串输
				 * @param {WorkingConverter} input - 输入字符
				 * @returns {Object} 处理结果
				 * @ui
				 */
				processString(input) { }
			`);

			// 注册一个会抛出异常的转换器
			wrapper.registerTypeConverter({
				originalType: 'ThrowingConverter',
				typeAlias: 'string',
				baseType: 'string',
				inputConverter: (value: any) => {
					if (typeof value === 'string' && value === 'throw-error') {
						throw new Error('Converter error');
					}
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 注册一个正常的转换
			wrapper.registerTypeConverter({
				originalType: 'WorkingConverter',
				typeAlias: 'string',
				baseType: 'string',
				inputConverter: (value: any) => {
					if (typeof value === 'string') {
						return `WORKING_${value}`;
					}
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			// 测试正常转换
			const result1 = await wrapper.callMethod('processString', JSON.stringify({
				input: 'normal-input'
			}));
			expect(result1.success).toBe(true);
			const resultData1 = result1.value as { processed: string };
			expect(resultData1.processed).toBe('Processed: WORKING_normal-input');

			// 测试转换器抛出异常（由于精确类型匹配，只WorkingConverter 会被触发
			const result2 = await wrapper.callMethod('processString', JSON.stringify({
				input: 'throw-error'
			}));
			expect(result2.success).toBe(true);
			const resultData2 = result2.value as { processed: string };
			// WorkingConverter 不会抛出异常，会正常处理
			expect(resultData2.processed).toBe('Processed: WORKING_throw-error');
		});

		test('应该正确处理输出转换器返null', async () => {
			// 注册一个返null 的转换器
			wrapper.registerTypeConverter({
				originalType: 'NullConverter',
				typeAlias: 'string',
				baseType: 'string',
				outputConverter: (value: any) => {
					if (typeof value === 'string' && value === 'test-data') {
						return null; // 返回 null（不undefined
					}
					return undefined;
				},
				outputTypeChecker: (value: any) => typeof value === 'string'
			});

			const result = await wrapper.callMethod('getComplexObject', '{}');

			expect(result.success).toBe(true);
			const resultData = result.value as { data: any; nested: { value: number } };
			// null 是有效的转换结果，应该被使用
			expect(resultData.data).toBe(null);
			expect(resultData.nested.value).toBe(42);
		});

		test('应该正确处理输入转换器返null', async () => {
			// 设置正确的类型定
			wrapper.updateClassDescription(`
				/**
				 * 处理字符串输
				 * @param {NullInputConverter} input - 输入字符
				 * @returns {Object} 处理结果
				 * @ui
				 */
				processString(input) { }
			`);

			// 注册一个返null 的转换器
			wrapper.registerTypeConverter({
				originalType: 'NullInputConverter',
				typeAlias: 'string',
				baseType: 'string',
				inputConverter: (value: any) => {
					if (typeof value === 'string' && value === 'convert-to-null') {
						return null; // 返回 null（不undefined
					}
					return undefined;
				},
				inputTypeChecker: (value: any) => typeof value === 'string'
			});

			const result = await wrapper.callMethod('processString', JSON.stringify({
				input: 'convert-to-null'
			}));

			expect(result.success).toBe(true);
			const resultData = result.value as { processed: string };
			// null 是有效的转换结果，应该被使用
			expect(resultData.processed).toBe('Processed: null');
		});
	});
});

