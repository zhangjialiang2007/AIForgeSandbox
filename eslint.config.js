import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tseslint from 'typescript-eslint';

/** Monorepo：避免与 sibling 包（如 ai-forge-parser）的 tsconfig 并列时被判为多个 root */
const tsconfigRootDir = path.dirname(fileURLToPath(import.meta.url));

export default [
    {
        // 忽略文件配置
        ignores: [
            '**/node_modules/**',
            '**/dist/**',
            '**/public/**',
			'**/coverage/**',
			'**/scripts/**',
			'**/tests/**', // 忽略所有测试文件
			'**/*-grammar.js', // nearley 生成语法文件（flowchart-grammar.js / sequence-grammar.js）
			'**/templates/**/*.js', // 模板目录下 .js 多为生成器打包片段，非 ESLint 检查目标
			'**/templates/**/*.d.ts', // 与上同理：根目录等处的声明打包素材
        ]
    },
    ...tseslint.configs.recommended,
    {
        languageOptions: {
            parserOptions: {
                ecmaVersion: 2018,
                sourceType: 'module',
                tsconfigRootDir,
            },
        },
        rules: {
            // 自定义规则
            '@typescript-eslint/explicit-function-return-type': 'off',
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/no-unused-vars': ['error', { 'argsIgnorePattern': '^_' }],
            // 控制 if-else 语句格式
            'brace-style': ['error', '1tbs', {
                'allowSingleLine': false
            }],
            'curly': ['error', 'all'],
            'no-else-return': 'off',
        },
    },
]; 