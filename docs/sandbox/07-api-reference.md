# API 参考

本文档提供 `ScriptSandbox` 的完整 API 参考，包括所有类、方法、属性和类型定义。

## 📚 核心类

### ScriptSandbox

主要的沙箱类，提供代码执行和实例管理功能。

```typescript
class ScriptSandbox {
    constructor(options?: SandboxOptions)
    
    // 实例管理
    registerInstance(name: string, invoker: InstanceInvoker): void
    unregisterInstance(name: string): boolean
    listRegisteredInstances(): string[]
    clearAllInstances(): void
    getInstance(name: string): InstanceInvoker | undefined
    hasInstance(name: string): boolean
    
    // 代码执行
    executeCode(code: string, options?: ExecuteCodeOptions): Promise<SandboxExecutionResult>
    compile(code: string, options?: CompileOptions): SandboxCompileResult
    execute(compiled: SandboxCompiledScript, options?: ExecuteCodeOptions): Promise<SandboxExecutionResult>
    
    // 执行控制
    stop(name: string, reason?: string): Promise<boolean>
    pause(name: string, reason?: string): Promise<boolean>
    resume(name: string, reason?: string): Promise<boolean>
    
    // 状态查询
    getExecutionStatus(name: string): ExecutionStatus | undefined
    hasExecutionInstance(name: string): boolean
    getActiveExecutions(): string[]
    
    // 配置管理
    updateOptions(newOptions: Partial<SandboxOptions>): void
    getOptions(): SandboxOptions
}
```

## 🔧 工厂函数

### createSandbox

创建标准沙箱实例。

```typescript
function createSandbox(options?: SandboxOptions): ScriptSandbox
```

**参数：**
- `options` (可选): 沙箱配置选项

**返回值：**
- `ScriptSandbox`: 沙箱实例

**示例：**
```javascript
import { createSandbox } from 'ai-forge-core';

const sandbox = createSandbox({
    enableValidation: true,
    customSecurityRules: []
});
```

### createSecureSandbox

创建高安全级别的沙箱实例。

```typescript
function createSecureSandbox(options?: SandboxOptions): ScriptSandbox
```

**参数：**
- `options` (可选): 沙箱配置选项

**返回值：**
- `ScriptSandbox`: 高安全级别沙箱实例

**示例：**
```javascript
import { createSecureSandbox } from 'ai-forge-core';

const secureSandbox = createSecureSandbox({
    enableValidation: true,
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

## 📋 类型定义

### SandboxOptions

沙箱配置选项。

```typescript
interface SandboxOptions {
    enableValidation?: boolean;           // 是否启用验证
    customSecurityRules?: SecurityRule[]; // 自定义安全规则
    timeout?: number;                     // 默认超时时间（毫秒）
    maxExecutionTime?: number;            // 最大执行时间（毫秒）
    maxMemoryUsage?: number;              // 最大内存使用量（字节）
    allowAsync?: boolean;                 // 是否允许异步操作
    allowLoops?: boolean;                 // 是否允许循环
    allowRecursion?: boolean;             // 是否允许递归
    maxLoopIterations?: number;           // 最大循环迭代次数
    maxRecursionDepth?: number;           // 最大递归深度
    enableCheckpoints?: boolean;          // 是否启用检查点
    checkpointInterval?: number;          // 检查点间隔（毫秒）
    enableProfiling?: boolean;            // 是否启用性能分析
    logLevel?: 'debug' | 'info' | 'warn' | 'error'; // 日志级别
}
```

### CompileOptions

编译选项（与执行相关的编译期选项，如 sourceURL、strictMode 等）。`ExecuteCodeOptions` 继承本接口。

```typescript
interface CompileOptions {
    name?: string;           // 可选执行实例名称，用于注入检查点/调试或控制标识
    strictMode?: boolean;    // 是否启用严格编译模式，默认 false
    sourceURL?: string;      // 堆栈/调试中显示的源码路径或别名（compile 时写入函数体）
    debug?: boolean;         // 是否启用调试模式，默认 false
    callbacks?: CallbackHandlers;
    allowExport?: boolean;   // 是否允许脚本使用 export 导出单个函数（仅受控场景）
    globals?: Record<string, SandboxValue>; // 额外注入的全局变量（编译时可见）
    asyncAwaitCheck?: boolean; // 是否启用「async 未 await」静态检查（仅 strictMode 时生效；默认 true，设为 false 可关闭）
}
```

### SandboxCompiledScript

编译产物的可执行脚本（编译时已创建带 sourceURL 的 function）。

```typescript
interface SandboxCompiledScript {
    func: (...args: unknown[]) => Promise<unknown>;  // 已创建的可执行函数
    sandboxKeys: string[];   // 沙箱参数名顺序，execute 时按此顺序传参
    transformedCode?: string; // 转换后的代码（可选，用于调试）
}
```

### SandboxCompileResult

编译结果。

```typescript
type SandboxCompileResult =
    | { success: true; compiled: SandboxCompiledScript }
    | { success: false; error: SandboxError };
```

### ExecuteCodeOptions

代码执行选项，继承 `CompileOptions`（拥有 name、strictMode、sourceURL、debug、callbacks、allowExport、globals、asyncAwaitCheck 等），并增加执行专有字段：

```typescript
interface ExecuteCodeOptions extends CompileOptions {
    onStatusChange?: (status: ExecutionStatus, reason?: string) => void; // 状态变化回调
    timeout?: number;                      // 执行超时时间（毫秒）
    functionName?: string;                 // 指定要调用的函数名称（为 'default' 时表示调用导出的默认函数）
    functionArgs?: SandboxValue[];         // 调用 functionName 时传入的参数列表
}
```

当 `functionName` 指定时，沙箱会先执行脚本以定义函数，再调用名为 `functionName` 的函数并传入 `functionArgs`。  
当 `functionName` 为 `'default'` 且脚本在 `allowExport: true` 下使用 `export default function` 或 `export function` 导出了单个函数时，沙箱会自动解析并调用该导出函数。  
若目标函数不存在或不是函数类型，返回错误。详见 [代码执行 - 函数调用](./04-code-execution.md#函数调用functionname--functionargs)。

### CallbackHandlers

回调处理器配置。

```typescript
interface CallbackHandlers {
    onMethodCall?: (info: MethodCallbackInfo) => Promise<MethodCallbackResult> | MethodCallbackResult;
}
```

### MethodCallbackInfo

方法调用回调信息。

```typescript
interface MethodCallbackInfo {
    instanceName: string;                  // 实例名称
    methodName: string;                   // 方法名称
    originalParameters: Record<string, unknown>; // 原始参数
    isAsync: boolean;                     // 是否为异步方法
}
```

### MethodCallbackResult

方法调用回调结果。

```typescript
interface MethodCallbackResult {
    success: boolean;                     // 是否成功处理
    modifiedParameters?: Record<string, unknown>; // 修改后的参数（如果成功）
    error?: string;                      // 错误信息（如果失败）
}
```

### SandboxExecutionResult

代码执行结果（以 `ai-forge-core` 导出的类型声明为准，以下为常用字段）。

```typescript
interface SandboxExecutionResult {
    value?: SandboxValue;
    error?: SandboxError;
    callStack?: string[];
    executionStatus: ExecutionStatus;
    interruptReason?: string;
    executionName?: string;
    executionDuration: number;
    transformedCode?: string;
}
```

### ExecutionStatus

执行状态枚举（小写字符串取值）。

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

### SecurityRule

安全规则定义。

```typescript
interface SecurityRule {
    name: string;                         // 规则名称
    description: string;                  // 规则描述
    enabled: boolean;                     // 是否启用
    type: SecurityRuleType;               // 规则类型
    pattern?: RegExp;                     // 匹配模式
    severity: 'error' | 'warning' | 'info'; // 严重程度
    check: (code: string) => SecurityValidationResult; // 检查函数
}
```

### SecurityRuleType

安全规则类型枚举。

```typescript
enum SecurityRuleType {
    FORBIDDEN_KEYWORD = 'FORBIDDEN_KEYWORD',     // 禁止关键字
    FORBIDDEN_GLOBAL = 'FORBIDDEN_GLOBAL',       // 禁止全局对象
    FORBIDDEN_PROPERTY = 'FORBIDDEN_PROPERTY',   // 禁止属性访问
    CUSTOM = 'CUSTOM'                            // 自定义规则
}
```

### SecurityValidationResult

安全验证结果。

```typescript
interface SecurityValidationResult {
    valid: boolean;                       // 是否有效
    errors: string[];                     // 错误信息列表
    warnings?: string[];                  // 警告信息列表
}
```

## 🛠️ 核心组件

### CodeValidator

代码验证器，负责安全检查和语法验证。

```typescript
class CodeValidator {
    constructor(securityRules: SecurityRule[])
    
    // 验证代码
    validateCode(code: string): SecurityValidationResult
    
    // 添加安全规则
    addSecurityRule(rule: SecurityRule): void
    
    // 移除安全规则
    removeSecurityRule(ruleName: string): boolean
    
    // 更新安全规则
    updateSecurityRule(ruleName: string, updates: Partial<SecurityRule>): boolean
    
    // 获取所有安全规则
    getAllSecurityRules(): SecurityRule[]
    
    // 检查是否为禁止的标识符
    isForbiddenIdentifier(identifier: string): boolean
    
    // 检查是否为禁止的属性
    isForbiddenProperty(property: string): boolean
    
    // 检查是否为允许的 API
    isAllowedAPI(api: string): boolean
}
```

### ExecutionContextManager

执行上下文管理器，管理代码执行环境。

```typescript
class ExecutionContextManager {
    constructor()
    
    // 创建执行上下文
    createContext(instanceName: string, options: ExecuteCodeOptions): ExecutionContext
    
    // 获取执行上下文
    getContext(instanceName: string): ExecutionContext | undefined
    
    // 更新执行上下文
    updateContext(instanceName: string, updates: Partial<ExecutionContext>): boolean
    
    // 删除执行上下文
    deleteContext(instanceName: string): boolean
    
    // 获取所有活跃上下文
    getActiveContexts(): ExecutionContext[]
    
    // 清理所有上下文
    clearAllContexts(): void
}
```

### CodeInjector

代码注入器，负责注入检查点和控制代码。

```typescript
class CodeInjector {
    constructor(options: { enableCheckpoints: boolean; checkpointInterval: number })
    
    // 注入代码
    injectCode(code: string, options: ExecuteCodeOptions): string
    
    // 注入检查点
    injectCheckpoints(code: string, interval: number): string
    
    // 注入控制代码
    injectControlCode(code: string): string
    
    // 清理注入的代码
    cleanInjectedCode(code: string): string
}
```

### SandboxEnvironmentManager

沙箱环境管理器，管理全局环境。

```typescript
class SandboxEnvironmentManager {
    constructor()
    
    // 创建沙箱环境
    createEnvironment(): SandboxEnvironment
    
    // 获取沙箱环境
    getEnvironment(): SandboxEnvironment
    
    // 更新沙箱环境
    updateEnvironment(updates: Partial<SandboxEnvironment>): void
    
    // 重置沙箱环境
    resetEnvironment(): void
    
    // 添加全局变量
    addGlobalVariable(name: string, value: any): void
    
    // 移除全局变量
    removeGlobalVariable(name: string): boolean
    
    // 获取全局变量
    getGlobalVariable(name: string): any
    
    // 获取所有全局变量
    getAllGlobalVariables(): Record<string, any>
}
```

### ExecutionManager

执行管理器，管理代码执行过程。

```typescript
class ExecutionManager {
    constructor()
    
    // 开始执行
    startExecution(instanceName: string, code: string, options: ExecuteCodeOptions): Promise<SandboxExecutionResult>
    
    // 暂停执行
    pauseExecution(instanceName: string, reason?: string): Promise<boolean>
    
    // 恢复执行
    resumeExecution(instanceName: string, reason?: string): Promise<boolean>
    
    // 停止执行
    stopExecution(instanceName: string, reason?: string): Promise<boolean>
    
    // 获取执行状态
    getExecutionStatus(instanceName: string): ExecutionStatus | undefined
    
    // 检查是否有活跃执行
    hasActiveExecution(instanceName: string): boolean
    
    // 获取所有活跃执行
    getActiveExecutions(): string[]
    
    // 清理所有执行
    clearAllExecutions(): void
}
```

### ExecutionInstanceManager

执行实例管理器，管理执行实例。

```typescript
class ExecutionInstanceManager {
    constructor()
    
    // 创建执行实例
    createInstance(name: string, options: ExecuteCodeOptions): ExecutionInstance
    
    // 获取执行实例
    getInstance(name: string): ExecutionInstance | undefined
    
    // 更新执行实例
    updateInstance(name: string, updates: Partial<ExecutionInstance>): boolean
    
    // 删除执行实例
    deleteInstance(name: string): boolean
    
    // 获取所有执行实例
    getAllInstances(): ExecutionInstance[]
    
    // 清理所有执行实例
    clearAllInstances(): void
}
```

## 🔒 安全规则

### 内置安全规则

#### FORBIDDEN_KEYWORDS

禁止使用的关键字。

```typescript
const FORBIDDEN_KEYWORDS = [
    'function', 'async function', 'function*', 'class',
    'new', 'extends', 'super', 'static', 'constructor',
    'eval', 'Function', 'setTimeout', 'setInterval',
    'require', 'import', 'module', 'exports'
];
```

#### FORBIDDEN_GLOBALS

禁止访问的全局对象。

```typescript
const FORBIDDEN_GLOBALS = [
    'window', 'document', 'global', 'process',
    'globalThis', 'self', 'top', 'parent',
    'frames', 'navigator', 'location', 'history'
];
```

#### FORBIDDEN_PROPERTIES

禁止访问的属性。

```typescript
const FORBIDDEN_PROPERTIES = [
    '__proto__', 'prototype', 'constructor',
    'Object.setPrototypeOf', 'Object.getPrototypeOf',
    'Object.defineProperty', 'Object.defineProperties',
    'Reflect', 'Proxy'
];
```

#### ALLOWED_APIS

允许使用的 API。

```typescript
const ALLOWED_APIS = [
    'console.log', 'console.warn', 'console.error', 'console.info',
    'JSON.parse', 'JSON.stringify',
    'Math.PI', 'Math.E', 'Math.abs', 'Math.ceil', 'Math.floor',
    'Math.round', 'Math.max', 'Math.min', 'Math.pow', 'Math.sqrt',
    'Math.sin', 'Math.cos', 'Math.tan', 'Math.asin', 'Math.acos',
    'Math.atan', 'Math.atan2', 'Math.random',
    'String.prototype.split', 'String.prototype.join',
    'String.prototype.slice', 'String.prototype.substring',
    'String.prototype.indexOf', 'String.prototype.includes',
    'String.prototype.trim', 'String.prototype.toLowerCase',
    'String.prototype.toUpperCase', 'String.prototype.charAt',
    'String.prototype.charCodeAt', 'String.prototype.replace',
    'String.prototype.search',
    'Array.prototype.push', 'Array.prototype.pop',
    'Array.prototype.shift', 'Array.prototype.unshift',
    'Array.prototype.slice', 'Array.prototype.splice',
    'Array.prototype.indexOf', 'Array.prototype.includes',
    'Array.prototype.map', 'Array.prototype.filter',
    'Array.prototype.reduce', 'Array.prototype.forEach',
    'Array.prototype.find', 'Array.prototype.findIndex',
    'Array.prototype.some', 'Array.prototype.every',
    'Array.prototype.sort', 'Array.prototype.reverse',
    'Array.prototype.concat', 'Array.prototype.join'
];
```

## 🚀 工具函数

### containsDangerousKeywords

检查代码是否包含危险关键字。

```typescript
function containsDangerousKeywords(code: string): boolean
```

**参数：**
- `code`: 要检查的代码

**返回值：**
- `boolean`: 是否包含危险关键字

**示例：**
```javascript
import { containsDangerousKeywords } from 'ai-forge-core';

const code = 'eval("console.log(\'Hello\')");';
const isDangerous = containsDangerousKeywords(code);
console.log(isDangerous); // 输出: true
```

### quickSecurityCheck

快速安全检查。

```typescript
function quickSecurityCheck(code: string): SecurityValidationResult
```

**参数：**
- `code`: 要检查的代码

**返回值：**
- `SecurityValidationResult`: 安全检查结果

**示例：**
```javascript
import { quickSecurityCheck } from 'ai-forge-core';

const code = 'console.log("Hello, World!");';
const result = quickSecurityCheck(code);
console.log(result.valid); // 输出: true
```

### createSandboxWithInstances

创建带有预注册实例的沙箱。

```typescript
function createSandboxWithInstances(
    instances: Record<string, InstanceInvoker>,
    options?: SandboxOptions
): ScriptSandbox
```

**参数：**
- `instances`: 实例映射
- `options`: 沙箱配置选项

**返回值：**
- `ScriptSandbox`: 沙箱实例

**示例：**
```javascript
import { createSandboxWithInstances } from 'ai-forge-core';

const instances = {
    calc: calculator,
    utils: utilityFunctions
};

const sandbox = createSandboxWithInstances(instances, {
    enableValidation: true
});
```

### executeBatch

批量执行代码。

```typescript
function executeBatch(
    sandbox: ScriptSandbox,
    tasks: Array<{ name: string; code: string; options?: ExecuteCodeOptions }>
): Promise<SandboxExecutionResult[]>
```

**参数：**
- `sandbox`: 沙箱实例
- `tasks`: 执行任务列表

**返回值：**
- `Promise<SandboxExecutionResult[]>`: 执行结果列表

**示例：**
```javascript
import { executeBatch } from 'ai-forge-core';

const tasks = [
    { name: 'task1', code: 'console.log("任务1");' },
    { name: 'task2', code: 'console.log("任务2");' },
    { name: 'task3', code: 'console.log("任务3");' }
];

const results = await executeBatch(sandbox, tasks);
console.log('批量执行结果:', results);
```

## 📊 常量

### SANDBOX_VERSION

沙箱版本号。

```typescript
const SANDBOX_VERSION = '1.0.0';
```

### DEFAULT_SANDBOX_OPTIONS

默认沙箱配置。

```typescript
const DEFAULT_SANDBOX_OPTIONS: SandboxOptions = {
    enableValidation: true,
    customSecurityRules: [],
    timeout: 30000,
    maxExecutionTime: 60000,
    maxMemoryUsage: 100 * 1024 * 1024, // 100MB
    allowAsync: true,
    allowLoops: true,
    allowRecursion: true,
    maxLoopIterations: 1000000,
    maxRecursionDepth: 100,
    enableCheckpoints: true,
    checkpointInterval: 1000,
    enableProfiling: false,
    logLevel: 'info'
};
```

### SECURE_SANDBOX_OPTIONS

高安全级别沙箱配置。

```typescript
const SECURE_SANDBOX_OPTIONS: SandboxOptions = {
    enableValidation: true,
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
        },
        {
            name: 'no-window',
            description: '禁止访问 window 对象',
            enabled: true,
            type: 'FORBIDDEN_GLOBAL',
            pattern: /\bwindow\b/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('window'),
                errors: code.includes('window') ? ['不允许访问 window 对象'] : []
            })
        }
    ],
    timeout: 10000,
    maxExecutionTime: 30000,
    maxMemoryUsage: 50 * 1024 * 1024, // 50MB
    allowAsync: false,
    allowLoops: true,
    allowRecursion: false,
    maxLoopIterations: 100000,
    maxRecursionDepth: 10,
    enableCheckpoints: true,
    checkpointInterval: 500,
    enableProfiling: false,
    logLevel: 'warn'
};
```

## 🎯 使用示例

### 基本使用

```javascript
import { createSandbox } from 'ai-forge-core';

// 创建沙箱
const sandbox = createSandbox();

// 注册实例
const calculator = new Calculator();
sandbox.registerInstance('calc', calculator);

// 执行代码
const result = await sandbox.executeCode(`
    const result = calc.add(5, 3);
    console.log('计算结果:', result);
    return result;
`);

console.log('执行结果:', result);
```

### 高级配置

```javascript
import { createSandbox } from 'ai-forge-core';

// 创建自定义配置的沙箱
const sandbox = createSandbox({
    enableValidation: true,
    customSecurityRules: [
        {
            name: 'no-console-error',
            description: '禁止使用 console.error',
            enabled: true,
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\bconsole\.error\s*\(/,
            severity: 'warning',
            check: (code) => ({
                valid: !code.includes('console.error('),
                errors: code.includes('console.error(') ? ['建议使用 console.log 而不是 console.error'] : []
            })
        }
    ],
    timeout: 5000,
    maxExecutionTime: 10000,
    maxMemoryUsage: 50 * 1024 * 1024, // 50MB
    allowAsync: true,
    allowLoops: true,
    allowRecursion: true,
    maxLoopIterations: 1000000,
    maxRecursionDepth: 100,
    enableCheckpoints: true,
    checkpointInterval: 1000,
    enableProfiling: true,
    logLevel: 'debug'
});

// 执行代码
const result = await sandbox.executeCode(`
    console.log('开始执行...');
    
    for (let i = 0; i < 1000; i++) {
        console.log('步骤', i + 1);
    }
    
    console.log('执行完成');
`, {
    instanceName: 'advanced-task',
    timeout: 3000,
    enableCheckpoints: true,
    checkpointInterval: 500,
    enableProfiling: true,
    onProgress: (progress) => {
        console.log('执行进度:', progress);
    },
    onCheckpoint: (checkpoint) => {
        console.log('检查点:', checkpoint);
    }
});

console.log('执行结果:', result);
```

### 执行控制

```javascript
import { createSandbox } from 'ai-forge-core';

const sandbox = createSandbox();

// 执行长时间运行的代码
const executionPromise = sandbox.executeCode(`
    console.log('开始长时间任务...');
    
    for (let i = 0; i < 1000000; i++) {
        console.log('步骤', i + 1);
        
        // 模拟工作
        for (let j = 0; j < 1000; j++) {
            Math.random();
        }
    }
    
    console.log('任务完成');
`, {
    instanceName: 'long-running-task'
});

// 3秒后暂停
setTimeout(async () => {
    await sandbox.pause('long-running-task', '用户请求暂停');
    console.log('执行已暂停');
}, 3000);

// 6秒后恢复
setTimeout(async () => {
    await sandbox.resume('long-running-task', '用户请求恢复');
    console.log('执行已恢复');
}, 6000);

// 10秒后停止
setTimeout(async () => {
    await sandbox.stop('long-running-task', '用户请求停止');
    console.log('执行已停止');
}, 10000);

// 等待执行完成
const result = await executionPromise;
console.log('最终结果:', result);
```

## 📚 下一步

现在您已经了解了完整的 API 参考，可以继续学习：

1. **[故障排除](./08-troubleshooting-and-best-practices.md)** - 了解常见问题和解决方案
2. **[示例代码](./09-examples.md)** - 查看更多实际使用示例
