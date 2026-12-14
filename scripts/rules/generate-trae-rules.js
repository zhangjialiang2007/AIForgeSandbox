#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 项目根目录
const projectRoot = path.join(__dirname, '..', '..');
const rulesDir = path.join(projectRoot, 'rules');
const traeRulesDir = path.join(projectRoot, '.trae', 'rules');

// 确保 .trae/rules 目录存在
if (!fs.existsSync(traeRulesDir)) {
    fs.mkdirSync(traeRulesDir, { recursive: true });
} else {
    // 清空目标目录，避免残留文件
    const existingFiles = fs.readdirSync(traeRulesDir);
    existingFiles.forEach(file => {
        const filePath = path.join(traeRulesDir, file);
        fs.unlinkSync(filePath);
    });
}

function extractTitleFromMarkdown(mdContent) {
    // 移除 front matter（兼容 Windows/Unix 换行）
    const content = mdContent.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    const lines = content.split(/\r?\n/);
    for (const line of lines) {
        const match = line.match(/^#\s+(.+)/);
        if (match) {
            return match[1].trim();
        }
    }
    return null;
}

function generateProjectIndex(mdFilesWithTitles) {
    const indexHeader = `---\n` +
        `type: "always_apply"\n` +
        `description: "Trae 项目规则索引与导航"\n` +
        `---\n\n` +
        `# Trae Rules 索引\n\n` +
        `此目录为 Trae 规则文件的集合。每个 \`rules/*.md\` 文档对应一个独立的 Trae 规则文件，便于按需启用与维护。\n\n` +
        `## 规则列表\n\n`;

    const list = mdFilesWithTitles
        .map(({ file, title }) => `- [${title || file}](./${file})`)
        .join('\n');

    const usage = `\n\n## 使用说明\n\n` +
        `- 所有带有 \`type: "always_apply"\` 的规则默认全局适用。\n` +
        `- 标记为 \`type: "agent_requested"\` 的规则在需要时按场景启用。\n` +
        `- 规则文件应与源 \`rules/\` 文档保持同步更新。\n\n` +
        `## 维护建议\n\n` +
        `- 添加新规则时，在 \`rules/\` 目录编写文档，并同步复制到本目录。\n` +
        `- 变更规则内容时，确保两处一致，并更新此索引。\n`;

    return indexHeader + list + usage + '\n';
}

// 主函数
export function generateTraeRules() {
    console.log('开始生成 .trae/rules 文件...');

    try {
        // 读取 rules 目录下的所有 md 文件
        const files = fs.readdirSync(rulesDir);
        const mdFiles = files.filter(file => file.endsWith('.md'));

        if (mdFiles.length === 0) {
            console.log('在 rules 目录中没有找到 .md 文件');
            return;
        }

        console.log(`找到 ${mdFiles.length} 个 .md 文件:`);

        const titles = [];

        mdFiles.forEach(file => {
            const mdPath = path.join(rulesDir, file);
            const traePath = path.join(traeRulesDir, file);

            console.log(`  处理: ${file} -> ${file}`);

            try {
                // 直接拷贝文件内容
                const mdContent = fs.readFileSync(mdPath, 'utf8');
                fs.writeFileSync(traePath, mdContent, 'utf8');

                // 提取用于索引的标题
                const title = extractTitleFromMarkdown(mdContent) || file;
                titles.push({ file, title });

                console.log(`    ✓ 成功生成: ${file}`);
            } catch (error) {
                console.error(`    ✗ 处理文件 ${file} 时出错:`, error.message);
            }
        });

        // 生成/更新索引文件
        const indexContent = generateProjectIndex(titles);
        const indexPath = path.join(traeRulesDir, 'project_rules.md');
        fs.writeFileSync(indexPath, indexContent, 'utf8');
        console.log(`\n✓ 已更新索引: project_rules.md`);

        console.log('\n生成完成！');
        console.log(`输出目录: ${traeRulesDir}`);

    } catch (error) {
        console.error('生成过程中出错:', error.message);
        process.exit(1);
    }
}

// 如果直接运行此文件，则执行生成函数
if (import.meta.url === `file://${process.argv[1]}`) {
    generateTraeRules();
}