import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { ProtocolCategory, UserProgress } from '../../types/protocol';
import { ALL_PROTOCOLS, CATEGORY_META } from '../../data/protocols';

interface Props {
  open: boolean;
  currentProtocolId: string;
  progress: UserProgress;
  onSelect: (protocolId: string) => void;
  onClose: () => void;
}

const CATEGORIES: ProtocolCategory[] = ['core', 'application', 'security'];

export const ProtocolCatalogModal: React.FC<Props> = ({
  open,
  currentProtocolId,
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
              所有網路協定課程（共 {ALL_PROTOCOLS.length} 個 · 全部免費開放）
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              已完成 {progress.completedProtocols.length} / {ALL_PROTOCOLS.length} 個協定
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {CATEGORIES.map((cat) => {
            const list = ALL_PROTOCOLS.filter((p) => p.category === cat);
            const meta = CATEGORY_META[cat];
            return (
              <div key={cat}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15.5 }}>{meta.label}</h3>
                  <span className="badge badge-osi">{list.length} 個</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{meta.description}</span>
                </div>
                <div className="catalog-grid">
                  {list.map((p) => {
                    const active = p.id === currentProtocolId;
                    const done = progress.completedProtocols.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`catalog-item ${active ? 'active' : ''}`}
                        onClick={() => {
                          onSelect(p.id);
                          onClose();
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="badge badge-osi">L{p.osiLayer}</span>
                            <strong style={{ fontSize: 14.5 }}>{p.name}</strong>
                          </div>
                          {done ? (
                            <CheckCircle2 size={15} color="var(--accent-primary)" />
                          ) : (
                            <span className="badge badge-free">免費</span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {p.subtitle}
                        </div>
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
