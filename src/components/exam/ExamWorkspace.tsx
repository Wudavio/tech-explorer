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
  ExamAttempt,
  ExamDraft,
  ExamScenario,
  ExamUserMessage,
  UserProgress,
} from '../../types/protocol';
import { ALL_PROTOCOLS, PROTOCOL_MAP } from '../../data/protocols';
import { EXAM_BY_PROTOCOL, EXAM_SCENARIOS } from '../../data/exams';
import { TopologyCanvas } from '../topology/TopologyCanvas';
import { SequenceDiagram } from '../sequence/SequenceDiagram';

interface ExamWorkspaceProps {
  initialProtocolId: string;
  progress: UserProgress;
  onSaveDraft: (draft: ExamDraft) => void;
  onRecordAttempt: (attempt: ExamAttempt) => void;
  onSelectProtocol: (protocolId: string) => void;
  onBackToLesson: (protocolId: string) => void;
}

function linkKey(a: string, b: string): string {
  return a < b ? `${a}--${b}` : `${b}--${a}`;
}

export const ExamWorkspace: React.FC<ExamWorkspaceProps> = ({
  initialProtocolId,
  progress,
  onSaveDraft,
  onRecordAttempt,
  onSelectProtocol,
  onBackToLesson,
}) => {
  const [selectedProtocolId, setSelectedProtocolId] = useState(
    EXAM_BY_PROTOCOL[initialProtocolId] ? initialProtocolId : 'http'
  );

  useEffect(() => {
    if (EXAM_BY_PROTOCOL[initialProtocolId] && initialProtocolId !== selectedProtocolId) {
      setSelectedProtocolId(initialProtocolId);
      setScenarioIdx(0);
    }
  }, [initialProtocolId]);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [canvasView, setCanvasView] = useState<'sequence' | 'topology'>('sequence');

  const scenarios = EXAM_BY_PROTOCOL[selectedProtocolId] ?? [];
  const scenario: ExamScenario = scenarios[scenarioIdx] ?? scenarios[0] ?? EXAM_SCENARIOS[0];

  const [links, setLinks] = useState<Array<{ from: string; to: string }>>([]);
  const [messages, setMessages] = useState<ExamUserMessage[]>([]);
  const [history, setHistory] = useState<
    Array<{ links: Array<{ from: string; to: string }>; messages: ExamUserMessage[] }>
  >([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Form controls for adding message
  const [msgType, setMsgType] = useState('');
  const [msgFrom, setMsgFrom] = useState('');
  const [msgTo, setMsgTo] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [evalResult, setEvalResult] = useState<{
    passed: boolean;
    score: number;
    linkScore: number;
    messageScore: number;
    feedback: string[];
  } | null>(null);

  const [zoom, setZoom] = useState(1);
  const [rotationDeg, setRotationDeg] = useState(0);

  // Load draft when scenario changes
  useEffect(() => {
    const draft = progress.examDrafts[scenario.id];
    setLinks(draft?.links ?? []);
    setMessages(draft?.messages ?? []);
    setHistory([]);
    setSelectedNodeId(null);
    setShowHint(false);
    setEvalResult(null);
    setMsgType(scenario.availableMessageTypes[0] ?? '');
    setMsgFrom(scenario.nodes[0]?.id ?? '');
    setMsgTo(scenario.nodes[1]?.id ?? scenario.nodes[0]?.id ?? '');
  }, [scenario.id]);

  // Auto save draft
  useEffect(() => {
    onSaveDraft({
      scenarioId: scenario.id,
      links,
      messages,
      updatedAt: Date.now(),
    });
  }, [links, messages, scenario.id, onSaveDraft]);

  const pushHistory = () => {
    setHistory((h) => [...h.slice(-15), { links, messages }]);
  };

  const handleUndo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setLinks(last.links);
    setMessages(last.messages);
    setHistory((h) => h.slice(0, -1));
  };

  const handleNodeClick = (nodeId: string) => {
    if (!selectedNodeId) {
      setSelectedNodeId(nodeId);
      return;
    }
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
      return;
    }
    const key = linkKey(selectedNodeId, nodeId);
    const exists = links.some((l) => linkKey(l.from, l.to) === key);
    pushHistory();
    if (exists) {
      setLinks((prev) => prev.filter((l) => linkKey(l.from, l.to) !== key));
    } else {
      setLinks((prev) => [...prev, { from: selectedNodeId, to: nodeId }]);
    }
    setSelectedNodeId(null);
    setEvalResult(null);
  };

  const handleLinkClick = (from: string, to: string) => {
    const key = linkKey(from, to);
    pushHistory();
    setLinks((prev) => prev.filter((l) => linkKey(l.from, l.to) !== key));
    setEvalResult(null);
  };

  const handleAddMessage = () => {
    if (!msgType || !msgFrom || !msgTo || msgFrom === msgTo) return;
    pushHistory();
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type: msgType, from: msgFrom, to: msgTo },
    ]);
    setEvalResult(null);
  };

  const handleRemoveMessage = (id: string) => {
    pushHistory();
    setMessages((prev) => prev.filter((m) => m.id !== id));
    setEvalResult(null);
  };

  const handleSubmit = () => {
    const expectedLinkKeys = new Set(scenario.expectedLinks.map((l) => linkKey(l.from, l.to)));
    const userLinkKeys = new Set(links.map((l) => linkKey(l.from, l.to)));

    let matchedLinks = 0;
    expectedLinkKeys.forEach((k) => {
      if (userLinkKeys.has(k)) matchedLinks++;
    });
    const extraLinks = Math.max(0, userLinkKeys.size - matchedLinks);
    const linkScore =
      expectedLinkKeys.size === 0
        ? 100
        : Math.max(
            0,
            Math.round(((matchedLinks - extraLinks * 0.5) / expectedLinkKeys.size) * 100)
          );

    const expMsgs = scenario.expectedMessages;
    let matchedMsgs = 0;
    for (let i = 0; i < expMsgs.length; i++) {
      const um = messages[i];
      const em = expMsgs[i];
      if (um && um.type === em.type && um.from === em.from && um.to === em.to) {
        matchedMsgs++;
      }
    }
    const extraMsgs = Math.max(0, messages.length - expMsgs.length);
    const messageScore =
      expMsgs.length === 0
        ? 100
        : Math.max(
            0,
            Math.round(((matchedMsgs - extraMsgs * 0.35) / expMsgs.length) * 100)
          );

    const totalScore = Math.round(linkScore * 0.4 + messageScore * 0.6);
    const passed = linkScore === 100 && messageScore === 100;

    const feedback: string[] = [];
    if (linkScore < 100) {
      feedback.push(
        `網路拓撲連線尚未完全正確（${matchedLinks}/${expectedLinkKeys.size} 條正確${extraLinks > 0 ? `，多餘 ${extraLinks} 條` : ''}）。請切換至「網路拓撲」檢查裝置連線。`
      );
    } else {
      feedback.push('網路拓撲連線完全正確！');
    }

    if (messageScore < 100) {
      feedback.push(
        `時序訊息順序或起終點有誤（${matchedMsgs}/${expMsgs.length} 則正確匹配）。請對照任務需求調整訊息順序與方向。`
      );
    } else {
      feedback.push('時序圖封包順序與流向完全正確！');
    }

    setEvalResult({
      passed,
      score: totalScore,
      linkScore,
      messageScore,
      feedback,
    });

    onRecordAttempt({
      scenarioId: scenario.id,
      protocolId: scenario.protocolId,
      passed,
      score: totalScore,
      linkScore,
      messageScore,
      timestamp: Date.now(),
    });
  };

  const filteredProtocols = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    return ALL_PROTOCOLS.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
      );
    });
  }, [sidebarQuery]);

  const currentProtocol = PROTOCOL_MAP[selectedProtocolId];

  return (
    <div className="page-shell">
      <div className="protocol-header-row">
        <div>
          <div className="protocol-kicker">
            PRACTICE EXAMS · 共 {EXAM_SCENARIOS.length} 個實戰情境（全 39 個協定免費開放）
          </div>
          <h1 className="protocol-title font-serif-title">
            {currentProtocol?.name ?? selectedProtocolId} · 練習考試
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-free">
            已通過 {progress.passedScenarios.length} / {EXAM_SCENARIOS.length} 題
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onBackToLesson(selectedProtocolId)}
          >
            回到 {currentProtocol?.name} 課程
          </button>
        </div>
      </div>

      <div className="exam-layout">
        {/* Left Sidebar: 39 Protocols */}
        <aside className="card" style={{ padding: 12, maxHeight: 740, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              placeholder="搜尋 39 個協定..."
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              style={{ width: '100%', padding: '7px 10px 7px 30px', fontSize: 12.5 }}
            />
          </div>

          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {filteredProtocols.map((p) => {
              const list = EXAM_BY_PROTOCOL[p.id] ?? [];
              const passedCount = list.filter((s) =>
                progress.passedScenarios.includes(s.id)
              ).length;
              const active = p.id === selectedProtocolId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedProtocolId(p.id);
                    setScenarioIdx(0);
                    onSelectProtocol(p.id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 8,
                    fontSize: 13,
                    textAlign: 'left',
                    background: active ? 'var(--accent-primary-soft)' : 'transparent',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: active ? 600 : 500,
                    border: active
                      ? '1px solid color-mix(in srgb, var(--accent-primary) 35%, transparent)'
                      : '1px solid transparent',
                  }}
                >
                  <span>{p.name}</span>
                  <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {passedCount}/{list.length}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Interactive Answer Canvas */}
        <section className="card stage-card">
          {/* Scenario Tabs */}
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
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
                    border: active
                      ? '1px solid var(--accent-step)'
                      : '1px solid var(--border-subtle)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {passed && <CheckCircle2 size={13} color="var(--accent-primary)" />}
                  <span>
                    情境 {idx + 1}：{sc.difficulty}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="stage-header">
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${canvasView === 'sequence' ? 'active' : ''}`}
                onClick={() => setCanvasView('sequence')}
              >
                時序圖作答 ({messages.length})
              </button>
              <button
                type="button"
                className={`seg-btn ${canvasView === 'topology' ? 'active' : ''}`}
                onClick={() => setCanvasView('topology')}
              >
                網路拓撲連線 ({links.length})
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="icon-btn"
                disabled={history.length === 0}
                onClick={handleUndo}
              >
                <Undo2 size={14} />
                <span>復原</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  pushHistory();
                  setLinks([]);
                  setMessages([]);
                  setEvalResult(null);
                }}
              >
                <Trash2 size={14} />
                <span>清空</span>
              </button>
            </div>
          </div>

          {canvasView === 'sequence' ? (
            <SequenceDiagram
              mode="exam"
              nodes={scenario.nodes}
              messages={messages}
              onRemoveMessage={handleRemoveMessage}
            />
          ) : (
            <TopologyCanvas
              nodes={scenario.nodes}
              links={links.map((l) => ({ from: l.from, to: l.to, kind: 'wired' }))}
              zoom={zoom}
              rotationDeg={rotationDeg}
              onZoomChange={setZoom}
              onRotationChange={setRotationDeg}
              onResetView={() => {
                setZoom(1);
                setRotationDeg(0);
              }}
              examLinkMode
              selectedNodeId={selectedNodeId}
              onNodeClick={handleNodeClick}
              onLinkClick={handleLinkClick}
            />
          )}

          {/* Evaluation Result Banner */}
          {evalResult && (
            <div
              style={{
                padding: '14px 16px',
                borderTop: '1px solid var(--border-subtle)',
                background: evalResult.passed
                  ? 'var(--accent-primary-soft)'
                  : 'var(--accent-step-soft)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15 }}>
                  {evalResult.passed ? (
                    <CheckCircle2 size={18} color="var(--accent-primary)" />
                  ) : (
                    <XCircle size={18} color="var(--accent-step)" />
                  )}
                  <span>
                    {evalResult.passed ? '完全正確，通過此情境！' : '部分項目待調整'}
                  </span>
                </div>
                <span className="font-mono" style={{ fontWeight: 700 }}>
                  總分 {evalResult.score} / 100
                </span>
              </div>
              <ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: 13 }}>
                {evalResult.feedback.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <strong>原理解析：</strong>
                {scenario.explanation}
              </div>
            </div>
          )}
        </section>

        {/* Right Panel: Task & Controls */}
        <aside className="card details-card">
          <div className="details-body">
            <div>
              <div className="font-mono" style={{ fontSize: 11.5, color: 'var(--accent-step)' }}>
                你的任務 · {scenario.difficulty}
              </div>
              <h2 className="font-serif-title" style={{ margin: '4px 0 8px', fontSize: 20 }}>
                {scenario.title}
              </h2>
              <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--text-primary)' }}>
                {scenario.goal}
              </p>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                背景：{scenario.context}
              </p>
            </div>

            {/* Live Progress Counters */}
            <div className="kv-grid">
              <div className="kv-row">
                <span className="kv-label">你的網路連線</span>
                <span className="kv-val">
                  {links.length} / {scenario.expectedLinks.length}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">你的時序訊息</span>
                <span className="kv-val">
                  {messages.length} / {scenario.expectedMessages.length}
                </span>
              </div>
            </div>

            {/* Message Builder */}
            <div className="sim-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700 }}>新增時序訊息</div>

              <select
                value={msgType}
                onChange={(e) => setMsgType(e.target.value)}
                style={{ padding: '7px 9px', fontSize: 12.5 }}
              >
                {scenario.availableMessageTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <select
                  value={msgFrom}
                  onChange={(e) => setMsgFrom(e.target.value)}
                  style={{ padding: '7px 8px', fontSize: 12 }}
                >
                  {scenario.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      起：{n.label}
                    </option>
                  ))}
                </select>
                <select
                  value={msgTo}
                  onChange={(e) => setMsgTo(e.target.value)}
                  style={{ padding: '7px 8px', fontSize: 12 }}
                >
                  {scenario.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      終：{n.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="icon-btn"
                style={{ width: '100%', justifyContent: 'center' }}
                disabled={msgFrom === msgTo}
                onClick={handleAddMessage}
              >
                <Plus size={14} />
                <span>+ 新增訊息</span>
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="icon-btn"
                style={{ flex: 1 }}
                onClick={() => setShowHint((h) => !h)}
              >
                <Lightbulb size={14} />
                <span>{showHint ? '隱藏提示' : '顯示提示'}</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCanvasView('topology')}
              >
                <RotateCcw size={14} />
                <span>去連拓撲</span>
              </button>
            </div>

            {showHint && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                提示：{scenario.hint}
              </div>
            )}

            <button
              type="button"
              className="primary-btn"
              style={{ width: '100%' }}
              onClick={handleSubmit}
            >
              <Send size={14} />
              <span>提交答案並評分</span>
            </button>

            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center' }}>
              草稿已自動儲存於本機瀏覽器
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
