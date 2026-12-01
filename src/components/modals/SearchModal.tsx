import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ALL_PROTOCOLS, CATEGORY_META } from '../../data/protocols';
import { BITCOIN_LESSONS } from '../../data/bitcoin/lessons';
import { ALL_K8S_TOPICS, K8S_CATEGORY_META } from '../../data/topics';
import { K8S_LABS } from '../../data/labs/k8sLabs';

interface Props {
  open: boolean;
  onSelectProtocol: (id: string) => void;
  onSelectBitcoin: (id: number) => void;
  onSelectK8sTopic: (id: string) => void;
  onSelectK8sLab: (num: number) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<Props> = ({
  open,
  onSelectProtocol,
  onSelectBitcoin,
  onSelectK8sTopic,
  onSelectK8sLab,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const protocolMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_PROTOCOLS.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
      );
    }).slice(0, 6);
  }, [query]);

  const k8sMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_K8S_TOPICS.filter((t) => {
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.fullName.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q)
      );
    }).slice(0, 6);
  }, [query]);

  const bitcoinMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return BITCOIN_LESSONS.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.subtitle.toLowerCase().includes(q) ||
        l.unit.toLowerCase().includes(q)
    ).slice(0, 4);
  }, [query]);

  const labMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return K8S_LABS.filter(
      (l) => l.title.toLowerCase().includes(q) || l.subtitle.toLowerCase().includes(q)
    ).slice(0, 4);
  }, [query]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        style={{ width: 'min(680px, 100%)', maxHeight: '78vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header" style={{ gap: 10 }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="全站搜尋：39 網路協定 · 18 堂 Bitcoin · 24 個 K8s 主題 · 10 實驗室..."
            style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: 14 }}
          />
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {protocolMatches.map((p) => (
            <button
              key={`proto-${p.id}`}
              type="button"
              className="catalog-item"
              onClick={() => {
                onSelectProtocol(p.id);
                onClose();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <strong>{p.name} · {p.fullName}</strong>
                <span className="badge badge-osi">協定 · {CATEGORY_META[p.category].label}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{p.subtitle}</div>
            </button>
          ))}

          {k8sMatches.map((t) => (
            <button
              key={`k8s-${t.id}`}
              type="button"
              className="catalog-item"
              onClick={() => {
                onSelectK8sTopic(t.id);
                onClose();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <strong>K8s · {t.name}</strong>
                <span className="badge badge-free">K8s · {K8S_CATEGORY_META[t.category].label}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{t.subtitle}</div>
            </button>
          ))}

          {bitcoinMatches.map((l) => (
            <button
              key={`btc-${l.id}`}
              type="button"
              className="catalog-item"
              onClick={() => {
                onSelectBitcoin(l.id);
                onClose();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <strong>Bitcoin {l.title}</strong>
                <span className="badge badge-free">Bitcoin 課程</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{l.subtitle}</div>
            </button>
          ))}

          {labMatches.map((l) => (
            <button
              key={`lab-${l.id}`}
              type="button"
              className="catalog-item"
              onClick={() => {
                onSelectK8sLab(l.id);
                onClose();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <strong>K8s 實驗室 · {l.title}</strong>
                <span className="badge badge-free">互動沙盒</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{l.subtitle}</div>
            </button>
          ))}

          {protocolMatches.length === 0 &&
            k8sMatches.length === 0 &&
            bitcoinMatches.length === 0 &&
            labMatches.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                找不到符合「{query}」的課程。
              </div>
            )}
        </div>
      </div>
    </div>
  );
};
