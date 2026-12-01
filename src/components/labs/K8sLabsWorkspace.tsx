import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { K8sUserProgress } from '../../types/k8s';
import { K8S_LABS } from '../../data/labs/k8sLabs';
import { K8sLabSimulator } from './K8sLabsSimulators';

interface Props {
  labNum: number;
  progress: K8sUserProgress;
  onSelectLab: (num: number) => void;
  onMarkComplete: (num: number) => void;
}

export const K8sLabsWorkspace: React.FC<Props> = ({
  labNum,
  progress,
  onSelectLab,
  onMarkComplete,
}) => {
  const lab = K8S_LABS.find((l) => l.id === labNum) ?? K8S_LABS[0];
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setAnswers({});
  }, [lab.id]);

  const handleChoose = (qIdx: number, optIdx: number) => {
    const next = { ...answers, [qIdx]: optIdx };
    setAnswers(next);
    if (lab.quiz.every((q, i) => next[i] === q.correctIndex)) {
      onMarkComplete(lab.id);
    }
  };

  return (
    <div className="page-shell">
      <div className="topic-header-row">
        <div>
          <div className="topic-kicker">KUBERNETES INTERACTIVE LABS · 10 大實戰沙盒實驗室</div>
          <h1 className="topic-title font-serif-title">{lab.title}</h1>
        </div>
        <span className="badge badge-free">
          已完成 {progress.completedLabs.length} / {K8S_LABS.length} 個實驗
        </span>
      </div>

      <div className="labs-layout">
        <aside className="card" style={{ padding: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, paddingLeft: 4 }}>
            實戰互動實驗室目錄
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {K8S_LABS.map((item) => {
              const active = item.id === lab.id;
              const done = progress.completedLabs.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectLab(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 8,
                    fontSize: 12.5,
                    textAlign: 'left',
                    background: active ? 'var(--accent-primary-soft)' : 'transparent',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: active ? 600 : 400,
                    border: active ? '1px solid color-mix(in srgb, var(--accent-primary) 35%, transparent)' : '1px solid transparent',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</span>
                  {done && <CheckCircle2 size={14} color="var(--accent-primary)" style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        </aside>

        <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="badge badge-osi">{lab.unit}</span>
              <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>約 {lab.duration}</span>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 14.5, color: 'var(--text-secondary)' }}>{lab.subtitle}</p>
            <div className="sim-box" style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 6 }}>學習目標</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                {lab.objectives.map((o) => (
                  <li key={o} style={{ marginBottom: 4 }}>{o}</li>
                ))}
              </ul>
            </div>
            {lab.concepts.map((c) => (
              <div key={c.heading}>
                <h2 className="font-serif-title" style={{ margin: '0 0 6px', fontSize: 19 }}>{c.heading}</h2>
                <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{c.body}</p>
                {c.tip && (
                  <div style={{ marginTop: 10, padding: '9px 12px', borderRadius: 8, borderLeft: '3px solid var(--accent-step)', background: 'var(--accent-step-soft)', fontSize: 13 }}>
                    {c.tip}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Sparkles size={16} color="var(--accent-step)" />
              <h3 style={{ margin: 0, fontSize: 16 }}>免安裝互動沙盒實驗區</h3>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>{lab.labHint}</p>
            <div className="sim-box">
              <K8sLabSimulator labId={lab.labId} />
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>隨堂檢核測驗</h3>
              <button type="button" className="icon-btn" onClick={() => onMarkComplete(lab.id)}>
                <CheckCircle2 size={14} />
                <span>{progress.completedLabs.includes(lab.id) ? '已完成' : '標記完成'}</span>
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {lab.quiz.map((q, qIdx) => {
                const chosen = answers[qIdx];
                const ok = chosen === q.correctIndex;
                return (
                  <div key={qIdx} className="sim-box">
                    <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 8 }}>Q{qIdx + 1}. {q.question}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {q.options.map((opt, optIdx) => (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleChoose(qIdx, optIdx)}
                          style={{
                            padding: '8px 11px',
                            borderRadius: 8,
                            textAlign: 'left',
                            fontSize: 13,
                            border: chosen === optIdx ? `1px solid ${optIdx === q.correctIndex ? 'var(--accent-primary)' : 'var(--msg-alert)'}` : '1px solid var(--border-subtle)',
                            background: chosen === optIdx ? (optIdx === q.correctIndex ? 'var(--accent-primary-soft)' : 'rgba(235, 111, 111, 0.14)') : 'var(--bg-surface)',
                          }}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {chosen !== undefined && (
                      <div style={{ marginTop: 8, fontSize: 12.5, color: ok ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>
                        {ok ? '答對了！' : '再想一下：'}
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
              <button type="button" className="icon-btn" disabled={lab.id <= 1} onClick={() => onSelectLab(lab.id - 1)}>
                <ArrowLeft size={14} />
                <span>上一實驗</span>
              </button>
              <button type="button" className="primary-btn" disabled={lab.id >= K8S_LABS.length} onClick={() => onSelectLab(lab.id + 1)}>
                <span>下一實驗</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
