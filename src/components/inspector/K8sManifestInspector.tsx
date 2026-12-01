import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Terminal } from 'lucide-react';
import type {
  K8sStepMessage,
  K8sTopologyNode,
  K8sYamlField,
  K8sYamlSection,
} from '../../types/k8s';
import { k8sColorVar } from '../topology/K8sTopologyCanvas';

interface Props {
  messages: K8sStepMessage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  nodes: K8sTopologyNode[];
}

export const K8sManifestInspector: React.FC<Props> = ({
  messages,
  selectedId,
  onSelect,
  nodes,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selSection, setSelSection] = useState<K8sYamlSection | null>(null);
  const [selField, setSelField] = useState<K8sYamlField | null>(null);
  const [copiedYaml, setCopiedYaml] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const active = useMemo(
    () => messages.find((m) => m.id === selectedId) ?? messages[0] ?? null,
    [messages, selectedId]
  );

  useEffect(() => {
    setSelSection(null);
    setSelField(null);
  }, [active?.id]);

  if (!active) return null;

  const nodeLabel = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;
  const yamlLines = active.yaml.split('\n');

  const copyText = async (text: string, which: 'yaml' | 'cmd') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'yaml') {
        setCopiedYaml(true);
        setTimeout(() => setCopiedYaml(false), 1500);
      } else {
        setCopiedCmd(true);
        setTimeout(() => setCopiedCmd(false), 1500);
      }
    } catch {
      // ignore
    }
  };

  return (
    <section className="inspector-section">
      {/* Message Strip */}
      <div className="card" style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>控制平面 / 流量互動事件</span>
            <span className="badge badge-osi">{messages.length} 筆</span>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            點選事件可查看 API Endpoint、YAML Manifest 與實戰 kubectl 指令
          </span>
        </div>

        <div className="packet-strip">
          {messages.map((m) => {
            const isSel = m.id === active.id;
            return (
              <button
                key={m.id}
                type="button"
                className={`packet-chip ${isSel ? 'active' : ''}`}
                onClick={() => onSelect(m.id)}
              >
                <span className="color-dot" style={{ background: k8sColorVar(m.color) }} />
                <div style={{ minWidth: 0 }}>
                  <div className="font-mono" style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 230 }}>
                    {m.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {m.timestamp} · {nodeLabel(m.fromNode)} → {nodeLabel(m.toNode)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Manifest & API Inspector */}
      <div className="card" style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>API 與 YAML Manifest 檢查器</span>
              <span className="badge badge-free font-mono">{active.apiEndpoint}</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {active.summary}
            </div>
          </div>

          <button type="button" className="icon-btn" onClick={() => copyText(active.yaml, 'yaml')}>
            {copiedYaml ? <Check size={14} /> : <Copy size={14} />}
            <span>{copiedYaml ? '已複製 YAML' : '複製 YAML'}</span>
          </button>
        </div>

        {/* kubectl command bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '8px 12px',
            borderRadius: 9,
            background: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <Terminal size={14} color="var(--accent-primary)" />
            <code className="font-mono" style={{ fontSize: 12, color: 'var(--accent-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              $ {active.kubectlCmd}
            </code>
          </div>
          <button type="button" className="icon-btn" style={{ height: 28 }} onClick={() => copyText(active.kubectlCmd, 'cmd')}>
            {copiedCmd ? <Check size={12} /> : <Copy size={12} />}
            <span style={{ fontSize: 11.5 }}>{copiedCmd ? '已複製' : '複製指令'}</span>
          </button>
        </div>

        <div className="inspector-split">
          {/* Structured Section / Field Tree */}
          <div>
            {active.sections.map((sec) => {
              const isExp = expanded[sec.id] ?? true;
              const secSelected = selSection?.id === sec.id && !selField;
              return (
                <div key={sec.id} className="layer-card">
                  <button
                    type="button"
                    className={`layer-header ${secSelected ? 'selected' : ''}`}
                    onClick={() => {
                      setSelSection(sec);
                      setSelField(null);
                      setExpanded((p) => ({ ...p, [sec.id]: !isExp }));
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      {isExp ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                      <span>{sec.name}</span>
                      <span style={{ fontWeight: 400, fontSize: 12, color: 'var(--text-secondary)' }}>
                        {sec.summary}
                      </span>
                    </span>
                    <span className="badge badge-osi">
                      L{sec.lineStart}–{sec.lineEnd}
                    </span>
                  </button>

                  {isExp &&
                    sec.fields.map((f, idx) => {
                      const fActive = selField?.name === f.name && selField?.lineStart === f.lineStart;
                      return (
                        <button
                          key={`${sec.id}-${idx}`}
                          type="button"
                          className={`field-row ${fActive ? 'selected' : ''}`}
                          onClick={() => {
                            setSelSection(sec);
                            setSelField(f);
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{f.name}</div>
                            {f.description && (
                              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.description}</div>
                            )}
                          </div>
                          <div className="font-mono" style={{ color: 'var(--accent-primary)', textAlign: 'right', wordBreak: 'break-all' }}>
                            {f.value}
                          </div>
                        </button>
                      );
                    })}
                </div>
              );
            })}
          </div>

          {/* Line-Numbered YAML Viewer */}
          <div className="yaml-viewer">
            {yamlLines.map((line, i) => {
              const ln = i + 1;
              const inField = selField && ln >= selField.lineStart && ln <= selField.lineEnd;
              const inSec = selSection && ln >= selSection.lineStart && ln <= selSection.lineEnd;
              return (
                <div
                  key={ln}
                  className={`yaml-line ${inField ? 'field-hl' : inSec ? 'layer-hl' : ''}`}
                  onClick={() => {
                    for (const sec of active.sections) {
                      if (ln >= sec.lineStart && ln <= sec.lineEnd) {
                        setSelSection(sec);
                        const f = sec.fields.find((x) => ln >= x.lineStart && ln <= x.lineEnd);
                        setSelField(f ?? null);
                        break;
                      }
                    }
                  }}
                >
                  <span className="yaml-ln">{ln}</span>
                  <span>{line}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
