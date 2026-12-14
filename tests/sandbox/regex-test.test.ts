import { ScriptSandbox, createSandbox } from '@/sandbox';

describe('Regex Test', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	test('应该能够处理简单的正则表达式', async () => {
		const code = `
const regex = /test/;
return regex.test('test');
        `;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'simple-regex-test'
		});

		console.log('简单正则表达式测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(true);
	});

	test('应该能够处理包含转义字符的正则表达式', async () => {
		const code = `
const regex = /\\d+/;
return regex.test('123');
        `;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'escape-regex-test'
		});

		console.log('转义字符正则表达式测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(true);
	});

	test('应该能够处理复杂的正则表达式', async () => {
		const code = `
const regex = /^[0-9+\\-*/\\.\\s]+$/;
return regex.test('2 + 3');
        `;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'complex-regex-test'
		});

		console.log('复杂正则表达式测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(true);
	});

	// 添加全面的注释测试用例
	test('应该正确处理各种类型的注释', async () => {
		const code = `
			// 单行注释 - 基本测试
			const a = 10; // 行尾注释

			/* 多行注释
			   可以跨越多行
			   包含各种字符：!@#$%^&*()_+-={}[]|\\:";'<>?,./ */
			const b = 20;

			// 注释中包含中文：这是一个测试注释，包含中文字符
			const c = a + b; // 计算结果：30

			/* 注释中包含代码样式的内容
			   if (condition) {
			       console.log("这不是真正的代码");
			   }
			*/

			return c;
		`;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'comment-test'
		});

		console.log('注释测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(30);
	});

	test('应该正确处理除法运算符和注释的组合', async () => {
		const code = `
			// 测试除法运算符和注释的各种组合
			const result1 = 100 / 5; // 基本除法：20
			const result2 = 50 / 2 / 5; // 连续除法：5
			const result3 = (60 / 3) / 4; // 带括号的除法：5

			/* 复杂的数学表达式 */
			const result4 = 100 / 4 + 50 / 2; // 混合运算：50

			// 对象中的除法运算
			const obj = {
				value1: 80 / 4, // 对象属性中的除法：20
				value2: 90 / 3 // 另一个属性：30
			};

			return {
				result1, // 20
				result2, // 5
				result3, // 5
				result4, // 50
				obj     // {value1: 20, value2: 30}
			};
		`;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'division-comment-test'
		});

		console.log('除法运算符和注释组合测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toEqual({
			result1: 20,
			result2: 5,
			result3: 5,
			result4: 50,
			obj: { value1: 20, value2: 30 }
		});
	});

	test('应该正确处理注释中包含特殊字符', async () => {
		const code = `
			// 注释中包含正则表达式样式：/pattern/flags
			const regex1 = /test/g;

			/* 注释中包含各种符号：
			   !@#$%^&*()_+-={}[]|\\:";'<>?,./
			   还有一些特殊字符：～！＠＃￥％……＆＊（）——＋
			*/
			const value1 = 42;

			// 注释中包含URL：https://example.com/path?param=value&other=123
			const value2 = value1 / 2; // 除法运算：21

			/* 注释中包含JSON样式：
			   {"key": "value", "number": 123, "array": [1, 2, 3]}
			*/
			const value3 = value2 * 2; // 乘法运算：42

			// 注释中包含代码片段：if (x > 0) { return x / 2; }
			return value1 + value2 + value3; // 总和：105
		`;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'special-char-comment-test'
		});

		console.log('特殊字符注释测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(105);
	});

	test('应该正确处理嵌套注释和复杂表达式', async () => {
		const code = `
			// 外层注释：开始复杂的计算
			function complexCalculation(x, y) {
				/* 内部函数注释：
				   这个函数执行复杂的数学运算
				   包括除法、乘法和加法 */

				const step1 = x / 2; // 第一步：除以2
				const step2 = y * 3; // 第二步：乘以3
				const step3 = step1 + step2; // 第三步：相加

				/* 返回结果注释：
				   最终结果是 (x/2) + (y*3) */
				return step3; // 返回计算结果
			}

			// 测试函数调用
			const result = complexCalculation(20, 10); // 应该得到 40

			/* 验证结果：
			   20/2 + 10*3 = 10 + 30 = 40 */
			return result;
		`;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'nested-comment-test'
		});

		console.log('嵌套注释和复杂表达式测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(40);
	});

	test('应该正确处理注释和正则表达式的混合使用', async () => {
		const code = `
			// 正则表达式测试函数
			function testRegexWithComments(input) {
				// 数字验证正则：只允许数字
				const numberRegex = /^\\d+$/; // 匹配纯数字

				/* 邮箱验证正则：
				   匹配基本的邮箱格式 */
				const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$/;

				// 电话号码正则：匹配中国手机号
				const phoneRegex = /^1[3-9]\\d{9}$/; // 11位手机号

				/* 复杂的表达式正则：
				   匹配数学表达式 */
				const mathRegex = /^[0-9+\\-*/\\s().]+$/; // 数学表达式

				// 根据输入类型进行验证（优先匹配更具体的模式）
				if (phoneRegex.test(input)) {
					return 'phone'; // 手机号
				} else if (emailRegex.test(input)) {
					return 'email'; // 邮箱格式
				} else if (mathRegex.test(input)) {
					return 'math'; // 数学表达式
				} else if (numberRegex.test(input)) {
					return 'number'; // 纯数字
				} else {
					return 'unknown'; // 未知格式
				}
			}

			// 测试各种输入
			const results = {
				test1: testRegexWithComments('12345'), // 数字
				test2: testRegexWithComments('test@example.com'), // 邮箱
				test3: testRegexWithComments('13812345678'), // 手机号
				test4: testRegexWithComments('1 + 2 * 3'), // 数学表达式
			};

			return results;
		`;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'regex-comment-mix-test'
		});

		console.log('正则表达式和注释混合测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toEqual({
			test1: 'math',
			test2: 'email',
			test3: 'phone',
			test4: 'math'
		});
	});

	test('应该正确处理边缘情况的注释', async () => {
		const code = `
			// 测试各种边缘情况的注释

			const a = 5; /* 行内多行注释 */ const b = 10;

			// 注释后紧跟除法：下面是除法运算
			const result1 = a / b; // 结果：0.5

			/* 注释中包含除法符号：a/b 表示除法 */
			const result2 = 20 / 4; // 实际除法：5

			// 连续的单行注释
			// 第一行注释
			// 第二行注释
			// 第三行注释
			const result3 = 30 / 6; // 除法结果：5

			/* 多行注释中包含单行注释样式
			   // 这不是真正的单行注释
			   // 而是多行注释的内容
			*/
			const result4 = 40 / 8; // 最后的除法：5

			// 注释中包含各种斜杠：/ \\ // /* */ /pattern/
			return result1 + result2 + result3 + result4; // 总和：15.5
		`;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'edge-case-comment-test'
		});

		console.log('边缘情况注释测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toBe(15.5);
	});

	test('应该正确处理注释和字符串的组合', async () => {
		const code = `
			// 测试注释和字符串的各种组合

			const str1 = "这是一个字符串"; // 字符串注释
			const str2 = 'another string'; /* 另一个字符串 */

			// 字符串中包含注释样式的内容
			const str3 = "字符串中的 // 不是注释";
			const str4 = '字符串中的 /* 也不是注释 */';

			/* 多行注释中描述字符串：
			   str1 = "这是一个字符串"
			   str2 = 'another string'
			*/

			// 计算字符串长度
			const length1 = str1.length; // 中文字符串长度
			const length2 = str2.length; // 英文字符串长度

			/* 字符串拼接测试 */
			const combined = str1 + " " + str2; // 拼接字符串

			// 返回结果对象
			return {
				str1, // 原始字符串1
				str2, // 原始字符串2
				str3, // 包含注释样式的字符串1
				str4, // 包含注释样式的字符串2
				length1, // 字符串1长度
				length2, // 字符串2长度
				combined // 拼接后的字符串
			};
		`;

		const result = await sandbox.executeCode(code, {
			timeout: 5000,
			name: 'comment-string-test'
		});

		console.log('注释和字符串组合测试结果:', result);
		expect(result.executionStatus).toBe('completed');
		expect(result.value).toEqual({
			str1: "这是一个字符串",
			str2: 'another string',
			str3: "字符串中的 // 不是注释",
			str4: '字符串中的 /* 也不是注释 */',
			length1: 7,
			length2: 14,
			combined: "这是一个字符串 another string"
		});
	});
});
