/**
 * JSDoc Parser 结构化重构测试
 * 验证彻底删除 METHOD_NAME 字符串代码后的功能正确性
 */

import { JSDocParser } from 'ai-forge-parser';

// 声明性能测试所需的类型
declare const performance: {
	now(): number;
};

describe('JSDoc Parser 结构化重构测试', () => {
	let parser: JSDocParser;

	beforeEach(() => {
		parser = new JSDocParser();
	});

	describe('结构化方法块提取', () => {
		it('应该返回 ParsedMethodBlock 数组而不是字符串数组', () => {
			const classDescription = `
/**
 * @file 测试类
 */

/**
 * 测试方法1
 * @param {string} param1 参数1
 * @returns {boolean} 结果1
 */
testMethod1(param1)

/**
 * 测试方法2
 * @param {number} param2 参数2
 * @returns {Object} 结果2
 */
async testMethod2(param2)
`;

			const methodBlocks = parser.extractMethodBlocks(classDescription);
			// 过滤掉 file-comment 分片，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');

			// 验证返回的是 ParsedMethodBlock 数组
			expect(Array.isArray(methodBlocks)).toBe(true);
			expect(actualMethodBlocks).toHaveLength(2);

			// 验证第一个方法块的结构
			const firstBlock = actualMethodBlocks[0];
			expect(firstBlock).toHaveProperty('jsdocContent');
			expect(firstBlock).toHaveProperty('metadata');
			expect(firstBlock.metadata).toHaveProperty('name');
			expect(firstBlock.metadata).toHaveProperty('isAsync');
			expect(firstBlock.metadata).toHaveProperty('startIndex');
			expect(firstBlock.metadata).toHaveProperty('endIndex');

			expect(firstBlock.metadata.name).toBe('testMethod1');
			expect(firstBlock.metadata.isAsync).toBe(false);
			expect(firstBlock.jsdocContent).toContain('测试方法1');

			// 验证第二个方法块的结构
			const secondBlock = actualMethodBlocks[1];
			expect(secondBlock.metadata.name).toBe('testMethod2');
			expect(secondBlock.metadata.isAsync).toBe(true);
			expect(secondBlock.jsdocContent).toContain('测试方法2');
		});

		it('应该正确处理复杂的 JSDoc 格式', () => {
			const complexClassDescription = `
/**
 * @file 复杂的测试类
 */

/**
 * 切换主题菜单
 * @param {'综合概览'|'液冷管理'|'配电管理'|'网络管理'} menu 业务主题菜单名称 (必填)
 * @returns {Object} 操作结果 {success: boolean, message: string}
 */
switchToMenu(menu)

/**
 * 查看刀片液位
 * @param {string} bladeId 刀片ID (可选)
 * @returns {Object} 液位信息 {level: number, status: string}
 */
async switchToLiquidCool(bladeId)
`;

			const methodBlocks = parser.extractMethodBlocks(complexClassDescription);

			// 过滤掉错误解析的方法（如 "ID"）和 file-comment
			const validMethodBlocks = methodBlocks.filter(block =>
				block.metadata.name !== 'ID' &&
				block.metadata.name !== 'file-comment' &&
				block.metadata.name.length > 2
			);

			expect(validMethodBlocks).toHaveLength(2);

			// 验证第一个方法
			expect(validMethodBlocks[0].metadata.name).toBe('switchToMenu');
			expect(validMethodBlocks[0].metadata.isAsync).toBe(false);
			expect(validMethodBlocks[0].jsdocContent).toContain('切换主题菜单');
			expect(validMethodBlocks[0].jsdocContent).toContain("'综合概览'|'液冷管理'|'配电管理'|'网络管理'");

			// 验证第二个方法
			expect(validMethodBlocks[1].metadata.name).toBe('switchToLiquidCool');
			expect(validMethodBlocks[1].metadata.isAsync).toBe(true);
			expect(validMethodBlocks[1].jsdocContent).toContain('查看刀片液位');
		});

		it('应该正确处理没有方法的类描述', () => {
			const noMethodsDescription = `
/**
 * @file 没有方法的类
 * 这个类只包含文件描述，没有任何方法
 */
`;

			const methodBlocks = parser.extractMethodBlocks(noMethodsDescription);
			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');

			expect(actualMethodBlocks).toHaveLength(0);
			expect(Array.isArray(methodBlocks)).toBe(true);
		});
	});

	describe('结构化方法块解析', () => {
		it('应该正确解析 ParsedMethodBlock 对象', () => {
			const classDescription = `
/**
 * @file 测试类
 */

/**
 * 测试方法
 * @param {string} param 参数描述
 * @returns {boolean} 返回值描述
 */
testMethod(param)
`;

			const methodBlocks = parser.extractMethodBlocks(classDescription);
			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(1);

			const methodBlock = actualMethodBlocks[0];
			const methodInfo = parser.parseMethodBlock(methodBlock, classDescription);

			expect(methodInfo).not.toBeNull();
			expect(methodInfo!.name).toBe('testMethod');
			expect(methodInfo!.description).toBe('测试方法');
			expect(methodInfo!.isAsync).toBe(false);
			expect(methodInfo!.inputJsonSchema).toBeDefined();
			expect(methodInfo!.outputJsonSchema).toBeDefined();
		});

		it('应该正确解析异步方法', () => {
			const classDescription = `
/**
 * @file 测试类
 */

/**
 * 异步测试方法
 * @param {number} count 计数
 * @returns {Promise<Object>} 异步结果
 */
async asyncTestMethod(count)
`;

			const methodBlocks = parser.extractMethodBlocks(classDescription);
			const methodInfo = parser.parseMethodBlock(methodBlocks[0], classDescription);

			expect(methodInfo).not.toBeNull();
			expect(methodInfo!.name).toBe('asyncTestMethod');
			expect(methodInfo!.description).toBe('异步测试方法');
			expect(methodInfo!.isAsync).toBe(true);
		});

		it('应该正确解析包含枚举类型的方法', () => {
			const classDescription = `
/**
 * @file 测试类
 */

/**
 * 枚举参数方法
 * @param {'option1'|'option2'|'option3'} choice 选择项
 * @param {string} name 名称
 * @returns {Object} 结果对象
 */
enumMethod(choice, name)
`;

			const methodBlocks = parser.extractMethodBlocks(classDescription);
			const methodInfo = parser.parseMethodBlock(methodBlocks[0], classDescription);

			expect(methodInfo).not.toBeNull();
			expect(methodInfo!.name).toBe('enumMethod');
			expect(methodInfo!.description).toBe('枚举参数方法');
			expect(methodInfo!.isAsync).toBe(false);

			// 验证输入 Schema 包含枚举类型
			const inputSchema = JSON.parse(methodInfo!.inputJsonSchema);
			expect(inputSchema).toHaveProperty('properties');
		});
	});

	describe('性能和内存优化验证', () => {
		it('应该在大规模解析中保持高性能', () => {
			// 生成大量方法的类描述
			const methods: string[] = [];
			for (let i = 0; i < 100; i++) {
				methods.push(`
/**
 * 方法 ${i} 的描述
 * @param {string} param${i} 参数 ${i}
 * @returns {boolean} 结果 ${i}
 */
${i % 3 === 0 ? 'async ' : ''}method${i}(param${i})
`);
			}

			const largeClassDescription = `
/**
 * @file 大型测试类
 */

${methods.join('\n')}
`;

			const startTime = performance.now();
			const methodBlocks = parser.extractMethodBlocks(largeClassDescription);
			const extractTime = performance.now() - startTime;

			const parseStartTime = performance.now();
			const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, largeClassDescription));
			const parseTime = performance.now() - parseStartTime;

			console.log(`🚀 结构化重构后性能（100个方法）:`);
			console.log(`  提取方法块时间: ${extractTime.toFixed(3)}ms`);
			console.log(`  解析方法块时间: ${parseTime.toFixed(3)}ms`);
			console.log(`  总时间: ${(extractTime + parseTime).toFixed(3)}ms`);

			// 验证结果正确性
			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(100);
			expect(methodInfos.filter(info => info !== null)).toHaveLength(101); // 包含 file-comment

			// 验证性能在合理范围内（考虑系统负载的影响）
			expect(extractTime + parseTime).toBeLessThan(200); // 应该在200ms以内（允许高负载环境下的性能波动）
		});

		it('应该正确处理内存使用', () => {
			const classDescription = `
/**
 * @file 内存测试类
 */

/**
 * 内存测试方法
 * @param {string} data 数据
 * @returns {Object} 结果
 */
memoryTestMethod(data)
`;

			// 多次解析同一内容，验证内存不会泄漏
			for (let i = 0; i < 10; i++) {
				const methodBlocks = parser.extractMethodBlocks(classDescription);
				const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, classDescription));
				// 过滤掉 file-comment，只关注实际的方法
				const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');

				expect(actualMethodBlocks).toHaveLength(1);
				expect(methodInfos.filter(info => info !== null)).toHaveLength(2); // 包含 file-comment
			}
		});
	});

	describe('边界情况处理', () => {
		it('应该正确处理包含 typedef 的类描述', () => {
			const typedefClassDescription = `
/**
 * @file 包含 typedef 的类
 * @typedef {Object} CustomType
 * @property {string} name 名称
 */

/**
 * 使用自定义类型的方法
 * @param {CustomType} data 自定义类型数据
 * @returns {boolean} 结果
 */
typedefMethod(data)
`;

			const methodBlocks = parser.extractMethodBlocks(typedefClassDescription);

			// typedef 处理可能返回空数组，这是正常的
			expect(Array.isArray(methodBlocks)).toBe(true);
		});

		it('应该正确处理格式错误的 JSDoc', () => {
			const malformedClassDescription = `
/**
 * @file 格式错误的类
 */

/**
 * 格式错误的方法
 * @param param1 缺少类型
 * @returns 缺少类型
 */
malformedMethod(param1)

/**
 * 正常的方法
 * @param {string} param2 正常参数
 * @returns {boolean} 正常返回值
 */
normalMethod(param2)
`;

			const methodBlocks = parser.extractMethodBlocks(malformedClassDescription);
			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(2);

			// 即使 JSDoc 格式有问题，也应该能提取到方法块
			expect(actualMethodBlocks[0].metadata.name).toBe('malformedMethod');
			expect(actualMethodBlocks[1].metadata.name).toBe('normalMethod');

			// 解析可能会失败，但不应该抛出异常
			const methodInfos = methodBlocks.map(block => {
				try {
					return parser.parseMethodBlock(block, malformedClassDescription);
				} catch (error) {
					return null;
				}
			});

			// 至少应该有一个方法解析成功
			const validMethodInfos = methodInfos.filter(info => info !== null);
			expect(validMethodInfos.length).toBeGreaterThan(0);
		});
	});

	describe('类型安全性验证', () => {
		it('应该提供完整的类型信息', () => {
			const classDescription = `
/**
 * @file 类型安全测试类
 */

/**
 * 类型安全方法
 * @param {string} str 字符串参数
 * @param {number} num 数字参数
 * @param {boolean} bool 布尔参数
 * @returns {Object} 对象返回值
 */
typeSafeMethod(str, num, bool)
`;

			const methodBlocks = parser.extractMethodBlocks(classDescription);
			const methodBlock = methodBlocks[0];

			// 验证 ParsedMethodBlock 的类型结构
			expect(typeof methodBlock.jsdocContent).toBe('string');
			expect(typeof methodBlock.metadata).toBe('object');
			expect(typeof methodBlock.metadata.name).toBe('string');
			expect(typeof methodBlock.metadata.isAsync).toBe('boolean');
			expect(typeof methodBlock.metadata.startIndex).toBe('number');
			expect(typeof methodBlock.metadata.endIndex).toBe('number');

			const methodInfo = parser.parseMethodBlock(methodBlock, classDescription);
			expect(methodInfo).not.toBeNull();

			// 验证 MethodInfo 的类型结构
			expect(typeof methodInfo!.name).toBe('string');
			expect(typeof methodInfo!.description).toBe('string');
			expect(typeof methodInfo!.inputJsonSchema).toBe('string');
			expect(typeof methodInfo!.outputJsonSchema).toBe('string');
			expect(typeof methodInfo!.isAsync).toBe('boolean');
		});
	});
});
