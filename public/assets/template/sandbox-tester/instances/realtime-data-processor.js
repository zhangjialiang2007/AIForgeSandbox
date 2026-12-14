// 实时数据处理器实例
// 配合 realtime-monitor.js 使用的数据处理实例

class RealtimeDataProcessor {
    constructor(config = {}) {
        this.config = {
            bufferSize: 50,
            alertThreshold: 150,
            smoothingFactor: 0.3,
            ...config
        };
        this.name = 'RealtimeDataProcessor';
        this.dataBuffer = [];
        this.processedCount = 0;
        this.alerts = [];
    }

    /**
     * 处理实时数据点
     * @param {Object} dataPoint - 数据点对象
     * @returns {Object} 处理结果
     */
    async processDataPoint(dataPoint) {
        this.processedCount++;
        
        // 添加到缓冲区
        this.dataBuffer.push({
            ...dataPoint,
            processedAt: new Date().toISOString(),
            processId: this.processedCount
        });

        // 维护缓冲区大小
        if (this.dataBuffer.length > this.config.bufferSize) {
            this.dataBuffer.shift();
        }

        // 数据平滑处理
        const smoothedValue = this.applySmoothingFilter(dataPoint.value);
        
        // 异常检测
        const anomaly = this.detectAnomaly(smoothedValue);
        
        // 生成警报
        if (anomaly.isAnomaly) {
            this.generateAlert(dataPoint, anomaly);
        }

        return {
            original: dataPoint,
            smoothed: smoothedValue,
            anomaly: anomaly,
            bufferSize: this.dataBuffer.length,
            processId: this.processedCount
        };
    }

    /**
     * 应用平滑滤波器
     * @param {number} currentValue - 当前值
     * @returns {number} 平滑后的值
     */
    applySmoothingFilter(currentValue) {
        if (this.dataBuffer.length < 2) {
            return currentValue;
        }

        const previousValue = this.dataBuffer[this.dataBuffer.length - 2].value;
        return previousValue * (1 - this.config.smoothingFactor) + 
               currentValue * this.config.smoothingFactor;
    }

    /**
     * 异常检测
     * @param {number} value - 要检测的值
     * @returns {Object} 异常检测结果
     */
    detectAnomaly(value) {
        const isAnomaly = value > this.config.alertThreshold;
        const severity = isAnomaly ? 
            (value > this.config.alertThreshold * 1.5 ? 'high' : 'medium') : 'low';

        return {
            isAnomaly,
            severity,
            threshold: this.config.alertThreshold,
            deviation: Math.abs(value - this.config.alertThreshold)
        };
    }

    /**
     * 生成警报
     * @param {Object} dataPoint - 原始数据点
     * @param {Object} anomaly - 异常信息
     */
    generateAlert(dataPoint, anomaly) {
        const alert = {
            id: `alert_${Date.now()}`,
            timestamp: new Date().toISOString(),
            value: dataPoint.value,
            severity: anomaly.severity,
            message: `数据值 ${dataPoint.value} 超过阈值 ${this.config.alertThreshold}`,
            deviation: anomaly.deviation
        };

        this.alerts.push(alert);
        
        // 保持最近20个警报
        if (this.alerts.length > 20) {
            this.alerts.shift();
        }

        console.log(`🚨 [${anomaly.severity.toUpperCase()}] ${alert.message}`);
    }

    /**
     * 获取统计信息
     * @returns {Object} 统计数据
     */
    getStatistics() {
        if (this.dataBuffer.length === 0) {
            return { message: '暂无数据' };
        }

        const values = this.dataBuffer.map(d => d.value);
        const min = Math.min(...values);
        const max = Math.max(...values);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        const variance = values.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / values.length;
        const stdDev = Math.sqrt(variance);

        return {
            processedCount: this.processedCount,
            bufferSize: this.dataBuffer.length,
            statistics: {
                min: min.toFixed(2),
                max: max.toFixed(2),
                average: avg.toFixed(2),
                standardDeviation: stdDev.toFixed(2),
                variance: variance.toFixed(2)
            },
            alerts: {
                total: this.alerts.length,
                recent: this.alerts.slice(-5)
            },
            config: this.config
        };
    }

    /**
     * 重置处理器状态
     */
    reset() {
        this.dataBuffer = [];
        this.processedCount = 0;
        this.alerts = [];
        console.log('🔄 数据处理器已重置');
    }

    /**
     * 更新配置
     * @param {Object} newConfig - 新配置
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        console.log('⚙️ 配置已更新:', this.config);
    }

    /**
     * 获取实例状态
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            name: this.name,
            isActive: true,
            processedCount: this.processedCount,
            bufferSize: this.dataBuffer.length,
            alertCount: this.alerts.length,
            config: this.config,
            lastProcessed: this.dataBuffer.length > 0 ? 
                this.dataBuffer[this.dataBuffer.length - 1].timestamp : null
        };
    }
}

// 静态方法：获取JSDoc描述
RealtimeDataProcessor.getJSDocDescription = function() {
    return `/**
 * 处理实时数据点
 * @param {Object} dataPoint - 包含value、timestamp等字段的数据点
 * @returns {Promise<Object>} 处理结果，包含原始值、平滑值、异常检测等信息
 * @public
 * @data-processing
 */
processDataPoint(params) { }

/**
 * 获取统计信息
 * @returns {Object} 包含处理统计、数据统计、警报信息的对象
 * @public
 * @statistics
 */
getStatistics(params) { }

/**
 * 重置处理器状态
 * @returns {void} 清空所有缓存数据和统计信息
 * @public
 * @control
 */
reset(params) { }

/**
 * 更新配置参数
 * @param {Object} newConfig - 新的配置对象
 * @returns {void} 更新处理器配置
 * @public
 * @configuration
 */
updateConfig(params) { }

/**
 * 获取实例状态
 * @returns {Object} 实例的当前状态信息
 * @public
 * @status
 */
getStatus(params) { }`;
};

// 导出类定义
if (typeof window !== 'undefined') {
    window.RealtimeDataProcessor = RealtimeDataProcessor;
    console.log('📦 RealtimeDataProcessor 实例类已加载');
}

// 如果在Node.js环境中
if (typeof module !== 'undefined' && module.exports) {
    module.exports = RealtimeDataProcessor;
}
