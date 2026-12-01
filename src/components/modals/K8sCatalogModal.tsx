import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { K8sCategory, K8sUserProgress } from '../../types/k8s';
import { ALL_K8S_TOPICS, K8S_CATEGORY_META } from '../../data/topics';

interface Props {
  open: boolean;
  currentTopicId: string;
  progress: K8sUserProgress;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const CATS: K8sCategory[] = ['control-plane', 'workloads', 'networking', 'storage-security'];

export const K8sCatalogModal: React.FC<Props> = ({
  open,
  currentTopicId,
  progress,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>
              所有 Kubernetes 架構主題（共 {ALL_K8S_TOPICS.length} 個 · 全部免費開放）
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              已完成 {progress.completedTopics.length} / {ALL_K8S_TOPICS.length} 個主題
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {CATS.map((cat) => {
            const list = ALL_K8S_TOPICS.filter((t) => t.category === cat);
            const meta = K8S_CATEGORY_META[cat];
            return (
              <div key={cat}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15.5 }}>{meta.label}</h3>
                  <span className="badge badge-osi">{list.length} 個</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{meta.description}</span>
                </div>
                <div className="catalog-grid">
                  {list.map((t) => {
                    const active = t.id === currentTopicId;
                    const done = progress.completedTopics.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`catalog-item ${active ? 'active' : ''}`}
                        onClick={() => {
                          onSelect(t.id);
                          onClose();
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
                          <strong style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {t.name}
                          </strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                            <span className="badge badge-osi" style={{ maxWidth: 118, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {t.badge}
                            </span>
                            {done ? <CheckCircle2 size={15} color="var(--accent-primary)" /> : <span className="badge badge-free">免費</span>}
                          </div>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{t.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
