import React from 'react';
import { Trash2 } from 'lucide-react';
import type { K8sExamUserMsg, K8sStepMessage, K8sTopologyNode } from '../../types/k8s';
import { k8sColorVar } from '../topology/K8sTopologyCanvas';

interface LessonProps {
  mode: 'lesson';
  nodes: K8sTopologyNode[];
  messages: K8sStepMessage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

interface ExamProps {
  mode: 'exam';
  nodes: K8sTopologyNode[];
  messages: K8sExamUserMsg[];
  onRemove: (id: string) => void;
}

export const K8sSequenceDiagram: React.FC<LessonProps | ExamProps> = (props) => {
  const { nodes } = props;
  const colW = Math.max(145, Math.min(185, 760 / Math.max(1, nodes.length)));
  const leftOffset = 88;
  const svgW = leftOffset + nodes.length * colW + 30;
  const rows = props.messages.length;
  const rowH = 54;
  const headerH = 66;
  const svgH = Math.max(360, headerH + rows * rowH + 40);

  const xMap: Record<string, number> = {};
  nodes.forEach((n, idx) => {
    xMap[n.id] = leftOffset + idx * colW + colW / 2;
  });

  return (
    <div className="canvas-viewport" style={{ overflow: 'auto', padding: 14 }}>
      <svg width={svgW} height={svgH} style={{ display: 'block', margin: '0 auto' }}>
        <defs>
          <marker id="k8s-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="currentColor" />
          </marker>
        </defs>

        {nodes.map((n) => {
          const cx = xMap[n.id];
          return (
            <g key={n.id}>
              <rect x={cx - 60} y={8} width="120" height="44" rx="9" fill="var(--bg-surface)" stroke="var(--border-strong)" />
              <text x={cx} y={26} textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontWeight="600">
                {n.label}
              </text>
              {n.sublabel && (
                <text x={cx} y={42} textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  {n.sublabel}
                </text>
              )}
              <line x1={cx} y1={54} x2={cx} y2={svgH - 16} stroke="var(--border-subtle)" strokeDasharray="5 5" strokeWidth="1.5" />
            </g>
          );
        })}

        {props.mode === 'lesson' &&
          props.messages.map((msg, idx) => {
            const x1 = xMap[msg.fromNode];
            const x2 = xMap[msg.toNode];
            if (x1 === undefined || x2 === undefined) return null;
            const y = headerH + idx * rowH + 24;
            const sel = props.selectedId === msg.id;
            const color = k8sColorVar(msg.color);
            const isSelf = msg.fromNode === msg.toNode;
            const dir = x2 >= x1 ? 1 : -1;
            return (
              <g key={msg.id} style={{ cursor: 'pointer', color }} onClick={() => props.onSelect(msg.id)}>
                {sel && <rect x={6} y={y - 22} width={svgW - 12} height={40} rx={8} fill="var(--accent-step-soft)" />}
                <text x={14} y={y + 4} fill="var(--text-muted)" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  {msg.timestamp}
                </text>
                {isSelf ? (
                  <path d={`M ${x1} ${y - 10} C ${x1 + 55} ${y - 10}, ${x1 + 55} ${y + 12}, ${x1 + 6} ${y + 12}`} fill="none" stroke={color} strokeWidth={2.2} markerEnd="url(#k8s-arrow)" />
                ) : (
                  <line x1={x1 + dir * 4} y1={y} x2={x2 - dir * 8} y2={y} stroke={color} strokeWidth={sel ? 2.8 : 2} markerEnd="url(#k8s-arrow)" />
                )}
                <text x={isSelf ? x1 + 92 : (x1 + x2) / 2} y={y - 8} textAnchor="middle" fill={sel ? 'var(--text-primary)' : color} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  {msg.name.length > 28 ? msg.name.slice(0, 27) + '…' : msg.name}
                </text>
              </g>
            );
          })}

        {props.mode === 'exam' &&
          props.messages.map((msg, idx) => {
            const x1 = xMap[msg.from];
            const x2 = xMap[msg.to];
            if (x1 === undefined || x2 === undefined) return null;
            const y = headerH + idx * rowH + 24;
            const dir = x2 >= x1 ? 1 : -1;
            const color = 'var(--accent-primary)';
            return (
              <g key={msg.id} style={{ color }}>
                <text x={14} y={y + 4} fill="var(--text-muted)" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  #{idx + 1}
                </text>
                <line x1={x1 + dir * 4} y1={y} x2={x2 - dir * 8} y2={y} stroke={color} strokeWidth="2.2" markerEnd="url(#k8s-arrow)" />
                <text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontWeight="600">
                  {msg.type}
                </text>
                <g style={{ cursor: 'pointer' }} onClick={() => props.onRemove(msg.id)}>
                  <circle cx={svgW - 22} cy={y} r="11" fill="var(--bg-elevated)" />
                  <foreignObject x={svgW - 30} y={y - 8} width="16" height="16">
                    <div style={{ display: 'grid', placeItems: 'center', color: 'var(--msg-alert)' }}>
                      <Trash2 size={12} />
                    </div>
                  </foreignObject>
                </g>
              </g>
            );
          })}
      </svg>

      {rows === 0 && (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: '20px 0' }}>
          尚未新增時序操作，請從右側「你的任務」面板新增。
        </div>
      )}
    </div>
  );
};
