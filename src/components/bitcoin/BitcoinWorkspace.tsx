import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { UserProgress } from '../../types/protocol';
import { BITCOIN_LESSONS } from '../../data/bitcoin/lessons';
import { BitcoinSimulator } from './BitcoinSimulators';

interface BitcoinWorkspaceProps {
  lessonId: number;
  progress: UserProgress;
  onSelectLesson: (id: number) => void;
  onMarkComplete: (id: number) => void;
}

export const BitcoinWorkspace: React.FC<BitcoinWorkspaceProps> = ({
  lessonId,
  progress,
  onSelectLesson,
  onMarkComplete,
}) => {
  const lesson = BITCOIN_LESSONS.find((l) => l.id === lessonId) ?? BITCOIN_LESSONS[0];
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setAnswers({});
  }, [lesson.id]);

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    const next = { ...answers, [qIdx]: optIdx };
    setAnswers(next);
    const allCorrect = lesson.quiz.every((q, idx) => next[idx] === q.correctIndex);
    if (allCorrect) {
      onMarkComplete(lesson.id);
    }
  };

  return (
    <div className="page-shell">
      <div className="protocol-header-row">
        <div>
          <div className="protocol-kicker">
            BITCOIN ARCHITECTURE · 18 堂互動深入原理課（全課程免費開放）
          </div>
          <h1 className="protocol-title font-serif-title">{lesson.title}</h1>
        </div>
        <span className="badge badge-free">
          已完成 {progress.completedBitcoinLessons.length} / {BITCOIN_LESSONS.length} 堂
        </span>
      </div>

      <div className="btc-layout">
        {/* Left Sidebar: 18 Lessons */}
        <aside className="card" style={{ padding: 12, maxHeight: 780, overflowY: 'auto' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, paddingLeft: 4 }}>
            全部 18 堂課程目錄
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {BITCOIN_LESSONS.map((item) => {
              const active = item.id === lesson.id;
              const done = progress.completedBitcoinLessons.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectLesson(item.id)}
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
                    border: active
                      ? '1px solid color-mix(in srgb, var(--accent-primary) 35%, transparent)'
                      : '1px solid transparent',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.title}
                  </span>
                  {done && <CheckCircle2 size={14} color="var(--accent-primary)" style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Lesson Content */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <span className="badge badge-osi">{lesson.unit}</span>
              <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                閱讀時間約 {lesson.duration}
              </span>
            </div>

            <p style={{ margin: '0 0 14px', fontSize: 15, color: 'var(--text-secondary)' }}>
              {lesson.subtitle}
            </p>

            <div className="sim-box" style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 6 }}>
                本堂學習目標
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: 'var(--text-primary)' }}>
                {lesson.objectives.map((o) => (
                  <li key={o} style={{ marginBottom: 4 }}>
                    {o}
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {lesson.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 className="font-serif-title" style={{ margin: '0 0 6px', fontSize: 20 }}>
                    {sec.heading}
                  </h2>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.75, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                    {sec.body}
                  </p>
                  {sec.highlight && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '10px 13px',
                        borderRadius: 9,
                        borderLeft: '3px solid var(--accent-step)',
                        background: 'var(--accent-step-soft)',
                        fontSize: 13.5,
                        fontWeight: 500,
                      }}
                    >
                      {sec.highlight}
                    </div>
                  )}
                </section>
              ))}
            </div>
          </div>

          {/* Interactive Simulator */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Sparkles size={16} color="var(--accent-step)" />
              <h3 style={{ margin: 0, fontSize: 16 }}>{lesson.simulatorTitle}</h3>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
              {lesson.simulatorHint}
            </p>
            <div className="sim-box">
              <BitcoinSimulator id={lesson.simulatorId} />
            </div>
          </div>

          {/* Quiz Check */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>隨堂檢核測驗</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => onMarkComplete(lesson.id)}
              >
                <CheckCircle2 size={14} />
                <span>
                  {progress.completedBitcoinLessons.includes(lesson.id) ? '已完成本堂' : '標記為已完成'}
                </span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {lesson.quiz.map((q, qIdx) => {
                const chosen = answers[qIdx];
                const answered = chosen !== undefined;
                const isCorrect = chosen === q.correctIndex;
                return (
                  <div key={qIdx} className="sim-box">
                    <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 8 }}>
                      Q{qIdx + 1}. {q.question}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {q.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleSelectOption(qIdx, optIdx)}
                            style={{
                              padding: '8px 11px',
                              borderRadius: 8,
                              textAlign: 'left',
                              fontSize: 13,
                              border: selected
                                ? `1px solid ${
                                    optIdx === q.correctIndex ? 'var(--accent-primary)' : 'var(--pkt-alert)'
                                  }`
                                : '1px solid var(--border-subtle)',
                              background: selected
                                ? optIdx === q.correctIndex
                                  ? 'var(--accent-primary-soft)'
                                  : 'rgba(235, 111, 111, 0.14)'
                                : 'var(--bg-surface)',
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 12.5,
                          color: isCorrect ? 'var(--accent-primary)' : 'var(--pkt-alert)',
                        }}
                      >
                        {isCorrect ? '答對了！' : '再想一下：'}
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Prev / Next Lesson */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18 }}>
              <button
                type="button"
                className="icon-btn"
                disabled={lesson.id <= 1}
                onClick={() => onSelectLesson(lesson.id - 1)}
              >
                <ArrowLeft size={14} />
                <span>上一堂課</span>
              </button>
              <button
                type="button"
                className="primary-btn"
                disabled={lesson.id >= BITCOIN_LESSONS.length}
                onClick={() => onSelectLesson(lesson.id + 1)}
              >
                <span>下一堂課</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
