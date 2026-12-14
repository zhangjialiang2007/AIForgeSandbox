// 实时数据监控模板 - 使用 Sequential Await 模式
// 这个模板演示了如何创建长时间运行的监控任务，使用 await 模式确保正确的生命周期管理

console.log('🔄 启动实时数据监控系统...');

// 全局状态管理
let monitoringState = {
    isRunning: false,
    isPaused: false,
    startTime: null,
    dataPoints: [],
    updateCount: 0,
    shouldStop: false // 用于控制监控循环的停止
};

// 实时数据生成器
class RealTimeDataGenerator {
    constructor() {
        this.baseValue = 100;
        this.trend = 0.1;
        this.volatility = 5;
    }

    generateDataPoint() {
        // 模拟真实数据: 基础值 + 趋势 + 随机波动
        const randomFactor = (Math.random() - 0.5) * this.volatility;
        const trendFactor = this.trend * monitoringState.updateCount;
        this.baseValue = Math.max(0, this.baseValue + trendFactor + randomFactor);

        return {
            timestamp: new Date().toISOString(),
            value: parseFloat(this.baseValue.toFixed(2)),
            trend: trendFactor > 0 ? '📈' : '📉',
            volatility: Math.abs(randomFactor).toFixed(2)
        };
    }
}

// 数据监控器
class DataMonitor {
    constructor() {
        this.generator = new RealTimeDataGenerator();
        this.subscribers = [];
    }

    subscribe(callback) {
        this.subscribers.push(callback);
    }

    notify(data) {
        this.subscribers.forEach(callback => callback(data));
    }

    async start() {
        if (monitoringState.isRunning) {
            console.log('⚠️ 监控系统已在运行中');
            return;
        }

        monitoringState.isRunning = true;
        monitoringState.isPaused = false;
        monitoringState.shouldStop = false;
        monitoringState.startTime = new Date();
        monitoringState.updateCount = 0;

        console.log('🚀 数据监控已启动');

        // 启动监控循环 (使用 await 模式)
        await this.runMonitoringLoop();
    }

    pause() {
        if (!monitoringState.isRunning) {
            console.log('⚠️ 监控系统未运行');
            return;
        }

        monitoringState.isPaused = !monitoringState.isPaused;
        const status = monitoringState.isPaused ? '暂停' : '恢复';
        console.log(`⏸️ 监控系统已${status}`);
    }

    stop() {
        if (!monitoringState.isRunning) {
            console.log('⚠️ 监控系统未运行');
            return;
        }

        monitoringState.isRunning = false;
        monitoringState.isPaused = false;
        monitoringState.shouldStop = true;

        const duration = new Date() - monitoringState.startTime;
        console.log(`🛑 监控系统已停止，运行时长: ${Math.round(duration / 1000)}秒`);
        console.log(`📊 总共收集了 ${monitoringState.updateCount} 个数据点`);

        this.showSummary();
    }

    // 新的监控循环实现 - 使用 async/await 而不是 setInterval
    async runMonitoringLoop() {
        const updateInterval = 1000; // 每秒更新一次

        while (monitoringState.isRunning && !monitoringState.shouldStop) {
            const updateStart = Date.now();

            if (!monitoringState.isPaused) {
                const dataPoint = this.generator.generateDataPoint();
                monitoringState.dataPoints.push(dataPoint);
                monitoringState.updateCount++;

                // 保持最近100个数据点
                if (monitoringState.dataPoints.length > 100) {
                    monitoringState.dataPoints.shift();
                }

                this.notify(dataPoint);
                this.displayUpdate(dataPoint);
            }

            // 等待到下一次更新时间
            const updateTime = Date.now() - updateStart;
            const waitTime = Math.max(0, updateInterval - updateTime);
            await this.sleep(waitTime);
        }

        console.log('监控循环已结束');
    }

    // 辅助方法: 异步等待
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    displayUpdate(dataPoint) {
        const runTime = Math.round((new Date() - monitoringState.startTime) / 1000);
        const status = monitoringState.isPaused ? '[暂停]' : '[运行]';

        console.log(`${status} [${runTime}s] 数据更新 #${monitoringState.updateCount}: 
            值: ${dataPoint.value} ${dataPoint.trend}
            波动: ±${dataPoint.volatility}
            时间: ${dataPoint.timestamp.split('T')[1].split('.')[0]}`);
    }

    showSummary() {
        if (monitoringState.dataPoints.length === 0) {
            console.log('📊 暂无数据');
            return;
        }

        const values = monitoringState.dataPoints.map(d => d.value);
        const min = Math.min(...values);
        const max = Math.max(...values);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;

        console.log('\n📈 数据监控摘要:');
        console.log(`   最小值: ${min.toFixed(2)}`);
        console.log(`   最大值: ${max.toFixed(2)}`);
        console.log(`   平均值: ${avg.toFixed(2)}`);
        console.log(`   数据点: ${monitoringState.dataPoints.length}`);
        console.log(`   最新值: ${values[values.length - 1].toFixed(2)}`);
    }

    getStatus() {
        return {
            isRunning: monitoringState.isRunning,
            isPaused: monitoringState.isPaused,
            updateCount: monitoringState.updateCount,
            dataPointsCount: monitoringState.dataPoints.length,
            startTime: monitoringState.startTime,
            currentValue: monitoringState.dataPoints.length > 0 ?
                monitoringState.dataPoints[monitoringState.dataPoints.length - 1].value : null
        };
    }
}

// 创建监控实例
const monitor = new DataMonitor();

// 添加数据订阅者
monitor.subscribe((dataPoint) => {
    // 可以在这里添加自定义的数据处理逻辑
    if (monitoringState.updateCount % 10 === 0) {
        console.log(`🔔 里程碑: 已收集 ${monitoringState.updateCount} 个数据点`);
    }
});

// 演示控制命令
console.log('\n📋 可用控制命令:');
console.log('  await monitor.start()  - 启动监控 (异步)');
console.log('  monitor.pause()        - 暂停/恢复监控');
console.log('  monitor.stop()         - 停止监控');
console.log('  monitor.getStatus()    - 获取状态');

// 主要演示函数 - 使用 Sequential Await 模式
async function runMonitoringDemo() {
    console.log('\n🎬 开始监控演示...');

    // 任务1: 启动监控
    console.log('\n📋 任务1: 启动监控系统');
    const monitorPromise = monitor.start();

    // 任务2: 等待3秒后暂停监控
    console.log('\n📋 任务2: 等待3秒后暂停监控');
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('\n🎭 演示暂停功能:');
    monitor.pause();

    // 任务3: 等待2秒后恢复监控
    console.log('\n📋 任务3: 等待2秒后恢复监控');
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log('\n🎭 演示恢复功能:');
    monitor.pause();

    // 任务4: 等待5秒后停止监控
    console.log('\n📋 任务4: 等待5秒后停止监控');
    await new Promise(resolve => setTimeout(resolve, 5000));
    monitor.stop();

    // 等待监控循环完全结束
    await monitorPromise;

    console.log('\n✅ 监控演示完成，所有进程已正确终止');
}

// 注意: 这个脚本使用 Sequential Await 模式
console.log('\n⚠️ 注意: 此脚本使用 Sequential Await 模式');
console.log('   当函数完成时，所有相关进程将自动终止');

// 导出控制接口供外部使用
if (typeof window !== 'undefined') {
    window.realtimeMonitor = monitor;
    window.monitoringState = monitoringState;
    window.runMonitoringDemo = runMonitoringDemo;
}

// 启动演示
console.log('\n🚀 启动监控演示...');
await runMonitoringDemo().catch(error => {
    console.error('❌ 监控演示出错:', error);
});
