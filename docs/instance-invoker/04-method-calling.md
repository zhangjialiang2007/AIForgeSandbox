# 方法调用与参数处理

InstanceInvoker 提供了灵活而强大的方法调用机制，支持多种参数格式和调用模式。

## 🎯 核心调用方法

InstanceInvoker 提供了两个版本的方法调用：

### callMethod 方法签名（同步版本）

```typescript
callMethod(
  methodName: string, 
  parameters: string | object, 
  options?: CallMethodOptions
): MethodCallResult
```

### callMethodAsync 方法签名（异步版本）

```typescript
callMethodAsync(
  methodName: string, 
  parameters: string | object, 
  options?: CallMethodOptions
): Promise<MethodCallResult>
```

### 基本调用示例

```javascript
// 同步调用 - JSON 字符串格式
const result1 = wrapper.callMethod('createUser', '{"name": "Alice", "email": "alice@example.com"}');

// 同步调用 - JavaScript 对象格式
const result2 = wrapper.callMethod('createUser', {
  name: 'Bob',
  email: 'bob@example.com'
});

// 异步调用 - JSON 字符串格式
const result3 = await wrapper.callMethodAsync('createUser', '{"name": "Charlie", "email": "charlie@example.com"}');

// 异步调用 - JavaScript 对象格式
const result4 = await wrapper.callMethodAsync('createUser', {
  name: 'David',
  email: 'david@example.com'
});

// 检查调用结果
if (result1.success) {
  console.log('同步调用成功:', result1.value);
} else {
  console.error('同步调用失败:', result1.error);
}

if (result3.success) {
  console.log('异步调用成功:', result3.value);
} else {
  console.error('异步调用失败:', result3.error);
}
```

## 📋 方法定义模式

InstanceInvoker 支持两种方法定义模式，会自动检测并适配相应的调用方式：

### 1. 包装器参数模式 (Wrapper Pattern)

方法接受一个包含所有参数的对象：

```javascript
class UserService {
  /**
   * 创建用户（包装器模式）
   * @param {string} name - 用户名
   * @param {string} email - 邮箱
   * @returns {Object} 用户对象
   */
  createUser(params) {
    const { name, email } = params;
    return { id: Date.now(), name, email };
  }
}
```

### 2. 直接参数模式 (Direct Parameter Pattern)

方法直接接受参数值：

```javascript
class UserService {
  /**
   * 获取用户（直接参数模式）
   * @param {string} id - 用户ID
   * @returns {Object} 用户对象
   * @direct-params
   */
  getUser(id) {
    return this.users.get(id);
  }
}
```

## 🔄 单参数方法增强支持

### 功能特性

- **自动检测单参数方法**：根据 JSDoc 定义自动识别只有一个参数的方法
- **智能方法签名检测**：自动识别包装器模式和直接参数模式
- **双格式支持**：同时支持传统的 JSON 对象格式和直接值格式

### 自动检测机制

InstanceInvoker 使用以下策略自动检测方法的参数模式：

1. **函数参数数量分析**：检查方法的 `function.length` 属性
2. **源码模式识别**：分析函数源码中的解构赋值模式
3. **参数名约定**：检查参数名是否为 `params`（通常表示包装器模式）
4. **JSDoc 参数数量**：结合 JSDoc 中定义的参数数量进行判断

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

## 🔧 调用选项 (CallMethodOptions)

### 可用选项

```typescript
interface CallMethodOptions {
  enableInputConversion?: boolean;   // 是否启用输入转换
  enableOutputConversion?: boolean;  // 是否启用输出转换
  enableValidation?: boolean;        // 是否启用参数验证
}
```

### 使用示例

```javascript
// 禁用参数验证
const result1 = wrapper.callMethod('createUser', params, {
  enableValidation: false
});

// 控制类型转换
const result2 = wrapper.callMethod('processData', params, {
  enableInputConversion: true,
  enableOutputConversion: false
});

// 组合多个选项
const result3 = wrapper.callMethod('criticalOperation', params, {
  enableValidation: true,
  enableInputConversion: true,
  enableOutputConversion: true
});
```

## 🛡️ 参数验证

### 验证类型

1. **类型检查**：验证参数类型是否符合 JSDoc 定义
2. **必需参数检查**：确保所有必需参数都已提供
3. **枚举值验证**：检查枚举类型的值是否有效
4. **格式验证**：验证特定格式（如邮箱、URL等）

### 验证示例

```javascript
// JSDoc 定义
/**
 * 创建用户
 * @param {string} name - 用户名，长度2-50字符
 * @param {string} email - 邮箱地址
 * @param {number} [age=18] - 年龄，范围18-120
 * @param {'male'|'female'|'other'} [gender] - 性别
 * @returns {Object} 用户对象
 */
createUser(params) { }

// 有效调用
const validResult = wrapper.callMethod('createUser', {
  name: 'Alice',
  email: 'alice@example.com',
  age: 25,
  gender: 'female'
});

// 无效调用 - 缺少必需参数
const invalidResult1 = wrapper.callMethod('createUser', {
  name: 'Bob'
  // 缺少 email
});
console.log(invalidResult1.error); // "Parameter validation failed: email is required"

// 无效调用 - 类型错误
const invalidResult2 = wrapper.callMethod('createUser', {
  name: 'Charlie',
  email: 'charlie@example.com',
  age: 'twenty-five'  // 应该是数字
});
console.log(invalidResult2.error); // "Parameter validation failed: age must be a number"

// 无效调用 - 枚举值错误
const invalidResult3 = wrapper.callMethod('createUser', {
  name: 'David',
  email: 'david@example.com',
  gender: 'unknown'  // 不在枚举值中
});
console.log(invalidResult3.error); // "Parameter validation failed: gender must be one of: male, female, other"
```

## 🔄 同步与异步方法调用

### 方法类型检测

InstanceInvoker 会自动检测方法的类型（同步或异步），并提供相应的调用方式：

- **同步方法**: 使用 `callMethod()` 进行同步调用
- **异步方法**: 使用 `callMethodAsync()` 进行异步调用

### 调用方式选择

```javascript
// 对于同步方法，使用 callMethod
const syncResult = wrapper.callMethod('calculateSum', { a: 5, b: 3 });

// 对于异步方法，使用 callMethodAsync
const asyncResult = await wrapper.callMethodAsync('fetchData', { url: 'https://api.example.com' });

// 如果方法标记为 @async，必须使用 callMethodAsync
const emailResult = await wrapper.callMethodAsync('sendEmail', {
  to: 'user@example.com',
  subject: 'Welcome'
});
```

### 错误处理差异

```javascript
// 同步方法调用 - 立即返回结果
const result = wrapper.callMethod('processData', params);
if (!result.success) {
  console.error('同步调用失败:', result.error);
}

// 异步方法调用 - 返回 Promise
try {
  const result = await wrapper.callMethodAsync('processData', params);
  if (!result.success) {
    console.error('异步调用失败:', result.error);
  }
} catch (error) {
  console.error('异步调用异常:', error);
}
```

## 🔄 异步方法处理

### 异步方法标记

```javascript
/**
 * 发送邮件
 * @param {string} to - 收件人
 * @param {string} subject - 主题
 * @param {string} body - 邮件内容
 * @returns {Promise<Object>} 发送结果
 * @async
 */
async sendEmail(params) {
  const { to, subject, body } = params;
  
  // 模拟异步邮件发送
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  return {
    success: true,
    messageId: `msg_${Date.now()}`,
    sentAt: new Date().toISOString()
  };
}
```

### 异步调用处理

```javascript
// 异步方法调用
const emailResult = await wrapper.callMethodAsync('sendEmail', {
  to: 'user@example.com',
  subject: 'Welcome',
  body: 'Welcome to our service!'
});

if (emailResult.success) {
  console.log('邮件发送成功:', emailResult.result);
} else {
  console.error('邮件发送失败:', emailResult.error);
}
```

## 🚨 错误处理

### 错误类型

1. **方法不存在**：调用了未定义的方法
2. **参数验证失败**：参数不符合 JSDoc 定义
3. **类实例未设置**：忘记调用 `setInstance()`
4. **方法调用超时**：方法执行时间超过设置的超时时间
5. **运行时错误**：方法执行过程中抛出的异常

### 错误处理示例

```javascript
async function safeMethodCall(wrapper, methodName, params) {
  try {
    const result = wrapper.callMethod(methodName, params);
    
    if (result.success) {
      return result.value;
    } else {
      // 处理业务逻辑错误
      console.error(`方法 ${methodName} 调用失败:`, result.error);
      
      if (result.error.includes('validation')) {
        throw new Error('参数验证失败，请检查输入参数');
      } else {
        throw new Error('操作失败，请联系技术支持');
      }
    }
  } catch (error) {
    // 处理系统级错误
    console.error(`系统错误:`, error);
    throw error;
  }
}

// 使用示例
try {
  const user = await safeMethodCall(wrapper, 'createUser', {
    name: 'Alice',
    email: 'alice@example.com'
  });
  console.log('用户创建成功:', user);
} catch (error) {
  console.error('用户创建失败:', error.message);
}
```

## 📊 返回值格式

### MethodCallResult 接口

```typescript
interface MethodCallResult {
  success: boolean;    // 调用是否成功
  result?: any;        // 成功时的返回值
  error?: string;      // 失败时的错误信息
}
```

### 成功返回示例

```javascript
{
  success: true,
  result: {
    id: '12345',
    name: 'Alice',
    email: 'alice@example.com',
    createdAt: '2025-08-11T10:30:00Z'
  }
}
```

### 失败返回示例

```javascript
{
  success: false,
  error: "Parameter validation failed: email is required"
}
```

## 🔗 相关文档

- **[JSDoc 解析](./03-jsdoc-parsing.md)** - 了解参数定义规则
- **[类型转换器](./07-type-converters.md)** - 参数类型转换
- **[配置选项](./09-configuration.md)** - 调用相关配置
- **[故障排除](./12-troubleshooting.md)** - 调用问题排查

---

**下一步**: 学习 **[标签筛选系统](./05-tag-filtering.md)** 来组织和筛选方法。
