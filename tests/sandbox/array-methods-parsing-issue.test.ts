/**
 * 数组方法解析问题测试
 * 
 * 重现用户脚本中的解析错误：Parse error: Unexpected token '.' at line 39, column 17
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { createSandbox } from '@/sandbox';

describe('数组方法解析问题', () => {
	let sandbox: ScriptSandbox;

	beforeEach(() => {
		sandbox = createSandbox({
			customSecurityRules: []
		});
	});

	describe('重现解析错误', () => {
		it('应该能够解析用户的原始脚本', async () => {
			const userScript = `
// 测试数组方法和数据处理
console.log('📊 开始数据处理测试...');

// 基础数组测试
const testData = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
console.log('原始数据:', testData);

// 测试 map、filter、reduce 方法
console.log('\\n1. 数组基础方法测试:');

const doubled = testData.map(n => n * 2);
const evens = testData.filter(n => n % 2 === 0);
const sum = testData.reduce((acc, n) => acc + n, 0);
const product = testData.reduce((acc, n) => acc * n, 1);

console.log('✖️2 翻倍结果:', doubled);
console.log('🔢 偶数筛选:', evens);
console.log('➕ 数组总和:', sum);
console.log('✖️ 数组乘积:', product);

// 测试数组高级方法
console.log('\\n2. 数组高级方法测试:');

const numbers = [1, 5, 3, 9, 2, 8, 4, 7, 6];
console.log('原始数组:', numbers);

// find 和 findIndex
const firstEven = numbers.find(n => n % 2 === 0);
const firstEvenIndex = numbers.findIndex(n => n % 2 === 0);
console.log('第一个偶数:', firstEven, '位置:', firstEvenIndex);

// some 和 every
const hasEven = numbers.some(n => n % 2 === 0);
const allPositive = numbers.every(n => n > 0);
console.log('包含偶数:', hasEven);
console.log('全部为正数:', allPositive);

// sort 和 reverse
const sorted = [...numbers].sort((a, b) => a - b);
const reversed = [...numbers].reverse();
console.log('排序后:', sorted);
console.log('反转后:', reversed);
			`;

			const result = await sandbox.executeCode(userScript);

			if (result.executionStatus !== 'completed') {
				console.log('解析错误详情:', result.error);
				console.log('错误发生在代码:', userScript.split('\\n')[38]); // 第39行
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析扩展运算符语法', async () => {
			const code = `
const numbers = [1, 2, 3, 4, 5];
const copied = [...numbers];
const sorted = [...numbers].sort((a, b) => a - b);
console.log('复制数组:', copied);
console.log('排序数组:', sorted);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析链式方法调用', async () => {
			const code = `
const numbers = [1, 2, 3, 4, 5];
const result = numbers
	.map(n => n * 2)
	.filter(n => n > 5)
	.reduce((sum, n) => sum + n, 0);
console.log('链式调用结果:', result);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析数组方法与箭头函数', async () => {
			const code = `
const data = [1, 2, 3, 4, 5];
const doubled = data.map(n => n * 2);
const evens = data.filter(n => n % 2 === 0);
const sum = data.reduce((acc, n) => acc + n, 0);
console.log('处理结果:', { doubled, evens, sum });
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析复杂的数组操作', async () => {
			const code = `
const users = [
	{ name: '张三', age: 25, city: '北京' },
	{ name: '李四', age: 30, city: '上海' },
	{ name: '王五', age: 28, city: '广州' }
];

const adults = users.filter(user => user.age >= 25);
const names = users.map(u => u.name);
const avgAge = users.reduce((sum, user) => sum + user.age, 0) / users.length;

console.log('成年用户:', adults);
console.log('用户名称:', names);
console.log('平均年龄:', avgAge);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});
	});

	describe('特定语法问题诊断', () => {
		it('应该能够解析点号后的方法调用', async () => {
			const code = `
const arr = [1, 2, 3];
const result = arr.map(x => x * 2);
console.log(result);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析扩展运算符后的点号', async () => {
			const code = `
const arr = [3, 1, 4, 1, 5];
const sorted = [...arr].sort();
console.log(sorted);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析括号表达式后的点号', async () => {
			const code = `
const arr = [1, 2, 3];
const result = (arr).map(x => x * 2);
console.log(result);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析数组字面量后的点号', async () => {
			const code = `
const result = [1, 2, 3].map(x => x * 2);
console.log(result);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});
	});

	describe('用户新脚本解析问题', () => {
		it('应该能够解析简单的箭头函数', async () => {
			const code = `
const arr = [1, 2, 3];
const result = arr.map((x) => x * 2);
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('简单箭头函数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析带块体的箭头函数', async () => {
			const code = `
const arr = [1, 2, 3];
const result = arr.map((x) => {
    return x * 2;
});
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('块体箭头函数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析多参数箭头函数', async () => {
			const code = `
const arr = [1, 2, 3];
const result = arr.reduce((acc, x) => {
    return acc + x;
}, 0);
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('多参数箭头函数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析对象属性访问', async () => {
			const code = `
const obj = { groups: {} };
obj.groups['test'] = [];
obj.groups['test'].push('item');
console.log('结果:', obj);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('对象属性访问解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析计算属性访问', async () => {
			const code = `
const obj = {};
const key = 'test';
obj[key] = [];
obj[key].push('item');
console.log('结果:', obj);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('计算属性访问解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析箭头函数中的计算属性', async () => {
			const code = `
const arr = [{ key: 'a' }, { key: 'b' }];
const result = arr.reduce((acc, item) => {
    const k = item.key;
    acc[k] = 'value';
    return acc;
}, {});
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('箭头函数中计算属性解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析简化的reduce函数', async () => {
			const code = `
const users = [{ department: '技术部' }];
const result = users.reduce((groups, user) => {
    groups[user.department] = [];
    return groups;
}, {});
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('简化reduce函数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析简单的push调用', async () => {
			const code = `
const arr = [];
arr.push(1);
console.log('结果:', arr);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('简单push调用解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析计算属性的push调用', async () => {
			const code = `
const obj = { arr: [] };
const key = 'arr';
obj[key].push(1);
console.log('结果:', obj);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('计算属性push调用解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析变量作为push参数', async () => {
			const code = `
const arr = [];
const item = 'test';
arr.push(item);
console.log('结果:', arr);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('变量作为push参数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析对象作为push参数', async () => {
			const code = `
const arr = [];
const user = { name: 'test' };
arr.push(user);
console.log('结果:', arr);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('对象作为push参数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析箭头函数内的push调用', async () => {
			const code = `
const arr = [];
const fn = () => {
    arr.push(1);
};
fn();
console.log('结果:', arr);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('箭头函数内push调用解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析箭头函数参数的push调用', async () => {
			const code = `
const fn = (arr) => {
    arr.push(1);
};
const myArr = [];
fn(myArr);
console.log('结果:', myArr);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('箭头函数参数push调用解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析箭头函数内的计算属性push', async () => {
			const code = `
const fn = (obj, key) => {
    obj[key].push(1);
};
const myObj = { arr: [] };
fn(myObj, 'arr');
console.log('结果:', myObj);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('箭头函数内计算属性push解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析多行箭头函数', async () => {
			const code = `
const fn = (groups, user) => {
    groups[user.department] = [];
    groups[user.department].push(user);
    return groups;
};
const result = fn({}, { department: '技术部' });
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('多行箭头函数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析简单的reduce调用', async () => {
			const code = `
const users = [{ department: '技术部' }];
const result = users.reduce((acc, user) => {
    return acc + 1;
}, 0);
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('简单reduce调用解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析reduce的对象初始值', async () => {
			const code = `
const users = [{ department: '技术部' }];
const result = users.reduce((acc, user) => {
    return acc;
}, {});
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('reduce对象初始值解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析最小化的问题代码', async () => {
			const code = `
const arr = [{}];
arr.reduce((groups, user) => {
    groups.push(user);
    return groups;
}, []);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('最小化问题代码解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析计算属性后的方法调用', async () => {
			const code = `
const obj = { key: [] };
const user = { key: 'key' };
obj[user.key].push(user);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('计算属性后方法调用解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析reduce中的计算属性', async () => {
			const code = `
const arr = [{ key: 'test' }];
arr.reduce((groups, user) => {
    if (!groups[user.key]) {
        groups[user.key] = [];
    }
    return groups;
}, {});
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('reduce中计算属性解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析reduce中的push调用', async () => {
			// 先测试最简单的情况
			const simpleCode = `
const groups = { test: [] };
const user = { key: 'test' };
groups[user.key].push(user);
			`;

			const simpleResult = await sandbox.executeCode(simpleCode);

			if (simpleResult.executionStatus !== 'completed') {
				console.log('简单push调用解析错误:', simpleResult.error);
			}

			expect(simpleResult.executionStatus).toBe('completed');

			// 测试箭头函数中的push调用
			const arrowCode = `
const fn = (groups, user) => {
    groups[user.key].push(user);
    return groups;
};
			`;

			const arrowResult = await sandbox.executeCode(arrowCode);

			if (arrowResult.executionStatus !== 'completed') {
				console.log('箭头函数中push调用解析错误:', arrowResult.error);
			}

			expect(arrowResult.executionStatus).toBe('completed');

			// 测试最小的reduce情况
			const minimalReduceCode = `
const arr = [{ key: 'test' }];
arr.reduce((groups, user) => {
    return groups;
}, {});
			`;

			const minimalReduceResult = await sandbox.executeCode(minimalReduceCode);

			if (minimalReduceResult.executionStatus !== 'completed') {
				console.log('最小reduce解析错误:', minimalReduceResult.error);
			}

			expect(minimalReduceResult.executionStatus).toBe('completed');

			// 然后测试在reduce中的情况
			const code = `
const arr = [{ key: 'test' }];
arr.reduce((groups, user) => {
    if (!groups[user.key]) {
        groups[user.key] = [];
    }
    groups[user.key].push(user);
    return groups;
}, {});
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('reduce中push调用解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析带push的reduce函数', async () => {
			// 测试最简单的reduce + push组合
			const simpleCode = `
const arr = [1];
arr.reduce((acc, item) => {
    acc.push(item);
    return acc;
}, []);
			`;

			const simpleResult = await sandbox.executeCode(simpleCode);

			if (simpleResult.executionStatus !== 'completed') {
				console.log('简单reduce+push解析错误:', simpleResult.error);
			}

			expect(simpleResult.executionStatus).toBe('completed');

			// 测试计算属性的reduce + push组合
			const code = `
const users = [{ department: '技术部' }];
const result = users.reduce((groups, user) => {
    if (!groups[user.department]) {
        groups[user.department] = [];
    }
    groups[user.department].push(user);
    return groups;
}, {});
console.log('结果:', result);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('带push的reduce函数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够解析复杂的reduce函数', async () => {
			const code = `
// 按部门分组
const users = [
    { name: '张三', department: '技术部' },
    { name: '李四', department: '产品部' }
];

const byDepartment = users.reduce((groups, user) => {
    const dept = user.department;
    if (!groups[dept]) {
        groups[dept] = [];
    }
    groups[dept].push(user);
    return groups;
}, {});

console.log('按部门分组:', byDepartment);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('reduce函数解析错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该能够执行用户的完整新脚本', async () => {
			const userNewScript = `
// 测试数组方法和数据处理
console.log('📊 开始数据处理测试...');

// 基础数组测试
const testData = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
console.log('原始数据:', testData);

// 测试 map、filter、reduce 方法
console.log('\\n1. 数组基础方法测试:');

const doubled = testData.map(n => n * 2);
const evens = testData.filter(n => n % 2 === 0);
const sum = testData.reduce((acc, n) => acc + n, 0);
const product = testData.reduce((acc, n) => acc * n, 1);

console.log('✖️2 翻倍结果:', doubled);
console.log('🔢 偶数筛选:', evens);
console.log('➕ 数组总和:', sum);
console.log('✖️ 数组乘积:', product);

// 测试数组高级方法
console.log('\\n2. 数组高级方法测试:');

const numbers = [1, 5, 3, 9, 2, 8, 4, 7, 6];
console.log('原始数组:', numbers);

// find 和 findIndex
const firstEven = numbers.find(n => n % 2 === 0);
const firstEvenIndex = numbers.findIndex(n => n % 2 === 0);
console.log('第一个偶数:', firstEven, '位置:', firstEvenIndex);

// some 和 every
const hasEven = numbers.some(n => n % 2 === 0);
const allPositive = numbers.every(n => n > 0);
console.log('包含偶数:', hasEven);
console.log('全部为正数:', allPositive);

// sort 和 reverse
const sorted = [...numbers].sort((a, b) => a - b);
const reversed = [...numbers].reverse();
console.log('排序后:', sorted);
console.log('反转后:', reversed);

// 测试对象数组处理
console.log('\\n3. 对象数组处理测试:');

const users = [
    { name: '张三', age: 25, city: '北京', salary: 8000, department: '技术部' },
    { name: '李四', age: 30, city: '上海', salary: 12000, department: '产品部' },
    { name: '王五', age: 28, city: '广州', salary: 10000, department: '技术部' },
    { name: '赵六', age: 22, city: '深圳', salary: 9000, department: '设计部' },
    { name: '钱七', age: 35, city: '杭州', salary: 15000, department: '技术部' }
];

console.log('用户数据:', users);

// 筛选和统计
const adults = users.filter(user => user.age >= 25);
const techUsers = users.filter(user => user.department === '技术部');
const highSalary = users.filter(user => user.salary > 10000);

console.log('25岁以上用户:', adults.map(u => u.name));
console.log('技术部用户:', techUsers.map(u => u.name));
console.log('高薪用户:', highSalary.map(u => \`\${u.name}(\${u.salary})\`));

// 计算统计信息
const totalSalary = users.reduce((sum, user) => sum + user.salary, 0);
const avgSalary = totalSalary / users.length;
const maxSalary = Math.max(...users.map(u => u.salary));
const minSalary = Math.min(...users.map(u => u.salary));

console.log('💵 薪资统计:');
console.log('  总薪资:', totalSalary);
console.log('  平均薪资:', avgSalary.toFixed(0));
console.log('  最高薪资:', maxSalary);
console.log('  最低薪资:', minSalary);

// 按部门分组
const byDepartment = users.reduce((groups, user) => {
    const dept = user.department;
    if (!groups[dept]) {
        groups[dept] = [];
    }
    groups[dept].push(user);
    return groups;
}, {});

console.log('📋 按部门分组:');
Object.entries(byDepartment).forEach(([dept, users]) => {
    console.log(\`  \${dept}: \${users.map(u => u.name).join(', ')}\`);
});

// 测试 Set 和 Map
console.log('\\n4. Set 和 Map 测试:');

// Set 测试
const uniqueAges = new Set(users.map(u => u.age));
const uniqueCities = new Set(users.map(u => u.city));
const uniqueDepartments = new Set(users.map(u => u.department));

console.log('🎂 不重复年龄:', Array.from(uniqueAges).sort((a, b) => a - b));
console.log('🏙️ 不重复城市:', Array.from(uniqueCities));
console.log('� 不重复部门:', Array.from(uniqueDepartments));

// Map 测试
const cityMap = new Map();
const departmentMap = new Map();

users.forEach(user => {
    // 城市统计
    cityMap.set(user.city, (cityMap.get(user.city) || 0) + 1);

    // 部门薪资统计
    if (!departmentMap.has(user.department)) {
        departmentMap.set(user.department, { count: 0, totalSalary: 0 });
    }
    const deptData = departmentMap.get(user.department);
    deptData.count++;
    deptData.totalSalary += user.salary;
});

console.log('🗺️ 城市分布:', Object.fromEntries(cityMap));
console.log('💼 部门薪资统计:');
departmentMap.forEach((data, dept) => {
    const avgSalary = (data.totalSalary / data.count).toFixed(0);
    console.log(\`  \${dept}: \${data.count}人, 平均薪资: \${avgSalary}\`);
});

// 测试数组扁平化
console.log('\\n5. 数组扁平化测试:');

const nestedArray = [1, [2, 3], [4, [5, 6]], [[7, 8], 9], 10];
console.log('嵌套数组:', nestedArray);

const flattened = nestedArray.flat(2);
console.log('扁平化结果:', flattened);

// 测试数组去重
console.log('\\n6. 数组去重测试:');

const duplicates = [1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5];
console.log('包含重复的数组:', duplicates);

const unique1 = [...new Set(duplicates)];
const unique2 = duplicates.filter((item, index) => duplicates.indexOf(item) === index);

console.log('Set 去重:', unique1);
console.log('filter 去重:', unique2);

// 测试数组分块
console.log('\\n7. 数组分块测试:');

function chunk(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size));
    }
    return chunks;
}

const longArray = Array.from({ length: 15 }, (_, i) => i + 1);
console.log('长数组:', longArray);
console.log('分块结果 (每块3个):', chunk(longArray, 3));

console.log('\\n�🎉 数据处理测试完成！');
			`;

			const result = await sandbox.executeCode(userNewScript);

			if (result.executionStatus !== 'completed') {
				console.log('完整新脚本执行错误:', result.error);
				console.log('错误位置信息:', {
					line: result.error?.message?.match(/line (\d+)/)?.[1],
					column: result.error?.message?.match(/column (\d+)/)?.[1]
				});
			}

			expect(result.executionStatus).toBe('completed');
		});
	});

	describe('扩展运算符高级测试', () => {
		it('应该支持多个扩展运算符', async () => {
			const code = `
const arr1 = [1, 2];
const arr2 = [3, 4];
const arr3 = [5, 6];
const combined = [...arr1, ...arr2, ...arr3];
console.log('合并数组:', combined);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该支持扩展运算符与普通元素混合', async () => {
			const code = `
const arr = [2, 3];
const mixed = [1, ...arr, 4, 5];
console.log('混合数组:', mixed);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该支持嵌套扩展运算符', async () => {
			const code = `
const inner = [2, 3];
const outer = [1, ...inner, 4];
const final = [0, ...outer, 5];
console.log('嵌套扩展:', final);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});

		it('应该支持扩展运算符与函数调用', async () => {
			const code = `
const numbers = [1, 5, 3, 9, 2];
const max = Math.max(...numbers);
const min = Math.min(...numbers);
console.log('最大值:', max, '最小值:', min);
			`;

			const result = await sandbox.executeCode(code);

			if (result.executionStatus !== 'completed') {
				console.log('函数调用扩展运算符错误:', result.error);
			}

			expect(result.executionStatus).toBe('completed');
		});

		it('应该支持扩展运算符与字符串', async () => {
			const code = `
const str = 'hello';
const chars = [...str];
console.log('字符数组:', chars);
			`;

			const result = await sandbox.executeCode(code);
			expect(result.executionStatus).toBe('completed');
		});
	});
});
