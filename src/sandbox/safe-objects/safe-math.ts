/**
 * 安全 Math 对象实现
 * 
 * 提供完整的 Math 对象实现，包含所有标准 JavaScript Math 方法和属性，
 * 适用于 3D 开发和数学计算。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { SafeMathObject } from './types';
import { registerSafeObject } from './registry';

/**
 * 创建类型安全的 Math 对象
 * 包含所有标准 JavaScript Math 方法和属性，适用于 3D 开发和数学计算
 */
export function createSafeMath(): SafeMathObject {
	// 创建一个包含 Math 对象所有安全方法和属性的新对象
	const safeMath: SafeMathObject = {
		// Mathematical constants
		PI: Math.PI,
		E: Math.E,
		LN2: Math.LN2,
		LN10: Math.LN10,
		LOG2E: Math.LOG2E,
		LOG10E: Math.LOG10E,
		SQRT1_2: Math.SQRT1_2,
		SQRT2: Math.SQRT2,

		// Basic arithmetic and rounding
		abs: (x: number) => Math.abs(x),
		ceil: (x: number) => Math.ceil(x),
		floor: (x: number) => Math.floor(x),
		round: (x: number) => Math.round(x),
		trunc: (x: number) => Math.trunc(x),
		sign: (x: number) => Math.sign(x),
		fround: (x: number) => Math.fround(x),

		// Min/max and comparison
		max: (...values: number[]) => Math.max(...values),
		min: (...values: number[]) => Math.min(...values),

		// Power and root functions
		pow: (x: number, y: number) => Math.pow(x, y),
		sqrt: (x: number) => Math.sqrt(x),
		cbrt: (x: number) => Math.cbrt(x),

		// Exponential and logarithmic functions
		exp: (x: number) => Math.exp(x),
		expm1: (x: number) => Math.expm1(x),
		log: (x: number) => Math.log(x),
		log1p: (x: number) => Math.log1p(x),
		log10: (x: number) => Math.log10(x),
		log2: (x: number) => Math.log2(x),

		// Trigonometric functions
		sin: (x: number) => Math.sin(x),
		cos: (x: number) => Math.cos(x),
		tan: (x: number) => Math.tan(x),
		asin: (x: number) => Math.asin(x),
		acos: (x: number) => Math.acos(x),
		atan: (x: number) => Math.atan(x),
		atan2: (y: number, x: number) => Math.atan2(y, x),

		// Hyperbolic functions
		sinh: (x: number) => Math.sinh(x),
		cosh: (x: number) => Math.cosh(x),
		tanh: (x: number) => Math.tanh(x),
		asinh: (x: number) => Math.asinh(x),
		acosh: (x: number) => Math.acosh(x),
		atanh: (x: number) => Math.atanh(x),

		// Utility functions
		random: () => Math.random(),
		hypot: (...values: number[]) => Math.hypot(...values),
		imul: (a: number, b: number) => Math.imul(a, b),
		clz32: (x: number) => Math.clz32(x)
	};

	return safeMath;
}

// 自动注册到注册表
registerSafeObject('Math', createSafeMath);
