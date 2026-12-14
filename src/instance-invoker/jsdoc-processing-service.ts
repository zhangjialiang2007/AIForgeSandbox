import { JSDocUtil, JSDocParseResult, JSDocExportType, JSDocParseError } from 'ai-forge-parser';
import { TypeConversionService } from './type-conversion-service';

/**
 * JSDoc Processing Service for handling JSDoc parsing and type conversion application
 * JSDoc处理服务，用于处理JSDoc解析和类型转换应用
 */
export class JSDocProcessingService {
	private typeConversionService: TypeConversionService;

	constructor(typeConversionService: TypeConversionService) {
		this.typeConversionService = typeConversionService;
	}

	/**
	 * 解析方法的JSDoc注释
	 * @param jsdocContent 方法的JSDoc注释内容
	 * @param classDescription 类描述（用于获取typedef信息）
	 * @returns JSDoc解析结果
	 */
	parseMethodJSDoc(jsdocContent: string, classDescription: string): JSDocParseResult {
		const result: JSDocParseResult = {
			description: '',
			exportType: JSDocExportType.Function,
			params: [],
			typedefs: []
		};

		// 首先解析类级别的typedef定义
		if (classDescription) {
			const typedefRegex = /(\/\*\*[\s\S]*?@typedef[\s\S]*?\*\/)/g;
			let match;
			while ((match = typedefRegex.exec(classDescription)) !== null) {
				JSDocUtil.parseTypedefFromBlock(match[1], result);
			}
		}

		// 解析方法的JSDoc注释
		this.parseMethodJSDocBlock(jsdocContent, result);

		return result;
	}

	/**
	 * 解析单个方法的JSDoc块
	 * @param jsdocBlock JSDoc块内容
	 * @param result 解析结果对象
	 */
	private parseMethodJSDocBlock(jsdocBlock: string, result: JSDocParseResult): void {
		// 重置描述，确保不受之前解析的typedef影响
		result.description = '';

		// 提取描述 - 获取第一行非标签内容作为描述
		const lines = jsdocBlock.split('\n');
		let description = '';
		let inDescription = false;

		for (const line of lines) {
			const trimmedLine = line.trim();

			if (trimmedLine === '/**') {
				inDescription = true;
				continue;
			}

			if (trimmedLine === '*/' || trimmedLine.startsWith('* @')) {
				break;
			}

			if (inDescription && trimmedLine.startsWith('*')) {
				const content = trimmedLine.substring(1).trim();
				if (content && !content.startsWith('@')) {
					if (description) {
						description += ' ';
					}
					description += content;
				}
			}
		}

		result.description = description;

		// 解析参数
		this.parseParameters(jsdocBlock, result);

		// 解析返回值
		this.parseReturns(jsdocBlock, result);

		// 解析导出类型（function/class）
		this.parseExportType(jsdocBlock, result);
	}

	/**
	 * 验证参数名是否是有效的 JavaScript 标识符或 JSDoc 嵌套属性格式
	 * @private
	 * @param paramName 参数名
	 * @returns 是否是有效的标识符
	 */
	private isValidParameterName(paramName: string): boolean {
		// 检查是否包含中文字符（中文字符通常表示这是描述而不是参数名）
		const chineseRegex = /[\u4e00-\u9fa5]/;
		if (chineseRegex.test(paramName)) {
			return false;
		}

		// JSDoc 支持嵌套属性格式，如 objectParam.nested.value
		// 允许点号（.）分隔的嵌套属性路径
		const parts = paramName.split('.');

		// 每个部分都必须是有效的 JavaScript 标识符
		const identifierRegex = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
		for (const part of parts) {
			if (!identifierRegex.test(part)) {
				return false;
			}
		}

		return true;
	}

	/**
	 * 解析参数
	 * @param jsdocBlock JSDoc块内容
	 * @param result 解析结果对象
	 * @throws {Error} 当参数名无效时抛出错误
	 */
	private parseParameters(jsdocBlock: string, result: JSDocParseResult): void {
		const paramRegex = /@param\s+{([^}]+)}\s+([^\s]+)(?:\s*-\s*(.*))?/g;
		let match;

		while ((match = paramRegex.exec(jsdocBlock)) !== null) {
			const [, type, name, description] = match;

			// 处理参数名（正确处理可选参数和默认值）
			let paramName = name;
			let isOptional = false;
			let defaultValue: string | undefined;

			// 检查是否是可选参数 [paramName] 或 [paramName=defaultValue]
			if (paramName.startsWith('[') && paramName.endsWith(']')) {
				isOptional = true;
				// 提取[]内内容
				const paramContent = paramName.slice(1, -1).trim();
				// 查找第一个=，移除默认值部分
				const eqIdx = paramContent.indexOf('=');
				if (eqIdx !== -1) {
					paramName = paramContent.slice(0, eqIdx).trim();
					defaultValue = paramContent.slice(eqIdx + 1).trim();
				} else {
					paramName = paramContent;
				}
			} else if (paramName.includes('?')) {
				// 处理 paramName? 格式
				isOptional = true;
				paramName = paramName.replace('?', '');
			}

			// 验证参数名是否是有效的标识符
			if (!this.isValidParameterName(paramName)) {
				throw new JSDocParseError(
					`JSDoc @param tag missing valid parameter name. In "@param {${type.trim()}} ${name}", ` +
					`"${name}" is not a valid JavaScript identifier. Correct format should be "@param {${type.trim()}} paramName ${description || 'description'}"`,
					name
				);
			}

			result.params.push({
				name: paramName,
				type: type.trim(),
				description: description ? description.trim() : '',
				required: !isOptional,
				default: defaultValue
			});
		}
	}

	/**
	 * 解析返回值
	 * @param jsdocBlock JSDoc块内容
	 * @param result 解析结果对象
	 */
	private parseReturns(jsdocBlock: string, result: JSDocParseResult): void {
		const returnRegex = /@returns?\s+{([^}]+)}(?:\s+(.*))?/;
		const match = jsdocBlock.match(returnRegex);

		if (match) {
			const [, type, description] = match;
			result.returns = {
				type: [{
					name: 'result',
					type: type.trim(),
					description: description ? description.trim() : '',
					required: true
				}],
				description: description ? description.trim() : ''
			};
		}
	}

	/**
	 * 解析运行时类型
	 * @param jsdocBlock JSDoc块内容
	 * @param result 解析结果对象
	 */
	private parseExportType(jsdocBlock: string, result: JSDocParseResult): void {
		const match = jsdocBlock.match(/@export\s+(function|class)/);
		if (match) {
			result.exportType = match[1] === 'class' ? JSDocExportType.Class : JSDocExportType.Function;
		}
	}

	/**
	 * 应用类型转换器到JSDoc解析结果
	 * @param parseResult JSDoc解析结果
	 * @returns 应用类型转换后的解析结果
	 */
	applyTypeConversionsToParseResult(parseResult: JSDocParseResult): JSDocParseResult {
		// 创建解析结果的深拷贝以避免修改原始数据
		const convertedResult = JSON.parse(JSON.stringify(parseResult));

		// 应用类型转换到参数
		if (convertedResult.params && Array.isArray(convertedResult.params)) {
			for (const param of convertedResult.params) {
				if (param.type) {
					const converter = this.typeConversionService.getTypeConverter(param.type);
					if (converter && converter.inputConverter) {
						// 对于 Schema 生成，使用 baseType 确保能正确理解参数类型
						// baseType 是 JSON Schema 兼容的基础类型（string, number, boolean, object, array）
						param.type = converter.baseType;
						// 添加转换器信息到参数描述中
						if (converter.description) {
							param.description = param.description
								? `${param.description} (${converter.description})`
								: converter.description;
						}
					}
				}
			}
		}

		// 应用类型转换到返回值
		if (convertedResult.returns) {
			// 处理返回值类型转换 - 返回值结构: { type: [...], description: '...' }
			if (convertedResult.returns.type && Array.isArray(convertedResult.returns.type)) {
				// JSDoc解析结果格式：{ type: [{ name, type, description, required }], description }
				for (const returnItem of convertedResult.returns.type) {
					if (returnItem.type) {
						const converter = this.typeConversionService.getTypeConverter(returnItem.type);
						if (converter && converter.outputConverter) {
							// 对于 Schema 生成，使用 baseType 确保能正确理解返回值类型
							returnItem.type = converter.baseType;
							// 添加转换器信息到返回值描述中
							if (converter.description) {
								returnItem.description = returnItem.description
									? `${returnItem.description} (${converter.description})`
									: converter.description;
							}
						}
					}
				}
			} else if (typeof convertedResult.returns === 'string') {
				// 简单字符串类型
				const converter = this.typeConversionService.getTypeConverter(convertedResult.returns);
				if (converter && converter.outputConverter) {
					convertedResult.returns = converter.baseType;
				}
			} else if (convertedResult.returns.type && typeof convertedResult.returns.type === 'string') {
				// 对象格式的返回值：{ type: 'string', description: '...' }
				const converter = this.typeConversionService.getTypeConverter(convertedResult.returns.type);
				if (converter && converter.outputConverter) {
					convertedResult.returns.type = converter.baseType;
					if (converter.description) {
						convertedResult.returns.description = convertedResult.returns.description
							? `${convertedResult.returns.description} (${converter.description})`
							: converter.description;
					}
				}
			}
		}

		return convertedResult;
	}
}
