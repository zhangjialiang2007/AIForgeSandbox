/**
 * 安全对象类型定义
 * 
 * 所有安全内置对象的类型定义，供外部使用。
 * 实现代码通过工厂函数解耦，外部不需要知道具体实现。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { NativeObject, NativeFunction, SandboxValue } from '../types';

/**
 * 安全的内置对象类型定义 - 完整的 Math 对象接口
 * 包含所有标准 JavaScript Math 方法和属性，适用于 3D 开发和数学计算
 */
export interface SafeMathObject extends NativeObject {
	// Mathematical constants
	readonly PI: number;
	readonly E: number;
	readonly LN2: number;
	readonly LN10: number;
	readonly LOG2E: number;
	readonly LOG10E: number;
	readonly SQRT1_2: number;
	readonly SQRT2: number;

	// Basic arithmetic and rounding
	abs(x: number): number;
	ceil(x: number): number;
	floor(x: number): number;
	round(x: number): number;
	trunc(x: number): number;
	sign(x: number): number;
	fround(x: number): number;

	// Min/max and comparison
	max(...values: number[]): number;
	min(...values: number[]): number;

	// Power and root functions
	pow(x: number, y: number): number;
	sqrt(x: number): number;
	cbrt(x: number): number;

	// Exponential and logarithmic functions
	exp(x: number): number;
	expm1(x: number): number;
	log(x: number): number;
	log1p(x: number): number;
	log10(x: number): number;
	log2(x: number): number;

	// Trigonometric functions
	sin(x: number): number;
	cos(x: number): number;
	tan(x: number): number;
	asin(x: number): number;
	acos(x: number): number;
	atan(x: number): number;
	atan2(y: number, x: number): number;

	// Hyperbolic functions
	sinh(x: number): number;
	cosh(x: number): number;
	tanh(x: number): number;
	asinh(x: number): number;
	acosh(x: number): number;
	atanh(x: number): number;

	// Utility functions
	random(): number;
	hypot(...values: number[]): number;
	imul(a: number, b: number): number;
	clz32(x: number): number;

	// Allow additional properties for extensibility
	[key: string]: unknown;
}

/**
 * 安全的 JSON 对象类型定义
 */
export interface SafeJSONObject extends NativeObject {
	parse(text: string, reviver?: (key: string, value: unknown) => unknown): unknown;
	stringify(value: unknown, replacer?: (key: string, value: unknown) => unknown, space?: string | number): string;
}

/**
 * 安全的 Date 构造函数类型定义
 */
export interface SafeDateConstructor extends NativeFunction {
	new(): Date;
	new(value: number | string): Date;
	new(year: number, month: number, date?: number, hours?: number, minutes?: number, seconds?: number, ms?: number): Date;
	(): string;
	now(): number;
	parse(s: string): number;
	UTC(year: number, month: number, date?: number, hours?: number, minutes?: number, seconds?: number, ms?: number): number;
}

/**
 * 沙箱控制台接口
 */
export interface SandboxConsole extends NativeObject {
	log: (...args: SandboxValue[]) => void;
	warn: (...args: SandboxValue[]) => void;
	error: (...args: SandboxValue[]) => void;
}

/**
 * 支持的安全对象类型名称
 */
export type SafeObjectType = 'Math' | 'JSON' | 'Date' | 'Console' | 'parseInt' | 'parseFloat' | 'isNaN' | 'isFinite';
