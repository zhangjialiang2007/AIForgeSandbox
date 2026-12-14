console.log('🚀 沙箱环境初始化测试');
console.warn('⚠️ 这是一个警告消息');
console.error('❌ 这是一个错误消息');
console.log('✅ 基础输出功能正常');

// 测试基本数据类型
const testData = {
    string: 'Hello Sandbox',
    number: 42,
    boolean: true,
    array: [1, 2, 3],
    object: { name: '测试对象', value: 100 }
};

Object.entries(testData).forEach(([type, value]) => {
    console.log(`${type}:`, value);
});

// 测试基本运算
const a = 10;
const b = 20;
console.log(`${a} + ${b} = ${a + b}`);
console.log(`${a} * ${b} = ${a * b}`);

// 测试字符串操作
const message = 'Hello, Sandbox World!';
console.log('原始字符串:', message);
console.log('转大写:', message.toUpperCase());
console.log('字符串长度:', message.length);
console.log('包含 Sandbox:', message.includes('Sandbox'));

// 测试数组操作
const numbers = [1, 2, 3, 4, 5];
console.log('原始数组:', numbers);
console.log('数组长度:', numbers.length);
console.log('第一个元素:', numbers[0]);
console.log('最后一个元素:', numbers[numbers.length - 1]);

// 测试对象操作
const person = {
    name: '张三',
    age: 25,
    city: '北京'
};
console.log('人员信息:', person);
console.log('姓名:', person.name);
console.log('年龄:', person.age);
console.log('所有键:', Object.keys(person));
console.log('所有值:', Object.values(person));

console.log('🎉 基础功能测试完成！');
