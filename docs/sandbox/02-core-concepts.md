# 核心概念

本文说明使用 `ScriptSandbox` 时应掌握的能力与安全要点，便于正确集成与排错（细节以 **[API 参考](./07-api-reference.md)** 与 **[安全特性](./05-security-features.md)** 为准）。

## 能做什么（概览）

- **受控执行**：对用户提供的 JavaScript 字符串进行校验后，在隔离环境中运行并返回结构化结果（`SandboxExecutionResult`）。
- **安全策略**：通过内置规则与自定义 `SecurityRule` 限制关键字、全局对象、属性访问等（见下文示例与 **[安全特性](./05-security-features.md)**）。
- **与业务对接**：将 `InstanceInvoker` 注册到沙箱后，脚本中可按文档约定调用上面的方法。
- **长任务控制**：对命名执行实例支持暂停、恢复、停止与超时等（见 **[执行控制](./06-execution-control.md)**）。
- **预编译**：`compile` / `execute` 分离，适合同一段脚本多次执行或需要稳定 `sourceURL` 的调试场景（见 **[代码执行](./04-code-execution.md)**）。

## 🔒 安全模型

执行前会根据规则做静态检查；具体禁止项与允许的全局 API 以当前版本默认规则及你的自定义配置为准，请勿依赖本文列举的某一固定列表。

### 安全规则类型

#### 1. 禁止关键字 (FORBIDDEN_KEYWORD)
```javascript
{
    name: 'no-eval',
    type: 'FORBIDDEN_KEYWORD',
    pattern: /\beval\s*\(/,
    severity: 'error'
}
```

#### 2. 禁止全局对象 (FORBIDDEN_GLOBAL)
```javascript
{
    name: 'no-window',
    type: 'FORBIDDEN_GLOBAL',
    pattern: /\bwindow\b/,
    severity: 'error'
}
```

#### 3. 禁止属性访问 (FORBIDDEN_PROPERTY)
```javascript
{
    name: 'no-prototype',
    type: 'FORBIDDEN_PROPERTY',
    pattern: /\.prototype\./,
    severity: 'error'
}
```

### 允许的安全 API

#### 控制台输出
```javascript
console.log('Hello, World!');
console.warn('Warning message');
console.error('Error message');
console.info('Info message');
```

#### JSON 操作
```javascript
const data = JSON.parse('{"name": "Alice"}');
const json = JSON.stringify({name: 'Alice', age: 25});
```

#### 数学运算
```javascript
Math.PI;                    // 3.141592653589793
Math.sin(Math.PI / 2);      // 1
Math.max(1, 2, 3, 4, 5);    // 5
Math.random();              // 0.123456789
```

#### 字符串方法
```javascript
const str = 'Hello, World!';
str.toUpperCase();          // 'HELLO, WORLD!'
str.toLowerCase();          // 'hello, world!'
str.split(',');             // ['Hello', ' World!']
str.includes('World');      // true
```

#### 数组方法
```javascript
const arr = [1, 2, 3, 4, 5];
arr.map(x => x * 2);        // [2, 4, 6, 8, 10]
arr.filter(x => x > 3);     // [4, 5]
arr.reduce((acc, curr) => acc + curr, 0); // 15
```

## 🎯 执行模型

### 执行流程（概念）

用户代码 → 校验与安全规则通过 → 在隔离环境中运行 → 返回带 `executionStatus`、`executionDuration` 等字段的结果。超时或中断等情况会体现在状态与 `interruptReason` 等字段中。

### 执行状态

与导出枚举 **`ExecutionStatus`** 一致，包括（节选）：

```typescript
enum ExecutionStatus {
    STARTING = 'starting',
    RUNNING = 'running',
    PAUSING = 'pausing',
    PAUSED = 'paused',
    RESUMING = 'resuming',
    STOPPING = 'stopping',
    STOPPED = 'stopped',
    COMPLETED = 'completed',
    ERROR = 'error'
}
```

### 执行实例管理

```javascript
// 创建命名执行实例
const result = await sandbox.executeCode(code, {
    name: 'my-task',
    timeout: 30000,
    onStatusChange: (status, reason) => {
        console.log('状态变化:', status, reason);
    }
});

// 控制执行实例
await sandbox.pause('my-task', '用户暂停');
await sandbox.resume('my-task', '用户恢复');
await sandbox.stop('my-task', '用户停止');

// 查询状态
const status = sandbox.getExecutionStatus('my-task');
const activeExecutions = sandbox.getActiveExecutions();
```

## 🔧 实例管理模型

### InstanceInvoker 集成

```javascript
// 注册实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());
sandbox.registerInstance('userService', userService);

// 在代码中使用
const result = await sandbox.executeCode(`
    const user = await userService.createUser({
        name: 'Alice',
        email: 'alice@example.com'
    });
    return user;
`);
```

### 实例生命周期

```mermaid
graph LR
    A[创建 InstanceInvoker] --> B[设置实例对象]
    B --> C[注册到沙箱]
    C --> D[代码中调用]
    D --> E[执行实例方法]
    E --> F[返回结果]
    F --> G[注销实例]
```

### 实例访问控制

实例名称须为合法 JavaScript 标识符；`registerInstance` 在校验失败时会抛出错误。传入的对象应为 `InstanceInvoker` 实例（参见 InstanceInvoker 文档）。

## 📊 性能与观测

### 执行耗时

`SandboxExecutionResult` 提供 **`executionDuration`**（毫秒）用于观测单次执行耗时。其它字段以类型定义为准。

### 调优思路

```javascript
// 1. 合理使用命名执行实例
const result = await sandbox.executeCode(longRunningCode, {
    name: 'optimized-task',
    timeout: 60000
});

// 2. 避免创建大量对象
const optimizedCode = `
    // 使用数组而不是对象来存储大量数据
    const data = new Array(1000).fill(0).map((_, i) => i);
    return data;
`;

// 3. 合理使用异步操作
const asyncOptimizedCode = `
    // 使用 Promise.all 并行处理
    const results = await Promise.all([
        userService.getUser(1),
        userService.getUser(2),
        userService.getUser(3)
    ]);
    return results;
`;
```

## 🎮 交互模型

### 沙箱测试器集成

```javascript
// 在浏览器环境中使用
if (typeof window !== 'undefined') {
    // 创建全局沙箱实例
    window.sandbox = createSandbox();
    
    // 注册实例到全局
    window.userService = new InstanceInvoker();
    window.userService.setInstance(new UserService());
    window.sandbox.registerInstance('userService', window.userService);
    
    // 执行代码
    const result = await window.sandbox.executeCode(userCode);
}
```

### 事件驱动模型

```javascript
// 状态变化监听
const result = await sandbox.executeCode(code, {
    name: 'event-driven-task',
    onStatusChange: (status, reason) => {
        switch (status) {
            case 'starting':
                console.log('任务开始执行');
                break;
            case 'running':
                console.log('任务正在运行');
                break;
            case 'paused':
                console.log('任务已暂停:', reason);
                break;
            case 'completed':
                console.log('任务执行完成');
                break;
            case 'stopped':
                console.log('任务被停止:', reason);
                break;
            case 'error':
                console.log('任务执行出错:', reason);
                break;
        }
    }
});
```

## 🔍 调试模型

### 错误信息结构

```javascript
const result = await sandbox.executeCode(code);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.error('执行失败:', {
        error: result.error,
        executionDuration: result.executionDuration,
        executionStatus: result.executionStatus,
        interruptReason: result.interruptReason,
        executionName: result.executionName,
        callStack: result.callStack
    });
}
```

### 调试技巧

```javascript
// 1. 分段测试
const testCode = `
    console.log('Step 1: 变量声明');
    const name = 'Alice';
    
    console.log('Step 2: 函数调用');
    const greeting = \`Hello, \${name}!\`;
    
    console.log('Step 3: 返回结果');
    return greeting;
`;

// 2. 使用控制台输出
const debugCode = `
    console.log('开始执行');
    console.log('当前时间:', new Date().toISOString());
    
    const result = await userService.getUser(1);
    console.log('获取用户结果:', result);
    
    return result;
`;

// 3. 错误处理
const errorHandlingCode = `
    try {
        const result = await userService.getUser(999);
        return result;
    } catch (error) {
        console.error('获取用户失败:', error);
        return null;
    }
`;
```

## 🎯 最佳实践

### 1. 实例命名规范

```javascript
// 推荐：使用描述性的名称
sandbox.registerInstance('userService', userServiceInvoker);
sandbox.registerInstance('dataProcessor', dataProcessorInvoker);
sandbox.registerInstance('emailService', emailServiceInvoker);

// 避免：使用通用名称
sandbox.registerInstance('service', someInvoker);
sandbox.registerInstance('api', anotherInvoker);
```

### 2. 代码组织

```javascript
// 推荐：将复杂逻辑分解为小函数
const complexCode = `
    const processUser = async (userId) => {
        const user = await userService.getUser(userId);
        const processedData = await dataProcessor.process(user);
        return processedData;
    };
    
    const result = await processUser(1);
    return result;
`;

// 避免：将所有逻辑写在一个大块中
const badCode = `
    const user = await userService.getUser(1);
    const processedData = await dataProcessor.process(user);
    const email = await emailService.sendEmail(processedData);
    const log = await logService.log(email);
    return log;
`;
```

### 3. 错误处理

```javascript
// 推荐：完整的错误处理
const robustCode = `
    try {
        const user = await userService.getUser(1);
        if (!user) {
            throw new Error('用户不存在');
        }
        
        const result = await dataProcessor.process(user);
        return { success: true, data: result };
    } catch (error) {
        console.error('处理失败:', error);
        return { success: false, error: error.message };
    }
`;
```

## 📚 下一步

现在您已经了解了 `ScriptSandbox` 的核心概念，可以继续学习：

1. **[实例管理](./03-instance-management.md)** - 深入学习实例管理的最佳实践
2. **[代码执行](./04-code-execution.md)** - 掌握各种代码执行方式
3. **[安全特性](./05-security-features.md)** - 了解安全机制的详细配置
4. **[执行控制](./06-execution-control.md)** - 学习执行控制的高级功能
