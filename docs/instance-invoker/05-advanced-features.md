# 高级特性

InstanceInvoker 提供了多种高级特性，包括标签筛选系统、单参数方法增强和双向类型转换器，让您能够构建更灵活、更强大的动态调用系统。

## 🏷️ 标签筛选系统

### 标签系统概述

标签系统是 InstanceInvoker 的核心特性之一，用于方法的分类和筛选。

#### 标签特性

- **大小写不敏感**：`@API` 和 `@api` 被视为相同标签
- **支持连字符**：`@user-management`、`@COMPLEX-API-ENDPOINT`
- **自定义标签**：可以定义任意标签名称
- **多标签支持**：一个方法可以有多个标签
- **标签继承**：支持标签的层次结构

#### 标签语法

```javascript
/**
 * 用户登录方法
 * @param {string} username - 用户名
 * @param {string} password - 密码
 * @returns {Promise<Object>} 登录结果
 * @public          // 公开方法
 * @auth            // 认证相关
 * @user-management // 用户管理
 * @api             // API 方法
 * @async           // 异步方法
 */
login(params) { }
```

### 常用标签约定

#### 访问级别标签

```javascript
/**
 * @public     - 公开方法，所有用户可访问
 * @private    - 私有方法，内部使用
 * @internal   - 内部方法，系统内部调用
 * @admin      - 管理员方法，需要管理员权限
 * @protected  - 受保护方法，需要特定权限
 */
```

#### 功能分类标签

```javascript
/**
 * @user-management  - 用户管理相关
 * @order-management - 订单管理相关
 * @payment         - 支付相关
 * @notification    - 通知相关
 * @reporting       - 报表相关
 * @analytics       - 分析相关
 */
```

#### 技术特性标签

```javascript
/**
 * @async      - 异步方法
 * @sync       - 同步方法
 * @cacheable  - 可缓存方法
 * @rate-limit - 需要限流的方法
 * @audit-log  - 需要审计日志的方法
 * @deprecated - 已废弃方法
 */
```

### 标签筛选使用

```javascript
// 获取所有公开的用户管理方法
const methods = wrapper.getMethodsInfo(['public', 'user-management']);

// 获取所有异步方法
const asyncMethods = wrapper.getMethodsInfo(['async']);

// 获取管理员方法
const adminMethods = wrapper.getMethodsInfo(['admin']);

// 获取特定功能的方法
const paymentMethods = wrapper.getMethodsInfo(['payment']);

// 组合筛选
const publicApiMethods = wrapper.getMethodsInfo(['public', 'api']);
```

### 动态标签筛选

```javascript
// 根据用户权限动态筛选方法
function getAvailableMethods(userRole) {
  const baseTags = ['public'];
  
  if (userRole === 'admin') {
    baseTags.push('admin');
  }
  
  if (userRole === 'user') {
    baseTags.push('user-management');
  }
  
  return wrapper.getMethodsInfo(baseTags);
}

// 根据环境筛选方法
function getEnvironmentMethods(environment) {
  const tags = ['public'];
  
  if (environment === 'development') {
    tags.push('debug', 'test');
  }
  
  return wrapper.getMethodsInfo(tags);
}
```

## 🎯 单参数方法增强

### 功能概述

单参数方法增强功能使 LLM 调用更加灵活和用户友好，支持直接值输入和智能参数处理。

#### 核心特性

- **自动检测单参数方法**：根据 JSDoc 定义自动识别只有一个参数的方法
- **智能方法签名检测**：自动识别包装器模式和直接参数模式的方法定义
- **双格式支持**：同时支持传统的 JSON 对象格式和直接值格式
- **类型安全**：保持完整的参数验证和类型转换功能

#### 支持的调用格式

```javascript
// 1. 直接值格式（推荐，更简洁）
wrapper.callMethod('setColor', '"#ff0000"');
wrapper.callMethod('setAge', '25');
wrapper.callMethod('setActive', 'true');

// 2. JSON 对象格式（传统格式）
wrapper.callMethod('setColor', '{"color": "#ff0000"}');
wrapper.callMethod('setAge', '{"age": 25}');
wrapper.callMethod('setActive', '{"active": true}');
```

### 自动检测机制

#### 检测策略

InstanceInvoker 使用多种策略自动检测方法的参数模式：

1. **JSDoc 参数数量分析**：检查 `@param` 标签的数量
2. **函数参数数量检查**：分析方法的 `function.length` 属性
3. **源码模式识别**：分析函数源码中的解构赋值模式
4. **参数名约定检查**：检查参数名是否为 `params`（包装器模式的常见约定）

#### 检测示例

```javascript
// 单参数方法 - 自动检测为支持直接值输入
/**
 * 设置实体颜色
 * @param {string} color - 颜色值
 * @returns {Object} 操作结果
 */
setEntityColor(params) {
  const { color } = params;
  return { success: true, color };
}

// 多参数方法 - 只支持 JSON 对象格式
/**
 * 创建用户
 * @param {string} name - 用户名
 * @param {string} email - 邮箱
 * @returns {Object} 用户对象
 */
createUser(params) {
  const { name, email } = params;
  return { id: Date.now(), name, email };
}
```

### 单参数方法调用示例

```javascript
// 包装器模式单参数方法
/**
 * 设置实体颜色
 * @param {string} color - 颜色值
 * @returns {Object} 操作结果
 */
setEntityColor(params) {
  const { color } = params;
  return { success: true, message: `Color set to ${color}` };
}

// 调用方式1：直接值（推荐）
const result1 = wrapper.callMethod('setEntityColor', '"#ff0000"');
const result2 = wrapper.callMethod('setEntityColor', 'red');

// 调用方式2：JSON 对象格式
const result3 = wrapper.callMethod('setEntityColor', '{"color": "#ff0000"}');
```

### 不同数据类型支持

```javascript
// 字符串参数
wrapper.callMethod('setName', '"Alice"');
wrapper.callMethod('setName', 'Bob');

// 数字参数
wrapper.callMethod('setAge', '25');
wrapper.callMethod('setAge', '30');

// 布尔参数
wrapper.callMethod('setActive', 'true');
wrapper.callMethod('setActive', 'false');

// 复杂对象参数
wrapper.callMethod('setConfig', '{"theme": "dark", "language": "zh-CN"}');
```

## 🔄 双向类型转换器

### 转换器概述

类型转换器允许您在 LLM 友好的简单类型和复杂业务对象之间进行智能转换。

#### 核心概念

类型转换器允许您：
- **输入转换**：将 LLM 提供的简单数据转换为复杂的业务对象
- **输出转换**：将复杂的业务对象转换为 LLM 友好的简单格式
- **类型检查**：验证对象是否符合预期类型
- **数组处理**：处理对象数组的转换

#### 转换器接口

```typescript
interface TypeConverterRegistration {
  originalType: string;                    // 原始类型名称
  inputConverter?: (value: any, paramName: string, paramType: string) => any;
  outputConverter?: (value: any) => any;
  typeChecker?: (value: any, paramName: string, paramType: string) => boolean;
  isArrayChecker?: (value: any) => boolean;
}
```

### 基本转换器示例

#### 1. 简单对象转换

```javascript
// 用户对象转换器
wrapper.registerTypeConverter({
  originalType: 'User',
  inputConverter: (userData) => {
    // 将简单数据转换为 User 对象
    return new User({
      id: userData.id,
      name: userData.name,
      email: userData.email,
      createdAt: userData.createdAt ? new Date(userData.createdAt) : new Date()
    });
  },
  outputConverter: (user) => {
    // 将 User 对象转换为简单数据
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      isActive: user.isActive
    };
  },
  typeChecker: (value) => {
    // 检查是否为 User 对象
    return value instanceof User;
  }
});
```

#### 2. 数组转换器

```javascript
// 用户数组转换器
wrapper.registerTypeConverter({
  originalType: 'User[]',
  inputConverter: (userDataArray) => {
    // 将简单数据数组转换为 User 对象数组
    return userDataArray.map(userData => new User(userData));
  },
  outputConverter: (users) => {
    // 将 User 对象数组转换为简单数据数组
    return users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email
    }));
  },
  isArrayChecker: (value) => {
    // 检查是否为数组
    return Array.isArray(value);
  }
});
```

#### 3. 复杂对象转换

```javascript
// 订单对象转换器
wrapper.registerTypeConverter({
  originalType: 'Order',
  inputConverter: (orderData) => {
    return new Order({
      id: orderData.id,
      customer: new Customer(orderData.customer),
      items: orderData.items.map(item => new OrderItem(item)),
      total: new Money(orderData.total),
      status: OrderStatus.fromString(orderData.status),
      createdAt: new Date(orderData.createdAt)
    });
  },
  outputConverter: (order) => {
    return {
      id: order.id,
      customer: {
        id: order.customer.id,
        name: order.customer.name,
        email: order.customer.email
      },
      items: order.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price.toNumber()
      })),
      total: order.total.toNumber(),
      status: order.status.toString(),
      createdAt: order.createdAt.toISOString()
    };
  }
});
```

### 高级转换器特性

#### 1. 条件转换器

```javascript
// 根据参数类型动态选择转换器
wrapper.registerTypeConverter({
  originalType: 'FlexibleData',
  inputConverter: (value, paramName, paramType) => {
    if (typeof value === 'string') {
      return JSON.parse(value);
    } else if (Array.isArray(value)) {
      return value.map(item => processItem(item));
    } else {
      return new FlexibleData(value);
    }
  },
  typeChecker: (value) => {
    return value instanceof FlexibleData || 
           typeof value === 'object' || 
           Array.isArray(value);
  }
});
```

#### 2. 链式转换器

```javascript
// 注册多个相关转换器
const converters = [
  {
    originalType: 'RawUser',
    inputConverter: (data) => new RawUser(data),
    outputConverter: (user) => user.toJSON()
  },
  {
    originalType: 'ValidatedUser',
    inputConverter: (data) => {
      const rawUser = new RawUser(data);
      return rawUser.validate() ? new ValidatedUser(rawUser) : null;
    },
    outputConverter: (user) => user.toSafeJSON()
  }
];

wrapper.registerTypeConverters(converters);
```

#### 3. 错误处理转换器

```javascript
wrapper.registerTypeConverter({
  originalType: 'SafeData',
  inputConverter: (value) => {
    try {
      return new SafeData(value);
    } catch (error) {
      console.warn('转换失败，使用默认值:', error);
      return new SafeData({});
    }
  },
  outputConverter: (data) => {
    try {
      return data.toJSON();
    } catch (error) {
      console.warn('输出转换失败:', error);
      return { error: '转换失败' };
    }
  }
});
```

### 转换器管理

#### 批量注册

```javascript
const typeConverters = [
  {
    originalType: 'User',
    inputConverter: (data) => new User(data),
    outputConverter: (user) => user.toJSON()
  },
  {
    originalType: 'Product',
    inputConverter: (data) => new Product(data),
    outputConverter: (product) => product.toJSON()
  },
  {
    originalType: 'Order',
    inputConverter: (data) => new Order(data),
    outputConverter: (order) => order.toJSON()
  }
];

wrapper.registerTypeConverters(typeConverters);
```

#### 转换器查询和管理

```javascript
// 获取特定转换器
const userConverter = wrapper.getTypeConverter('User');

// 获取所有转换器
const allConverters = wrapper.getAllTypeConverters();

// 移除转换器
const removed = wrapper.removeTypeConverter('User');

// 清空所有转换器
wrapper.clearTypeConverters();
```

### 转换器最佳实践

#### 1. 性能优化

```javascript
// 使用缓存避免重复转换
const conversionCache = new Map();

wrapper.registerTypeConverter({
  originalType: 'ExpensiveObject',
  inputConverter: (data) => {
    const cacheKey = JSON.stringify(data);
    if (conversionCache.has(cacheKey)) {
      return conversionCache.get(cacheKey);
    }
    
    const result = new ExpensiveObject(data);
    conversionCache.set(cacheKey, result);
    return result;
  }
});
```

#### 2. 类型安全

```javascript
// 严格的类型检查
wrapper.registerTypeConverter({
  originalType: 'StrictUser',
  inputConverter: (data) => {
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid user data');
    }
    
    if (!data.id || !data.name || !data.email) {
      throw new Error('Missing required user fields');
    }
    
    return new StrictUser(data);
  },
  typeChecker: (value) => {
    return value instanceof StrictUser && 
           value.isValid();
  }
});
```

#### 3. 错误恢复

```javascript
// 优雅的错误处理
wrapper.registerTypeConverter({
  originalType: 'ResilientData',
  inputConverter: (data) => {
    try {
      return new ResilientData(data);
    } catch (error) {
      // 记录错误但继续执行
      console.warn('数据转换失败，使用默认值:', error);
      return new ResilientData({});
    }
  }
});
```

## 🔗 相关文档

- **[JSDoc 解析与 Schema 转换](./03-jsdoc-and-schema.md)** - 了解 JSDoc 解析规则
- **[方法调用与参数处理](./04-method-calling.md)** - 了解方法调用机制
- **[配置与性能优化](./06-configuration-and-performance.md)** - 性能优化建议
- **[API 参考手册](./07-api-reference.md)** - 完整的 API 参考

---

**下一步**: 学习 **[配置与性能优化](./06-configuration-and-performance.md)** 来优化您的应用性能。
