import { CodeInjector } from '@/sandbox/code-injector';
import { ScriptSandbox } from '@/sandbox/script-sandbox';
import { JsParser, JsLexer } from 'ai-forge-parser';

describe('复杂异步操作测试', () => {
	let codeInjector: CodeInjector;
	let sandbox: ScriptSandbox;
	let parser: JsParser;
	let lexer: JsLexer;

	// 辅助函数：安全地注入检查点
	const injectCheckpointsWithAST = (code: string, instanceName: string) => {
		lexer.setInput(code);
		const tokens = lexer.tokenize();
		const ast = parser.parse(tokens);
		return codeInjector.injectCheckpoints(code, instanceName, ast);
	};

	beforeEach(() => {
		codeInjector = new CodeInjector();
		sandbox = new ScriptSandbox();
		parser = new JsParser();
		lexer = new JsLexer();
	});

	afterEach(async () => {
		// ScriptSandbox 不需要手动清理
	});

	describe('Promise 和 async/await 复杂场景', () => {
		it('应该正确处理复杂的 Promise 和 async/await 代码', async () => {
			const complexAsyncCode = `
// 测试 Promise 和 async/await
console.log('🔄 开始异步操作测试...');

// 测试基础 Promise
console.log('\\n1. 基础 Promise 测试:');

const simplePromise = new Promise((resolve, reject) => {
    setTimeout(() => {
        resolve('Promise 在 500ms 后解决');
    }, 500);
});

simplePromise.then(result => {
    console.log('✅', result);
});

// 测试 Promise.resolve 和 Promise.reject
console.log('\\n2. Promise.resolve 和 Promise.reject 测试:');

Promise.resolve('立即解决的 Promise')
    .then(result => console.log('✅', result));

Promise.reject(new Error('立即拒绝的 Promise'))
    .catch(error => console.log('❌ 捕获拒绝:', error.message));

// 测试 Promise 链
console.log('\\n3. Promise 链测试:');

Promise.resolve(10)
    .then(value => {
        console.log('Promise 链步骤1:', value);
        return value * 2;
    })
    .then(value => {
        console.log('Promise 链步骤2:', value);
        return value + 5;
    })
    .then(value => {
        console.log('Promise 链最终结果:', value);
    })
    .catch(error => console.error('Promise 链错误:', error));

// 测试 async/await
async function asyncOperationTest() {
    console.log('\\n4. async/await 测试:');
    
    try {
        // 测试 await Promise.resolve
        const result1 = await Promise.resolve('await Promise.resolve 测试成功');
        console.log('✅', result1);
        
        // 测试 await 延时操作
        const result2 = await new Promise(resolve => {
            setTimeout(() => resolve('延时 300ms 完成'), 300);
        });
        console.log('✅', result2);
        
        // 测试 await Promise.reject 的处理
        try {
            await Promise.reject(new Error('await Promise.reject 测试'));
        } catch (error) {
            console.log('✅ await Promise.reject 错误处理成功:', error.message);
        }
        
        return 'async 函数执行完成';
    } catch (error) {
        console.error('❌ async 函数错误:', error.message);
    }
}

// 测试 Promise.all
async function promiseAllTest() {
    console.log('\\n5. Promise.all 测试:');
    
    const promises = [
        Promise.resolve('任务1完成'),
        Promise.resolve('任务2完成'),
        new Promise(resolve => setTimeout(() => resolve('任务3完成'), 200)),
        new Promise(resolve => setTimeout(() => resolve('任务4完成'), 400))
    ];
    
    try {
        const results = await Promise.all(promises);
        console.log('🎯 Promise.all 结果:', results);
    } catch (error) {
        console.error('❌ Promise.all 错误:', error.message);
    }
}

// 测试 Promise.allSettled
async function promiseAllSettledTest() {
    console.log('\\n6. Promise.allSettled 测试:');
    
    const mixedPromises = [
        Promise.resolve('成功的任务'),
        Promise.reject(new Error('失败的任务')),
        new Promise(resolve => setTimeout(() => resolve('延时任务'), 100))
    ];
    
    try {
        const results = await Promise.allSettled(mixedPromises);
        console.log('📊 Promise.allSettled 结果:');
        results.forEach((result, index) => {
            if (result.status === 'fulfilled') {
                console.log(\`  任务\${index + 1}: ✅ \${result.value}\`);
            } else {
                console.log(\`  任务\${index + 1}: ❌ \${result.reason.message}\`);
            }
        });
    } catch (error) {
        console.error('❌ Promise.allSettled 错误:', error.message);
    }
}

// 测试 Promise.race
async function promiseRaceTest() {
    console.log('\\n7. Promise.race 测试:');
    
    const racePromises = [
        new Promise(resolve => setTimeout(() => resolve('快速任务 (100ms)'), 100)),
        new Promise(resolve => setTimeout(() => resolve('慢速任务 (300ms)'), 300)),
        new Promise(resolve => setTimeout(() => resolve('超慢任务 (500ms)'), 500))
    ];
    
    try {
        const winner = await Promise.race(racePromises);
        console.log('🏆 Promise.race 获胜者:', winner);
    } catch (error) {
        console.error('❌ Promise.race 错误:', error.message);
    }
}

// 测试并发控制
async function concurrencyTest() {
    console.log('\\n8. 并发控制测试:');
    
    // 模拟网络请求
    function mockApiCall(id, delay) {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve(\`API \${id} 响应 (\${delay}ms)\`);
            }, delay);
        });
    }
    
    // 并发执行
    const startTime = Date.now();
    const concurrentResults = await Promise.all([
        mockApiCall(1, 200),
        mockApiCall(2, 150),
        mockApiCall(3, 300)
    ]);
    const concurrentTime = Date.now() - startTime;
    
    console.log('🚀 并发执行结果:', concurrentResults);
    console.log(\`⏱️ 并发执行时间: \${concurrentTime}ms\`);
    
    // 串行执行
    const serialStartTime = Date.now();
    const serialResults = [];
    for (let i = 1; i <= 3; i++) {
        const result = await mockApiCall(i, 100);
        serialResults.push(result);
    }
    const serialTime = Date.now() - serialStartTime;
    
    console.log('🔗 串行执行结果:', serialResults);
    console.log(\`⏱️ 串行执行时间: \${serialTime}ms\`);
}

// 执行所有测试
async function runAllTests() {
    try {
        await asyncOperationTest();
        await promiseAllTest();
        await promiseAllSettledTest();
        await promiseRaceTest();
        await concurrencyTest();
        
        console.log('\\n🎉 所有异步操作测试完成！');
    } catch (error) {
        console.error('❌ 测试执行失败:', error.message);
    }
}

// 启动测试：在顶层直接 await，确保所有异步任务完成后再结束脚本执行
await runAllTests();
			`;

			// 首先测试注入是否成功
			const injectionResult = injectCheckpointsWithAST(complexAsyncCode, 'complex-async-test');
			expect(injectionResult.success).toBe(true);
			expect(injectionResult.injectedCode).toContain('__sandbox_checkpoint__');



			// 然后测试执行是否成功
			const result = await sandbox.executeCode(complexAsyncCode, { name: 'complex-async-test' });

			expect(result.executionStatus).toBe('completed');
			expect(result.error).toBeUndefined();
		}, 30000); // 30秒超时，因为这是一个复杂的异步测试
	});
});
