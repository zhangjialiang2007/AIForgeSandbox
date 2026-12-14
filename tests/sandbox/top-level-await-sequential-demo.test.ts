/**
 * Repro: "await is only valid in async functions and the top level bodies of modules"
 *
 * This should run in sandbox because we always wrap user code in an async IIFE.
 * If checkpoint injection or wrapping breaks, execution will throw a syntax error.
 */

import { ScriptSandbox } from '@/sandbox';

describe('Top-level await demo should execute', () => {
	it('executes code containing top-level await (sequential await style)', async () => {
		const sandbox = new ScriptSandbox();

		const code = `
console.log('start');

function notAsync() {
  return 1;
}

async function run() {
  const x = notAsync();
  await Promise.resolve();
  return x + 1;
}

const r = await run();
return r;
`;

		const result = await sandbox.executeCode(code, { name: 'top-level-await-seq-demo' });
		expect(result.executionStatus).toBe('completed');
		expect(result.error).toBeUndefined();
		expect(result.value).toBe(2);
	});
});

