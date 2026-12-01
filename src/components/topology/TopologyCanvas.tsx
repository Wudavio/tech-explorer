import React, { useMemo, useRef, useState } from 'react';
import {
  Compass,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Tag,
} from 'lucide-react';
import type {
  BuiltPacket,
  PacketColorKind,
  TopologyLink,
  TopologyNode,
} from '../../types/protocol';
import { IsometricDevice } from './IsometricDevice';

interface TopologyCanvasProps {
  nodes: TopologyNode[];
  links: TopologyLink[];
  activePacket?: BuiltPacket | null;
  packetProgress?: number; // 0..1 along packet.path
  showLabels?: boolean;
  onToggleLabels?: () => void;
  zoom: number;
  rotationDeg: number;
  onZoomChange: (next: number) => void;
  onRotationChange: (next: number) => void;
  onResetView: () => void;
  // Exam interactive link mode
  examLinkMode?: boolean;
  selectedNodeId?: string | null;
  onNodeClick?: (nodeId: string) => void;
  onLinkClick?: (from: string, to: string) => void;
}

export function packetColorVar(kind?: PacketColorKind): string {
  switch (kind) {
    case 'dns':
      return 'var(--pkt-dns)';
    case 'tcp':
      return 'var(--pkt-tcp)';
    case 'udp':
      return 'var(--pkt-udp)';
    case 'tls':
      return 'var(--pkt-tls)';
    case 'http':
      return 'var(--pkt-http)';
    case 'control':
      return 'var(--pkt-control)';
    case 'media':
      return 'var(--pkt-media)';
    case 'vpn':
      return 'var(--pkt-vpn)';
    case 'alert':
      return 'var(--pkt-alert)';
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
): { sx: number; sy: number } {
  const rad = (rotDeg * Math.PI) / 180;
  const rx = x * Math.cos(rad) - y * Math.sin(rad);
  const ry = x * Math.sin(rad) + y * Math.cos(rad);
  // Subtle isometric compression
  const scale = 128 * zoom;
  const sx = 460 + pan.x + (rx - ry * 0.25) * scale;
  const sy = 200 + pan.y + (ry * 0.72 + rx * 0.16) * scale;
  return { sx, sy };
}

export const TopologyCanvas: React.FC<TopologyCanvasProps> = ({
  nodes,
  links,
  activePacket,
  packetProgress = 0.5,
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
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const projected = useMemo(() => {
    const map: Record<string, { sx: number; sy: number; node: TopologyNode }> = {};
    for (const n of nodes) {
      const p = projectIso(n.x, n.y, rotationDeg, zoom, pan);
      map[n.id] = { ...p, node: n };
    }
    return map;
  }, [nodes, rotationDeg, zoom, pan]);

  // Isometric background grid lines
  const gridLines = useMemo(() => {
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let i = -6; i <= 6; i++) {
      const a = projectIso(i, -6, rotationDeg, zoom, pan);
      const b = projectIso(i, 6, rotationDeg, zoom, pan);
      lines.push({ x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy });
      const c = projectIso(-6, i, rotationDeg, zoom, pan);
      const d = projectIso(6, i, rotationDeg, zoom, pan);
      lines.push({ x1: c.sx, y1: c.sy, x2: d.sx, y2: d.sy });
    }
    return lines;
  }, [rotationDeg, zoom, pan]);

  // Compute animated packet bubble position along activePacket.path
  const packetPos = useMemo(() => {
    if (!activePacket || activePacket.path.length === 0) return null;
    const path = activePacket.path.filter((id) => projected[id]);
    if (path.length === 0) return null;
    if (path.length === 1) {
      return projected[path[0]];
    }
    const segCount = path.length - 1;
    const clamped = Math.max(0, Math.min(0.9999, packetProgress));
    const scaled = clamped * segCount;
    const idx = Math.floor(scaled);
    const t = scaled - idx;
    const p1 = projected[path[idx]];
    const p2 = projected[path[idx + 1]];
    return {
      sx: p1.sx + (p2.sx - p1.sx) * t,
      sy: p1.sy + (p2.sy - p1.sy) * t,
    };
  }, [activePacket, packetProgress, projected]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-node-hit="true"]')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handleMouseUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      className="canvas-viewport"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Controls */}
      <div className="canvas-controls">
        <button
          type="button"
          className="canvas-ctrl-btn"
          title="縮小 (-)"
          onClick={() => onZoomChange(Math.max(0.65, +(zoom - 0.15).toFixed(2)))}
        >
          <Minus size={15} />
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          title="放大 (+)"
          onClick={() => onZoomChange(Math.min(1.6, +(zoom + 0.15).toFixed(2)))}
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          title="向左旋轉 (Q)"
          onClick={() => onRotationChange(rotationDeg - 12)}
        >
          <RotateCcw size={15} />
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          title="向右旋轉 (E)"
          onClick={() => onRotationChange(rotationDeg + 12)}
        >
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
            title="顯示/隱藏裝置標籤"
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
            ? `已選起點「${projected[selectedNodeId]?.node.label ?? selectedNodeId}」，請點選另一台裝置完成連線（點線段可刪除）`
            : '點選兩台裝置即可建立網路連線；點選現有線段可移除'}
        </div>
      )}

      <svg
        viewBox="0 0 920 410"
        style={{ width: '100%', height: '100%', display: 'block', cursor: dragRef.current.active ? 'grabbing' : 'grab' }}
      >
        {/* Isometric Grid */}
        <g>
          {gridLines.map((l, idx) => (
            <line
              key={idx}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke="var(--grid-line)"
              strokeWidth="1"
            />
          ))}
        </g>

        {/* Links */}
        <g>
          {links.map((lk, idx) => {
            const p1 = projected[lk.from];
            const p2 = projected[lk.to];
            if (!p1 || !p2) return null;
            const isHighlighted =
              activePacket &&
              activePacket.path.includes(lk.from) &&
              activePacket.path.includes(lk.to);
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
                <path
                  d={`M ${p1.sx} ${p1.sy} Q ${midX} ${midY} ${p2.sx} ${p2.sy}`}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="14"
                />
                <path
                  d={`M ${p1.sx} ${p1.sy} Q ${midX} ${midY} ${p2.sx} ${p2.sy}`}
                  fill="none"
                  stroke={isHighlighted ? packetColorVar(activePacket?.colorKind) : 'var(--border-strong)'}
                  strokeWidth={isHighlighted ? 2.8 : 1.8}
                  strokeDasharray={
                    lk.kind === 'wireless' || lk.kind === 'tunnel' ? '6 5' : undefined
                  }
                  opacity={isHighlighted ? 0.95 : 0.72}
                />
              </g>
            );
          })}
        </g>

        {/* Device Nodes */}
        <g>
          {nodes.map((n) => {
            const p = projected[n.id];
            if (!p) return null;
            const isSelected = selectedNodeId === n.id;
            const isPacketEndpoint =
              activePacket && (activePacket.fromNode === n.id || activePacket.toNode === n.id);
            return (
              <g
                key={n.id}
                data-node-hit="true"
                transform={`translate(${p.sx}, ${p.sy})`}
                style={{ cursor: onNodeClick ? 'pointer' : 'default' }}
                onClick={() => onNodeClick?.(n.id)}
              >
                {/* Ground shadow / ring */}
                <ellipse
                  cx="0"
                  cy="10"
                  rx="28"
                  ry="12"
                  fill={isSelected ? 'var(--accent-step-soft)' : 'rgba(0,0,0,0.22)'}
                  stroke={isSelected ? 'var(--accent-step)' : isPacketEndpoint ? 'var(--accent-primary)' : 'none'}
                  strokeWidth={isSelected || isPacketEndpoint ? 1.5 : 0}
                />
                <IsometricDevice type={n.type} selected={isSelected} />

                {showLabels && (
                  <g transform="translate(0, 24)">
                    <rect
                      x="-58"
                      y="0"
                      width="116"
                      height={n.ip ? 38 : 24}
                      rx="7"
                      fill="var(--bg-surface)"
                      stroke={isSelected ? 'var(--accent-step)' : 'var(--border-strong)'}
                      strokeWidth="1"
                      opacity="0.95"
                    />
                    <text
                      x="0"
                      y="15"
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="11.5"
                      fontWeight="600"
                    >
                      {n.label}
                    </text>
                    {n.ip && (
                      <text
                        x="0"
                        y="30"
                        textAnchor="middle"
                        fill="var(--text-secondary)"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {n.ip}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* Animated Packet Bubble */}
        {packetPos && activePacket && (
          <g transform={`translate(${packetPos.sx}, ${packetPos.sy - 26})`}>
            <g className="packet-bubble-anim">
              <rect
                x="-76"
                y="-15"
                width="152"
                height="26"
                rx="13"
                fill="var(--bg-surface)"
                stroke={packetColorVar(activePacket.colorKind)}
                strokeWidth="2"
              />
              <circle
                cx="-60"
                cy="-2"
                r="4.5"
                fill={packetColorVar(activePacket.colorKind)}
              />
              <text
                x="6"
                y="2"
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="11"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                {activePacket.name.length > 18
                  ? activePacket.name.slice(0, 17) + '…'
                  : activePacket.name}
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
