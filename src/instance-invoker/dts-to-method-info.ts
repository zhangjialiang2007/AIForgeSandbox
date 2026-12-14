/**
 * 将 dts-parser 的 DTSMethodInfo 转换为 InstanceInvoker 使用的 InstanceMethodInfo。
 * 用于从 .d.ts 内容填充接口描述，供沙箱编译检测使用。
 * 支持将参数/返回值中对 interface 的引用展开为带 properties/required 的 schema，便于编译阶段做参数与返回值形状检测。
 */

import type { DTSMethodInfo, DTSFunctionParameter, InterfaceDeclaration } from 'ai-forge-parser';
import type { InstanceMethodInfo } from './types';

export type InterfacesMap = Map<string, InterfaceDeclaration>;

/** 将 DTS 类型字符串映射为 JSON Schema 的 type */
function dtsTypeToJsonSchemaType(dtsType: string): string {
	const t = dtsType.trim();
	if (/^string$/i.test(t)) {
		return 'string';
	}
	if (/^number$/i.test(t)) {
		return 'number';
	}
	if (/^boolean$/i.test(t)) {
		return 'boolean';
	}
	if (/^void|undefined$/i.test(t)) {
		return 'undefined';
	}
	if (/^Promise\s*</.test(t) || /^Promise\s*$/i.test(t)) {
		return 'object';
	}
	return 'object';
}

/** 从接口属性列表生成 JSON Schema 的 properties 与 required（用于展开 interface 依赖） */
function interfaceToSchemaProperties(decl: InterfaceDeclaration): {
	properties: Record<string, { type: string; description?: string }>;
	required: string[];
} {
	const properties: Record<string, { type: string; description?: string }> = {};
	const required: string[] = [];
	for (const prop of decl.properties) {
		properties[prop.name] = {
			type: dtsTypeToJsonSchemaType(prop.type),
			...(prop.description ? { description: prop.description } : {})
		};
		const optional = prop.modifiers?.optional === true;
		if (!optional) {
			required.push(prop.name);
		}
	}
	return { properties, required };
}

/** 解析类型名：Promise<X> -> X，否则返回原串 trim */
function unwrapPromiseOrType(typeStr: string): string {
	const t = typeStr.trim();
	const m = /^Promise\s*<\s*([^>]+)\s*>$/.exec(t);
	return m ? m[1].trim() : t;
}

/** 单个参数类型是否指向已知 interface（仅简单类型名，不含泛型） */
function resolveParamSchema(
	p: DTSFunctionParameter,
	interfacesMap: InterfacesMap
): { type: string; properties?: Record<string, { type: string; description?: string }>; required?: string[] } {
	const typeName = p.type.trim();
	const decl = interfacesMap.get(typeName);
	if (decl) {
		const { properties, required } = interfaceToSchemaProperties(decl);
		return { type: 'object', properties, required };
	}
	return { type: dtsTypeToJsonSchemaType(p.type) };
}

/** 从 DTS 参数列表构建 inputJsonSchema，参数类型若为 interface 则展开 properties/required */
function buildInputJsonSchema(
	parameters: DTSFunctionParameter[],
	interfacesMap?: InterfacesMap
): string {
	const properties: Record<string, { type: string; description?: string; properties?: Record<string, unknown>; required?: string[] }> = {};
	const required: string[] = [];
	for (const p of parameters) {
		const schema = interfacesMap ? resolveParamSchema(p, interfacesMap) : { type: dtsTypeToJsonSchemaType(p.type) };
		properties[p.name] = {
			type: schema.type,
			...(p.description ? { description: p.description } : {}),
			...(schema.properties ? { properties: schema.properties } : {}),
			...(schema.required ? { required: schema.required } : {})
		};
		if (!p.optional) {
			required.push(p.name);
		}
	}
	return JSON.stringify({
		type: 'object',
		properties,
		required
	});
}

/** 从 DTS 返回类型构建 outputJsonSchema；若为 Promise<InterfaceName> 则展开 interface 的 properties/required */
function buildOutputJsonSchema(returnType: string, interfacesMap?: InterfacesMap): string {
	const inner = unwrapPromiseOrType(returnType);
	const decl = interfacesMap?.get(inner);
	if (decl) {
		const { properties, required } = interfaceToSchemaProperties(decl);
		return JSON.stringify({ type: 'object', properties, required });
	}
	const type = dtsTypeToJsonSchemaType(returnType);
	return JSON.stringify({ type });
}

/**
 * 将单个 DTS 方法信息转换为 InstanceMethodInfo。
 * @param dts 方法声明
 * @param interfacesMap 可选，同一 d.ts 中的 interface 声明，用于展开参数/返回值中对 interface 的引用，供编译检测使用
 */
export function dtsMethodToInstanceMethodInfo(
	dts: DTSMethodInfo,
	interfacesMap?: InterfacesMap
): InstanceMethodInfo {
	const originalParameterTypes: Record<string, string> = {};
	for (const p of dts.parameters) {
		originalParameterTypes[p.name] = p.type;
	}
	const isAsync = /Promise\s*</.test(dts.returnType) || /^Promise\s*$/i.test(dts.returnType.trim());
	return {
		name: dts.name,
		description: dts.description ?? '',
		inputJsonSchema: buildInputJsonSchema(dts.parameters, interfacesMap),
		outputJsonSchema: buildOutputJsonSchema(dts.returnType, interfacesMap),
		isAsync,
		originalParameterTypes
	};
}
