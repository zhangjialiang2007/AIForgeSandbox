import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker - Zero Parameter Methods', () => {
	let wrapper: InstanceInvoker;

	// Test class with zero-parameter methods
	class TestClass {
		/**
		 * Get all scene objects
		 * @returns {string[]} Array of scene object names
		 * @public
		 */
		getAllSceneObjects(): string[] {
			return ['object1', 'object2', 'object3'];
		}

		/**
		 * Get current timestamp
		 * @returns {number} Current timestamp
		 * @public
		 */
		getCurrentTimestamp(): number {
			return Date.now();
		}

		/**
		 * Reset system
		 * @returns {boolean} Success status
		 * @public
		 */
		resetSystem(): boolean {
			return true;
		}
	}

	const jsdocClassDescription = `
/**
 * Get all scene objects
 * @returns {string[]} Array of scene object names
 * @public
 */
getAllSceneObjects() { }

/**
 * Get current timestamp
 * @returns {number} Current timestamp
 * @public
 */
getCurrentTimestamp() { }

/**
 * Reset system
 * @returns {boolean} Success status
 * @public
 */
resetSystem() { }
`;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
		const testInstance = new TestClass();
		wrapper.setInstance(testInstance);
		wrapper.updateClassDescription(jsdocClassDescription, { validateInterface: false });
	});

	describe('Zero Parameter Method Detection', () => {
		test('should detect zero-parameter methods correctly', () => {
			const methods = wrapper.getMethodNames();
			expect(methods).toContain('getAllSceneObjects');
			expect(methods).toContain('getCurrentTimestamp');
			expect(methods).toContain('resetSystem');
		});

		test('should generate correct schema for zero-parameter methods', () => {
			const methodInfo = wrapper.getMethodInfo('getAllSceneObjects');
			expect(methodInfo).toBeDefined();

			const inputSchema = JSON.parse(methodInfo!.inputJsonSchema);
			console.log('Zero-param method schema:', inputSchema);

			// Zero-parameter methods should have empty properties or no required fields
			expect(inputSchema.type).toBe('object');
			expect(inputSchema.properties).toEqual({});
			expect(inputSchema.required || []).toEqual([]);
		});
	});

	describe('Zero Parameter Method Calls', () => {
		test('should handle empty string parameters', async () => {
			const result = await wrapper.callMethod('getAllSceneObjects', '');
			console.log('Empty string result:', result);

			expect(result.success).toBe(true);
			expect(result.value).toEqual(['object1', 'object2', 'object3']);
		});

		test('should handle empty object parameters', async () => {
			const result = await wrapper.callMethod('getAllSceneObjects', '{}');
			console.log('Empty object result:', result);

			expect(result.success).toBe(true);
			expect(result.value).toEqual(['object1', 'object2', 'object3']);
		});

		test('should handle undefined parameters', async () => {
			const result = await wrapper.callMethod('getAllSceneObjects');
			console.log('Undefined params result:', result);

			expect(result.success).toBe(true);
			expect(result.value).toEqual(['object1', 'object2', 'object3']);
		});

		test('should work with all zero-parameter methods', async () => {
			const getAllResult = await wrapper.callMethod('getAllSceneObjects', '');
			expect(getAllResult.success).toBe(true);
			expect(getAllResult.value).toEqual(['object1', 'object2', 'object3']);

			const timestampResult = await wrapper.callMethod('getCurrentTimestamp', '{}');
			expect(timestampResult.success).toBe(true);
			expect(typeof timestampResult.value).toBe('number');

			const resetResult = await wrapper.callMethod('resetSystem');
			expect(resetResult.success).toBe(true);
			expect(resetResult.value).toBe(true);
		});
	});

	describe('Error Cases', () => {
		test('should reject non-empty parameters for zero-parameter methods', async () => {
			const result = await wrapper.callMethod('getAllSceneObjects', '{"invalidParam": "value"}');
			console.log('Invalid params result:', result);

			// This should fail because the method doesn't accept any parameters
			expect(result.success).toBe(false);
			expect(result.error).toContain('accepts no parameters');
		});
	});
});

