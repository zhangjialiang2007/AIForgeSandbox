# 快速开始指南

本指南将帮助您快速上手 `ScriptSandbox`，了解基本的使用方法和核心概念。

## 📦 安装

```bash
npm install ai-forge-sandbox
```

## 🚀 快速开始

### 1. 基本设置

```javascript
import {
    ScriptSandbox,
    createSandbox,
    InstanceInvoker,
    ExecutionStatus
} from 'ai-forge-sandbox';

// 创建沙箱实例
const sandbox = createSandbox({
    customSecurityRules: []
});

// 或者在浏览器中使用 UMD 版本
const sandbox = new AIForgeSandbox.ScriptSandbox();
```

### 2. 基础配置

```javascript
// 创建沙箱实例
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'no-eval',
            description: '禁止使用 eval',
            enabled: true,
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\beval\s*\(/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('eval('),
                errors: code.includes('eval(') ? ['不允许使用 eval 函数'] : []
            })
        }
    ]
});

console.log('✅ 沙箱初始化成功');
```

### 3. 注册实例并执行代码

```javascript
// 创建并注册服务实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());
sandbox.registerInstance('userService', userService);

// 执行代码
const result = await sandbox.executeCode(`
    const user = await userService.createUser({
        name: 'Alice',
        email: 'alice@example.com'
    });
    console.log('User created:', user);
    return user.id;
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('执行结果:', result.value);
} else {
    console.error('执行失败:', result.error);
}
```

## 📋 基本配置选项

### SandboxOptions 接口

```typescript
interface SandboxOptions {
    /** 自定义安全规则 */
    customSecurityRules?: SecurityRule[];
}
```

### 安全规则配置

```javascript
const customRules = [
    {
        name: 'no-eval',
        description: '禁止使用 eval',
        enabled: true,
        type: 'FORBIDDEN_KEYWORD',
        pattern: /\beval\s*\(/,
        severity: 'error',
        check: (code) => ({
            valid: !code.includes('eval('),
            errors: code.includes('eval(') ? ['不允许使用 eval 函数'] : []
        })
    }
];

const sandbox = createSandbox({
    customSecurityRules: customRules
});
```

## 🎯 核心功能演示

### 1. 实例管理

```javascript
// 注册多个实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());
sandbox.registerInstance('userService', userService);

const dataProcessor = new InstanceInvoker();
dataProcessor.setInstance(new DataProcessor());
sandbox.registerInstance('dataProcessor', dataProcessor);

// 列出已注册的实例
const instances = sandbox.listRegisteredInstances();
console.log('已注册实例:', instances);

// 检查实例是否存在
if (sandbox.hasInstance('userService')) {
    console.log('userService 实例已注册');
}

// 获取实例
const userServiceInstance = sandbox.getInstance('userService');
```

### 2. 代码执行

```javascript
// 基本代码执行
const result = await sandbox.executeCode(`
    const numbers = [1, 2, 3, 4, 5];
    const doubled = numbers.map(x => x * 2);
    const sum = doubled.reduce((acc, curr) => acc + curr, 0);
    
    console.log('原始数组:', numbers);
    console.log('翻倍后:', doubled);
    console.log('总和:', sum);
    
    return { numbers, doubled, sum };
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('执行成功:', result.value);
    console.log('执行时间:', result.executionDuration + 'ms');
} else {
    console.error('执行失败:', result.error);
}
```

### 3. 异步操作

```javascript
// 异步代码执行
const asyncResult = await sandbox.executeCode(`
    // 模拟异步操作
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    console.log('开始异步操作...');
    await delay(1000);
    console.log('异步操作完成');
    
    // 调用已注册的服务
    const user = await userService.getUserById(1);
    console.log('获取用户:', user);
    
    return user;
`);

if (asyncResult.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('异步执行成功:', asyncResult.value);
} else {
    console.error('异步执行失败:', asyncResult.error);
}
```

### 4. 执行控制

```javascript
// 创建命名执行实例，支持控制操作
const controlledResult = await sandbox.executeCode(`
    for (let i = 0; i < 1000000; i++) {
        console.log('处理项目:', i);
        // 模拟工作
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    return '处理完成';
`, {
    name: 'data-processor',
    timeout: 30000, // 30秒超时
    onStatusChange: (status, reason) => {
        console.log('执行状态变化:', status, reason);
    }
});

// 控制执行实例
if (sandbox.hasExecutionInstance('data-processor')) {
    // 暂停执行
    await sandbox.pause('data-processor', '用户暂停');
    
    // 恢复执行
    await sandbox.resume('data-processor', '用户恢复');
    
    // 停止执行
    await sandbox.stop('data-processor', '用户停止');
}

// 查询执行状态
const status = sandbox.getExecutionStatus('data-processor');
const activeExecutions = sandbox.getActiveExecutions();
```

## 🔧 错误处理

### 基本错误处理

```javascript
const result = await sandbox.executeCode(userCode);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    // 记录错误日志
    console.error('沙箱执行失败:', {
        error: result.error,
        executionDuration: result.executionDuration,
        executionStatus: result.executionStatus,
        interruptReason: result.interruptReason
    });
    
    // 向用户显示友好的错误信息
    return { error: '代码执行失败，请检查语法' };
}
```

### 错误类型处理

```javascript
const result = await sandbox.executeCode(code);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    switch (result.executionStatus) {
        case 'error':
            console.error('运行时错误:', result.error);
            break;
        case 'timeout':
            console.error('执行超时:', result.error);
            break;
        case 'stopped':
            console.log('执行被停止:', result.interruptReason);
            break;
        default:
            console.error('未知错误:', result.error);
    }
}
```

## 🎮 沙箱测试器

### 使用内置测试器

```javascript
// 在浏览器中打开沙箱测试器
// 访问: 项目提供的 sandbox 测试页面（具体路径以你的构建/部署方式为准）

// 测试器功能：
// - 代码编辑器（Monaco Editor）
// - 实时执行结果
// - 实例管理
// - 执行控制（暂停/恢复/停止）
// - 预设脚本模板
// - 导出/导入功能
```

### 预设脚本模板

```javascript
// 基础功能测试
const basicTest = `
    console.log('Hello, Sandbox!');
    const result = 2 + 2;
    console.log('2 + 2 =', result);
    return result;
`;

// 变量和函数测试
const variableTest = `
    const name = 'Alice';
    const age = 25;
    const greet = (name, age) => \`Hello, \${name}! You are \${age} years old.\`;
    
    const message = greet(name, age);
    console.log(message);
    return message;
`;

// 异步操作测试
const asyncTest = `
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    console.log('开始异步操作...');
    await delay(1000);
    console.log('异步操作完成');
    
    return '异步测试完成';
`;
```

## 📚 下一步

现在您已经了解了 `ScriptSandbox` 的基本用法，可以继续学习：

1. **[核心概念](./02-core-concepts.md)** - 深入了解沙箱的工作原理
2. **[实例管理](./03-instance-management.md)** - 学习如何管理 InstanceInvoker 实例
3. **[代码执行](./04-code-execution.md)** - 掌握代码执行的各种方式
4. **[安全特性](./05-security-features.md)** - 了解安全机制和配置
5. **[执行控制](./06-execution-control.md)** - 学习如何控制长时间运行的脚本

## 🆘 获取帮助

如果您在使用过程中遇到问题：

1. 查看 **[故障排除指南](./08-troubleshooting-and-best-practices.md)**
2. 参考 **[API 参考](./07-api-reference.md)**
3. 查看 **[示例代码](./09-examples.md)**
4. 检查控制台错误信息和执行状态

## 💡 提示

- 沙箱默认提供详细的错误信息和堆栈跟踪
- 使用命名执行实例可以更好地控制长时间运行的脚本
- 合理组织和命名注册的实例，提高代码可读性
- 利用沙箱测试器进行交互式开发和调试
