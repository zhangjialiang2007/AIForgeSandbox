# 核心概念

理解 `InstanceInvoker` 的核心概念将帮助您更好地使用这个强大的工具。

## 🎯 设计理念

`InstanceInvoker` 的设计目标是在大语言模型（LLM）和业务代码之间建立一个智能的桥梁，实现：

1. **声明式接口定义** - 通过 JSDoc 注释定义方法接口
2. **动态类型转换** - 在 LLM 友好的简单类型和复杂业务对象间转换
3. **运行时验证** - 确保参数的正确性和安全性
4. **灵活的方法筛选** - 基于标签系统的方法组织

## 🏗️ 架构组件

### 1. JSDoc 解析器 (JSDoc Parser)

负责解析 JSDoc 注释，提取方法签名、参数定义、返回值类型等信息。

```javascript
/**
 * 用户登录方法
 * @param {string} username - 用户名
 * @param {string} password - 密码
 * @returns {Promise<Object>} 登录结果
 * @async
 * @public
 * @auth
 */
login(params) { }
```

解析结果包含：
- 方法名: `login`
- 描述: `用户登录方法`
- 参数: `username` (string), `password` (string)
- 返回类型: `Promise<Object>`
- 标签: `async`, `public`, `auth`

### 2. Schema 管理器 (Schema Manager)

将 JSDoc 定义转换为 JSON Schema，用于参数验证和 LLM 接口描述。

```json
{
  "type": "object",
  "properties": {
    "username": {
      "type": "string",
      "description": "用户名"
    },
    "password": {
      "type": "string",
      "description": "密码"
    }
  },
  "required": ["username", "password"]
}
```

### 3. 方法执行器 (Method Executor)

负责实际的方法调用，包括参数验证、类型转换、超时控制等。

### 4. 类型转换系统 (Type Conversion System)

处理 LLM 类型和业务对象之间的双向转换。

## 🔄 工作流程

### 1. 初始化阶段

```mermaid
graph TD
    A[创建 InstanceInvoker] --> B[设置配置选项]
    B --> C[设置业务类实例]
    C --> D[更新 JSDoc 描述]
    D --> E[解析方法信息]
    E --> F[生成 JSON Schema]
```

### 2. 方法调用阶段

```mermaid
graph TD
    A[接收方法调用请求] --> B[验证方法是否存在]
    B --> C[解析输入参数]
    C --> D[应用输入类型转换]
    D --> E[验证参数]
    E --> F[执行业务方法]
    F --> G[应用输出类型转换]
    G --> H[返回结果]
```

## 📋 方法定义模式

InstanceInvoker 支持两种方法定义模式：

### 1. 包装器参数模式 (Wrapper Pattern)

方法接受一个包含所有参数的对象：

```javascript
class UserService {
    /**
     * 创建用户（包装器模式）
     * @param {string} name - 用户名
     * @param {string} email - 邮箱
     */
    createUser(params) {
        const { name, email } = params;
        // 业务逻辑
    }
}
```

### 2. 直接参数模式 (Direct Parameter Pattern)

方法直接接受参数：

```javascript
class UserService {
    /**
     * 创建用户（直接参数模式）
     * @param {string} name - 用户名
     * @param {string} email - 邮箱
     * @direct-params
     */
    createUser(name, email) {
        // 业务逻辑
    }
}
```

InstanceInvoker 会自动检测方法模式并适配相应的调用方式。

## 🏷️ 标签系统

标签系统是 InstanceInvoker 的核心特性之一，用于方法的分类和筛选。

### 标签特性

- **大小写不敏感**: `@API` 和 `@api` 被视为相同
- **支持连字符**: `@user-management`, `@COMPLEX-API-ENDPOINT`
- **自定义标签**: 可以定义任意标签名称

### 常用标签约定

```javascript
/**
 * @public     - 公开方法
 * @private    - 私有方法
 * @internal   - 内部方法
 * @api        - API 方法
 * @async      - 异步方法
 * @deprecated - 已废弃方法
 * @admin      - 管理员方法
 * @user       - 用户方法
 * @auth       - 认证相关
 * @data       - 数据操作
 * @ui         - UI 相关
 */
```

### 标签筛选

```javascript
// 获取所有公开的用户管理方法
const methods = wrapper.getMethodsInfo(['public', 'user-management']);

// 获取所有异步方法
const asyncMethods = wrapper.getMethodsInfo(['async']);
```

## 🔧 类型系统

### 支持的基本类型

- `string` - 字符串
- `number` - 数字
- `boolean` - 布尔值
- `object` - 对象
- `array` - 数组

### 复杂类型

```javascript
/**
 * @typedef {Object} User
 * @property {string} id - 用户ID
 * @property {string} name - 用户名
 * @property {string} email - 邮箱
 * @property {UserProfile} profile - 用户档案
 */

/**
 * @typedef {Object} UserProfile
 * @property {string} avatar - 头像URL
 * @property {string[]} interests - 兴趣爱好
 */

/**
 * 更新用户信息
 * @param {User} user - 用户对象
 * @returns {Promise<User>} 更新后的用户
 */
updateUser(params) { }
```

### 可选参数和默认值

```javascript
/**
 * 创建用户
 * @param {string} name - 用户名
 * @param {string} email - 邮箱
 * @param {number} [age=18] - 年龄（可选，默认18）
 * @param {string[]} [tags=[]] - 标签（可选，默认空数组）
 */
createUser(params) { }
```

## 🛡️ 安全性考虑

### 参数验证

- **类型检查**: 确保参数类型正确
- **必需参数检查**: 验证必需参数是否提供
- **枚举值验证**: 检查枚举类型的有效性
- **格式验证**: 验证字符串格式（如邮箱、URL等）

### 错误隔离

- **方法调用异常**: 捕获并包装业务方法的异常
- **参数验证错误**: 提供详细的验证错误信息
- **超时保护**: 防止长时间运行的方法阻塞系统

## 📊 性能特性

### 缓存机制

- **Schema 缓存**: 缓存生成的 JSON Schema
- **方法信息缓存**: 缓存解析的方法信息
- **文件元数据缓存**: 缓存文件级别的元数据

### 优化策略

- **延迟解析**: 只在需要时解析 JSDoc
- **增量更新**: 只更新变化的部分
- **内存管理**: 合理管理缓存大小

## 🎯 使用场景

### 1. API 网关

```javascript
// 动态路由到不同的业务服务
const result = await wrapper.callMethod(methodName, params);
```

### 2. 微服务接口适配

```javascript
// 统一不同微服务的接口格式
wrapper.registerTypeConverter('ServiceResponse', {
    inputConverter: (data) => new ServiceResponse(data),
    outputConverter: (response) => response.toJSON()
});
```

## 🧩 类描述更新与接口验证

`updateClassDescription(jsdocContent, options?)` 用于更新 JSDoc 描述，同时可进行接口验证与标签过滤。

### 方法签名（节选）

```typescript
updateClassDescription(jsdocContent: string, options?: {
  tags?: string[];
  validateInterface?: boolean;        // 默认 true
  throwOnValidationFailure?: boolean; // 默认 true，仅在 validateInterface 为 true 时生效
}): {
  success: boolean;
  validation: { isValid: boolean; errors: any[]; missingMethods: string[]; missingProperties: string[]; availableMethods: string[]; availableProperties: string[] };
  parsedMethodsCount: number;
  error?: string;
  warnings: string[];
}
```

### 行为说明

- 当 `validateInterface: true` 且 `throwOnValidationFailure: true`（默认）时，如果当前 `instance` 未满足 JSDoc 声明的接口，将抛出 `InterfaceValidationError`。
- 将 `throwOnValidationFailure` 设置为 `false` 可避免抛出异常，错误将体现在返回的 `success=false`、`validation.errors` 与 `warnings` 中。
- `tags` 允许在解析阶段按标签过滤方法，大小写不敏感。

### 示例

```javascript
const result = wrapper.updateClassDescription(jsdocContent, {
  tags: ['public', 'user-management'],
  validateInterface: true,
  throwOnValidationFailure: false
});
if (!result.success) {
  console.warn('Interface validation failed:', result.validation.errors);
}
if (result.warnings.length > 0) {
  console.warn('Warnings:', result.warnings);
}
```

## 🔗 相关概念

- **[JSDoc 解析](./03-jsdoc-parsing.md)** - 详细的 JSDoc 解析规则
- **[类型转换器](./07-type-converters.md)** - 双向类型转换系统
- **[配置选项](./09-configuration.md)** - 详细的配置说明

---

**下一步**: 了解 **[JSDoc 解析与 Schema 转换](./03-jsdoc-parsing.md)** 的详细机制。
