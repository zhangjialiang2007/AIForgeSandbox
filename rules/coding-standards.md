---
type: "always_apply"
description: "编码标准和 TypeScript 类型安全规范"
---

# 编码标准与类型安全规范

本文档基于项目实际代码，提供编码标准和 TypeScript 类型安全的具体指导，包含强制规则和最佳实践。

---

## 语言规范

### 代码语言要求

- **注释**：所有代码注释必须用中文编写，对于较为复杂的代码片段，需进行详尽的注释说明
- **日志**：所有日志消息必须用英文编写

### 控制语句规范

**If-Else 语句规范：**

- 对所有 if-else 语句使用 1tbs（One True Brace Style）
- 始终为所有控制语句使用花括号，即使是单行块
- 每个语句块必须在新行上

```javascript
if (condition) {
    doSomething();
} else {
    doSomethingElse();
}
```

---

## TypeScript 类型安全规则

### 1. 严格禁止的类型使用

**绝对禁止使用以下类型：**

```typescript
// 严格禁止
any
as any
as unknown as
unknown (除非有明确的类型守卫)
```

> **强制要求**：违反此规则的代码将被直接拒绝

### 3. 复杂类型定义规范

**禁止内联复杂类型：**

```typescript
// ❌ 避免这样做
interface UserAPI {
    getUser(): { id: number; name: string } & { permissions: string[] };
    updateUser(data: { id: number; updates: { [key: string]: any } }): void;
}

// ✅ 应该这样做
type UserData = {
    id: number;
    name: string;
};

type UserPermissions = {
    permissions: string[];
};

type UserWithPermissions = UserData & UserPermissions;

type UpdateUserData = {
    id: number;
    updates: Record<string, unknown>;
};

interface UserAPI {
    getUser(): UserWithPermissions;
    updateUser(data: UpdateUserData): void;
}
```

### 4. 类型安全替代方案

**必须使用类型安全的替代方案：**

```typescript
// 使用具体接口
interface UserData {
    id: string;
    name: string;
    email: string;
}

// 使用联合类型
type Status = 'pending' | 'success' | 'error';

// 使用类型守卫
function isString(value: unknown): value is string {
    return typeof value === 'string';
}

// 使用断言函数
function assertIsString(value: unknown): asserts value is string {
    if (typeof value !== 'string') {
        throw new Error('Expected string');
    }
}
```

---

## 类型安全检查清单

### 强制检查项目
- [ ] **无任何 `any` 类型使用**（强制，违反将被拒绝）
- [ ] **TypeScript 编译无错误**（强制）

### 建议检查项目
- [ ] 为所有函数参数和返回值定义类型
- [ ] 使用类型守卫处理 `unknown` 类型
- [ ] 使用断言函数进行运行时类型检查
- [ ] 接口职责单一且明确

---
