/**
 * 测试专用夹具：形态接近 sandbox-tester 任务队列模板（async start + 同步 pause），
 * 不依赖 public 目录。
 */
console.log('fixture task queue processor');

let queueState = {
	isProcessing: false,
	isPaused: false,
	taskQueue: [],
	taskIdCounter: 0
};

class TaskQueueProcessor {
	constructor() {
		this.maxConcurrentTasks = 3;
	}

	async start() {
		if (queueState.isProcessing) {
			return;
		}
		queueState.isProcessing = true;
		queueState.isPaused = false;
		await this.runProcessingLoop();
	}

	pause() {
		if (!queueState.isProcessing) {
			return;
		}
		queueState.isPaused = !queueState.isPaused;
	}

	stop() {
		queueState.isProcessing = false;
		queueState.isPaused = false;
	}

	async runProcessingLoop() {
		await new Promise((r) => setTimeout(r, 0));
	}
}
