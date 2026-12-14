#!/usr/bin/env node

import { generateCursorRules } from './generate-cursor-rules.js';
import { generateAugmentRules } from './generate-augment-rules.js';
import { generateTraeRules } from './generate-trae-rules.js';

// 解析命令行参数
const args = process.argv.slice(2);
const command = args[0];

// 命令映射
const commands = {
    'cursor': generateCursorRules,
    'augment': generateAugmentRules,
    'trae': generateTraeRules,
    'all': () => {
        console.log('生成所有 IDE 的 rules...');
        generateCursorRules();
        generateAugmentRules();
        generateTraeRules();
        // 将来可以添加其他 IDE 的生成函数
        // generateVscodeRules();
        // generateJetbrainsRules();
    }
};

// 显示帮助信息
function showHelp() {
    console.log(`
Rules 生成器

用法:
  node scripts/rules/index.js <command>

可用命令:
  cursor    生成 Cursor IDE 的 rules (.mdc 文件)
  augment   生成 Augment Code 的 rules (.md 文件)
  all       生成所有支持的 IDE 的 rules
  help      显示此帮助信息

示例:
  node scripts/rules/index.js cursor
  node scripts/rules/index.js augment
  node scripts/rules/index.js all
`);
}

// 主函数
function main() {
    if (!command || command === 'help') {
        showHelp();
        return;
    }

    const commandFunction = commands[command];
    if (!commandFunction) {
        console.error(`未知命令: ${command}`);
        console.log('使用 "help" 查看可用命令');
        process.exit(1);
    }

    try {
        commandFunction();
    } catch (error) {
        console.error('执行命令时出错:', error.message);
        process.exit(1);
    }
}

// 运行主函数
main();
