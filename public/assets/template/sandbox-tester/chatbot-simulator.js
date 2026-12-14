// 实时聊天机器人模拟器 - 使用 Sequential Await 模式
// 模拟一个持续响应的聊天机器人，使用 await 模式确保正确的生命周期管理

console.log('🤖 启动聊天机器人模拟器...');

// 聊天机器人状态
let botState = {
    isActive: false,
    isPaused: false,
    messageQueue: [],
    conversationHistory: [],
    botPersonality: 'friendly',
    responseDelay: 2000, // 2秒响应延迟
    shouldStop: false // 用于控制对话循环的停止
};

// 预设回复模板
const responseTemplates = {
    greetings: [
        '你好！我是AI助手，很高兴为您服务！ 😊',
        '嗨！有什么我可以帮助您的吗？ 🤔',
        '欢迎！我随时准备回答您的问题 ✨'
    ],
    questions: [
        '这是一个很有趣的问题！让我想想... 🤔',
        '根据我的理解，我认为... 💭',
        '这个问题有多个角度可以考虑 📚'
    ],
    compliments: [
        '谢谢您的夸奖！我会继续努力的 😊',
        '您太客气了！能帮到您我很开心 🌟',
        '感谢您的认可，这让我很有成就感 💪'
    ],
    farewells: [
        '再见！希望我们的对话对您有帮助 👋',
        '祝您有美好的一天！随时欢迎回来 🌈',
        '期待下次与您交流！保重 💫'
    ],
    default: [
        '我理解您的意思，让我为您详细解释一下 📝',
        '这确实是个值得深入讨论的话题 💬',
        '我会尽我所能为您提供帮助 🎯'
    ]
};

// 聊天机器人类
class ChatBotSimulator {
    constructor() {
        this.messageCounter = 0;
        this.activeConversations = new Map();
    }

    async start() {
        if (botState.isActive) {
            console.log('⚠️ 聊天机器人已在运行中');
            return;
        }

        botState.isActive = true;
        botState.isPaused = false;
        botState.shouldStop = false;
        console.log('🚀 聊天机器人已启动，等待消息...');

        // 启动对话循环 (使用 await 模式)
        await this.runConversationLoop();
    }

    pause() {
        if (!botState.isActive) {
            console.log('⚠️ 聊天机器人未运行');
            return;
        }

        botState.isPaused = !botState.isPaused;
        const status = botState.isPaused ? '暂停' : '恢复';
        console.log(`⏸️ 聊天机器人已${status}`);

        if (botState.isPaused) {
            console.log('💤 机器人进入休眠模式...');
        } else {
            console.log('🔄 机器人重新激活，继续服务...');
        }
    }

    stop() {
        if (!botState.isActive) {
            console.log('⚠️ 聊天机器人未运行');
            return;
        }

        botState.isActive = false;
        botState.isPaused = false;
        botState.shouldStop = true;

        console.log('🛑 聊天机器人已停止');
        this.showConversationSummary();
    }

    // 新的对话循环实现 - 使用 async/await 而不是 setTimeout
    async runConversationLoop() {
        // 发送欢迎消息
        const welcomeMsg = this.getRandomResponse('greetings');
        this.displayMessage('Bot', welcomeMsg);

        await this.sleep(3000); // 等待3秒

        let conversationRound = 0;
        const maxRounds = 10; // 限制对话轮数以避免无限循环

        while (botState.isActive && !botState.shouldStop && conversationRound < maxRounds) {
            if (!botState.isPaused) {
                // 模拟用户消息
                const userMessage = this.generateUserMessage();
                this.displayMessage('User', userMessage);

                // 等待响应延迟
                await this.sleep(botState.responseDelay);

                if (botState.isActive && !botState.shouldStop && !botState.isPaused) {
                    // 生成机器人回复
                    const messageType = this.analyzeMessage(userMessage);
                    const response = this.generateResponse(messageType, userMessage);
                    this.displayMessage('Bot', response);

                    conversationRound++;

                    // 等待下一轮对话
                    const waitTime = Math.random() * 3000 + 2000; // 2-5秒
                    await this.sleep(waitTime);
                }
            } else {
                // 暂停时等待短时间后重新检查
                await this.sleep(500);
            }
        }

        console.log('💬 对话循环已结束');
    }

    generateUserMessage() {
        const userMessages = [
            '你好！',
            '你能帮我解决一个问题吗？',
            '今天天气怎么样？',
            '你是如何工作的？',
            '谢谢你的帮助',
            '我有一个技术问题',
            '能推荐一些学习资源吗？',
            '再见！'
        ];

        return userMessages[Math.floor(Math.random() * userMessages.length)];
    }

    // 辅助方法: 异步等待
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    analyzeMessage(message) {
        const lowerMsg = message.toLowerCase();

        if (lowerMsg.includes('你好') || lowerMsg.includes('hi') || lowerMsg.includes('hello')) {
            return 'greetings';
        } else if (lowerMsg.includes('谢谢') || lowerMsg.includes('感谢')) {
            return 'compliments';
        } else if (lowerMsg.includes('再见') || lowerMsg.includes('bye')) {
            return 'farewells';
        } else if (lowerMsg.includes('?') || lowerMsg.includes('？') || lowerMsg.includes('怎么')) {
            return 'questions';
        } else {
            return 'default';
        }
    }

    generateResponse(messageType, originalMessage) {
        const templates = responseTemplates[messageType] || responseTemplates.default;
        let response = this.getRandomResponse(messageType);

        // 添加个性化元素
        if (messageType === 'questions') {
            response += ` 关于"${originalMessage}"这个问题，我建议您可以从多个角度来思考。`;
        }

        return response;
    }

    getRandomResponse(type) {
        const templates = responseTemplates[type] || responseTemplates.default;
        return templates[Math.floor(Math.random() * templates.length)];
    }

    displayMessage(sender, message) {
        this.messageCounter++;
        const timestamp = new Date().toLocaleTimeString();
        const icon = sender === 'Bot' ? '🤖' : '👤';

        console.log(`${icon} [${timestamp}] ${sender}: ${message}`);

        // 保存到对话历史
        botState.conversationHistory.push({
            id: this.messageCounter,
            sender,
            message,
            timestamp: new Date()
        });

        // 限制历史记录长度
        if (botState.conversationHistory.length > 50) {
            botState.conversationHistory.shift();
        }
    }

    // 活动监控已集成到对话循环中，不再需要单独的 setInterval

    showConversationSummary() {
        console.log('\n💬 对话摘要:');
        console.log(`   总消息数: ${this.messageCounter}`);
        console.log(`   对话轮次: ${Math.floor(this.messageCounter / 2)}`);
        console.log(`   历史记录: ${botState.conversationHistory.length} 条`);

        if (botState.conversationHistory.length > 0) {
            const lastMessage = botState.conversationHistory[botState.conversationHistory.length - 1];
            console.log(`   最后消息: ${lastMessage.sender} - "${lastMessage.message}"`);
        }
    }

    getStatus() {
        return {
            isActive: botState.isActive,
            isPaused: botState.isPaused,
            messageCount: this.messageCounter,
            conversationRounds: Math.floor(this.messageCounter / 2),
            historyLength: botState.conversationHistory.length,
            personality: botState.botPersonality,
            responseDelay: botState.responseDelay
        };
    }

    // 手动发送消息接口
    sendMessage(message) {
        if (!botState.isActive) {
            console.log('⚠️ 请先启动聊天机器人');
            return;
        }

        this.displayMessage('User', message);
        this.processMessage(message);
    }
}

// 创建聊天机器人实例
const chatBot = new ChatBotSimulator();

// 演示控制命令
console.log('\n📋 可用控制命令:');
console.log('  await chatBot.start()  - 启动聊天机器人 (异步)');
console.log('  chatBot.pause()        - 暂停/恢复机器人');
console.log('  chatBot.stop()         - 停止机器人');
console.log('  chatBot.sendMessage("消息") - 发送消息');
console.log('  chatBot.getStatus()    - 获取状态');

// 主要演示函数 - 使用 Sequential Await 模式
async function runChatBotDemo() {
    console.log('\n🎬 开始聊天机器人演示...');

    // 任务1: 启动聊天机器人
    console.log('\n📋 任务1: 启动聊天机器人');
    const chatPromise = chatBot.start();

    // 任务2: 等待5秒后暂停机器人
    console.log('\n📋 任务2: 等待5秒后暂停机器人');
    await new Promise(resolve => setTimeout(resolve, 5000));
    chatBot.pause();

    // 任务3: 等待2秒后恢复机器人
    console.log('\n📋 任务3: 等待2秒后恢复机器人');
    await new Promise(resolve => setTimeout(resolve, 2000));
    chatBot.pause();

    // 任务4: 等待8秒后停止机器人
    console.log('\n📋 任务4: 等待8秒后停止机器人');
    await new Promise(resolve => setTimeout(resolve, 8000));
    chatBot.stop();

    // 等待对话循环完全结束
    await chatPromise;

    console.log('\n✅ 聊天机器人演示完成，所有进程已正确终止');
}

// 注意: 这个脚本使用 Sequential Await 模式
console.log('\n⚠️ 注意: 此脚本使用 Sequential Await 模式');
console.log('   当函数完成时，所有相关进程将自动终止');

// 导出控制接口
if (typeof window !== 'undefined') {
    window.chatBotSimulator = chatBot;
    window.botState = botState;
    window.runChatBotDemo = runChatBotDemo;
}

// 启动演示
console.log('\n🚀 启动聊天机器人演示...');
await runChatBotDemo().catch(error => {
    console.error('❌ 聊天机器人演示出错:', error);
});
