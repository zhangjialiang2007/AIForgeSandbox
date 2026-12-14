# 代码执行

本文档详细介绍如何在 `ScriptSandbox` 中执行 JavaScript 代码，包括基本执行、异步操作、错误处理和各种执行模式。

## 🎯 代码执行概述

### 执行流程（概念）

从调用方视角，一次典型的执行路径为：**提交代码字符串** → **校验与安全策略** → **在隔离环境中运行** → **得到带状态与耗时等指标的结构化结果**。具体阶段以当前版本行为为准。

### 执行结果结构

```typescript
interface SandboxExecutionResult {
    value?: SandboxValue;           // 执行结果值（成功时）
    error?: SandboxError;            // 错误信息（失败时）
    callStack?: string[];           // 错误调用栈信息
    executionStatus: ExecutionStatus; // 执行状态（如 completed / error）
    interruptReason?: string;       // 中断原因
    executionDuration: number;      // 执行耗时（毫秒）
    executionName?: string;        // 执行实例名称
    transformedCode?: string;       // 转换后的代码（调试用）
}
```

判断是否成功请使用 **`executionStatus`**（例如与 `ExecutionStatus.COMPLETED` 比较），不要使用文档中未定义的字段。

## 预编译与分离执行（compile / execute）

沙箱支持**先编译、后执行**：`compile(code, options)` 返回可再次执行的脚本句柄；`execute(compiled, options)` 在沙箱环境中运行该句柄。`executeCode` 等价于一次完整的「编译 + 执行」流程。

**使用场景**：同一段代码需要多次执行时，可先 `compile` 一次再多次 `execute`；在 `compile` 时传入 `sourceURL` 便于在调试器中对应到可读脚本名。

**示例**：

```javascript
// 预编译（此时已生成带 sourceURL 的 function，调试器里通过 sourceURL 可查看）
const compileResult = sandbox.compile(code, { sourceURL: 'app.js' });
if (!compileResult.success) {
  console.error('Compile failed:', compileResult.error);
  return;
}

// 多次执行（每次新建沙箱环境）
const r1 = await sandbox.execute(compileResult.compiled, { timeout: 5000 });
const r2 = await sandbox.execute(compileResult.compiled);
```

编译选项（`CompileOptions`）可包含 `strictMode`、`sourceURL`、`debug`、`name`、`callbacks` 等；执行时可通过 `ExecuteCodeOptions` 为每次运行指定 `timeout`、`name`、`callbacks` 等。详见 [07-API 参考](./07-api-reference.md)。

### 向沙箱注入全局变量（globals）

有时你希望在沙箱脚本中直接使用某些预先准备好的工具或对象（例如一组安全的工具函数），可以通过 `globals` 选项注入：

```ts
const result = await sandbox.executeCode(
  `
    if (typeof InjectedValue === 'undefined') {
      throw new Error('InjectedValue is not defined');
    }
    return InjectedValue * 2;
  `,
  {
    globals: {
      InjectedValue: 21
    }
  }
);
// result.value === 42
```

这些 `globals` 只对当前这次执行生效，不会污染其它执行实例；编译阶段也可以通过 `CompileOptions.globals` 指定同样的全局名称，便于在静态分析阶段识别允许使用的标识符。

## 函数调用（functionName / functionArgs）

沙箱支持在 `execute` 或 `executeCode` 时指定要调用的函数名称和参数。脚本中需先定义好函数，执行时通过 `functionName` 指定要调用哪个函数，通过 `functionArgs` 传入参数。

**使用场景**：当一段脚本中定义了多个工具函数，外部调用方希望按需调用其中某个函数并传入参数时，可以先 `compile` 一次脚本，然后多次 `execute` 并指定不同的 `functionName` 和 `functionArgs`。

### 基本用法

```javascript
// 脚本定义了多个函数
const code = `
  function add(a, b) { return a + b; }
  function multiply(a, b) { return a * b; }
`;

// 编译一次
const compileResult = sandbox.compile(code);

// 调用 add 函数
const r1 = await sandbox.execute(compileResult.compiled, {
  functionName: 'add',
  functionArgs: [3, 7]
});
console.log(r1.value); // 10

// 调用 multiply 函数
const r2 = await sandbox.execute(compileResult.compiled, {
  functionName: 'multiply',
  functionArgs: [4, 5]
});
console.log(r2.value); // 20
```

### 通过 executeCode 直接使用

```javascript
const result = await sandbox.executeCode(
  `function greet(name) { return "Hello, " + name + "!"; }`,
  {
    functionName: 'greet',
    functionArgs: ['Alice']
  }
);
console.log(result.value); // "Hello, Alice!"
```

### 调用异步函数

```javascript
const code = `
  async function fetchData(id) {
    const data = { id: id, name: "Item " + id };
    return data;
  }
`;

const result = await sandbox.executeCode(code, {
  functionName: 'fetchData',
  functionArgs: [42]
});
console.log(result.value); // { id: 42, name: "Item 42" }
```

### 函数使用脚本级变量

函数可以使用脚本中定义的变量（闭包）：

```javascript
const code = `
  let prefix = "Result: ";
  function format(value) {
    return prefix + value;
  }
`;

const result = await sandbox.executeCode(code, {
  functionName: 'format',
  functionArgs: [42]
});
console.log(result.value); // "Result: 42"
```

### 配合 globals 注入外部对象

```javascript
const myUtils = {
  double(n) { return n * 2; }
};

const code = `
  function process(value) {
    return myUtils.double(value) + 1;
  }
`;

const result = await sandbox.executeCode(code, {
  functionName: 'process',
  functionArgs: [10],
  globals: { myUtils }
});
console.log(result.value); // 21
```

### 错误处理

当指定的函数不存在或不是函数类型时，会返回错误：

```javascript
const result = await sandbox.executeCode(
  `let x = 42;`,
  { functionName: 'nonExistent' }
);
// result.executionStatus === 'error'
// result.error.message 包含 "nonExistent"
```

## 🔧 自动语法修复

沙箱内置了强大的语法修复功能，能够自动检测和修复常见的语法错误，包括：

### 非标准引号修复

自动将中文引号替换为标准英文引号：

```javascript
// 原始代码（包含中文引号）
const result = await sandbox.executeCode(`
    const message = “你好世界”;  // 中文双引号
    const name = ‘张三’;        // 中文单引号
    return message + name;
`);

// 自动修复为：
// const message = "你好世界";  // 标准双引号
// const name = '张三';        // 标准单引号
```

### 多行字符串修复

自动将跨行字符串转换为模板字符串：

```javascript
// 原始代码（语法错误的多行字符串）
const result = await sandbox.executeCode(`
    const longText = "这是一段很长的文本
    它跨越了多行
    需要自动修复";
    return longText;
`);

// 自动修复为模板字符串：
// const longText = \`这是一段很长的文本
// 它跨越了多行
// 需要自动修复\`;
```

### 支持的修复类型

| 修复类型   | 说明                    | 示例                                      |
| ---------- | ----------------------- | ----------------------------------------- |
| 无效双引号 | 中文双引号 → 英文双引号 | `“文本”` → `"文本"`                       |
| 无效单引号 | 中文单引号 → 英文单引号 | `‘文本’` → `'文本'`                       |
| 多行字符串 | 跨行字符串 → 模板字符串 | `"line1\nline2"` → `` `line1\nline2` ``   |
| 变量插值   | 字符串连接 → 模板插值   | `"Hello " + name` → `` `Hello ${name}` `` |

### 修复配置

```javascript
// 创建沙箱时可以配置修复选项
const sandbox = createSandbox({
  syntaxFixConfig: {
    enableInvalidQuoteFix: true,      // 启用无效引号修复
    enableMultilineStringFix: true,   // 启用多行字符串修复
    enableBraceFix: true,             // 启用括号修复
    enableSemicolonFix: true,         // 启用分号修复
    optimizationConfig: {
      enableDeduplication: true,       // 启用重复修复去重
      sortByConfidence: true,          // 按置信度排序
      maxSuggestions: 10,              // 最大修复建议数
      minConfidenceThreshold: 0.5      // 最小置信度阈值
    }
  }
});
```

## 🚀 基本执行

### 1. 简单代码执行

```javascript
// 基本算术运算
const result = await sandbox.executeCode(`
    const a = 10;
    const b = 20;
    const sum = a + b;
    console.log('10 + 20 =', sum);
    return sum;
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('执行结果:', result.value); // 30
    console.log('执行时间:', result.executionDuration + 'ms');
} else {
    console.error('执行失败:', result.error);
}
```

### 2. 变量和函数

```javascript
// 变量声明和函数调用
const result = await sandbox.executeCode(`
    const name = 'Alice';
    const age = 25;
    
    const greet = (name, age) => \`Hello, \${name}! You are \${age} years old.\`;
    
    const message = greet(name, age);
    console.log(message);
    
    return { name, age, message };
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('执行结果:', result.value);
    // 输出: { name: 'Alice', age: 25, message: 'Hello, Alice! You are 25 years old.' }
}
```

### 3. 数组和对象操作

```javascript
// 数组和对象操作
const result = await sandbox.executeCode(`
    const numbers = [1, 2, 3, 4, 5];
    const doubled = numbers.map(x => x * 2);
    const sum = doubled.reduce((acc, curr) => acc + curr, 0);
    
    const user = {
        name: 'Alice',
        age: 25,
        hobbies: ['reading', 'swimming']
    };
    
    const userInfo = \`\${user.name} is \${user.age} years old and likes \${user.hobbies.join(', ')}\`;
    
    return {
        numbers,
        doubled,
        sum,
        user,
        userInfo
    };
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('执行结果:', result.value);
}
```

## 🔄 异步执行

### 1. Promise 和 await

```javascript
// 基本异步操作
const result = await sandbox.executeCode(`
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    console.log('开始异步操作...');
    await delay(1000);
    console.log('异步操作完成');
    
    return '异步执行成功';
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('异步执行结果:', result.value);
}
```

### 2. 带回调的代码执行

沙箱支持在执行代码时提供回调函数，用于监控和拦截方法调用：

```javascript
// 定义回调处理器
const callbacks = {
    onMethodCall: (info) => {
        console.log('方法调用:', {
            instanceName: info.instanceName,
            methodName: info.methodName,
            originalParameters: info.originalParameters,
            isAsync: info.isAsync
        });
        
        // 可以修改参数
        if (info.methodName === 'add' && info.originalParameters.arg0 < 0) {
            return {
                success: true,
                modifiedParameters: {
                    arg0: Math.abs(info.originalParameters.arg0),
                    arg1: info.originalParameters.arg1
                }
            };
        }
        
        return { success: true };
    }
};

// 执行带回调的代码
const result = await sandbox.executeCode(`
    const sum = calc.add(-5, 3);  // 负数会被自动修正为正数
    return sum;
`, { callbacks });

console.log('执行结果:', result.value); // 输出: 8 (5 + 3)
```

### 3. 参数验证回调

```javascript
// 参数验证回调
const validationCallbacks = {
    onMethodCall: (info) => {
        const { arg0, arg1 } = info.originalParameters;
        
        // 验证参数类型
        if (typeof arg0 !== 'number' || typeof arg1 !== 'number') {
            return {
                success: false,
                error: 'Parameters must be numbers'
            };
        }
        
        // 验证参数范围
        if (arg0 < -1000 || arg0 > 1000 || arg1 < -1000 || arg1 > 1000) {
            return {
                success: false,
                error: 'Parameters must be between -1000 and 1000'
            };
        }
        
        return { success: true };
    }
};

const result = await sandbox.executeCode(`
    return calc.add(100, 200);
`, { callbacks: validationCallbacks });

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('验证通过，结果:', result.value);
} else {
    console.error('验证失败:', result.error);
}
```

### 4. 业务逻辑验证回调

```javascript
// 业务逻辑验证回调
const businessLogicCallbacks = {
    onMethodCall: (info) => {
        const { arg0, arg1 } = info.originalParameters;
        
        // 业务规则：两个参数不能同时为负数
        if (arg0 < 0 && arg1 < 0) {
            return {
                success: false,
                error: 'Both parameters cannot be negative'
            };
        }
        
        // 业务规则：参数差异不能过大
        if (Math.abs(arg0 - arg1) > 100) {
            return {
                success: false,
                error: 'Parameter difference too large'
            };
        }
        
        return { success: true };
    }
};

const result = await sandbox.executeCode(`
    return calc.add(5, 3);
`, { callbacks: businessLogicCallbacks });
```

### 5. 异步方法回调

```javascript
// 异步方法回调
const asyncCallbacks = {
    onMethodCall: async (info) => {
        console.log('异步方法调用:', info.methodName);
        
        // 异步验证逻辑
        if (info.methodName === 'delayedMessage') {
            const { arg0, arg1 } = info.originalParameters;
            
            // 验证消息长度
            if (typeof arg0 === 'string' && arg0.length === 0) {
                return {
                    success: false,
                    error: 'Message cannot be empty'
                };
            }
            
            // 验证延迟时间
            if (typeof arg1 === 'number' && (arg1 < 0 || arg1 > 5000)) {
                return {
                    success: false,
                    error: 'Delay must be between 0 and 5000ms'
                };
            }
        }
        
        return { success: true };
    }
};

const result = await sandbox.executeCode(`
    return await testService.delayedMessage('Hello', 100);
`, { callbacks: asyncCallbacks });
```

### 2. 调用已注册的实例方法

```javascript
// 注册用户服务实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());
sandbox.registerInstance('userService', userService);

// 调用异步方法
const result = await sandbox.executeCode(`
    console.log('开始获取用户信息...');
    
    const user = await userService.getUserById(1);
    console.log('用户信息:', user);
    
    const users = await Promise.all([
        userService.getUserById(1),
        userService.getUserById(2),
        userService.getUserById(3)
    ]);
    
    console.log('多个用户:', users);
    
    return { user, users };
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('异步调用结果:', result.value);
}
```

### 3. 复杂异步操作

```javascript
// 复杂的异步操作链
const result = await sandbox.executeCode(`
    const processUserData = async (userId) => {
        console.log(\`开始处理用户 \${userId} 的数据...\`);
        
        // 获取用户信息
        const user = await userService.getUserById(userId);
        if (!user) {
            throw new Error(\`用户 \${userId} 不存在\`);
        }
        
        // 处理用户数据
        const processedData = await dataProcessor.process(user);
        
        // 发送通知
        const notification = await emailService.sendNotification({
            to: user.email,
            subject: '数据处理完成',
            body: \`您的数据已处理完成，结果：\${JSON.stringify(processedData)}\`
        });
        
        return {
            user,
            processedData,
            notification
        };
    };
    
    const result = await processUserData(1);
    console.log('处理完成:', result);
    
    return result;
`);
```

## 🎮 执行控制

### 1. 命名执行实例

```javascript
// 创建命名执行实例，支持控制操作
const result = await sandbox.executeCode(`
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
```

### 2. 执行状态监控

```javascript
// 监控执行状态
const result = await sandbox.executeCode(`
    console.log('开始长时间运行的任务...');
    
    for (let i = 0; i < 1000; i++) {
        console.log(\`处理第 \${i} 项\`);
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return '任务完成';
`, {
    name: 'long-running-task',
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
            case 'timeout':
                console.log('任务执行超时:', reason);
                break;
        }
    }
});
```

### 3. 执行控制操作

```javascript
// 控制执行实例
if (sandbox.hasExecutionInstance('data-processor')) {
    // 暂停执行
    await sandbox.pause('data-processor', '用户暂停');
    
    // 等待一段时间
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 恢复执行
    await sandbox.resume('data-processor', '用户恢复');
    
    // 稍后停止执行
    setTimeout(async () => {
        await sandbox.stop('data-processor', '用户停止');
    }, 5000);
}

// 查询执行状态
const status = sandbox.getExecutionStatus('data-processor');
const activeExecutions = sandbox.getActiveExecutions();

console.log('执行状态:', status);
console.log('活跃执行实例:', activeExecutions);
```

## 🔍 错误处理

### 1. 基本错误处理

```javascript
const result = await sandbox.executeCode(`
    try {
        const user = await userService.getUserById(999);
        return user;
    } catch (error) {
        console.error('获取用户失败:', error);
        return { error: error.message };
    }
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    if (result.value.error) {
        console.log('用户不存在:', result.value.error);
    } else {
        console.log('用户信息:', result.value);
    }
} else {
    console.error('执行失败:', result.error);
}
```

### 2. 错误类型处理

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

### 3. 详细错误信息

```javascript
const result = await sandbox.executeCode(code);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.error('执行失败详情:', {
        error: result.error,
        callStack: result.callStack,
        executionStatus: result.executionStatus,
        interruptReason: result.interruptReason,
        executionName: result.executionName,
        executionDuration: result.executionDuration
    });
}
```

## 🐛 调用栈错误处理

沙箱执行环境支持详细的调用栈信息捕获，帮助开发者快速定位运行时错误的具体位置。当代码执行出现错误时，系统会自动捕获并格式化调用栈信息，使调试过程更加高效。

### sourceURL 与堆栈/源码定位

执行时可传入可选 **`sourceURL`**（`executeCode(code, { sourceURL: '...' })`），用于在堆栈和调试器中显示有意义的源码路径或别名，便于与 source map、编辑器断点对应。例如代码来自文件 `scripts/utils.js` 或 Mermaid 流程的 data 节点时，可传入 `sourceURL: 'scripts/utils.js'` 或 `sourceURL: 'sandbox-simple.data.json#B'`，这样控制台与调试器中的报错位置会指向该路径，方便用户跟踪到源码。

### 功能特性

- **自动调用栈捕获**: 当代码执行出现错误时，自动捕获完整的调用栈信息
- **格式化输出**: 调用栈信息经过格式化处理，包含函数名和行号信息
- **控制台输出**: 调用栈信息会自动通过 `console.error` 输出到控制台
- **类型安全**: 完全符合 TypeScript 类型安全要求，无 `any` 类型使用
- **多种错误类型支持**: 支持同步、异步、Promise 等各种错误场景
- **可点击格式**: 调用栈格式适合 IDE 点击跳转到具体位置

### 支持的错误类型

1. **基础运行时错误**
   - 访问 `undefined` 属性
   - 调用 `undefined` 函数
   - 类型错误等

2. **深层嵌套调用错误**
   - 多层函数调用中的错误
   - 递归函数中的错误

3. **异步错误**
   - `async/await` 函数中的错误
   - Promise 链中的错误

### 调用栈使用示例

#### 基础用法

```typescript
const sandbox = new ScriptSandbox();

const code = `
    function throwError() {
        throw new Error('测试错误');
    }

    function callThrowError() {
        throwError();
    }

    callThrowError();
`;

const result = await sandbox.executeCode(code);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.log('错误信息:', result.error);
    console.log('调用栈:');
    result.callStack?.forEach((line, index) => {
        console.log(`  ${index + 1}. ${line}`);
    });
}
```

#### 输出示例

```
错误信息: 测试错误
调用栈:
  1. at throwError (line 505, column 17)
  2. at callThrowError (line 505, column 17)
  3. at eval (line 505, column 17)
```

#### 访问 undefined 属性错误

```typescript
const code = `
    function processUser(user) {
        return user.profile.name; // user.profile 是 undefined
    }

    function getUserInfo() {
        const user = { id: 1 }; // 缺少 profile 属性
        return processUser(user);
    }

    getUserInfo();
`;

const result = await sandbox.executeCode(code);
if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.log('错误信息:', result.error);
    console.log('调用栈:');
    result.callStack?.forEach((line, index) => {
        console.log(`  ${index + 1}. ${line}`);
    });
}
```

#### 异步函数错误

```typescript
const code = `
    async function asyncOperation() {
        const data = undefined;
        return data.property; // 异步函数中的错误
    }

    async function processData() {
        return await asyncOperation();
    }

    await processData();
`;

const result = await sandbox.executeCode(code);
if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.log('错误信息:', result.error);
    console.log('调用栈:');
    result.callStack?.forEach((line, index) => {
        console.log(`  ${index + 1}. ${line}`);
    });
}
```

### 调试技巧

#### 1. 快速定位错误

调用栈信息包含行号和列号，可以快速定位到错误发生的具体位置：

```
at functionName (line 10, column 5)
```

#### 2. 理解调用链

调用栈按照调用顺序排列，最上面的是错误发生的直接位置，往下是调用链：

```
at errorFunction (line 5, column 10)    // 错误发生位置
at wrapperFunction (line 10, column 5)  // 调用 errorFunction 的位置
at mainFunction (line 15, column 3)     // 调用 wrapperFunction 的位置
```

#### 3. 异步错误调试

对于异步错误，调用栈会包含异步调用的信息：

```
at asyncFunction (line 5, column 10)
at wrapperAsync (line 10, column 5)
```

### 最佳实践

#### 1. 错误处理

```typescript
// 推荐：检查调用栈是否存在
if (result.executionStatus !== ExecutionStatus.COMPLETED && result.callStack) {
    console.error('执行错误:', result.error);
    console.error('调用栈:');
    result.callStack.forEach(line => console.error(line));
}
```

#### 2. 日志记录

```typescript
// 推荐：将调用栈信息记录到日志
const logError = (result: SandboxExecutionResult) => {
    if (result.executionStatus !== ExecutionStatus.COMPLETED) {
        logger.error('代码执行失败', {
            error: result.error,
            callStack: result.callStack,
            executionDuration: result.executionDuration
        });
    }
};
```

#### 3. 用户友好的错误提示

```typescript
// 推荐：为用户提供友好的错误信息
const formatErrorForUser = (result: SandboxExecutionResult) => {
    if (result.executionStatus !== ExecutionStatus.COMPLETED && result.callStack && result.callStack.length > 0) {
        const topFrame = result.callStack[0];
        const match = topFrame.match(/at\s+(\w+)\s+\(line\s+(\d+)/);
        if (match) {
            const [, functionName, lineNumber] = match;
            return `在函数 ${functionName} 的第 ${lineNumber} 行发生错误: ${result.error}`;
        }
    }
    return result.error?.message ?? String(result.error ?? '未知错误');
};
```

## 🎯 高级执行模式

### 1. 批量执行

```javascript
// 批量执行代码片段
const codeSnippets = [
    'const a = 1;',
    'const b = 2;',
    'const sum = a + b;',
    'console.log("Sum:", sum);',
    'return sum;'
];

const results = await executeBatch(sandbox, codeSnippets);

results.forEach((result, index) => {
    if (result.executionStatus === ExecutionStatus.COMPLETED) {
        console.log(`片段 ${index + 1} 执行成功:`, result.value);
    } else {
        console.error(`片段 ${index + 1} 执行失败:`, result.error);
    }
});
```

### 2. 条件执行

```javascript
// 根据条件执行不同的代码
const condition = true;
const code = condition ? `
    console.log('执行路径 A');
    const result = await userService.getUser(1);
    return result;
` : `
    console.log('执行路径 B');
    const result = await dataProcessor.process({});
    return result;
`;

const result = await sandbox.executeCode(code);
```

### 3. 循环执行

```javascript
// 循环执行代码
const tasks = [
    { id: 1, name: 'Task 1' },
    { id: 2, name: 'Task 2' },
    { id: 3, name: 'Task 3' }
];

const results = [];

for (const task of tasks) {
    const result = await sandbox.executeCode(`
        console.log('处理任务:', '${task.name}');
        const processed = await dataProcessor.process({ id: ${task.id} });
        return processed;
    `);
    
    if (result.executionStatus === ExecutionStatus.COMPLETED) {
        results.push(result.value);
    } else {
        console.error(`任务 ${task.name} 执行失败:`, result.error);
    }
}

console.log('所有任务执行结果:', results);
```

## 🔧 性能优化

### 1. 执行时间优化

```javascript
// 使用命名执行实例进行长时间运行的任务
const result = await sandbox.executeCode(`
    const startTime = Date.now();
    
    // 大量数据处理
    const data = new Array(10000).fill(0).map((_, i) => i);
    const processed = data.map(x => x * 2).filter(x => x > 1000);
    
    const endTime = Date.now();
    console.log(\`处理完成，耗时: \${endTime - startTime}ms\`);
    
    return { processed, executionDuration: endTime - startTime };
`, {
    name: 'performance-test',
    timeout: 60000
});
```

### 2. 内存使用优化

```javascript
// 优化内存使用的代码
const result = await sandbox.executeCode(`
    // 使用流式处理而不是一次性加载所有数据
    const processDataStream = async (dataStream) => {
        const results = [];
        
        for (const chunk of dataStream) {
            const processed = await dataProcessor.process(chunk);
            results.push(processed);
            
            // 定期清理内存
            if (results.length % 100 === 0) {
                console.log(\`已处理 \${results.length} 个数据块\`);
            }
        }
        
        return results;
    };
    
    const dataStream = [1, 2, 3, 4, 5]; // 模拟数据流
    const results = await processDataStream(dataStream);
    
    return results;
`);
```

### 3. 并发执行优化

```javascript
// 并发执行多个任务
const result = await sandbox.executeCode(`
    const tasks = [
        userService.getUser(1),
        userService.getUser(2),
        userService.getUser(3),
        dataProcessor.process({}),
        emailService.sendEmail({})
    ];
    
    console.log('开始并发执行任务...');
    const startTime = Date.now();
    
    const results = await Promise.all(tasks);
    
    const endTime = Date.now();
    console.log(\`并发执行完成，耗时: \${endTime - startTime}ms\`);
    
    return results;
`);
```

## 🎮 沙箱测试器集成

### 1. 在测试器中执行代码

```javascript
// 在沙箱测试器中执行代码
function executeInTester() {
    const code = `
        console.log('Hello from Sandbox Tester!');
        
        const numbers = [1, 2, 3, 4, 5];
        const doubled = numbers.map(x => x * 2);
        
        console.log('原始数组:', numbers);
        console.log('翻倍后:', doubled);
        
        return { numbers, doubled };
    `;
    
    // 在测试器中执行
    sandbox.executeCode(code).then(result => {
        if (result.executionStatus === ExecutionStatus.COMPLETED) {
            console.log('执行成功:', result.value);
        } else {
            console.error('执行失败:', result.error);
        }
    });
}
```

### 2. 交互式代码执行

```javascript
// 交互式代码执行
function interactiveExecution() {
    const code = prompt('请输入要执行的代码:');
    
    if (code) {
        sandbox.executeCode(code).then(result => {
            if (result.executionStatus === ExecutionStatus.COMPLETED) {
                alert('执行成功: ' + JSON.stringify(result.value));
            } else {
                alert('执行失败: ' + result.error);
            }
        });
    }
}
```

## 📚 最佳实践

### 1. 代码组织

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

### 2. 错误处理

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

### 3. 性能考虑

```javascript
// 推荐：使用命名执行实例进行长时间运行的任务
const longRunningCode = `
    for (let i = 0; i < 1000000; i++) {
        console.log('处理项目:', i);
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    return '处理完成';
`;

const result = await sandbox.executeCode(longRunningCode, {
    name: 'long-running-task',
    timeout: 60000,
    onStatusChange: (status, reason) => {
        console.log('状态变化:', status, reason);
    }
});
```

## 📚 下一步

现在您已经了解了代码执行的各种方式，可以继续学习：

1. **[安全特性](./05-security-features.md)** - 了解安全机制和配置
2. **[执行控制](./06-execution-control.md)** - 学习执行控制的高级功能
3. **[API 参考](./07-api-reference.md)** - 查看完整的 API 文档
4. **[示例代码](./09-examples.md)** - 查看更多实际使用示例
