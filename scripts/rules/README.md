# Rules 生成器

这个目录包含了用于生成各种 IDE 规则文件的脚本。

## 目录结构

```
scripts/rules/
├── index.js                    # 主入口文件
├── generate-cursor-rules.js    # Cursor IDE 规则生成器
├── generate-augment-rules.js   # Augment Code 规则生成器
├── generate-trae-rules.js      # Trae IDE 规则生成器
└── README.md                   # 说明文档
```

## 使用方法

### 通过 npm 脚本

```bash
# 生成所有 IDE 的规则
npm run generate-rules

# 只生成 Cursor IDE 的规则
npm run generate-rules:cursor

# 只生成 Augment Code 的规则
npm run generate-rules:augment

# 只生成 Trae IDE 的规则
npm run generate-rules:trae
```

### 直接运行脚本

```bash
# 显示帮助信息
node scripts/rules/index.js help

# 生成 Cursor IDE 的规则
node scripts/rules/index.js cursor

# 生成 Augment Code 的规则
node scripts/rules/index.js augment

# 生成所有 IDE 的规则
node scripts/rules/index.js all
```

## 支持的 IDE

- **Cursor**: 生成 `.mdc` 文件到 `.cursor/rules/` 目录
- **Augment Code**: 直接拷贝 `.md` 文件到 `.augment/rules/` 目录
- **Trae**: 直接拷贝 `.md` 文件到 `.trae/rules/` 目录，并生成索引 `project_rules.md`
- **VS Code**: 计划支持 (待实现)
- **JetBrains**: 计划支持 (待实现)

## 规则文件格式

### 输入格式 (Markdown)

规则文件使用 Markdown 格式，包含 YAML front matter：

```markdown
---
type: "always_apply"  # 或 "agent_requested"
description: "规则描述"
---

# 规则标题

规则内容...
```

### 输出格式

#### Cursor (.mdc)
```markdown
alwaysApply: true
description: 规则描述
---

# 规则标题

规则内容...
```

## 添加新的 IDE 支持

1. 创建新的生成器文件，如 `generate-vscode-rules.js`
2. 在 `index.js` 中导入并添加到 `commands` 对象
3. 在 `package.json` 中添加对应的 npm 脚本

## 开发说明

- 所有生成器都应该导出为函数
- 使用 `export function generateXxxRules()` 格式
- 处理错误并给出清晰的错误信息
- 支持 Windows 和 Unix 换行符
