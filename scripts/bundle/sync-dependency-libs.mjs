import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const LOG = '[sync-dependency-libs]';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * 将已安装的依赖包 dist 中的 UMD（及 .map）拷入当前包 dist。
 * 单独 clone 本仓库时：通过 npm/pnpm 安装 peer/dependencies 后，从 node_modules 解析包根目录，不依赖相邻 ai-forge-* 源码目录。
 *
 * @param {{
 *   consumerRoot?: string;
 *   dependencyPackageName?: string;
 *   umdFileBase?: string;
 *   verbose?: boolean;
 * }} [opts]
 * @returns {boolean} 是否拷贝成功
 */
export function syncDependencyLibUmd(opts = {}) {
	const verbose = opts.verbose !== false;
	const consumerRoot = opts.consumerRoot ?? path.resolve(scriptDir, '..', '..');
	const dependencyPackageName = opts.dependencyPackageName ?? 'ai-forge-core';
	const umdFileBase = opts.umdFileBase ?? dependencyPackageName;
	const umdFile = `${umdFileBase}.umd.js`;
	const umdMap = `${umdFile}.map`;

	let depRoot;
	try {
		depRoot = path.dirname(
			require.resolve(`${dependencyPackageName}/package.json`, { paths: [consumerRoot] })
		);
	} catch {
		const fromNodeModules = path.join(consumerRoot, 'node_modules', dependencyPackageName);
		const fromSibling = path.resolve(consumerRoot, '..', dependencyPackageName);
		if (existsSync(path.join(fromNodeModules, 'package.json'))) {
			depRoot = fromNodeModules;
		} else if (existsSync(path.join(fromSibling, 'package.json'))) {
			depRoot = fromSibling;
		} else {
			depRoot = fromNodeModules;
		}
	}

	const src = path.join(depRoot, 'dist', umdFile);
	const destDir = path.join(consumerRoot, 'dist');
	const dest = path.join(destDir, umdFile);

	if (!existsSync(src)) {
		console.warn(
			`${LOG} missing ${src} — install and build ${dependencyPackageName} first (dist must contain ${umdFile})`
		);
		return false;
	}

	mkdirSync(destDir, { recursive: true });
	copyFileSync(src, dest);
	if (verbose) console.log(`${LOG} -> ${dest}`);

	const srcMap = path.join(depRoot, 'dist', umdMap);
	const destMap = path.join(destDir, umdMap);
	if (existsSync(srcMap)) {
		copyFileSync(srcMap, destMap);
		if (verbose) console.log(`${LOG} -> ${destMap}`);
	}

	return true;
}

/** 与页面 script 顺序一致：先 core 再 parser */
const DEFAULT_DEPS = ['ai-forge-core', 'ai-forge-parser'];

/**
 * 同步 sandbox 默认依赖的 UMD（及 map）到本包 dist。
 * @param {{
 *   consumerRoot?: string;
 *   dependencyPackageNames?: string[];
 *   verbose?: boolean;
 * }} [opts]
 * @returns {boolean} 是否全部成功
 */
export function syncSandboxDependencyLibs(opts = {}) {
	const verbose = opts.verbose !== false;
	const consumerRoot = opts.consumerRoot ?? path.resolve(scriptDir, '..', '..');
	const deps = opts.dependencyPackageNames ?? DEFAULT_DEPS;
	let allOk = true;
	for (const dependencyPackageName of deps) {
		if (!syncDependencyLibUmd({ consumerRoot, dependencyPackageName, verbose })) {
			allOk = false;
		}
	}
	return allOk;
}

function isMain() {
	const p = process.argv[1];
	if (!p) return false;
	return pathToFileURL(path.resolve(p)).href === import.meta.url;
}

if (isMain()) {
	const ok = syncSandboxDependencyLibs({ verbose: true });
	process.exit(ok ? 0 : 1);
}
