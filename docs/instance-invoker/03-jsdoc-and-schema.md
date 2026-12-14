# JSDoc 解析与 Schema 转换

InstanceInvoker 的核心功能之一是解析 JSDoc 注释并将其转换为 JSON Schema，为大语言模型提供结构化的接口描述。同时支持文件级别的元数据解析。

## 🎯 解析流程

### 1. JSDoc 注释解析

InstanceInvoker 使用内置的 JSDoc 解析器来分析方法注释：

```javascript
/**
 * 用户登录方法
 * @param {string} username - 用户名，长度3-20字符
 * @param {string} password - 密码，至少8位字符
 * @param {boolean} [rememberMe=false] - 是否记住登录状态
 * @returns {Promise<Object>} 登录结果对象
 * @throws {Error} 当用户名或密码错误时抛出异常
 * @example
 * const result = await login({
 *   username: 'alice',
 *   password: 'password123',
 *   rememberMe: true
 * });
 * @async
 * @public
 * @auth
 */
login(params) { }
```

### 2. Schema 生成

解析后的 JSDoc 会被转换为 JSON Schema：

```json
{
  "type": "object",
  "properties": {
    "username": {
      "type": "string",
      "description": "用户名，长度3-20字符"
    },
    "password": {
      "type": "string",
      "description": "密码，至少8位字符"
    },
    "rememberMe": {
      "type": "boolean",
      "description": "是否记住登录状态",
      "default": false
    }
  },
  "required": ["username", "password"]
}
```

## 📋 支持的 JSDoc 标签

### 标准标签

#### @param - 参数定义

```javascript
/**
 * @param {string} name - 参数名称
 * @param {number} age - 年龄
 * @param {boolean} [active=true] - 是否激活（可选，默认true）
 * @param {string[]} tags - 标签数组
 * @param {'small'|'medium'|'large'} size - 尺寸枚举
 */
```

#### @returns / @return - 返回值定义

```javascript
/**
 * @returns {Object} 用户对象
 * @returns {Promise<string>} 异步返回字符串
 * @returns {boolean} 操作是否成功
 */
```

#### @typedef - 类型定义

```javascript
/**
 * @typedef {Object} User
 * @property {string} id - 用户ID
 * @property {string} name - 用户名
 * @property {string} email - 邮箱地址
 * @property {UserProfile} profile - 用户档案
 */

/**
 * @typedef {Object} UserProfile
 * @property {string} avatar - 头像URL
 * @property {number} age - 年龄
 * @property {string[]} interests - 兴趣爱好
 */

/**
 * 更新用户信息
 * @param {User} user - 用户对象
 * @returns {Promise<User>} 更新后的用户
 */
updateUser(params) { }
```

#### @description - 方法描述

```javascript
/**
 * @description 这是一个详细的方法描述
 * 可以包含多行内容，支持 Markdown 格式
 */
```

#### @example - 使用示例

```javascript
/**
 * @example
 * // 基本用法
 * const result = await createUser({
 *   name: 'Alice',
 *   email: 'alice@example.com'
 * });
 * 
 * @example
 * // 高级用法
 * const result = await createUser({
 *   name: 'Bob',
 *   email: 'bob@example.com',
 *   profile: {
 *     age: 25,
 *     interests: ['coding', 'music']
 *   }
 * });
 */
```

### 扩展标签

#### @async - 异步方法标记

```javascript
/**
 * 发送邮件
 * @param {string} to - 收件人
 * @param {string} subject - 主题
 * @returns {Promise<boolean>} 发送结果
 * @async
 */
sendEmail(params) { }
```

#### 自定义标签

```javascript
/**
 * 管理员操作
 * @param {string} action - 操作类型
 * @returns {Object} 操作结果
 * @admin
 * @dangerous
 * @audit-log
 * @rate-limit 10
 */
adminAction(params) { }
```

## 🔧 参数类型支持

### 基本类型

```javascript
/**
 * @param {string} text - 文本
 * @param {number} count - 数量
 * @param {boolean} enabled - 是否启用
 * @param {object} config - 配置对象
 * @param {array} items - 项目数组
 */
```

### 数组类型

```javascript
/**
 * @param {string[]} names - 名称数组
 * @param {number[]} scores - 分数数组
 * @param {Object[]} users - 用户对象数组
 * @param {Array<string>} tags - 标签数组（泛型语法）
 */
```

### 枚举类型

```javascript
/**
 * @param {'small'|'medium'|'large'} size - 尺寸
 * @param {'red'|'green'|'blue'} color - 颜色
 * @param {1|2|3|4|5} rating - 评分
 */
```

### 可选参数和默认值

```javascript
/**
 * @param {string} name - 必需参数
 * @param {number} [age] - 可选参数
 * @param {boolean} [active=true] - 带默认值的可选参数
 * @param {string} [role='user'] - 字符串默认值
 * @param {number} [retries=3] - 数字默认值
 */
```

### Promise 类型

```javascript
/**
 * @param {Promise<string>} asyncText - 异步文本
 * @returns {Promise<Object>} 异步返回对象
 * @returns {Promise<string[]>} 异步返回字符串数组
 */
```

### 复杂对象类型

```javascript
/**
 * @typedef {Object} Address
 * @property {string} street - 街道
 * @property {string} city - 城市
 * @property {string} zipCode - 邮编
 */

/**
 * @typedef {Object} Person
 * @property {string} name - 姓名
 * @property {number} age - 年龄
 * @property {Address} address - 地址
 * @property {string[]} hobbies - 爱好
 */

/**
 * 创建人员记录
 * @param {Person} person - 人员信息
 * @returns {string} 人员ID
 */
createPerson(params) { }
```

## 🎨 高级特性

### 1. 嵌套类型定义

```javascript
/**
 * @typedef {Object} Company
 * @property {string} name - 公司名称
 * @property {Employee[]} employees - 员工列表
 */

/**
 * @typedef {Object} Employee
 * @property {string} id - 员工ID
 * @property {string} name - 员工姓名
 * @property {Department} department - 所属部门
 */

/**
 * @typedef {Object} Department
 * @property {string} name - 部门名称
 * @property {string} manager - 部门经理
 */
```

### 2. 泛型支持

```javascript
/**
 * @template T
 * @param {T} data - 泛型数据
 * @returns {Promise<T>} 处理后的数据
 */
processData(params) { }

/**
 * @param {Array<User>} users - 用户数组
 * @param {Map<string, number>} scores - 分数映射
 * @returns {Set<string>} 用户ID集合
 */
```

### 3. 联合类型

```javascript
/**
 * @param {string|number} id - ID可以是字符串或数字
 * @param {User|Admin} account - 账户可以是用户或管理员
 * @returns {boolean|Error} 成功返回true，失败返回Error对象
 */
```

## 🔍 解析规则

### 1. 参数提取规则

- 参数名从 `@param` 标签中提取
- 类型信息从 `{type}` 中解析
- 描述从 `-` 后的内容提取
- 可选参数用 `[]` 包围
- 默认值用 `=` 指定

### 2. 类型映射规则

| JSDoc 类型 | JSON Schema 类型                               | 说明       |
| ---------- | ---------------------------------------------- | ---------- |
| `string`   | `"type": "string"`                             | 字符串类型 |
| `number`   | `"type": "number"`                             | 数字类型   |
| `boolean`  | `"type": "boolean"`                            | 布尔类型   |
| `object`   | `"type": "object"`                             | 对象类型   |
| `array`    | `"type": "array"`                              | 数组类型   |
| `string[]` | `"type": "array", "items": {"type": "string"}` | 字符串数组 |
| `'a'\|'b'` | `"enum": ["a", "b"]`                           | 枚举类型   |

### 3. 验证规则生成

```javascript
// JSDoc 定义
/**
 * @param {string} email - 邮箱地址
 * @param {number} age - 年龄，范围18-100
 * @param {'male'|'female'} gender - 性别
 */

// 生成的 Schema
{
  "type": "object",
  "properties": {
    "email": {
      "type": "string",
      "description": "邮箱地址"
    },
    "age": {
      "type": "number",
      "description": "年龄，范围18-100"
    },
    "gender": {
      "type": "string",
      "enum": ["male", "female"],
      "description": "性别"
    }
  },
  "required": ["email", "age", "gender"]
}
```

## 📄 文件级别元数据解析

### 支持的 JSDoc 标签

支持以下标准 JSDoc 标签：

- `@file` / `@fileoverview` - 文件主要功能描述
- `@author` - 作者信息
- `@since` - 创建日期
- `@license` - 许可证信息
- `@version` - 版本信息
- `@module` - 模块名称
- `@namespace` - 命名空间

### 自定义标签支持

自动识别并解析非标准 JSDoc 标签，如：

- `@api-category` - API 分类
- `@complexity` - 复杂度级别
- `@performance` - 性能等级
- 任何其他自定义标签

### 智能描述提取

当没有 `@file` 或 `@fileoverview` 标签时，自动从 JSDoc 注释的主要内容中提取文件描述。

## 📋 API 接口

### FileMetadata 接口

```typescript
interface FileMetadata {
  /** 文件主要功能描述 */
  fileDescription: string;
  /** 作者信息 */
  author?: string;
  /** 创建日期 */
  since?: string;
  /** 许可证信息 */
  license?: string;
  /** 版本信息 */
  version?: string;
  /** 模块名称 */
  module?: string;
  /** 命名空间 */
  namespace?: string;
  /** 自定义标签 */
  customTags?: Record<string, string>;
  /** 方法信息 */
  methods: MethodInfo[];
}
```

### 获取文件元数据

```javascript
// 获取完整的文件元数据
const metadata = wrapper.getFileMetadata();
console.log('文件描述:', metadata.fileDescription);
console.log('作者:', metadata.author);
console.log('版本:', metadata.version);
console.log('方法数量:', metadata.methods.length);

// 获取文件描述字符串
const description = wrapper.getFileDescription();
console.log('文件描述:', description);
```

### 文件元数据示例

```javascript
/**
 * @file 用户管理服务
 * @author AI Forge Team
 * @since 2025-01-01
 * @version 1.0.0
 * @license MIT
 * @module user-service
 * @api-category user-management
 * @complexity medium
 * @performance high
 */

class UserService {
  // 方法定义...
}

// 解析结果
{
  fileDescription: "用户管理服务",
  author: "AI Forge Team",
  since: "2025-01-01",
  version: "1.0.0",
  license: "MIT",
  module: "user-service",
  customTags: {
    "api-category": "user-management",
    "complexity": "medium",
    "performance": "high"
  },
  methods: [
    // 方法信息数组
  ]
}
```

## ⚠️ 注意事项

### 1. 类型定义顺序

`@typedef` 定义应该在使用之前声明：

```javascript
// ✅ 正确：先定义后使用
/**
 * @typedef {Object} User
 * @property {string} name
 */

/**
 * @param {User} user
 */
createUser(params) { }

// ❌ 错误：使用未定义的类型
/**
 * @param {UndefinedType} data
 */
processData(params) { }
```

### 2. 循环引用处理

避免类型定义中的循环引用：

```javascript
// ❌ 避免循环引用
/**
 * @typedef {Object} Node
 * @property {Node} parent - 会导致循环引用
 */
```

### 3. 复杂类型性能

过于复杂的嵌套类型可能影响解析性能，建议适度使用。

## 🔗 相关文档

- **[核心概念](./02-core-concepts.md)** - 理解基本概念
- **[方法调用](./04-method-calling.md)** - 了解方法调用机制
- **[高级特性](./05-advanced-features.md)** - 类型转换和标签筛选
- **[配置选项](./06-configuration-and-performance.md)** - 解析相关配置

---

**下一步**: 学习 **[方法调用与参数处理](./04-method-calling.md)** 的详细机制。
