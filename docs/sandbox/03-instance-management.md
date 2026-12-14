# 实例管理

本文档详细介绍如何在 `ScriptSandbox` 中管理 `InstanceInvoker` 实例，包括注册、使用、配置和最佳实践。

## 🎯 实例管理概述

### 什么是实例管理

实例管理是沙箱系统的核心功能之一，它允许您将 `InstanceInvoker` 实例注册到沙箱中，然后在执行的代码中通过实例名称调用这些实例的方法。

```javascript
// 创建 InstanceInvoker 实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());

// 注册到沙箱
sandbox.registerInstance('userService', userService);

// 在代码中使用
const result = await sandbox.executeCode(`
    const user = await userService.createUser({
        name: 'Alice',
        email: 'alice@example.com'
    });
    return user;
`);
```

### 实例管理的好处

1. **代码复用**: 将业务逻辑封装在实例中，在多个代码执行中复用
2. **类型安全**: 通过 InstanceInvoker 提供类型安全的接口调用
3. **安全隔离**: 实例在沙箱环境中安全执行，不会影响外部环境
4. **动态调用**: 支持同步和异步方法调用
5. **生命周期管理**: 完整的实例注册、使用、注销生命周期

## 🔧 基本操作

### 1. 注册实例

```javascript
// 创建 InstanceInvoker 实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());

// 注册到沙箱
sandbox.registerInstance('userService', userService);

// 验证注册是否成功
if (sandbox.hasInstance('userService')) {
    console.log('userService 实例注册成功');
}
```

### 2. 批量注册实例

```javascript
// 创建多个实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());

const dataProcessor = new InstanceInvoker();
dataProcessor.setInstance(new DataProcessor());

const emailService = new InstanceInvoker();
emailService.setInstance(new EmailService());

// 批量注册
const instances = {
    userService,
    dataProcessor,
    emailService
};

Object.entries(instances).forEach(([name, invoker]) => {
    sandbox.registerInstance(name, invoker);
});

// 列出所有已注册的实例
const registeredInstances = sandbox.listRegisteredInstances();
console.log('已注册实例:', registeredInstances);
```

### 3. 获取实例

```javascript
// 获取已注册的实例
const userService = sandbox.getInstance('userService');
if (userService) {
    console.log('获取到 userService 实例');
    
    // 可以直接调用实例方法
    const result = await userService.callMethod('getUser', { id: 1 });
    console.log('用户信息:', result);
}
```

### 4. 注销实例

```javascript
// 注销单个实例
const success = sandbox.unregisterInstance('userService');
if (success) {
    console.log('userService 实例已注销');
}

// 清空所有实例
sandbox.clearAllInstances();
console.log('所有实例已清空');
```

## 🎮 实例使用

### 1. 同步方法调用

```javascript
// 注册计算器实例
const calculator = new InstanceInvoker();
calculator.setInstance(new Calculator());
sandbox.registerInstance('calculator', calculator);

// 在代码中调用同步方法
const result = await sandbox.executeCode(`
    const sum = calculator.add(10, 20);
    const product = calculator.multiply(5, 6);
    
    console.log('10 + 20 =', sum);
    console.log('5 * 6 =', product);
    
    return { sum, product };
`);
```

### 2. 异步方法调用

```javascript
// 注册用户服务实例
const userService = new InstanceInvoker();
userService.setInstance(new UserService());
sandbox.registerInstance('userService', userService);

// 在代码中调用异步方法
const result = await sandbox.executeCode(`
    // 单个异步调用
    const user = await userService.getUserById(1);
    console.log('用户信息:', user);
    
    // 多个异步调用
    const users = await Promise.all([
        userService.getUserById(1),
        userService.getUserById(2),
        userService.getUserById(3)
    ]);
    
    console.log('多个用户:', users);
    return users;
`);
```

### 3. 从 JS 脚本挂接导出到实例命名空间

如果 `InstanceInvoker` 在构造时传入了 `exports` 映射（参见 `InstanceInvokerOptions.exports`），沙箱会在创建实例代理时自动把这些导出挂接到对应实例的命名空间下。

```javascript
// 假设 skill.js 使用 ES module 语法导出了 Weather 和 createWeather：
// export class Weather { ... }
// export function createWeather() { ... }

// 运行时从脚本中提取导出映射
const { value: skillExports } = await ScriptUtil.executeScriptFileWithExports(
    'path/to/skill.js'
);

// 创建并注册带导出的 InstanceInvoker
const weatherInvoker = new InstanceInvoker({
    exports: skillExports
});
sandbox.registerInstance('weather', weatherInvoker);

// 在沙箱代码中直接使用命名空间下的导出成员
const result = await sandbox.executeCode(`
    const w = new weather.Weather();
    const data = await w.getWeather('Shanghai');

    const factory = weather.createWeather();
    const data2 = await factory.getWeather('Beijing');

    return { data, data2 };
`);
```

在沙箱中，你通过 `registerInstance` 注册的命名空间下，可以使用 JSDoc 中声明的对外方法以及通过 `exports` 映射暴露的成员。在沙箱**内**请通过「命名空间 + 方法/导出对象」调用；在沙箱**外**如需以统一入口调用，可使用 `sandbox.getInstance(name)` 拿到 `InstanceInvoker` 再调用（用法见 InstanceInvoker 文档）。

### 3. 错误处理

```javascript
const result = await sandbox.executeCode(`
    try {
        const user = await userService.getUserById(999);
        return user;
    } catch (error) {
        console.error('获取用户失败:', error);
        return null;
    }
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    console.log('执行结果:', result.value);
} else {
    console.error('执行失败:', result.error);
}
```

## 🔍 实例验证

### 1. 实例名称验证

```javascript
// 实例名称必须是合法的 JavaScript 变量名
const validNames = [
    'userService',      // ✅ 有效
    'dataProcessor',    // ✅ 有效
    'emailService',     // ✅ 有效
    'service123',       // ✅ 有效
    'my_service'        // ✅ 有效
];

const invalidNames = [
    '123service',       // ❌ 不能以数字开头
    'user-service',     // ❌ 不能包含连字符
    'user service',     // ❌ 不能包含空格
    'class',            // ❌ 不能是保留字
    'function'          // ❌ 不能是保留字
];

// 验证实例名称
invalidNames.forEach(name => {
    try {
        sandbox.registerInstance(name, someInvoker);
    } catch (error) {
        console.log(`实例名称 "${name}" 无效:`, error.message);
    }
});
```

### 2. 实例类型验证

```javascript
// 必须是 InstanceInvoker 实例
const validInvoker = new InstanceInvoker();
validInvoker.setInstance(new UserService());

const invalidObjects = [
    new UserService(),           // ❌ 不是 InstanceInvoker
    'userService',               // ❌ 字符串
    { someMethod: () => {} },    // ❌ 普通对象
    null,                        // ❌ null
    undefined                    // ❌ undefined
];

// 验证实例类型
invalidObjects.forEach(obj => {
    try {
        sandbox.registerInstance('test', obj);
    } catch (error) {
        console.log('实例类型无效:', error.message);
    }
});
```

## 🎯 高级用法

### 1. 动态实例管理

```javascript
// 动态注册实例
function registerDynamicInstance(name, serviceClass) {
    const invoker = new InstanceInvoker();
    invoker.setInstance(new serviceClass());
    sandbox.registerInstance(name, invoker);
    return invoker;
}

// 使用动态注册
const userService = registerDynamicInstance('userService', UserService);
const dataProcessor = registerDynamicInstance('dataProcessor', DataProcessor);

// 在代码中使用动态注册的实例
const result = await sandbox.executeCode(`
    const user = await userService.getUser(1);
    const processedData = await dataProcessor.process(user);
    return processedData;
`);
```

### 2. 实例配置管理

```javascript
// 带配置的实例注册
function registerConfiguredInstance(name, serviceClass, config) {
    const invoker = new InstanceInvoker();
    const service = new serviceClass(config);
    invoker.setInstance(service);
    sandbox.registerInstance(name, invoker);
    return invoker;
}

// 使用配置注册实例
const emailService = registerConfiguredInstance('emailService', EmailService, {
    smtpHost: 'smtp.example.com',
    smtpPort: 587,
    username: 'user@example.com',
    password: 'password'
});

// 在代码中使用配置的实例
const result = await sandbox.executeCode(`
    const email = await emailService.sendEmail({
        to: 'recipient@example.com',
        subject: 'Test Email',
        body: 'This is a test email'
    });
    return email;
`);
```

### 3. 实例生命周期管理

```javascript
// 实例生命周期管理器
class InstanceLifecycleManager {
    constructor(sandbox) {
        this.sandbox = sandbox;
        this.instances = new Map();
    }
    
    register(name, serviceClass, config = {}) {
        // 如果实例已存在，先注销
        if (this.instances.has(name)) {
            this.unregister(name);
        }
        
        const invoker = new InstanceInvoker();
        const service = new serviceClass(config);
        invoker.setInstance(service);
        
        this.sandbox.registerInstance(name, invoker);
        this.instances.set(name, { invoker, service, config });
        
        console.log(`实例 ${name} 已注册`);
        return invoker;
    }
    
    unregister(name) {
        if (this.instances.has(name)) {
            this.sandbox.unregisterInstance(name);
            this.instances.delete(name);
            console.log(`实例 ${name} 已注销`);
            return true;
        }
        return false;
    }
    
    getInstance(name) {
        return this.instances.get(name);
    }
    
    listInstances() {
        return Array.from(this.instances.keys());
    }
    
    clearAll() {
        this.instances.forEach((_, name) => {
            this.unregister(name);
        });
    }
}

// 使用生命周期管理器
const lifecycleManager = new InstanceLifecycleManager(sandbox);

// 注册实例
lifecycleManager.register('userService', UserService, { apiUrl: 'https://api.example.com' });
lifecycleManager.register('dataProcessor', DataProcessor, { batchSize: 100 });

// 在代码中使用
const result = await sandbox.executeCode(`
    const user = await userService.getUser(1);
    const processedData = await dataProcessor.process(user);
    return processedData;
`);

// 清理所有实例
lifecycleManager.clearAll();
```

## 🔧 实例配置

### 1. 实例选项配置

```javascript
// 配置实例选项
const userService = new InstanceInvoker();
userService.setInstance(new UserService());

// 设置实例选项
userService.updateOptions({
    enableValidation: true,
    timeout: 5000
});

sandbox.registerInstance('userService', userService);
```

### 2. 实例方法配置

```javascript
// 配置实例方法
const dataProcessor = new InstanceInvoker();
dataProcessor.setInstance(new DataProcessor());

// 设置方法描述
dataProcessor.updateClassDescription(`
/**
 * 处理数据
 * @param {Object} data - 要处理的数据
 * @returns {Promise<Object>} 处理结果
 * @public
 * @data-processing
 */
process(data) { }

/**
 * 验证数据
 * @param {Object} data - 要验证的数据
 * @returns {Object} 验证结果
 * @public
 * @validation
 */
validate(data) { }
`);

sandbox.registerInstance('dataProcessor', dataProcessor);
```

## 🎮 沙箱测试器集成

### 1. 在测试器中注册实例

```javascript
// 在沙箱测试器中注册实例
function registerTestInstances() {
    // 注册用户服务
    const userService = new InstanceInvoker();
    userService.setInstance(new UserService());
    sandbox.registerInstance('userService', userService);
    
    // 注册数据处理器
    const dataProcessor = new InstanceInvoker();
    dataProcessor.setInstance(new DataProcessor());
    sandbox.registerInstance('dataProcessor', dataProcessor);
    
    // 注册邮件服务
    const emailService = new InstanceInvoker();
    emailService.setInstance(new EmailService());
    sandbox.registerInstance('emailService', emailService);
    
    console.log('测试实例已注册:', sandbox.listRegisteredInstances());
}
```

### 2. 测试实例功能

```javascript
// 测试实例功能的代码
const testCode = `
    // 测试用户服务
    console.log('测试用户服务...');
    const user = await userService.getUser(1);
    console.log('用户信息:', user);
    
    // 测试数据处理器
    console.log('测试数据处理器...');
    const processedData = await dataProcessor.process(user);
    console.log('处理结果:', processedData);
    
    // 测试邮件服务
    console.log('测试邮件服务...');
    const emailResult = await emailService.sendEmail({
        to: user.email,
        subject: '测试邮件',
        body: '这是一封测试邮件'
    });
    console.log('邮件发送结果:', emailResult);
    
    return {
        user,
        processedData,
        emailResult
    };
`;

const result = await sandbox.executeCode(testCode);
```

## 🚨 错误处理

### 1. 实例注册错误

```javascript
try {
    sandbox.registerInstance('invalid-name!', someInvoker);
} catch (error) {
    console.error('实例注册失败:', error.message);
    // 输出: 实例注册失败: Invalid instance name "invalid-name!": INVALID_FORMAT
}
```

### 2. 实例调用错误

```javascript
const result = await sandbox.executeCode(`
    try {
        const user = await userService.getUser(999);
        return user;
    } catch (error) {
        console.error('获取用户失败:', error);
        return { error: error.message };
    }
`);

if (result.executionStatus === ExecutionStatus.COMPLETED) {
    const payload = result.value;
    if (payload && typeof payload === 'object' && 'error' in payload && payload.error) {
        console.log('用户不存在:', payload.error);
    } else {
        console.log('用户信息:', payload);
    }
}
```

### 3. 实例不存在错误

```javascript
const result = await sandbox.executeCode(`
    // 尝试调用不存在的实例
    const result = await nonExistentService.someMethod();
    return result;
`);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.error('执行失败:', result.error);
    // 输出: 执行失败: ReferenceError: nonExistentService is not defined
}
```

## 📚 最佳实践

### 1. 实例命名规范

```javascript
// 推荐：使用描述性的名称
const instances = {
    userService: userServiceInvoker,
    dataProcessor: dataProcessorInvoker,
    emailService: emailServiceInvoker,
    logService: logServiceInvoker
};

// 避免：使用通用名称
const badInstances = {
    service: someInvoker,
    api: anotherInvoker,
    util: yetAnotherInvoker
};
```

### 2. 实例组织

```javascript
// 推荐：按功能分组
class ServiceRegistry {
    constructor(sandbox) {
        this.sandbox = sandbox;
        this.userServices = new Map();
        this.dataServices = new Map();
        this.communicationServices = new Map();
    }
    
    registerUserService(name, service) {
        const invoker = new InstanceInvoker();
        invoker.setInstance(service);
        this.sandbox.registerInstance(name, invoker);
        this.userServices.set(name, invoker);
    }
    
    registerDataService(name, service) {
        const invoker = new InstanceInvoker();
        invoker.setInstance(service);
        this.sandbox.registerInstance(name, invoker);
        this.dataServices.set(name, invoker);
    }
    
    registerCommunicationService(name, service) {
        const invoker = new InstanceInvoker();
        invoker.setInstance(service);
        this.sandbox.registerInstance(name, invoker);
        this.communicationServices.set(name, invoker);
    }
}
```

### 3. 实例配置管理

```javascript
// 推荐：使用配置对象管理实例
const instanceConfigs = {
    userService: {
        class: UserService,
        config: { apiUrl: 'https://api.example.com' },
        options: { enableValidation: true }
    },
    dataProcessor: {
        class: DataProcessor,
        config: { batchSize: 100 },
        options: { timeout: 5000 }
    }
};

// 根据配置注册实例
Object.entries(instanceConfigs).forEach(([name, config]) => {
    const invoker = new InstanceInvoker();
    const service = new config.class(config.config);
    invoker.setInstance(service);
    invoker.updateOptions(config.options);
    sandbox.registerInstance(name, invoker);
});
```

## 📚 下一步

现在您已经了解了实例管理的基本用法，可以继续学习：

1. **[代码执行](./04-code-execution.md)** - 学习如何在沙箱中执行代码
2. **[安全特性](./05-security-features.md)** - 了解安全机制和配置
3. **[执行控制](./06-execution-control.md)** - 学习执行控制的高级功能
4. **[API 参考](./07-api-reference.md)** - 查看完整的 API 文档
