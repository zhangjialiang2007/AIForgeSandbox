// 任务分析器实例
// 配合 task-queue-processor.js 使用的任务分析实例

class TaskAnalytics {
    constructor(config = {}) {
        this.config = {
            analysisWindow: 100, // 分析窗口大小
            performanceThreshold: 5000, // 性能阈值(ms)
            ...config
        };
        this.name = 'TaskAnalytics';
        this.taskHistory = [];
        this.performanceMetrics = {
            totalTasks: 0,
            completedTasks: 0,
            failedTasks: 0,
            averageExecutionTime: 0,
            totalExecutionTime: 0
        };
        this.typeStatistics = new Map();
        this.priorityStatistics = new Map();
    }

    /**
     * 分析任务执行结果
     * @param {Object} taskResult - 任务执行结果
     * @returns {Object} 分析结果
     */
    async analyzeTask(taskResult) {
        // 添加到历史记录
        this.taskHistory.push({
            ...taskResult,
            analyzedAt: new Date().toISOString()
        });

        // 维护历史记录大小
        if (this.taskHistory.length > this.config.analysisWindow) {
            this.taskHistory.shift();
        }

        // 更新性能指标
        this.updatePerformanceMetrics(taskResult);
        
        // 更新类型统计
        this.updateTypeStatistics(taskResult);
        
        // 更新优先级统计
        this.updatePriorityStatistics(taskResult);

        // 性能分析
        const performanceAnalysis = this.analyzePerformance(taskResult);
        
        // 趋势分析
        const trendAnalysis = this.analyzeTrends();

        return {
            taskId: taskResult.id,
            performance: performanceAnalysis,
            trends: trendAnalysis,
            recommendations: this.generateRecommendations(taskResult, performanceAnalysis),
            timestamp: new Date().toISOString()
        };
    }

    /**
     * 更新性能指标
     * @param {Object} taskResult - 任务结果
     */
    updatePerformanceMetrics(taskResult) {
        this.performanceMetrics.totalTasks++;
        
        if (taskResult.status === 'completed') {
            this.performanceMetrics.completedTasks++;
            if (taskResult.duration) {
                this.performanceMetrics.totalExecutionTime += taskResult.duration;
                this.performanceMetrics.averageExecutionTime = 
                    this.performanceMetrics.totalExecutionTime / this.performanceMetrics.completedTasks;
            }
        } else if (taskResult.status === 'failed') {
            this.performanceMetrics.failedTasks++;
        }
    }

    /**
     * 更新任务类型统计
     * @param {Object} taskResult - 任务结果
     */
    updateTypeStatistics(taskResult) {
        const type = taskResult.type;
        if (!this.typeStatistics.has(type)) {
            this.typeStatistics.set(type, {
                total: 0,
                completed: 0,
                failed: 0,
                totalDuration: 0,
                averageDuration: 0
            });
        }

        const stats = this.typeStatistics.get(type);
        stats.total++;
        
        if (taskResult.status === 'completed') {
            stats.completed++;
            if (taskResult.duration) {
                stats.totalDuration += taskResult.duration;
                stats.averageDuration = stats.totalDuration / stats.completed;
            }
        } else if (taskResult.status === 'failed') {
            stats.failed++;
        }
    }

    /**
     * 更新优先级统计
     * @param {Object} taskResult - 任务结果
     */
    updatePriorityStatistics(taskResult) {
        const priority = taskResult.priority;
        if (!this.priorityStatistics.has(priority)) {
            this.priorityStatistics.set(priority, {
                total: 0,
                completed: 0,
                failed: 0,
                averageWaitTime: 0
            });
        }

        const stats = this.priorityStatistics.get(priority);
        stats.total++;
        
        if (taskResult.status === 'completed') {
            stats.completed++;
        } else if (taskResult.status === 'failed') {
            stats.failed++;
        }
    }

    /**
     * 分析任务性能
     * @param {Object} taskResult - 任务结果
     * @returns {Object} 性能分析结果
     */
    analyzePerformance(taskResult) {
        const isSlowTask = taskResult.duration > this.config.performanceThreshold;
        const successRate = this.performanceMetrics.totalTasks > 0 ? 
            (this.performanceMetrics.completedTasks / this.performanceMetrics.totalTasks) * 100 : 0;

        return {
            isSlowTask,
            duration: taskResult.duration,
            threshold: this.config.performanceThreshold,
            successRate: successRate.toFixed(2),
            averageExecutionTime: this.performanceMetrics.averageExecutionTime.toFixed(2),
            performanceRating: this.calculatePerformanceRating(taskResult.duration)
        };
    }

    /**
     * 计算性能评级
     * @param {number} duration - 执行时间
     * @returns {string} 性能评级
     */
    calculatePerformanceRating(duration) {
        if (duration < this.config.performanceThreshold * 0.5) return 'excellent';
        if (duration < this.config.performanceThreshold) return 'good';
        if (duration < this.config.performanceThreshold * 2) return 'fair';
        return 'poor';
    }

    /**
     * 分析趋势
     * @returns {Object} 趋势分析结果
     */
    analyzeTrends() {
        if (this.taskHistory.length < 10) {
            return { message: '数据不足，无法进行趋势分析' };
        }

        const recentTasks = this.taskHistory.slice(-10);
        const olderTasks = this.taskHistory.slice(-20, -10);

        const recentSuccessRate = (recentTasks.filter(t => t.status === 'completed').length / recentTasks.length) * 100;
        const olderSuccessRate = olderTasks.length > 0 ? 
            (olderTasks.filter(t => t.status === 'completed').length / olderTasks.length) * 100 : recentSuccessRate;

        const recentAvgDuration = recentTasks
            .filter(t => t.duration)
            .reduce((sum, t) => sum + t.duration, 0) / recentTasks.filter(t => t.duration).length;

        const olderAvgDuration = olderTasks.length > 0 ? 
            olderTasks.filter(t => t.duration).reduce((sum, t) => sum + t.duration, 0) / olderTasks.filter(t => t.duration).length : recentAvgDuration;

        return {
            successRateTrend: recentSuccessRate - olderSuccessRate,
            performanceTrend: olderAvgDuration - recentAvgDuration, // 正值表示性能提升
            recentSuccessRate: recentSuccessRate.toFixed(2),
            recentAvgDuration: recentAvgDuration.toFixed(2)
        };
    }

    /**
     * 生成建议
     * @param {Object} taskResult - 任务结果
     * @param {Object} performanceAnalysis - 性能分析
     * @returns {Array} 建议列表
     */
    generateRecommendations(taskResult, performanceAnalysis) {
        const recommendations = [];

        if (performanceAnalysis.isSlowTask) {
            recommendations.push(`任务 ${taskResult.type} 执行时间过长，建议优化算法或增加资源`);
        }

        if (parseFloat(performanceAnalysis.successRate) < 90) {
            recommendations.push('整体成功率偏低，建议检查错误处理逻辑');
        }

        if (performanceAnalysis.performanceRating === 'poor') {
            recommendations.push('性能评级较差，建议进行性能调优');
        }

        const typeStats = this.typeStatistics.get(taskResult.type);
        if (typeStats && typeStats.failed / typeStats.total > 0.1) {
            recommendations.push(`${taskResult.type} 类型任务失败率较高，建议重点关注`);
        }

        return recommendations;
    }

    /**
     * 获取详细报告
     * @returns {Object} 详细分析报告
     */
    getDetailedReport() {
        return {
            overview: this.performanceMetrics,
            typeStatistics: Object.fromEntries(this.typeStatistics),
            priorityStatistics: Object.fromEntries(this.priorityStatistics),
            recentTasks: this.taskHistory.slice(-10),
            trends: this.analyzeTrends(),
            config: this.config,
            generatedAt: new Date().toISOString()
        };
    }

    /**
     * 重置分析器
     */
    reset() {
        this.taskHistory = [];
        this.performanceMetrics = {
            totalTasks: 0,
            completedTasks: 0,
            failedTasks: 0,
            averageExecutionTime: 0,
            totalExecutionTime: 0
        };
        this.typeStatistics.clear();
        this.priorityStatistics.clear();
        console.log('🔄 任务分析器已重置');
    }

    /**
     * 获取实例状态
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            name: this.name,
            isActive: true,
            tasksAnalyzed: this.performanceMetrics.totalTasks,
            historySize: this.taskHistory.length,
            successRate: this.performanceMetrics.totalTasks > 0 ? 
                ((this.performanceMetrics.completedTasks / this.performanceMetrics.totalTasks) * 100).toFixed(2) : '0',
            averageExecutionTime: this.performanceMetrics.averageExecutionTime.toFixed(2),
            config: this.config
        };
    }
}

// 静态方法：获取JSDoc描述
TaskAnalytics.getJSDocDescription = function() {
    return `/**
 * 分析任务执行结果
 * @param {Object} taskResult - 任务执行结果对象
 * @returns {Promise<Object>} 分析结果，包含性能分析、趋势分析、建议等
 * @public
 * @analytics
 */
analyzeTask(params) { }

/**
 * 获取详细分析报告
 * @returns {Object} 包含概览、统计、趋势等的详细报告
 * @public
 * @reporting
 */
getDetailedReport(params) { }

/**
 * 重置分析器状态
 * @returns {void} 清空所有分析数据和统计信息
 * @public
 * @control
 */
reset(params) { }

/**
 * 获取实例状态
 * @returns {Object} 分析器的当前状态信息
 * @public
 * @status
 */
getStatus(params) { }`;
};

// 导出类定义
if (typeof window !== 'undefined') {
    window.TaskAnalytics = TaskAnalytics;
    console.log('📊 TaskAnalytics 实例类已加载');
}

// 如果在Node.js环境中
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TaskAnalytics;
}
