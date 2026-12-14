// 测试计算密集型任务和性能监控
console.log('🧮 开始性能测试...');

// 1. 斐波那契数列性能对比
console.log('\n1. 斐波那契数列性能对比:');

// 递归版本（性能较差）
function fibonacci(n) {
    if (n <= 1) return n;
    return fibonacci(n - 1) + fibonacci(n - 2);
}

// 记忆化版本（性能优化）
function fibonacciMemo(n, memo = {}) {
    if (n in memo) return memo[n];
    if (n <= 1) return n;
    memo[n] = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
    return memo[n];
}

// 迭代版本（最优性能）
function fibonacciIterative(n) {
    if (n <= 1) return n;
    let a = 0, b = 1;
    for (let i = 2; i <= n; i++) {
        [a, b] = [b, a + b];
    }
    return b;
}

// 测试递归版本
console.log('递归版本测试 (计算前20个):');
const startTime1 = performance.now();
for (let i = 0; i <= 20; i++) {
    const result = fibonacci(i);
    if (i <= 10 || i % 5 === 0) {
        console.log(`fibonacci(${i}) = ${result}`);
    }
}
const endTime1 = performance.now();
console.log(`⏱️ 递归版本耗时: ${(endTime1 - startTime1).toFixed(2)}ms`);

// 测试记忆化版本
console.log('\n记忆化版本测试 (计算前40个):');
const startTime2 = performance.now();
for (let i = 0; i <= 40; i++) {
    const result = fibonacciMemo(i);
    if (i <= 10 || i % 10 === 0) {
        console.log(`fibonacciMemo(${i}) = ${result}`);
    }
}
const endTime2 = performance.now();
console.log(`⚡ 记忆化版本耗时: ${(endTime2 - startTime2).toFixed(2)}ms`);

// 测试迭代版本
console.log('\n迭代版本测试 (计算前100个):');
const startTime3 = performance.now();
for (let i = 0; i <= 100; i++) {
    const result = fibonacciIterative(i);
    if (i <= 10 || i % 20 === 0) {
        console.log(`fibonacciIterative(${i}) = ${result}`);
    }
}
const endTime3 = performance.now();
console.log(`🚀 迭代版本耗时: ${(endTime3 - startTime3).toFixed(2)}ms`);

// 2. 大数组排序性能测试
console.log('\n2. 大数组排序性能测试:');

function generateRandomArray(size) {
    return Array.from({ length: size }, () => Math.floor(Math.random() * 1000));
}

const sizes = [1000, 5000, 10000];

sizes.forEach(size => {
    console.log(`\n测试 ${size} 个元素的数组排序:`);
    
    const array = generateRandomArray(size);
    console.log(`前5个元素: [${array.slice(0, 5).join(', ')}]`);
    
    // 测试原生排序
    const sortStartTime = performance.now();
    const sortedArray = [...array].sort((a, b) => a - b);
    const sortEndTime = performance.now();
    
    console.log(`排序后前5个: [${sortedArray.slice(0, 5).join(', ')}]`);
    console.log(`⏱️ 原生排序耗时: ${(sortEndTime - sortStartTime).toFixed(2)}ms`);
});

// 3. 字符串处理性能测试
console.log('\n3. 字符串处理性能测试:');

// 字符串拼接性能对比
function testStringConcatenation(iterations) {
    console.log(`\n字符串拼接测试 (${iterations} 次迭代):`);
    
    // 使用 + 操作符
    let start = performance.now();
    let str1 = '';
    for (let i = 0; i < iterations; i++) {
        str1 += 'a';
    }
    let end = performance.now();
    console.log(`+ 操作符: ${(end - start).toFixed(2)}ms, 长度: ${str1.length}`);
    
    // 使用数组 join
    start = performance.now();
    const arr = [];
    for (let i = 0; i < iterations; i++) {
        arr.push('a');
    }
    const str2 = arr.join('');
    end = performance.now();
    console.log(`数组 join: ${(end - start).toFixed(2)}ms, 长度: ${str2.length}`);
    
    // 使用模板字符串
    start = performance.now();
    let str3 = '';
    for (let i = 0; i < iterations; i++) {
        str3 = `${str3}a`;
    }
    end = performance.now();
    console.log(`模板字符串: ${(end - start).toFixed(2)}ms, 长度: ${str3.length}`);
}

testStringConcatenation(10000);

// 4. 对象操作性能测试
console.log('\n4. 对象操作性能测试:');

function testObjectOperations(iterations) {
    console.log(`\n对象操作测试 (${iterations} 次迭代):`);
    
    // 对象属性访问
    const obj = { a: 1, b: 2, c: 3, d: 4, e: 5 };
    
    let start = performance.now();
    for (let i = 0; i < iterations; i++) {
        const value = obj.a + obj.b + obj.c + obj.d + obj.e;
    }
    let end = performance.now();
    console.log(`点号访问: ${(end - start).toFixed(2)}ms`);
    
    start = performance.now();
    for (let i = 0; i < iterations; i++) {
        const value = obj['a'] + obj['b'] + obj['c'] + obj['d'] + obj['e'];
    }
    end = performance.now();
    console.log(`括号访问: ${(end - start).toFixed(2)}ms`);
    
    // 对象创建
    start = performance.now();
    for (let i = 0; i < iterations; i++) {
        const newObj = { x: i, y: i * 2, z: i * 3 };
    }
    end = performance.now();
    console.log(`对象字面量创建: ${(end - start).toFixed(2)}ms`);
    
    start = performance.now();
    for (let i = 0; i < iterations; i++) {
        const newObj = new Object();
        newObj.x = i;
        newObj.y = i * 2;
        newObj.z = i * 3;
    }
    end = performance.now();
    console.log(`new Object 创建: ${(end - start).toFixed(2)}ms`);
}

testObjectOperations(100000);

// 5. 循环性能对比
console.log('\n5. 循环性能对比:');

function testLoopPerformance(size) {
    console.log(`\n循环性能测试 (${size} 个元素):`);
    
    const array = Array.from({ length: size }, (_, i) => i);
    let sum = 0;
    
    // for 循环
    let start = performance.now();
    sum = 0;
    for (let i = 0; i < array.length; i++) {
        sum += array[i];
    }
    let end = performance.now();
    console.log(`for 循环: ${(end - start).toFixed(2)}ms, 结果: ${sum}`);
    
    // for...of 循环
    start = performance.now();
    sum = 0;
    for (const item of array) {
        sum += item;
    }
    end = performance.now();
    console.log(`for...of 循环: ${(end - start).toFixed(2)}ms, 结果: ${sum}`);
    
    // forEach 方法
    start = performance.now();
    sum = 0;
    array.forEach(item => sum += item);
    end = performance.now();
    console.log(`forEach 方法: ${(end - start).toFixed(2)}ms, 结果: ${sum}`);
    
    // reduce 方法
    start = performance.now();
    sum = array.reduce((acc, item) => acc + item, 0);
    end = performance.now();
    console.log(`reduce 方法: ${(end - start).toFixed(2)}ms, 结果: ${sum}`);
}

testLoopPerformance(1000000);

// 6. 内存使用情况监控
console.log('\n6. 内存使用情况:');

if (typeof performance !== 'undefined' && performance.memory) {
    const memory = performance.memory;
    console.log('💾 内存使用统计:');
    console.log(`  已使用堆内存: ${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  总分配堆内存: ${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  堆内存限制: ${(memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  内存使用率: ${((memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100).toFixed(2)}%`);
} else {
    console.log('⚠️ 当前环境不支持内存监控');
}

// 7. 定时器精度测试
console.log('\n7. 定时器精度测试:');

let counter = 0;
const maxCount = 5;
const expectedInterval = 100;

console.log(`开始定时器测试 (预期间隔: ${expectedInterval}ms):`);
const startTime = Date.now();
let lastTime = startTime;

const interval = setInterval(() => {
    counter++;
    const currentTime = Date.now();
    const actualInterval = currentTime - lastTime;
    const totalTime = currentTime - startTime;
    
    console.log(`⏰ 第${counter}次: 实际间隔=${actualInterval}ms, 总时间=${totalTime}ms`);
    
    lastTime = currentTime;
    
    if (counter >= maxCount) {
        clearInterval(interval);
        const avgInterval = totalTime / maxCount;
        console.log(`📊 平均间隔: ${avgInterval.toFixed(2)}ms`);
        console.log(`📏 精度偏差: ${(avgInterval - expectedInterval).toFixed(2)}ms`);
        console.log('\n🎉 性能测试完成！');
    }
}, expectedInterval);
