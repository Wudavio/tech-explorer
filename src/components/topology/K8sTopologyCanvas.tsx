import React, { useMemo, useRef, useState } from 'react';
import { Compass, Minus, Plus, RotateCcw, RotateCw, Tag } from 'lucide-react';
import type {
  K8sMessageColor,
  K8sStepMessage,
  K8sTopologyLink,
  K8sTopologyNode,
} from '../../types/k8s';
import { K8sIsometricNode } from './K8sIsometricNode';

interface Props {
  nodes: K8sTopologyNode[];
  links: K8sTopologyLink[];
  activeMessage?: K8sStepMessage | null;
  progress?: number;
  showLabels?: boolean;
  onToggleLabels?: () => void;
  zoom: number;
  rotationDeg: number;
  onZoomChange: (next: number) => void;
  onRotationChange: (next: number) => void;
  onResetView: () => void;
  examLinkMode?: boolean;
  selectedNodeId?: string | null;
  onNodeClick?: (id: string) => void;
  onLinkClick?: (from: string, to: string) => void;
}

export function k8sColorVar(color?: K8sMessageColor): string {
  switch (color) {
    case 'api':
      return 'var(--msg-api)';
    case 'etcd':
      return 'var(--msg-etcd)';
    case 'watch':
      return 'var(--msg-watch)';
    case 'traffic':
      return 'var(--msg-traffic)';
    case 'dns':
      return 'var(--msg-dns)';
    case 'schedule':
      return 'var(--msg-schedule)';
    case 'storage':
      return 'var(--msg-storage)';
    case 'security':
      return 'var(--msg-security)';
    case 'alert':
      return 'var(--msg-alert)';
    default:
      return 'var(--accent-step)';
  }
}

function projectIso(
  x: number,
  y: number,
  rotDeg: number,
  zoom: number,
  pan: { x: number; y: number }
) {
  const rad = (rotDeg * Math.PI) / 180;
  const rx = x * Math.cos(rad) - y * Math.sin(rad);
  const ry = x * Math.sin(rad) + y * Math.cos(rad);
  const scale = 128 * zoom;
  return {
    sx: 460 + pan.x + (rx - ry * 0.25) * scale,
    sy: 200 + pan.y + (ry * 0.72 + rx * 0.16) * scale,
  };
}

export const K8sTopologyCanvas: React.FC<Props> = ({
  nodes,
  links,
  activeMessage,
  progress = 0.5,
  showLabels = true,
  onToggleLabels,
  zoom,
  rotationDeg,
  onZoomChange,
  onRotationChange,
  onResetView,
  examLinkMode = false,
  selectedNodeId,
  onNodeClick,
  onLinkClick,
}) => {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, sx: 0, sy: 0, ox: 0, oy: 0 });

  const projected = useMemo(() => {
    const map: Record<string, { sx: number; sy: number; node: K8sTopologyNode }> = {};
    for (const n of nodes) {
      map[n.id] = { ...projectIso(n.x, n.y, rotationDeg, zoom, pan), node: n };
    }
    return map;
  }, [nodes, rotationDeg, zoom, pan]);

  const gridLines = useMemo(() => {
    const out: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let i = -6; i <= 6; i++) {
      const a = projectIso(i, -6, rotationDeg, zoom, pan);
      const b = projectIso(i, 6, rotationDeg, zoom, pan);
      out.push({ x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy });
      const c = projectIso(-6, i, rotationDeg, zoom, pan);
      const d = projectIso(6, i, rotationDeg, zoom, pan);
      out.push({ x1: c.sx, y1: c.sy, x2: d.sx, y2: d.sy });
    }
    return out;
  }, [rotationDeg, zoom, pan]);

  const bubblePos = useMemo(() => {
    if (!activeMessage || activeMessage.path.length === 0) return null;
    const path = activeMessage.path.filter((id) => projected[id]);
    if (path.length === 0) return null;
    if (path.length === 1) return projected[path[0]];
    const segs = path.length - 1;
    const clamped = Math.max(0, Math.min(0.9999, progress));
    const idx = Math.floor(clamped * segs);
    const t = clamped * segs - idx;
    const p1 = projected[path[idx]];
    const p2 = projected[path[idx + 1]];
    return {
      sx: p1.sx + (p2.sx - p1.sx) * t,
      sy: p1.sy + (p2.sy - p1.sy) * t,
    };
  }, [activeMessage, progress, projected]);

  return (
    <div
      className="canvas-viewport"
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest('[data-node-hit="true"]')) return;
        dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
      }}
      onMouseMove={(e) => {
        if (!dragRef.current.active) return;
        setPan({
          x: dragRef.current.ox + (e.clientX - dragRef.current.sx),
          y: dragRef.current.oy + (e.clientY - dragRef.current.sy),
        });
      }}
      onMouseUp={() => {
        dragRef.current.active = false;
      }}
      onMouseLeave={() => {
        dragRef.current.active = false;
      }}
    >
      <div className="canvas-controls">
        <button type="button" className="canvas-ctrl-btn" title="縮小 (-)" onClick={() => onZoomChange(Math.max(0.65, +(zoom - 0.15).toFixed(2)))}>
          <Minus size={15} />
        </button>
        <button type="button" className="canvas-ctrl-btn" title="放大 (+)" onClick={() => onZoomChange(Math.min(1.6, +(zoom + 0.15).toFixed(2)))}>
          <Plus size={15} />
        </button>
        <button type="button" className="canvas-ctrl-btn" title="左轉 (Q)" onClick={() => onRotationChange(rotationDeg - 12)}>
          <RotateCcw size={15} />
        </button>
        <button type="button" className="canvas-ctrl-btn" title="右轉 (E)" onClick={() => onRotationChange(rotationDeg + 12)}>
          <RotateCw size={15} />
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          title="重設視角"
          onClick={() => {
            setPan({ x: 0, y: 0 });
            onResetView();
          }}
        >
          <Compass size={15} />
        </button>
        {onToggleLabels && (
          <button
            type="button"
            className={`canvas-ctrl-btn ${showLabels ? 'active' : ''}`}
            title="顯示/隱藏標籤"
            onClick={onToggleLabels}
          >
            <Tag size={15} />
          </button>
        )}
      </div>

      {examLinkMode && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            zIndex: 5,
            padding: '5px 10px',
            borderRadius: 8,
            fontSize: 12,
            background: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {selectedNodeId
            ? `已選起點「${projected[selectedNodeId]?.node.label ?? selectedNodeId}」，請點選另一元件建立連線`
            : '點選兩個 K8s 元件建立架構連線；點選線段可移除'}
        </div>
      )}

      <svg viewBox="0 0 920 410" style={{ width: '100%', height: '100%', display: 'block', cursor: 'grab' }}>
        <g>
          {gridLines.map((l, idx) => (
            <line key={idx} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="var(--grid-line)" strokeWidth="1" />
          ))}
        </g>

        <g>
          {links.map((lk, idx) => {
            const p1 = projected[lk.from];
            const p2 = projected[lk.to];
            if (!p1 || !p2) return null;
            const hl = activeMessage && activeMessage.path.includes(lk.from) && activeMessage.path.includes(lk.to);
            const midX = (p1.sx + p2.sx) / 2;
            const midY = (p1.sy + p2.sy) / 2 - 8;
            return (
              <g
                key={`${lk.from}-${lk.to}-${idx}`}
                style={{ cursor: examLinkMode ? 'pointer' : 'default' }}
                onClick={() => {
                  if (examLinkMode && onLinkClick) onLinkClick(lk.from, lk.to);
                }}
              >
                <path d={`M ${p1.sx} ${p1.sy} Q ${midX} ${midY} ${p2.sx} ${p2.sy}`} fill="none" stroke="transparent" strokeWidth="14" />
                <path
                  d={`M ${p1.sx} ${p1.sy} Q ${midX} ${midY} ${p2.sx} ${p2.sy}`}
                  fill="none"
                  stroke={hl ? k8sColorVar(activeMessage?.color) : 'var(--border-strong)'}
                  strokeWidth={hl ? 2.8 : 1.8}
                  strokeDasharray={lk.style === 'dashed' ? '6 5' : undefined}
                  opacity={hl ? 0.95 : 0.72}
                />
              </g>
            );
          })}
        </g>

        <g>
          {nodes.map((n) => {
            const p = projected[n.id];
            if (!p) return null;
            const selected = selectedNodeId === n.id;
            const isEnd = activeMessage && (activeMessage.fromNode === n.id || activeMessage.toNode === n.id);
            return (
              <g
                key={n.id}
                data-node-hit="true"
                transform={`translate(${p.sx}, ${p.sy})`}
                style={{ cursor: onNodeClick ? 'pointer' : 'default' }}
                onClick={() => onNodeClick?.(n.id)}
              >
                <ellipse
                  cx="0"
                  cy="10"
                  rx="28"
                  ry="12"
                  fill={selected ? 'var(--accent-step-soft)' : 'rgba(0,0,0,0.22)'}
                  stroke={selected ? 'var(--accent-step)' : isEnd ? 'var(--accent-primary)' : 'none'}
                  strokeWidth={selected || isEnd ? 1.5 : 0}
                />
                <K8sIsometricNode kind={n.kind} selected={selected} />
                {showLabels && (
                  <g transform="translate(0, 24)">
                    <rect
                      x="-62"
                      y="0"
                      width="124"
                      height={n.sublabel ? 38 : 24}
                      rx="7"
                      fill="var(--bg-surface)"
                      stroke={selected ? 'var(--accent-step)' : 'var(--border-strong)'}
                      opacity="0.95"
                    />
                    <text x="0" y="15" textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontWeight="600">
                      {n.label}
                    </text>
                    {n.sublabel && (
                      <text x="0" y="30" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        {n.sublabel}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {bubblePos && activeMessage && (
          <g transform={`translate(${bubblePos.sx}, ${bubblePos.sy - 28})`}>
            <g className="packet-bubble-anim">
              <rect
                x="-82"
                y="-15"
                width="164"
                height="26"
                rx="13"
                fill="var(--bg-surface)"
                stroke={k8sColorVar(activeMessage.color)}
                strokeWidth="2"
              />
              <circle cx="-66" cy="-2" r="4.5" fill={k8sColorVar(activeMessage.color)} />
              <text x="6" y="2" textAnchor="middle" fill="var(--text-primary)" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                {activeMessage.name.length > 20 ? activeMessage.name.slice(0, 19) + '…' : activeMessage.name}
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
