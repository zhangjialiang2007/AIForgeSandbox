import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker - 文件元数据缓存性能测试', () => {
	let wrapper: InstanceInvoker;

	beforeEach(() => {
		wrapper = new InstanceInvoker();
	});

	test('应该缓存文件元数据，避免重复解析', () => {
		const jsdocContent = `
/**
 * @file 性能测试文件
 * @author Test Author
 * @since 2025-08-11
 * @license MIT
 * @version 1.0.0
 * @module TestModule
 * @namespace Test.Namespace
 * @api-category test
 * @complexity low
 * @performance high
 */

/**
 * 测试方法
 * @param {string} input - 输入参数
 * @returns {string} 输出结果
 */
testMethod(params) { }
		`;

		wrapper.updateClassDescription(jsdocContent, { validateInterface: false });

		// 第一次调- 应该解析并缓
		const start1 = performance.now();
		const metadata1 = wrapper.getFileMetadata();
		const time1 = performance.now() - start1;

		// 第二次调- 应该使用缓存
		const start2 = performance.now();
		const metadata2 = wrapper.getFileMetadata();
		const time2 = performance.now() - start2;

		// 第三次调- 应该使用缓存
		const start3 = performance.now();
		const metadata3 = wrapper.getFileMetadata();
		const time3 = performance.now() - start3;

		// 验证结果一致
		expect(metadata1).toEqual(metadata2);
		expect(metadata2).toEqual(metadata3);
		expect(metadata1).toBe(metadata2); // 应该是同一个对象引
		expect(metadata2).toBe(metadata3); // 应该是同一个对象引

		// 验证缓存效果（第二次和第三次调用应该明显更快
		console.log(`第一次调用时 ${time1.toFixed(3)}ms`);
		console.log(`第二次调用时 ${time2.toFixed(3)}ms`);
		console.log(`第三次调用时 ${time3.toFixed(3)}ms`);

		// 缓存调用应该比第一次调用快很多
		expect(time2).toBeLessThan(time1 * 0.5); // 至少0%
		expect(time3).toBeLessThan(time1 * 0.5); // 至少0%

		// 验证元数据内
		expect(metadata1.fileDescription).toBe('性能测试文件');
		expect(metadata1.author).toBe('Test Author');
		expect(metadata1.customTags['api-category']).toBe('test');
	});

	test('应该在更新类描述后清除缓', () => {
		const jsdocContent1 = `
/**
 * @file 第一个文
 * @author Author 1
 */

testMethod() { }
		`;

		const jsdocContent2 = `
/**
 * @file 第二个文
 * @author Author 2
 */

testMethod() { }
		`;

		// 设置第一个内容并获取元数
		wrapper.updateClassDescription(jsdocContent1, { validateInterface: false });
		const metadata1 = wrapper.getFileMetadata();
		expect(metadata1.fileDescription).toBe('第一个文');
		expect(metadata1.author).toBe('Author 1');

		// 更新内容
		wrapper.updateClassDescription(jsdocContent2, { validateInterface: false });
		const metadata2 = wrapper.getFileMetadata();
		expect(metadata2.fileDescription).toBe('第二个文');
		expect(metadata2.author).toBe('Author 2');

		// 验证缓存已被清除（不是同一个对象引用）
		expect(metadata1).not.toBe(metadata2);
	});

	test('应该在调clear() 后清除缓', () => {
		const jsdocContent = `
/**
 * @file 清除测试文件
 * @author Test Author
 */

testMethod() { }
		`;

		wrapper.updateClassDescription(jsdocContent, { validateInterface: false });
		const metadata1 = wrapper.getFileMetadata();
		expect(metadata1.fileDescription).toBe('清除测试文件');

		// 清除所有信
		wrapper.clear();
		const metadata2 = wrapper.getFileMetadata();

		// 验证缓存已被清除
		expect(metadata1).not.toBe(metadata2);
		expect(metadata2.fileDescription).toBe(''); // 空内
	});

	test('getFileDescription 应该利用缓存机制', () => {
		const jsdocContent = `
/**
 * @file 描述缓存测试
 * @author Test Author
 */

testMethod() { }
		`;

		wrapper.updateClassDescription(jsdocContent, { validateInterface: false });

		// 多次调用 getFileDescription
		const start = performance.now();
		for (let i = 0; i < 100; i++) {
			const description = wrapper.getFileDescription();
			expect(description).toBe('描述缓存测试');
		}
		const totalTime = performance.now() - start;

		console.log(`100getFileDescription 调用总时 ${totalTime.toFixed(3)}ms`);
		console.log(`平均每次调用时间: ${(totalTime / 100).toFixed(3)}ms`);

		// 100次调用应该很快完成（利用缓存
		expect(totalTime).toBeLessThan(100); // 总时间应该少100ms（考虑CI环境性能差异
	});

	test('标准标签列表应该使用静态缓', () => {
		const jsdocContent = `
/**
 * @file 标签测试文件
 * @author Test Author
 * @param 这不是自定义标签
 * @returns 这也不是自定义标
 * @custom-tag 这是自定义标
 * @another-custom 这也是自定义标签
 */

testMethod() { }
		`;

		wrapper.updateClassDescription(jsdocContent, { validateInterface: false });
		const metadata = wrapper.getFileMetadata();

		// 验证标准标签没有被当作自定义标签
		expect(metadata.customTags['param']).toBeUndefined();
		expect(metadata.customTags['returns']).toBeUndefined();
		expect(metadata.customTags['author']).toBeUndefined();
		expect(metadata.customTags['file']).toBeUndefined();

		// 验证自定义标签被正确识别
		expect(metadata.customTags['custom-tag']).toBe('这是自定义标');
		expect(metadata.customTags['another-custom']).toBe('这也是自定义标签');
	});
});

