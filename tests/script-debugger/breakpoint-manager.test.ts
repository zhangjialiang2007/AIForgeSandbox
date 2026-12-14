/**
 * 断点管理器测试
 * 
 * 测试断点管理器的功能，包括断点设置、移除、条件断点等。
 * 
 * @author AI Forge Team
 * @version 1.0.0
 */

import { BreakpointManager } from '@/script-debugger';

describe('断点管理器测试', () => {
  let breakpointManager: BreakpointManager;

  beforeEach(() => {
    breakpointManager = new BreakpointManager();
  });

  describe('基本断点操作', () => {
    it('应该能够设置断点', () => {
      const breakpointId = breakpointManager.setBreakpoint(10);
      
      expect(breakpointId).toBeDefined();
      expect(breakpointManager.hasBreakpoint(10)).toBe(true);
      expect(breakpointManager.getBreakpoints()).toContain(10);
    });

    it('应该能够移除断点', () => {
      breakpointManager.setBreakpoint(10);
      expect(breakpointManager.hasBreakpoint(10)).toBe(true);

      const removed = breakpointManager.removeBreakpoint(10);
      expect(removed).toBe(true);
      expect(breakpointManager.hasBreakpoint(10)).toBe(false);
      expect(breakpointManager.getBreakpoints()).not.toContain(10);
    });

    it('应该能够清空所有断点', () => {
      breakpointManager.setBreakpoint(10);
      breakpointManager.setBreakpoint(20);
      breakpointManager.setBreakpoint(30);

      expect(breakpointManager.getBreakpoints()).toHaveLength(3);

      breakpointManager.clearAllBreakpoints();
      expect(breakpointManager.getBreakpoints()).toHaveLength(0);
    });

    it('应该正确处理重复设置断点', () => {
      const id1 = breakpointManager.setBreakpoint(10);
      const id2 = breakpointManager.setBreakpoint(10);

      // 应该返回相同的ID
      expect(id1).toBe(id2);
      expect(breakpointManager.getBreakpoints()).toHaveLength(1);
    });

    it('应该正确处理移除不存在的断点', () => {
      const removed = breakpointManager.removeBreakpoint(999);
      expect(removed).toBe(false);
    });
  });

  describe('断点信息管理', () => {
    it('应该能够获取断点信息', () => {
      breakpointManager.setBreakpoint(10);
      const info = breakpointManager.getBreakpointInfo(10);

      expect(info).toBeDefined();
      expect(info!.location.line).toBe(10);
      expect(info!.enabled).toBe(true);
      expect(info!.hitCount).toBe(0);
    });

    it('应该能够获取所有断点信息', () => {
      breakpointManager.setBreakpoint(10);
      breakpointManager.setBreakpoint(20);
      breakpointManager.setBreakpoint(30);

      const allInfo = breakpointManager.getAllBreakpointInfo();
      expect(allInfo).toHaveLength(3);
      expect(allInfo.map(info => info.location.line)).toEqual([10, 20, 30]);
    });

    it('应该能够根据ID获取断点信息', () => {
      const id = breakpointManager.setBreakpoint(10);
      const info = breakpointManager.getBreakpointInfoById(id);

      expect(info).toBeDefined();
      expect(info!.id).toBe(id);
      expect(info!.location.line).toBe(10);
    });

    it('应该能够根据ID移除断点', () => {
      const id = breakpointManager.setBreakpoint(10);
      expect(breakpointManager.hasBreakpoint(10)).toBe(true);

      const removed = breakpointManager.removeBreakpointById(id);
      expect(removed).toBe(true);
      expect(breakpointManager.hasBreakpoint(10)).toBe(false);
    });
  });

  describe('断点启用/禁用', () => {
    it('应该能够禁用断点', () => {
      breakpointManager.setBreakpoint(10);
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(true);

      const disabled = breakpointManager.disableBreakpoint(10);
      expect(disabled).toBe(true);
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(false);
    });

    it('应该能够启用断点', () => {
      breakpointManager.setBreakpoint(10);
      breakpointManager.disableBreakpoint(10);
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(false);

      const enabled = breakpointManager.enableBreakpoint(10);
      expect(enabled).toBe(true);
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(true);
    });

    it('应该能够切换断点状态', () => {
      breakpointManager.setBreakpoint(10);
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(true);

      let newState = breakpointManager.toggleBreakpoint(10);
      expect(newState).toBe(false);
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(false);

      newState = breakpointManager.toggleBreakpoint(10);
      expect(newState).toBe(true);
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(true);
    });
  });

  describe('条件断点', () => {
    it('应该能够设置条件断点', () => {
      const id = breakpointManager.setBreakpoint(10, 'x > 5');
      const info = breakpointManager.getBreakpointInfo(10);

      expect(info!.condition).toBe('x > 5');
    });

    it('应该能够更新断点条件', () => {
      breakpointManager.setBreakpoint(10);
      
      const updated = breakpointManager.setBreakpointCondition(10, 'y < 10');
      expect(updated).toBe(true);
      
      const condition = breakpointManager.getBreakpointCondition(10);
      expect(condition).toBe('y < 10');
    });

    it('应该能够移除断点条件', () => {
      breakpointManager.setBreakpoint(10, 'x > 5');
      
      const updated = breakpointManager.setBreakpointCondition(10, undefined);
      expect(updated).toBe(true);
      
      const condition = breakpointManager.getBreakpointCondition(10);
      expect(condition).toBeUndefined();
    });
  });

  describe('断点触发检查', () => {
    it('应该正确检查启用的断点', () => {
      breakpointManager.setBreakpoint(10);
      
      const shouldBreak = breakpointManager.shouldBreakAt(10);
      expect(shouldBreak).toBe(true);
      
      // 检查命中次数
      const info = breakpointManager.getBreakpointInfo(10);
      expect(info!.hitCount).toBe(1);
    });

    it('应该忽略禁用的断点', () => {
      breakpointManager.setBreakpoint(10);
      breakpointManager.disableBreakpoint(10);
      
      const shouldBreak = breakpointManager.shouldBreakAt(10);
      expect(shouldBreak).toBe(false);
      
      // 命中次数不应该增加
      const info = breakpointManager.getBreakpointInfo(10);
      expect(info!.hitCount).toBe(0);
    });

    it('应该正确评估条件断点', () => {
      breakpointManager.setBreakpoint(10, 'x > 5');
      
      // 条件为真
      let shouldBreak = breakpointManager.shouldBreakAt(10, { x: 10 });
      expect(shouldBreak).toBe(true);
      
      // 条件为假
      shouldBreak = breakpointManager.shouldBreakAt(10, { x: 3 });
      expect(shouldBreak).toBe(false);
    });

    it('应该处理条件评估错误', () => {
      breakpointManager.setBreakpoint(10, 'invalidExpression()');
      
      // 条件评估失败时应该触发断点
      const shouldBreak = breakpointManager.shouldBreakAt(10, {});
      expect(shouldBreak).toBe(true);
    });
  });

  describe('命中次数管理', () => {
    it('应该正确跟踪命中次数', () => {
      breakpointManager.setBreakpoint(10);
      
      expect(breakpointManager.getBreakpointHitCount(10)).toBe(0);
      
      breakpointManager.shouldBreakAt(10);
      expect(breakpointManager.getBreakpointHitCount(10)).toBe(1);
      
      breakpointManager.shouldBreakAt(10);
      expect(breakpointManager.getBreakpointHitCount(10)).toBe(2);
    });

    it('应该能够重置命中次数', () => {
      breakpointManager.setBreakpoint(10);
      breakpointManager.shouldBreakAt(10);
      breakpointManager.shouldBreakAt(10);
      
      expect(breakpointManager.getBreakpointHitCount(10)).toBe(2);
      
      const reset = breakpointManager.resetBreakpointHitCount(10);
      expect(reset).toBe(true);
      expect(breakpointManager.getBreakpointHitCount(10)).toBe(0);
    });

    it('应该能够重置所有命中次数', () => {
      breakpointManager.setBreakpoint(10);
      breakpointManager.setBreakpoint(20);
      
      breakpointManager.shouldBreakAt(10);
      breakpointManager.shouldBreakAt(20);
      
      expect(breakpointManager.getBreakpointHitCount(10)).toBe(1);
      expect(breakpointManager.getBreakpointHitCount(20)).toBe(1);
      
      breakpointManager.resetAllHitCounts();
      
      expect(breakpointManager.getBreakpointHitCount(10)).toBe(0);
      expect(breakpointManager.getBreakpointHitCount(20)).toBe(0);
    });
  });

  describe('断点统计', () => {
    it('应该提供正确的统计信息', () => {
      breakpointManager.setBreakpoint(10);
      breakpointManager.setBreakpoint(20, 'x > 5');
      breakpointManager.setBreakpoint(30);
      breakpointManager.disableBreakpoint(30);
      
      const stats = breakpointManager.getBreakpointStats();
      
      expect(stats.total).toBe(3);
      expect(stats.enabled).toBe(2);
      expect(stats.disabled).toBe(1);
      expect(stats.withConditions).toBe(1);
    });
  });

  describe('断点导入导出', () => {
    it('应该能够导出断点配置', () => {
      breakpointManager.setBreakpoint(10, 'x > 5');
      breakpointManager.setBreakpoint(20);
      breakpointManager.disableBreakpoint(20);
      
      const exported = breakpointManager.exportBreakpoints();
      
      expect(exported).toHaveLength(2);
      expect(exported[0].location.line).toBe(10);
      expect(exported[0].condition).toBe('x > 5');
      expect(exported[1].location.line).toBe(20);
      expect(exported[1].enabled).toBe(false);
    });

    it('应该能够导入断点配置', () => {
      const breakpoints = [
        {
          id: 'bp_1',
          location: { line: 10 },
          enabled: true,
          condition: 'x > 5',
          hitCount: 0
        },
        {
          id: 'bp_2',
          location: { line: 20 },
          enabled: false,
          hitCount: 0
        }
      ];
      
      breakpointManager.importBreakpoints(breakpoints as any);
      
      expect(breakpointManager.getBreakpoints()).toEqual([10, 20]);
      expect(breakpointManager.getBreakpointCondition(10)).toBe('x > 5');
      expect(breakpointManager.isBreakpointEnabled(10)).toBe(true);
      expect(breakpointManager.isBreakpointEnabled(20)).toBe(false);
    });
  });
});
