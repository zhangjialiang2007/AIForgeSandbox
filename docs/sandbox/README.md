# JavaScript 代码执行沙箱系统

## 项目概述

`ScriptSandbox` 提供隔离的 JavaScript 执行环境，可与 `InstanceInvoker` 配合使用；支持可配置的安全规则与执行控制（详见各专题文档）。

### 核心特性

- 🔒 **安全执行**：可配置安全规则与关键字/全局对象等约束
- 🚀 **高性能**：面向交互式与自动化执行场景优化
- 🔧 **易集成**：与 InstanceInvoker 无缝集成，支持异步调用
- 🛠️ **智能修复**：自动修复非标准引号、多行字符串等语法错误
- 📊 **可监控**：完整的性能和安全监控
- 🎯 **可配置**：灵活的安全规则和限制配置
- 🎮 **执行控制**：支持暂停、恢复、停止长时间运行的脚本
- 🔄 **实例管理**：完整的执行实例生命周期管理
- 📦 **compile / execute 分离**：支持预编译与多次执行，便于通过 sourceURL 调试（详见 [04-代码执行](./04-code-execution.md#预编译与分离执行compile--execute)）
- 🎯 **函数调用**：execute 时可指定 `functionName` 调用脚本中定义的函数并传入参数；当脚本以 `export default function` 导出单个函数并在编译时开启 `allowExport` 时，也可通过 `functionName: 'default'` 自动调用导出函数（详见 [04-代码执行](./04-code-execution.md#函数调用functionname--functionargs)）

## 📚 文档导航

### 快速开始
- **[01-快速开始](./01-getting-started.md)** - 基本设置和第一个示例
- **[02-核心概念](./02-core-concepts.md)** - 沙箱能力与概念

### 核心功能
- **[03-实例管理](./03-instance-management.md)** - 管理 InstanceInvoker 实例
- **[04-代码执行](./04-code-execution.md)** - 执行 JavaScript 代码
- **[05-安全特性](./05-security-features.md)** - 安全规则和验证
- **[06-执行控制](./06-execution-control.md)** - 暂停、恢复、停止控制

### 参考文档
- **[07-API 参考](./07-api-reference.md)** - 完整的 API 文档
- **[08-故障排除](./08-troubleshooting-and-best-practices.md)** - 常见问题和最佳实践
- **[09-示例代码](./09-examples.md)** - 详细的使用示例

### 在 Mermaid Flow 中使用

Mermaid Workflow Runner 的 **Sandbox 节点**（class `sandbox` / `sandboxNode`）底层使用本沙箱的 `ScriptSandbox` 执行 JavaScript。脚本可从 `%% data` 文件中按节点 id 配置（路径或内联代码），直接执行，不注入参数；无 data 时 input 即为要执行的脚本字符串。详见 [Mermaid Workflow Runner - Sandbox 节点](../mermaid-workflow-runner/03-flow-execution.md#sandbox-节点)。

## 快速开始

### 基本使用

```typescript
import {
  ScriptSandbox,
  createSandbox,
  InstanceInvoker,
  ExecutionStatus
} from 'ai-forge-core';

// 创建沙箱实例
const sandbox = createSandbox({
  customSecurityRules: []
});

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
  console.log('Execution result:', result.value);
} else {
  console.error('Execution failed:', result.error);
}
```

### 命名执行实例

```typescript
// 创建命名执行实例，支持暂停/恢复/停止控制
const result = await sandbox.executeCode(`
  // 长时间运行的代码
  for (let i = 0; i < 1000000; i++) {
    console.log('Processing item:', i);
    // 模拟工作
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  return 'Processing completed';
`, {
  name: 'data-processor',
  timeout: 30000, // 30秒超时
  onStatusChange: (status, reason) => {
    console.log('Execution status:', status, reason);
  }
});

// 控制执行实例
await sandbox.pause('data-processor', '用户暂停');
await sandbox.resume('data-processor', '用户恢复');
await sandbox.stop('data-processor', '用户停止');

// 查询执行状态
const status = sandbox.getExecutionStatus('data-processor');
const activeExecutions = sandbox.getActiveExecutions();
```

### 自动语法修复示例

```typescript
// 沙箱能够自动修复常见的语法错误
const result = await sandbox.executeCode(`
  // 中文引号会被自动修复为标准引号
  const message = "你好世界";  // 自动修复为 "你好世界"
  const name = '张三';        // 自动修复为 '张三'
  
  // 跨行字符串会被自动转换为模板字符串
  const longText = "这是一段很长的文本
  它跨越了多行
  会被自动修复";
  
  // 字符串连接会被转换为模板插值
  const greeting = "Hello " + name;  // 转换为 \`Hello \${name}\`
  
  return { message, name, longText, greeting };
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
  console.log('自动修复成功，执行结果:', result.value);
} else {
  console.error('执行失败:', result.error);
}
```

### 箭头函数使用示例

```typescript
// 基本箭头函数
const result1 = await sandbox.executeCode(`
  const numbers = [1, 2, 3, 4, 5];

  // 单参数箭头函数
  const doubled = numbers.map(x => x * 2);

  // 多参数箭头函数
  const sum = numbers.reduce((acc, curr) => acc + curr, 0);

  // 空参数箭头函数
  const getRandom = () => Math.random();

  return { doubled, sum, random: getRandom() };
`);

// 复杂箭头函数示例
const result2 = await sandbox.executeCode(`
  const users = [
    { name: 'Alice', age: 25 },
    { name: 'Bob', age: 30 },
    { name: 'Charlie', age: 35 }
  ];

  // 链式调用与箭头函数
  const adultNames = users
    .filter(user => user.age >= 30)
    .map(user => user.name.toUpperCase())
    .sort((a, b) => a.localeCompare(b));

  // 高阶函数
  const createGreeting = name => message => \`\${message}, \${name}!\`;
  const greetAlice = createGreeting('Alice');

  return {
    adultNames,
    greeting: greetAlice('Hello')
  };
`);

// 与服务集成的箭头函数
const result3 = await sandbox.executeCode(`
  const userIds = [1, 2, 3];

  // 在箭头函数中调用服务方法
  const userDetails = await Promise.all(
    userIds.map(async id => await userService.getUserById(id))
  );

  return userDetails.filter(user => user !== null);
`);
```

### 函数调用

```typescript
// 编译定义了多个函数的脚本
const compileResult = sandbox.compile(`
  function add(a, b) { return a + b; }
  function multiply(a, b) { return a * b; }
`);

if (compileResult.success) {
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
}

// 也可以通过 executeCode 直接使用
const result = await sandbox.executeCode(
  `function greet(name) { return "Hello, " + name + "!"; }`,
  { functionName: 'greet', functionArgs: ['Alice'] }
);
console.log(result.value); // "Hello, Alice!"
```

### 安全沙箱

```typescript
import { createSecureSandbox } from 'ai-forge-core';

// 创建更严格的安全沙箱
const secureSandbox = createSecureSandbox({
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
```

## 支持的 JavaScript 语法

### 变量声明
- `let`, `const`, `var` 声明和赋值
- 块级作用域支持

### 数据类型
- 基本类型：string, number, boolean, null, undefined, BigInt
- 复合类型：array, object literal
- 模板字符串：反引号字符串和 `${}` 插值表达式

### 控制流
- 条件语句：`if/else/else if`
- 循环语句：`for`, `while`, `do-while`
- 跳转语句：`break`, `continue`, `return`
- 选择语句：`switch/case`

### 运算符
- 算术：`+`, `-`, `*`, `/`, `%`, `**`
- 比较：`==`, `===`, `!=`, `!==`, `<`, `>`, `<=`, `>=`
- 逻辑：`&&`, `||`, `!`, `??`
- 位运算：`&`, `|`, `^`, `~`, `<<`, `>>`, `>>>`
- 赋值：`=`, `+=`, `-=`, `*=`, `/=`, `%=`
- 三元运算符：`condition ? value1 : value2`

### 对象和数组操作
- 属性访问：`.` 和 `[]`
- 数组和对象字面量
- 解构赋值（部分支持）
- 展开运算符 `...`（部分支持）

### 函数支持
- **箭头函数**：完全支持现代 JavaScript 箭头函数语法
  - 单参数：`x => x * 2`
  - 多参数：`(a, b) => a + b`
  - 空参数：`() => 42`
  - 表达式体：`x => x * 2`
  - 块体：`x => { return x * 2; }`
  - 高阶函数：`arr.map(x => x * 2)`
  - 嵌套箭头函数：`x => y => x + y`

### 异步支持
- `await` 调用已注册的 InstanceInvoker 方法
- `Promise.resolve()`, `Promise.reject()`
- 箭头函数与异步方法的集成：`arr.map(x => service.asyncMethod(x))`

## 安全约束

### 典型限制（以实际规则与校验结果为准）

#### 函数定义
- `function`, `async function`, `function*`
- 生成器函数
- **注意**：箭头函数 (`=>`) 现在是**支持的**功能

#### 类和构造器
- `class`, `new` (除了基本类型), `extends`, `super`, `static`

#### 全局对象访问
- `window`, `document`, `global`, `process`, `globalThis`, `self`

#### 危险 API
- `eval`, `Function`, `setTimeout`, `setInterval`
- `require`, `import`, `module`, `exports`

#### 原型操作
- `__proto__`, `prototype`, `constructor`
- `Object.setPrototypeOf`, `Object.getPrototypeOf`

#### 反射 API
- `Reflect`, `Proxy`, `Object.defineProperty`

### 允许的安全 API

#### 控制台输出
- `console.log`, `console.warn`, `console.error`, `console.info`

#### JSON 操作
- `JSON.parse`, `JSON.stringify`

#### 数学运算
- `Math.*` 所有静态方法（包括三角函数、双曲函数等）

#### 字符串方法
- `split`, `join`, `slice`, `substring`, `indexOf`, `includes`
- `trim`, `toLowerCase`, `toUpperCase`

#### 数组方法
- `push`, `pop`, `shift`, `unshift`, `slice`, `splice`
- `indexOf`, `includes`, `map`, `filter`, `reduce`

#### 类型检查
- `typeof`, `instanceof` (仅限基本类型)

## API 参考

### ScriptSandbox 类

#### 构造函数
```typescript
constructor(options?: SandboxOptions)
```

#### 主要方法

##### registerInstance(name: string, invoker: InstanceInvoker): void
注册 InstanceInvoker 实例

##### executeCode(code: string, options?: ExecuteCodeOptions): Promise<SandboxExecutionResult>
执行 JavaScript 代码，支持 await 语法和命名执行实例

##### unregisterInstance(name: string): boolean
移除已注册实例

##### listRegisteredInstances(): string[]
列出所有已注册实例名称

##### clearAllInstances(): void
清空所有注册实例

##### getInstance(name: string): InstanceInvoker | undefined
获取已注册的实例

##### hasInstance(name: string): boolean
检查实例是否已注册

##### updateOptions(newOptions: Partial<SandboxOptions>): void
更新沙箱配置

##### getOptions(): SandboxOptions
获取当前沙箱配置

#### 执行控制方法

##### stop(name: string, reason?: string): Promise<boolean>
停止指定名称的执行实例

##### pause(name: string, reason?: string): Promise<boolean>
暂停指定名称的执行实例

##### resume(name: string, reason?: string): Promise<boolean>
恢复指定名称的执行实例

##### getExecutionStatus(name: string): ExecutionStatus | undefined
获取执行实例的状态

##### hasExecutionInstance(name: string): boolean
检查执行实例是否存在

##### getActiveExecutions(): string[]
获取所有活跃的执行实例

### 配置选项

```typescript
interface SandboxOptions {
  customSecurityRules?: SecurityRule[]; // 自定义安全规则
}

interface ExecuteCodeOptions {
  name?: string;                    // 执行实例名称
  timeout?: number;                 // 超时时间（毫秒）
  onStatusChange?: (status: ExecutionStatus, reason?: string) => void; // 状态变化回调
  sourceURL?: string;               // 可选。堆栈/调试中显示的源码路径或别名，便于 source map 与错误定位
  globals?: Record<string, SandboxValue>; // 额外注入到沙箱环境的全局变量
  functionName?: string;            // 指定要调用的函数名称（脚本中需先定义）
  functionArgs?: SandboxValue[];    // 调用 functionName 时传入的参数列表
}
```

### 执行结果

与 **`SandboxExecutionResult`** 类型一致，核心字段包括：`value`、`error`、`executionStatus`、`executionDuration`、`interruptReason`、`executionName`、`callStack` 等（完整定义见 **[API 参考](./07-api-reference.md)**）。

### 执行状态枚举

与导出的 **`ExecutionStatus`** 一致，包含 `starting`、`running`、`pausing`、`paused`、`resuming`、`stopping`、`stopped`、`completed`、`error` 等取值。

## 错误处理

系统提供详细的错误信息，包括：

- **语法错误**：代码解析阶段的语法问题
- **安全违规**：违反安全规则的操作
- **运行时错误**：代码执行过程中的异常
- **超时错误**：执行时间超过限制
- **资源限制**：内存、循环次数等超限
- **执行中断**：用户主动暂停、停止或超时中断

每个错误都包含：
- 错误类型和消息
- 错误位置（行号、列号）
- 修复建议
- 执行状态和中断原因

## 最佳实践

### 1. 实例注册
```typescript
// 推荐：使用描述性的实例名称
sandbox.registerInstance('userService', userServiceInvoker);
sandbox.registerInstance('dataProcessor', dataProcessorInvoker);

// 避免：使用通用名称
sandbox.registerInstance('service', someInvoker);
```

### 2. 错误处理
```typescript
const result = await sandbox.executeCode(userCode);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
  // 记录错误日志
  console.error('Sandbox execution failed:', {
    error: result.error,
    executionDuration: result.executionDuration,
    executionStatus: result.executionStatus,
    interruptReason: result.interruptReason,
    code: userCode.substring(0, 100) // 只记录前100个字符
  });
  
  // 向用户显示友好的错误信息
  return { error: '代码执行失败，请检查语法' };
}
```

### 3. 长时间运行脚本
```typescript
// 使用命名执行实例，支持控制操作
const result = await sandbox.executeCode(longRunningCode, {
  name: 'data-processor',
  timeout: 60000, // 1分钟超时
  onStatusChange: (status, reason) => {
    console.log('Status changed:', status, reason);
  }
});

// 在另一个地方控制执行
if (sandbox.hasExecutionInstance('data-processor')) {
  await sandbox.pause('data-processor', '用户暂停');
  // ... 稍后恢复
  await sandbox.resume('data-processor', '用户恢复');
}
```

### 4. 安全配置
```typescript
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

const result = await sandbox.executeCode(code);
console.log('上次执行耗时 ms:', result.executionDuration);
```

## 故障排除

### 常见问题

#### Q: 代码执行失败，提示安全违规
A: 检查代码是否包含禁止的关键字或 API 调用。参考安全约束章节。

#### Q: 异步方法调用不工作
A: 确保使用 `await` 关键字调用 InstanceInvoker 方法，并且实例已正确注册。

#### Q: 执行超时
A: 检查代码是否包含无限循环，或调整超时设置。使用命名执行实例可以更好地控制长时间运行的脚本。

#### Q: 内存使用过高
A: 检查代码是否创建了大量对象或长字符串，考虑优化算法。

#### Q: 暂停/恢复功能不工作
A: 确保使用命名执行实例（在 executeCode 选项中提供 name 参数）。

### 调试技巧

1. **详细错误信息**：沙箱默认提供详细的错误信息和堆栈跟踪
2. **执行状态监控**：使用 `getExecutionStatus()` 和 `getActiveExecutions()` 监控执行状态
3. **分段测试**：将复杂代码分解为小段进行测试
4. **安全规则**：使用自定义安全规则限制危险操作
5. **实例管理**：合理组织和命名注册的实例

## 版本信息

- **当前版本**：1.0.0
- **兼容性**：支持现代浏览器和 Node.js 环境
- **依赖**：仅依赖现有的 InstanceInvoker 模块

## 贡献指南

1. 遵循项目的 TypeScript 编码规范
2. 所有新功能必须包含测试用例
3. 安全相关的修改需要经过安全审计
4. 性能优化需要提供基准测试结果

## 许可证

本项目遵循 MIT 许可证。
