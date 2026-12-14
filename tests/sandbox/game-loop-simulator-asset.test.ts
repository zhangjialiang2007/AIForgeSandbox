import fs from 'node:fs';
import path from 'node:path';

import { ScriptSandbox } from '@/sandbox';

function readFixture(relPathFromTests: string): string {
	return fs.readFileSync(path.join(__dirname, relPathFromTests), 'utf8');
}

describe('asset: game-loop-simulator.js', () => {
	it('executes fixture script in sandbox (with shortened delays)', async () => {
		const sandbox = new ScriptSandbox();

		const raw = readFixture('../assets/template/sandbox-tester/game-loop-simulator.js');

		// Make the long demo finish quickly in tests (keep structure the same).
		const code = raw
			.replace(/setTimeout\(resolve,\s*3000\)/g, 'setTimeout(resolve, 30)')
			.replace(/setTimeout\(resolve,\s*2000\)/g, 'setTimeout(resolve, 20)')
			.replace(/setTimeout\(resolve,\s*5000\)/g, 'setTimeout(resolve, 50)')
			.replace(/fps:\s*2\b/g, 'fps: 50');

		const result = await sandbox.executeCode(code, { name: 'asset-game-loop-simulator' });
		if (result.executionStatus !== 'completed') {
			const err =
				typeof result.error === 'string'
					? result.error
					: (result.error as { message?: string } | undefined)?.message ?? JSON.stringify(result.error);
			throw new Error(`Sandbox execution failed: status=${result.executionStatus}\n${err}`);
		}
		expect(result.error).toBeUndefined();
	});
});

