/**
 * 对象字面量展开 `{ a, ...b }`：解析器与沙箱编译。
 * 重现：Parse error: Expected property name. Got '...'
 */

import { JsLexer, JsParser, ASTNodeType } from 'ai-forge-parser';
import { createSandbox } from '@/sandbox';

describe('Object spread in object literal { x, ...y }', () => {
	describe('parser', () => {
		let lexer: JsLexer;
		let parser: JsParser;

		beforeEach(() => {
			lexer = new JsLexer();
			parser = new JsParser();
		});

		it('parses shorthand property plus object spread', () => {
			lexer.setInput('const o = { location, ...weatherResult };');
			const ast = parser.parse(lexer.tokenize());

			expect(ast.body.length).toBe(1);
			const decl = ast.body[0];
			expect(decl.type).toBe(ASTNodeType.VARIABLE_DECLARATION);
			const init = (decl as { declarations: { init?: { type: string; properties: { type: string }[] } }[] })
				.declarations[0].init;
			expect(init?.type).toBe(ASTNodeType.OBJECT_EXPRESSION);
			const props = init?.properties ?? [];
			expect(props.length).toBe(2);
			expect(props[0].type).toBe(ASTNodeType.PROPERTY);
			expect(props[1].type).toBe(ASTNodeType.SPREAD_ELEMENT);
		});

		it('parses multiple spreads in one object', () => {
			lexer.setInput('const x = { ...a, ...b };');
			const ast = parser.parse(lexer.tokenize());
			const init = (ast.body[0] as { declarations: { init?: { properties: { type: string }[] } }[] })
				.declarations[0].init;
			expect(init?.properties?.length).toBe(2);
			expect(init?.properties?.every((p) => p.type === ASTNodeType.SPREAD_ELEMENT)).toBe(true);
		});
	});

	describe('sandbox compile', () => {
		it('compiles async map + Promise.all + filter with object spread in return', () => {
			const sandbox = createSandbox();
			const code = `
const locations = ["Sanya", "Qingdao", "Xiamen", "Zhuhai"];
const weatherPromises = locations.map(async location => {
  const weatherResult = await SKILLS.weather.getWeather(location);
  return { location, ...weatherResult };
});
const weatherResults = await Promise.all(weatherPromises);
const suitableLocations = weatherResults.filter(result => result.temperature !== null && result.humidity !== undefined && result.humidity < 70);
return suitableLocations;
`;

			const result = sandbox.compile(code, {
				name: 'object_spread_literal_compile',
				sourceURL: 'object-spread-literal.test.js',
				globals: {
					SKILLS: {}
				}
			});

			expect(result.success).toBe(true);
			if (!result.success) {
				expect(result.error?.message).toBeUndefined();
			}
		});
	});
});

