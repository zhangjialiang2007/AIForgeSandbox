/**
 * 常用 JS 模式沙箱覆盖：编译 + 执行。
 * 用于发现解析器/沙箱尚未支持的常见写法。
 */

import { createSandbox, ExecutionStatus } from '@/sandbox';

describe('Sandbox common JS patterns', () => {
	let sandbox: ReturnType<typeof createSandbox>;

	beforeEach(() => {
		sandbox = createSandbox();
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	const expectCompleted = (status: string) => {
		expect(status).toBe(ExecutionStatus.COMPLETED);
	};

	it('nullish coalescing ??', async () => {
		const r = await sandbox.executeCode(`
			const a = null ?? 'fallback';
			const b = undefined ?? 42;
			const c = 0 ?? 99;
			return { a, b, c };
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ a: 'fallback', b: 42, c: 0 });
	});

	it('optional chaining combined with ??', async () => {
		const r = await sandbox.executeCode(`
			const o = { x: { y: 1 } };
			const p = {};
			const a = o?.x?.y ?? -1;
			const b = p?.x?.y ?? -1;
			return { a, b };
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ a: 1, b: -1 });
	});

	it('array literal spread', async () => {
		const r = await sandbox.executeCode(`
			const a = [1, 2];
			const b = [...a, 3, ...a];
			return b;
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual([1, 2, 3, 1, 2]);
	});

	it('function call argument spread', async () => {
		const r = await sandbox.executeCode(`
			function sum(a, b, c) { return a + b + c; }
			const args = [1, 2, 3];
			return sum(...args);
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe(6);
	});

	it('object literal spread execution', async () => {
		const r = await sandbox.executeCode(`
			const base = { a: 1, b: 2 };
			const o = { b: 9, ...base, c: 3 };
			return o;
		`);
		expectCompleted(r.executionStatus);
		// ...base 覆盖前面的 b，随后 c 写入
		expect(r.value).toEqual({ b: 2, a: 1, c: 3 });
	});

	it('template literal with expression', async () => {
		const r = await sandbox.executeCode(`
			const n = 5;
			return \`n=\${n}, double=\${n * 2}\`;
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe('n=5, double=10');
	});

	it('for-of over array', async () => {
		const r = await sandbox.executeCode(`
			let s = 0;
			for (const x of [1, 2, 3]) { s += x; }
			return s;
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe(6);
	});

	it('for-in over object keys', async () => {
		const r = await sandbox.executeCode(`
			const o = { a: 1, b: 2 };
			let keys = '';
			for (const k in o) { keys += k; }
			return keys.length === 2;
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe(true);
	});

	it('destructuring with default value', async () => {
		const r = await sandbox.executeCode(`
			const { x = 10, y = 20 } = { x: 1 };
			return { x, y };
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ x: 1, y: 20 });
	});

	it('object destructuring with rest properties', async () => {
		const r = await sandbox.executeCode(`
			const o = { a: 1, b: 2, c: 3 };
			const { a, ...rest } = o;
			return { a, rest };
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ a: 1, rest: { b: 2, c: 3 } });
	});

	it('logical assignment ||= keeps existing truthy', async () => {
		const r = await sandbox.executeCode(`
			let x = 1;
			x ||= 2;
			let y = 0;
			y ||= 3;
			return { x, y };
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ x: 1, y: 3 });
	});

	it('nullish assignment ??=', async () => {
		const r = await sandbox.executeCode(`
			let x = 1;
			x ??= 2;
			let y = null;
			y ??= 3;
			let z = 0;
			z ??= 4;
			return { x, y, z };
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ x: 1, y: 3, z: 0 });
	});

	it('Promise.allSettled', async () => {
		const r = await sandbox.executeCode(`
			const r = await Promise.allSettled([
				Promise.resolve(1),
				Promise.reject(new Error('x'))
			]);
			return r.length === 2 && r[0].status === 'fulfilled' && r[1].status === 'rejected';
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe(true);
	});

	it('Object.fromEntries', async () => {
		const r = await sandbox.executeCode(`
			return Object.fromEntries([['a', 1], ['b', 2]]);
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ a: 1, b: 2 });
	});

	it('Array.prototype.at', async () => {
		const r = await sandbox.executeCode(`
			const a = [10, 20, 30];
			return a.at(-1);
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe(30);
	});

	it('String.prototype.replaceAll', async () => {
		const r = await sandbox.executeCode(`
			return 'a-a-a'.replaceAll('a', 'b');
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe('b-b-b');
	});

	it('delete operator on object property', async () => {
		const r = await sandbox.executeCode(`
			const o = { a: 1, b: 2 };
			delete o.a;
			return o.b === 2 && o.a === undefined;
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toBe(true);
	});

	it('compound logical assignment &&=', async () => {
		const r = await sandbox.executeCode(`
			let x = 1;
			x &&= 2;
			let y = 0;
			y &&= 3;
			return { x, y };
		`);
		expectCompleted(r.executionStatus);
		expect(r.value).toEqual({ x: 2, y: 0 });
	});
});
