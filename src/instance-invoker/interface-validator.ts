import {
	InterfaceValidationResult,
	InterfaceValidationErrorDetail,
	InterfaceValidationErrorType,
	ExpectedMethodSignature,
	ExpectedPropertySignature,
	InstanceMethodInfo
} from './types';

/**
 * 接口验证服务
 * 负责验证类实例是否实现了期望的接口
 */
export class InterfaceValidator {
	/**
	 * 验证类实例的接口完整性
	 * @param classInstance 要验证的类实例
	 * @param expectedMethods 期望的方法签名列表
	 * @param expectedProperties 期望的属性签名列表
	 * @returns 验证结果
	 */
	validateInterface(
		classInstance: unknown,
		expectedMethods: ExpectedMethodSignature[],
		expectedProperties: ExpectedPropertySignature[] = []
	): InterfaceValidationResult {
		const errors: InterfaceValidationErrorDetail[] = [];
		const missingMethods: string[] = [];
		const missingProperties: string[] = [];

		// 检查实例是否有效
		if (!classInstance || (typeof classInstance !== 'object' && typeof classInstance !== 'function')) {
			return this.createInvalidInstanceResult();
		}

		// 获取实例的实际方法和属性
		const actualMethods = this.getInstanceMethods(classInstance);
		const actualProperties = this.getInstanceProperties(classInstance);

		// 验证方法
		for (const expectedMethod of expectedMethods) {
			const validationError = this.validateMethod(classInstance, expectedMethod, actualMethods);
			if (validationError) {
				errors.push(validationError);
				missingMethods.push(expectedMethod.name);
			}
		}

		// 验证属性
		for (const expectedProperty of expectedProperties) {
			const validationError = this.validateProperty(classInstance, expectedProperty, actualProperties);
			if (validationError) {
				errors.push(validationError);
				missingProperties.push(expectedProperty.name);
			}
		}

		const isValid = errors.length === 0;

		return {
			isValid,
			errors,
			missingMethods,
			missingProperties,
			availableMethods: actualMethods,
			availableProperties: actualProperties
		};
	}

	/**
	 * 从 JSDoc 方法信息创建期望的方法签名
	 * @param methodsInfo JSDoc 解析的方法信息
	 * @returns 期望的方法签名列表
	 */
	createExpectedMethodSignatures(methodsInfo: Map<string, InstanceMethodInfo>): ExpectedMethodSignature[] {
		const signatures: ExpectedMethodSignature[] = [];

		for (const [methodName, methodInfo] of methodsInfo) {
			// 从 inputJsonSchema 解析参数信息
			const parameters = this.extractParametersFromSchema(methodInfo.inputJsonSchema);

			// 从 outputJsonSchema 解析返回类型
			const returnType = this.extractReturnTypeFromSchema(methodInfo.outputJsonSchema);

			signatures.push({
				name: methodName,
				parameters,
				returnType,
				isAsync: methodInfo.isAsync || false,
				description: methodInfo.description
			});
		}

		return signatures;
	}

	/**
	 * 从 JSON Schema 中提取参数信息
	 * @private
	 * @param inputJsonSchema 输入 JSON Schema 字符串
	 * @returns 参数列表
	 */
	private extractParametersFromSchema(inputJsonSchema: string): Array<{
		name: string;
		type: string;
		required: boolean;
		description?: string;
	}> {
		try {
			const schema = JSON.parse(inputJsonSchema);
			const parameters: Array<{
				name: string;
				type: string;
				required: boolean;
				description?: string;
			}> = [];

			// 处理对象类型的参数
			if (schema.type === 'object' && schema.properties) {
				const required = schema.required || [];

				for (const [paramName, paramSchema] of Object.entries(schema.properties)) {
					const param = paramSchema as Record<string, unknown>;
					parameters.push({
						name: paramName,
						type: param.type as string || 'unknown',
						required: required.includes(paramName),
						description: param.description as string
					});
				}
			}

			return parameters;
		} catch {
			// 如果解析失败，返回空参数列表
			return [];
		}
	}

	/**
	 * 从 JSON Schema 中提取返回类型
	 * @private
	 * @param outputJsonSchema 输出 JSON Schema 字符串
	 * @returns 返回类型字符串
	 */
	private extractReturnTypeFromSchema(outputJsonSchema: string): string {
		try {
			const schema = JSON.parse(outputJsonSchema);
			return schema.type || 'unknown';
		} catch {
			return 'unknown';
		}
	}

	/**
	 * 验证单个方法
	 * @private
	 */
	private validateMethod(
		classInstance: unknown,
		expectedMethod: ExpectedMethodSignature,
		actualMethods: string[]
	): InterfaceValidationErrorDetail | null {
		const methodName = expectedMethod.name;

		// 检查方法是否存在
		if (!actualMethods.includes(methodName)) {
			return {
				type: InterfaceValidationErrorType.MISSING_METHOD,
				name: methodName,
				expected: this.formatMethodSignature(expectedMethod)
			};
		}

		// 检查方法是否可调用
		const method = (classInstance as Record<string, unknown>)[methodName];
		if (typeof method !== 'function') {
			return {
				type: InterfaceValidationErrorType.TYPE_MISMATCH,
				name: methodName,
				expected: 'function',
				actual: typeof method
			};
		}

		// 检查方法签名（参数数量等）
		const signatureError = this.validateMethodSignature(method as (...args: unknown[]) => unknown, expectedMethod);
		if (signatureError) {
			return signatureError;
		}

		return null;
	}

	/**
	 * 验证单个属性
	 * @private
	 */
	private validateProperty(
		classInstance: unknown,
		expectedProperty: ExpectedPropertySignature,
		actualProperties: string[]
	): InterfaceValidationErrorDetail | null {
		const propertyName = expectedProperty.name;

		// 检查属性是否存在
		if (!actualProperties.includes(propertyName)) {
			return {
				type: InterfaceValidationErrorType.MISSING_PROPERTY,
				name: propertyName,
				expected: `${expectedProperty.type} ${propertyName}`
			};
		}

		return null;
	}

	/**
	 * 验证方法签名
	 * @private
	 */
	private validateMethodSignature(
		method: (...args: unknown[]) => unknown,
		expectedMethod: ExpectedMethodSignature
	): InterfaceValidationErrorDetail | null {
		// 检查参数数量（基础检查）
		const expectedParamCount = expectedMethod.parameters.filter(p => p.required).length;
		const actualParamCount = method.length;

		// 如果实际参数数量少于必需参数数量，可能有问题
		if (actualParamCount < expectedParamCount && expectedParamCount > 1) {
			return {
				type: InterfaceValidationErrorType.SIGNATURE_MISMATCH,
				name: expectedMethod.name,
				expected: `${expectedParamCount} required parameters`,
				actual: `${actualParamCount} parameters`
			};
		}

		return null;
	}

	/**
	 * 获取实例的所有方法名
	 * @private
	 */
	private getInstanceMethods(instance: unknown): string[] {
		const methods: string[] = [];

		if (!instance) {
			return methods;
		}

		// 获取实例自身的方法
		const obj = instance as Record<string, unknown>;
		for (const key in obj) {
			if (typeof obj[key] === 'function') {
				methods.push(key);
			}
		}

		// 获取原型链上的方法
		let proto = Object.getPrototypeOf(instance);
		while (proto && proto !== Object.prototype) {
			const descriptors = Object.getOwnPropertyDescriptors(proto);
			for (const [key, descriptor] of Object.entries(descriptors)) {
				if (key !== 'constructor' && typeof descriptor.value === 'function') {
					if (!methods.includes(key)) {
						methods.push(key);
					}
				}
			}
			proto = Object.getPrototypeOf(proto);
		}

		return methods.sort();
	}

	/**
	 * 获取实例的所有属性名
	 * @private
	 */
	private getInstanceProperties(instance: unknown): string[] {
		const properties: string[] = [];

		if (!instance) {
			return properties;
		}

		// 获取实例自身的属性
		const obj = instance as Record<string, unknown>;
		for (const key in obj) {
			if (typeof obj[key] !== 'function') {
				properties.push(key);
			}
		}

		// 获取原型链上的属性
		let proto = Object.getPrototypeOf(instance);
		while (proto && proto !== Object.prototype) {
			const descriptors = Object.getOwnPropertyDescriptors(proto);
			for (const [key, descriptor] of Object.entries(descriptors)) {
				if (key !== 'constructor' && typeof descriptor.value !== 'function') {
					if (!properties.includes(key)) {
						properties.push(key);
					}
				}
			}
			proto = Object.getPrototypeOf(proto);
		}

		return properties.sort();
	}

	/**
	 * 创建无效实例的验证结果
	 * @private
	 */
	private createInvalidInstanceResult(): InterfaceValidationResult {
		const error: InterfaceValidationErrorDetail = {
			type: InterfaceValidationErrorType.INVALID_INSTANCE,
			name: 'classInstance',
			expected: 'valid object or function',
			actual: 'null, undefined, or primitive value'
		};

		return {
			isValid: false,
			errors: [error],
			missingMethods: [],
			missingProperties: [],
			availableMethods: [],
			availableProperties: []
		};
	}

	/**
	 * 格式化方法签名
	 * @private
	 */
	private formatMethodSignature(method: ExpectedMethodSignature): string {
		const params = method.parameters.map(p =>
			`${p.name}${p.required ? '' : '?'}: ${p.type}`
		).join(', ');

		const asyncPrefix = method.isAsync ? 'async ' : '';
		return `${asyncPrefix}${method.name}(${params}): ${method.returnType}`;
	}




}
