/**
 * 回归：检查点只能出现在 async 可直接使用 await 的上下文中。
 * 同步类方法（如 pause()）中插入 await __sandbox_checkpoint__ 会导致语法错误。
 */

import { describe, it, expect, beforeEach } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JsLexer, JsParser } from 'ai-forge-parser';
import { CodeInjector } from '../../src/sandbox/code-injector';

/** ts-jest / Jest 注入的 __dirname 指向本文件所在目录 */
declare const __dirname: string;

const taskQueueFixturePath = join(__dirname, '..', 'fixtures', 'checkpoint', 'task-queue-processor.js');

/** 从 searchFrom 起找第一个 `{`，返回与其匹配的完整块（含大括号） */
function extractFirstBraceBlock(source: string, searchFrom: number): string {
	const open = source.indexOf('{', searchFrom);
	if (open < 0) {
		throw new Error('no { after anchor');
	}
	let depth = 0;
	for (let i = open; i < source.length; i++) {
		const c = source[i];
		if (c === '{') {
			depth++;
		} else if (c === '}') {
			depth--;
			if (depth === 0) {
				return source.slice(open, i + 1);
			}
		}
	}
	throw new Error('unbalanced braces');
}

describe('CodeInjector: 检查点不得进入同步方法体', () => {
	let injector: CodeInjector;
	let parser: JsParser;
	let lexer: JsLexer;

	beforeEach(() => {
		injector = new CodeInjector();
		parser = new JsParser();
		lexer = new JsLexer();
	});

	function injectCheckpoints(code: string, instanceName = 'main-script') {
		lexer.setInput(code);
		const ast = parser.parse(lexer.tokenize());
		const result = injector.injectCheckpoints(code, instanceName, ast);
		expect(result.injectedCode).toBeDefined();
		return { ...result, injectedCode: result.injectedCode as string };
	}

	it('同步类方法 pause() 内不应包含 __sandbox_checkpoint__（fixtures task-queue-processor.js）', () => {
		const code = readFileSync(taskQueueFixturePath, 'utf8');
		const { success, injectedCode } = injectCheckpoints(code);
		expect(success).toBe(true);
		const idx = injectedCode.indexOf('pause()');
		expect(idx).toBeGreaterThan(-1);
		const pauseBodyBlock = extractFirstBraceBlock(injectedCode, idx);
		expect(pauseBodyBlock).not.toContain('__sandbox_checkpoint__');
	});

	it('同步类方法与异步方法并存时，仅 async 方法体含检查点', () => {
		const code = `
class TaskQueueProcessor {
	async start() {
		await this.run();
	}
	pause() {
		if (!queueState.isProcessing) {
			return;
		}
		queueState.isPaused = !queueState.isPaused;
	}
	run() {}
}
`;
		const { success, injectedCode } = injectCheckpoints(code);
		expect(success).toBe(true);

		const pauseIdx = injectedCode.indexOf('pause()');
		expect(pauseIdx).toBeGreaterThan(-1);
		const pauseBlock = extractFirstBraceBlock(injectedCode, pauseIdx);
		expect(pauseBlock).not.toContain('__sandbox_checkpoint__');

		const startIdx = injectedCode.indexOf('async start()');
		expect(startIdx).toBeGreaterThan(-1);
		const startBlock = extractFirstBraceBlock(injectedCode, startIdx);
		expect(startBlock).toContain('__sandbox_checkpoint__');
	});

	it('顶层同步 function 不应含 await 检查点', () => {
		const code = `
function pause() {
	if (!running) { return; }
	running = false;
}
async function main() {
	await pause();
}
`;
		const { success, injectedCode } = injectCheckpoints(code);
		expect(success).toBe(true);
		const pauseIdx = injectedCode.indexOf('function pause()');
		const pauseBlock = extractFirstBraceBlock(injectedCode, pauseIdx);
		expect(pauseBlock).not.toContain('__sandbox_checkpoint__');
	});

	it('对象字面量中的同步方法 pause() 不应含检查点', () => {
		const code = `
const processor = {
	async start() {
		await 1;
	},
	pause() {
		if (!ok) { return; }
		ok = false;
	}
};
`;
		const { success, injectedCode } = injectCheckpoints(code);
		expect(success).toBe(true);
		const pauseIdx = injectedCode.indexOf('pause()');
		expect(pauseIdx).toBeGreaterThan(-1);
		const pauseBlock = extractFirstBraceBlock(injectedCode, pauseIdx);
		expect(pauseBlock).not.toContain('__sandbox_checkpoint__');
	});
});
