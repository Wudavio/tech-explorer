import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy } from 'lucide-react';
import type { BuiltPacket, PacketField, PacketLayer, TopologyNode } from '../../types/protocol';
import { packetColorVar } from '../topology/TopologyCanvas';

interface PacketInspectorProps {
  packets: BuiltPacket[];
  selectedPacketId: string | null;
  onSelectPacket: (id: string) => void;
  nodes: TopologyNode[];
}

type ViewMode = 'split' | 'fields' | 'hex';

export const PacketInspector: React.FC<PacketInspectorProps> = ({
  packets,
  selectedPacketId,
  onSelectPacket,
  nodes,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [expandedLayers, setExpandedLayers] = useState<Record<string, boolean>>({});
  const [selectedLayer, setSelectedLayer] = useState<PacketLayer | null>(null);
  const [selectedField, setSelectedField] = useState<PacketField | null>(null);
  const [copied, setCopied] = useState(false);

  const nodeLabel = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;

  const activePacket = useMemo(
    () => packets.find((p) => p.id === selectedPacketId) ?? packets[0] ?? null,
    [packets, selectedPacketId]
  );

  useEffect(() => {
    setSelectedField(null);
    setSelectedLayer(null);
  }, [activePacket?.id]);

  const toggleLayer = (layer: PacketLayer) => {
    setSelectedLayer(layer);
    setSelectedField(null);
    setExpandedLayers((prev) => ({
      ...prev,
      [layer.id]: prev[layer.id] === undefined ? false : !prev[layer.id],
    }));
  };

  const isLayerExpanded = (id: string) => expandedLayers[id] ?? true;

  const hexRows = useMemo(() => {
    if (!activePacket) return [];
    const rows: Array<{ offset: number; slice: number[] }> = [];
    for (let i = 0; i < activePacket.bytes.length; i += 16) {
      rows.push({ offset: i, slice: activePacket.bytes.slice(i, i + 16) });
    }
    return rows;
  }, [activePacket]);

  const handleCopyHex = async () => {
    if (!activePacket) return;
    const hex = activePacket.bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleByteClick = (byteIndex: number) => {
    if (!activePacket) return;
    for (const layer of activePacket.layers) {
      if (byteIndex >= layer.byteOffset && byteIndex < layer.byteOffset + layer.byteLength) {
        setSelectedLayer(layer);
        setExpandedLayers((prev) => ({ ...prev, [layer.id]: true }));
        const field = layer.fields.find(
          (f) => byteIndex >= f.byteOffset && byteIndex < f.byteOffset + f.byteLength
        );
        setSelectedField(field ?? null);
        break;
      }
    }
  };

  if (!activePacket) return null;

  return (
    <section className="inspector-section">
      {/* Packet List Strip */}
      <div className="card" style={{ padding: '12px 14px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>封包清單</span>
            <span className="badge badge-osi">{packets.length} 個封包</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            點選封包以展開類 Wireshark 協定層與位元組傾印
          </div>
        </div>

        <div className="packet-strip">
          {packets.map((pkt) => {
            const active = pkt.id === activePacket.id;
            const color = packetColorVar(pkt.colorKind);
            return (
              <button
                key={pkt.id}
                type="button"
                className={`packet-chip ${active ? 'active' : ''}`}
                onClick={() => {
                  onSelectPacket(pkt.id);
                  setSelectedField(null);
                  setSelectedLayer(null);
                }}
              >
                <span className="color-dot" style={{ background: color }} />
                <div style={{ minWidth: 0 }}>
                  <div
                    className="font-mono"
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: 220,
                    }}
                  >
                    {pkt.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {pkt.timestamp} · {nodeLabel(pkt.fromNode)} → {nodeLabel(pkt.toNode)} ·{' '}
                    {pkt.bytes.length} B
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wireshark-like Byte & Field Inspector */}
      <div className="card" style={{ padding: '14px 16px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>封包檢查器</span>
              <span className="badge badge-free">{activePacket.bytes.length} Bytes</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {activePacket.summary}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${viewMode === 'split' ? 'active' : ''}`}
                onClick={() => setViewMode('split')}
              >
                雙欄
              </button>
              <button
                type="button"
                className={`seg-btn ${viewMode === 'fields' ? 'active' : ''}`}
                onClick={() => setViewMode('fields')}
              >
                欄位
              </button>
              <button
                type="button"
                className={`seg-btn ${viewMode === 'hex' ? 'active' : ''}`}
                onClick={() => setViewMode('hex')}
              >
                十六進位
              </button>
            </div>
            <button type="button" className="icon-btn" onClick={handleCopyHex}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? '已複製' : '複製位元組'}</span>
            </button>
          </div>
        </div>

        <div
          className="inspector-split"
          style={{
            gridTemplateColumns: viewMode === 'split' ? undefined : 'minmax(0, 1fr)',
          }}
        >
          {/* Protocol Tree */}
          {viewMode !== 'hex' && (
            <div>
              {activePacket.layers.map((layer) => {
                const expanded = isLayerExpanded(layer.id);
                const layerSelected = selectedLayer?.id === layer.id && !selectedField;
                return (
                  <div key={layer.id} className="layer-card">
                    <button
                      type="button"
                      className={`layer-header ${layerSelected ? 'selected' : ''}`}
                      onClick={() => toggleLayer(layer)}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        <span>{layer.name}</span>
                        <span
                          style={{
                            fontWeight: 400,
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {layer.summary}
                        </span>
                      </span>
                      <span className="badge badge-osi">{layer.byteLength} B</span>
                    </button>

                    {expanded &&
                      layer.fields.map((f, fIdx) => {
                        const fieldActive =
                          selectedField?.name === f.name &&
                          selectedField?.byteOffset === f.byteOffset;
                        return (
                          <button
                            key={`${layer.id}-${f.name}-${fIdx}`}
                            type="button"
                            className={`field-row ${fieldActive ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedLayer(layer);
                              setSelectedField(f);
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                                {f.name}
                              </div>
                              {f.description && (
                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  {f.description}
                                </div>
                              )}
                            </div>
                            <div
                              className="font-mono"
                              style={{
                                color: 'var(--accent-primary)',
                                textAlign: 'right',
                                wordBreak: 'break-all',
                              }}
                            >
                              {f.value}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          )}

          {/* Hex & ASCII Dump */}
          {viewMode !== 'fields' && (
            <div className="hex-viewer">
              {selectedField && (
                <div
                  style={{
                    marginBottom: 10,
                    padding: '6px 10px',
                    borderRadius: 7,
                    background: 'var(--accent-step-soft)',
                    border: '1px solid color-mix(in srgb, var(--accent-step) 40%, transparent)',
                    fontSize: 11.5,
                    fontFamily: 'Noto Sans TC, sans-serif',
                  }}
                >
                  已選欄位：<strong>{selectedField.name}</strong>（Offset{' '}
                  <span className="font-mono">{selectedField.byteOffset}</span>，共{' '}
                  <span className="font-mono">{selectedField.byteLength}</span> Bytes）
                </div>
              )}

              {hexRows.map((row) => {
                const ascii = row.slice
                  .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
                  .join('');
                return (
                  <div key={row.offset} className="hex-line">
                    <span className="hex-offset">
                      {row.offset.toString(16).padStart(4, '0')}
                    </span>
                    <div className="hex-bytes">
                      {row.slice.map((byte, idx) => {
                        const absIdx = row.offset + idx;
                        const inField =
                          selectedField &&
                          absIdx >= selectedField.byteOffset &&
                          absIdx < selectedField.byteOffset + selectedField.byteLength;
                        const inLayer =
                          selectedLayer &&
                          absIdx >= selectedLayer.byteOffset &&
                          absIdx < selectedLayer.byteOffset + selectedLayer.byteLength;
                        return (
                          <span
                            key={absIdx}
                            className={`hex-byte ${
                              inField ? 'highlighted' : inLayer ? 'layer-highlighted' : ''
                            }`}
                            title={`Offset ${absIdx} (0x${absIdx.toString(16)})`}
                            onClick={() => handleByteClick(absIdx)}
                          >
                            {byte.toString(16).padStart(2, '0')}
                          </span>
                        );
                      })}
                    </div>
                    <span className="hex-ascii">{ascii}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
