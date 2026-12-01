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
import type { K8sTopicDef, K8sUserProgress } from '../../types/k8s';
import { K8S_CATEGORY_META } from '../../data/topics';
import { K8sTopologyCanvas } from '../topology/K8sTopologyCanvas';
import { K8sSequenceDiagram } from '../sequence/K8sSequenceDiagram';
import { K8sManifestInspector } from '../inspector/K8sManifestInspector';

interface Props {
  topic: K8sTopicDef;
  progress: K8sUserProgress;
  onMarkStep: (topicId: string, stepId: string, total: number) => void;
  onOpenCatalog: () => void;
  onOpenSearch: () => void;
  onGoToExam: (topicId: string) => void;
}

export const K8sTopicWorkspace: React.FC<Props> = ({
  topic,
  progress,
  onMarkStep,
  onOpenCatalog,
  onOpenSearch,
  onGoToExam,
}) => {
  const [viewMode, setViewMode] = useState<'topology' | 'sequence'>('topology');
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [animProg, setAnimProg] = useState(0.5);
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'step' | 'overview'>('step');
  const [expanded, setExpanded] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);

  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(false);
    setSelectedMsgId(null);
    setAnimProg(0.5);
    setDetailTab('step');
  }, [topic.id]);

  const currentStep = topic.steps[stepIdx] ?? topic.steps[0];
  const allMessages = useMemo(() => topic.steps.flatMap((s) => s.messages), [topic]);

  useEffect(() => {
    if (currentStep) {
      onMarkStep(topic.id, currentStep.id, topic.steps.length);
      setSelectedMsgId(currentStep.messages[0]?.id ?? null);
    }
  }, [topic.id, topic.steps.length, currentStep?.id, onMarkStep]);

  const activeMessage = useMemo(() => {
    if (!currentStep) return null;
    return currentStep.messages.find((m) => m.id === selectedMsgId) ?? currentStep.messages[0] ?? null;
  }, [currentStep, selectedMsgId]);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    let p = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      p += dt * 0.45 * speed;
      if (p >= 1) {
        p = 0;
        setStepIdx((prev) => {
          if (prev + 1 >= topic.steps.length) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }
      setAnimProg(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, speed, topic.steps.length, stepIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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
        setStepIdx((s) => Math.min(topic.steps.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        setIsPlaying(false);
        setStepIdx((s) => Math.max(0, s - 1));
      } else if (e.key.toLowerCase() === 'r') {
        setStepIdx(0);
        setAnimProg(0);
        setIsPlaying(true);
      } else if (e.key.toLowerCase() === 'q') {
        setRot((d) => d - 12);
      } else if (e.key.toLowerCase() === 'e') {
        setRot((d) => d + 12);
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(0.65, +(z - 0.15).toFixed(2)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [topic.steps.length]);

  const completedSteps = progress.completedTopicSteps[topic.id] ?? [];

  return (
    <div className="page-shell">
      <div className="sub-toolbar">
        <div className="toolbar-left">
          <button type="button" className="icon-btn" onClick={onOpenCatalog}>
            <LayoutGrid size={15} />
            <span>所有 K8s 主題 (24)</span>
          </button>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
            <span>{K8S_CATEGORY_META[topic.category].label}</span>
            <span>/</span>
            <strong style={{ color: 'var(--text-primary)' }}>{topic.name}</strong>
          </div>

          <span className="badge badge-osi">{topic.badge}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" className="icon-btn" onClick={onOpenSearch}>
            <Search size={14} />
            <span>搜尋主題</span>
            <kbd className="font-mono" style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: 'var(--bg-elevated)' }}>
              /
            </kbd>
          </button>
          <button type="button" className="icon-btn" onClick={() => setExpanded((e) => !e)}>
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{expanded ? '標準工作區' : '放大工作區'}</span>
          </button>
        </div>
      </div>

      <div className="topic-header-row">
        <div>
          <div className="topic-kicker">
            KUBERNETES · {topic.fullName}
          </div>
          <h1 className="topic-title font-serif-title">
            {topic.name} · {viewMode === 'topology' ? '叢集拓撲' : '時序圖'}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-free">全 24 主題 + 10 實驗室免費</span>
          <button type="button" className="icon-btn" onClick={() => onGoToExam(topic.id)}>
            <Award size={14} />
            <span>挑戰 {topic.name} 測驗</span>
          </button>
        </div>
      </div>

      <div className={`workspace-grid ${expanded ? 'expanded' : ''}`}>
        <div className="card stage-card">
          <div className="stage-header">
            <div className="segmented">
              <button type="button" className={`seg-btn ${viewMode === 'topology' ? 'active' : ''}`} onClick={() => setViewMode('topology')}>
                叢集拓撲
              </button>
              <button type="button" className={`seg-btn ${viewMode === 'sequence' ? 'active' : ''}`} onClick={() => setViewMode('sequence')}>
                時序圖
              </button>
            </div>
            <div className="font-mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              步驟 {String(stepIdx + 1).padStart(2, '0')} / {String(topic.steps.length).padStart(2, '0')}
            </div>
          </div>

          {viewMode === 'topology' ? (
            <K8sTopologyCanvas
              nodes={topic.nodes}
              links={topic.links}
              activeMessage={activeMessage}
              progress={animProg}
              showLabels={showLabels}
              onToggleLabels={() => setShowLabels((v) => !v)}
              zoom={zoom}
              rotationDeg={rot}
              onZoomChange={setZoom}
              onRotationChange={setRot}
              onResetView={() => {
                setZoom(1);
                setRot(0);
              }}
            />
          ) : (
            <K8sSequenceDiagram
              mode="lesson"
              nodes={topic.nodes}
              messages={allMessages}
              selectedId={activeMessage?.id ?? null}
              onSelect={(id) => {
                setSelectedMsgId(id);
                const owner = topic.steps.findIndex((s) => s.messages.some((m) => m.id === id));
                if (owner >= 0) setStepIdx(owner);
              }}
            />
          )}

          <div className="playback-bar">
            <button type="button" className="play-circle-btn" title="播放 / 暫停 (Space)" onClick={() => setIsPlaying((p) => !p)}>
              {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={stepIdx === 0}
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
              disabled={stepIdx >= topic.steps.length - 1}
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((s) => Math.min(topic.steps.length - 1, s + 1));
              }}
            >
              <ArrowRight size={15} />
            </button>

            <div className="step-segments">
              {topic.steps.map((s, idx) => {
                const cls = idx === stepIdx ? 'current' : completedSteps.includes(s.id) || idx < stepIdx ? 'done' : '';
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`step-segment ${cls}`}
                    title={s.title}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(idx);
                      setAnimProg(0.5);
                    }}
                  />
                );
              })}
            </div>

            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} style={{ padding: '5px 8px', fontSize: 12.5, height: 34 }}>
              <option value={0.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2×</option>
            </select>

            <button
              type="button"
              className="icon-btn"
              title="重播 (R)"
              onClick={() => {
                setStepIdx(0);
                setAnimProg(0);
                setIsPlaying(true);
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        <aside className="card details-card">
          <div className="panel-tabs">
            <button type="button" className={`panel-tab ${detailTab === 'step' ? 'active' : ''}`} onClick={() => setDetailTab('step')}>
              目前步驟
            </button>
            <button type="button" className={`panel-tab ${detailTab === 'overview' ? 'active' : ''}`} onClick={() => setDetailTab('overview')}>
              架構概覽
            </button>
          </div>

          {detailTab === 'step' && currentStep && (
            <div className="details-body">
              <div>
                <div className="font-mono" style={{ fontSize: 11.5, color: 'var(--accent-step)', marginBottom: 4 }}>
                  STEP {stepIdx + 1} OF {topic.steps.length}
                </div>
                <h2 className="font-serif-title" style={{ margin: '0 0 8px', fontSize: 20 }}>
                  {currentStep.title}
                </h2>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  {currentStep.description}
                </p>
              </div>

              {currentStep.keyPoints.length > 0 && (
                <div className="kv-grid">
                  {currentStep.keyPoints.map((kp) => (
                    <div key={kp.label} className="kv-row">
                      <span className="kv-label">{kp.label}</span>
                      <span className="kv-val">{kp.value}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="step-list-compact">
                {topic.steps.map((s, idx) => {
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
                        setAnimProg(0.5);
                      }}
                    >
                      <span className="step-num-dot">{idx + 1}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</span>
                    </button>
                  );
                })}
              </div>

              <button type="button" className="primary-btn" style={{ width: '100%' }} onClick={() => onGoToExam(topic.id)}>
                <Award size={15} />
                <span>挑戰 {topic.name} 練習考試</span>
              </button>
            </div>
          )}

          {detailTab === 'overview' && (
            <div className="details-body">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <BookOpen size={15} color="var(--accent-primary)" />
                  <span style={{ fontWeight: 700, fontSize: 15 }}>{topic.fullName}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  {topic.overview.summary}
                </p>
              </div>

              <div className="kv-grid">
                <div className="kv-row">
                  <span className="kv-label">架構層級</span>
                  <span className="kv-val">{topic.overview.layer}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">API Group</span>
                  <span className="kv-val">{topic.overview.apiGroup}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">關鍵元件</span>
                  <span className="kv-val">{topic.overview.keyComponents.join(', ')}</span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)' }}>
                  生產環境最佳實踐
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
                  {topic.overview.bestPractices.map((b) => (
                    <li key={b} style={{ marginBottom: 4 }}>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>

              {topic.overview.docsLinks.map((d) => (
                <a key={d.url} href={d.url} target="_blank" rel="noreferrer" className="kv-row" style={{ textDecoration: 'none' }}>
                  <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{d.title}</span>
                  <ExternalLink size={13} />
                </a>
              ))}
            </div>
          )}
        </aside>
      </div>

      <K8sManifestInspector
        messages={currentStep ? currentStep.messages : []}
        selectedId={activeMessage?.id ?? null}
        onSelect={(id) => {
          setSelectedMsgId(id);
          setAnimProg(0.5);
        }}
        nodes={topic.nodes}
      />
    </div>
  );
};
