import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import alias from '@rollup/plugin-alias';
import json from '@rollup/plugin-json';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { syncSandboxDependencyLibs } from './scripts/bundle/sync-dependency-libs.mjs';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** 与宿主组合加载：不打进 bundle（UMD 下对应全局名与 core/parser 一致） */
const EXTERNAL_PACKAGES = ['ai-forge-core', 'ai-forge-parser'];

const copyDependencyLibsPlugin = {
	name: 'copy-dependency-umds-to-sandbox-dist',
	closeBundle() {
		if (syncSandboxDependencyLibs({ verbose: false })) {
			console.log('[rollup] synced ai-forge-core + ai-forge-parser UMD (+ .map if present) -> dist/');
		}
	}
};

// 基础配置
const baseConfig = {
    input: 'src/index.ts',
    external: EXTERNAL_PACKAGES,
    plugins: [
        alias({
            entries: [{ find: '@', replacement: path.resolve(__dirname, 'src') }]
        }),
        resolve(),
        commonjs(),
        json(),
        typescript({
            tsconfig: './tsconfig.json',
            declaration: true,
            declarationDir: './dist'
        })
    ]
};

// 输出配置
const outputs = [
    {
        file: pkg.browser,
        format: 'umd',
        name: 'AIForgeSandbox'
    },
    {
        file: pkg.main,
        format: 'cjs'
    },
    {
        file: pkg.module,
        format: 'es'
    }
];

// 生成最终配置（仅第一份配置挂拷贝插件）
export default outputs.map((output, index) => ({
    ...baseConfig,
    output: {
        ...output,
        sourcemap: true,
        exports: 'named',
        ...(output.format === 'umd'
            ? {
                  globals: {
                      'ai-forge-core': 'AIForgeCore',
                      'ai-forge-parser': 'AIForgeParser'
                  }
              }
            : {})
    },
    plugins: [
        ...baseConfig.plugins,
        ...(output.format === 'umd'
            ? [
                  terser(),
                  visualizer({
                      filename: 'dist/stats-umd.html',
                      open: false,
                      gzipSize: true,
                      brotliSize: true,
                      template: 'treemap'
                  })
              ]
            : []),
        ...(index === 0 ? [copyDependencyLibsPlugin] : [])
    ]
})); 