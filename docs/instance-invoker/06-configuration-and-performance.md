# 配置与性能优化

本文档详细介绍 InstanceInvoker 的配置选项和性能优化策略，帮助您根据需求进行最佳配置并提升应用性能。

## 🎛️ 构造函数配置

### InstanceInvokerOptions

```typescript
interface InstanceInvokerOptions {
  enableValidation?: boolean;  // 是否启用参数验证
  /**
   * 要挂接到实例命名空间下的导出成员映射
   * key 为导出名称（例如 Weather、createWeather），value 为对应的类 / 函数 / 常量
   */
  exports?: Record<string, unknown>;
}
```

### 默认配置

```javascript
const defaultOptions = {
  enableValidation: true
};
```

## ⚙️ 配置选项详解

### 1. enableValidation - 参数验证

控制是否启用参数验证功能。

```javascript
// 启用验证（推荐用于开发环境）
const wrapper = new InstanceInvoker({
  enableValidation: true
});

// 禁用验证（可用于性能敏感的生产环境）
const wrapper = new InstanceInvoker({
  enableValidation: false
});
```

**影响范围**:
- 参数类型检查
- 必需参数验证
- 枚举值验证
- 参数格式验证

**性能影响**:
- 启用：每次方法调用都会进行参数验证，增加 ~0.1-1ms 开销
- 禁用：跳过验证，提升调用性能

### 2. exports - 模块导出挂接到实例命名空间

通过 `exports` 可以将某个模块（例如 JS 脚本文件）的导出成员挂接到实例命名空间下，配合沙箱中的实例代理，最终可以在沙箱执行代码中通过 `instanceName.ExportName` 直接访问这些导出。

```javascript
// 伪代码示例：从脚本拿到导出，再传入 InstanceInvoker
const { value: skillExports } = await ScriptUtil.executeScriptFileWithExports(
  'path/to/skill.js'
);

const weatherInvoker = new InstanceInvoker({
  exports: skillExports
});

// 之后在 ScriptSandbox 中注册实例后，即可在沙箱代码里通过：
//   weather.Weather
//   weather.createWeather()
// 等形式访问这些导出成员
```

## 🚀 性能优化指南

### 性能概览

InstanceInvoker 在设计时就考虑了性能优化，内置了多种缓存机制和优化策略。

#### 性能基准

基于实际测试的性能数据：

| 操作           | 首次执行 | 缓存命中 | 性能提升 |
| -------------- | -------- | -------- | -------- |
| JSDoc 解析     | ~2-5ms   | ~0.01ms  | 99.8%    |
| Schema 生成    | ~1-3ms   | ~0.001ms | 99.9%    |
| 文件元数据解析 | ~0.8ms   | ~0.001ms | 99.9%    |
| 方法调用       | ~0.1-1ms | ~0.05ms  | 50-90%   |

### 内置优化机制

#### 1. 多层缓存系统

##### Schema 缓存
```javascript
// Schema 生成结果会被自动缓存
const schema1 = wrapper.getMethodSchema('createUser'); // 首次生成
const schema2 = wrapper.getMethodSchema('createUser'); // 从缓存获取
```

##### 方法信息缓存
```javascript
// 方法信息解析结果会被缓存
const methods1 = wrapper.getMethodsInfo(); // 首次解析
const methods2 = wrapper.getMethodsInfo(); // 从缓存获取
```

##### 文件元数据缓存
```javascript
// 文件元数据解析结果会被缓存
const metadata1 = wrapper.getFileMetadata(); // 首次解析
const metadata2 = wrapper.getFileMetadata(); // 从缓存获取
```

#### 2. 智能缓存失效

缓存会在适当的时机自动失效：

```javascript
// 更新类描述时自动清除相关缓存
wrapper.updateClassDescription(newJsdocContent);

// 手动清除缓存
wrapper.clear();
```

#### 3. 延迟解析

JSDoc 解析只在需要时进行：

```javascript
// 只有在调用 getMethodsInfo() 时才解析 JSDoc
const methods = wrapper.getMethodsInfo(); // 触发解析

// 后续调用直接使用缓存
const sameMethods = wrapper.getMethodsInfo(); // 使用缓存
```

### 4. 标签过滤与缓存交互

在更新类描述时传入 `tags` 可在解析阶段直接过滤方法，这会减少后续 `getMethodsInfo()` 的方法集合规模，从而间接降低缓存占用与查询成本。

```javascript
// 仅解析包含 public 或 user-management 标签的方法
const updateResult = wrapper.updateClassDescription(jsdocContent, {
  tags: ['public', 'user-management'],
  validateInterface: true,
  throwOnValidationFailure: false
});

// 更新类描述会自动清空 Schema / 方法信息 / 文件元数据缓存
// 后续 getMethodsInfo()、getFileMetadata() 将基于新集合重新填充缓存
const methods = wrapper.getMethodsInfo();
```

## 🔧 运行时配置

### 动态更新配置

```javascript
// 获取当前配置
const currentOptions = wrapper.getOptions();
console.log('当前配置:', currentOptions);

// 更新配置
wrapper.updateOptions({
  enableValidation: false
});

// 单独设置验证状态
wrapper.setValidationEnabled(true);
```

### 方法级别配置

可以在调用方法时覆盖默认配置：

```javascript
// 覆盖验证设置
const result1 = wrapper.callMethod('createUser', params, {
  enableValidation: false
});

// 覆盖验证设置
const result2 = wrapper.callMethod('createUser', params, {
  enableValidation: false
});

// 同时覆盖多个设置
const result3 = wrapper.callMethod('criticalTask', params, {
  enableValidation: true,
  enableInputConversion: true,
  enableOutputConversion: false
});
```

## 🎯 环境特定配置

### 开发环境配置

```javascript
const developmentConfig = {
  enableValidation: true    // 启用验证帮助调试
};

const devWrapper = new InstanceInvoker(developmentConfig);
```

### 测试环境配置

```javascript
const testConfig = {
  enableValidation: true    // 确保测试覆盖验证逻辑
};

const testWrapper = new InstanceInvoker(testConfig);
```

### 生产环境配置

```javascript
const productionConfig = {
  enableValidation: true    // 保持验证确保数据安全
};

const prodWrapper = new InstanceInvoker(productionConfig);
```

### 高性能环境配置

```javascript
const highPerformanceConfig = {
  enableValidation: false   // 禁用验证提升性能
};

const perfWrapper = new InstanceInvoker(highPerformanceConfig);
```

## 📊 配置最佳实践

### 1. 基于环境的配置管理

```javascript
// config/wrapper-config.js
const configs = {
  development: {
    enableValidation: true
  },
  test: {
    enableValidation: true
  },
  staging: {
    enableValidation: true
  },
  production: {
    enableValidation: true
  },
  performance: {
    enableValidation: false
  }
};

export function getWrapperConfig(env = process.env.NODE_ENV) {
  return configs[env] || configs.development;
}
```

### 2. 动态配置适配

```javascript
class AdaptiveWrapper extends InstanceInvoker {
  constructor(options = {}) {
    super(options);
    this.performanceMetrics = {
      avgResponseTime: 0,
      errorRate: 0,
      callCount: 0
    };
  }
  
  adaptConfiguration() {
    const { avgResponseTime, errorRate } = this.performanceMetrics;
    
    
    // 如果错误率过高，启用更严格的验证
    if (errorRate > 0.1) {
      this.setValidationEnabled(true);
    }
  }
}
```

### 3. 配置验证

```javascript
function validateWrapperConfig(config) {
  const errors = [];
  
  if (typeof config.enableValidation !== 'boolean') {
    errors.push('enableValidation must be a boolean');
  }
  
  
  if (errors.length > 0) {
    throw new Error(`Invalid configuration: ${errors.join(', ')}`);
  }
  
  return true;
}

// 使用
const config = {
  enableValidation: true
};

validateWrapperConfig(config);
const wrapper = new InstanceInvoker(config);
```

## 🔍 性能监控

### 1. 配置信息检查

```javascript
function checkWrapperConfiguration(wrapper) {
  console.log('=== InstanceInvoker 配置信息 ===');
  
  const options = wrapper.getOptions();
  console.log('当前配置:', options);
  
  console.log('验证状态:', wrapper.isValidationEnabled() ? '启用' : '禁用');
  
  // 检查实例状态
  const instance = wrapper.getInstance();
  console.log('类实例:', instance ? '已设置' : '未设置');
  
  // 检查方法信息
  const methods = wrapper.getMethodsInfo();
  console.log('可用方法数量:', methods.length);
  
  // 检查缓存状态
  console.log('缓存状态: 已启用');
}

checkWrapperConfiguration(wrapper);
```

### 2. 配置性能测试

```javascript
async function testConfigurationPerformance() {
  const configs = [
    { enableValidation: true },
    { enableValidation: false }
  ];
  
  for (const config of configs) {
    const wrapper = new InstanceInvoker(config);
    wrapper.setInstance(new TestService());
    wrapper.updateClassDescription(testJsdoc);
    
    const startTime = performance.now();
    
    // 执行多次方法调用
    for (let i = 0; i < 1000; i++) {
      wrapper.callMethod('testMethod', { value: i });
    }
    
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    console.log(`配置 ${JSON.stringify(config)}: ${duration.toFixed(2)}ms`);
  }
}

testConfigurationPerformance();
```

## ⚡ 性能优化技巧

### 1. 合理设置配置选项

```javascript
// 根据实际需求设置合理的配置
const wrapper = new InstanceInvoker({
  enableValidation: true // 启用验证确保数据安全
});
```

### 2. 监控资源使用

定期监控内存和 CPU 使用情况，及时发现性能问题。

```javascript
// 内存使用监控
function monitorMemoryUsage() {
  if (process.memoryUsage) {
    const usage = process.memoryUsage();
    console.log('内存使用:', {
      rss: `${Math.round(usage.rss / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024)}MB`,
      heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)}MB`
    });
  }
}

// 定期检查
setInterval(monitorMemoryUsage, 30000); // 每30秒检查一次
```

### 3. 缓存管理

```javascript
// 定期清理缓存
function cleanupCache(wrapper) {
  // 检查缓存大小
  const methods = wrapper.getMethodsInfo();
  
  if (methods.length > 1000) {
    console.log('缓存过大，执行清理');
    wrapper.clear();
    // 重新初始化
    wrapper.updateClassDescription(jsdocContent);
  }
}

// 每小时清理一次
setInterval(() => cleanupCache(wrapper), 3600000);
```

### 4. 批量操作优化

```javascript
// 批量处理多个方法调用
function batchProcess(wrappers, methodName, paramsList) {
  const results = [];
  
  for (const wrapper of wrappers) {
    const result = wrapper.callMethod(methodName, paramsList.shift());
    results.push(result);
  }
  
  return results;
}

// 使用示例
const wrappers = [wrapper1, wrapper2, wrapper3];
const paramsList = [params1, params2, params3];
const results = batchProcess(wrappers, 'processData', paramsList);
```

### 5. 异步处理优化

```javascript
// 并发处理多个异步方法调用
async function concurrentAsyncCalls(wrapper, methodCalls) {
  const promises = methodCalls.map(call => 
    wrapper.callMethodAsync(call.methodName, call.params)
  );
  
  const results = await Promise.all(promises);
  return results;
}

// 使用示例
const methodCalls = [
  { methodName: 'fetchUser', params: { id: 1 } },
  { methodName: 'fetchUser', params: { id: 2 } },
  { methodName: 'fetchUser', params: { id: 3 } }
];

const results = await concurrentAsyncCalls(wrapper, methodCalls);
```

## 📋 配置检查清单

### 部署前检查

- [ ] 确认 `enableValidation` 设置符合环境要求
- [ ] 测试配置在目标环境中的性能表现
- [ ] 确认配置管理机制正常工作
- [ ] 验证配置更新不会影响现有功能

### 性能优化检查

- [ ] 生产环境是否需要禁用验证
- [ ] 缓存策略是否合理
- [ ] 内存使用是否在合理范围内
- [ ] 方法调用性能是否满足要求

### 监控检查

- [ ] 配置了性能监控
- [ ] 设置了内存使用告警
- [ ] 定期检查缓存状态
- [ ] 监控错误率和响应时间

## 🔗 相关文档

- **[方法调用与参数处理](./04-method-calling.md)** - 了解方法调用机制
- **[高级特性](./05-advanced-features.md)** - 类型转换和标签筛选
- **[API 参考手册](./07-api-reference.md)** - 完整的 API 参考
- **[故障排除与最佳实践](./07-troubleshooting-and-best-practices.md)** - 问题排查和最佳实践

---

**下一步**: 查看 **[API 参考手册](./07-api-reference.md)** 获取完整的 API 方法参考。
