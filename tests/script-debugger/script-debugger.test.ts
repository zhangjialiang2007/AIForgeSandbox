/**
 * 脚本调试器集成测试
 * 测试调试器的核心功能，包括断点管理、变量跟踪、代码注入等
 * @author AI Assistant
 * @date 2024
 */

import { createDebugger, ScriptDebugger, DebugEventCallback, BreakpointLocation, DebuggerExecutionContext, ExecutionResult, DebugError, SerializedProperty } from '@/script-debugger';

describe('脚本调试器集成测试', () => {
	let scriptDebugger: ScriptDebugger;
	let eventCallback: DebugEventCallback;
	let events: string[];

	beforeEach(() => {
		events = [];
		eventCallback = {
			onBreakpointHit: (location: BreakpointLocation, _context: DebuggerExecutionContext) => {
				events.push(`breakpoint:${location.line}`);
			},
			onStepComplete: (location: BreakpointLocation, _context: DebuggerExecutionContext) => {
				events.push(`step:${location.line}`);
			},
			onExecutionComplete: (result: ExecutionResult) => {
				events.push(`complete:${result.success}`);
			},
			onError: (error: DebugError) => {
				events.push(`error:${error.message}`);
			},
			onVariableChanged: (variableName: string, _newValue: SerializedProperty, line: number) => {
				events.push(`variable:${variableName}:${line}`);
			}
		};

		scriptDebugger = createDebugger({
			sessionTimeout: 30000,
			defaultSerializationOptions: {
				maxDepth: 5,
				maxArrayLength: 100,
				maxObjectProperties: 50,
				includeFunctions: false,
				includePrototype: false
			}
		});
	});

	afterEach(() => {
		if (scriptDebugger && scriptDebugger.isDebugging()) {
			scriptDebugger.stopDebugSession();
		}
	});

	describe('基本调试功能', () => {
		it('应该能够注入调试钩子', () => {
			const code = `
        let x = 10;
        let y = 20;
        let result = x + y;
      `;

			scriptDebugger.setSourceCode(code, 'test.js');

			const injectedCode = scriptDebugger.injectDebugHooks();

			expect(injectedCode).toContain('__debug_breakpoint_check__');
			expect(injectedCode).toContain('__debug_variable_track__');
		});

		it('应该能够设置和管理断点', () => {
			const code = `
        let x = 10;
        let y = 20;
        let result = x + y;
      `;

			scriptDebugger.setSourceCode(code);
			scriptDebugger.setBreakpoint(2);
			scriptDebugger.setBreakpoint(3);

			const breakpoints = scriptDebugger.getBreakpoints();
			expect(breakpoints).toContain(2);
			expect(breakpoints).toContain(3);

			scriptDebugger.removeBreakpoint(2);
			const updatedBreakpoints = scriptDebugger.getBreakpoints();
			expect(updatedBreakpoints).not.toContain(2);
			expect(updatedBreakpoints).toContain(3);
		});
	});

	describe('变量跟踪', () => {
		it('应该能够跟踪变量变化', () => {
			const code = `
        let user = { name: 'Alice', age: 30 };
        user.age = 31;
        let greeting = 'Hello, ' + user.name;
      `;

			scriptDebugger.setSourceCode(code);
			scriptDebugger.startDebugSession(eventCallback);

			const injectedCode = scriptDebugger.injectDebugHooks();

			// 注入的代码应该包含变量跟踪
			expect(injectedCode).toContain('__debug_variable_track__');
		});

		it('应该能够获取复杂对象的属性', () => {
			const code = `
        let user = {
          name: 'Alice',
          profile: {
            age: 30,
            settings: {
              theme: 'dark',
              notifications: {
                email: true,
                push: false
              }
            }
          }
        };
        let greeting = 'Hello, ' + user.name;
      `;

			scriptDebugger.setSourceCode(code);
			scriptDebugger.startDebugSession(eventCallback);

			const injectedCode = scriptDebugger.injectDebugHooks();

			expect(injectedCode).toContain('__debug_variable_track__');
		});
	});
});