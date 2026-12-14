// 测试数组方法和数据处理
console.log('📊 开始数据处理测试...');

// 基础数组测试
const testData = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
console.log('原始数据:', testData);

// 测试 map、filter、reduce 方法
console.log('\n1. 数组基础方法测试:');

const doubled = testData.map(n => n * 2);
const evens = testData.filter(n => n % 2 === 0);
const sum = testData.reduce((acc, n) => acc + n, 0);
const product = testData.reduce((acc, n) => acc * n, 1);

console.log('✖️2 翻倍结果:', doubled);
console.log('🔢 偶数筛选:', evens);
console.log('➕ 数组总和:', sum);
console.log('✖️ 数组乘积:', product);

// 测试数组高级方法
console.log('\n2. 数组高级方法测试:');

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
console.log('\n3. 对象数组处理测试:');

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
console.log('高薪用户:', highSalary.map(u => `${u.name}(${u.salary})`));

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
    console.log(`  ${dept}: ${users.map(u => u.name).join(', ')}`);
});

// 测试 Set 和 Map
console.log('\n4. Set 和 Map 测试:');

// Set 测试
const uniqueAges = new Set(users.map(u => u.age));
const uniqueCities = new Set(users.map(u => u.city));
const uniqueDepartments = new Set(users.map(u => u.department));

console.log('🎂 不重复年龄:', Array.from(uniqueAges).sort((a, b) => a - b));
console.log('🏙️ 不重复城市:', Array.from(uniqueCities));
console.log('🏢 不重复部门:', Array.from(uniqueDepartments));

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
    console.log(`  ${dept}: ${data.count}人, 平均薪资: ${avgSalary}`);
});

// 测试数组扁平化
console.log('\n5. 数组扁平化测试:');

const nestedArray = [1, [2, 3], [4, [5, 6]], [[7, 8], 9], 10];
console.log('嵌套数组:', nestedArray);

const flattened = nestedArray.flat(2);
console.log('扁平化结果:', flattened);

// 测试数组去重
console.log('\n6. 数组去重测试:');

const duplicates = [1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5];
console.log('包含重复的数组:', duplicates);

const unique1 = [...new Set(duplicates)];
const unique2 = duplicates.filter((item, index) => duplicates.indexOf(item) === index);

console.log('Set 去重:', unique1);
console.log('filter 去重:', unique2);

// 测试数组分块
console.log('\n7. 数组分块测试:');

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

console.log('\n🎉 数据处理测试完成！');
