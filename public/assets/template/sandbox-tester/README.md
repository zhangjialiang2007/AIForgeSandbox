# 沙箱测试器模板库 v2.0

这个目录包含了用于沙箱测试器的各种预设脚本模板，包括基础模板和全新的持续运行模板。

## 📁 目录结构

```
sandbox-tester/
├── index.json                    # 模板索引文件
├── README.md                     # 说明文档
├── basic.js                      # 基础功能测试
├── variables.js                  # 变量和函数测试
├── errors.js                     # 错误处理测试
├── async.js                      # 异步操作测试
├── data.js                       # 数据处理测试
├── performance.js                # 性能测试
├── realtime-monitor.js           # 🆕 实时数据监控
├── chatbot-simulator.js          # 🆕 聊天机器人模拟器
├── task-queue-processor.js       # 🆕 任务队列处理器
├── game-loop-simulator.js        # 🆕 游戏循环模拟器
├── test-continuous-features.js   # 🆕 功能测试脚本
└── instances/                    # 🆕 实例文件目录
    ├── index.json                # 实例配置文件
    ├── realtime-data-processor.js # 实时数据处理器
    └── task-analytics.js         # 任务分析器
```

## 🚀 模板分类

### 基础模板
- **basic.js** - 基础功能测试
- **variables.js** - 变量和函数测试
- **errors.js** - 错误处理测试
- **async.js** - 异步操作测试
- **data.js** - 数据处理测试
- **performance.js** - 性能和实例测试

### 🆕 持续运行模板
- **realtime-monitor.js** 🔄 - 实时数据监控系统
- **chatbot-simulator.js** 🤖 - 聊天机器人模拟器
- **task-queue-processor.js** ⚙️ - 任务队列处理器
- **game-loop-simulator.js** 🎮 - 游戏循环模拟器

### 🧪 测试模板
- **test-continuous-features.js** - 持续运行功能测试脚本

## ✨ 新功能特性

### 🎮 媒体播放器风格的控制界面
- **运行按钮** (▶️): 启动脚本执行
- **暂停按钮** (⏸️): 暂停持续运行的脚本
- **停止按钮** (⏹️): 完全停止脚本执行
- **状态指示器**: 显示当前执行状态和进度

### 🔄 持续运行实例支持
持续运行模板具有以下特性：
- **自动检测**: 系统自动识别包含持续运行代码的脚本
- **生命周期管理**: 支持启动、暂停、恢复、停止操作
- **状态监控**: 实时显示运行状态和统计信息
- **优雅停止**: 确保资源正确清理

### 📦 Instance 文件处理
- **自动加载**: 选择模板时自动加载相关的实例文件
- **实例库**: 提供预定义的实例类供模板使用
- **手动加载**: 支持手动选择和加载实例库中的实例
- **智能集成**: 自动生成实例注册代码和使用示例

## 📖 使用指南

### 基础使用
1. 在沙箱测试器中选择预设脚本
2. 点击"运行"按钮执行
3. 查看输出结果和性能指标

### 持续运行模板使用
1. 选择持续运行模板（带有 🔄 🤖 ⚙️ 🎮 图标）
2. 点击"运行"按钮启动
3. 使用"暂停"按钮临时停止（可恢复）
4. 使用"停止"按钮完全终止

### 实例文件使用
1. 选择支持实例的模板时，相关实例会自动加载
2. 点击"加载实例库"按钮手动选择实例
3. 实例会自动注册到沙箱环境中
4. 在主脚本中可直接调用实例方法

## 🔍 持续运行模板详解

### 实时数据监控 (`realtime-monitor.js`)
```javascript
// 控制方法
monitor.start()    // 启动监控
monitor.pause()    // 暂停/恢复
monitor.stop()     // 停止监控
monitor.getStatus() // 获取状态
```
- **功能**: 模拟实时数据流监控
- **特性**: 数据生成、趋势分析、异常检测
- **配套实例**: RealtimeDataProcessor

### 聊天机器人模拟器 (`chatbot-simulator.js`)
```javascript
// 控制方法
chatBot.start()           // 启动机器人
chatBot.pause()           // 暂停/恢复
chatBot.stop()            // 停止机器人
chatBot.sendMessage("hi") // 发送消息
```
- **功能**: 模拟智能对话系统
- **特性**: 自动回复、对话历史、个性化响应

### 任务队列处理器 (`task-queue-processor.js`)
```javascript
// 控制方法
taskProcessor.start()                    // 启动处理器
taskProcessor.pause()                    // 暂停/恢复
taskProcessor.stop()                     // 停止处理器
taskProcessor.addCustomTask(type, priority, data) // 添加任务
```
- **功能**: 模拟任务队列处理系统
- **特性**: 优先级队列、并发控制、性能统计
- **配套实例**: TaskAnalytics

### 游戏循环模拟器 (`game-loop-simulator.js`)
```javascript
// 控制方法
gameWorld.start()    // 开始游戏
gameWorld.pause()    // 暂停/恢复
gameWorld.stop()     // 停止游戏
gameWorld.getStatus() // 获取状态
```
- **功能**: 模拟简单的游戏循环
- **特性**: 实体管理、碰撞检测、游戏逻辑

## 🧩 Instance 文件说明

### 实时数据处理器 (`instances/realtime-data-processor.js`)
- **类名**: RealtimeDataProcessor
- **功能**: 数据平滑、异常检测、统计分析
- **主要方法**:
  - `processDataPoint(dataPoint)` - 处理数据点
  - `getStatistics()` - 获取统计信息
  - `reset()` - 重置状态

### 任务分析器 (`instances/task-analytics.js`)
- **类名**: TaskAnalytics
- **功能**: 性能分析、趋势分析、建议生成
- **主要方法**:
  - `analyzeTask(taskResult)` - 分析任务结果
  - `getDetailedReport()` - 获取详细报告
  - `reset()` - 重置状态

## ⚙️ 技术实现

### 持续运行检测
系统通过以下模式自动检测持续运行脚本：
```javascript
- setInterval()
- setTimeout()
- while(true)
- for(;;)
- requestAnimationFrame()
- .start() 方法调用
```

### 控制机制
- **沙箱级别**: 调用 `sandbox.stop()` 和 `sandbox.pause()`
- **对象级别**: 调用全局对象的控制方法
- **状态同步**: UI状态与执行状态实时同步

### 实例管理
- **自动注册**: 实例自动注册到沙箱环境
- **类型安全**: 使用 JSDoc 提供类型信息
- **生命周期**: 完整的创建、使用、销毁流程

## 🛠️ 自定义开发

### 创建持续运行模板
```javascript
// 1. 实现控制接口
const myController = {
    start() { /* 启动逻辑 */ },
    pause() { /* 暂停逻辑 */ },
    stop() { /* 停止逻辑 */ },
    getStatus() { /* 状态信息 */ }
};

// 2. 导出到全局
window.myController = myController;

// 3. 在 index.json 中配置模板信息
```

### 创建实例文件
```javascript
class MyInstance {
    constructor(config) {
        this.config = config;
        this.name = 'MyInstance';
    }

    // 实现业务方法
    async processData(input) {
        // 处理逻辑
        return { processed: true, input };
    }

    getStatus() {
        return {
            name: this.name,
            isActive: true,
            config: this.config
        };
    }

    // 静态方法：提供JSDoc描述
    static getJSDocDescription() {
        return `/**
         * 处理数据
         * @param {*} input - 输入数据
         * @returns {Promise<Object>} 处理结果
         */
        processData(params) { }`;
    }
}

// 导出类定义
window.MyInstance = MyInstance;
```

## 📋 测试功能

使用 `test-continuous-features.js` 可以全面测试新功能：

```javascript
// 运行所有测试
runAllTests()

// 运行单个测试
runSingleTest("实时监控器")

// 查看测试状态
testState
```

测试覆盖：
- ✅ 实时监控器基础功能
- ✅ 聊天机器人模拟器
- ✅ 任务队列处理器
- ✅ 游戏循环模拟器
- ✅ UI控制按钮
- ✅ 实例文件加载

## 📚 版本历史

### v2.0.0 (2024-08-22)
- ✨ 新增持续运行模板支持
- 🎮 实现媒体播放器风格控制界面
- 📦 添加实例文件自动加载功能
- ⏸️ 支持暂停和停止控制
- 🆕 新增4个持续运行模板
- 🧩 新增2个配套实例类
- 🧪 添加功能测试脚本

### v1.0.0
- 🎯 初始版本
- 📝 基础模板功能

## 🤝 贡献指南

欢迎贡献新的模板和实例！请确保：
1. 遵循现有的代码风格
2. 提供完整的JSDoc注释
3. 在 `index.json` 中添加配置
4. 更新README文档
5. 添加相应的测试用例

## 📞 支持

如有问题或建议，请通过以下方式联系：
- 创建 Issue
- 提交 Pull Request
- 查看文档和示例代码

---

🎉 **享受编码的乐趣！** 这些模板将帮助您更好地理解和使用项目中的沙箱系统。
- **难度**: 初级
- **内容**: 基本数据类型、运算、字符串和数组操作
- **适用于**: JavaScript 入门学习

### 2. 变量和函数测试 (variables.js)
- **难度**: 中级
- **内容**: 变量声明、作用域、函数定义、闭包、解构赋值
- **适用于**: 深入理解 JavaScript 语法

### 3. 错误处理测试 (errors.js)
- **难度**: 中级
- **内容**: try-catch、自定义错误、异步错误处理
- **适用于**: 学习错误处理和调试技巧

### 4. 异步操作测试 (async.js)
- **难度**: 高级
- **内容**: Promise、async/await、并发控制
- **适用于**: 掌握异步编程模式

### 5. 数据处理测试 (data.js)
- **难度**: 中级
- **内容**: 数组方法、对象处理、Set/Map
- **适用于**: 数据操作和转换

### 6. 性能测试 (performance.js)
- **难度**: 高级
- **内容**: 计算密集任务、性能监控、内存使用
- **适用于**: 性能优化和分析

## 🧩 实例系统

沙箱测试器支持用户创建自定义实例，所有实例都是动态创建的，没有预设实例。

### 实例特性
- **用户创建**: 所有实例都由用户通过界面创建
- **动态管理**: 支持创建、编辑、删除实例
- **标签页编辑**: 每个实例在独立的标签页中编辑
- **实时同步**: 实例列表与标签页实时同步

## 📖 使用方法

### 在沙箱测试器中使用

1. **加载预设脚本**:
   - 在下拉菜单中选择预设脚本
   - 脚本会自动加载到编辑器中

2. **创建自定义实例**:
   - 点击"添加实例"按钮
   - 输入实例名称，系统会生成模板代码
   - 实例会自动添加到实例列表中

3. **管理实例**:
   - 在实例列表中点击"编辑"切换到实例标签页
   - 点击"删除"可以删除实例和对应的标签页

### 直接使用文件

```javascript
// 加载预设脚本
fetch('./assets/template/sandbox-tester/basic.js')
  .then(response => response.text())
  .then(code => {
    // 在沙箱中执行代码
    sandbox.executeCode(code);
  });

// 创建自定义实例
const instanceCode = `
class MyInstance {
  constructor(config = {}) {
    this.config = config;
    this.name = 'MyInstance';
  }

  process(input) {
    return { processed: true, input };
  }
}
`;

// 在沙箱中执行实例代码
sandbox.executeCode(instanceCode);
```

## 🔧 自定义模板

### 添加新的预设脚本

1. 在当前目录创建新的 `.js` 文件
2. 更新 `index.json` 文件，添加新脚本的信息
3. 在沙箱测试器的下拉菜单中添加选项

### 自定义实例模板

所有实例都是用户创建的，系统会自动生成基础模板：

1. 点击"添加实例"按钮
2. 输入实例名称
3. 系统自动生成包含标准方法的实例模板
4. 在生成的代码基础上进行自定义开发

## 📝 模板规范

### 预设脚本规范

- 使用清晰的注释说明每个测试部分
- 包含 `console.log` 输出来显示测试结果
- 使用表情符号增强可读性
- 包含错误处理示例

### 实例模板规范

- 实现标准构造函数：`constructor(config = {})`
- 包含 `name` 属性标识实例类型
- 实现 `getStatus()` 方法返回实例状态
- 使用 JSDoc 注释说明方法用途
- 支持全局注册和模块导出

## 🎯 最佳实践

1. **代码组织**: 将相关功能分组，使用清晰的注释分隔
2. **错误处理**: 在所有示例中包含适当的错误处理
3. **性能考虑**: 在性能测试中包含时间测量和资源监控
4. **用户友好**: 使用有意义的输出消息和进度指示
5. **可扩展性**: 设计实例时考虑未来的功能扩展

## 📊 统计信息

- **预设脚本**: 6 个
- **实例系统**: 用户动态创建
- **覆盖主题**: 基础语法、异步编程、数据处理、性能优化、错误处理
- **难度级别**: 初级到高级
- **总代码行数**: 约 1200+ 行

这些模板为学习和测试 JavaScript 功能提供了全面的基础，可以根据需要进行扩展和自定义。
