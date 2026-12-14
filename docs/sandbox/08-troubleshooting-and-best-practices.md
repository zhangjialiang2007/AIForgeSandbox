# 故障排除和最佳实践

本文档提供 `ScriptSandbox` 的故障排除指南和最佳实践建议，帮助您解决常见问题并优化使用体验。

## 🚨 常见问题

### 1. 代码执行失败

#### 问题：代码执行返回错误

**症状：**
```javascript
const result = await sandbox.executeCode('console.log("Hello");');
console.log(result.executionStatus === ExecutionStatus.COMPLETED); // 输出: false
console.log(result.error);   // 输出: "不允许使用 console.log"
```

**原因：**
- 安全规则过于严格
- 代码包含禁止的操作
- 语法错误

**解决方案：**

1. **检查安全规则配置：**
```javascript
// 确保允许使用 console.log
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'allow-console-log',
            description: '允许使用 console.log',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => ({
                valid: true, // 允许所有代码
                errors: []
            })
        }
    ]
});
```

2. **使用预定义的安全配置：**
```javascript
// 使用更宽松的配置
const sandbox = createSandbox({
    enableValidation: false // 禁用严格验证
});
```

3. **检查代码语法：**
```javascript
// 确保代码语法正确
const code = `
    console.log('Hello, World!');
    return 'Success';
`;

const result = await sandbox.executeCode(code);
if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.error('执行失败:', result.error);
}
```

#### 问题：代码执行超时

**症状：**
```javascript
const result = await sandbox.executeCode(longRunningCode);
console.log(result.executionStatus === 'stopped' || result.executionStatus === 'error'); // 输出: true
console.log(result.interruptReason); // 输出: "Execution timeout"
```

**原因：**
- 代码执行时间过长
- 超时设置过短
- 代码包含无限循环

**解决方案：**

1. **增加超时时间：**
```javascript
const result = await sandbox.executeCode(code, {
    timeout: 30000 // 30秒超时
});
```

2. **优化代码性能：**
```javascript
// 避免无限循环
const optimizedCode = `
    console.log('开始执行...');
    
    for (let i = 0; i < 1000000; i++) {
        if (i % 100000 === 0) {
            console.log('进度:', i);
        }
        
        // 避免过于复杂的计算
        Math.random();
    }
    
    console.log('执行完成');
`;
```

3. **使用执行控制：**
```javascript
// 使用暂停和恢复功能
const executionPromise = sandbox.executeCode(code, {
    instanceName: 'long-task'
});

// 定期检查执行状态
const statusInterval = setInterval(() => {
    const status = sandbox.getExecutionStatus('long-task');
    if (status === 'COMPLETED' || status === 'STOPPED') {
        clearInterval(statusInterval);
    }
}, 1000);
```

### 2. 实例管理问题

#### 问题：实例注册失败

**症状：**
```javascript
sandbox.registerInstance('calc', calculator);
const instance = sandbox.getInstance('calc');
console.log(instance); // 输出: undefined
```

**原因：**
- 实例名称冲突
- 实例对象无效
- 沙箱未正确初始化

**解决方案：**

1. **检查实例名称：**
```javascript
// 确保实例名称唯一
const instanceName = 'calc-' + Date.now();
sandbox.registerInstance(instanceName, calculator);
```

2. **验证实例对象：**
```javascript
// 确保实例对象有效
if (calculator && typeof calculator === 'object') {
    sandbox.registerInstance('calc', calculator);
} else {
    console.error('无效的实例对象');
}
```

3. **检查注册状态：**
```javascript
// 检查实例是否注册成功
sandbox.registerInstance('calc', calculator);
const isRegistered = sandbox.hasInstance('calc');
console.log('实例注册状态:', isRegistered);
```

#### 问题：实例调用失败

**症状：**
```javascript
const result = await sandbox.executeCode(`
    const result = calc.add(5, 3);
    return result;
`);
console.log(result.executionStatus === ExecutionStatus.COMPLETED); // 输出: false
console.log(result.error);   // 输出: "calc is not defined"
```

**原因：**
- 实例未正确注册
- 实例方法不存在
- 方法调用语法错误

**解决方案：**

1. **确保实例已注册：**
```javascript
// 检查实例注册状态
if (sandbox.hasInstance('calc')) {
    const result = await sandbox.executeCode(`
        const result = calc.add(5, 3);
        return result;
    `);
} else {
    console.error('实例 calc 未注册');
}
```

2. **验证实例方法：**
```javascript
// 检查实例方法是否存在
const instance = sandbox.getInstance('calc');
if (instance && typeof instance.add === 'function') {
    const result = await sandbox.executeCode(`
        const result = calc.add(5, 3);
        return result;
    `);
} else {
    console.error('实例方法 add 不存在');
}
```

3. **使用正确的调用语法：**
```javascript
// 确保方法调用语法正确
const result = await sandbox.executeCode(`
    try {
        const result = calc.add(5, 3);
        return result;
    } catch (error) {
        console.error('方法调用失败:', error);
        return null;
    }
`);
```

### 3. 安全验证问题

#### 问题：安全规则过于严格

**症状：**
```javascript
const result = await sandbox.executeCode('Math.random();');
console.log(result.executionStatus === ExecutionStatus.COMPLETED); // 输出: false
console.log(result.error);   // 输出: "不允许使用 Math.random"
```

**原因：**
- 安全规则配置错误
- 规则匹配过于宽泛
- 规则优先级问题

**解决方案：**

1. **调整安全规则：**
```javascript
// 创建更宽松的安全规则
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'allow-math',
            description: '允许使用 Math 对象',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => ({
                valid: !code.includes('eval(') && !code.includes('Function('),
                errors: []
            })
        }
    ]
});
```

2. **禁用特定规则：**
```javascript
// 禁用过于严格的规则
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'no-math',
            description: '禁止使用 Math 对象',
            enabled: false, // 禁用规则
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\bMath\./,
            severity: 'error',
            check: (code) => ({
                valid: true,
                errors: []
            })
        }
    ]
});
```

3. **使用预定义配置：**
```javascript
// 使用预定义的安全配置
const sandbox = createSandbox({
    enableValidation: true,
    customSecurityRules: [] // 使用默认规则
});
```

#### 问题：安全规则冲突

**症状：**
```javascript
const result = await sandbox.executeCode('console.log("Hello");');
console.log(result.executionStatus === ExecutionStatus.COMPLETED); // 输出: false
console.log(result.error);   // 输出: "安全规则冲突"
```

**原因：**
- 多个规则匹配同一代码
- 规则优先级设置错误
- 规则逻辑冲突

**解决方案：**

1. **检查规则优先级：**
```javascript
// 确保规则优先级正确
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'allow-console',
            description: '允许使用 console',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => ({
                valid: !code.includes('eval('),
                errors: []
            })
        },
        {
            name: 'no-console',
            description: '禁止使用 console',
            enabled: false, // 禁用冲突规则
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\bconsole\./,
            severity: 'error',
            check: (code) => ({
                valid: true,
                errors: []
            })
        }
    ]
});
```

2. **合并冲突规则：**
```javascript
// 将冲突规则合并为一个
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'unified-console-rule',
            description: '统一的 console 规则',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => {
                const hasEval = code.includes('eval(');
                const hasConsole = code.includes('console.');
                
                if (hasEval) {
                    return {
                        valid: false,
                        errors: ['不允许使用 eval']
                    };
                }
                
                if (hasConsole) {
                    return {
                        valid: true,
                        errors: []
                    };
                }
                
                return {
                    valid: true,
                    errors: []
                };
            }
        }
    ]
});
```

### 4. 性能问题

#### 问题：代码执行缓慢

**症状：**
```javascript
const startTime = Date.now();
const result = await sandbox.executeCode(code);
const endTime = Date.now();
console.log('执行时间:', endTime - startTime); // 输出: 5000ms
```

**原因：**
- 代码算法效率低
- 内存使用过多
- 检查点间隔过短

**解决方案：**

1. **优化代码算法：**
```javascript
// 使用更高效的算法
const optimizedCode = `
    console.log('开始执行...');
    
    // 使用更高效的循环
    const results = [];
    for (let i = 0; i < 100000; i++) {
        results.push(i * 2);
    }
    
    console.log('执行完成，结果数量:', results.length);
    return results;
`;
```

2. **调整检查点间隔：**
```javascript
// 增加检查点间隔以提高性能
const result = await sandbox.executeCode(code, {
    checkpointInterval: 5000 // 5秒间隔
});
```

3. **禁用不必要的功能：**
```javascript
// 禁用性能分析以提高执行速度
const result = await sandbox.executeCode(code, {
    enableProfiling: false,
    enableCheckpoints: false
});
```

#### 问题：内存使用过多

**症状：**
```javascript
const result = await sandbox.executeCode(code);
console.log('内存使用:', result.memoryUsage); // 输出: 100MB
```

**原因：**
- 代码创建大量对象
- 内存泄漏
- 递归深度过深

**解决方案：**

1. **限制内存使用：**
```javascript
// 设置内存限制
const sandbox = createSandbox({
    maxMemoryUsage: 50 * 1024 * 1024 // 50MB
});
```

2. **优化内存使用：**
```javascript
// 避免创建大量对象
const memoryEfficientCode = `
    console.log('开始执行...');
    
    let sum = 0;
    for (let i = 0; i < 1000000; i++) {
        sum += i; // 只使用基本类型
    }
    
    console.log('执行完成，结果:', sum);
    return sum;
`;
```

3. **监控内存使用：**
```javascript
// 监控内存使用情况
const result = await sandbox.executeCode(code, {
    onCheckpoint: (checkpoint) => {
        console.log('内存使用:', checkpoint.memoryUsage);
    }
});
```

## 🎯 最佳实践

### 1. 安全配置

#### 最小权限原则

```javascript
// 推荐：只允许必要的 API
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'minimal-permissions',
            description: '最小权限规则',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => {
                const allowedPatterns = [
                    /console\.log\s*\(/,
                    /const\s+\w+\s*=/,
                    /let\s+\w+\s*=/,
                    /var\s+\w+\s*=/
                ];
                
                const hasOnlyAllowed = allowedPatterns.some(pattern => pattern.test(code));
                const hasForbidden = code.includes('eval') || code.includes('window');
                
                return {
                    valid: hasOnlyAllowed && !hasForbidden,
                    errors: hasForbidden ? ['包含禁止的操作'] : []
                };
            }
        }
    ]
});
```

#### 分层安全策略

```javascript
// 创建分层安全策略
const securityLayers = [
    // 第一层：基础安全规则
    {
        name: 'basic-security',
        rules: [
            { type: 'FORBIDDEN_KEYWORD', pattern: /\beval\s*\(/ },
            { type: 'FORBIDDEN_GLOBAL', pattern: /\bwindow\b/ }
        ]
    },
    // 第二层：API 限制
    {
        name: 'api-restrictions',
        rules: [
            { type: 'CUSTOM', check: (code) => ({ valid: !code.includes('fetch(') }) }
        ]
    },
    // 第三层：资源限制
    {
        name: 'resource-limits',
        rules: [
            { type: 'CUSTOM', check: (code) => ({ valid: code.length < 1000 }) }
        ]
    }
];

const layeredSandbox = createSandbox({
    customSecurityRules: securityLayers.flatMap(layer => layer.rules)
});
```

### 2. 性能优化

#### 合理的超时设置

```javascript
// 根据任务类型设置合理的超时时间
const timeoutConfigs = {
    'quick-calc': 1000,      // 快速计算：1秒
    'data-process': 5000,    // 数据处理：5秒
    'complex-algo': 30000,   // 复杂算法：30秒
    'batch-process': 60000   // 批量处理：60秒
};

function getTimeoutForTask(taskType) {
    return timeoutConfigs[taskType] || 10000; // 默认10秒
}

// 使用合理的超时设置
const result = await sandbox.executeCode(code, {
    timeout: getTimeoutForTask('data-process')
});
```

#### 批量执行优化

```javascript
// 使用批量执行提高效率
import { executeBatch } from 'ai-forge-core';

const tasks = [
    { name: 'task1', code: 'console.log("任务1");' },
    { name: 'task2', code: 'console.log("任务2");' },
    { name: 'task3', code: 'console.log("任务3");' }
];

const results = await executeBatch(sandbox, tasks);
console.log('批量执行结果:', results);
```

#### 内存管理

```javascript
// 合理管理内存使用
const sandbox = createSandbox({
    maxMemoryUsage: 100 * 1024 * 1024, // 100MB
    maxExecutionTime: 60000,            // 60秒
    enableCheckpoints: true,
    checkpointInterval: 2000            // 2秒间隔
});

// 监控内存使用
const result = await sandbox.executeCode(code, {
    onCheckpoint: (checkpoint) => {
        if (checkpoint.memoryUsage > 50 * 1024 * 1024) {
            console.warn('内存使用过高:', checkpoint.memoryUsage);
        }
    }
});
```

### 3. 错误处理

#### 优雅的错误处理

```javascript
// 实现优雅的错误处理
async function executeWithErrorHandling(sandbox, code, options = {}) {
    try {
        const result = await sandbox.executeCode(code, options);
        
        if (result.executionStatus !== ExecutionStatus.COMPLETED) {
            console.error('代码执行失败:', result.error);
            
            // 根据错误类型进行不同处理
            if (result.error.includes('timeout')) {
                console.log('执行超时，尝试重新执行...');
                return await sandbox.executeCode(code, {
                    ...options,
                    timeout: (options.timeout || 10000) * 2
                });
            } else if (result.error.includes('security')) {
                console.log('安全验证失败，检查代码内容');
                return { success: false, error: '安全验证失败' };
            }
        }
        
        return result;
    } catch (error) {
        console.error('执行异常:', error);
        return { success: false, error: error.message };
    }
}

// 使用错误处理函数
const result = await executeWithErrorHandling(sandbox, code, {
    timeout: 5000
});
```

#### 重试机制

```javascript
// 实现重试机制
async function executeWithRetry(sandbox, code, options = {}, maxRetries = 3) {
    let lastError = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const result = await sandbox.executeCode(code, options);
            
            if (result.executionStatus === ExecutionStatus.COMPLETED) {
                return result;
            }
            
            lastError = result.error;
            
            if (attempt < maxRetries) {
                console.log(`执行失败，第 ${attempt} 次重试...`);
                await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
        } catch (error) {
            lastError = error.message;
            
            if (attempt < maxRetries) {
                console.log(`执行异常，第 ${attempt} 次重试...`);
                await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
        }
    }
    
    return { success: false, error: `执行失败，已重试 ${maxRetries} 次: ${lastError}` };
}

// 使用重试机制
const result = await executeWithRetry(sandbox, code, { timeout: 5000 }, 3);
```

### 4. 监控和日志

#### 执行监控

```javascript
// 实现执行监控
class ExecutionMonitor {
    constructor(sandbox) {
        this.sandbox = sandbox;
        this.monitoring = false;
        this.monitors = new Map();
    }
    
    startMonitoring() {
        this.monitoring = true;
        console.log('开始监控执行状态');
        
        this.monitorInterval = setInterval(() => {
            if (this.monitoring) {
                this.checkActiveExecutions();
            }
        }, 1000);
    }
    
    stopMonitoring() {
        this.monitoring = false;
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
        }
        console.log('停止监控执行状态');
    }
    
    checkActiveExecutions() {
        const activeExecutions = this.sandbox.getActiveExecutions();
        
        for (const executionName of activeExecutions) {
            const status = this.sandbox.getExecutionStatus(executionName);
            
            if (!this.monitors.has(executionName)) {
                this.monitors.set(executionName, {
                    name: executionName,
                    status: status,
                    startTime: new Date(),
                    lastUpdate: new Date()
                });
                
                console.log(`开始监控执行: ${executionName}`);
            } else {
                const monitor = this.monitors.get(executionName);
                
                if (monitor.status !== status) {
                    monitor.status = status;
                    monitor.lastUpdate = new Date();
                    
                    console.log(`执行 ${executionName} 状态变化: ${status}`);
                    
                    if (status === 'COMPLETED' || status === 'STOPPED' || status === 'ERROR') {
                        monitor.endTime = new Date();
                        monitor.duration = monitor.endTime - monitor.startTime;
                        
                        console.log(`执行 ${executionName} 完成，耗时: ${monitor.duration}ms`);
                    }
                }
            }
        }
    }
    
    getMonitoringData() {
        return Array.from(this.monitors.values());
    }
}

// 使用执行监控
const monitor = new ExecutionMonitor(sandbox);
monitor.startMonitoring();

// 执行一些任务
const result = await sandbox.executeCode(code, { instanceName: 'monitored-task' });

// 停止监控
monitor.stopMonitoring();
const monitoringData = monitor.getMonitoringData();
console.log('监控数据:', monitoringData);
```

#### 日志记录

```javascript
// 实现日志记录
class SandboxLogger {
    constructor(logLevel = 'info') {
        this.logLevel = logLevel;
        this.logs = [];
    }
    
    log(level, message, data = null) {
        const timestamp = new Date().toISOString();
        const logEntry = { timestamp, level, message, data };
        
        this.logs.push(logEntry);
        
        if (this.shouldLog(level)) {
            console.log(`[${timestamp}] ${level.toUpperCase()}: ${message}`, data || '');
        }
    }
    
    shouldLog(level) {
        const levels = { debug: 0, info: 1, warn: 2, error: 3 };
        return levels[level] >= levels[this.logLevel];
    }
    
    debug(message, data) { this.log('debug', message, data); }
    info(message, data) { this.log('info', message, data); }
    warn(message, data) { this.log('warn', message, data); }
    error(message, data) { this.log('error', message, data); }
    
    getLogs() {
        return this.logs;
    }
    
    clearLogs() {
        this.logs = [];
    }
}

// 使用日志记录
const logger = new SandboxLogger('debug');

const sandbox = createSandbox({
    logLevel: 'debug'
});

logger.info('开始执行代码');
const result = await sandbox.executeCode(code);
logger.info('代码执行完成', result);

const logs = logger.getLogs();
console.log('执行日志:', logs);
```

## 📚 下一步

现在您已经了解了故障排除和最佳实践，可以继续学习：

1. **[示例代码](./09-examples.md)** - 查看更多实际使用示例
