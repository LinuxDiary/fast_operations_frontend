import {
  RectNode,
  RectNodeModel,
  EllipseNode,
  EllipseNodeModel,
  DiamondNode,
  DiamondNodeModel,
} from '@logicflow/core';

// ── 开始节点 (椭圆, 绿色) ──────────────────────────────────────────────
export class WfStartNodeModel extends EllipseNodeModel {
  setAttributes() {
    this.rx = 60;
    this.ry = 28;
  }
  getNodeStyle() {
    const base = super.getNodeStyle();
    return { ...base, fill: '#e8f5e9', stroke: '#4caf50', strokeWidth: 2 };
  }
  getTextStyle() {
    const base = super.getTextStyle();
    return { ...base, fontSize: 13, fontWeight: '600', color: '#2e7d32' };
  }
}
export { EllipseNode as WfStartNodeView };

// ── 结束节点 (椭圆, 灰色) ──────────────────────────────────────────────
export class WfEndNodeModel extends EllipseNodeModel {
  setAttributes() {
    this.rx = 60;
    this.ry = 28;
  }
  getNodeStyle() {
    const base = super.getNodeStyle();
    return { ...base, fill: '#f5f5f5', stroke: '#757575', strokeWidth: 2 };
  }
  getTextStyle() {
    const base = super.getTextStyle();
    return { ...base, fontSize: 13, fontWeight: '600', color: '#424242' };
  }
}
export { EllipseNode as WfEndNodeView };

// ── 任务节点 (矩形, 蓝色) ──────────────────────────────────────────────
export class WfTaskNodeModel extends RectNodeModel {
  setAttributes() {
    this.width = 180;
    this.height = 72;
    this.radius = 10;
  }
  getNodeStyle() {
    const base = super.getNodeStyle();
    return { ...base, fill: '#eff6ff', stroke: '#3b82f6', strokeWidth: 2, radius: 10 };
  }
  getTextStyle() {
    const base = super.getTextStyle();
    return { ...base, fontSize: 13, fontWeight: '600', color: '#1d4ed8' };
  }
}
export { RectNode as WfTaskNodeView };

// ── 条件节点 (菱形, 橙色) ──────────────────────────────────────────────
export class WfConditionNodeModel extends DiamondNodeModel {
  setAttributes() {
    this.rx = 60;
    this.ry = 40;
  }
  getNodeStyle() {
    const base = super.getNodeStyle();
    return { ...base, fill: '#fff8e1', stroke: '#f59e0b', strokeWidth: 2 };
  }
  getTextStyle() {
    const base = super.getTextStyle();
    return { ...base, fontSize: 12, fontWeight: '600', color: '#92400e' };
  }
}
export { DiamondNode as WfConditionNodeView };
