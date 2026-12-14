// 实时任务队列处理器 - 使用 Sequential Await 模式
// 模拟一个持续处理任务的队列系统，使用 await 模式确保正确的生命周期管理

console.log('⚙️ 启动任务队列处理器...');

// 任务队列状态
let queueState = {
    isProcessing: false,
    isPaused: false,
    taskQueue: [],
    completedTasks: [],
    failedTasks: [],
    taskIdCounter: 0,
    startTime: null,
    totalProcessed: 0,
    shouldStop: false // 用于控制处理循环的停止
};

// 任务类型定义
const TaskTypes = {
    DATA_PROCESSING: 'data_processing',
    FILE_UPLOAD: 'file_upload',
    EMAIL_SENDING: 'email_sending',
    REPORT_GENERATION: 'report_generation',
    BACKUP_OPERATION: 'backup_operation',
    API_CALL: 'api_call'
};

// 任务优先级
const TaskPriority = {
    LOW: 1,
    NORMAL: 2,
    HIGH: 3,
    URGENT: 4
};

// 任务队列处理器类
class TaskQueueProcessor {
    constructor() {
        this.maxConcurrentTasks = 3;
        this.processingInterval = 1500; // 1.5秒处理间隔
        this.currentlyProcessing = new Set();
    }

    async start() {
        if (queueState.isProcessing) {
            console.log('⚠️ 任务队列处理器已在运行中');
            return;
        }

        queueState.isProcessing = true;
        queueState.isPaused = false;
        queueState.shouldStop = false;
        queueState.startTime = new Date();

        console.log('🚀 任务队列处理器已启动');

        // 添加一些初始任务
        this.addInitialTasks();

        // 启动处理循环 (使用 await 模式)
        await this.runProcessingLoop();
    }

    pause() {
        if (!queueState.isProcessing) {
            console.log('⚠️ 任务队列处理器未运行');
            return;
        }

        queueState.isPaused = !queueState.isPaused;
        const status = queueState.isPaused ? '暂停' : '恢复';
        console.log(`⏸️ 任务队列处理器已${status}`);

        if (queueState.isPaused) {
            console.log('💤 处理器进入暂停状态，当前任务将继续完成...');
        } else {
            console.log('🔄 处理器恢复运行，继续处理队列...');
        }
    }

    stop() {
        if (!queueState.isProcessing) {
            console.log('⚠️ 任务队列处理器未运行');
            return;
        }

        queueState.isProcessing = false;
        queueState.isPaused = false;
        queueState.shouldStop = true;

        console.log('🛑 任务队列处理器已停止');
        this.showProcessingSummary();
    }

    addInitialTasks() {
        const initialTasks = [
            { type: TaskTypes.DATA_PROCESSING, priority: TaskPriority.HIGH, data: { records: 1000 } },
            { type: TaskTypes.EMAIL_SENDING, priority: TaskPriority.NORMAL, data: { recipients: 50 } },
            { type: TaskTypes.REPORT_GENERATION, priority: TaskPriority.LOW, data: { reportType: 'monthly' } },
            { type: TaskTypes.API_CALL, priority: TaskPriority.URGENT, data: { endpoint: '/api/sync' } },
            { type: TaskTypes.BACKUP_OPERATION, priority: TaskPriority.NORMAL, data: { size: '2GB' } }
        ];

        initialTasks.forEach(taskData => this.addTask(taskData));
        console.log(`📋 已添加 ${initialTasks.length} 个初始任务到队列`);
    }

    addTask(taskData) {
        const task = {
            id: ++queueState.taskIdCounter,
            type: taskData.type,
            priority: taskData.priority,
            data: taskData.data,
            status: 'pending',
            createdAt: new Date(),
            startedAt: null,
            completedAt: null,
            duration: null,
            error: null
        };

        // 按优先级插入队列
        this.insertTaskByPriority(task);

        console.log(`➕ 新任务已添加: #${task.id} [${task.type}] 优先级:${task.priority}`);
        return task.id;
    }

    insertTaskByPriority(newTask) {
        let inserted = false;
        for (let i = 0; i < queueState.taskQueue.length; i++) {
            if (queueState.taskQueue[i].priority < newTask.priority) {
                queueState.taskQueue.splice(i, 0, newTask);
                inserted = true;
                break;
            }
        }
        if (!inserted) {
            queueState.taskQueue.push(newTask);
        }
    }

    // 新的处理循环实现 - 使用 async/await 而不是 setInterval
    async runProcessingLoop() {
        let statusDisplayCounter = 0;

        while (queueState.isProcessing && !queueState.shouldStop) {
            const loopStart = Date.now();

            if (!queueState.isPaused && queueState.taskQueue.length > 0) {
                await this.processNextTasks();
            }

            // 显示队列状态
            statusDisplayCounter++;
            if (statusDisplayCounter % 5 === 0 && queueState.taskQueue.length > 0) {
                this.displayQueueStatus();
            }

            // 定期添加新任务
            if (statusDisplayCounter % 2 === 0 && Math.random() < 0.3) {
                this.generateRandomTask();
            }

            // 等待到下一次处理间隔
            const loopTime = Date.now() - loopStart;
            const waitTime = Math.max(0, this.processingInterval - loopTime);
            await this.sleep(waitTime);
        }

        console.log('⚙️ 处理循环已结束');
    }

    // 辅助方法: 异步等待
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async processNextTasks() {
        const availableSlots = this.maxConcurrentTasks - this.currentlyProcessing.size;

        for (let i = 0; i < availableSlots && queueState.taskQueue.length > 0; i++) {
            const task = queueState.taskQueue.shift();
            // 不等待单个任务完成，允许并发处理
            this.processTask(task);
        }
    }

    async processTask(task) {
        this.currentlyProcessing.add(task.id);
        task.status = 'processing';
        task.startedAt = new Date();

        console.log(`🔄 开始处理任务 #${task.id} [${task.type}]`);

        try {
            // 模拟任务处理时间
            const processingTime = this.getProcessingTime(task.type);

            // 使用 await 而不是 setTimeout
            await this.sleep(processingTime);
            this.completeTask(task, processingTime);

        } catch (error) {
            this.failTask(task, error);
        }
    }

    completeTask(task, processingTime) {
        task.status = 'completed';
        task.completedAt = new Date();
        task.duration = processingTime;

        this.currentlyProcessing.delete(task.id);
        queueState.completedTasks.push(task);
        queueState.totalProcessed++;

        console.log(`✅ 任务完成 #${task.id} [${task.type}] 耗时:${processingTime}ms`);

        // 模拟任务结果
        this.displayTaskResult(task);
    }

    failTask(task, error) {
        task.status = 'failed';
        task.completedAt = new Date();
        task.error = error.message;

        this.currentlyProcessing.delete(task.id);
        queueState.failedTasks.push(task);
        queueState.totalProcessed++;

        console.log(`❌ 任务失败 #${task.id} [${task.type}] 错误:${error.message}`);
    }

    getProcessingTime(taskType) {
        const baseTimes = {
            [TaskTypes.DATA_PROCESSING]: 2000,
            [TaskTypes.FILE_UPLOAD]: 3000,
            [TaskTypes.EMAIL_SENDING]: 1000,
            [TaskTypes.REPORT_GENERATION]: 4000,
            [TaskTypes.BACKUP_OPERATION]: 5000,
            [TaskTypes.API_CALL]: 1500
        };

        const baseTime = baseTimes[taskType] || 2000;
        // 添加随机变化 ±50%
        return Math.floor(baseTime * (0.5 + Math.random()));
    }

    displayTaskResult(task) {
        const results = {
            [TaskTypes.DATA_PROCESSING]: `处理了 ${task.data.records} 条记录`,
            [TaskTypes.FILE_UPLOAD]: `上传文件大小: ${Math.random() * 10 + 1}MB`,
            [TaskTypes.EMAIL_SENDING]: `发送给 ${task.data.recipients} 个收件人`,
            [TaskTypes.REPORT_GENERATION]: `生成 ${task.data.reportType} 报告`,
            [TaskTypes.BACKUP_OPERATION]: `备份数据: ${task.data.size}`,
            [TaskTypes.API_CALL]: `调用 ${task.data.endpoint} 成功`
        };

        const result = results[task.type] || '任务执行完成';
        console.log(`   📊 结果: ${result}`);
    }

    displayQueueStatus() {
        const runTime = Math.round((new Date() - queueState.startTime) / 1000);
        const status = queueState.isPaused ? '[暂停]' : '[运行]';

        console.log(`\n${status} [${runTime}s] 队列状态:`);
        console.log(`   待处理: ${queueState.taskQueue.length}`);
        console.log(`   处理中: ${this.currentlyProcessing.size}`);
        console.log(`   已完成: ${queueState.completedTasks.length}`);
        console.log(`   失败: ${queueState.failedTasks.length}`);
        console.log(`   总处理: ${queueState.totalProcessed}`);
    }

    // 生成随机任务 (替代原来的 setInterval 任务生成器)
    generateRandomTask() {
        if (queueState.isProcessing && !queueState.isPaused && Math.random() < 0.3) {
            const taskTypes = Object.values(TaskTypes);
            const priorities = Object.values(TaskPriority);

            const newTask = {
                type: taskTypes[Math.floor(Math.random() * taskTypes.length)],
                priority: priorities[Math.floor(Math.random() * priorities.length)],
                data: { generated: true, timestamp: Date.now() }
            };

            this.addTask(newTask);
        }
    }

    showProcessingSummary() {
        const duration = new Date() - queueState.startTime;

        console.log('\n📊 处理摘要:');
        console.log(`   运行时长: ${Math.round(duration / 1000)}秒`);
        console.log(`   总任务数: ${queueState.totalProcessed}`);
        console.log(`   成功完成: ${queueState.completedTasks.length}`);
        console.log(`   处理失败: ${queueState.failedTasks.length}`);
        console.log(`   剩余队列: ${queueState.taskQueue.length}`);
        console.log(`   平均处理速度: ${(queueState.totalProcessed / (duration / 1000)).toFixed(2)} 任务/秒`);
    }

    getStatus() {
        return {
            isProcessing: queueState.isProcessing,
            isPaused: queueState.isPaused,
            queueLength: queueState.taskQueue.length,
            processing: this.currentlyProcessing.size,
            completed: queueState.completedTasks.length,
            failed: queueState.failedTasks.length,
            totalProcessed: queueState.totalProcessed,
            startTime: queueState.startTime
        };
    }

    // 手动添加任务接口
    addCustomTask(type, priority = TaskPriority.NORMAL, data = {}) {
        return this.addTask({ type, priority, data });
    }
}

// 创建任务队列处理器实例
const taskProcessor = new TaskQueueProcessor();

// 演示控制命令
console.log('\n📋 可用控制命令:');
console.log('  await taskProcessor.start()  - 启动任务处理器 (异步)');
console.log('  taskProcessor.pause()        - 暂停/恢复处理器');
console.log('  taskProcessor.stop()         - 停止处理器');
console.log('  taskProcessor.addCustomTask(type, priority, data) - 添加自定义任务');
console.log('  taskProcessor.getStatus()    - 获取状态');

// 主要演示函数 - 使用 Sequential Await 模式
async function runTaskProcessorDemo() {
    console.log('\n🎬 开始任务处理器演示...');

    // 任务1: 启动处理器
    console.log('\n📋 任务1: 启动任务处理器');
    const processorPromise = taskProcessor.start();

    // 任务2: 等待5秒后添加一些自定义任务
    console.log('\n📋 任务2: 等待5秒后添加自定义任务');
    await new Promise(resolve => setTimeout(resolve, 5000));
    taskProcessor.addCustomTask(TaskTypes.API_CALL, TaskPriority.URGENT, { endpoint: '/api/urgent' });
    taskProcessor.addCustomTask(TaskTypes.REPORT_GENERATION, TaskPriority.HIGH, { reportType: 'critical' });

    // 任务3: 等待3秒后暂停处理器
    console.log('\n📋 任务3: 等待3秒后暂停处理器');
    await new Promise(resolve => setTimeout(resolve, 3000));
    taskProcessor.pause();

    // 任务4: 等待2秒后恢复处理器
    console.log('\n📋 任务4: 等待2秒后恢复处理器');
    await new Promise(resolve => setTimeout(resolve, 2000));
    taskProcessor.pause();

    // 任务5: 等待8秒后停止处理器
    console.log('\n📋 任务5: 等待8秒后停止处理器');
    await new Promise(resolve => setTimeout(resolve, 8000));
    taskProcessor.stop();

    // 等待处理循环完全结束
    await processorPromise;

    console.log('\n✅ 任务处理器演示完成，所有进程已正确终止');
}

// 注意: 这个脚本使用 Sequential Await 模式
console.log('\n⚠️ 注意: 此脚本使用 Sequential Await 模式');
console.log('   当函数完成时，所有相关进程将自动终止');

// 导出控制接口
if (typeof window !== 'undefined') {
    window.taskQueueProcessor = taskProcessor;
    window.queueState = queueState;
    window.TaskTypes = TaskTypes;
    window.TaskPriority = TaskPriority;
    window.runTaskProcessorDemo = runTaskProcessorDemo;
}

// 启动演示
console.log('\n🚀 启动任务处理器演示...');
await runTaskProcessorDemo().catch(error => {
    console.error('❌ 任务处理器演示出错:', error);
});
