import React from 'react';
import { Trash2 } from 'lucide-react';
import type { BuiltPacket, ExamUserMessage, TopologyNode } from '../../types/protocol';
import { packetColorVar } from '../topology/TopologyCanvas';

interface LessonSeqProps {
  mode: 'lesson';
  nodes: TopologyNode[];
  packets: BuiltPacket[];
  selectedPacketId: string | null;
  onSelectPacket: (id: string) => void;
}

interface ExamSeqProps {
  mode: 'exam';
  nodes: TopologyNode[];
  messages: ExamUserMessage[];
  onRemoveMessage: (id: string) => void;
}

type Props = LessonSeqProps | ExamSeqProps;

export const SequenceDiagram: React.FC<Props> = (props) => {
  const { nodes } = props;
  const colWidth = Math.max(145, Math.min(190, 760 / Math.max(1, nodes.length)));
  const leftOffset = 88;
  const svgWidth = leftOffset + nodes.length * colWidth + 30;

  const rowCount = props.mode === 'lesson' ? props.packets.length : props.messages.length;
  const rowHeight = 52;
  const headerHeight = 64;
  const svgHeight = Math.max(360, headerHeight + rowCount * rowHeight + 40);

  const nodeXMap: Record<string, number> = {};
  nodes.forEach((n, idx) => {
    nodeXMap[n.id] = leftOffset + idx * colWidth + colWidth / 2;
  });

  return (
    <div className="canvas-viewport" style={{ overflow: 'auto', padding: 0 }}>
      <div className="seq-container">
        <svg width={svgWidth} height={svgHeight} style={{ display: 'block', margin: '0 auto' }}>
          <defs>
            <marker
              id="seq-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="currentColor" />
            </marker>
          </defs>

          {/* Lifelines */}
          {nodes.map((n) => {
            const cx = nodeXMap[n.id];
            return (
              <g key={n.id}>
                <rect
                  x={cx - 60}
                  y={8}
                  width="120"
                  height="44"
                  rx="9"
                  fill="var(--bg-surface)"
                  stroke="var(--border-strong)"
                />
                <text
                  x={cx}
                  y={26}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="12"
                  fontWeight="600"
                >
                  {n.label}
                </text>
                {n.ip && (
                  <text
                    x={cx}
                    y={42}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {n.ip}
                  </text>
                )}
                <line
                  x1={cx}
                  y1={54}
                  x2={cx}
                  y2={svgHeight - 16}
                  stroke="var(--border-subtle)"
                  strokeDasharray="5 5"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}

          {/* Lesson Mode Packets */}
          {props.mode === 'lesson' &&
            props.packets.map((pkt, idx) => {
              const x1 = nodeXMap[pkt.fromNode];
              const x2 = nodeXMap[pkt.toNode];
              if (x1 === undefined || x2 === undefined) return null;
              const y = headerHeight + idx * rowHeight + 24;
              const isSelected = props.selectedPacketId === pkt.id;
              const color = packetColorVar(pkt.colorKind);
              const dir = x2 >= x1 ? 1 : -1;
              return (
                <g
                  key={pkt.id}
                  style={{ cursor: 'pointer', color }}
                  onClick={() => props.onSelectPacket(pkt.id)}
                >
                  {isSelected && (
                    <rect
                      x={6}
                      y={y - 22}
                      width={svgWidth - 12}
                      height={40}
                      rx={8}
                      fill="var(--accent-step-soft)"
                    />
                  )}
                  <text
                    x={14}
                    y={y + 4}
                    fill="var(--text-muted)"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pkt.timestamp}
                  </text>
                  <line
                    x1={x1 + dir * 4}
                    y1={y}
                    x2={x2 - dir * 8}
                    y2={y}
                    stroke={color}
                    strokeWidth={isSelected ? 2.8 : 2}
                    markerEnd="url(#seq-arrow)"
                  />
                  <rect
                    x={(x1 + x2) / 2 - 92}
                    y={y - 20}
                    width="184"
                    height="18"
                    rx="5"
                    fill="var(--bg-canvas)"
                    stroke={isSelected ? color : 'none'}
                    strokeWidth="1"
                  />
                  <text
                    x={(x1 + x2) / 2}
                    y={y - 7}
                    textAnchor="middle"
                    fill={isSelected ? 'var(--text-primary)' : color}
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pkt.name.length > 26 ? pkt.name.slice(0, 25) + '…' : pkt.name}
                  </text>
                </g>
              );
            })}

          {/* Exam Mode Messages */}
          {props.mode === 'exam' &&
            props.messages.map((msg, idx) => {
              const x1 = nodeXMap[msg.from];
              const x2 = nodeXMap[msg.to];
              if (x1 === undefined || x2 === undefined) return null;
              const y = headerHeight + idx * rowHeight + 24;
              const dir = x2 >= x1 ? 1 : -1;
              const color = 'var(--accent-primary)';
              return (
                <g key={msg.id} style={{ color }}>
                  <text
                    x={14}
                    y={y + 4}
                    fill="var(--text-muted)"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    #{idx + 1}
                  </text>
                  <line
                    x1={x1 + dir * 4}
                    y1={y}
                    x2={x2 - dir * 8}
                    y2={y}
                    stroke={color}
                    strokeWidth="2.2"
                    markerEnd="url(#seq-arrow)"
                  />
                  <text
                    x={(x1 + x2) / 2}
                    y={y - 8}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="11.5"
                    fontWeight="600"
                  >
                    {msg.type}
                  </text>
                  <g
                    style={{ cursor: 'pointer' }}
                    onClick={() => props.onRemoveMessage(msg.id)}
                  >
                    <circle cx={svgWidth - 22} cy={y} r="11" fill="var(--bg-elevated)" />
                    <foreignObject x={svgWidth - 30} y={y - 8} width="16" height="16">
                      <div style={{ display: 'grid', placeItems: 'center', color: 'var(--pkt-alert)' }}>
                        <Trash2 size={12} />
                      </div>
                    </foreignObject>
                  </g>
                </g>
              );
            })}
        </svg>

        {rowCount === 0 && (
          <div
            style={{
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: 13,
              padding: '24px 0',
            }}
          >
            {props.mode === 'exam'
              ? '尚未新增訊息箭頭，請從右側「你的任務」面板選擇訊息類型、起點與終點並點擊「+ 新增訊息」。'
              : '此步驟無封包資料。'}
          </div>
        )}
      </div>
    </div>
  );
};
