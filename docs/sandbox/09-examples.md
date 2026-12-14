# 示例代码

本文档提供 `ScriptSandbox` 的详细使用示例，涵盖各种常见场景和高级用法。

## 🛠️ 自动语法修复示例

### 非标准引号自动修复

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

const sandbox = createSandbox();

// 测试中文引号自动修复
const testInvalidQuotes = async () => {
  console.log('=== 测试无效引号自动修复 ===');
  
  const result = await sandbox.executeCode(`
    // 包含各种无效引号的代码
    const message1 = "这是中文双引号";  // U+201C, U+201D
    const message2 = '这是中文单引号';  // U+2018, U+2019
    const message3 = "混合使用";        // 混合中英文引号
    
    console.log('消息1:', message1);
    console.log('消息2:', message2);
    console.log('消息3:', message3);
    
    return {
      message1,
      message2, 
      message3,
      combined: message1 + ' ' + message2 + ' ' + message3
    };
  `);
  
  if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('✅ 自动修复成功');
    console.log('执行结果:', result.value);
  } else {
    console.error('❌ 执行失败:', result.error);
  }
};

// 测试多行字符串自动修复
const testMultilineStrings = async () => {
  console.log('\\n=== 测试多行字符串自动修复 ===');
  
  const result = await sandbox.executeCode(`
    // 跨行字符串会被自动转换为模板字符串
    const longText = "这是一段很长的文本
    它跨越了多行
    在原始JavaScript中这会导致语法错误
    但沙箱会自动修复为模板字符串";
    
    const poem = "春眠不觉晓
    处处闻啼鸟
    夜来风雨声
    花落知多少";
    
    console.log('长文本:', longText);
    console.log('诗歌:', poem);
    
    return { longText, poem };
  `);
  
  if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('✅ 多行字符串修复成功');
    console.log('执行结果:', result.value);
  } else {
    console.error('❌ 执行失败:', result.error);
  }
};

// 运行所有测试
const runAutoFixTests = async () => {
  await testInvalidQuotes();
  await testMultilineStrings();
};

export { runAutoFixTests, testInvalidQuotes, testMultilineStrings };
```

### 配置自动修复选项

```javascript
// 创建带有自定义修复配置的沙箱
const customSandbox = createSandbox({
  syntaxFixConfig: {
    // 启用/禁用特定修复功能
    enableInvalidQuoteFix: true,        // 无效引号修复
    enableMultilineStringFix: true,     // 多行字符串修复
    enableBraceFix: true,               // 括号修复
    enableSemicolonFix: true,           // 分号修复
    
    // 优化配置
    optimizationConfig: {
      enableDeduplication: true,         // 去重相同修复
      sortByConfidence: true,            // 按置信度排序
      maxSuggestions: 10,                // 最大修复建议数
      minConfidenceThreshold: 0.7        // 最小置信度阈值
    }
  }
});

// 测试自定义配置
const testCustomConfig = async () => {
  const result = await customSandbox.executeCode(`
    // 混合多种需要修复的语法问题
    const data = {
      title: "产品信息",  // 中文引号
      description: "这是一个很长的描述
      它包含了多行内容
      需要自动修复",      // 多行字符串
      price: 99.99,
      category: '电子产品'  // 中文单引号
    };
    
    const summary = "产品：" + data.title + 
                   "\\n价格：" + data.price + 
                   "\\n分类：" + data.category;  // 字符串连接
    
    return { data, summary };
  `);
  
  if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('✅ 自定义配置修复成功');
    console.log('结果:', result.value);
  } else {
    console.error('❌ 修复失败:', result.error);
  }
};

export { testCustomConfig };
```

## 🚀 基础示例

### 1. 带回调的计算器

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建计算器类
class Calculator {
    add(a, b) {
        return a + b;
    }
    
    subtract(a, b) {
        return a - b;
    }
    
    multiply(a, b) {
        return a * b;
    }
    
    divide(a, b) {
        if (b === 0) {
            throw new Error('除数不能为零');
        }
        return a / b;
    }
}

// 创建沙箱并注册计算器
const sandbox = createSandbox();
const calculator = new Calculator();
sandbox.registerInstance('calc', calculator);

// 定义回调处理器
const callbacks = {
    onMethodCall: (info) => {
        console.log('方法调用:', {
            instanceName: info.instanceName,
            methodName: info.methodName,
            parameters: info.originalParameters,
            isAsync: info.isAsync
        });
        
        // 参数验证
        const { arg0, arg1 } = info.originalParameters;
        
        if (typeof arg0 !== 'number' || typeof arg1 !== 'number') {
            return {
                success: false,
                error: 'Parameters must be numbers'
            };
        }
        
        // 参数范围检查
        if (Math.abs(arg0) > 1000 || Math.abs(arg1) > 1000) {
            return {
                success: false,
                error: 'Parameters must be between -1000 and 1000'
            };
        }
        
        // 业务规则：两个参数不能同时为负数
        if (arg0 < 0 && arg1 < 0) {
            return {
                success: false,
                error: 'Both parameters cannot be negative'
            };
        }
        
        return { success: true };
    }
};

// 执行带回调的计算代码
const result = await sandbox.executeCode(`
    console.log('开始计算...');
    
    // 基本运算
    const sum = calc.add(10, 5);
    console.log('10 + 5 =', sum);
    
    const difference = calc.subtract(10, 5);
    console.log('10 - 5 =', difference);
    
    const product = calc.multiply(10, 5);
    console.log('10 * 5 =', product);
    
    const quotient = calc.divide(10, 5);
    console.log('10 / 5 =', quotient);
    
    console.log('计算完成');
    
    return {
        sum, difference, product, quotient
    };
`, { callbacks });

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('计算结果:', result.value);
} else {
    console.error('计算失败:', result.error);
}
```

### 2. 参数修正回调示例

```javascript
// 参数修正回调
const parameterCorrectionCallbacks = {
    onMethodCall: (info) => {
        const { arg0, arg1 } = info.originalParameters;
        
        // 自动修正负数参数
        let correctedArg0 = arg0;
        let correctedArg1 = arg1;
        
        if (typeof arg0 === 'number' && arg0 < 0) {
            correctedArg0 = Math.abs(arg0);
            console.log(`参数1从 ${arg0} 修正为 ${correctedArg0}`);
        }
        
        if (typeof arg1 === 'number' && arg1 < 0) {
            correctedArg1 = Math.abs(arg1);
            console.log(`参数2从 ${arg1} 修正为 ${correctedArg1}`);
        }
        
        // 如果参数被修正，返回修正后的参数
        if (correctedArg0 !== arg0 || correctedArg1 !== arg1) {
            return {
                success: true,
                modifiedParameters: {
                    arg0: correctedArg0,
                    arg1: correctedArg1
                }
            };
        }
        
        return { success: true };
    }
};

const result = await sandbox.executeCode(`
    // 使用负数参数，会被自动修正
    const sum = calc.add(-5, -3);
    console.log('修正后的结果:', sum); // 输出: 8 (5 + 3)
    
    return sum;
`, { callbacks: parameterCorrectionCallbacks });
```

### 3. 简单计算器

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建计算器类
class Calculator {
    add(a, b) {
        return a + b;
    }
    
    subtract(a, b) {
        return a - b;
    }
    
    multiply(a, b) {
        return a * b;
    }
    
    divide(a, b) {
        if (b === 0) {
            throw new Error('除数不能为零');
        }
        return a / b;
    }
    
    power(base, exponent) {
        return Math.pow(base, exponent);
    }
    
    sqrt(number) {
        if (number < 0) {
            throw new Error('负数不能开平方根');
        }
        return Math.sqrt(number);
    }
}

// 创建沙箱并注册计算器
const sandbox = createSandbox();
const calculator = new Calculator();
sandbox.registerInstance('calc', calculator);

// 执行计算代码
const result = await sandbox.executeCode(`
    console.log('开始计算...');
    
    // 基本运算
    const sum = calc.add(10, 5);
    console.log('10 + 5 =', sum);
    
    const difference = calc.subtract(10, 5);
    console.log('10 - 5 =', difference);
    
    const product = calc.multiply(10, 5);
    console.log('10 * 5 =', product);
    
    const quotient = calc.divide(10, 5);
    console.log('10 / 5 =', quotient);
    
    // 高级运算
    const power = calc.power(2, 3);
    console.log('2^3 =', power);
    
    const sqrt = calc.sqrt(16);
    console.log('√16 =', sqrt);
    
    console.log('计算完成');
    
    return {
        sum, difference, product, quotient, power, sqrt
    };
`);

console.log('计算结果:', result.value);
```

### 2. 数据处理工具

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建数据处理工具类
class DataProcessor {
    constructor() {
        this.data = [];
    }
    
    addItem(item) {
        this.data.push(item);
        return this.data.length;
    }
    
    removeItem(index) {
        if (index >= 0 && index < this.data.length) {
            return this.data.splice(index, 1)[0];
        }
        return null;
    }
    
    getItem(index) {
        return this.data[index] || null;
    }
    
    getAllItems() {
        return [...this.data];
    }
    
    clear() {
        this.data = [];
        return true;
    }
    
    getCount() {
        return this.data.length;
    }
    
    filter(predicate) {
        return this.data.filter(predicate);
    }
    
    map(transform) {
        return this.data.map(transform);
    }
    
    reduce(reducer, initialValue) {
        return this.data.reduce(reducer, initialValue);
    }
}

// 创建沙箱并注册数据处理工具
const sandbox = createSandbox();
const processor = new DataProcessor();
sandbox.registerInstance('data', processor);

// 执行数据处理代码
const result = await sandbox.executeCode(`
    console.log('开始数据处理...');
    
    // 添加数据
    data.addItem({ id: 1, name: 'Alice', age: 25 });
    data.addItem({ id: 2, name: 'Bob', age: 30 });
    data.addItem({ id: 3, name: 'Charlie', age: 35 });
    data.addItem({ id: 4, name: 'David', age: 28 });
    
    console.log('添加了', data.getCount(), '条数据');
    
    // 过滤数据
    const adults = data.filter(item => item.age >= 30);
    console.log('成年人:', adults);
    
    // 映射数据
    const names = data.map(item => item.name);
    console.log('姓名列表:', names);
    
    // 聚合数据
    const totalAge = data.reduce((sum, item) => sum + item.age, 0);
    const averageAge = totalAge / data.getCount();
    console.log('平均年龄:', averageAge);
    
    // 查找数据
    const alice = data.getItem(0);
    console.log('第一个用户:', alice);
    
    console.log('数据处理完成');
    
    return {
        count: data.getCount(),
        adults: adults,
        names: names,
        averageAge: averageAge,
        allData: data.getAllItems()
    };
`);

console.log('处理结果:', result.value);
```

### 3. 字符串处理工具

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建字符串处理工具类
class StringUtils {
    static capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }
    
    static reverse(str) {
        return str.split('').reverse().join('');
    }
    
    static isPalindrome(str) {
        const cleaned = str.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cleaned === cleaned.split('').reverse().join('');
    }
    
    static countWords(str) {
        return str.trim().split(/\s+/).length;
    }
    
    static removeSpaces(str) {
        return str.replace(/\s+/g, '');
    }
    
    static truncate(str, length) {
        if (str.length <= length) return str;
        return str.substring(0, length) + '...';
    }
    
    static extractNumbers(str) {
        return str.match(/\d+/g) || [];
    }
    
    static extractEmails(str) {
        const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
        return str.match(emailRegex) || [];
    }
}

// 创建沙箱并注册字符串工具
const sandbox = createSandbox();
sandbox.registerInstance('str', StringUtils);

// 执行字符串处理代码
const result = await sandbox.executeCode(`
    console.log('开始字符串处理...');
    
    const text = "Hello World! This is a test string with numbers 123 and email test@example.com";
    
    // 基本操作
    const capitalized = str.capitalize("hello world");
    console.log('首字母大写:', capitalized);
    
    const reversed = str.reverse("Hello");
    console.log('反转字符串:', reversed);
    
    const isPal = str.isPalindrome("A man a plan a canal Panama");
    console.log('是否为回文:', isPal);
    
    // 统计操作
    const wordCount = str.countWords(text);
    console.log('单词数量:', wordCount);
    
    const noSpaces = str.removeSpaces(text);
    console.log('移除空格:', noSpaces);
    
    const truncated = str.truncate(text, 20);
    console.log('截断字符串:', truncated);
    
    // 提取操作
    const numbers = str.extractNumbers(text);
    console.log('提取数字:', numbers);
    
    const emails = str.extractEmails(text);
    console.log('提取邮箱:', emails);
    
    console.log('字符串处理完成');
    
    return {
        capitalized,
        reversed,
        isPalindrome: isPal,
        wordCount,
        noSpaces,
        truncated,
        numbers,
        emails
    };
`);

console.log('处理结果:', result.value);
```

## 🔄 高级示例

### 1. 批量数据处理

```javascript
import { createSandbox, executeBatch, ExecutionStatus } from 'ai-forge-core';

// 创建数据验证工具类
class DataValidator {
    static validateEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    
    static validatePhone(phone) {
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
        return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
    }
    
    static validateAge(age) {
        return typeof age === 'number' && age >= 0 && age <= 150;
    }
    
    static validateName(name) {
        return typeof name === 'string' && name.trim().length >= 2;
    }
}

// 创建沙箱并注册验证工具
const sandbox = createSandbox();
sandbox.registerInstance('validator', DataValidator);

// 准备批量处理任务
const tasks = [
    {
        name: 'validate-emails',
        code: `
            const emails = [
                'user1@example.com',
                'invalid-email',
                'user2@test.org',
                'not-an-email',
                'admin@company.com'
            ];
            
            const results = emails.map(email => ({
                email: email,
                valid: validator.validateEmail(email)
            }));
            
            console.log('邮箱验证结果:', results);
            return results;
        `
    },
    {
        name: 'validate-phones',
        code: `
            const phones = [
                '+1234567890',
                '123-456-7890',
                'invalid-phone',
                '(555) 123-4567',
                '9876543210'
            ];
            
            const results = phones.map(phone => ({
                phone: phone,
                valid: validator.validatePhone(phone)
            }));
            
            console.log('电话验证结果:', results);
            return results;
        `
    },
    {
        name: 'validate-ages',
        code: `
            const ages = [25, -5, 150, 200, 0, 30];
            
            const results = ages.map(age => ({
                age: age,
                valid: validator.validateAge(age)
            }));
            
            console.log('年龄验证结果:', results);
            return results;
        `
    }
];

// 批量执行验证任务
console.log('开始批量数据验证...');
const results = await executeBatch(sandbox, tasks);

// 汇总结果
const summary = {
    emailValidation: results[0].value,
    phoneValidation: results[1].value,
    ageValidation: results[2].value,
    totalTasks: results.length,
    successfulTasks: results.filter(r => r.executionStatus === ExecutionStatus.COMPLETED).length
};

console.log('批量验证完成:', summary);
```

### 2. 动态代码生成

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建代码生成工具类
class CodeGenerator {
    static generateFunction(name, parameters, body) {
        return `function ${name}(${parameters.join(', ')}) {
    ${body}
}`;
    }
    
    static generateClass(name, methods) {
        let classCode = `class ${name} {\n`;
        
        methods.forEach(method => {
            classCode += `    ${method.name}(${method.parameters.join(', ')}) {\n`;
            classCode += `        ${method.body}\n`;
            classCode += `    }\n\n`;
        });
        
        classCode += '}';
        return classCode;
    }
    
    static generateObject(name, properties) {
        let objectCode = `const ${name} = {\n`;
        
        Object.entries(properties).forEach(([key, value]) => {
            if (typeof value === 'string') {
                objectCode += `    ${key}: '${value}',\n`;
            } else {
                objectCode += `    ${key}: ${value},\n`;
            }
        });
        
        objectCode += '};';
        return objectCode;
    }
}

// 创建沙箱并注册代码生成工具
const sandbox = createSandbox();
sandbox.registerInstance('generator', CodeGenerator);

// 执行动态代码生成
const result = await sandbox.executeCode(`
    console.log('开始动态代码生成...');
    
    // 生成函数
    const addFunction = generator.generateFunction(
        'add',
        ['a', 'b'],
        'return a + b;'
    );
    console.log('生成的函数:', addFunction);
    
    // 生成类
    const calculatorClass = generator.generateClass('Calculator', [
        {
            name: 'add',
            parameters: ['a', 'b'],
            body: 'return a + b;'
        },
        {
            name: 'subtract',
            parameters: ['a', 'b'],
            body: 'return a - b;'
        }
    ]);
    console.log('生成的类:', calculatorClass);
    
    // 生成对象
    const configObject = generator.generateObject('config', {
        apiUrl: 'https://api.example.com',
        timeout: 5000,
        retries: 3
    });
    console.log('生成的对象:', configObject);
    
    console.log('代码生成完成');
    
    return {
        addFunction,
        calculatorClass,
        configObject
    };
`);

console.log('生成的代码:', result.value);
```

### 3. 数学计算库

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建数学计算库
class MathLibrary {
    static fibonacci(n) {
        if (n <= 1) return n;
        let a = 0, b = 1;
        for (let i = 2; i <= n; i++) {
            [a, b] = [b, a + b];
        }
        return b;
    }
    
    static factorial(n) {
        if (n < 0) throw new Error('负数不能计算阶乘');
        if (n === 0 || n === 1) return 1;
        let result = 1;
        for (let i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    }
    
    static isPrime(n) {
        if (n < 2) return false;
        if (n === 2) return true;
        if (n % 2 === 0) return false;
        
        for (let i = 3; i <= Math.sqrt(n); i += 2) {
            if (n % i === 0) return false;
        }
        return true;
    }
    
    static gcd(a, b) {
        while (b !== 0) {
            [a, b] = [b, a % b];
        }
        return Math.abs(a);
    }
    
    static lcm(a, b) {
        return Math.abs(a * b) / this.gcd(a, b);
    }
    
    static generatePrimes(limit) {
        const primes = [];
        for (let i = 2; i <= limit; i++) {
            if (this.isPrime(i)) {
                primes.push(i);
            }
        }
        return primes;
    }
}

// 创建沙箱并注册数学库
const sandbox = createSandbox();
sandbox.registerInstance('math', MathLibrary);

// 执行数学计算
const result = await sandbox.executeCode(`
    console.log('开始数学计算...');
    
    // 斐波那契数列
    const fib10 = math.fibonacci(10);
    console.log('斐波那契数列第10项:', fib10);
    
    // 阶乘
    const fact5 = math.factorial(5);
    console.log('5的阶乘:', fact5);
    
    // 质数检查
    const isPrime17 = math.isPrime(17);
    const isPrime18 = math.isPrime(18);
    console.log('17是质数:', isPrime17);
    console.log('18是质数:', isPrime18);
    
    // 最大公约数和最小公倍数
    const gcd = math.gcd(48, 18);
    const lcm = math.lcm(48, 18);
    console.log('48和18的最大公约数:', gcd);
    console.log('48和18的最小公倍数:', lcm);
    
    // 生成质数
    const primes = math.generatePrimes(50);
    console.log('50以内的质数:', primes);
    
    console.log('数学计算完成');
    
    return {
        fibonacci: fib10,
        factorial: fact5,
        isPrime17,
        isPrime18,
        gcd,
        lcm,
        primes
    };
`);

console.log('计算结果:', result.value);
```

## 🎮 交互式示例

### 1. 游戏逻辑引擎

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建游戏引擎类
class GameEngine {
    constructor() {
        this.score = 0;
        this.level = 1;
        this.lives = 3;
        this.gameState = 'playing';
    }
    
    addScore(points) {
        this.score += points;
        return this.score;
    }
    
    loseLife() {
        this.lives--;
        if (this.lives <= 0) {
            this.gameState = 'gameOver';
        }
        return this.lives;
    }
    
    levelUp() {
        this.level++;
        return this.level;
    }
    
    getStatus() {
        return {
            score: this.score,
            level: this.level,
            lives: this.lives,
            gameState: this.gameState
        };
    }
    
    reset() {
        this.score = 0;
        this.level = 1;
        this.lives = 3;
        this.gameState = 'playing';
        return true;
    }
}

// 创建沙箱并注册游戏引擎
const sandbox = createSandbox();
const game = new GameEngine();
sandbox.registerInstance('game', game);

// 执行游戏逻辑
const result = await sandbox.executeCode(`
    console.log('开始游戏...');
    
    // 游戏开始
    console.log('初始状态:', game.getStatus());
    
    // 玩家得分
    game.addScore(100);
    console.log('得分后状态:', game.getStatus());
    
    // 升级
    game.levelUp();
    console.log('升级后状态:', game.getStatus());
    
    // 失去生命
    game.loseLife();
    console.log('失去生命后状态:', game.getStatus());
    
    // 继续游戏
    game.addScore(200);
    game.levelUp();
    console.log('继续游戏后状态:', game.getStatus());
    
    // 再次失去生命
    game.loseLife();
    console.log('再次失去生命后状态:', game.getStatus());
    
    // 最后一次失去生命
    game.loseLife();
    console.log('游戏结束状态:', game.getStatus());
    
    console.log('游戏结束');
    
    return game.getStatus();
`);

console.log('游戏结果:', result.value);
```

### 2. 实时数据监控

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建数据监控器类
class DataMonitor {
    constructor() {
        this.data = [];
        this.alerts = [];
        this.thresholds = {
            temperature: { min: 0, max: 100 },
            humidity: { min: 20, max: 80 },
            pressure: { min: 900, max: 1100 }
        };
    }
    
    addDataPoint(type, value, timestamp = Date.now()) {
        const dataPoint = { type, value, timestamp };
        this.data.push(dataPoint);
        
        // 检查阈值
        this.checkThresholds(dataPoint);
        
        return this.data.length;
    }
    
    checkThresholds(dataPoint) {
        const threshold = this.thresholds[dataPoint.type];
        if (!threshold) return;
        
        if (dataPoint.value < threshold.min || dataPoint.value > threshold.max) {
            const alert = {
                type: 'threshold_exceeded',
                dataType: dataPoint.type,
                value: dataPoint.value,
                threshold: threshold,
                timestamp: dataPoint.timestamp
            };
            this.alerts.push(alert);
        }
    }
    
    getLatestData(type, count = 10) {
        return this.data
            .filter(d => !type || d.type === type)
            .slice(-count);
    }
    
    getAlerts() {
        return [...this.alerts];
    }
    
    clearAlerts() {
        this.alerts = [];
        return true;
    }
    
    getStatistics() {
        const stats = {};
        const types = [...new Set(this.data.map(d => d.type))];
        
        types.forEach(type => {
            const values = this.data.filter(d => d.type === type).map(d => d.value);
            stats[type] = {
                count: values.length,
                min: Math.min(...values),
                max: Math.max(...values),
                avg: values.reduce((a, b) => a + b, 0) / values.length
            };
        });
        
        return stats;
    }
}

// 创建沙箱并注册数据监控器
const sandbox = createSandbox();
const monitor = new DataMonitor();
sandbox.registerInstance('monitor', monitor);

// 执行数据监控
const result = await sandbox.executeCode(`
    console.log('开始数据监控...');
    
    // 添加温度数据
    monitor.addDataPoint('temperature', 25);
    monitor.addDataPoint('temperature', 30);
    monitor.addDataPoint('temperature', 35);
    monitor.addDataPoint('temperature', 105); // 超过阈值
    
    // 添加湿度数据
    monitor.addDataPoint('humidity', 50);
    monitor.addDataPoint('humidity', 60);
    monitor.addDataPoint('humidity', 15); // 低于阈值
    monitor.addDataPoint('humidity', 70);
    
    // 添加压力数据
    monitor.addDataPoint('pressure', 1000);
    monitor.addDataPoint('pressure', 950);
    monitor.addDataPoint('pressure', 1200); // 超过阈值
    monitor.addDataPoint('pressure', 1050);
    
    console.log('数据点总数:', monitor.getLatestData().length);
    
    // 获取最新数据
    const latestTemp = monitor.getLatestData('temperature', 5);
    console.log('最新温度数据:', latestTemp);
    
    // 获取警报
    const alerts = monitor.getAlerts();
    console.log('警报数量:', alerts.length);
    console.log('警报详情:', alerts);
    
    // 获取统计信息
    const stats = monitor.getStatistics();
    console.log('统计信息:', stats);
    
    console.log('数据监控完成');
    
    return {
        totalDataPoints: monitor.getLatestData().length,
        alerts: alerts,
        statistics: stats
    };
`);

console.log('监控结果:', result.value);
```

## 🔧 实用工具示例

### 1. 配置管理器

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建配置管理器类
class ConfigManager {
    constructor() {
        this.config = {};
        this.defaults = {};
        this.validators = {};
    }
    
    setDefault(key, value) {
        this.defaults[key] = value;
        return true;
    }
    
    setValidator(key, validator) {
        this.validators[key] = validator;
        return true;
    }
    
    set(key, value) {
        // 验证值
        if (this.validators[key]) {
            const isValid = this.validators[key](value);
            if (!isValid) {
                throw new Error(`配置项 ${key} 的值无效`);
            }
        }
        
        this.config[key] = value;
        return true;
    }
    
    get(key) {
        return this.config[key] !== undefined ? this.config[key] : this.defaults[key];
    }
    
    getAll() {
        return { ...this.defaults, ...this.config };
    }
    
    reset() {
        this.config = {};
        return true;
    }
    
    export() {
        return JSON.stringify(this.getAll(), null, 2);
    }
    
    import(configJson) {
        const imported = JSON.parse(configJson);
        Object.entries(imported).forEach(([key, value]) => {
            this.set(key, value);
        });
        return true;
    }
}

// 创建沙箱并注册配置管理器
const sandbox = createSandbox();
const config = new ConfigManager();
sandbox.registerInstance('config', config);

// 执行配置管理
const result = await sandbox.executeCode(`
    console.log('开始配置管理...');
    
    // 设置默认值
    config.setDefault('apiUrl', 'https://api.example.com');
    config.setDefault('timeout', 5000);
    config.setDefault('retries', 3);
    config.setDefault('debug', false);
    
    // 设置验证器
    config.setValidator('timeout', (value) => typeof value === 'number' && value > 0);
    config.setValidator('retries', (value) => typeof value === 'number' && value >= 0);
    config.setValidator('debug', (value) => typeof value === 'boolean');
    
    // 设置配置值
    config.set('apiUrl', 'https://api.production.com');
    config.set('timeout', 10000);
    config.set('retries', 5);
    config.set('debug', true);
    
    // 获取配置值
    const apiUrl = config.get('apiUrl');
    const timeout = config.get('timeout');
    const retries = config.get('retries');
    const debug = config.get('debug');
    
    console.log('API URL:', apiUrl);
    console.log('超时时间:', timeout);
    console.log('重试次数:', retries);
    console.log('调试模式:', debug);
    
    // 获取所有配置
    const allConfig = config.getAll();
    console.log('所有配置:', allConfig);
    
    // 导出配置
    const exportedConfig = config.export();
    console.log('导出的配置:', exportedConfig);
    
    console.log('配置管理完成');
    
    return {
        apiUrl,
        timeout,
        retries,
        debug,
        allConfig,
        exportedConfig
    };
`);

console.log('配置管理结果:', result.value);
```

### 2. 缓存管理器

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建缓存管理器类
class CacheManager {
    constructor(maxSize = 100, ttl = 300000) { // 默认5分钟TTL
        this.cache = new Map();
        this.maxSize = maxSize;
        this.ttl = ttl;
        this.timers = new Map();
    }
    
    set(key, value, customTtl) {
        // 如果缓存已满，删除最旧的项
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.delete(firstKey);
        }
        
        // 设置值
        this.cache.set(key, {
            value: value,
            timestamp: Date.now()
        });
        
        // 设置过期定时器
        const ttl = customTtl || this.ttl;
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
        }
        
        const timer = setTimeout(() => {
            this.delete(key);
        }, ttl);
        
        this.timers.set(key, timer);
        
        return true;
    }
    
    get(key) {
        const item = this.cache.get(key);
        if (!item) return null;
        
        // 检查是否过期
        if (Date.now() - item.timestamp > this.ttl) {
            this.delete(key);
            return null;
        }
        
        return item.value;
    }
    
    has(key) {
        return this.cache.has(key) && this.get(key) !== null;
    }
    
    delete(key) {
        const deleted = this.cache.delete(key);
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
            this.timers.delete(key);
        }
        return deleted;
    }
    
    clear() {
        this.cache.clear();
        this.timers.forEach(timer => clearTimeout(timer));
        this.timers.clear();
        return true;
    }
    
    size() {
        return this.cache.size;
    }
    
    keys() {
        return Array.from(this.cache.keys());
    }
    
    getStats() {
        return {
            size: this.cache.size,
            maxSize: this.maxSize,
            ttl: this.ttl,
            keys: this.keys()
        };
    }
}

// 创建沙箱并注册缓存管理器
const sandbox = createSandbox();
const cache = new CacheManager(5, 10000); // 最大5项，10秒TTL
sandbox.registerInstance('cache', cache);

// 执行缓存管理
const result = await sandbox.executeCode(`
    console.log('开始缓存管理...');
    
    // 设置缓存项
    cache.set('user1', { id: 1, name: 'Alice' });
    cache.set('user2', { id: 2, name: 'Bob' });
    cache.set('user3', { id: 3, name: 'Charlie' });
    
    console.log('缓存大小:', cache.size());
    console.log('缓存键:', cache.keys());
    
    // 获取缓存项
    const user1 = cache.get('user1');
    const user2 = cache.get('user2');
    const user3 = cache.get('user3');
    
    console.log('用户1:', user1);
    console.log('用户2:', user2);
    console.log('用户3:', user3);
    
    // 检查缓存项是否存在
    const hasUser1 = cache.has('user1');
    const hasUser4 = cache.has('user4');
    
    console.log('用户1存在:', hasUser1);
    console.log('用户4存在:', hasUser4);
    
    // 设置更多项以测试最大大小
    cache.set('user4', { id: 4, name: 'David' });
    cache.set('user5', { id: 5, name: 'Eve' });
    cache.set('user6', { id: 6, name: 'Frank' }); // 这会删除最旧的项
    
    console.log('添加更多项后的缓存大小:', cache.size());
    console.log('添加更多项后的缓存键:', cache.keys());
    
    // 获取统计信息
    const stats = cache.getStats();
    console.log('缓存统计:', stats);
    
    console.log('缓存管理完成');
    
    return {
        size: cache.size(),
        keys: cache.keys(),
        stats: stats
    };
`);

console.log('缓存管理结果:', result.value);
```

## 🔄 回调系统高级示例

### 1. 完整的回调系统示例

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建测试服务类
class TestService {
    add(a, b) {
        return a + b;
    }
    
    async delayedMessage(message, delay = 100) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return `Delayed: ${message}`;
    }
    
    processData(data) {
        if (!Array.isArray(data)) {
            throw new Error('Data must be an array');
        }
        return data.map(item => item * 2);
    }
}

// 创建沙箱并注册服务
const sandbox = createSandbox();
const testService = new TestService();
sandbox.registerInstance('testService', testService);

// 综合回调处理器
const comprehensiveCallbacks = {
    onMethodCall: async (info) => {
        console.log(`🔍 方法调用监控: ${info.instanceName}.${info.methodName}`);
        console.log('📊 参数信息:', info.originalParameters);
        console.log('⚡ 异步状态:', info.isAsync ? '异步' : '同步');
        
        const { arg0, arg1 } = info.originalParameters;
        
        // 1. 参数类型验证
        if (info.methodName === 'add') {
            if (typeof arg0 !== 'number' || typeof arg1 !== 'number') {
                return {
                    success: false,
                    error: 'Add method requires two numbers'
                };
            }
        }
        
        // 2. 参数范围验证
        if (info.methodName === 'add' && (Math.abs(arg0) > 1000 || Math.abs(arg1) > 1000)) {
            return {
                success: false,
                error: 'Parameters must be between -1000 and 1000'
            };
        }
        
        // 3. 业务逻辑验证
        if (info.methodName === 'add' && arg0 < 0 && arg1 < 0) {
            return {
                success: false,
                error: 'Both parameters cannot be negative'
            };
        }
        
        // 4. 异步方法验证
        if (info.methodName === 'delayedMessage') {
            if (typeof arg0 === 'string' && arg0.length === 0) {
                return {
                    success: false,
                    error: 'Message cannot be empty'
                };
            }
            
            if (typeof arg1 === 'number' && (arg1 < 0 || arg1 > 5000)) {
                return {
                    success: false,
                    error: 'Delay must be between 0 and 5000ms'
                };
            }
        }
        
        // 5. 数据处理方法验证
        if (info.methodName === 'processData') {
            if (!Array.isArray(arg0)) {
                return {
                    success: false,
                    error: 'Data must be an array'
                };
            }
            
            if (arg0.length > 1000) {
                return {
                    success: false,
                    error: 'Data array too large (max 1000 items)'
                };
            }
        }
        
        // 6. 参数修正功能
        if (info.methodName === 'add') {
            let correctedArg0 = arg0;
            let correctedArg1 = arg1;
            
            // 自动修正负数
            if (typeof arg0 === 'number' && arg0 < 0) {
                correctedArg0 = Math.abs(arg0);
                console.log(`🔧 参数1从 ${arg0} 修正为 ${correctedArg0}`);
            }
            
            if (typeof arg1 === 'number' && arg1 < 0) {
                correctedArg1 = Math.abs(arg1);
                console.log(`🔧 参数2从 ${arg1} 修正为 ${correctedArg1}`);
            }
            
            // 如果参数被修正，返回修正后的参数
            if (correctedArg0 !== arg0 || correctedArg1 !== arg1) {
                return {
                    success: true,
                    modifiedParameters: {
                        arg0: correctedArg0,
                        arg1: correctedArg1
                    }
                };
            }
        }
        
        console.log('✅ 验证通过，允许方法执行');
        return { success: true };
    }
};

// 执行综合测试
const result = await sandbox.executeCode(`
    console.log('🚀 开始综合回调测试...');
    
    // 测试1: 基本加法（正常参数）
    const sum1 = testService.add(10, 20);
    console.log('✅ 正常加法:', sum1);
    
    // 测试2: 负数参数（会被自动修正）
    const sum2 = testService.add(-5, -3);
    console.log('🔧 负数修正后:', sum2);
    
    // 测试3: 异步方法
    const message = await testService.delayedMessage('Hello World', 50);
    console.log('⚡ 异步消息:', message);
    
    // 测试4: 数据处理
    const data = [1, 2, 3, 4, 5];
    const processed = testService.processData(data);
    console.log('📊 数据处理:', processed);
    
    // 测试5: 错误情况（会被回调拦截）
    try {
        const invalidSum = testService.add('invalid', 'parameters');
        console.log('❌ 这不应该执行');
    } catch (error) {
        console.log('🛡️ 错误被拦截:', error.message);
    }
    
    console.log('🎉 综合测试完成');
    
    return {
        sum1,
        sum2,
        message,
        processed,
        testCompleted: true
    };
`, { callbacks: comprehensiveCallbacks });

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('🎯 综合测试结果:', result.value);
} else {
    console.error('❌ 测试失败:', result.error);
}
```

### 2. 回调系统性能监控

```javascript
// 性能监控回调
const performanceMonitoringCallbacks = {
    onMethodCall: (info) => {
        const startTime = performance.now();
        
        console.log(`⏱️ 方法调用开始: ${info.instanceName}.${info.methodName}`);
        
        // 记录调用统计
        const callStats = {
            method: `${info.instanceName}.${info.methodName}`,
            timestamp: Date.now(),
            parameters: info.originalParameters,
            isAsync: info.isAsync
        };
        
        // 简单的性能检查
        if (info.methodName === 'processData' && Array.isArray(info.originalParameters.arg0)) {
            const dataSize = info.originalParameters.arg0.length;
            if (dataSize > 10000) {
                console.warn(`⚠️ 大数据处理警告: ${dataSize} 项数据`);
            }
        }
        
        const endTime = performance.now();
        const duration = endTime - startTime;
        
        console.log(`⏱️ 回调处理耗时: ${duration.toFixed(2)}ms`);
        
        return { success: true };
    }
};

const result = await sandbox.executeCode(`
    console.log('📊 开始性能监控测试...');
    
    // 测试小数据处理
    const smallData = Array.from({ length: 100 }, (_, i) => i);
    const smallResult = testService.processData(smallData);
    console.log('📈 小数据处理完成:', smallResult.length, '项');
    
    // 测试大数据处理
    const largeData = Array.from({ length: 5000 }, (_, i) => i);
    const largeResult = testService.processData(largeData);
    console.log('📈 大数据处理完成:', largeResult.length, '项');
    
    return {
        smallDataSize: smallResult.length,
        largeDataSize: largeResult.length,
        performanceTest: 'completed'
    };
`, { callbacks: performanceMonitoringCallbacks });
```

## 🎯 综合应用示例

### 1. 完整的任务调度系统

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建任务调度器类
class TaskScheduler {
    constructor() {
        this.tasks = new Map();
        this.running = new Map();
        this.completed = new Map();
        this.failed = new Map();
        this.nextId = 1;
    }
    
    addTask(name, code, options = {}) {
        const task = {
            id: this.nextId++,
            name: name,
            code: code,
            options: options,
            status: 'pending',
            createdAt: Date.now(),
            startedAt: null,
            completedAt: null,
            result: null,
            error: null
        };
        
        this.tasks.set(task.id, task);
        return task.id;
    }
    
    startTask(id) {
        const task = this.tasks.get(id);
        if (!task || task.status !== 'pending') {
            return false;
        }
        
        task.status = 'running';
        task.startedAt = Date.now();
        this.running.set(id, task);
        
        return true;
    }
    
    completeTask(id, result) {
        const task = this.tasks.get(id);
        if (!task || task.status !== 'running') {
            return false;
        }
        
        task.status = 'completed';
        task.completedAt = Date.now();
        task.result = result;
        
        this.running.delete(id);
        this.completed.set(id, task);
        
        return true;
    }
    
    failTask(id, error) {
        const task = this.tasks.get(id);
        if (!task || task.status !== 'running') {
            return false;
        }
        
        task.status = 'failed';
        task.completedAt = Date.now();
        task.error = error;
        
        this.running.delete(id);
        this.failed.set(id, task);
        
        return true;
    }
    
    getTask(id) {
        return this.tasks.get(id);
    }
    
    getTasksByStatus(status) {
        return Array.from(this.tasks.values()).filter(task => task.status === status);
    }
    
    getStats() {
        return {
            total: this.tasks.size,
            pending: this.getTasksByStatus('pending').length,
            running: this.getTasksByStatus('running').length,
            completed: this.getTasksByStatus('completed').length,
            failed: this.getTasksByStatus('failed').length
        };
    }
    
    clearCompleted() {
        this.completed.clear();
        this.failed.clear();
        return true;
    }
}

// 创建沙箱并注册任务调度器
const sandbox = createSandbox();
const scheduler = new TaskScheduler();
sandbox.registerInstance('scheduler', scheduler);

// 执行任务调度
const result = await sandbox.executeCode(`
    console.log('开始任务调度...');
    
    // 添加任务
    const task1Id = scheduler.addTask('计算任务', 'return 2 + 2;');
    const task2Id = scheduler.addTask('字符串任务', 'return "Hello, World!";');
    const task3Id = scheduler.addTask('数组任务', 'return [1, 2, 3, 4, 5];');
    
    console.log('添加的任务ID:', task1Id, task2Id, task3Id);
    
    // 启动任务
    scheduler.startTask(task1Id);
    scheduler.startTask(task2Id);
    scheduler.startTask(task3Id);
    
    console.log('任务启动后的状态:', scheduler.getStats());
    
    // 模拟任务完成
    scheduler.completeTask(task1Id, 4);
    scheduler.completeTask(task2Id, "Hello, World!");
    scheduler.completeTask(task3Id, [1, 2, 3, 4, 5]);
    
    console.log('任务完成后的状态:', scheduler.getStats());
    
    // 获取任务详情
    const task1 = scheduler.getTask(task1Id);
    const task2 = scheduler.getTask(task2Id);
    const task3 = scheduler.getTask(task3Id);
    
    console.log('任务1详情:', task1);
    console.log('任务2详情:', task2);
    console.log('任务3详情:', task3);
    
    // 获取已完成的任务
    const completedTasks = scheduler.getTasksByStatus('completed');
    console.log('已完成的任务:', completedTasks);
    
    console.log('任务调度完成');
    
    return {
        stats: scheduler.getStats(),
        completedTasks: completedTasks
    };
`);

console.log('任务调度结果:', result.value);
```

### 2. 数据转换管道

```javascript
import { createSandbox, ExecutionStatus } from 'ai-forge-core';

// 创建数据转换管道类
class DataPipeline {
    constructor() {
        this.steps = [];
        this.data = null;
    }
    
    addStep(name, transformer) {
        this.steps.push({ name, transformer });
        return this.steps.length;
    }
    
    setData(data) {
        this.data = data;
        return true;
    }
    
    execute() {
        if (!this.data) {
            throw new Error('没有设置数据');
        }
        
        let result = this.data;
        const results = [];
        
        for (const step of this.steps) {
            try {
                result = step.transformer(result);
                results.push({
                    step: step.name,
                    success: true,
                    result: result
                });
            } catch (error) {
                results.push({
                    step: step.name,
                    success: false,
                    error: error.message
                });
                break;
            }
        }
        
        return {
            finalResult: result,
            stepResults: results
        };
    }
    
    clear() {
        this.steps = [];
        this.data = null;
        return true;
    }
    
    getSteps() {
        return this.steps.map(step => step.name);
    }
}

// 创建沙箱并注册数据管道
const sandbox = createSandbox();
const pipeline = new DataPipeline();
sandbox.registerInstance('pipeline', pipeline);

// 执行数据转换管道
const result = await sandbox.executeCode(`
    console.log('开始数据转换管道...');
    
    // 设置原始数据
    const rawData = [
        { name: 'Alice', age: 25, city: 'New York' },
        { name: 'Bob', age: 30, city: 'London' },
        { name: 'Charlie', age: 35, city: 'Paris' },
        { name: 'David', age: 28, city: 'Tokyo' }
    ];
    
    pipeline.setData(rawData);
    console.log('原始数据:', rawData);
    
    // 添加转换步骤
    pipeline.addStep('过滤成年人', (data) => {
        return data.filter(person => person.age >= 30);
    });
    
    pipeline.addStep('添加ID', (data) => {
        return data.map((person, index) => ({
            ...person,
            id: index + 1
        }));
    });
    
    pipeline.addStep('格式化姓名', (data) => {
        return data.map(person => ({
            ...person,
            name: person.name.toUpperCase()
        }));
    });
    
    pipeline.addStep('计算平均年龄', (data) => {
        const totalAge = data.reduce((sum, person) => sum + person.age, 0);
        const avgAge = totalAge / data.length;
        return {
            people: data,
            averageAge: avgAge,
            count: data.length
        };
    });
    
    console.log('管道步骤:', pipeline.getSteps());
    
    // 执行管道
    const pipelineResult = pipeline.execute();
    console.log('管道执行结果:', pipelineResult);
    
    console.log('数据转换管道完成');
    
    return pipelineResult;
`);

console.log('数据转换结果:', result.value);
```

## 📚 下一步

现在您已经了解了各种使用示例，可以继续学习：

1. **[故障排除](./08-troubleshooting-and-best-practices.md)** - 了解常见问题和解决方案
2. **[API 参考](./07-api-reference.md)** - 查看完整的 API 文档
