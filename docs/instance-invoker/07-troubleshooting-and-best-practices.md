# 故障排除与最佳实践

本指南提供了使用 InstanceInvoker 时的故障排除方法和最佳实践，帮助您构建高质量、高性能的应用。

## 🚨 常见错误类型

### 1. 方法不存在错误

**错误信息**: `Method 'methodName' not found`

**原因**:
- 方法名拼写错误
- 方法未在 JSDoc 中定义
- 标签筛选导致方法被过滤

**解决方案**:
```javascript
// 检查方法是否存在
if (wrapper.hasMethod('createUser')) {
  console.log('方法存在');
} else {
  console.log('方法不存在');
}

// 查看所有可用方法
const allMethods = wrapper.getMethodNames();
console.log('可用方法:', allMethods);

// 检查特定标签的方法
const publicMethods = wrapper.getMethodNames(['public']);
console.log('公开方法:', publicMethods);
```

### 2. 类实例未设置错误

**错误信息**: `Class instance not set`

**原因**:
- 忘记调用 `setInstance()` 方法
- 传入的实例为 null 或 undefined

**解决方案**:
```javascript
// 确保设置了有效的类实例
const instance = new MyBusinessClass();
wrapper.setInstance(instance);

// 验证实例是否设置
const currentInstance = wrapper.getInstance();
if (currentInstance) {
  console.log('实例已设置');
} else {
  console.log('实例未设置');
}
```

### 3. 参数验证失败

**错误信息**: `Parameter validation failed: ...`

**原因**:
- 参数类型不匹配
- 缺少必需参数
- 参数值不符合枚举要求

**解决方案**:
```javascript
// 检查方法信息
const methodInfo = wrapper.getMethodInfo('createUser');
console.log('方法信息:', methodInfo);

// 查看参数要求
if (methodInfo) {
  const schema = JSON.parse(methodInfo.inputJsonSchema);
  console.log('必需参数:', schema.required);
  console.log('参数定义:', schema.properties);
}

// 验证参数格式
const params = { name: 'Alice', email: 'alice@example.com' };
const validationResult = wrapper.convertParameters(params, 'createUser');
if (!validationResult.success) {
  console.error('参数验证失败:', validationResult.error);
}
```

### 4. 方法执行问题

**错误信息**: `Method execution failed`

**原因**:
- 方法内部出现死循环或阻塞
- 方法执行时间过长
- 方法内部抛出异常

**解决方案**:
```javascript
// 检查方法是否为异步方法
const methodInfo = wrapper.getMethodInfo('methodName');
if (methodInfo.isAsync) {
  console.log('这是一个异步方法，可能需要更长时间');
}
```

## 🔧 调试技巧

### 1. 启用详细日志

```javascript
// 在开发环境中启用详细日志
if (process.env.NODE_ENV === 'development') {
  // 包装方法调用以获取详细信息
  const originalCallMethod = wrapper.callMethod.bind(wrapper);
  wrapper.callMethod = function(methodName, params, options) {
    console.log(`调用方法: ${methodName}`);
    console.log('参数:', params);
    console.log('选项:', options);
    
    const result = originalCallMethod(methodName, params, options);
    console.log('结果:', result);
    
    return result;
  };
}
```

### 2. 参数调试

```javascript
// 调试参数转换过程
function debugParameterConversion(wrapper, methodName, params) {
  console.log('=== 参数转换调试 ===');
  console.log('方法名:', methodName);
  console.log('原始参数:', params);
  
  // 检查方法信息
  const methodInfo = wrapper.getMethodInfo(methodName);
  if (!methodInfo) {
    console.error('方法不存在');
    return;
  }
  
  console.log('方法信息:', methodInfo);
  
  // 尝试参数转换
  const conversionResult = wrapper.convertParameters(params, methodName);
  console.log('转换结果:', conversionResult);
  
  if (!conversionResult.success) {
    console.error('参数转换失败:', conversionResult.error);
  }
}

// 使用示例
debugParameterConversion(wrapper, 'createUser', {
  name: 'Alice',
  email: 'alice@example.com'
});
```

### 3. 方法信息检查

```javascript
// 检查所有方法信息
function inspectAllMethods(wrapper) {
  console.log('=== 方法信息检查 ===');
  
  const methods = wrapper.getMethodsInfo();
  console.log(`总方法数: ${methods.length}`);
  
  methods.forEach(method => {
    console.log(`\n方法: ${method.name}`);
    console.log('描述:', method.description);
    console.log('标签:', method.tags);
    console.log('是否异步:', method.isAsync);
    
    try {
      const inputSchema = JSON.parse(method.inputJsonSchema);
      console.log('输入参数:', inputSchema.properties);
      console.log('必需参数:', inputSchema.required);
    } catch (error) {
      console.error('解析输入 Schema 失败:', error);
    }
  });
}

inspectAllMethods(wrapper);
```

## 🎯 最佳实践

### 1. 设计原则

#### 单一职责原则

每个包装的类应该有明确的职责：

```javascript
// ✅ 好的实践：职责明确
class UserService {
  createUser(params) { /* 用户创建逻辑 */ }
  updateUser(params) { /* 用户更新逻辑 */ }
  deleteUser(params) { /* 用户删除逻辑 */ }
}

class EmailService {
  sendEmail(params) { /* 邮件发送逻辑 */ }
  sendBulkEmail(params) { /* 批量邮件逻辑 */ }
}

// ❌ 避免：职责混乱
class MixedService {
  createUser(params) { /* 用户逻辑 */ }
  sendEmail(params) { /* 邮件逻辑 */ }
  processPayment(params) { /* 支付逻辑 */ }
}
```

#### 接口一致性

保持方法接口的一致性：

```javascript
// ✅ 一致的参数模式
class ConsistentService {
  /**
   * @param {string} name
   * @param {string} email
   */
  createUser(params) {
    const { name, email } = params;
  }
  
  /**
   * @param {string} id
   * @param {string} name
   */
  updateUser(params) {
    const { id, name } = params;
  }
}

// ❌ 不一致的参数模式
class InconsistentService {
  createUser(params) { /* 使用对象参数 */ }
  updateUser(id, name) { /* 使用直接参数 */ }
  deleteUser(userId) { /* 使用单参数 */ }
}
```

### 2. 错误处理

#### 统一错误处理

```javascript
class ErrorHandlingWrapper extends InstanceInvoker {
  async callMethod(methodName, params, options = {}) {
    try {
      const result = await super.callMethod(methodName, params, options);
      
      if (!result.success) {
        // 统一处理业务错误
        this.handleBusinessError(methodName, result.error);
      }
      
      return result;
    } catch (error) {
      // 统一处理系统错误
      this.handleSystemError(methodName, error);
      throw error;
    }
  }
  
  handleBusinessError(methodName, error) {
    console.error(`业务错误 [${methodName}]:`, error);
    
    // 根据错误类型进行不同处理
    if (error.includes('validation')) {
      // 参数验证错误
      this.notifyValidationError(methodName, error);
    } else if (error.includes('not found')) {
      // 资源未找到错误
      this.notifyNotFoundError(methodName, error);
    } else {
      // 其他业务错误
      this.notifyGenericError(methodName, error);
    }
  }
  
  handleSystemError(methodName, error) {
    console.error(`系统错误 [${methodName}]:`, error);
    
    // 记录系统错误
    this.logSystemError(methodName, error);
    
    // 发送告警
    this.sendAlert('System Error', { methodName, error });
  }
}
```

#### 错误恢复机制

```javascript
class ResilientWrapper extends InstanceInvoker {
  async callMethodWithRetry(methodName, params, options = {}, maxRetries = 3) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.callMethod(methodName, params, options);
        
        if (result.success) {
          return result;
        }
        
        // 检查是否可重试的错误
        if (this.isRetryableError(result.error)) {
          console.log(`重试 ${attempt}/${maxRetries}: ${result.error}`);
          await this.delay(attempt * 1000); // 指数退避
          continue;
        }
        
        return result; // 不可重试的错误直接返回
      } catch (error) {
        lastError = error;
        
        if (this.isRetryableError(error.message)) {
          console.log(`重试 ${attempt}/${maxRetries}: ${error.message}`);
          await this.delay(attempt * 1000);
          continue;
        }
        
        throw error; // 不可重试的系统错误直接抛出
      }
    }
    
    throw new Error(`方法调用失败，已重试 ${maxRetries} 次: ${lastError.message}`);
  }
  
  isRetryableError(errorMessage) {
    const retryablePatterns = [
      'timeout',
      'network error',
      'temporary failure',
      'service unavailable'
    ];
    
    return retryablePatterns.some(pattern => 
      errorMessage.toLowerCase().includes(pattern)
    );
  }
  
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### 3. 性能优化

#### 缓存策略

```javascript
class CachedWrapper extends InstanceInvoker {
  constructor(options = {}) {
    super(options);
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5分钟
  }
  
  async callMethod(methodName, params, options = {}) {
    // 检查缓存
    const cacheKey = this.generateCacheKey(methodName, params);
    const cached = this.getCachedResult(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    // 执行方法调用
    const result = await super.callMethod(methodName, params, options);
    
    // 缓存结果
    if (result.success && this.shouldCache(methodName, options)) {
      this.setCachedResult(cacheKey, result);
    }
    
    return result;
  }
  
  generateCacheKey(methodName, params) {
    return `${methodName}:${JSON.stringify(params)}`;
  }
  
  getCachedResult(cacheKey) {
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
      this.cache.delete(cacheKey);
    }
    return null;
  }
  
  setCachedResult(cacheKey, data) {
    this.cache.set(cacheKey, {
      data,
      timestamp: Date.now()
    });
  }
  
  shouldCache(methodName, options) {
    // 根据方法名和选项决定是否缓存
    const cacheableMethods = ['getUser', 'getProduct', 'getConfig'];
    return cacheableMethods.includes(methodName) && !options.skipCache;
  }
}
```

#### 批量处理

```javascript
class BatchWrapper extends InstanceInvoker {
  async batchCallMethod(calls) {
    const results = [];
    
    // 按方法名分组
    const groupedCalls = this.groupCallsByMethod(calls);
    
    for (const [methodName, methodCalls] of groupedCalls) {
      // 并行处理相同方法的调用
      const methodResults = await Promise.all(
        methodCalls.map(call => 
          this.callMethod(methodName, call.params, call.options)
        )
      );
      
      results.push(...methodResults);
    }
    
    return results;
  }
  
  groupCallsByMethod(calls) {
    const groups = new Map();
    
    calls.forEach(call => {
      if (!groups.has(call.methodName)) {
        groups.set(call.methodName, []);
      }
      groups.get(call.methodName).push(call);
    });
    
    return groups;
  }
}

// 使用示例
const batchWrapper = new BatchWrapper();
const calls = [
  { methodName: 'getUser', params: { id: 1 } },
  { methodName: 'getUser', params: { id: 2 } },
  { methodName: 'getProduct', params: { id: 1 } },
  { methodName: 'getUser', params: { id: 3 } }
];

const results = await batchWrapper.batchCallMethod(calls);
```

### 4. 配置管理

#### 环境配置

```javascript
// config/wrapper-config.js
export const wrapperConfig = {
  development: {
    enableValidation: true,
    logLevel: 'debug'
  },
  production: {
    enableValidation: true,
    logLevel: 'error'
  }
};

// 使用配置
const config = wrapperConfig[process.env.NODE_ENV] || wrapperConfig.development;
const wrapper = new InstanceInvoker(config);
```

#### 动态配置

```javascript
class DynamicConfigWrapper extends InstanceInvoker {
  constructor(options = {}) {
    super(options);
    this.configListeners = [];
  }
  
  onConfigChange(callback) {
    this.configListeners.push(callback);
  }
  
  updateConfig(newConfig) {
    const oldConfig = this.getOptions();
    this.updateOptions(newConfig);
    
    // 通知配置变更
    this.configListeners.forEach(listener => {
      listener(newConfig, oldConfig);
    });
  }
}

// 使用示例
const dynamicWrapper = new DynamicConfigWrapper();

dynamicWrapper.onConfigChange((newConfig, oldConfig) => {
  console.log('配置已更新:', { newConfig, oldConfig });
});

// 动态更新配置
dynamicWrapper.updateConfig({ enableValidation: false });
```

### 5. 监控和告警

#### 性能监控

```javascript
class MonitoredWrapper extends InstanceInvoker {
  constructor(options = {}) {
    super(options);
    this.metrics = {
      callCount: 0,
      successCount: 0,
      errorCount: 0,
      totalTime: 0,
      avgResponseTime: 0
    };
  }
  
  async callMethod(methodName, params, options = {}) {
    const startTime = performance.now();
    this.metrics.callCount++;
    
    try {
      const result = await super.callMethod(methodName, params, options);
      
      if (result.success) {
        this.metrics.successCount++;
      } else {
        this.metrics.errorCount++;
      }
      
      return result;
    } catch (error) {
      this.metrics.errorCount++;
      throw error;
    } finally {
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      this.metrics.totalTime += duration;
      this.metrics.avgResponseTime = this.metrics.totalTime / this.metrics.callCount;
      
      // 检查性能阈值
      if (duration > 1000) { // 超过1秒
        this.sendPerformanceAlert(methodName, duration);
      }
    }
  }
  
  getMetrics() {
    return { ...this.metrics };
  }
  
  sendPerformanceAlert(methodName, duration) {
    console.warn(`性能告警: 方法 ${methodName} 执行时间 ${duration.toFixed(2)}ms`);
  }
}
```

#### 错误监控

```javascript
class ErrorMonitoredWrapper extends InstanceInvoker {
  async callMethod(methodName, params, options = {}) {
    try {
      return await super.callMethod(methodName, params, options);
    } catch (error) {
      // 记录错误
      console.error(`Method ${methodName} failed:`, error);
      
      // 发送监控告警
      if (error.message.includes('execution failed')) {
        alerting.sendAlert('Method execution failed', { methodName, error });
      }
      
      // 返回友好的错误信息
      return {
        success: false,
        error: this.formatErrorMessage(error)
      };
    }
  }
  
  formatErrorMessage(error) {
    if (error.message.includes('validation')) {
      return 'Invalid parameters provided';
    }
    if (error.message.includes('execution failed')) {
      return 'Operation failed, please try again';
    }
    return 'An unexpected error occurred';
  }
}
```

## 📋 检查清单

### 开发阶段

- [ ] 使用一致的参数模式
- [ ] 实现适当的错误处理
- [ ] 添加必要的日志记录
- [ ] 编写单元测试
- [ ] 验证 JSDoc 注释的完整性

### 测试阶段

- [ ] 测试所有方法调用
- [ ] 验证错误处理逻辑
- [ ] 检查性能表现
- [ ] 测试配置选项
- [ ] 验证缓存机制

### 部署阶段

- [ ] 配置环境特定的设置
- [ ] 启用监控和告警
- [ ] 设置日志级别
- [ ] 验证错误恢复机制
- [ ] 检查资源使用情况

## 🔗 相关文档

- **[方法调用与参数处理](./04-method-calling.md)** - 了解方法调用机制
- **[高级特性](./05-advanced-features.md)** - 类型转换和标签筛选
- **[配置与性能优化](./06-configuration-and-performance.md)** - 性能优化建议
- **[API 参考手册](./07-api-reference.md)** - 完整的 API 参考

---

**下一步**: 查看 **[完整示例集合](./08-examples.md)** 了解实际应用场景。
