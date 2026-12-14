import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试类，专门用于测试单参数方法的参数转换功能
 */
class SingleParameterTestClass {
	/**
	 * 设置实体颜色
	 * @param {string} color - 颜色值，支持十六进制颜色码（'#ff0000'）或颜色名称
	 * @returns {Object} 操作结果 {success: boolean, message: string}
	 * @ui
	 */
	setEntityColor(color: string): { success: boolean; message: string; color: string } {
		return {
			success: true,
			message: `Color set to ${color}`,
			color: color
		};
	}

	/**
	 * 设置透明
	 * @param {number} opacity - 透明度值，范围 0-1
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setOpacity(opacity: number): { success: boolean; opacity: number } {
		return {
			success: true,
			opacity: opacity
		};
	}

	/**
	 * 设置可见
	 * @param {boolean} visible - 是否可见
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setVisible(visible: boolean): { success: boolean; visible: boolean } {
		return {
			success: true,
			visible: visible
		};
	}

	/**
	 * 设置标签列表
	 * @param {string[]} tags - 标签数组
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setTags(tags: string[]): { success: boolean; tags: string[]; count: number } {
		return {
			success: true,
			tags: tags,
			count: tags.length
		};
	}

	/**
	 * 设置配置对象
	 * @param {Object} config - 配置对象
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setConfig(config: object): { success: boolean; config: object } {
		return {
			success: true,
			config: config
		};
	}

	/**
	 * 处理复杂对象
	 * @param {Object} data - 包含多个属性的复杂对象
	 * @returns {Object} 操作结果
	 * @ui
	 */
	processComplexObject(data: { name: string; value: number; active: boolean }): { success: boolean; processed: object } {
		return {
			success: true,
			processed: {
				...data,
				timestamp: Date.now()
			}
		};
	}
}

describe('InstanceInvoker - Single Parameter Methods', () => {
	let wrapper: InstanceInvoker;
	let testInstance: SingleParameterTestClass;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		testInstance = new SingleParameterTestClass();
		wrapper.setInstance(testInstance);

		// 更新类描
		wrapper.updateClassDescription(`
			/**
			 * 设置实体颜色
			 * @param {string} color - 颜色值，支持十六进制颜色码（'#ff0000'）或颜色名称
			 * @returns {Object} 操作结果 {success: boolean, message: string}
			 * @ui
			 */
			setEntityColor(color) { }

			/**
			 * 设置透明
			 * @param {number} opacity - 透明度值，范围 0-1
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setOpacity(opacity) { }

			/**
			 * 设置可见
			 * @param {boolean} visible - 是否可见
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setVisible(visible) { }

			/**
			 * 设置标签列表
			 * @param {string[]} tags - 标签数组
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setTags(tags) { }

			/**
			 * 设置配置对象
			 * @param {Object} config - 配置对象
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setConfig(config) { }

			/**
			 * 处理复杂对象
			 * @param {Object} data - 包含多个属性的复杂对象
			 * @returns {Object} 操作结果
			 * @ui
			 */
			processComplexObject(data) { }
		`);
	});

	describe('String Parameter Extraction', () => {
		test('应该从对象格式中提取字符串参', async () => {
			const result = await wrapper.callMethod('setEntityColor', JSON.stringify({
				color: '#FF0000'
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				message: 'Color set to #FF0000',
				color: '#FF0000'
			});
		});

		test('应该处理颜色名称字符', async () => {
			const result = await wrapper.callMethod('setEntityColor', JSON.stringify({
				color: 'red'
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				message: 'Color set to red',
				color: 'red'
			});
		});

		test('应该处理空字符串', async () => {
			const result = await wrapper.callMethod('setEntityColor', JSON.stringify({
				color: ''
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				message: 'Color set to ',
				color: ''
			});
		});
	});

	describe('Number Parameter Extraction', () => {
		test('应该从对象格式中提取数字参数', async () => {
			const result = await wrapper.callMethod('setOpacity', JSON.stringify({
				opacity: 0.5
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				opacity: 0.5
			});
		});

		test('应该处理整数', async () => {
			const result = await wrapper.callMethod('setOpacity', JSON.stringify({
				opacity: 1
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				opacity: 1
			});
		});

		test('应该处理零', async () => {
			const result = await wrapper.callMethod('setOpacity', JSON.stringify({
				opacity: 0
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				opacity: 0
			});
		});
	});

	describe('Boolean Parameter Extraction', () => {
		test('应该从对象格式中提取布尔参数 (true)', async () => {
			const result = await wrapper.callMethod('setVisible', JSON.stringify({
				visible: true
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				visible: true
			});
		});

		test('应该从对象格式中提取布尔参数 (false)', async () => {
			const result = await wrapper.callMethod('setVisible', JSON.stringify({
				visible: false
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				visible: false
			});
		});
	});

	describe('Array Parameter Extraction', () => {
		test('应该从对象格式中提取数组参数', async () => {
			const result = await wrapper.callMethod('setTags', JSON.stringify({
				tags: ['tag1', 'tag2', 'tag3']
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				tags: ['tag1', 'tag2', 'tag3'],
				count: 3
			});
		});

		test('应该处理空数', async () => {
			const result = await wrapper.callMethod('setTags', JSON.stringify({
				tags: []
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				tags: [],
				count: 0
			});
		});
	});

	describe('Object Parameter Extraction', () => {
		test('应该从对象格式中提取简单对象参', async () => {
			const result = await wrapper.callMethod('setConfig', JSON.stringify({
				config: { theme: 'dark', language: 'en' }
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				config: { theme: 'dark', language: 'en' }
			});
		});

		test('应该处理复杂对象参数', async () => {
			const result = await wrapper.callMethod('processComplexObject', JSON.stringify({
				data: { name: 'test', value: 42, active: true }
			}));

			expect(result.success).toBe(true);
			const resultData = result.value as { success: boolean; processed: { name: string; value: number; active: boolean; timestamp: number } };
			expect(resultData.success).toBe(true);
			expect(resultData.processed.name).toBe('test');
			expect(resultData.processed.value).toBe(42);
			expect(resultData.processed.active).toBe(true);
			expect(typeof resultData.processed.timestamp).toBe('number');
		});

		test('应该处理嵌套对象', async () => {
			const complexConfig = {
				ui: { theme: 'dark', fontSize: 14 },
				api: { timeout: 5000, retries: 3 },
				features: { autoSave: true, notifications: false }
			};

			const result = await wrapper.callMethod('setConfig', JSON.stringify({
				config: complexConfig
			}));

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				config: complexConfig
			});
		});
	});

	describe('Error Handling', () => {
		test('应该处理参数名不匹配的情', async () => {
			const result = await wrapper.callMethod('setEntityColor', JSON.stringify({
				wrongParamName: '#FF0000'
			}));

			// 这种情况下，系统应该将整个对象作为参数传
			// 因为参数名不匹配，所以不会进行参数提
			expect(result.success).toBe(true);
			const resultData = result.value as { success: boolean; message: string; color: any };
			expect(resultData.color).toEqual({ wrongParamName: '#FF0000' });
		});

		test('应该处理多个属性的对象（不是单参数格式', async () => {
			const result = await wrapper.callMethod('setEntityColor', JSON.stringify({
				color: '#FF0000',
				opacity: 0.5
			}));

			// 当对象有多个属性时，应该将整个对象作为参数传
			expect(result.success).toBe(true);
			const resultData = result.value as { success: boolean; message: string; color: any };
			expect(resultData.color).toEqual({ color: '#FF0000', opacity: 0.5 });
		});

		test('应该处理无效的JSON格式', async () => {
			const result = await wrapper.callMethod('setEntityColor', 'invalid json');

			// 对于单参数方法，无效JSON应该被当作字符串处理
			expect(result.success).toBe(true);
			const resultData = result.value as { success: boolean; message: string; color: any };
			expect(resultData.color).toBe('invalid json');
		});

		test('应该处理空对', async () => {
			const result = await wrapper.callMethod('setEntityColor', JSON.stringify({}));

			// 空对象应该被当作参数传
			expect(result.success).toBe(true);
			const resultData = result.value as { success: boolean; message: string; color: any };
			expect(resultData.color).toEqual({});
		});
	});

	describe('Backward Compatibility', () => {
		test('应该支持直接传递参数值（非对象格式）', async () => {
			const result = await wrapper.callMethod('setEntityColor', '"#FF0000"');

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				message: 'Color set to #FF0000',
				color: '#FF0000'
			});
		});

		test('应该支持传递数字', async () => {
			const result = await wrapper.callMethod('setOpacity', '0.75');

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				opacity: 0.75
			});
		});

		test('应该支持传递布尔', async () => {
			const result = await wrapper.callMethod('setVisible', 'true');

			expect(result.success).toBe(true);
			expect(result.value).toEqual({
				success: true,
				visible: true
			});
		});
	});

	describe('JSDoc Integration and Schema Generation', () => {
		test('应该为单参数方法生成正确的JSON Schema', () => {
			const methods = wrapper.getMethodNames();
			expect(methods).toContain('setEntityColor');
			expect(methods).toContain('setOpacity');
			expect(methods).toContain('setVisible');
		});

		test('应该正确识别单参数方法的参数', () => {
			const colorMethodInfo = wrapper.getMethodInfo('setEntityColor');
			expect(colorMethodInfo).toBeDefined();

			if (colorMethodInfo) {
				const schema = JSON.parse(colorMethodInfo.inputJsonSchema);
				expect(schema.type).toBe('object');
				expect(schema.properties).toBeDefined();
				expect(Object.keys(schema.properties)).toEqual(['color']);
				expect(schema.properties.color.type).toBe('string');
			}
		});

		test('应该正确处理不同类型的单参数方法', () => {
			const opacityMethodInfo = wrapper.getMethodInfo('setOpacity');
			const visibleMethodInfo = wrapper.getMethodInfo('setVisible');
			const tagsMethodInfo = wrapper.getMethodInfo('setTags');

			expect(opacityMethodInfo).toBeDefined();
			expect(visibleMethodInfo).toBeDefined();
			expect(tagsMethodInfo).toBeDefined();

			if (opacityMethodInfo) {
				const schema = JSON.parse(opacityMethodInfo.inputJsonSchema);
				expect(schema.properties.opacity.type).toBe('number');
			}

			if (visibleMethodInfo) {
				const schema = JSON.parse(visibleMethodInfo.inputJsonSchema);
				expect(schema.properties.visible.type).toBe('boolean');
			}

			if (tagsMethodInfo) {
				const schema = JSON.parse(tagsMethodInfo.inputJsonSchema);
				expect(schema.properties.tags.type).toBe('array');
				expect(schema.properties.tags.items.type).toBe('string');
			}
		});

		test('应该保持JSDoc注释中的描述信息', () => {
			const colorMethodInfo = wrapper.getMethodInfo('setEntityColor');

			if (colorMethodInfo) {
				const schema = JSON.parse(colorMethodInfo.inputJsonSchema);
				expect(schema.properties.color.description).toContain('颜色');
			}
		});
	});
});

