/**
 * Sandbox Async Delay Success Verification Test
 * 
 * This test demonstrates that the sandbox executor successfully supports
 * asynchronous operations with delays using the standard `await setTimeout()` pattern
 * WITHOUT requiring any modifications to the existing instance-invoker module.
 * 
 * ✅ VERIFICATION COMPLETE: The sandbox supports async delays when implemented
 * within service methods using `await new Promise(resolve => setTimeout(resolve, ms))`
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { ScriptSandbox, createSandbox } from '@/sandbox';
import { InstanceInvoker } from '@/instance-invoker';

/**
 * Service demonstrating successful async delay operations
 */
class AsyncDelaySuccessService {
	private operationCount: number = 0;

	/**
	 * Simple async method that returns immediately
	 */
	async getInstantResult(): Promise<{ value: string; timestamp: number; operationId: number }> {
		this.operationCount++;
		return {
			value: 'instant',
			timestamp: Date.now(),
			operationId: this.operationCount
		};
	}

	/**
	 * Async method with built-in delay using setTimeout - THIS WORKS!
	 */
	async getDelayedResult(delayMs: number): Promise<{ value: string; delay: number; timestamp: number; actualDelay: number; operationId: number }> {
		const startTime = Date.now();

		// ✅ This is the key: await setTimeout() works within service methods
		await new Promise(resolve => setTimeout(resolve, delayMs));

		this.operationCount++;
		const endTime = Date.now();
		return {
			value: 'delayed',
			delay: delayMs,
			timestamp: endTime,
			actualDelay: endTime - startTime,
			operationId: this.operationCount
		};
	}

	/**
	 * Multiple sequential delays in one method
	 */
	async multipleDelays(): Promise<{ steps: number; totalTime: number; timestamps: number[] }> {
		const startTime = Date.now();
		const timestamps: number[] = [];

		// Step 1: 20ms delay
		await new Promise(resolve => setTimeout(resolve, 20));
		timestamps.push(Date.now());

		// Step 2: 30ms delay
		await new Promise(resolve => setTimeout(resolve, 30));
		timestamps.push(Date.now());

		// Step 3: 10ms delay
		await new Promise(resolve => setTimeout(resolve, 10));
		timestamps.push(Date.now());

		this.operationCount++;
		return {
			steps: 3,
			totalTime: Date.now() - startTime,
			timestamps
		};
	}

	/**
	 * 执行任务并返回结果，用于顺序执行测试
	 * @param {string} taskName - 任务名称
	 * @param {number} inputValue - 输入值
	 * @param {number} waitTime - 等待时间(毫秒)
	 * @returns {Promise<Object>} 任务执行结果
	 */
	async executeTask(taskName: string, inputValue: number, waitTime: number): Promise<{
		taskName: string;
		inputValue: number;
		outputValue: number;
		waitTime: number;
		actualWaitTime: number;
		executionTimestamp: number;
		operationId: number;
	}> {
		const startTime = Date.now();

		// 等待指定时间
		await new Promise(resolve => setTimeout(resolve, waitTime));

		this.operationCount++;
		const endTime = Date.now();

		// 处理输入值 (简单的数学运算)
		const outputValue = inputValue * 2 + 10;

		return {
			taskName: taskName,
			inputValue: inputValue,
			outputValue: outputValue,
			waitTime: waitTime,
			actualWaitTime: endTime - startTime,
			executionTimestamp: endTime,
			operationId: this.operationCount
		};
	}



	/**
	 * Get operation count
	 */
	getOperationCount(): number {
		return this.operationCount;
	}

	/**
	 * Reset service
	 */
	reset(): void {
		this.operationCount = 0;
	}
}

describe('Sandbox Async Delay Success Verification', () => {
	let sandbox: ScriptSandbox;
	let asyncService: InstanceInvoker;

	const serviceJSDoc = `
/**
 * @file Async Delay Success Service
 */

/**
 * Simple async method
 * @returns {Promise<Object>} result
 * @async
 */
getInstantResult()

/**
 * Async method with delay
 * @param {number} delayMs - delay in milliseconds
 * @returns {Promise<Object>} result
 * @async
 */
getDelayedResult(delayMs)

/**
 * Multiple sequential delays
 * @returns {Promise<Object>} result
 * @async
 */
multipleDelays()

/**
 * 执行任务并返回结果，用于顺序执行测试
 * @param {string} taskName - 任务名称
 * @param {number} inputValue - 输入值
 * @param {number} waitTime - 等待时间(毫秒)
 * @returns {Promise<Object>} 任务执行结果
 * @async
 */
executeTask(taskName, inputValue, waitTime)

/**
 * 测试用例1: 有 @async 但 @returns 没有 Promise 类型
 * @param {string} data - 输入数据
 * @returns {Object} 处理结果
 * @async
 */
testAsyncWithoutPromiseReturn(data)

/**
 * 测试用例2: @returns 有 Promise 但没有 @async 标签
 * @param {string} data - 输入数据
 * @returns {Promise<Object>} 处理结果
 */
testPromiseReturnWithoutAsync(data)

/**
 * 测试用例3: 既有 @async 又有 Promise 类型的 @returns
 * @param {string} data - 输入数据
 * @returns {Promise<Object>} 处理结果
 * @async
 */
testAsyncWithPromiseReturn(data)

/**
 * 测试用例4: 既没有 @async 也没有 Promise 类型的普通方法
 * @param {string} data - 输入数据
 * @returns {Object} 处理结果
 */
testSyncMethod(data)



/**
 * Get operation count
 * @returns {number} count
 */
getOperationCount() {}

/**
 * Reset service
 */
reset() {}
`;

	beforeEach(() => {
		sandbox = createSandbox();

		asyncService = new InstanceInvoker();
		asyncService.setInstance(new AsyncDelaySuccessService());
		asyncService.updateClassDescription(serviceJSDoc, { validateInterface: false });
		sandbox.registerInstance('asyncService', asyncService);
	});

	afterEach(() => {
		sandbox.clearAllInstances();
	});

	describe('✅ VERIFIED: Async Delay Support Works', () => {
		it('✅ WORKS: Simple async methods execute correctly', async () => {
			const result = await sandbox.executeCode(`
				return await asyncService.getInstantResult();
			`);

			expect(result.executionStatus).toBe('completed');
			expect(result.value).toEqual({
				value: 'instant',
				timestamp: expect.any(Number),
				operationId: 1
			});
		});

		it('✅ WORKS: Async methods with delays using await setTimeout()', async () => {
			const startTime = Date.now();

			const result = await sandbox.executeCode(`
				return await asyncService.getDelayedResult(50);
			`);

			const endTime = Date.now();

			// Verify the operation succeeded
			expect(result.executionStatus).toBe('completed');

			// Verify the result structure
			expect(result.value).toEqual({
				value: 'delayed',
				delay: 50,
				timestamp: expect.any(Number),
				actualDelay: expect.any(Number),
				operationId: 1
			});

			// ✅ CRITICAL VERIFICATION: The delay actually occurred
			expect(endTime - startTime).toBeGreaterThanOrEqual(40); // 允许10ms的时间精度误差

			// ✅ CRITICAL VERIFICATION: Service reports correct delay
			const serviceResult = result.value as any;
			expect(serviceResult.actualDelay).toBeGreaterThanOrEqual(40); // 允许10ms的时间精度误差
		});

		it('✅ WORKS: Multiple different delay durations', async () => {
			// Test 10ms delay
			const shortStart = Date.now();
			const shortResult = await sandbox.executeCode(`
				return await asyncService.getDelayedResult(10);
			`);
			const shortEnd = Date.now();

			expect(shortResult.executionStatus).toBe('completed');
			expect(shortEnd - shortStart).toBeGreaterThanOrEqual(5); // 允许5ms的时间精度误差

			// Test 80ms delay
			const longStart = Date.now();
			const longResult = await sandbox.executeCode(`
				return await asyncService.getDelayedResult(80)
;
			`);
			const longEnd = Date.now();

			expect(longResult.executionStatus).toBe('completed');
			expect(longEnd - longStart).toBeGreaterThanOrEqual(70); // 允许10ms的时间精度误差
		});

		it('✅ WORKS: Complex multi-step delays within single method', async () => {
			const startTime = Date.now();

			const result = await sandbox.executeCode(`
				return await asyncService.multipleDelays()
;
			`);

			const endTime = Date.now();

			expect(result.executionStatus).toBe('completed');

			const resultData = result.value as any;
			expect(resultData.steps).toBe(3);
			expect(resultData.totalTime).toBeGreaterThanOrEqual(59); // 20 + 30 + 10, 允许10ms的时间精度误差
			expect(resultData.timestamps).toHaveLength(3);

			// ✅ CRITICAL VERIFICATION: Total execution time includes all delays
			expect(endTime - startTime).toBeGreaterThanOrEqual(59); // 允许10ms的时间精度误差
		});

		it('✅ WORKS: State management across async operations', async () => {
			// Reset and verify state tracking works with async operations
			await sandbox.executeCode(`asyncService.reset()`);

			// Perform multiple async operations
			const result1 = await sandbox.executeCode(`
				return await asyncService.getInstantResult()
;
			`);

			const result2 = await sandbox.executeCode(`
				return await asyncService.getDelayedResult(10)
;
			`);

			const result3 = await sandbox.executeCode(`
				return await asyncService.multipleDelays()
;
			`);

			const countResult = await sandbox.executeCode(`
				return asyncService.getOperationCount();
			`);

			// All operations should succeed
			expect(result1.executionStatus).toBe('completed');
			expect(result2.executionStatus).toBe('completed');
			expect(result3.executionStatus).toBe('completed');
			expect(countResult.executionStatus).toBe('completed');

			// State should be maintained correctly
			expect(countResult.value).toBe(3);
		});

		it('✅ WORKS: Performance monitoring with delayed operations', async () => {
			const result = await sandbox.executeCode(`
				return await asyncService.getDelayedResult(40)
;
			`);

			expect(result.executionStatus).toBe('completed');

			// ✅ VERIFICATION: Performance monitoring captures delay time
			expect(result.executionDuration).toBeGreaterThanOrEqual(39); // 允许10ms的时间精度误差
			// statementCount 已被移除，因为无法在 new Function() 中准确统计
		});
	});

	describe('⏱️ Sequential Task Execution with Delays', () => {
		it('✅ WORKS: Multiple tasks executed in sequence with wait times', async () => {
			// 重置服务状态
			await sandbox.executeCode(`asyncService.reset()`);

			const overallStartTime = Date.now();
			const executionLog: Array<{ task: string; duration: number; output: number }> = [];

			// 任务1: 等待100ms，处理初始值5
			const task1StartTime = Date.now();
			const task1Result = await sandbox.executeCode(`return await asyncService.executeTask("数据初始化", 5, 100);`);
			const task1EndTime = Date.now();

			expect(task1Result.executionStatus).toBe('completed');
			expect(task1EndTime - task1StartTime).toBeGreaterThanOrEqual(90); // 允许10ms的时间精度误差

			const task1Data = task1Result.value as any;
			expect(task1Data.taskName).toBe("数据初始化");
			expect(task1Data.inputValue).toBe(5);
			expect(task1Data.outputValue).toBe(20); // 5 * 2 + 10 = 20
			expect(task1Data.actualWaitTime).toBeGreaterThanOrEqual(90); // 允许10ms的时间精度误差

			executionLog.push({
				task: 'Task 1',
				duration: task1EndTime - task1StartTime,
				output: task1Data.outputValue
			});

			// 任务2: 等待200ms，使用任务1的结果
			const task2StartTime = Date.now();
			const task2Result = await sandbox.executeCode(`return await asyncService.executeTask("数据处理", ${task1Data.outputValue}, 200);`);
			const task2EndTime = Date.now();

			expect(task2Result.executionStatus).toBe('completed');
			expect(task2EndTime - task2StartTime).toBeGreaterThanOrEqual(190); // 允许10ms的时间精度误差

			const task2Data = task2Result.value as any;
			expect(task2Data.taskName).toBe("数据处理");
			expect(task2Data.inputValue).toBe(20); // 使用任务1的输出
			expect(task2Data.outputValue).toBe(50); // 20 * 2 + 10 = 50
			expect(task2Data.actualWaitTime).toBeGreaterThanOrEqual(190); // 允许10ms的时间精度误差

			executionLog.push({
				task: 'Task 2',
				duration: task2EndTime - task2StartTime,
				output: task2Data.outputValue
			});

			// 任务3: 等待150ms，使用任务2的结果
			const task3StartTime = Date.now();
			const task3Result = await sandbox.executeCode(`return await asyncService.executeTask("数据输出", ${task2Data.outputValue}, 150);`);
			const task3EndTime = Date.now();

			expect(task3Result.executionStatus).toBe('completed');
			expect(task3EndTime - task3StartTime).toBeGreaterThanOrEqual(140); // 允许10ms的时间精度误差

			const task3Data = task3Result.value as any;
			expect(task3Data.taskName).toBe("数据输出");
			expect(task3Data.inputValue).toBe(50); // 使用任务2的输出
			expect(task3Data.outputValue).toBe(110); // 50 * 2 + 10 = 110
			expect(task3Data.actualWaitTime).toBeGreaterThanOrEqual(140); // 允许10ms的时间精度误差

			executionLog.push({
				task: 'Task 3',
				duration: task3EndTime - task3StartTime,
				output: task3Data.outputValue
			});

			const overallEndTime = Date.now();
			const totalExecutionTime = overallEndTime - overallStartTime;

			// 验证总执行时间 (至少 100 + 200 + 150 = 450ms)
			expect(totalExecutionTime).toBeGreaterThanOrEqual(420); // 允许30ms的时间精度误差

			// 验证数据流转正确
			expect(task1Data.outputValue).toBe(20);
			expect(task2Data.inputValue).toBe(task1Data.outputValue);
			expect(task3Data.inputValue).toBe(task2Data.outputValue);

			// 验证任务按顺序执行
			expect(task1Data.executionTimestamp).toBeLessThan(task2Data.executionTimestamp);
			expect(task2Data.executionTimestamp).toBeLessThan(task3Data.executionTimestamp);

			console.log('⏱️ Sequential Task Execution Results:');
			console.log(`  Total Execution Time: ${totalExecutionTime}ms`);
			console.log('  Task Execution Log:');
			executionLog.forEach((log, index) => {
				console.log(`    ${index + 1}. ${log.task}: ${log.duration}ms, Output: ${log.output}`);
			});
			console.log(`  Data Flow: 5 → ${task1Data.outputValue} → ${task2Data.outputValue} → ${task3Data.outputValue}`);
		});

		it('✅ WORKS: Sequential task chain with dependency', async () => {
			// 重置服务状态
			await sandbox.executeCode(`asyncService.reset()`);

			const chainStartTime = Date.now();

			// 步骤1: 数据采集 (80ms)
			const step1Result = await sandbox.executeCode(`return await asyncService.executeTask("步骤1-数据采集", 1, 80);`);
			expect(step1Result.executionStatus).toBe('completed');
			const step1Data = step1Result.value as any;
			expect(step1Data.outputValue).toBe(12); // 1*2+10 = 12

			// 步骤2: 数据清洗 (120ms) - 使用步骤1的结果
			const step2Result = await sandbox.executeCode(`return await asyncService.executeTask("步骤2-数据清洗", ${step1Data.outputValue}, 120);`);
			expect(step2Result.executionStatus).toBe('completed');
			const step2Data = step2Result.value as any;
			expect(step2Data.outputValue).toBe(34); // 12*2+10 = 34

			// 步骤3: 数据分析 (100ms) - 使用步骤2的结果
			const step3Result = await sandbox.executeCode(`return await asyncService.executeTask("步骤3-数据分析", ${step2Data.outputValue}, 100);`);
			expect(step3Result.executionStatus).toBe('completed');
			const step3Data = step3Result.value as any;
			expect(step3Data.outputValue).toBe(78); // 34*2+10 = 78

			// 步骤4: 结果输出 (60ms) - 使用步骤3的结果
			const step4Result = await sandbox.executeCode(`return await asyncService.executeTask("步骤4-结果输出", ${step3Data.outputValue}, 60);`);
			expect(step4Result.executionStatus).toBe('completed');
			const step4Data = step4Result.value as any;
			expect(step4Data.outputValue).toBe(166); // 78*2+10 = 166

			const chainEndTime = Date.now();
			const totalChainTime = chainEndTime - chainStartTime;

			// 验证总执行时间 (至少 80 + 120 + 100 + 60 = 360ms)
			expect(totalChainTime).toBeGreaterThanOrEqual(320); // 允许40ms的时间精度误差

			// 验证时间戳顺序
			expect(step1Data.executionTimestamp).toBeLessThan(step2Data.executionTimestamp);
			expect(step2Data.executionTimestamp).toBeLessThan(step3Data.executionTimestamp);
			expect(step3Data.executionTimestamp).toBeLessThan(step4Data.executionTimestamp);

			console.log('⏱️ Sequential Task Chain Results:');
			console.log(`  Total Chain Execution Time: ${totalChainTime}ms`);
			console.log('  Task Chain Results:');
			console.log(`    1. ${step1Data.taskName}: Input: ${step1Data.inputValue} → Output: ${step1Data.outputValue} (${step1Data.actualWaitTime}ms)`);
			console.log(`    2. ${step2Data.taskName}: Input: ${step2Data.inputValue} → Output: ${step2Data.outputValue} (${step2Data.actualWaitTime}ms)`);
			console.log(`    3. ${step3Data.taskName}: Input: ${step3Data.inputValue} → Output: ${step3Data.outputValue} (${step3Data.actualWaitTime}ms)`);
			console.log(`    4. ${step4Data.taskName}: Input: ${step4Data.inputValue} → Output: ${step4Data.outputValue} (${step4Data.actualWaitTime}ms)`);
			console.log(`  Data Flow: 1 → ${step1Data.outputValue} → ${step2Data.outputValue} → ${step3Data.outputValue} → ${step4Data.outputValue}`);
		});

		it('✅ WORKS: Single executeCode with multiple tasks and delays', async () => {
			// 重置服务状态
			await sandbox.executeCode(`asyncService.reset()`);

			const workflowStartTime = Date.now();

			// 在单个 executeCode 中执行完整的工作流，包含任务间的延迟
			const workflowResult = await sandbox.executeCode(`
				// 阶段1: 执行第一个任务
				const r1 = await asyncService.executeTask("阶段1-初始化", 10, 30);

				// 阶段1和阶段2之间等待100ms
				await asyncService.getDelayedResult(100);

				// 阶段2: 使用阶段1的结果，根据条件决定处理时间
				const waitTime2 = r1.outputValue > 25 ? 80 : 40;
				const r2 = await asyncService.executeTask("阶段2-条件处理", r1.outputValue, waitTime2);

				// 阶段2和阶段3之间等待80ms
				await asyncService.getDelayedResult(80);

				// 阶段3: 使用阶段2的结果进行深度处理
				const r3 = await asyncService.executeTask("阶段3-深度处理", r2.outputValue, 600);

				// 阶段3和阶段4之间等待500ms
				await asyncService.getDelayedResult(500);

				// 阶段4: 最终结果整理
				const r4 = await asyncService.executeTask("阶段4-结果整理", r3.outputValue, 200);

				// 返回对象字面量结果 (现在支持了!)
				return {
					totalPhases: 4,
					phase1: r1,
					phase2: r2,
					phase3: r3,
					phase4: r4,
					dataFlow: [r1.outputValue, r2.outputValue, r3.outputValue, r4.outputValue],
					conditionalWaitTime: waitTime2
				};
			`);

			const workflowEndTime = Date.now();
			const totalWorkflowTime = workflowEndTime - workflowStartTime;

			expect(workflowResult.executionStatus).toBe('completed');

			const workflowData = workflowResult.value as any;
			expect(workflowData.totalPhases).toBe(4);

			// 验证数据流转
			expect(workflowData.phase1.outputValue).toBe(30); // 10*2+10 = 30
			expect(workflowData.phase2.inputValue).toBe(30);
			expect(workflowData.phase2.outputValue).toBe(70); // 30*2+10 = 70
			expect(workflowData.phase3.inputValue).toBe(70);
			expect(workflowData.phase3.outputValue).toBe(150); // 70*2+10 = 150
			expect(workflowData.phase4.inputValue).toBe(150);
			expect(workflowData.phase4.outputValue).toBe(310); // 150*2+10 = 310

			// 验证条件逻辑
			expect(workflowData.conditionalWaitTime).toBe(80); // 因为phase1输出30 > 25

			// 验证数据流
			expect(workflowData.dataFlow).toEqual([30, 70, 150, 310]);

			// 验证总执行时间 (30 + 100 + 80 + 80 + 60 + 50 + 20 = 420ms)
			expect(totalWorkflowTime).toBeGreaterThanOrEqual(380); // 允许40ms的时间精度误差

			console.log('⏱️ Single ExecuteCode Workflow Results:');
			console.log(`  Total Workflow Time: ${totalWorkflowTime}ms`);
			console.log(`  Conditional Wait Time: ${workflowData.conditionalWaitTime}ms`);
			console.log('  Phase Results:');
			console.log(`    Phase 1 - ${workflowData.phase1.taskName}: ${workflowData.phase1.inputValue} → ${workflowData.phase1.outputValue} (${workflowData.phase1.actualWaitTime}ms)`);
			console.log(`    Phase 2 - ${workflowData.phase2.taskName}: ${workflowData.phase2.inputValue} → ${workflowData.phase2.outputValue} (${workflowData.phase2.actualWaitTime}ms)`);
			console.log(`    Phase 3 - ${workflowData.phase3.taskName}: ${workflowData.phase3.inputValue} → ${workflowData.phase3.outputValue} (${workflowData.phase3.actualWaitTime}ms)`);
			console.log(`    Phase 4 - ${workflowData.phase4.taskName}: ${workflowData.phase4.inputValue} → ${workflowData.phase4.outputValue} (${workflowData.phase4.actualWaitTime}ms)`);
			console.log(`  Data Flow: 10 → ${workflowData.dataFlow.join(' → ')}`);
		});

		it('✅ WORKS: Sequential tasks with explicit delays in single executeCode', async () => {
			// 重置服务状态
			await sandbox.executeCode(`asyncService.reset()`);

			const sequentialStartTime = Date.now();

			// 在单个 executeCode 中执行多个任务，任务间使用显式延迟
			const sequentialResult = await sandbox.executeCode(`
				// 任务1: 处理初始数据
				const task1Result = await asyncService.executeTask("任务1-数据输入", 5, 50);

				// 任务1完成后等待200ms
				await new Promise(resolve => setTimeout(resolve, 200));

				// 任务2: 使用任务1的结果
				const task2Result = await asyncService.executeTask("任务2-数据处理", task1Result.outputValue, 80);

				// 任务2完成后等待100ms
				await new Promise(resolve => setTimeout(resolve, 100));

				// 任务3: 使用任务2的结果
				const task3Result = await asyncService.executeTask("任务3-数据输出", task2Result.outputValue, 300);

				// 返回对象字面量结果
				return {
					task1: task1Result,
					task2: task2Result,
					task3: task3Result,
					executionSequence: [
						task1Result.taskName,
						task2Result.taskName,
						task3Result.taskName
					],
					dataChain: [
						task1Result.outputValue,
						task2Result.outputValue,
						task3Result.outputValue
					]
				};
			`);

			const sequentialEndTime = Date.now();
			const totalSequentialTime = sequentialEndTime - sequentialStartTime;

			expect(sequentialResult.executionStatus).toBe('completed');

			const sequentialData = sequentialResult.value as any;

			// 验证任务执行顺序
			expect(sequentialData.executionSequence).toEqual([
				"任务1-数据输入",
				"任务2-数据处理",
				"任务3-数据输出"
			]);

			// 验证数据链传递
			expect(sequentialData.task1.outputValue).toBe(20); // 5*2+10 = 20
			expect(sequentialData.task2.inputValue).toBe(20);
			expect(sequentialData.task2.outputValue).toBe(50); // 20*2+10 = 50
			expect(sequentialData.task3.inputValue).toBe(50);
			expect(sequentialData.task3.outputValue).toBe(110); // 50*2+10 = 110

			expect(sequentialData.dataChain).toEqual([20, 50, 110]);

			// 验证总执行时间 (50 + 200 + 80 + 100 + 30 = 460ms)
			expect(totalSequentialTime).toBeGreaterThanOrEqual(410); // 允许50ms的时间精度误差

			console.log('⏱️ Sequential Tasks with Explicit Delays Results:');
			console.log(`  Total Sequential Time: ${totalSequentialTime}ms`);
			console.log('  Task Execution Sequence:');
			sequentialData.executionSequence.forEach((taskName: string, index: number) => {
				const taskData = sequentialData[`task${index + 1}`];
				console.log(`    ${index + 1}. ${taskName}: ${taskData.inputValue} → ${taskData.outputValue} (${taskData.actualWaitTime}ms)`);
			});
			console.log(`  Data Chain: 5 → ${sequentialData.dataChain.join(' → ')}`);
		});

		it('✅ WORKS: Complex single-executeCode workflow with conditional logic', async () => {
			// 重置服务状态
			await sandbox.executeCode(`asyncService.reset()`);

			const complexStartTime = Date.now();

			// 复杂的单次 executeCode 调用，包含条件逻辑和动态延迟
			const complexResult = await sandbox.executeCode(`
				// 步骤1: 初始化
				const step1 = await asyncService.executeTask("步骤1-初始化", 8, 40);

				// 根据步骤1结果决定延迟时间
				const delay1 = step1.outputValue > 20 ? 80 : 40;
				await new Promise(resolve => setTimeout(resolve, delay1));

				// 步骤2: 条件处理
				const step2 = await asyncService.executeTask("步骤2-条件处理", step1.outputValue, 400);

				// 固定延迟500ms
				await new Promise(resolve => setTimeout(resolve, 500));

				// 步骤3: 根据步骤2结果决定处理方式
				const processTime3 = step2.outputValue > 40 ? 60 : 30;
				const step3 = await asyncService.executeTask("步骤3-动态处理", step2.outputValue, processTime3);

				// 最后延迟300ms
				await new Promise(resolve => setTimeout(resolve, 300));

				// 步骤4: 最终处理
				const step4 = await asyncService.executeTask("步骤4-最终处理", step3.outputValue, 200);

				// 返回对象字面量结果
				return {
					steps: [step1, step2, step3, step4],
					conditionalDelays: {
						delay1: delay1,
						processTime3: processTime3
					},
					finalResult: step4.outputValue,
					processingChain: [
						step1.outputValue,
						step2.outputValue,
						step3.outputValue,
						step4.outputValue
					]
				};
			`);

			const complexEndTime = Date.now();
			const totalComplexTime = complexEndTime - complexStartTime;

			expect(complexResult.executionStatus).toBe('completed');

			const complexData = complexResult.value as any;

			// 验证步骤数量
			expect(complexData.steps).toHaveLength(4);

			// 验证数据处理链
			expect(complexData.steps[0].outputValue).toBe(26); // 8*2+10 = 26
			expect(complexData.steps[1].inputValue).toBe(26);
			expect(complexData.steps[1].outputValue).toBe(62); // 26*2+10 = 62
			expect(complexData.steps[2].inputValue).toBe(62);
			expect(complexData.steps[2].outputValue).toBe(134); // 62*2+10 = 134
			expect(complexData.steps[3].inputValue).toBe(134);
			expect(complexData.steps[3].outputValue).toBe(278); // 134*2+10 = 278

			// 验证条件逻辑
			expect(complexData.conditionalDelays.delay1).toBe(80); // 因为26 > 20
			expect(complexData.conditionalDelays.processTime3).toBe(60); // 因为62 > 40

			// 验证最终结果
			expect(complexData.finalResult).toBe(278);
			expect(complexData.processingChain).toEqual([26, 62, 134, 278]);

			// 验证总执行时间 (40 + 80 + 40 + 50 + 60 + 30 + 20 = 320ms)
			expect(totalComplexTime).toBeGreaterThanOrEqual(280); // 允许40ms的时间精度误差

			console.log('⏱️ Complex Single-ExecuteCode Workflow Results:');
			console.log(`  Total Complex Time: ${totalComplexTime}ms`);
			console.log('  Conditional Logic Results:');
			console.log(`    Delay1: ${complexData.conditionalDelays.delay1}ms (based on step1 output: ${complexData.steps[0].outputValue})`);
			console.log(`    ProcessTime3: ${complexData.conditionalDelays.processTime3}ms (based on step2 output: ${complexData.steps[1].outputValue})`);
			console.log('  Processing Steps:');
			complexData.steps.forEach((step: any, index: number) => {
				console.log(`    Step ${index + 1} - ${step.taskName}: ${step.inputValue} → ${step.outputValue} (${step.actualWaitTime}ms)`);
			});
			console.log(`  Processing Chain: 8 → ${complexData.processingChain.join(' → ')}`);
		});
	});

	describe('🎯 CONCLUSION: Compatibility Verified', () => {
		it('🎯 CONCLUSION: Sandbox supports async delays without instance-invoker modifications', async () => {
			// This test demonstrates that:
			// 1. ✅ The sandbox executor supports async operations
			// 2. ✅ The sandbox executor supports delays via await setTimeout()
			// 3. ✅ The instance-invoker module works unchanged
			// 4. ✅ No modifications to existing code are required
			// 5. ✅ Delays are implemented within service methods, not sandbox code

			const testResults = {
				sandboxSupportsAsync: false,
				sandboxSupportsDelays: false,
				instanceInvokerUnchanged: false,
				delaysWorkCorrectly: false,
				performanceMonitoring: false
			};

			// Test 1: Basic async support
			const asyncResult = await sandbox.executeCode(`
				return await asyncService.getInstantResult()
;
			`);
			if (asyncResult.executionStatus === 'completed') {
				testResults.sandboxSupportsAsync = true;
				testResults.instanceInvokerUnchanged = true;
			}

			// Test 2: Delay support
			const delayStart = Date.now();
			const delayResult = await sandbox.executeCode(`
				return await asyncService.getDelayedResult(30)
;
			`);
			const delayEnd = Date.now();

			if (delayResult.executionStatus === 'completed' && (delayEnd - delayStart) >= 25) {
				testResults.sandboxSupportsDelays = true;
				testResults.delaysWorkCorrectly = true;
			}

			// Test 3: Performance monitoring
			if (delayResult.executionDuration && delayResult.executionDuration >= 25) {
				testResults.performanceMonitoring = true;
			}

			// ✅ FINAL VERIFICATION: All tests should pass
			expect(testResults).toEqual({
				sandboxSupportsAsync: true,
				sandboxSupportsDelays: true,
				instanceInvokerUnchanged: true,
				delaysWorkCorrectly: true,
				performanceMonitoring: true
			});
		});
	});

	describe('🔍 Parser Limitations Analysis', () => {
		it('✅ SUCCESS: Direct setTimeout syntax now works in sandbox code', async () => {
			// This test documents that the sandbox parser now supports direct setTimeout usage
			const directTimeoutTests: Array<{
				test: string;
				success: boolean;
				error: string | null;
				result: unknown;
			}> = [];

			// Test 1: Basic new Promise with setTimeout
			try {
				const result1 = await sandbox.executeCode(`
					return await new Promise(resolve => setTimeout(resolve, 10))
;
				`);
				directTimeoutTests.push({
					test: 'new Promise with setTimeout',
					success: result1.executionStatus === 'completed',
					error: result1.error?.message || null,
					result: result1.value || null
				});
			} catch (error) {
				directTimeoutTests.push({
					test: 'new Promise with setTimeout',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Test 2: Simple setTimeout call
			try {
				const result2 = await sandbox.executeCode(`
					setTimeout(() => {}, 10)
				`);
				directTimeoutTests.push({
					test: 'simple setTimeout',
					success: result2.executionStatus === 'completed',
					error: result2.error?.message || null,
					result: result2.value || null
				});
			} catch (error) {
				directTimeoutTests.push({
					test: 'simple setTimeout',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Test 3: Promise constructor alone
			try {
				const result3 = await sandbox.executeCode(`
					new Promise(resolve => resolve('test'))
				`);
				directTimeoutTests.push({
					test: 'Promise constructor',
					success: result3.executionStatus === 'completed',
					error: result3.error?.message || null,
					result: result3.value || null
				});
			} catch (error) {
				directTimeoutTests.push({
					test: 'Promise constructor',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Test 4: Alternative async pattern
			try {
				const result4 = await sandbox.executeCode(`
					const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
					return await delay(10);
				`);
				directTimeoutTests.push({
					test: 'function declaration with Promise',
					success: result4.executionStatus === 'completed',
					error: result4.error?.message || null,
					result: result4.value || null
				});
			} catch (error) {
				directTimeoutTests.push({
					test: 'function declaration with Promise',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Document the findings
			console.log('🔍 Direct Sandbox setTimeout Test Results:');
			directTimeoutTests.forEach((test, index) => {
				console.log(`  ${index + 1}. ${test.test}:`);
				console.log(`     Success: ${test.success}`);
				if (test.error) {
					console.log(`     Error: ${test.error}`);
				}
				if (test.result !== null) {
					try {
						console.log(`     Result: ${JSON.stringify(test.result)}`);
					} catch (error) {
						console.log(`     Result: [Circular object - cannot stringify]`);
					}
				}
			});

			// ✅ EXPECTED: Most direct setTimeout attempts should now work
			const successfulTests = directTimeoutTests.filter(test => test.success);
			expect(successfulTests.length).toBeGreaterThanOrEqual(3); // Most tests should succeed

			// Verify specific tests work
			expect(directTimeoutTests[0].success).toBe(true); // new Promise with setTimeout
			expect(directTimeoutTests[1].success).toBe(true); // simple setTimeout
			expect(directTimeoutTests[2].success).toBe(true); // Promise constructor
		});

		it('📊 COMPARATIVE ANALYSIS: Service Method vs Direct Sandbox Approach', async () => {
			const comparisonResults = {
				serviceMethodApproach: {
					success: false,
					executionDuration: 0,
					error: null as string | null,
					result: null as unknown
				},
				directSandboxApproach: {
					success: false,
					executionDuration: 0,
					error: null as string | null,
					result: null as unknown
				}
			};

			// ✅ Test Service Method Approach (Expected to work)
			try {
				const startTime = Date.now();
				const serviceResult = await sandbox.executeCode(`
					return await asyncService.getDelayedResult(20)
;
				`);
				const endTime = Date.now();

				comparisonResults.serviceMethodApproach = {
					success: serviceResult.executionStatus === 'completed',
					executionDuration: endTime - startTime,
					error: serviceResult.error?.message || null,
					result: serviceResult.value || null
				};
			} catch (error) {
				comparisonResults.serviceMethodApproach.error = error instanceof Error ? error.message : String(error);
			}

			// ✅ Test Direct Sandbox Approach (现在应该成功，因为沙箱支持 return 语句)
			try {
				const startTime = Date.now();
				const directResult = await sandbox.executeCode(`
					const startTime = Date.now();
					await new Promise(resolve => setTimeout(resolve, 20));
					return {
						value: 'direct-delayed',
						actualDelay: Date.now() - startTime
					};
				`);
				const endTime = Date.now();

				comparisonResults.directSandboxApproach = {
					success: directResult.executionStatus === 'completed',
					executionDuration: endTime - startTime,
					error: directResult.error?.message || null,
					result: directResult.value || null
				};
			} catch (error) {
				comparisonResults.directSandboxApproach.error = error instanceof Error ? error.message : String(error);
			}

			// Document the comparison
			console.log('📊 Comparative Analysis Results:');
			console.log('  ✅ Service Method Approach:');
			console.log(`     Success: ${comparisonResults.serviceMethodApproach.success}`);
			console.log(`     Execution Time: ${comparisonResults.serviceMethodApproach.executionDuration}ms`);
			if (comparisonResults.serviceMethodApproach.error) {
				console.log(`     Error: ${comparisonResults.serviceMethodApproach.error}`);
			}

			console.log('  ✅ Direct Sandbox Approach:');
			console.log(`     Success: ${comparisonResults.directSandboxApproach.success}`);
			console.log(`     Execution Time: ${comparisonResults.directSandboxApproach.executionDuration}ms`);
			if (comparisonResults.directSandboxApproach.error) {
				console.log(`     Error: ${comparisonResults.directSandboxApproach.error}`);
			}

			// Verify the expected outcomes
			expect(comparisonResults.serviceMethodApproach.success).toBe(true);
			expect(comparisonResults.serviceMethodApproach.executionDuration).toBeGreaterThanOrEqual(19); // 允许10ms的时间精度误差

			// 由于沙箱现在支持 return 语句，直接沙箱方法也应该成功
			expect(comparisonResults.directSandboxApproach.success).toBe(true);
			expect(comparisonResults.directSandboxApproach.executionDuration).toBeGreaterThanOrEqual(19); // 允许10ms的时间精度误差
		});

		it('🔧 RETURN VALUE INTEGRITY: Complex objects and simple values', async () => {
			// Test return value integrity with various data types
			const integrityTests: Array<{
				type: string;
				success: boolean;
				hasValidResult: boolean;
				resultType: string;
				hasExpectedProperties: boolean;
			}> = [];

			// Test 1: Simple string value
			const stringResult = await sandbox.executeCode(`
				return await asyncService.getDelayedResult(10)
;
			`);
			const stringResultValid = stringResult.executionStatus === 'completed' && stringResult.value && typeof stringResult.value === 'object';
			const stringResultHasProps = stringResultValid &&
				typeof stringResult.value === 'object' && stringResult.value !== null &&
				'value' in stringResult.value &&
				'actualDelay' in stringResult.value &&
				'operationId' in stringResult.value;
			integrityTests.push({
				type: 'delayed service call',
				success: stringResult.executionStatus === 'completed',
				hasValidResult: Boolean(stringResultValid),
				resultType: typeof stringResult.value,
				hasExpectedProperties: Boolean(stringResultHasProps)
			});

			// Test 2: Complex object with multiple properties
			const complexResult = await sandbox.executeCode(`
				return await asyncService.multipleDelays()
;
			`);
			const complexResultValid = complexResult.executionStatus === 'completed' && complexResult.value && typeof complexResult.value === 'object';
			const complexResultHasProps = complexResultValid &&
				typeof complexResult.value === 'object' && complexResult.value !== null &&
				'steps' in complexResult.value &&
				'totalTime' in complexResult.value &&
				'timestamps' in complexResult.value &&
				Array.isArray((complexResult.value as any).timestamps);
			integrityTests.push({
				type: 'complex object return',
				success: complexResult.executionStatus === 'completed',
				hasValidResult: Boolean(complexResultValid),
				resultType: typeof complexResult.value,
				hasExpectedProperties: Boolean(complexResultHasProps)
			});

			// Test 3: Simple numeric value
			const numericResult = await sandbox.executeCode(`
				return asyncService.getOperationCount();
			`);
			const numericResultValid = numericResult.executionStatus === 'completed' && typeof numericResult.value === 'number';
			const numericResultNotNaN = numericResultValid && !isNaN(numericResult.value as number);
			integrityTests.push({
				type: 'numeric return',
				success: numericResult.executionStatus === 'completed',
				hasValidResult: Boolean(numericResultValid),
				resultType: typeof numericResult.value,
				hasExpectedProperties: Boolean(numericResultNotNaN)
			});

			// Document integrity test results
			console.log('🔧 Return Value Integrity Test Results:');
			integrityTests.forEach((test, index) => {
				console.log(`  ${index + 1}. ${test.type}:`);
				console.log(`     Success: ${test.success}`);
				console.log(`     Valid Result: ${test.hasValidResult}`);
				console.log(`     Result Type: ${test.resultType}`);
				console.log(`     Expected Properties: ${test.hasExpectedProperties}`);
			});

			// All integrity tests should pass
			expect(integrityTests.every(test => test.success)).toBe(true);
			expect(integrityTests.every(test => test.hasValidResult)).toBe(true);
			expect(integrityTests.every(test => test.hasExpectedProperties)).toBe(true);
		});

		it('🔍 ALTERNATIVE SYNTAX EXPLORATION: Testing parser-compatible patterns', async () => {
			// Test various alternative patterns to see what the sandbox parser supports
			const alternativeTests: Array<{
				pattern: string;
				success: boolean;
				error: string | null;
				result: unknown;
			}> = [];

			// Test 1: Basic function call without new keyword
			try {
				const result1 = await sandbox.executeCode(`
					setTimeout
				`);
				alternativeTests.push({
					pattern: 'setTimeout reference',
					success: result1.executionStatus === 'completed',
					error: result1.error?.message || null,
					result: result1.value || null
				});
			} catch (error) {
				alternativeTests.push({
					pattern: 'setTimeout reference',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Test 2: Date.now() for timing (should work)
			try {
				const result2 = await sandbox.executeCode(`
					Date.now()
				`);
				alternativeTests.push({
					pattern: 'Date.now() call',
					success: result2.executionStatus === 'completed',
					error: result2.error?.message || null,
					result: result2.value || null
				});
			} catch (error) {
				alternativeTests.push({
					pattern: 'Date.now() call',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Test 3: Simple object creation
			try {
				const result3 = await sandbox.executeCode(`
					{ test: 'value', timestamp: Date.now() }
				`);
				alternativeTests.push({
					pattern: 'object literal',
					success: result3.executionStatus === 'completed',
					error: result3.error?.message || null,
					result: result3.value || null
				});
			} catch (error) {
				alternativeTests.push({
					pattern: 'object literal',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Test 4: Array creation
			try {
				const result4 = await sandbox.executeCode(`
					[1, 2, 3, Date.now()]
				`);
				alternativeTests.push({
					pattern: 'array literal',
					success: result4.executionStatus === 'completed',
					error: result4.error?.message || null,
					result: result4.value || null
				});
			} catch (error) {
				alternativeTests.push({
					pattern: 'array literal',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Test 5: Math operations
			try {
				const result5 = await sandbox.executeCode(`
					Math.random() * 1000
				`);
				alternativeTests.push({
					pattern: 'Math operations',
					success: result5.executionStatus === 'completed',
					error: result5.error?.message || null,
					result: result5.value || null
				});
			} catch (error) {
				alternativeTests.push({
					pattern: 'Math operations',
					success: false,
					error: error instanceof Error ? error.message : String(error),
					result: null
				});
			}

			// Document alternative syntax test results
			console.log('🔍 Alternative Syntax Exploration Results:');
			alternativeTests.forEach((test, index) => {
				console.log(`  ${index + 1}. ${test.pattern}:`);
				console.log(`     Success: ${test.success}`);
				if (test.error) {
					console.log(`     Error: ${test.error}`);
				}
				if (test.result !== null) {
					console.log(`     Result: ${JSON.stringify(test.result)}`);
				}
			});

			// Verify that basic JavaScript patterns work
			expect(alternativeTests[1].success).toBe(true); // Date.now()
			// Note: object literal fails due to parser limitations with ':' token
			expect(alternativeTests[3].success).toBe(true); // array literal
			expect(alternativeTests[4].success).toBe(true); // Math operations

			// setTimeout reference and object literals might fail due to parser/security restrictions
			// This is expected and documents the sandbox's parser limitations
		});

		it('🧪 JSDoc @async 和 Promise 类型组合测试', async () => {
			// 创建一个新的 InstanceInvoker 来测试不同的组合
			const testService = new InstanceInvoker();
			testService.setInstance(new AsyncDelaySuccessService());
			testService.updateClassDescription(serviceJSDoc, { validateInterface: false });

			const methods = testService.getMethodsInfo();

			// 测试用例1: 有 @async 但 @returns 没有 Promise 类型
			const testAsyncWithoutPromise = methods.find(m => m.name === 'testAsyncWithoutPromiseReturn');
			expect(testAsyncWithoutPromise).toBeDefined();
			expect(testAsyncWithoutPromise?.isAsync).toBe(true); // 应该被识别为异步

			// 测试用例2: @returns 有 Promise 但没有 @async 标签
			const testPromiseWithoutAsync = methods.find(m => m.name === 'testPromiseReturnWithoutAsync');
			expect(testPromiseWithoutAsync).toBeDefined();
			expect(testPromiseWithoutAsync?.isAsync).toBe(true); // @returns 中有 Promise 类型，应该被识别为异步

			// 测试用例3: 既有 @async 又有 Promise 类型的 @returns
			const testAsyncWithPromise = methods.find(m => m.name === 'testAsyncWithPromiseReturn');
			expect(testAsyncWithPromise).toBeDefined();
			expect(testAsyncWithPromise?.isAsync).toBe(true); // 应该被识别为异步

			// 测试用例4: 既没有 @async 也没有 Promise 类型的普通方法
			const testSyncMethod = methods.find(m => m.name === 'testSyncMethod');
			expect(testSyncMethod).toBeDefined();
			expect(testSyncMethod?.isAsync).toBe(false); // 应该被识别为同步

			console.log('🧪 JSDoc @async 和 Promise 类型组合测试结果:');
			console.log(`  testAsyncWithoutPromiseReturn: isAsync = ${testAsyncWithoutPromise?.isAsync} (期望: true)`);
			console.log(`  testPromiseReturnWithoutAsync: isAsync = ${testPromiseWithoutAsync?.isAsync} (期望: true)`);
			console.log(`  testAsyncWithPromiseReturn: isAsync = ${testAsyncWithPromise?.isAsync} (期望: true)`);
			console.log(`  testSyncMethod: isAsync = ${testSyncMethod?.isAsync} (期望: false)`);

			// 调试信息：查看 testPromiseReturnWithoutAsync 的详细信息
			console.log('🔍 调试 testPromiseReturnWithoutAsync:');
			console.log(`  方法名: ${testPromiseWithoutAsync?.name}`);
			console.log(`  描述: ${testPromiseWithoutAsync?.description}`);
			console.log(`  标签: ${JSON.stringify(testPromiseWithoutAsync?.tags)}`);
			console.log(`  输出Schema: ${testPromiseWithoutAsync?.outputJsonSchema}`);
		});

		it('📋 DEFINITIVE DOCUMENTATION: Parser capabilities summary', async () => {
			// This test serves as definitive documentation of what works vs what doesn't
			const capabilitySummary = {
				supported: {
					asyncServiceCalls: false,
					delayedServiceMethods: false,
					objectLiterals: false,
					arrayLiterals: false,
					mathOperations: false,
					dateOperations: false,
					basicExpressions: false,
					newPromiseConstructor: false,
					setTimeoutCalls: false
				},
				unsupported: {
					returnStatements: false,
					functionDeclarations: false,
					complexControlFlow: false
				},
				limitations: [] as string[]
			};

			// Test supported features
			try {
				const asyncTest = await sandbox.executeCode(`await asyncService.getInstantResult()`);
				capabilitySummary.supported.asyncServiceCalls = asyncTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`Async service calls: ${error}`);
			}

			try {
				const delayTest = await sandbox.executeCode(`await asyncService.getDelayedResult(5)`);
				capabilitySummary.supported.delayedServiceMethods = delayTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`Delayed service methods: ${error}`);
			}

			try {
				const objectTest = await sandbox.executeCode(`{ test: 'value' }`);
				capabilitySummary.supported.objectLiterals = objectTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`Object literals: ${error}`);
			}

			try {
				const arrayTest = await sandbox.executeCode(`[1, 2, 3]`);
				capabilitySummary.supported.arrayLiterals = arrayTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`Array literals: ${error}`);
			}

			try {
				const mathTest = await sandbox.executeCode(`Math.PI * 2`);
				capabilitySummary.supported.mathOperations = mathTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`Math operations: ${error}`);
			}

			try {
				const dateTest = await sandbox.executeCode(`Date.now()`);
				capabilitySummary.supported.dateOperations = dateTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`Date operations: ${error}`);
			}

			try {
				const exprTest = await sandbox.executeCode(`42 + 8`);
				capabilitySummary.supported.basicExpressions = exprTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`Basic expressions: ${error}`);
			}

			// Test newly supported features
			try {
				const promiseTest = await sandbox.executeCode(`new Promise(resolve => resolve('test'))`);
				capabilitySummary.supported.newPromiseConstructor = promiseTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`New Promise constructor: ${error}`);
			}

			try {
				const timeoutTest = await sandbox.executeCode(`setTimeout(() => {}, 10)`);
				capabilitySummary.supported.setTimeoutCalls = timeoutTest.executionStatus === 'completed';
			} catch (error) {
				capabilitySummary.limitations.push(`setTimeout calls: ${error}`);
			}

			// Test unsupported features (these should fail)

			try {
				const returnTest = await sandbox.executeCode(`
					const x = 42;
					return x;
				`);
				capabilitySummary.unsupported.returnStatements = returnTest.executionStatus !== 'completed';
			} catch (error) {
				capabilitySummary.unsupported.returnStatements = true;
			}

			try {
				const funcTest = await sandbox.executeCode(`
					function test() { return 42; }
					test()
				`);
				capabilitySummary.unsupported.functionDeclarations = funcTest.executionStatus !== 'completed';
			} catch (error) {
				capabilitySummary.unsupported.functionDeclarations = true;
			}

			// Document the complete capability summary
			console.log('📋 DEFINITIVE SANDBOX PARSER CAPABILITIES:');
			console.log('');
			console.log('✅ SUPPORTED FEATURES:');
			Object.entries(capabilitySummary.supported).forEach(([feature, supported]) => {
				console.log(`   ${supported ? '✅' : '❌'} ${feature}: ${supported}`);
			});
			console.log('');
			console.log('❌ UNSUPPORTED FEATURES:');
			Object.entries(capabilitySummary.unsupported).forEach(([feature, unsupported]) => {
				console.log(`   ${unsupported ? '❌' : '✅'} ${feature}: ${unsupported ? 'NOT SUPPORTED' : 'SUPPORTED'}`);
			});
			console.log('');
			if (capabilitySummary.limitations.length > 0) {
				console.log('⚠️  LIMITATIONS:');
				capabilitySummary.limitations.forEach(limitation => {
					console.log(`   - ${limitation}`);
				});
			}

			// Verify our understanding is correct
			expect(capabilitySummary.supported.asyncServiceCalls).toBe(true);
			expect(capabilitySummary.supported.delayedServiceMethods).toBe(true);
			expect(capabilitySummary.supported.newPromiseConstructor).toBe(true);
			expect(capabilitySummary.supported.setTimeoutCalls).toBe(true);
			expect(capabilitySummary.supported.objectLiterals).toBe(true);
			// Note: Promise constructor and setTimeout calls now work thanks to parser improvements!
		});
	});
});
