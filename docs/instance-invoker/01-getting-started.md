# 基础使用指南

本指南将帮助您快速上手 `InstanceInvoker`，了解基本的使用方法和核心概念。

## 📦 安装

```bash
npm install ai-forge-core
```

## 🚀 快速开始

### 1. 基本设置

```javascript
import { InstanceInvoker } from 'ai-forge-core';

// 创建包装器实例
const wrapper = new InstanceInvoker({
    enableValidation: true  // 启用参数验证
});
```

### 2. 准备业务类

首先，您需要一个包含业务逻辑的类：

```javascript
class UserService {
    constructor() {
        this.users = new Map();
    }

    createUser(params) {
        const { name, email, age = 18 } = params;
        const user = {
            id: Date.now().toString(),
            name,
            email,
            age,
            createdAt: new Date().toISOString()
        };
        this.users.set(user.id, user);
        return user;
    }

    getUserById(params) {
        const { id } = params;
        const user = this.users.get(id);
        if (!user) {
            throw new Error(`User with id ${id} not found`);
        }
        return user;
    }

    async sendWelcomeEmail(params) {
        const { userId } = params;
        const user = this.users.get(userId);
        if (!user) {
            throw new Error(`User with id ${userId} not found`);
        }
        
        // 模拟异步邮件发送
        await new Promise(resolve => setTimeout(resolve, 1000));
        return {
            success: true,
            message: `Welcome email sent to ${user.email}`
        };
    }
}
```

### 3. 设置类实例

```javascript
const userService = new UserService();
wrapper.setInstance(userService);
```

### 4. 定义 JSDoc 描述

```javascript
const jsdocDescription = `
/**
 * 创建新用户
 * @param {string} name - 用户名
 * @param {string} email - 邮箱地址
 * @param {number} [age=18] - 年龄（可选，默认18）
 * @returns {Object} 创建的用户对象
 * @public
 * @user-management
 */
createUser(params);

/**
 * 根据ID获取用户
 * @param {string} id - 用户ID
 * @returns {Object} 用户对象
 * @public
 * @user-management
 */
getUserById(params);

/**
 * 发送欢迎邮件
 * @param {string} userId - 用户ID
 * @returns {Promise<Object>} 发送结果
 * @async
 * @public
 * @email
 */
sendWelcomeEmail(params);
`;

// 基础用法
wrapper.updateClassDescription(jsdocDescription);

// 带 options 与返回值处理
const updateResult = wrapper.updateClassDescription(jsdocDescription, {
    tags: ['public', 'user-management'],
    validateInterface: true,
    throwOnValidationFailure: false
});
if (!updateResult.success) {
    console.warn('Interface validation errors:', updateResult.validation.errors);
}
if (updateResult.warnings.length > 0) {
    console.warn('Warnings:', updateResult.warnings);
}
```

### 5. 获取方法信息

```javascript
// 获取所有方法
const allMethods = wrapper.getMethodsInfo();
console.log('所有方法:', allMethods.map(m => m.name));

// 根据标签筛选方法
const userMethods = wrapper.getMethodsInfo(['user-management']);
console.log('用户管理方法:', userMethods.map(m => m.name));

const emailMethods = wrapper.getMethodsInfo(['email']);
console.log('邮件相关方法:', emailMethods.map(m => m.name));
```

### 6. 调用方法

```javascript
// 调用同步方法
const createResult = wrapper.callMethod('createUser', {
    name: 'Alice',
    email: 'alice@example.com',
    age: 25
});

if (createResult.success) {
    console.log('用户创建成功:', createResult.result);
    
    // 调用异步方法
    const emailResult = await wrapper.callMethodAsync('sendWelcomeEmail', {
        userId: createResult.result.id
    });
    
    if (emailResult.success) {
        console.log('邮件发送成功:', emailResult.result);
    }
}
```

## 📝 参数格式

InstanceInvoker 支持多种参数格式：

### JSON 字符串格式

```javascript
// 同步调用
const result = wrapper.callMethod('createUser', '{"name": "Bob", "email": "bob@example.com"}');

// 异步调用
const asyncResult = await wrapper.callMethodAsync('createUser', '{"name": "Bob", "email": "bob@example.com"}');
```

### JavaScript 对象格式

```javascript
// 同步调用
const result = wrapper.callMethod('createUser', {
    name: 'Bob',
    email: 'bob@example.com'
});

// 异步调用
const asyncResult = await wrapper.callMethodAsync('createUser', {
    name: 'Bob',
    email: 'bob@example.com'
});
```

### 单参数直接值格式（适用于单参数方法）

```javascript
// 如果方法只有一个参数，可以直接传值
// 同步调用
const result = wrapper.callMethod('getUserById', 'user123');

// 异步调用
const asyncResult = await wrapper.callMethodAsync('getUserById', 'user123');
```

## ⚠️ 错误处理

始终检查方法调用的返回结果：

```javascript
// 同步调用
const result = wrapper.callMethod('getUserById', { id: 'nonexistent' });

if (!result.success) {
    console.error('方法调用失败:', result.error);
    // 处理错误情况
} else {
    console.log('方法调用成功:', result.value);
    // 处理成功情况
}

// 异步调用
const asyncResult = await wrapper.callMethodAsync('getUserById', { id: 'nonexistent' });

if (!asyncResult.success) {
    console.error('异步方法调用失败:', asyncResult.error);
    // 处理错误情况
} else {
    console.log('异步方法调用成功:', asyncResult.value);
    // 处理成功情况
}
```

## 🔍 常见错误类型

- **方法不存在**: 调用了未定义的方法
- **类实例未设置**: 忘记调用 `setInstance()`
- **参数验证失败**: 传入的参数不符合 JSDoc 定义
- **方法调用超时**: 方法执行时间超过设置的超时时间
- **运行时错误**: 方法执行过程中抛出的异常

## 📋 检查清单

在开始使用前，请确保：

- [ ] 已正确安装 `ai-forge-core` 包
- [ ] 创建了 `InstanceInvoker` 实例
- [ ] 设置了业务类实例（`setInstance()`）
- [ ] 定义了完整的 JSDoc 描述（`updateClassDescription()`）
- [ ] 理解了参数格式和错误处理

## 🎯 下一步

现在您已经掌握了基础用法，可以继续学习：

- **[核心概念](./02-core-concepts.md)** - 深入理解 InstanceInvoker 的工作原理
- **[JSDoc 解析](./03-jsdoc-parsing.md)** - 了解 JSDoc 解析的详细规则
- **[方法调用](./04-method-calling.md)** - 掌握更高级的方法调用技巧

---

**提示**: 建议在开发环境中启用 `enableValidation: true` 来帮助发现参数问题，在生产环境中可以根据性能需求进行调整。
