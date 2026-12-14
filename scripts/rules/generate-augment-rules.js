#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 项目根目录
const projectRoot = path.join(__dirname, '..', '..');
const rulesDir = path.join(projectRoot, 'rules');
const augmentRulesDir = path.join(projectRoot, '.augment', 'rules');

// 确保 .augment/rules 目录存在
if (!fs.existsSync(augmentRulesDir)) {
    fs.mkdirSync(augmentRulesDir, { recursive: true });
} else {
    // 清空目标目录，避免残留文件
    const existingFiles = fs.readdirSync(augmentRulesDir);
    existingFiles.forEach(file => {
        const filePath = path.join(augmentRulesDir, file);
        fs.unlinkSync(filePath);
    });
}

// 主函数
export function generateAugmentRules() {
    console.log('开始生成 .augment/rules 文件...');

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
            const augmentPath = path.join(augmentRulesDir, file);

            console.log(`  处理: ${file} -> ${file}`);

            try {
                // 直接拷贝文件内容
                const mdContent = fs.readFileSync(mdPath, 'utf8');
                fs.writeFileSync(augmentPath, mdContent, 'utf8');

                console.log(`    ✓ 成功生成: ${file}`);
            } catch (error) {
                console.error(`    ✗ 处理文件 ${file} 时出错:`, error.message);
            }
        });

        console.log('\n生成完成！');
        console.log(`输出目录: ${augmentRulesDir}`);

    } catch (error) {
        console.error('生成过程中出错:', error.message);
        process.exit(1);
    }
}

// 如果直接运行此文件，则执行生成函数
if (import.meta.url === `file://${process.argv[1]}`) {
    generateAugmentRules();
}
