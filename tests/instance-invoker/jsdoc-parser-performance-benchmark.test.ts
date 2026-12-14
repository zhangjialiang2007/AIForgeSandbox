/**
 * JSDoc Parser 性能基准测试
 * 用于量化字符串拼接方式的性能开销和优化效果
 */

import { JSDocParser } from 'ai-forge-parser';

// 声明 performance 和 process 类型（用于性能测试）
declare const performance: {
	now(): number;
};

declare const process: {
	memoryUsage(): {
		heapUsed: number;
		heapTotal: number;
		external: number;
		rss: number;
	};
};

describe('JSDoc Parser 性能基准测试', () => {
	let parser: JSDocParser;

	beforeEach(() => {
		parser = new JSDocParser();
	});

	/**
	 * 生成大量方法的测试数据
	 */
	function generateLargeClassDescription(methodCount: number): string {
		const methods: string[] = [];

		for (let i = 0; i < methodCount; i++) {
			methods.push(`
/**
 * 方法 ${i} 的描述
 * @param {string} param${i} 参数 ${i} 的描述
 * @param {number} count${i} 计数参数 ${i}
 * @returns {Object} 返回结果 {success: boolean, data: any}
 */
${i % 3 === 0 ? 'async ' : ''}method${i}(param${i}, count${i})
`);
		}

		return `
/**
 * @file 性能测试类
 */

${methods.join('\n')}
`;
	}

	describe('当前字符串拼接方式性能测试', () => {
		it('应该测量小规模方法解析性能（10个方法）', () => {
			const classDescription = generateLargeClassDescription(10);

			const startTime = performance.now();
			const methodBlocks = parser.extractMethodBlocks(classDescription);
			const extractTime = performance.now() - startTime;

			const parseStartTime = performance.now();
			const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, classDescription));
			const parseTime = performance.now() - parseStartTime;

			console.log(`📊 小规模测试（10个方法）:`);
			console.log(`  提取方法块时间: ${extractTime.toFixed(3)}ms`);
			console.log(`  解析方法块时间: ${parseTime.toFixed(3)}ms`);
			console.log(`  总时间: ${(extractTime + parseTime).toFixed(3)}ms`);
			console.log(`  平均每个方法: ${((extractTime + parseTime) / 10).toFixed(3)}ms`);

			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(10);
			expect(methodInfos.filter(info => info !== null)).toHaveLength(11); // 包含 file-comment
		});

		it('应该测量中等规模方法解析性能（50个方法）', () => {
			const classDescription = generateLargeClassDescription(50);

			const startTime = performance.now();
			const methodBlocks = parser.extractMethodBlocks(classDescription);
			const extractTime = performance.now() - startTime;

			const parseStartTime = performance.now();
			const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, classDescription));
			const parseTime = performance.now() - parseStartTime;

			console.log(`📊 中等规模测试（50个方法）:`);
			console.log(`  提取方法块时间: ${extractTime.toFixed(3)}ms`);
			console.log(`  解析方法块时间: ${parseTime.toFixed(3)}ms`);
			console.log(`  总时间: ${(extractTime + parseTime).toFixed(3)}ms`);
			console.log(`  平均每个方法: ${((extractTime + parseTime) / 50).toFixed(3)}ms`);

			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(50);
			expect(methodInfos.filter(info => info !== null)).toHaveLength(51); // 包含 file-comment
		});

		it('应该测量大规模方法解析性能（100个方法）', () => {
			const classDescription = generateLargeClassDescription(100);

			const startTime = performance.now();
			const methodBlocks = parser.extractMethodBlocks(classDescription);
			const extractTime = performance.now() - startTime;

			const parseStartTime = performance.now();
			const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, classDescription));
			const parseTime = performance.now() - parseStartTime;

			console.log(`📊 大规模测试（100个方法）:`);
			console.log(`  提取方法块时间: ${extractTime.toFixed(3)}ms`);
			console.log(`  解析方法块时间: ${parseTime.toFixed(3)}ms`);
			console.log(`  总时间: ${(extractTime + parseTime).toFixed(3)}ms`);
			console.log(`  平均每个方法: ${((extractTime + parseTime) / 100).toFixed(3)}ms`);

			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(100);
			expect(methodInfos.filter(info => info !== null)).toHaveLength(101); // 包含 file-comment
		});

		it('应该测量超大规模方法解析性能（500个方法）', () => {
			const classDescription = generateLargeClassDescription(500);

			const startTime = performance.now();
			const methodBlocks = parser.extractMethodBlocks(classDescription);
			const extractTime = performance.now() - startTime;

			const parseStartTime = performance.now();
			const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, classDescription));
			const parseTime = performance.now() - parseStartTime;

			console.log(`📊 超大规模测试（500个方法）:`);
			console.log(`  提取方法块时间: ${extractTime.toFixed(3)}ms`);
			console.log(`  解析方法块时间: ${parseTime.toFixed(3)}ms`);
			console.log(`  总时间: ${(extractTime + parseTime).toFixed(3)}ms`);
			console.log(`  平均每个方法: ${((extractTime + parseTime) / 500).toFixed(3)}ms`);

			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(500);
			expect(methodInfos.filter(info => info !== null)).toHaveLength(501); // 包含 file-comment
		});
	});

	describe('字符串操作开销分析', () => {
		it('应该分析字符串拼接的内存使用', () => {
			const classDescription = generateLargeClassDescription(100);

			// 测量内存使用（近似）
			const initialMemory = process.memoryUsage();

			const methodBlocks = parser.extractMethodBlocks(classDescription);

			const afterExtractionMemory = process.memoryUsage();

			const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, classDescription));

			const finalMemory = process.memoryUsage();

			const extractionMemoryDelta = afterExtractionMemory.heapUsed - initialMemory.heapUsed;
			const parsingMemoryDelta = finalMemory.heapUsed - afterExtractionMemory.heapUsed;

			console.log(`🧠 内存使用分析（100个方法）:`);
			console.log(`  提取阶段内存增长: ${(extractionMemoryDelta / 1024 / 1024).toFixed(2)}MB`);
			console.log(`  解析阶段内存增长: ${(parsingMemoryDelta / 1024 / 1024).toFixed(2)}MB`);
			console.log(`  总内存增长: ${((finalMemory.heapUsed - initialMemory.heapUsed) / 1024 / 1024).toFixed(2)}MB`);

			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(100);
			expect(methodInfos.filter(info => info !== null)).toHaveLength(101); // 包含 file-comment
		});

		it('应该分析正则表达式匹配的性能开销', () => {
			const classDescription = generateLargeClassDescription(100);
			const methodBlocks = parser.extractMethodBlocks(classDescription);

			// 测量正则表达式匹配时间
			const regexStartTime = performance.now();

			let totalMatches = 0;
			for (const block of methodBlocks) {
				// 🚀 现在使用结构化数据，无需正则表达式匹配
				if (block.metadata.name) totalMatches++;
				if (typeof block.metadata.isAsync === 'boolean') totalMatches++;
				if (block.jsdocContent) totalMatches++;
			}

			const regexTime = performance.now() - regexStartTime;

			console.log(`🔍 正则表达式性能分析（100个方法）:`);
			console.log(`  正则匹配总时间: ${regexTime.toFixed(3)}ms`);
			console.log(`  总匹配次数: ${totalMatches}`);
			console.log(`  平均每次匹配: ${(regexTime / totalMatches).toFixed(6)}ms`);

			expect(totalMatches).toBeGreaterThan(200); // 至少每个方法 2 次匹配
		});
	});

	describe('重复解析性能测试', () => {
		it('应该测量重复解析同一内容的性能', () => {
			const classDescription = generateLargeClassDescription(50);

			const times: number[] = [];

			// 重复解析 10 次
			for (let i = 0; i < 10; i++) {
				const startTime = performance.now();
				const methodBlocks = parser.extractMethodBlocks(classDescription);
				const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, classDescription));
				const endTime = performance.now();

				times.push(endTime - startTime);
			}

			const avgTime = times.reduce((sum, time) => sum + time, 0) / times.length;
			const minTime = Math.min(...times);
			const maxTime = Math.max(...times);

			console.log(`🔄 重复解析性能分析（50个方法，10次重复）:`);
			console.log(`  平均时间: ${avgTime.toFixed(3)}ms`);
			console.log(`  最短时间: ${minTime.toFixed(3)}ms`);
			console.log(`  最长时间: ${maxTime.toFixed(3)}ms`);
			console.log(`  时间变化: ${((maxTime - minTime) / avgTime * 100).toFixed(1)}%`);

			expect(times).toHaveLength(10);
			expect(avgTime).toBeGreaterThan(0);
		});
	});

	describe('边界情况性能测试', () => {
		it('应该测量包含复杂 JSDoc 的方法解析性能', () => {
			const complexClassDescription = `
/**
 * @file 复杂 JSDoc 测试类
 */

/**
 * 复杂方法描述，包含多行文本和特殊字符
 * 这是一个非常详细的描述，包含了各种特殊字符：@#$%^&*()
 * 还包含了多行内容和复杂的格式
 * 
 * @param {string|number|boolean} complexParam 复杂参数类型
 * @param {Array<{id: string, name: string, data: {value: number, meta: any}}>} arrayParam 复杂数组参数
 * @param {Object} objectParam 对象参数
 * @param {Object} objectParam.nested 嵌套对象
 * @param {string} objectParam.nested.value 嵌套值
 * @returns {Promise<{success: boolean, data: Array<{id: string, result: any}>, error?: string}>} 复杂返回类型
 * @throws {Error} 可能抛出的错误
 * @example
 * // 使用示例
 * const result = await complexMethod('test', [{id: '1', name: 'test', data: {value: 1, meta: {}}}], {nested: {value: 'test'}});
 * @since 1.0.0
 * @deprecated 使用 newComplexMethod 替代
 */
async complexMethod(complexParam, arrayParam, objectParam)

/**
 * 另一个复杂方法
 * @param {string} param1 参数1
 * @param {number} param2 参数2
 * @returns {Object} 返回对象
 */
simpleMethod(param1, param2)
`;

			const startTime = performance.now();
			const methodBlocks = parser.extractMethodBlocks(complexClassDescription);
			const extractTime = performance.now() - startTime;

			const parseStartTime = performance.now();
			const methodInfos = methodBlocks.map(block => parser.parseMethodBlock(block, complexClassDescription));
			const parseTime = performance.now() - parseStartTime;

			console.log(`🧩 复杂 JSDoc 性能测试:`);
			console.log(`  提取方法块时间: ${extractTime.toFixed(3)}ms`);
			console.log(`  解析方法块时间: ${parseTime.toFixed(3)}ms`);
			console.log(`  总时间: ${(extractTime + parseTime).toFixed(3)}ms`);

			// 过滤掉 file-comment，只关注实际的方法
			const actualMethodBlocks = methodBlocks.filter(block => block.metadata.name !== 'file-comment');
			expect(actualMethodBlocks).toHaveLength(2);
			expect(methodInfos.filter(info => info !== null)).toHaveLength(3); // 包含 file-comment
		});
	});
});
