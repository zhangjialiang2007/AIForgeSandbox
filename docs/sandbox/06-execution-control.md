# 执行控制

本文档详细介绍 `ScriptSandbox` 的执行控制功能，包括暂停、恢复、停止、超时控制和执行状态管理。

## 🎮 执行控制概述

### 控制功能

`ScriptSandbox` 提供了完整的执行控制功能，让您可以精确控制代码的执行过程：

```javascript
// 执行控制功能
const controlFeatures = {
    pause: '暂停执行',           // 暂停正在运行的代码
    resume: '恢复执行',          // 恢复暂停的代码
    stop: '停止执行',            // 完全停止代码执行
    timeout: '超时控制',         // 设置执行超时时间
    status: '状态监控',          // 监控执行状态
    interrupt: '中断执行'        // 中断长时间运行的代码
};
```

### 控制架构

```mermaid
graph TD
    A[开始执行] --> B[运行中]
    B --> C{控制操作}
    C -->|暂停| D[暂停状态]
    C -->|停止| E[停止状态]
    C -->|超时| F[超时状态]
    D -->|恢复| B
    D -->|停止| E
    B --> G[正常完成]
    E --> H[执行结束]
    F --> H
    G --> H
```

## ⏸️ 暂停和恢复

### 1. 基本暂停和恢复

```javascript
// 创建沙箱
const sandbox = createSandbox();

// 注册实例
const calculator = new Calculator();
sandbox.registerInstance('calc', calculator);

// 执行长时间运行的代码
const longRunningCode = `
    console.log('开始计算...');
    
    let sum = 0;
    for (let i = 0; i < 1000000; i++) {
        sum += i;
        if (i % 100000 === 0) {
            console.log('进度:', i);
        }
    }
    
    console.log('计算完成，结果:', sum);
`;

// 开始执行
const executionPromise = sandbox.executeCode(longRunningCode, {
    instanceName: 'long-running-task'
});

// 2秒后暂停执行
setTimeout(async () => {
    const paused = await sandbox.pause('long-running-task', '用户请求暂停');
    if (paused) {
        console.log('执行已暂停');
        
        // 检查执行状态
        const status = sandbox.getExecutionStatus('long-running-task');
        console.log('当前状态:', status); // 输出: PAUSED
    }
}, 2000);

// 5秒后恢复执行
setTimeout(async () => {
    const resumed = await sandbox.resume('long-running-task', '用户请求恢复');
    if (resumed) {
        console.log('执行已恢复');
        
        // 检查执行状态
        const status = sandbox.getExecutionStatus('long-running-task');
        console.log('当前状态:', status); // 输出: RUNNING
    }
}, 5000);

// 等待执行完成
const result = await executionPromise;
console.log('执行结果:', result);
```

### 2. 多次暂停和恢复

```javascript
// 支持多次暂停和恢复
const sandbox = createSandbox();

const code = `
    console.log('开始执行...');
    
    for (let i = 0; i < 10; i++) {
        console.log('步骤', i + 1);
        
        // 模拟一些工作
        for (let j = 0; j < 100000; j++) {
            Math.random();
        }
    }
    
    console.log('执行完成');
`;

// 执行代码
const executionPromise = sandbox.executeCode(code, {
    instanceName: 'multi-pause-task'
});

// 多次暂停和恢复
setTimeout(async () => {
    await sandbox.pause('multi-pause-task', '第一次暂停');
    console.log('第一次暂停');
    
    setTimeout(async () => {
        await sandbox.resume('multi-pause-task', '第一次恢复');
        console.log('第一次恢复');
        
        setTimeout(async () => {
            await sandbox.pause('multi-pause-task', '第二次暂停');
            console.log('第二次暂停');
            
            setTimeout(async () => {
                await sandbox.resume('multi-pause-task', '第二次恢复');
                console.log('第二次恢复');
            }, 1000);
        }, 2000);
    }, 1000);
}, 1000);

const result = await executionPromise;
console.log('最终结果:', result);
```

### 3. 暂停状态检查

```javascript
// 检查暂停状态
const sandbox = createSandbox();

const code = `
    console.log('开始执行...');
    
    for (let i = 0; i < 5; i++) {
        console.log('步骤', i + 1);
        
        // 模拟工作
        for (let j = 0; j < 100000; j++) {
            Math.random();
        }
    }
    
    console.log('执行完成');
`;

// 执行代码
const executionPromise = sandbox.executeCode(code, {
    instanceName: 'status-check-task'
});

// 定期检查状态
const statusInterval = setInterval(async () => {
    const status = sandbox.getExecutionStatus('status-check-task');
    console.log('当前状态:', status);
    
    if (status === 'COMPLETED' || status === 'STOPPED' || status === 'ERROR') {
        clearInterval(statusInterval);
    }
}, 500);

// 2秒后暂停
setTimeout(async () => {
    await sandbox.pause('status-check-task', '定期暂停');
    console.log('已暂停执行');
}, 2000);

// 4秒后恢复
setTimeout(async () => {
    await sandbox.resume('status-check-task', '定期恢复');
    console.log('已恢复执行');
}, 4000);

const result = await executionPromise;
console.log('执行完成:', result);
```

## ⏹️ 停止执行

### 1. 基本停止功能

```javascript
// 停止正在执行的代码
const sandbox = createSandbox();

const code = `
    console.log('开始执行...');
    
    for (let i = 0; i < 1000000; i++) {
        console.log('步骤', i + 1);
        
        // 模拟长时间工作
        for (let j = 0; j < 1000; j++) {
            Math.random();
        }
    }
    
    console.log('这行不会执行'); // 因为会被停止
`;

// 执行代码
const executionPromise = sandbox.executeCode(code, {
    instanceName: 'stop-task'
});

// 3秒后停止执行
setTimeout(async () => {
    const stopped = await sandbox.stop('stop-task', '用户请求停止');
    if (stopped) {
        console.log('执行已停止');
        
        // 检查执行状态
        const status = sandbox.getExecutionStatus('stop-task');
        console.log('停止后状态:', status); // 输出: STOPPED
    }
}, 3000);

// 等待执行结果
const result = await executionPromise;
console.log('执行结果:', result);

if (result.executionStatus === 'stopped' || result.executionStatus === 'error') {
    console.log('执行被中断，原因:', result.interruptReason);
}
```

### 2. 停止所有执行

```javascript
// 停止所有正在执行的实例
const sandbox = createSandbox();

// 启动多个执行任务
const tasks = ['task1', 'task2', 'task3'];

for (const taskName of tasks) {
    const code = `
        console.log('任务 ${taskName} 开始...');
        
        for (let i = 0; i < 1000000; i++) {
            console.log('任务 ${taskName} 步骤', i + 1);
            
            // 模拟工作
            for (let j = 0; j < 1000; j++) {
                Math.random();
            }
        }
        
        console.log('任务 ${taskName} 完成');
    `;
    
    sandbox.executeCode(code, { instanceName: taskName });
}

// 5秒后停止所有任务
setTimeout(async () => {
    console.log('停止所有任务...');
    
    for (const taskName of tasks) {
        const stopped = await sandbox.stop(taskName, '批量停止');
        if (stopped) {
            console.log(`任务 ${taskName} 已停止`);
        }
    }
    
    // 检查所有任务状态
    for (const taskName of tasks) {
        const status = sandbox.getExecutionStatus(taskName);
        console.log(`任务 ${taskName} 状态:`, status);
    }
}, 5000);
```

### 3. 停止后的清理

```javascript
// 停止后的清理工作
const sandbox = createSandbox();

const code = `
    console.log('开始执行...');
    
    // 模拟需要清理的资源
    let resources = [];
    
    for (let i = 0; i < 1000; i++) {
        resources.push({ id: i, data: 'resource' + i });
        
        if (i % 100 === 0) {
            console.log('已创建资源:', i + 1);
        }
    }
    
    console.log('资源创建完成，总数:', resources.length);
`;

// 执行代码
const executionPromise = sandbox.executeCode(code, {
    instanceName: 'cleanup-task'
});

// 2秒后停止
setTimeout(async () => {
    const stopped = await sandbox.stop('cleanup-task', '需要清理资源');
    if (stopped) {
        console.log('执行已停止，开始清理...');
        
        // 执行清理工作
        console.log('清理完成');
    }
}, 2000);

const result = await executionPromise;

if (result.executionStatus === 'stopped' || result.executionStatus === 'error') {
    console.log('执行被中断，执行清理工作...');
    // 这里可以执行必要的清理工作
}
```

## ⏰ 超时控制

### 1. 基本超时设置

```javascript
// 设置执行超时
const sandbox = createSandbox();

const code = `
    console.log('开始长时间计算...');
    
    let result = 0;
    for (let i = 0; i < 10000000; i++) {
        result += Math.sqrt(i);
        
        if (i % 1000000 === 0) {
            console.log('进度:', i);
        }
    }
    
    console.log('计算完成，结果:', result);
`;

// 设置5秒超时
const result = await sandbox.executeCode(code, {
    instanceName: 'timeout-task',
    timeout: 5000  // 5秒超时
});

if (result.executionStatus === 'error' && result.interruptReason?.includes('timeout')) {
    console.log('执行超时:', result.interruptReason);
    console.log('执行状态:', result.executionStatus);
} else {
    console.log('执行完成:', result);
}
```

### 2. 不同超时时间

```javascript
// 为不同任务设置不同的超时时间
const sandbox = createSandbox();

const tasks = [
    { name: 'quick-task', timeout: 1000, code: 'console.log("快速任务完成");' },
    { name: 'medium-task', timeout: 3000, code: 'for(let i=0; i<1000000; i++) Math.random(); console.log("中等任务完成");' },
    { name: 'long-task', timeout: 10000, code: 'for(let i=0; i<10000000; i++) Math.random(); console.log("长时间任务完成");' }
];

for (const task of tasks) {
    console.log(`启动任务: ${task.name}, 超时: ${task.timeout}ms`);
    
    const result = await sandbox.executeCode(task.code, {
        instanceName: task.name,
        timeout: task.timeout
    });
    
    if (result.executionStatus === 'error' && result.interruptReason?.includes('timeout')) {
        console.log(`任务 ${task.name} 超时:`, result.interruptReason);
    } else {
        console.log(`任务 ${task.name} 完成`);
    }
}
```

### 3. 超时处理策略

```javascript
// 超时处理策略
const sandbox = createSandbox();

async function executeWithTimeoutHandling(code, timeout, taskName) {
    try {
        const result = await sandbox.executeCode(code, {
            instanceName: taskName,
            timeout: timeout
        });
        
        if (result.executionStatus === 'error' && result.interruptReason?.includes('timeout')) {
            console.log(`任务 ${taskName} 超时，尝试重新执行...`);
            
            // 重新执行，使用更长的超时时间
            const retryResult = await sandbox.executeCode(code, {
                instanceName: taskName + '-retry',
                timeout: timeout * 2
            });
            
            return retryResult;
        } else if (result.executionStatus === 'stopped') {
            console.log(`任务 ${taskName} 被停止:`, result.interruptReason);
            return result;
        }
        
        return result;
    } catch (error) {
        console.error(`任务 ${taskName} 执行错误:`, error);
        throw error;
    }
}

// 使用超时处理策略
const code = `
    console.log('开始执行...');
    
    for (let i = 0; i < 5000000; i++) {
        Math.random();
        
        if (i % 1000000 === 0) {
            console.log('进度:', i);
        }
    }
    
    console.log('执行完成');
`;

const result = await executeWithTimeoutHandling(code, 2000, 'timeout-handling-task');
console.log('最终结果:', result);
```

## 📊 执行状态管理

### 1. 状态监控

```javascript
// 监控执行状态
const sandbox = createSandbox();

const code = `
    console.log('开始执行...');
    
    for (let i = 0; i < 10; i++) {
        console.log('步骤', i + 1);
        
        // 模拟工作
        for (let j = 0; j < 100000; j++) {
            Math.random();
        }
    }
    
    console.log('执行完成');
`;

// 执行代码
const executionPromise = sandbox.executeCode(code, {
    instanceName: 'status-monitor-task'
});

// 状态监控
const statusMonitor = setInterval(() => {
    const status = sandbox.getExecutionStatus('status-monitor-task');
    const activeExecutions = sandbox.getActiveExecutions();
    
    console.log('当前状态:', status);
    console.log('活跃执行:', activeExecutions);
    
    if (status === 'COMPLETED' || status === 'STOPPED' || status === 'ERROR') {
        clearInterval(statusMonitor);
        console.log('状态监控结束');
    }
}, 1000);

// 等待执行完成
const result = await executionPromise;
console.log('执行结果:', result);
```

### 2. 状态变化处理

```javascript
// 处理状态变化
const sandbox = createSandbox();

class ExecutionStateHandler {
    constructor(sandbox) {
        this.sandbox = sandbox;
        this.stateHistory = [];
    }
    
    async monitorExecution(taskName, code) {
        console.log(`开始监控任务: ${taskName}`);
        
        // 记录初始状态
        this.recordState(taskName, 'PENDING');
        
        // 开始执行
        const executionPromise = this.sandbox.executeCode(code, {
            instanceName: taskName
        });
        
        // 监控状态变化
        const monitor = setInterval(() => {
            const currentStatus = this.sandbox.getExecutionStatus(taskName);
            this.recordState(taskName, currentStatus);
            
            if (currentStatus === 'COMPLETED' || currentStatus === 'STOPPED' || currentStatus === 'ERROR') {
                clearInterval(monitor);
                this.handleStateChange(taskName, currentStatus);
            }
        }, 500);
        
        return executionPromise;
    }
    
    recordState(taskName, status) {
        const timestamp = new Date().toISOString();
        this.stateHistory.push({ taskName, status, timestamp });
        console.log(`[${timestamp}] 任务 ${taskName} 状态: ${status}`);
    }
    
    handleStateChange(taskName, finalStatus) {
        console.log(`任务 ${taskName} 最终状态: ${finalStatus}`);
        
        // 根据最终状态执行相应处理
        switch (finalStatus) {
            case 'COMPLETED':
                console.log(`任务 ${taskName} 成功完成`);
                break;
            case 'STOPPED':
                console.log(`任务 ${taskName} 被停止`);
                break;
            case 'ERROR':
                console.log(`任务 ${taskName} 执行出错`);
                break;
        }
    }
    
    getStateHistory(taskName) {
        return this.stateHistory.filter(entry => entry.taskName === taskName);
    }
}

// 使用状态处理器
const stateHandler = new ExecutionStateHandler(sandbox);

const code = `
    console.log('开始执行...');
    
    for (let i = 0; i < 5; i++) {
        console.log('步骤', i + 1);
        
        // 模拟工作
        for (let j = 0; j < 100000; j++) {
            Math.random();
        }
    }
    
    console.log('执行完成');
`;

const result = await stateHandler.monitorExecution('state-handler-task', code);
console.log('执行结果:', result);

// 查看状态历史
const history = stateHandler.getStateHistory('state-handler-task');
console.log('状态历史:', history);
```

### 3. 批量状态管理

```javascript
// 批量管理多个执行任务的状态
const sandbox = createSandbox();

class BatchExecutionManager {
    constructor(sandbox) {
        this.sandbox = sandbox;
        this.tasks = new Map();
    }
    
    async startTask(taskName, code, options = {}) {
        console.log(`启动任务: ${taskName}`);
        
        const task = {
            name: taskName,
            status: 'PENDING',
            startTime: new Date(),
            options: options
        };
        
        this.tasks.set(taskName, task);
        
        // 开始执行
        const executionPromise = this.sandbox.executeCode(code, {
            instanceName: taskName,
            ...options
        });
        
        // 监控状态
        this.monitorTask(taskName);
        
        return executionPromise;
    }
    
    monitorTask(taskName) {
        const monitor = setInterval(() => {
            const status = this.sandbox.getExecutionStatus(taskName);
            const task = this.tasks.get(taskName);
            
            if (task && task.status !== status) {
                task.status = status;
                task.lastUpdate = new Date();
                
                console.log(`任务 ${taskName} 状态变化: ${status}`);
                
                if (status === 'COMPLETED' || status === 'STOPPED' || status === 'ERROR') {
                    clearInterval(monitor);
                    task.endTime = new Date();
                    task.duration = task.endTime - task.startTime;
                    
                    console.log(`任务 ${taskName} 完成，耗时: ${task.duration}ms`);
                }
            }
        }, 1000);
    }
    
    async pauseTask(taskName, reason) {
        const paused = await this.sandbox.pause(taskName, reason);
        if (paused) {
            const task = this.tasks.get(taskName);
            if (task) {
                task.status = 'PAUSED';
                task.lastUpdate = new Date();
            }
        }
        return paused;
    }
    
    async resumeTask(taskName, reason) {
        const resumed = await this.sandbox.resume(taskName, reason);
        if (resumed) {
            const task = this.tasks.get(taskName);
            if (task) {
                task.status = 'RUNNING';
                task.lastUpdate = new Date();
            }
        }
        return resumed;
    }
    
    async stopTask(taskName, reason) {
        const stopped = await this.sandbox.stop(taskName, reason);
        if (stopped) {
            const task = this.tasks.get(taskName);
            if (task) {
                task.status = 'STOPPED';
                task.endTime = new Date();
                task.duration = task.endTime - task.startTime;
            }
        }
        return stopped;
    }
    
    getTaskStatus(taskName) {
        return this.tasks.get(taskName);
    }
    
    getAllTasks() {
        return Array.from(this.tasks.values());
    }
    
    getActiveTasks() {
        return Array.from(this.tasks.values()).filter(task => 
            task.status === 'RUNNING' || task.status === 'PAUSED'
        );
    }
}

// 使用批量执行管理器
const batchManager = new BatchExecutionManager(sandbox);

// 启动多个任务
const tasks = [
    { name: 'task1', code: 'for(let i=0; i<1000000; i++) Math.random(); console.log("任务1完成");' },
    { name: 'task2', code: 'for(let i=0; i<2000000; i++) Math.random(); console.log("任务2完成");' },
    { name: 'task3', code: 'for(let i=0; i<3000000; i++) Math.random(); console.log("任务3完成");' }
];

for (const task of tasks) {
    batchManager.startTask(task.name, task.code, { timeout: 10000 });
}

// 3秒后暂停所有任务
setTimeout(async () => {
    console.log('暂停所有任务...');
    for (const task of tasks) {
        await batchManager.pauseTask(task.name, '批量暂停');
    }
}, 3000);

// 6秒后恢复所有任务
setTimeout(async () => {
    console.log('恢复所有任务...');
    for (const task of tasks) {
        await batchManager.resumeTask(task.name, '批量恢复');
    }
}, 6000);

// 10秒后停止所有任务
setTimeout(async () => {
    console.log('停止所有任务...');
    for (const task of tasks) {
        await batchManager.stopTask(task.name, '批量停止');
    }
    
    // 查看所有任务状态
    const allTasks = batchManager.getAllTasks();
    console.log('所有任务状态:', allTasks);
}, 10000);
```

## 🎯 执行控制最佳实践

### 1. 合理的超时设置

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
const sandbox = createSandbox();

const code = `
    console.log('开始数据处理...');
    
    const data = [];
    for (let i = 0; i < 100000; i++) {
        data.push({ id: i, value: Math.random() });
    }
    
    console.log('数据处理完成，记录数:', data.length);
`;

const result = await sandbox.executeCode(code, {
    instanceName: 'data-process-task',
    timeout: getTimeoutForTask('data-process')
});

console.log('执行结果:', result);
```

### 2. 优雅的停止处理

```javascript
// 优雅的停止处理
const sandbox = createSandbox();

class GracefulStopHandler {
    constructor(sandbox) {
        this.sandbox = sandbox;
        this.stopRequested = false;
    }
    
    async executeWithGracefulStop(code, taskName) {
        this.stopRequested = false;
        
        // 监听停止请求
        const stopListener = setInterval(() => {
            if (this.stopRequested) {
                clearInterval(stopListener);
                this.sandbox.stop(taskName, '优雅停止');
            }
        }, 100);
        
        try {
            const result = await this.sandbox.executeCode(code, {
                instanceName: taskName
            });
            
            clearInterval(stopListener);
            return result;
        } catch (error) {
            clearInterval(stopListener);
            throw error;
        }
    }
    
    requestStop() {
        this.stopRequested = true;
        console.log('停止请求已发送');
    }
}

// 使用优雅停止处理器
const stopHandler = new GracefulStopHandler(sandbox);

const code = `
    console.log('开始长时间任务...');
    
    for (let i = 0; i < 1000000; i++) {
        console.log('步骤', i + 1);
        
        // 模拟工作
        for (let j = 0; j < 1000; j++) {
            Math.random();
        }
    }
    
    console.log('任务完成');
`;

// 开始执行
const executionPromise = stopHandler.executeWithGracefulStop(code, 'graceful-stop-task');

// 5秒后请求停止
setTimeout(() => {
    stopHandler.requestStop();
}, 5000);

const result = await executionPromise;
console.log('执行结果:', result);
```

### 3. 执行控制监控

```javascript
// 执行控制监控
const sandbox = createSandbox();

class ExecutionControlMonitor {
    constructor(sandbox) {
        this.sandbox = sandbox;
        this.monitoring = false;
        this.monitors = new Map();
    }
    
    startMonitoring() {
        this.monitoring = true;
        console.log('开始监控执行控制');
        
        // 定期检查所有活跃执行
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
        console.log('停止监控执行控制');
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

// 使用执行控制监控
const controlMonitor = new ExecutionControlMonitor(sandbox);

// 开始监控
controlMonitor.startMonitoring();

// 启动一些任务
const tasks = [
    { name: 'monitor-task1', code: 'for(let i=0; i<1000000; i++) Math.random(); console.log("任务1完成");' },
    { name: 'monitor-task2', code: 'for(let i=0; i<2000000; i++) Math.random(); console.log("任务2完成");' }
];

for (const task of tasks) {
    sandbox.executeCode(task.code, { instanceName: task.name });
}

// 10秒后停止监控
setTimeout(() => {
    controlMonitor.stopMonitoring();
    
    const monitoringData = controlMonitor.getMonitoringData();
    console.log('监控数据:', monitoringData);
}, 10000);
```

## 📚 下一步

现在您已经了解了执行控制的详细功能，可以继续学习：

1. **[API 参考](./07-api-reference.md)** - 查看完整的 API 文档
2. **[故障排除](./08-troubleshooting-and-best-practices.md)** - 了解常见问题和解决方案
3. **[示例代码](./09-examples.md)** - 查看更多实际使用示例
