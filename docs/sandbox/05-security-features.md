# 安全特性

本文档详细介绍 `ScriptSandbox` 的安全机制，包括安全规则、验证策略、配置选项和最佳实践。

## 🔒 安全模型概述

`ScriptSandbox` 在执行用户代码前会按**内置规则**与你在 `SandboxOptions.customSecurityRules` 中追加的规则做校验；具体拦截范围以当前版本默认规则及你的配置为准，请在集成环境中用代表性脚本自测。

从使用角度，可以把它理解为：**代码进入沙箱 → 静态安全校验 → 在受限环境中运行 → 返回结果或结构化错误**。

## 🛡️ 安全规则类型

### 1. 禁止关键字 (FORBIDDEN_KEYWORD)

```javascript
// 禁止使用 eval 函数
const noEvalRule = {
    name: 'no-eval',
    description: '禁止使用 eval',
    enabled: true,
    type: 'FORBIDDEN_KEYWORD',
    pattern: /\beval\s*\(/,
    severity: 'error',
    check: (code) => ({
        valid: !code.includes('eval('),
        errors: code.includes('eval(') ? ['不允许使用 eval 函数'] : []
    })
};

// 禁止使用 Function 构造函数
const noFunctionRule = {
    name: 'no-function',
    description: '禁止使用 Function 构造函数',
    enabled: true,
    type: 'FORBIDDEN_KEYWORD',
    pattern: /\bnew\s+Function\s*\(/,
    severity: 'error',
    check: (code) => ({
        valid: !code.includes('new Function('),
        errors: code.includes('new Function(') ? ['不允许使用 Function 构造函数'] : []
    })
};
```

### 2. 禁止全局对象 (FORBIDDEN_GLOBAL)

```javascript
// 禁止访问 window 对象
const noWindowRule = {
    name: 'no-window',
    description: '禁止访问 window 对象',
    enabled: true,
    type: 'FORBIDDEN_GLOBAL',
    pattern: /\bwindow\b/,
    severity: 'error',
    check: (code) => ({
        valid: !code.includes('window'),
        errors: code.includes('window') ? ['不允许访问 window 对象'] : []
    })
};

// 禁止访问 document 对象
const noDocumentRule = {
    name: 'no-document',
    description: '禁止访问 document 对象',
    enabled: true,
    type: 'FORBIDDEN_GLOBAL',
    pattern: /\bdocument\b/,
    severity: 'error',
    check: (code) => ({
        valid: !code.includes('document'),
        errors: code.includes('document') ? ['不允许访问 document 对象'] : []
    })
};
```

### 3. 禁止属性访问 (FORBIDDEN_PROPERTY)

```javascript
// 禁止访问 prototype 属性
const noPrototypeRule = {
    name: 'no-prototype',
    description: '禁止访问 prototype 属性',
    enabled: true,
    type: 'FORBIDDEN_PROPERTY',
    pattern: /\.prototype\./,
    severity: 'error',
    check: (code) => ({
        valid: !code.includes('.prototype.'),
        errors: code.includes('.prototype.') ? ['不允许访问 prototype 属性'] : []
    })
};

// 禁止访问 __proto__ 属性
const noProtoRule = {
    name: 'no-proto',
    description: '禁止访问 __proto__ 属性',
    enabled: true,
    type: 'FORBIDDEN_PROPERTY',
    pattern: /\.__proto__/,
    severity: 'error',
    check: (code) => ({
        valid: !code.includes('.__proto__'),
        errors: code.includes('.__proto__') ? ['不允许访问 __proto__ 属性'] : []
    })
};
```

## 🔧 安全配置

### 1. 基本安全配置

```javascript
// 创建带有自定义安全规则的沙箱
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'no-eval',
            description: '禁止使用 eval',
            enabled: true,
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\beval\s*\(/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('eval('),
                errors: code.includes('eval(') ? ['不允许使用 eval 函数'] : []
            })
        },
        {
            name: 'no-window',
            description: '禁止访问 window 对象',
            enabled: true,
            type: 'FORBIDDEN_GLOBAL',
            pattern: /\bwindow\b/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('window'),
                errors: code.includes('window') ? ['不允许访问 window 对象'] : []
            })
        }
    ]
});
```

### 2. 严格安全配置与 async 检查开关

在严格模式（`strictMode: true`）下，编译期会进行「async 函数未 await」的静态检查（错误码 `ASYNC_IGNORED_RESULT`）。若需在严格模式下允许合法的 fire-and-forget 写法，可在执行/编译选项中设置 `asyncAwaitCheck: false` 关闭该检查。

```javascript
// 创建更严格的安全沙箱
const secureSandbox = createSecureSandbox({
    customSecurityRules: [
        // 禁止所有危险操作
        {
            name: 'no-eval',
            description: '禁止使用 eval',
            enabled: true,
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\beval\s*\(/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('eval('),
                errors: code.includes('eval(') ? ['不允许使用 eval 函数'] : []
            })
        },
        {
            name: 'no-function',
            description: '禁止使用 Function 构造函数',
            enabled: true,
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\bnew\s+Function\s*\(/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('new Function('),
                errors: code.includes('new Function(') ? ['不允许使用 Function 构造函数'] : []
            })
        },
        {
            name: 'no-timeout',
            description: '禁止使用 setTimeout',
            enabled: true,
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\bsetTimeout\s*\(/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('setTimeout('),
                errors: code.includes('setTimeout(') ? ['不允许使用 setTimeout'] : []
            })
        },
        {
            name: 'no-interval',
            description: '禁止使用 setInterval',
            enabled: true,
            type: 'FORBIDDEN_KEYWORD',
            pattern: /\bsetInterval\s*\(/,
            severity: 'error',
            check: (code) => ({
                valid: !code.includes('setInterval('),
                errors: code.includes('setInterval(') ? ['不允许使用 setInterval'] : []
            })
        }
    ]
});
```

### 3. 基于角色的动态安全配置

```javascript
// 动态添加安全规则
const sandbox = createSandbox();

// 添加自定义规则
sandbox.addSecurityRule({
    name: 'no-console-error',
    description: '禁止使用 console.error',
    enabled: true,
    type: 'FORBIDDEN_KEYWORD',
    pattern: /\bconsole\.error\s*\(/,
    severity: 'warning',
    check: (code) => ({
        valid: !code.includes('console.error('),
        errors: code.includes('console.error(') ? ['建议使用 console.log 而不是 console.error'] : []
    })
});

// 移除安全规则
sandbox.removeSecurityRule('no-console-error');

// 更新安全规则
sandbox.updateSecurityRule('no-eval', {
    enabled: false // 禁用规则
});
```

## 🚫 严格禁止的操作

### 1. 函数定义

```javascript
// 是否命中取决于当前版本默认规则与自定义规则
const forbiddenFunctions = [
    'function',           // 函数声明
    'async function',     // 异步函数声明
    'function*',          // 生成器函数
    'class',              // 类定义
    'new',                // 构造函数调用
    'extends',            // 类继承
    'super',              // 父类调用
    'static'              // 静态方法
];

// 示例：这些代码会被拦截
const blockedCode = `
    function myFunction() {        // ❌ 禁止
        return 'Hello';
    }
    
    class MyClass {               // ❌ 禁止
        constructor() {}
    }
    
    const obj = new MyClass();    // ❌ 禁止
`;
```

### 2. 全局对象访问

```javascript
// 禁止访问的全局对象
const forbiddenGlobals = [
    'window',      // 浏览器窗口对象
    'document',    // DOM 文档对象
    'global',      // Node.js 全局对象
    'process',     // Node.js 进程对象
    'globalThis',  // 全局 this 对象
    'self'         // Web Worker 全局对象
];

// 示例：这些代码会被拦截
const blockedGlobalCode = `
    window.alert('Hello');        // ❌ 禁止
    document.getElementById('id'); // ❌ 禁止
    process.exit(0);              // ❌ 禁止
`;
```

### 3. 危险 API

```javascript
// 禁止使用的危险 API
const forbiddenAPIs = [
    'eval',           // 代码执行
    'Function',       // 函数构造函数
    'setTimeout',     // 定时器
    'setInterval',    // 间隔定时器
    'require',        // 模块加载
    'import',         // ES6 模块导入
    'module',         // 模块对象
    'exports'         // 导出对象
];

// 示例：这些代码会被拦截
const blockedAPICode = `
    eval('console.log("Hello")');           // ❌ 禁止
    new Function('return 1')();             // ❌ 禁止
    setTimeout(() => {}, 1000);             // ❌ 禁止
    require('fs');                          // ❌ 禁止
`;
```

### 4. 原型操作

```javascript
// 禁止的原型操作
const forbiddenPrototypeOps = [
    '__proto__',                    // 原型链访问
    'prototype',                    // 原型对象
    'constructor',                  // 构造函数
    'Object.setPrototypeOf',        // 设置原型
    'Object.getPrototypeOf',        // 获取原型
    'Object.defineProperty',        // 定义属性
    'Object.defineProperties'       // 定义多个属性
];

// 示例：这些代码会被拦截
const blockedPrototypeCode = `
    obj.__proto__ = {};                    // ❌ 禁止
    MyClass.prototype.method = () => {};   // ❌ 禁止
    Object.setPrototypeOf(obj, {});        // ❌ 禁止
`;
```

### 5. 反射 API

```javascript
// 禁止的反射 API
const forbiddenReflectionAPIs = [
    'Reflect',        // 反射对象
    'Proxy'           // 代理对象
];

// 示例：这些代码会被拦截
const blockedReflectionCode = `
    Reflect.get(obj, 'property');          // ❌ 禁止
    new Proxy(target, handler);            // ❌ 禁止
`;
```

## ✅ 允许的安全 API

### 1. 控制台输出

```javascript
// 允许的控制台方法
const allowedConsoleMethods = [
    'console.log',      // 普通日志
    'console.warn',     // 警告日志
    'console.error',    // 错误日志
    'console.info'      // 信息日志
];

// 示例：这些代码是允许的
const allowedConsoleCode = `
    console.log('Hello, World!');
    console.warn('This is a warning');
    console.error('This is an error');
    console.info('This is info');
`;
```

### 2. JSON 操作

```javascript
// 允许的 JSON 方法
const allowedJSONMethods = [
    'JSON.parse',       // 解析 JSON
    'JSON.stringify'    // 序列化 JSON
];

// 示例：这些代码是允许的
const allowedJSONCode = `
    const data = JSON.parse('{"name": "Alice"}');
    const json = JSON.stringify({name: 'Alice', age: 25});
    console.log(data, json);
`;
```

### 3. 数学运算

```javascript
// 允许的 Math 方法
const allowedMathMethods = [
    'Math.PI', 'Math.E', 'Math.LN2', 'Math.LN10',
    'Math.LOG2E', 'Math.LOG10E', 'Math.SQRT1_2', 'Math.SQRT2',
    'Math.abs', 'Math.ceil', 'Math.floor', 'Math.round',
    'Math.max', 'Math.min', 'Math.pow', 'Math.sqrt',
    'Math.sin', 'Math.cos', 'Math.tan', 'Math.asin',
    'Math.acos', 'Math.atan', 'Math.atan2'
];

// 示例：这些代码是允许的
const allowedMathCode = `
    const pi = Math.PI;
    const sinValue = Math.sin(Math.PI / 2);
    const maxValue = Math.max(1, 2, 3, 4, 5);
    const randomValue = Math.random();
`;
```

### 4. 字符串方法

```javascript
// 允许的字符串方法
const allowedStringMethods = [
    'split', 'join', 'slice', 'substring', 'indexOf',
    'includes', 'trim', 'toLowerCase', 'toUpperCase',
    'charAt', 'charCodeAt', 'replace', 'search'
];

// 示例：这些代码是允许的
const allowedStringCode = `
    const str = 'Hello, World!';
    const upper = str.toUpperCase();
    const parts = str.split(',');
    const index = str.indexOf('World');
    const includes = str.includes('Hello');
`;
```

### 5. 数组方法

```javascript
// 允许的数组方法
const allowedArrayMethods = [
    'push', 'pop', 'shift', 'unshift', 'slice', 'splice',
    'indexOf', 'includes', 'map', 'filter', 'reduce',
    'forEach', 'find', 'findIndex', 'some', 'every',
    'sort', 'reverse', 'concat', 'join'
];

// 示例：这些代码是允许的
const allowedArrayCode = `
    const arr = [1, 2, 3, 4, 5];
    const doubled = arr.map(x => x * 2);
    const filtered = arr.filter(x => x > 3);
    const sum = arr.reduce((acc, curr) => acc + curr, 0);
    const found = arr.find(x => x > 3);
`;
```

## 🔍 安全验证

### 1. 静态安全验证

```javascript
// 在代码执行前进行安全检查
const code = `
    eval('console.log("Hello")');  // 这会被拦截
    console.log('This is safe');   // 这是允许的
`;

const result = await sandbox.executeCode(code);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.error('安全验证失败:', result.error);
    // 输出: 安全验证失败: 不允许使用 eval 函数
}
```

### 2. 自定义安全验证

```javascript
// 创建自定义安全验证器
const customValidator = {
    name: 'no-external-api',
    description: '禁止调用外部 API',
    enabled: true,
    type: 'CUSTOM',
    check: (code) => {
        const externalAPIPatterns = [
            /fetch\s*\(/,
            /XMLHttpRequest/,
            /axios\./,
            /\.get\s*\(/,
            /\.post\s*\(/
        ];
        
        const violations = [];
        externalAPIPatterns.forEach(pattern => {
            if (pattern.test(code)) {
                violations.push('不允许调用外部 API');
            }
        });
        
        return {
            valid: violations.length === 0,
            errors: violations
        };
    }
};

const sandbox = createSandbox({
    customSecurityRules: [customValidator]
});
```

### 3. 安全验证结果

```javascript
// 获取详细的安全验证结果
const code = `
    eval('console.log("Hello")');
    window.alert('Hello');
    console.log('Safe code');
`;

const result = await sandbox.executeCode(code);

if (result.executionStatus !== ExecutionStatus.COMPLETED) {
    console.error('安全验证详情:', {
        error: result.error,
        executionStatus: result.executionStatus,
        interruptReason: result.interruptReason
    });
}
```

## 🎯 安全最佳实践

### 1. 最小权限原则

```javascript
// 推荐：只允许必要的 API
const minimalSandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'only-console-log',
            description: '只允许 console.log',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => {
                const allowedPatterns = [
                    /console\.log\s*\(/,
                    /const\s+\w+\s*=/,
                    /let\s+\w+\s*=/,
                    /var\s+\w+\s*=/
                ];
                
                const hasOnlyAllowed = allowedPatterns.some(pattern => pattern.test(code));
                const hasForbidden = code.includes('eval') || code.includes('window');
                
                return {
                    valid: hasOnlyAllowed && !hasForbidden,
                    errors: hasForbidden ? ['包含禁止的操作'] : []
                };
            }
        }
    ]
});
```

### 2. 分层安全策略

```javascript
// 创建分层安全策略
const securityLayers = [
    // 第一层：基础安全规则
    {
        name: 'basic-security',
        rules: [
            { type: 'FORBIDDEN_KEYWORD', pattern: /\beval\s*\(/ },
            { type: 'FORBIDDEN_GLOBAL', pattern: /\bwindow\b/ }
        ]
    },
    // 第二层：API 限制
    {
        name: 'api-restrictions',
        rules: [
            { type: 'CUSTOM', check: (code) => ({ valid: !code.includes('fetch(') }) }
        ]
    },
    // 第三层：资源限制
    {
        name: 'resource-limits',
        rules: [
            { type: 'CUSTOM', check: (code) => ({ valid: code.length < 1000 }) }
        ]
    }
];

const layeredSandbox = createSandbox({
    customSecurityRules: securityLayers.flatMap(layer => layer.rules)
});
```

### 3. 动态安全配置

```javascript
// 根据用户权限动态配置安全规则
function createUserSandbox(userRole) {
    const baseRules = [
        { type: 'FORBIDDEN_KEYWORD', pattern: /\beval\s*\(/ },
        { type: 'FORBIDDEN_GLOBAL', pattern: /\bwindow\b/ }
    ];
    
    const roleSpecificRules = {
        'admin': [],  // 管理员：无额外限制
        'user': [     // 普通用户：限制更多
            { type: 'CUSTOM', check: (code) => ({ valid: !code.includes('console.error(') }) }
        ],
        'guest': [    // 访客：最严格限制
            { type: 'CUSTOM', check: (code) => ({ valid: code.length < 100 }) }
        ]
    };
    
    const allRules = [...baseRules, ...roleSpecificRules[userRole]];
    
    return createSandbox({
        customSecurityRules: allRules
    });
}
```

## 🚨 安全事件处理

### 1. 安全违规监控

```javascript
// 监控安全违规事件
const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'security-monitor',
            description: '安全监控',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => {
                const violations = [];
                
                if (code.includes('eval(')) {
                    violations.push('尝试使用 eval');
                }
                
                if (code.includes('window')) {
                    violations.push('尝试访问 window 对象');
                }
                
                // 记录安全事件
                if (violations.length > 0) {
                    console.warn('安全违规检测:', violations);
                    // 这里可以发送到安全监控系统
                }
                
                return {
                    valid: violations.length === 0,
                    errors: violations
                };
            }
        }
    ]
});
```

### 2. 安全日志记录

```javascript
// 记录安全日志
function logSecurityEvent(event) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        event: event.type,
        code: event.code.substring(0, 100), // 只记录前100个字符
        violations: event.violations,
        user: event.user,
        ip: event.ip
    };
    
    console.log('安全事件:', logEntry);
    // 这里可以发送到日志系统
}

const sandbox = createSandbox({
    customSecurityRules: [
        {
            name: 'security-logger',
            description: '安全日志记录',
            enabled: true,
            type: 'CUSTOM',
            check: (code) => {
                const violations = [];
                
                if (code.includes('eval(')) {
                    violations.push('eval 使用尝试');
                }
                
                if (violations.length > 0) {
                    logSecurityEvent({
                        type: 'security_violation',
                        code,
                        violations,
                        user: 'current_user',
                        ip: '127.0.0.1'
                    });
                }
                
                return {
                    valid: violations.length === 0,
                    errors: violations
                };
            }
        }
    ]
});
```

## 📚 下一步

现在您已经了解了安全特性的详细配置，可以继续学习：

1. **[执行控制](./06-execution-control.md)** - 学习执行控制的高级功能
2. **[API 参考](./07-api-reference.md)** - 查看完整的 API 文档
3. **[故障排除](./08-troubleshooting-and-best-practices.md)** - 了解常见问题和解决方案
4. **[示例代码](./09-examples.md)** - 查看更多实际使用示例
