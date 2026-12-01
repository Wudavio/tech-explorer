import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Undo2,
  XCircle,
} from 'lucide-react';
import type {
  K8sExamAttempt,
  K8sExamDraft,
  K8sExamUserMsg,
  K8sUserProgress,
} from '../../types/k8s';
import { ALL_K8S_TOPICS, K8S_TOPIC_MAP } from '../../data/topics';
import { K8S_EXAMS } from '../../data/exams/k8sExams';
import { K8sTopologyCanvas } from '../topology/K8sTopologyCanvas';
import { K8sSequenceDiagram } from '../sequence/K8sSequenceDiagram';

interface Props {
  initialTopicId: string;
  progress: K8sUserProgress;
  onSaveDraft: (draft: K8sExamDraft) => void;
  onRecordAttempt: (attempt: K8sExamAttempt) => void;
  onSelectTopic: (topicId: string) => void;
  onBackToLesson: (topicId: string) => void;
}

const byTopic: Record<string, typeof K8S_EXAMS> = K8S_EXAMS.reduce((acc, s) => {
  if (!acc[s.topicId]) acc[s.topicId] = [];
  acc[s.topicId].push(s);
  return acc;
}, {} as Record<string, typeof K8S_EXAMS>);

function lkKey(a: string, b: string) {
  return a < b ? `${a}--${b}` : `${b}--${a}`;
}

export const K8sExamWorkspace: React.FC<Props> = ({
  initialTopicId,
  progress,
  onSaveDraft,
  onRecordAttempt,
  onSelectTopic,
  onBackToLesson,
}) => {
  const [topicId, setTopicId] = useState(byTopic[initialTopicId] ? initialTopicId : 'k8s-architecture');
  const [query, setQuery] = useState('');
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [canvasView, setCanvasView] = useState<'sequence' | 'topology'>('sequence');

  useEffect(() => {
    if (byTopic[initialTopicId] && initialTopicId !== topicId) {
      setTopicId(initialTopicId);
      setScenarioIdx(0);
    }
  }, [initialTopicId]);

  const scenarios = byTopic[topicId] ?? [];
  const scenario = scenarios[scenarioIdx] ?? scenarios[0] ?? K8S_EXAMS[0];

  const [links, setLinks] = useState<Array<{ from: string; to: string }>>([]);
  const [messages, setMessages] = useState<K8sExamUserMsg[]>([]);
  const [history, setHistory] = useState<Array<{ links: Array<{ from: string; to: string }>; messages: K8sExamUserMsg[] }>>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [msgType, setMsgType] = useState('');
  const [msgFrom, setMsgFrom] = useState('');
  const [msgTo, setMsgTo] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [evalRes, setEvalRes] = useState<{ passed: boolean; score: number; feedback: string[] } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);

  useEffect(() => {
    const draft = progress.examDrafts[scenario.id];
    setLinks(draft?.links ?? []);
    setMessages(draft?.messages ?? []);
    setHistory([]);
    setSelectedNodeId(null);
    setShowHint(false);
    setEvalRes(null);
    setMsgType(scenario.availableMessageTypes[0] ?? '');
    setMsgFrom(scenario.nodes[0]?.id ?? '');
    setMsgTo(scenario.nodes[1]?.id ?? scenario.nodes[0]?.id ?? '');
  }, [scenario.id]);

  useEffect(() => {
    onSaveDraft({ scenarioId: scenario.id, links, messages, updatedAt: Date.now() });
  }, [links, messages, scenario.id, onSaveDraft]);

  const pushHist = () => setHistory((h) => [...h.slice(-15), { links, messages }]);

  const handleNodeClick = (nodeId: string) => {
    if (!selectedNodeId) {
      setSelectedNodeId(nodeId);
      return;
    }
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
      return;
    }
    const k = lkKey(selectedNodeId, nodeId);
    const exists = links.some((l) => lkKey(l.from, l.to) === k);
    pushHist();
    setLinks((prev) => (exists ? prev.filter((l) => lkKey(l.from, l.to) !== k) : [...prev, { from: selectedNodeId, to: nodeId }]));
    setSelectedNodeId(null);
    setEvalRes(null);
  };

  const handleSubmit = () => {
    const expLinks = new Set(scenario.expectedLinks.map((l) => lkKey(l.from, l.to)));
    const userLinks = new Set(links.map((l) => lkKey(l.from, l.to)));
    let matchedL = 0;
    expLinks.forEach((k) => {
      if (userLinks.has(k)) matchedL++;
    });
    const extraL = Math.max(0, userLinks.size - matchedL);
    const lScore = expLinks.size === 0 ? 100 : Math.max(0, Math.round(((matchedL - extraL * 0.5) / expLinks.size) * 100));

    let matchedM = 0;
    scenario.expectedMessages.forEach((em, idx) => {
      const um = messages[idx];
      if (um && um.type === em.type && um.from === em.from && um.to === em.to) matchedM++;
    });
    const extraM = Math.max(0, messages.length - scenario.expectedMessages.length);
    const mScore = scenario.expectedMessages.length === 0 ? 100 : Math.max(0, Math.round(((matchedM - extraM * 0.35) / scenario.expectedMessages.length) * 100));

    const total = Math.round(lScore * 0.4 + mScore * 0.6);
    const passed = lScore === 100 && mScore === 100;
    const feedback = [
      lScore === 100 ? '叢集拓撲連線完全正確！' : `拓撲連線需調整（${matchedL}/${expLinks.size} 條正確${extraL > 0 ? `，多餘 ${extraL} 條` : ''}）。`,
      mScore === 100 ? 'API / 流量時序完全正確！' : `時序操作或方向有誤（${matchedM}/${scenario.expectedMessages.length} 則正確）。`,
    ];
    setEvalRes({ passed, score: total, feedback });
    onRecordAttempt({ scenarioId: scenario.id, topicId: scenario.topicId, passed, score: total, timestamp: Date.now() });
  };

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_K8S_TOPICS.filter((t) => !q || t.name.toLowerCase().includes(q) || t.fullName.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="page-shell">
      <div className="topic-header-row">
        <div>
          <div className="topic-kicker">CKA / CKAD 架構練習考試 · 共 {K8S_EXAMS.length} 個實戰情境</div>
          <h1 className="topic-title font-serif-title">{K8S_TOPIC_MAP[topicId]?.name ?? topicId} · 練習考試</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-free">已通過 {progress.passedScenarios.length} / {K8S_EXAMS.length} 題</span>
          <button type="button" className="icon-btn" onClick={() => onBackToLesson(topicId)}>
            回到 {K8S_TOPIC_MAP[topicId]?.name} 課程
          </button>
        </div>
      </div>

      <div className="exam-layout">
        <aside className="card" style={{ padding: 12, maxHeight: 740, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="搜尋 24 個 K8s 主題..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ width: '100%', padding: '7px 10px 7px 30px', fontSize: 12.5 }}
            />
          </div>
          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {filteredTopics.map((t) => {
              const list = byTopic[t.id] ?? [];
              const passCnt = list.filter((s) => progress.passedScenarios.includes(s.id)).length;
              const active = t.id === topicId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTopicId(t.id);
                    setScenarioIdx(0);
                    onSelectTopic(t.id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 8,
                    fontSize: 12.5,
                    textAlign: 'left',
                    background: active ? 'var(--accent-primary-soft)' : 'transparent',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: active ? 600 : 500,
                    border: active ? '1px solid color-mix(in srgb, var(--accent-primary) 35%, transparent)' : '1px solid transparent',
                  }}
                >
                  <span>{t.name}</span>
                  <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{passCnt}/{list.length}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="card stage-card">
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {scenarios.map((sc, idx) => {
              const passed = progress.passedScenarios.includes(sc.id);
              const active = idx === scenarioIdx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioIdx(idx)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 11px',
                    borderRadius: 8,
                    fontSize: 12.5,
                    background: active ? 'var(--accent-step-soft)' : 'var(--bg-canvas)',
                    color: active ? 'var(--accent-step)' : 'var(--text-secondary)',
                    border: active ? '1px solid var(--accent-step)' : '1px solid var(--border-subtle)',
                  }}
                >
                  {passed && <CheckCircle2 size={13} color="var(--accent-primary)" />}
                  <span>情境 {idx + 1}：{sc.difficulty}</span>
                </button>
              );
            })}
          </div>

          <div className="stage-header">
            <div className="segmented">
              <button type="button" className={`seg-btn ${canvasView === 'sequence' ? 'active' : ''}`} onClick={() => setCanvasView('sequence')}>
                時序圖作答 ({messages.length})
              </button>
              <button type="button" className={`seg-btn ${canvasView === 'topology' ? 'active' : ''}`} onClick={() => setCanvasView('topology')}>
                叢集拓撲連線 ({links.length})
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="icon-btn"
                disabled={history.length === 0}
                onClick={() => {
                  const last = history[history.length - 1];
                  if (!last) return;
                  setLinks(last.links);
                  setMessages(last.messages);
                  setHistory((h) => h.slice(0, -1));
                }}
              >
                <Undo2 size={14} />
                <span>復原</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  pushHist();
                  setLinks([]);
                  setMessages([]);
                  setEvalRes(null);
                }}
              >
                <Trash2 size={14} />
                <span>清空</span>
              </button>
            </div>
          </div>

          {canvasView === 'sequence' ? (
            <K8sSequenceDiagram
              mode="exam"
              nodes={scenario.nodes}
              messages={messages}
              onRemove={(id) => {
                pushHist();
                setMessages((p) => p.filter((m) => m.id !== id));
                setEvalRes(null);
              }}
            />
          ) : (
            <K8sTopologyCanvas
              nodes={scenario.nodes}
              links={links.map((l) => ({ from: l.from, to: l.to, style: 'solid' }))}
              zoom={zoom}
              rotationDeg={rot}
              onZoomChange={setZoom}
              onRotationChange={setRot}
              onResetView={() => {
                setZoom(1);
                setRot(0);
              }}
              examLinkMode
              selectedNodeId={selectedNodeId}
              onNodeClick={handleNodeClick}
              onLinkClick={(f, t) => {
                pushHist();
                setLinks((p) => p.filter((l) => lkKey(l.from, l.to) !== lkKey(f, t)));
                setEvalRes(null);
              }}
            />
          )}

          {evalRes && (
            <div style={{ padding: '14px 16px', borderTop: '1px solid var(--border-subtle)', background: evalRes.passed ? 'var(--accent-primary-soft)' : 'var(--accent-step-soft)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15 }}>
                  {evalRes.passed ? <CheckCircle2 size={18} color="var(--accent-primary)" /> : <XCircle size={18} color="var(--accent-step)" />}
                  <span>{evalRes.passed ? '完全正確，通過此 K8s 情境！' : '部分項目待調整'}</span>
                </div>
                <span className="font-mono" style={{ fontWeight: 700 }}>總分 {evalRes.score} / 100</span>
              </div>
              <ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: 13 }}>
                {evalRes.feedback.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <strong>原理解析：</strong>{scenario.explanation}
              </div>
            </div>
          )}
        </section>

        <aside className="card details-card">
          <div className="details-body">
            <div>
              <div className="font-mono" style={{ fontSize: 11.5, color: 'var(--accent-step)' }}>你的任務 · {scenario.difficulty}</div>
              <h2 className="font-serif-title" style={{ margin: '4px 0 8px', fontSize: 20 }}>{scenario.title}</h2>
              <p style={{ margin: '0 0 8px', fontSize: 13 }}>{scenario.goal}</p>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>背景：{scenario.context}</p>
            </div>

            <div className="kv-grid">
              <div className="kv-row">
                <span className="kv-label">你的架構連線</span>
                <span className="kv-val">{links.length} / {scenario.expectedLinks.length}</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">你的時序操作</span>
                <span className="kv-val">{messages.length} / {scenario.expectedMessages.length}</span>
              </div>
            </div>

            <div className="sim-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700 }}>新增互動步驟</div>
              <select value={msgType} onChange={(e) => setMsgType(e.target.value)} style={{ padding: '7px 9px', fontSize: 12.5 }}>
                {scenario.availableMessageTypes.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <select value={msgFrom} onChange={(e) => setMsgFrom(e.target.value)} style={{ padding: '7px 8px', fontSize: 12 }}>
                  {scenario.nodes.map((n) => <option key={n.id} value={n.id}>起：{n.label}</option>)}
                </select>
                <select value={msgTo} onChange={(e) => setMsgTo(e.target.value)} style={{ padding: '7px 8px', fontSize: 12 }}>
                  {scenario.nodes.map((n) => <option key={n.id} value={n.id}>終：{n.label}</option>)}
                </select>
              </div>
              <button
                type="button"
                className="icon-btn"
                disabled={msgFrom === msgTo}
                onClick={() => {
                  if (!msgType || msgFrom === msgTo) return;
                  pushHist();
                  setMessages((p) => [...p, { id: `${Date.now()}-${Math.random()}`, type: msgType, from: msgFrom, to: msgTo }]);
                  setEvalRes(null);
                }}
              >
                <Plus size={14} />
                <span>+ 新增操作</span>
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="icon-btn" style={{ flex: 1 }} onClick={() => setShowHint((h) => !h)}>
                <Lightbulb size={14} />
                <span>{showHint ? '隱藏提示' : '顯示提示'}</span>
              </button>
              <button type="button" className="icon-btn" onClick={() => setCanvasView('topology')}>
                <RotateCcw size={14} />
                <span>去連拓撲</span>
              </button>
            </div>

            {showHint && (
              <div className="sim-box" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                提示：{scenario.hint}
              </div>
            )}

            <button type="button" className="primary-btn" style={{ width: '100%' }} onClick={handleSubmit}>
              <Send size={14} />
              <span>提交答案並評分</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
