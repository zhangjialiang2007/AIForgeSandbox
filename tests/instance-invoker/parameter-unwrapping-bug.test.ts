import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试类，用于调试参数解包问题
 */
class ParameterUnwrappingTestClass {
	/**
	 * 播放指定动画（动画名为关键信息）
	 * @param {string} animationName - 动画名称（必填），可通过 getAnimationNames() 获取
	 * @param {Object} [options] - 播放选项
	 * @param {number} [options.times=1] - 循环次数
	 * @param {string} [options.loopType='Once'] - 循环类型 (Once, Repeat, PingPong)
	 * @param {number} [options.speed=1] - 播放速度
	 * @param {boolean} [options.reverse=false] - 是否反向播放
	 * @param {Function} [options.onComplete] - 播放完成回调
	 * @returns {any} 播放结果
	 * @scene
	 */
	playAnimation(animationName: string, options: any = {}): any {
		return {
			success: true,
			message: `Playing animation: ${animationName}`,
			receivedAnimationName: animationName,
			receivedAnimationNameType: typeof animationName,
			receivedOptions: options,
			receivedOptionsType: typeof options,
			isAnimationNameString: typeof animationName === 'string',
			isOptionsObject: typeof options === 'object' && options !== null
		};
	}

	/**
	 * 设置实体颜色（单参数方法用于对比）
	 * @param {string} color - 颜色值
	 * @returns {Object} 操作结果
	 * @ui
	 */
	setEntityColor(color: string): any {
		return {
			success: true,
			message: `Color set to ${color}`,
			receivedColor: color,
			receivedColorType: typeof color
		};
	}

	/**
	 * 创建实体（多参数方法用于对比）
	 * @param {string} name - 实体名称
	 * @param {string} type - 实体类型
	 * @param {Object} [properties] - 实体属性
	 * @returns {Object} 创建结果
	 * @ui
	 */
	createEntity(name: string, type: string, properties: any = {}): any {
		return {
			success: true,
			message: `Created entity: ${name} of type ${type}`,
			receivedName: name,
			receivedNameType: typeof name,
			receivedType: type,
			receivedTypeType: typeof type,
			receivedProperties: properties,
			receivedPropertiesType: typeof properties
		};
	}
}

describe('Parameter Unwrapping Bug Investigation', () => {
	let wrapper: InstanceInvoker;
	let testInstance: ParameterUnwrappingTestClass;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		testInstance = new ParameterUnwrappingTestClass();
		wrapper.setInstance(testInstance);

		wrapper.updateClassDescription(`
			/**
			 * 播放指定动画（动画名为关键信息）
			 * @param {string} animationName - 动画名称（必填），可通过 getAnimationNames() 获取
			 * @param {Object} [options] - 播放选项
			 * @param {number} [options.times=1] - 循环次数
			 * @param {string} [options.loopType='Once'] - 循环类型 (Once, Repeat, PingPong)
			 * @param {number} [options.speed=1] - 播放速度
			 * @param {boolean} [options.reverse=false] - 是否反向播放
			 * @param {Function} [options.onComplete] - 播放完成回调
			 * @returns {any} 播放结果
			 * @scene
			 */
			playAnimation(animationName, options) { }

			/**
			 * 设置实体颜色（单参数方法用于对比）
			 * @param {string} color - 颜色值
			 * @returns {Object} 操作结果
			 * @ui
			 */
			setEntityColor(color) { }

			/**
			 * 创建实体（多参数方法用于对比）
			 * @param {string} name - 实体名称
			 * @param {string} type - 实体类型
			 * @param {Object} [properties] - 实体属性
			 * @returns {Object} 创建结果
			 * @ui
			 */
			createEntity(name, type, properties) { }
		`);
	});

	test('BUG REPRODUCTION: playAnimation 参数解包问题', async () => {
		console.log('=== BUG REPRODUCTION: playAnimation 参数解包问题 ===');

		// 首先检查可用的方法
		const availableMethods = wrapper.getMethodsInfo();
		console.log('可用方法:', availableMethods.map((m: any) => m.name));

		const playAnimationMethod = availableMethods.find((m: any) => m.name === 'playAnimation');
		if (playAnimationMethod) {
			console.log('playAnimation 方法信息:', {
				name: playAnimationMethod.name,
				description: playAnimationMethod.description,
				inputJsonSchema: playAnimationMethod.inputJsonSchema
			});
		} else {
			console.log('❌ playAnimation 方法未找到!');
		}

		// 测试问题场景：LLM发送对象包装的参数
		console.log('\n--- 测试问题输入：{ animationName: "Scene" } ---');

		// 关键：使用原始对象转换为JSON字符串（模拟LLM发送的格式）
		const problematicInput = { animationName: "Scene" };
		const problematicInputJson = JSON.stringify(problematicInput);
		console.log('输入对象:', problematicInput);
		console.log('输入JSON字符串:', problematicInputJson);
		console.log('输入对象类型:', typeof problematicInput);

		const result = await wrapper.callMethod('playAnimation', problematicInputJson);
		console.log('调用结果:', JSON.stringify(result, null, 2));

		// 检查是否有错误
		if (!result.success) {
			console.log('❌ 方法调用失败:', result.error);
		} else if (!result.value || Object.keys(result.value).length === 0) {
			console.log('❌ 方法调用返回空结果，可能方法未被正确调用');
		}

		expect(result.success).toBe(true);

		const data = result.value as any;
		console.log('\n--- 参数接收分析 ---');
		console.log('animationName 接收到的值:', data.receivedAnimationName);
		console.log('animationName 接收到的类型:', data.receivedAnimationNameType);
		console.log('options 接收到的值:', JSON.stringify(data.receivedOptions));
		console.log('options 接收到的类型:', data.receivedOptionsType);
		console.log('animationName 是字符串吗?', data.isAnimationNameString);
		console.log('options 是对象吗?', data.isOptionsObject);

		// 期望的行为（目前可能失败）
		console.log('\n--- 期望 vs 实际 ---');
		console.log('期望 animationName:', '"Scene" (string)');
		console.log('实际 animationName:', JSON.stringify(data.receivedAnimationName), `(${data.receivedAnimationNameType})`);
		console.log('期望 options:', '{} (object)');
		console.log('实际 options:', JSON.stringify(data.receivedOptions), `(${data.receivedOptionsType})`);

		// 这些断言可能会失败，展示bug
		if (data.isAnimationNameString && data.receivedAnimationName === 'Scene') {
			console.log('✅ BUG FIXED: animationName 正确接收为字符串');
		} else {
			console.log('❌ BUG EXISTS: animationName 未正确解包');
		}

		if (data.isOptionsObject && JSON.stringify(data.receivedOptions) === '{}') {
			console.log('✅ BUG FIXED: options 正确接收为空对象');
		} else {
			console.log('❌ BUG EXISTS: options 参数不正确');
		}
	});

	test('对比测试：单参数方法的正常行为', async () => {
		console.log('=== 对比测试：单参数方法的正常行为 ===');

		// 测试单参数方法的对象输入
		console.log('\n--- 测试单参数方法：{ color: "#ff0000" } ---');
		const singleParamInput = { color: "#ff0000" };
		const singleParamInputJson = JSON.stringify(singleParamInput);

		const result = await wrapper.callMethod('setEntityColor', singleParamInputJson);
		console.log('单参数方法结果:', JSON.stringify(result, null, 2));

		expect(result.success).toBe(true);

		const data = result.value as any;
		console.log('\n--- 单参数方法分析 ---');
		console.log('color 接收到的值:', data.receivedColor);
		console.log('color 接收到的类型:', data.receivedColorType);

		// 单参数方法应该正确提取值
		expect(data.receivedColor).toBe('#ff0000');
		expect(data.receivedColorType).toBe('string');
	});

	test('对比测试：多参数方法的正常行为', async () => {
		console.log('=== 对比测试：多参数方法的正常行为 ===');

		// 测试多参数方法的对象输入
		console.log('\n--- 测试多参数方法：{ name: "Entity1", type: "Cube" } ---');
		const multiParamInput = { name: "Entity1", type: "Cube" };
		const multiParamInputJson = JSON.stringify(multiParamInput);

		const result = await wrapper.callMethod('createEntity', multiParamInputJson);
		console.log('多参数方法结果:', JSON.stringify(result, null, 2));

		expect(result.success).toBe(true);

		const data = result.value as any;
		console.log('\n--- 多参数方法分析 ---');
		console.log('name 接收到的值:', data.receivedName);
		console.log('name 接收到的类型:', data.receivedNameType);
		console.log('type 接收到的值:', data.receivedType);
		console.log('type 接收到的类型:', data.receivedTypeType);
		console.log('properties 接收到的值:', JSON.stringify(data.receivedProperties));
		console.log('properties 接收到的类型:', data.receivedPropertiesType);

		// 多参数方法应该正确分配参数
		expect(data.receivedName).toBe('Entity1');
		expect(data.receivedNameType).toBe('string');
		expect(data.receivedType).toBe('Cube');
		expect(data.receivedTypeType).toBe('string');
		expect(data.receivedPropertiesType).toBe('object');
	});
});
