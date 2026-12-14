/**
 * Repro for user-reported issue: checkpoint injection introduces `await` into non-async contexts.
 *
 * The script is a simplified version of the "game loop simulator" snippet.
 * Expectation: it should compile + execute successfully in the sandbox.
 */

import { ScriptSandbox } from '@/sandbox';

describe('Game loop sequential-await repro', () => {
	it('executes without introducing await into non-async functions', async () => {
		const sandbox = new ScriptSandbox();

		const code = `
console.log('boot');

let gameState = {
  isRunning: false,
  fps: 2,
  frameCount: 0,
  shouldStop: false
};

class World {
  constructor() {
    this.n = 0;
  }

  // intentionally non-async
  update() {
    // loop inside non-async function must NOT receive await injection
    for (let i = 0; i < 3; i++) {
      this.n += i;
    }
  }

  async run() {
    gameState.isRunning = true;
    while (gameState.isRunning && !gameState.shouldStop) {
      this.update();
      gameState.frameCount++;
      if (gameState.frameCount >= 2) gameState.shouldStop = true;
      await new Promise((r) => setTimeout(r, 1));
    }
    return this.n;
  }
}

const w = new World();
const v = await w.run();
return v;
`;

		const result = await sandbox.executeCode(code, { name: 'game-loop-repro' });
		expect(result.executionStatus).toBe('completed');
		expect(result.error).toBeUndefined();
		expect(result.value).toBe(6); // update adds 3 per frame, 2 frames => 6
	});
});

