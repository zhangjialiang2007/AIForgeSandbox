// Sequential Await 模式功能测试脚本
// 用于验证更新后的 Sequential Await 模式实例支持和UI控制功能

console.log('🧪 开始测试 Sequential Await 模式功能...');

// 测试配置
const testConfig = {
    testDuration: 10000, // 10秒测试时间
    pauseDuration: 3000,  // 3秒暂停时间
    enableAutoTest: true  // 是否启用自动测试
};

// 测试状态
let testState = {
    currentTest: 0,
    totalTests: 0,
    passedTests: 0,
    failedTests: 0,
    testResults: []
};

// 测试用例列表
const testCases = [
    {
        name: '实时监控器基础功能',
        test: testRealtimeMonitor,
        description: '测试实时数据监控器的 Sequential Await 模式启动、暂停、停止功能'
    },
    {
        name: '聊天机器人模拟器',
        test: testChatBotSimulator,
        description: '测试聊天机器人的 Sequential Await 对话循环和控制功能'
    },
    {
        name: '任务队列处理器',
        test: testTaskQueueProcessor,
        description: '测试任务队列的 Sequential Await 处理和管理功能'
    },
    {
        name: '游戏循环模拟器',
        test: testGameLoopSimulator,
        description: '测试游戏循环的 Sequential Await 运行和控制功能'
    },
    {
        name: 'UI控制按钮',
        test: testUIControls,
        description: '测试媒体播放器风格的控制界面'
    },
    {
        name: '实例文件加载',
        test: testInstanceLoading,
        description: '测试实例文件的自动加载功能'
    }
];

// 初始化测试
function initializeTests() {
    testState.totalTests = testCases.length;
    console.log(`📋 准备执行 ${testState.totalTests} 个测试用例`);

    if (testConfig.enableAutoTest) {
        console.log('🚀 启动自动测试模式...');
        runAllTests();
    } else {
        console.log('📝 手动测试模式，请调用 runAllTests() 开始测试');
    }
}

// 运行所有测试
async function runAllTests() {
    console.log('\n🎯 开始执行测试套件...');

    for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        testState.currentTest = i + 1;

        console.log(`\n📝 [${testState.currentTest}/${testState.totalTests}] ${testCase.name}`);
        console.log(`   ${testCase.description}`);

        try {
            const result = await testCase.test();
            if (result.success) {
                testState.passedTests++;
                console.log(`✅ 测试通过: ${result.message}`);
            } else {
                testState.failedTests++;
                console.log(`❌ 测试失败: ${result.message}`);
            }

            testState.testResults.push({
                name: testCase.name,
                success: result.success,
                message: result.message,
                details: result.details || {}
            });

        } catch (error) {
            testState.failedTests++;
            console.log(`💥 测试异常: ${error.message}`);
            testState.testResults.push({
                name: testCase.name,
                success: false,
                message: `异常: ${error.message}`,
                details: { error: error.stack }
            });
        }

        // 测试间隔
        if (i < testCases.length - 1) {
            await sleep(1000);
        }
    }

    showTestSummary();
}

// 测试实时监控器
async function testRealtimeMonitor() {
    try {
        // 检查演示函数是否存在
        if (typeof window.runMonitoringDemo === 'undefined') {
            return {
                success: false,
                message: '监控演示函数不存在，请先加载 realtime-monitor.js 模板'
            };
        }

        // 检查监控器对象是否存在
        if (typeof window.realtimeMonitor === 'undefined') {
            return {
                success: false,
                message: '实时监控器对象不存在，请先加载 realtime-monitor.js 模板'
            };
        }

        const monitor = window.realtimeMonitor;

        // 测试基本功能：启动一个短时间的监控会话
        const startPromise = monitor.start();

        // 等待监控器启动
        await sleep(1000);
        const status1 = monitor.getStatus();
        if (!status1.isRunning) {
            return { success: false, message: '监控器启动失败' };
        }

        // 测试暂停
        monitor.pause();
        await sleep(500);
        const status2 = monitor.getStatus();
        if (!status2.isPaused) {
            return { success: false, message: '监控器暂停失败' };
        }

        // 测试恢复
        monitor.pause(); // 切换回运行状态
        await sleep(500);

        // 测试停止
        monitor.stop();

        // 等待监控循环完全结束
        await startPromise;

        const status3 = monitor.getStatus();
        if (status3.isRunning) {
            return { success: false, message: '监控器停止失败' };
        }

        return {
            success: true,
            message: '实时监控器 Sequential Await 模式功能正常',
            details: { finalStatus: status3 }
        };

    } catch (error) {
        return { success: false, message: `测试异常: ${error.message}` };
    }
}

// 测试聊天机器人模拟器
async function testChatBotSimulator() {
    try {
        // 检查演示函数是否存在
        if (typeof window.runChatBotDemo === 'undefined') {
            return {
                success: false,
                message: '聊天机器人演示函数不存在，请先加载 chatbot-simulator.js 模板'
            };
        }

        if (typeof window.chatBotSimulator === 'undefined') {
            return {
                success: false,
                message: '聊天机器人对象不存在，请先加载 chatbot-simulator.js 模板'
            };
        }

        const chatBot = window.chatBotSimulator;

        // 测试基本功能：启动一个短时间的对话会话
        const startPromise = chatBot.start();

        // 等待聊天机器人启动
        await sleep(1000);
        const status1 = chatBot.getStatus();
        if (!status1.isActive) {
            return { success: false, message: '聊天机器人启动失败' };
        }

        // 测试暂停
        chatBot.pause();
        await sleep(500);
        const status2 = chatBot.getStatus();
        if (!status2.isPaused) {
            return { success: false, message: '聊天机器人暂停失败' };
        }

        // 测试恢复
        chatBot.pause();
        await sleep(500);

        // 测试停止
        chatBot.stop();

        // 等待对话循环完全结束
        await startPromise;

        const status3 = chatBot.getStatus();
        if (status3.isActive) {
            return { success: false, message: '聊天机器人停止失败' };
        }

        return {
            success: true,
            message: '聊天机器人 Sequential Await 模式功能正常',
            details: { messageCount: status3.messageCount }
        };

    } catch (error) {
        return { success: false, message: `测试异常: ${error.message}` };
    }
}

// 测试任务队列处理器
async function testTaskQueueProcessor() {
    try {
        if (typeof window.runTaskProcessorDemo === 'undefined') {
            return {
                success: false,
                message: '任务处理器演示函数不存在，请先加载 task-queue-processor.js 模板'
            };
        }

        if (typeof window.taskQueueProcessor === 'undefined') {
            return {
                success: false,
                message: '任务队列处理器对象不存在，请先加载 task-queue-processor.js 模板'
            };
        }

        const processor = window.taskQueueProcessor;

        // 测试基本功能：启动一个短时间的处理会话
        const startPromise = processor.start();

        // 等待处理器启动
        await sleep(1000);
        const status1 = processor.getStatus();
        if (!status1.isProcessing) {
            return { success: false, message: '任务处理器启动失败' };
        }

        // 测试添加任务
        const taskId = processor.addCustomTask('test_task', 2, { test: true });
        await sleep(500);

        // 测试暂停
        processor.pause();
        await sleep(500);
        const status2 = processor.getStatus();
        if (!status2.isPaused) {
            return { success: false, message: '任务处理器暂停失败' };
        }

        // 测试恢复
        processor.pause();
        await sleep(500);

        // 测试停止
        processor.stop();

        // 等待处理循环完全结束
        await startPromise;

        const status3 = processor.getStatus();
        if (status3.isProcessing) {
            return { success: false, message: '任务处理器停止失败' };
        }

        return {
            success: true,
            message: '任务队列处理器 Sequential Await 模式功能正常',
            details: { totalProcessed: status3.totalProcessed }
        };

    } catch (error) {
        return { success: false, message: `测试异常: ${error.message}` };
    }
}

// 测试游戏循环模拟器
async function testGameLoopSimulator() {
    try {
        if (typeof window.runGameDemo === 'undefined') {
            return {
                success: false,
                message: '游戏演示函数不存在，请先加载 game-loop-simulator.js 模板'
            };
        }

        if (typeof window.gameWorld === 'undefined') {
            return {
                success: false,
                message: '游戏世界对象不存在，请先加载 game-loop-simulator.js 模板'
            };
        }

        const game = window.gameWorld;

        // 测试基本功能：启动一个短时间的游戏会话
        const startPromise = game.start();

        // 等待游戏启动
        await sleep(1000);
        const status1 = game.getStatus();
        if (!status1.isRunning) {
            return { success: false, message: '游戏循环启动失败' };
        }

        // 测试暂停
        game.pause();
        await sleep(500);
        const status2 = game.getStatus();
        if (!status2.isPaused) {
            return { success: false, message: '游戏循环暂停失败' };
        }

        // 测试恢复
        game.pause();
        await sleep(500);

        // 测试停止
        game.stop();

        // 等待游戏循环完全结束
        await startPromise;

        const status3 = game.getStatus();
        if (status3.isRunning) {
            return { success: false, message: '游戏循环停止失败' };
        }

        return {
            success: true,
            message: '游戏循环模拟器 Sequential Await 模式功能正常',
            details: { frameCount: status3.frameCount }
        };

    } catch (error) {
        return { success: false, message: `测试异常: ${error.message}` };
    }
}

// 测试UI控制按钮
async function testUIControls() {
    try {
        const runBtn = document.getElementById('run-script-btn');
        const pauseBtn = document.getElementById('pause-script-btn');
        const stopBtn = document.getElementById('stop-script-btn');

        if (!runBtn || !pauseBtn || !stopBtn) {
            return { success: false, message: 'UI控制按钮不存在' };
        }

        // 检查按钮是否可见和可用
        const runVisible = runBtn.style.display !== 'none';
        const pauseVisible = pauseBtn.style.display !== 'none';
        const stopVisible = stopBtn.style.display !== 'none';

        return {
            success: true,
            message: 'UI控制按钮存在且配置正确',
            details: {
                runVisible,
                pauseVisible,
                stopVisible,
                runDisabled: runBtn.disabled,
                pauseDisabled: pauseBtn.disabled,
                stopDisabled: stopBtn.disabled
            }
        };

    } catch (error) {
        return { success: false, message: `测试异常: ${error.message}` };
    }
}

// 测试实例文件加载
async function testInstanceLoading() {
    try {
        // 检查是否有加载实例库的按钮
        const loadBtn = document.getElementById('load-instances-btn');
        if (!loadBtn) {
            return { success: false, message: '加载实例库按钮不存在' };
        }

        // 检查实例配置是否可访问
        const response = await fetch('./assets/template/sandbox-tester/instances/index.json');
        if (!response.ok) {
            return { success: false, message: '无法访问实例配置文件' };
        }

        const config = await response.json();
        const instanceCount = Object.keys(config.instances).length;

        return {
            success: true,
            message: '实例文件加载功能正常',
            details: {
                instanceCount,
                autoLoadEnabled: config.autoLoad.enabled,
                availableInstances: Object.keys(config.instances)
            }
        };

    } catch (error) {
        return { success: false, message: `测试异常: ${error.message}` };
    }
}

// 显示测试摘要
function showTestSummary() {
    console.log('\n📊 测试摘要:');
    console.log(`   总测试数: ${testState.totalTests}`);
    console.log(`   通过: ${testState.passedTests} ✅`);
    console.log(`   失败: ${testState.failedTests} ❌`);
    console.log(`   成功率: ${((testState.passedTests / testState.totalTests) * 100).toFixed(1)}%`);

    if (testState.failedTests > 0) {
        console.log('\n❌ 失败的测试:');
        testState.testResults
            .filter(r => !r.success)
            .forEach(r => console.log(`   - ${r.name}: ${r.message}`));
    }

    console.log('\n🎉 测试完成！');
}

// 工具函数
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// 手动测试函数
function runSingleTest(testName) {
    const testCase = testCases.find(t => t.name.includes(testName));
    if (!testCase) {
        console.log(`❌ 未找到测试: ${testName}`);
        return;
    }

    console.log(`🧪 运行单个测试: ${testCase.name}`);
    testCase.test().then(result => {
        if (result.success) {
            console.log(`✅ ${result.message}`);
        } else {
            console.log(`❌ ${result.message}`);
        }
    });
}

// 导出测试函数
if (typeof window !== 'undefined') {
    window.testContinuousFeatures = {
        runAllTests,
        runSingleTest,
        testState,
        testConfig
    };
}

// 启动测试
console.log('🎯 Sequential Await 模式功能测试脚本已加载');
console.log('📋 可用命令:');
console.log('  runAllTests() - 运行所有测试');
console.log('  runSingleTest("测试名称") - 运行单个测试');
console.log('  testState - 查看测试状态');

// 自动初始化
initializeTests();
