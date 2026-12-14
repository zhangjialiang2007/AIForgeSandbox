#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 项目根目录
const projectRoot = path.join(__dirname, '..', '..');
const rulesDir = path.join(projectRoot, 'rules');
const cursorRulesDir = path.join(projectRoot, '.cursor', 'rules');

// 确保 .cursor/rules 目录存在
if (!fs.existsSync(cursorRulesDir)) {
    fs.mkdirSync(cursorRulesDir, { recursive: true });
} else {
    // 清空目标目录，避免残留文件
    const existingFiles = fs.readdirSync(cursorRulesDir);
    existingFiles.forEach(file => {
        const filePath = path.join(cursorRulesDir, file);
        fs.unlinkSync(filePath);
    });
}

// 转换函数：将 md 文件头转换为 mdc 格式
function convertMdToMdc(mdContent) {
    // 提取 YAML front matter (处理 Windows 和 Unix 换行符)
    const frontMatterMatch = mdContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!frontMatterMatch) {
        console.warn('No front matter found in markdown file');
        return mdContent;
    }

    const frontMatter = frontMatterMatch[1];
    const content = mdContent.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');

    // 解析 YAML front matter
    const yamlLines = frontMatter.split('\n');
    const mdcHeader = {};

    yamlLines.forEach(line => {
        // 移除行末的 \r 字符
        const cleanLine = line.replace(/\r$/, '');
        const match = cleanLine.match(/^(\w+):\s*(.+)$/);
        if (match) {
            const [, key, value] = match;
            // 移除引号
            mdcHeader[key] = value.replace(/^["']|["']$/g, '');
        }
    });


    // 转换为 mdc 格式
    let mdcContent = '';

    // 添加 mdc 头部
    if (mdcHeader.type) {
        mdcContent += `alwaysApply: ${mdcHeader.type === 'always_apply'}\n`;
    } else {
        // 如果没有 type 字段，默认为 false
        mdcContent += `alwaysApply: false\n`;
    }

    if (mdcHeader.description) {
        mdcContent += `description: ${mdcHeader.description}\n`;
    }

    if (mdcHeader.globs) {
        mdcContent += `globs: ${mdcHeader.globs}\n`;
    }

    // 添加分隔符
    mdcContent += '---\n\n';

    // 添加内容（移除开头的所有空行）
    const trimmedContent = content.replace(/^\s*\n+/, '');
    mdcContent += trimmedContent;

    return mdcContent;
}

// 主函数
export function generateCursorRules() {
    console.log('开始生成 .cursor/rules 文件...');

    try {
        // 读取 rules 目录下的所有 md 文件
        const files = fs.readdirSync(rulesDir);
        const mdFiles = files.filter(file => file.endsWith('.md'));

        if (mdFiles.length === 0) {
            console.log('在 rules 目录中没有找到 .md 文件');
            return;
        }

        console.log(`找到 ${mdFiles.length} 个 .md 文件:`);

        mdFiles.forEach(file => {
            const mdPath = path.join(rulesDir, file);
            const mdcFileName = file.replace('.md', '.mdc');
            const mdcPath = path.join(cursorRulesDir, mdcFileName);

            console.log(`  处理: ${file} -> ${mdcFileName}`);

            try {
                // 读取 md 文件内容
                const mdContent = fs.readFileSync(mdPath, 'utf8');

                // 转换为 mdc 格式
                const mdcContent = convertMdToMdc(mdContent);

                // 写入 mdc 文件
                fs.writeFileSync(mdcPath, mdcContent, 'utf8');

                console.log(`    ✓ 成功生成: ${mdcFileName}`);
            } catch (error) {
                console.error(`    ✗ 处理文件 ${file} 时出错:`, error.message);
            }
        });

        console.log('\n生成完成！');
        console.log(`输出目录: ${cursorRulesDir}`);

    } catch (error) {
        console.error('生成过程中出错:', error.message);
        process.exit(1);
    }
}

// 如果直接运行此文件，则执行生成函数
if (import.meta.url === `file://${process.argv[1]}`) {
    generateCursorRules();
}
