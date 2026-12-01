import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  ExternalLink,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { OsiLayerNum, ProtocolDef, UserProgress } from '../../types/protocol';
import { CATEGORY_META } from '../../data/protocols';
import { buildPacket } from '../../engine/packetBuilder';
import { TopologyCanvas } from '../topology/TopologyCanvas';
import { SequenceDiagram } from '../sequence/SequenceDiagram';
import { PacketInspector } from '../inspector/PacketInspector';

interface ProtocolWorkspaceProps {
  protocol: ProtocolDef;
  progress: UserProgress;
  onMarkStep: (protocolId: string, stepId: string, totalSteps: number) => void;
  onOpenCatalog: () => void;
  onOpenSearch: () => void;
  onGoToExam: (protocolId: string) => void;
}

const OSI_LAYERS: OsiLayerNum[] = [1, 2, 3, 4, 5, 6, 7];

export const ProtocolWorkspace: React.FC<ProtocolWorkspaceProps> = ({
  protocol,
  progress,
  onMarkStep,
  onOpenCatalog,
  onOpenSearch,
  onGoToExam,
}) => {
  const [viewMode, setViewMode] = useState<'topology' | 'sequence'>('topology');
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [packetAnimProgress, setPacketAnimProgress] = useState(0.5);
  const [selectedPacketId, setSelectedPacketId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'step' | 'overview'>('step');
  const [expanded, setExpanded] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [rotationDeg, setRotationDeg] = useState(0);

  // Reset state when protocol changes
  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(false);
    setSelectedPacketId(null);
    setPacketAnimProgress(0.5);
    setDetailTab('step');
  }, [protocol.id]);

  // Build all packets across steps via real binary builder
  const builtSteps = useMemo(() => {
    return protocol.steps.map((s) => ({
      ...s,
      builtPackets: s.packets.map((p) => buildPacket(p)),
    }));
  }, [protocol]);

  const currentStep = builtSteps[stepIdx] ?? builtSteps[0];
  const allProtocolPackets = useMemo(
    () => builtSteps.flatMap((s) => s.builtPackets),
    [builtSteps]
  );

  // Mark current step visited
  useEffect(() => {
    if (currentStep) {
      onMarkStep(protocol.id, currentStep.id, protocol.steps.length);
    }
  }, [protocol.id, protocol.steps.length, currentStep?.id, onMarkStep]);

  // Select first packet of step when step changes
  useEffect(() => {
    if (currentStep && currentStep.builtPackets.length > 0) {
      setSelectedPacketId(currentStep.builtPackets[0].id);
    }
  }, [stepIdx, protocol.id]);

  const activePacket = useMemo(() => {
    if (!currentStep) return null;
    return (
      currentStep.builtPackets.find((p) => p.id === selectedPacketId) ??
      currentStep.builtPackets[0] ??
      null
    );
  }, [currentStep, selectedPacketId]);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    let localProgress = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      localProgress += dt * 0.45 * speed;
      if (localProgress >= 1) {
        localProgress = 0;
        setStepIdx((prev) => {
          if (prev + 1 >= builtSteps.length) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }
      setPacketAnimProgress(localProgress);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, builtSteps.length, stepIdx]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        setIsPlaying(false);
        setStepIdx((s) => Math.min(builtSteps.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        setIsPlaying(false);
        setStepIdx((s) => Math.max(0, s - 1));
      } else if (e.key.toLowerCase() === 'r') {
        setStepIdx(0);
        setPacketAnimProgress(0);
        setIsPlaying(true);
      } else if (e.key.toLowerCase() === 'q') {
        setRotationDeg((d) => d - 12);
      } else if (e.key.toLowerCase() === 'e') {
        setRotationDeg((d) => d + 12);
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(0.65, +(z - 0.15).toFixed(2)));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [builtSteps.length]);

  const completedSteps = progress.completedProtocolSteps[protocol.id] ?? [];

  return (
    <div className="page-shell">
      {/* Sub-toolbar */}
      <div className="sub-toolbar">
        <div className="toolbar-left">
          <button type="button" className="icon-btn" onClick={onOpenCatalog}>
            <LayoutGrid size={15} />
            <span>所有協定 (39)</span>
          </button>

          <div className="breadcrumb-pill">
            <span>{CATEGORY_META[protocol.category].label}</span>
            <span>/</span>
            <strong>{protocol.name}</strong>
          </div>

          <div className="osi-strip" title={`OSI Layer ${protocol.osiLayer}`}>
            {OSI_LAYERS.map((layer) => (
              <span
                key={layer}
                className={`osi-chip ${protocol.osiLayer === layer ? 'active' : ''}`}
              >
                L{layer}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" className="icon-btn" onClick={onOpenSearch}>
            <Search size={14} />
            <span>搜尋協定</span>
            <kbd
              className="font-mono"
              style={{
                fontSize: 10,
                padding: '1px 5px',
                borderRadius: 4,
                background: 'var(--bg-elevated)',
              }}
            >
              /
            </kbd>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{expanded ? '標準工作區' : '放大工作區'}</span>
          </button>
        </div>
      </div>

      {/* Header row */}
      <div className="protocol-header-row">
        <div>
          <div className="protocol-kicker">
            {protocol.name} / OSI L{protocol.osiLayer} · {protocol.fullName}
          </div>
          <h1 className="protocol-title font-serif-title">
            {protocol.name} · {viewMode === 'topology' ? '網路拓撲' : '時序圖'}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-free">全課程免費解鎖</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onGoToExam(protocol.id)}
          >
            <Award size={14} />
            <span>前往 {protocol.name} 練習考試</span>
          </button>
        </div>
      </div>

      {/* Main Stage + Details Panel */}
      <div className={`workspace-grid ${expanded ? 'expanded' : ''}`}>
        <div className="card stage-card">
          <div className="stage-header">
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${viewMode === 'topology' ? 'active' : ''}`}
                onClick={() => setViewMode('topology')}
              >
                網路拓撲
              </button>
              <button
                type="button"
                className={`seg-btn ${viewMode === 'sequence' ? 'active' : ''}`}
                onClick={() => setViewMode('sequence')}
              >
                時序圖
              </button>
            </div>

            <div className="step-badge">
              步驟 {String(stepIdx + 1).padStart(2, '0')} /{' '}
              {String(builtSteps.length).padStart(2, '0')}
            </div>
          </div>

          {viewMode === 'topology' ? (
            <TopologyCanvas
              nodes={protocol.nodes}
              links={protocol.links}
              activePacket={activePacket}
              packetProgress={packetAnimProgress}
              showLabels={showLabels}
              onToggleLabels={() => setShowLabels((v) => !v)}
              zoom={zoom}
              rotationDeg={rotationDeg}
              onZoomChange={setZoom}
              onRotationChange={setRotationDeg}
              onResetView={() => {
                setZoom(1);
                setRotationDeg(0);
              }}
            />
          ) : (
            <SequenceDiagram
              mode="lesson"
              nodes={protocol.nodes}
              packets={allProtocolPackets}
              selectedPacketId={activePacket?.id ?? null}
              onSelectPacket={(id) => {
                setSelectedPacketId(id);
                const ownerIdx = builtSteps.findIndex((s) =>
                  s.builtPackets.some((p) => p.id === id)
                );
                if (ownerIdx >= 0) setStepIdx(ownerIdx);
              }}
            />
          )}

          {/* Playback Controls */}
          <div className="playback-bar">
            <button
              type="button"
              className="play-circle-btn"
              title="播放 / 暫停 (Space)"
              onClick={() => setIsPlaying((p) => !p)}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
            </button>

            <button
              type="button"
              className="icon-btn"
              disabled={stepIdx === 0}
              title="上一步 (←)"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((s) => Math.max(0, s - 1));
              }}
            >
              <ArrowLeft size={15} />
            </button>

            <button
              type="button"
              className="icon-btn"
              disabled={stepIdx >= builtSteps.length - 1}
              title="下一步 (→)"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((s) => Math.min(builtSteps.length - 1, s + 1));
              }}
            >
              <ArrowRight size={15} />
            </button>

            <div className="step-segments">
              {builtSteps.map((s, idx) => {
                const stateClass =
                  idx === stepIdx
                    ? 'current'
                    : completedSteps.includes(s.id) || idx < stepIdx
                    ? 'done'
                    : '';
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`step-segment ${stateClass}`}
                    title={`${idx + 1}. ${s.title}`}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(idx);
                      setPacketAnimProgress(0.5);
                    }}
                  />
                );
              })}
            </div>

            <select
              aria-label="播放倍速"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              style={{ padding: '5px 8px', fontSize: 12.5, height: 34 }}
            >
              <option value={0.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2×</option>
            </select>

            <button
              type="button"
              className="icon-btn"
              title="重播課程 (R)"
              onClick={() => {
                setStepIdx(0);
                setPacketAnimProgress(0);
                setIsPlaying(true);
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* Right Side Details Panel */}
        <aside className="card details-card">
          <div className="panel-tabs">
            <button
              type="button"
              className={`panel-tab ${detailTab === 'step' ? 'active' : ''}`}
              onClick={() => setDetailTab('step')}
            >
              目前步驟
            </button>
            <button
              type="button"
              className={`panel-tab ${detailTab === 'overview' ? 'active' : ''}`}
              onClick={() => setDetailTab('overview')}
            >
              概覽
            </button>
          </div>

          {detailTab === 'step' && currentStep && (
            <div className="details-body">
              <div>
                <div
                  className="font-mono"
                  style={{ fontSize: 11.5, color: 'var(--accent-step)', marginBottom: 4 }}
                >
                  STEP {stepIdx + 1} OF {builtSteps.length}
                </div>
                <h2 className="font-serif-title" style={{ margin: '0 0 8px', fontSize: 20 }}>
                  {currentStep.title}
                </h2>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  {currentStep.description}
                </p>
              </div>

              {currentStep.keyFields.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)' }}>
                    關鍵欄位摘要
                  </div>
                  <div className="kv-grid">
                    {currentStep.keyFields.map((kv) => (
                      <div key={kv.label} className="kv-row">
                        <span className="kv-label">{kv.label}</span>
                        <span className="kv-val">{kv.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)' }}>
                  步驟導覽
                </div>
                <div className="step-list-compact">
                  {builtSteps.map((s, idx) => {
                    const active = idx === stepIdx;
                    const done = completedSteps.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={`step-list-item ${active ? 'active' : done ? 'completed' : ''}`}
                        onClick={() => {
                          setIsPlaying(false);
                          setStepIdx(idx);
                          setPacketAnimProgress(0.5);
                        }}
                      >
                        <span className="step-num-dot">{idx + 1}</span>
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {s.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className="primary-btn"
                style={{ width: '100%' }}
                onClick={() => onGoToExam(protocol.id)}
              >
                <Award size={15} />
                <span>挑戰 {protocol.name} 練習考試</span>
              </button>
            </div>
          )}

          {detailTab === 'overview' && (
            <div className="details-body">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <BookOpen size={15} color="var(--accent-primary)" />
                  <span style={{ fontWeight: 700, fontSize: 15 }}>{protocol.fullName}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  {protocol.overview.summary}
                </p>
              </div>

              <div className="kv-grid">
                <div className="kv-row">
                  <span className="kv-label">OSI 層級</span>
                  <span className="kv-val">{protocol.overview.osiLayer}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">預設連接埠</span>
                  <span className="kv-val">{protocol.overview.defaultPort}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">底層傳輸</span>
                  <span className="kv-val">{protocol.overview.transport}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">資料格式</span>
                  <span className="kv-val">{protocol.overview.dataFormat}</span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)' }}>
                  常見應用場景
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
                  {protocol.overview.commonUses.map((u) => (
                    <li key={u} style={{ marginBottom: 4 }}>
                      {u}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)' }}>
                  標準規格參考
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {protocol.overview.rfcLinks.map((r) => (
                    <a
                      key={r.code}
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="kv-row"
                      style={{ textDecoration: 'none' }}
                    >
                      <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>{r.code}</span>
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          color: 'var(--text-secondary)',
                          fontSize: 11.5,
                        }}
                      >
                        {r.title.slice(0, 26)}
                        <ExternalLink size={12} />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Packet Inspector */}
      <PacketInspector
        packets={currentStep ? currentStep.builtPackets : []}
        selectedPacketId={activePacket?.id ?? null}
        onSelectPacket={(id) => {
          setSelectedPacketId(id);
          setPacketAnimProgress(0.5);
        }}
        nodes={protocol.nodes}
      />
    </div>
  );
};
