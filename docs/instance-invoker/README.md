# InstanceInvoker 完整文档

`InstanceInvoker` 是一个强大的动态工具包装器，用于管理 JSDoc 风格的函数，并将其转换为大模型可调用的工具。

## 📚 文档导航

### 🚀 快速开始
- **[基础使用指南](./01-getting-started.md)** - 快速上手和基本用法
- **[核心概念](./02-core-concepts.md)** - 理解 InstanceInvoker 的核心概念

### 🔧 核心功能
- **[JSDoc 解析与 Schema 转换](./03-jsdoc-and-schema.md)** - JSDoc 解析、JSON Schema 转换和文件元数据
- **[方法调用与参数处理](./04-method-calling.md)** - 动态方法调用和参数验证

### 🎯 高级特性
- **[高级特性](./05-advanced-features.md)** - 标签筛选、单参数增强和类型转换器

### ⚙️ 配置与优化
- **[配置与性能优化](./06-configuration-and-performance.md)** - 配置选项和性能优化指南

### 🛠️ 实用工具
- **[API 参考手册](./07-api-reference.md)** - 完整的 API 方法参考
- **[故障排除与最佳实践](./07-troubleshooting-and-best-practices.md)** - 问题排查和开发建议

### 📖 示例与教程
- **[完整示例集合](./08-examples.md)** - 实际使用示例和代码片段

## 🎯 主要功能概览

### 1. JSDoc 解析与 Schema 转换
- 接收字符串信息，利用 `JSDocUtil` 和 `SchemaUtil` 分析 JSDoc 风格的类
- 收集类的接口信息（类和接口注释等）
- 转换成大模型所需要的 JSON Schema 风格的函数注释

### 2. 标签筛选支持
- 支持 `@tags` 关键字的筛选
- 可以根据自定义标签（如 `@api`、`@public`、`@internal` 等）筛选方法
- **大小写不敏感**：`@API`、`@api`、`@Api` 都被视为相同标签
- 支持带连字符的复杂标签：`@User-Management`、`@COMPLEX-API-ENDPOINT` 等

### 3. 动态方法调用
- 可以传递一个类实例，然后大模型可以通过接口调用实际的接口
- 支持异步、同步的函数调用
- 支持超时控制

### 4. 参数验证
- JSDoc 风格的类描述可以随时更新替换
- 调用时会进行参数合法性验证
- 支持类型检查、必需参数检查、枚举值验证

### 5. 文件级别元数据解析
- 解析文件级别的 JSDoc 注释
- 提取文件元数据信息（作者、版本、许可证等）
- 支持自定义标签和智能描述提取

## 🚀 快速开始示例

```javascript
import { InstanceInvoker } from 'ai-forge-core';

// 1. 创建包装器实例
const wrapper = new InstanceInvoker({
    enableValidation: true
});

// 2. 设置类实例
const myClassInstance = new MyBusinessClass();
wrapper.setInstance(myClassInstance);

// 3. 更新 JSDoc 类描述
const jsdocDescription = `
/**
 * 用户问候方法
 * @param {string} name - 用户名
 * @param {number} [age=18] - 年龄
 * @returns {string} 问候语
 * @public
 * @user-management
 */
greet(params) { }
`;
wrapper.updateClassDescription(jsdocDescription);

// 带选项与返回结果（支持标签筛选与接口验证控制）
// TypeScript 签名（节选）：
// updateClassDescription(jsdocContent: string, options?: {
//   tags?: string[];
//   validateInterface?: boolean;           // 默认 true
//   throwOnValidationFailure?: boolean;    // 默认 true，仅在 validateInterface 为 true 时生效
// }): {
//   success: boolean;
//   validation: { isValid: boolean; errors: any[]; missingMethods: string[]; missingProperties: string[]; availableMethods: string[]; availableProperties: string[] };
//   parsedMethodsCount: number;
//   error?: string;
//   warnings: string[];
// }
const updateResult = wrapper.updateClassDescription(jsdocDescription, {
    tags: ['public'],
    validateInterface: true,
    throwOnValidationFailure: false
});
if (!updateResult.success) {
    console.warn('Interface validation failed:', updateResult.validation.errors);
}
if (updateResult.warnings.length > 0) {
    console.warn('Warnings:', updateResult.warnings);
}

// 4. 获取方法信息
const allMethods = wrapper.getMethodsInfo();
const publicMethods = wrapper.getMethodsInfo(['public']);

// 5. 调用方法
// 同步调用
const result = wrapper.callMethod('greet', '{"name": "Alice", "age": 25}');
console.log(result); // { success: true, result: 'Hello Alice, you are 25 years old!' }

// 异步调用（如果方法支持异步）
const asyncResult = await wrapper.callMethodAsync('greet', '{"name": "Alice", "age": 25}');
console.log(asyncResult); // { success: true, result: 'Hello Alice, you are 25 years old!' }
```

### ℹ️ 验证与异常行为

- 当 `validateInterface: true` 且 `throwOnValidationFailure: true`（默认）时，若接口验证失败会抛出 `InterfaceValidationError`。
- 设置 `throwOnValidationFailure: false` 可将失败以返回结果（`success=false`）与 `warnings` 呈现，不抛异常。
- `tags` 用于解析阶段的标签过滤，大小写不敏感。

## 📋 文档版本信息

- **当前版本**: 1.0.0
- **最后更新**: 2025-08-11
- **维护状态**: 活跃维护

## 🤝 贡献指南

如果您发现文档中的错误或希望改进内容，请：

1. 查看相关的具体文档文件
2. 提交 Issue 或 Pull Request
3. 遵循现有的文档格式和风格

## 📞 获取帮助

- 查看 **[故障排除与最佳实践](./07-troubleshooting-and-best-practices.md)** 了解常见问题
- 参考 **[API 参考手册](./07-api-reference.md)** 获取详细的方法说明
- 浏览 **[完整示例集合](./08-examples.md)** 寻找相似的使用场景

## 📚 文档结构说明

本文档采用模块化结构，每个文档专注于特定的主题：

- **01-02**: 基础概念和快速开始
- **03-04**: 核心功能（JSDoc 解析和方法调用）
- **05**: 高级特性（标签筛选、单参数增强、类型转换）
- **06**: 配置和性能优化
- **07**: 参考手册和最佳实践
- **08**: 完整示例集合

---

**开始探索**: 建议从 **[基础使用指南](./01-getting-started.md)** 开始，然后根据您的需求选择相应的专题文档。
