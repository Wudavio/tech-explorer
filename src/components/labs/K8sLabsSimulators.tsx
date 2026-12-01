import React, { useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { K8sLabId } from '../../types/k8s';

// 1. Deployment Rollout
const DeploymentRolloutSim: React.FC = () => {
  const [v1, setV1] = useState(3);
  const [v2, setV2] = useState(0);
  const [brokenV2, setBrokenV2] = useState(false);

  const stepRollout = () => {
    if (brokenV2) {
      setV2(1); // capped by readiness fail
      return;
    }
    if (v2 < 3) {
      setV2((n) => Math.min(3, n + 1));
      setV1((n) => Math.max(0, n - 1));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="primary-btn" onClick={stepRollout}>
          推進升級步驟 (maxUnavailable: 0)
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            setBrokenV2((b) => !b);
          }}
        >
          {brokenV2 ? '目前：v2 映像損壞 (點此修復)' : '模擬 v2 Readiness 失敗'}
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            setBrokenV2(false);
            setV1(3);
            setV2(0);
          }}
        >
          <RefreshCw size={14} />
          <span>一鍵回滾至 v1 (Rollout Undo)</span>
        </button>
      </div>
      <div className="kv-grid">
        <div className="kv-row">
          <span className="kv-label">ReplicaSet v1（穩定版）</span>
          <span className="kv-val">{v1} Ready Pods</span>
        </div>
        <div className="kv-row">
          <span className="kv-label">ReplicaSet v2（新版）</span>
          <span className="kv-val" style={{ color: brokenV2 && v2 > 0 ? 'var(--msg-alert)' : 'var(--accent-primary)' }}>
            {brokenV2 && v2 > 0 ? `${v2} CrashLoop (升級自動暫停，v1 持續服務！)` : `${v2} Ready Pods`}
          </span>
        </div>
      </div>
    </div>
  );
};

// 2. Scheduler Scoring
const SchedulerScoringSim: React.FC = () => {
  const [cpuReq, setCpuReq] = useState(1000); // millicores
  const [hasToleration, setHasToleration] = useState(false);

  const nodes = [
    { name: 'node-a (一般)', freeCpu: 800, tainted: false },
    { name: 'node-b (一般)', freeCpu: 2200, tainted: false },
    { name: 'node-gpu (Tainted)', freeCpu: 3500, tainted: true },
  ];

  const results = nodes.map((n) => {
    const passCpu = n.freeCpu >= cpuReq;
    const passTaint = !n.tainted || hasToleration;
    const pass = passCpu && passTaint;
    const score = pass ? Math.round(((n.freeCpu - cpuReq) / 4000) * 100) : 0;
    const reason = !passCpu ? 'Insufficient CPU' : !passTaint ? 'Untolerated Taint' : `Pass · Score ${score}`;
    return { ...n, pass, score, reason };
  });

  const winner = [...results].filter((r) => r.pass).sort((a, b) => b.score - a.score)[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label style={{ fontSize: 12.5 }}>
        Pod CPU Request：<strong>{cpuReq}m</strong>
        <input type="range" min={500} max={3000} step={250} value={cpuReq} onChange={(e) => setCpuReq(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
        <input type="checkbox" checked={hasToleration} onChange={(e) => setHasToleration(e.target.checked)} />
        <span>Pod 加上 Toleration (gpu=true:NoSchedule)</span>
      </label>
      <div className="kv-grid">
        {results.map((r) => (
          <div key={r.name} className="kv-row">
            <span className="kv-label">{r.name} (剩餘 {r.freeCpu}m)</span>
            <span className="kv-val" style={{ color: winner?.name === r.name ? 'var(--accent-primary)' : r.pass ? 'var(--text-primary)' : 'var(--msg-alert)' }}>
              {winner?.name === r.name ? `★ 勝出選中 (${r.score} 分)` : r.reason}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// 3. Probes & Endpoints
const ProbesEndpointsSim: React.FC = () => {
  const [readinessOk, setReadinessOk] = useState(true);
  const [restarts, setRestarts] = useState(0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="icon-btn" onClick={() => setReadinessOk((v) => !v)}>
          {readinessOk ? '觸發 Readiness 失敗 (模擬預熱/過載)' : '恢復 Readiness 通過'}
        </button>
        <button type="button" className="primary-btn" onClick={() => setRestarts((r) => r + 1)}>
          觸發 Liveness 失敗 (kubelet 重啟容器)
        </button>
      </div>
      <div className="kv-grid">
        <div className="kv-row">
          <span className="kv-label">Service EndpointSlice 狀態</span>
          <span className="kv-val" style={{ color: readinessOk ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>
            {readinessOk ? 'Ready=True（持續接收外部流量）' : '已從 Endpoints 摘除（停止分派流量，但未重啟容器）'}
          </span>
        </div>
        <div className="kv-row">
          <span className="kv-label">容器重啟次數 (restartCount)</span>
          <span className="kv-val">{restarts} 次</span>
        </div>
      </div>
    </div>
  );
};

// 4. HPA
const HpaAutoscaleSim: React.FC = () => {
  const [currentCpu, setCurrentCpu] = useState(85);
  const [targetCpu, setTargetCpu] = useState(50);
  const curReplicas = 2;
  const desired = Math.min(10, Math.max(1, Math.ceil(curReplicas * (currentCpu / targetCpu))));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label style={{ fontSize: 12.5 }}>
        目前平均 CPU 利用率：<strong>{currentCpu}%</strong>
        <input type="range" min={10} max={200} step={5} value={currentCpu} onChange={(e) => setCurrentCpu(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <label style={{ fontSize: 12.5 }}>
        HPA 目標平均值：<strong>{targetCpu}%</strong>
        <input type="range" min={20} max={90} step={5} value={targetCpu} onChange={(e) => setTargetCpu(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <div className="kv-row">
        <span className="kv-label">公式計算：ceil({curReplicas} × {currentCpu} / {targetCpu})</span>
        <span className="kv-val" style={{ color: 'var(--accent-primary)' }}>期望擴縮至 {desired} 個 Pods (上限 10)</span>
      </div>
    </div>
  );
};

// 5. NetworkPolicy
const NetpolSim: React.FC = () => {
  const [defaultDeny, setDefaultDeny] = useState(true);
  const [allowFrontend, setAllowFrontend] = useState(true);
  const [allowPort5432, setAllowPort5432] = useState(true);

  const canFrontend5432 = !defaultDeny || (allowFrontend && allowPort5432);
  const canFrontend8080 = !defaultDeny;
  const canUnknown5432 = !defaultDeny;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ display: 'flex', gap: 8, fontSize: 13 }}>
        <input type="checkbox" checked={defaultDeny} onChange={(e) => setDefaultDeny(e.target.checked)} />
        <span>套用 Default-Deny-Ingress (先鎖死全部入向流量)</span>
      </label>
      <label style={{ display: 'flex', gap: 8, fontSize: 13 }}>
        <input type="checkbox" checked={allowFrontend} onChange={(e) => setAllowFrontend(e.target.checked)} />
        <span>白名單允許來源標籤：role=frontend</span>
      </label>
      <label style={{ display: 'flex', gap: 8, fontSize: 13 }}>
        <input type="checkbox" checked={allowPort5432} onChange={(e) => setAllowPort5432(e.target.checked)} />
        <span>白名單允許目標埠口：TCP 5432</span>
      </label>
      <div className="kv-grid">
        <div className="kv-row">
          <span className="kv-label">Frontend Pod → DB:5432</span>
          <span className="kv-val" style={{ color: canFrontend5432 ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>{canFrontend5432 ? '放行 ALLOW' : '阻擋 DROP'}</span>
        </div>
        <div className="kv-row">
          <span className="kv-label">Frontend Pod → DB:8080 (未授權埠)</span>
          <span className="kv-val" style={{ color: canFrontend8080 ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>{canFrontend8080 ? '放行 ALLOW' : '阻擋 DROP'}</span>
        </div>
        <div className="kv-row">
          <span className="kv-label">其他空間未知 Pod → DB:5432</span>
          <span className="kv-val" style={{ color: canUnknown5432 ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>{canUnknown5432 ? '放行 ALLOW' : '阻擋 DROP'}</span>
        </div>
      </div>
    </div>
  );
};

// 6. RBAC
const RbacSim: React.FC = () => {
  const [verbs, setVerbs] = useState<string[]>(['get', 'list']);
  const [resource, setResource] = useState<'pods' | 'secrets' | 'deployments'>('pods');

  const toggleVerb = (v: string) =>
    setVerbs((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));

  const checks = [
    { cmd: 'kubectl auth can-i get pods -n prod', ok: resource === 'pods' && verbs.includes('get') },
    { cmd: 'kubectl auth can-i delete pods -n prod', ok: resource === 'pods' && verbs.includes('delete') },
    { cmd: 'kubectl auth can-i get secrets -n prod', ok: resource === 'secrets' && verbs.includes('get') },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 12.5 }}>Role 資源：</span>
        {(['pods', 'deployments', 'secrets'] as const).map((r) => (
          <button key={r} type="button" className={resource === r ? 'primary-btn' : 'icon-btn'} onClick={() => setResource(r)}>
            {r}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 12.5 }}>允許 Verbs：</span>
        {['get', 'list', 'create', 'delete'].map((v) => (
          <button key={v} type="button" className={verbs.includes(v) ? 'primary-btn' : 'icon-btn'} onClick={() => toggleVerb(v)}>
            {v}
          </button>
        ))}
      </div>
      <div className="kv-grid">
        {checks.map((c) => (
          <div key={c.cmd} className="kv-row">
            <span className="kv-label font-mono">{c.cmd}</span>
            <span className="kv-val" style={{ color: c.ok ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>
              {c.ok ? 'yes' : 'no (403 Forbidden)'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// 7. QoS & OOM
const QosOomSim: React.FC = () => {
  const [pressure, setPressure] = useState(false);
  const pods = [
    { name: 'db-primary', qos: 'Guaranteed (req=lim=1Gi)', order: 3 },
    { name: 'api-server', qos: 'Burstable (req=256Mi, lim=1Gi)', order: 2 },
    { name: 'batch-tmp', qos: 'BestEffort (未設 req/lim)', order: 1 },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button type="button" className="primary-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setPressure((p) => !p)}>
        {pressure ? '解除記憶體壓力' : '模擬節點記憶體耗盡 (Node OOM Pressure)'}
      </button>
      <div className="kv-grid">
        {pods.map((p) => (
          <div key={p.name} className="kv-row">
            <span className="kv-label">{p.name} · {p.qos}</span>
            <span className="kv-val" style={{ color: pressure && p.order === 1 ? 'var(--msg-alert)' : 'var(--accent-primary)' }}>
              {pressure ? (p.order === 1 ? '第 1 個遭 OOMKilled 驅逐！' : p.order === 2 ? '第 2 順位面臨風險' : '最高優先保護存活') : '正常運行'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// 8. etcd Quorum
const EtcdQuorumSim: React.FC = () => {
  const [total, setTotal] = useState<3 | 4 | 5>(3);
  const [down, setDown] = useState(0);
  const alive = total - down;
  const quorum = Math.floor(total / 2) + 1;
  const writable = alive >= quorum;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {([3, 4, 5] as const).map((n) => (
          <button key={n} type="button" className={total === n ? 'primary-btn' : 'icon-btn'} onClick={() => { setTotal(n); setDown(0); }}>
            {n} 節點 etcd
          </button>
        ))}
      </div>
      <label style={{ fontSize: 12.5 }}>
        模擬離線節點數：<strong>{down} 台</strong>
        <input type="range" min={0} max={total} value={down} onChange={(e) => setDown(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <div className="kv-row">
        <span className="kv-label">存活 {alive}/{total}（需 Quorum ≥ {quorum}）</span>
        <span className="kv-val" style={{ color: writable ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>
          {writable ? '可正常寫入 (Quorum 達成)' : '失去 Quorum！叢集唯讀鎖定防腦裂'}
        </span>
      </div>
    </div>
  );
};

// 9. Ingress Canary
const IngressCanarySim: React.FC = () => {
  const [v2Weight, setV2Weight] = useState(10);
  const [hits, setHits] = useState<{ v1: number; v2: number } | null>(null);

  const simulate = () => {
    let c1 = 0;
    let c2 = 0;
    for (let i = 0; i < 100; i++) {
      if (Math.random() * 100 < v2Weight) c2++;
      else c1++;
    }
    setHits({ v1: c1, v2: c2 });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label style={{ fontSize: 12.5 }}>
        Canary 新版 (v2) 權重：<strong>{v2Weight}%</strong>（v1 為 {100 - v2Weight}%）
        <input type="range" min={0} max={100} step={5} value={v2Weight} onChange={(e) => setV2Weight(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <button type="button" className="primary-btn" style={{ alignSelf: 'flex-start' }} onClick={simulate}>
        發送 100 筆模擬線上請求
      </button>
      {hits && (
        <div className="kv-row">
          <span className="kv-label">實測分流結果</span>
          <span className="kv-val">v1 命中 {hits.v1} 筆 · v2 命中 {hits.v2} 筆</span>
        </div>
      )}
    </div>
  );
};

// 10. Troubleshooting Clinic
const TroubleshootClinicSim: React.FC = () => {
  const cases = [
    {
      title: '案例 A：Pod 狀態永遠卡在 Pending',
      symptom: 'kubectl get pod 顯示 Pending，且執行 kubectl logs 沒有任何輸出。',
      options: ['執行 kubectl describe pod 檢查 Events', '執行 kubectl exec 進去改環境變數'],
      answer: 0,
      explain: 'Pending 代表尚未排程成功，容器還沒啟動，所有線索都在 describe Events（例如資源不足或 Taint 未容忍）。',
    },
    {
      title: '案例 B：Pod 顯示 CrashLoopBackOff (Exit Code 137)',
      symptom: '容器剛啟動幾秒就崩潰重啟。',
      options: ['改用 NodePort Service', '執行 kubectl logs --previous 看遺言並調高 memory limits'],
      answer: 1,
      explain: 'Exit 137 代表 OOMKilled 記憶體超限遭核心強制終止。',
    },
    {
      title: '案例 C：Pod Running 但 Service 連線被拒絕',
      symptom: 'curl http://order-svc:80 回傳 Connection Refused。',
      options: ['執行 kubectl get endpoints order-svc 確認是否為 <none>', '重灌 etcd'],
      answer: 0,
      explain: 'Endpoints 為空通常是 Service selector 拼錯或 ReadinessProbe 失敗。',
    },
  ];
  const [cIdx, setCIdx] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const cur = cases[cIdx];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {cases.map((c, idx) => (
          <button key={c.title} type="button" className={cIdx === idx ? 'primary-btn' : 'icon-btn'} onClick={() => { setCIdx(idx); setPick(null); }}>
            案例 {idx + 1}
          </button>
        ))}
      </div>
      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{cur.title}</div>
      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>現象：{cur.symptom}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {cur.options.map((opt, idx) => (
          <button
            key={opt}
            type="button"
            className="icon-btn"
            style={{
              justifyContent: 'flex-start',
              height: 'auto',
              padding: '8px 12px',
              borderColor: pick === idx ? (idx === cur.answer ? 'var(--accent-primary)' : 'var(--msg-alert)') : undefined,
            }}
            onClick={() => setPick(idx)}
          >
            {opt}
          </button>
        ))}
      </div>
      {pick !== null && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: pick === cur.answer ? 'var(--accent-primary)' : 'var(--msg-alert)' }}>
          {pick === cur.answer ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}
          <span>{cur.explain}</span>
        </div>
      )}
    </div>
  );
};

export const K8sLabSimulator: React.FC<{ labId: K8sLabId }> = ({ labId }) => {
  switch (labId) {
    case 'deployment-rollout':
      return <DeploymentRolloutSim />;
    case 'scheduler-scoring':
      return <SchedulerScoringSim />;
    case 'probes-endpoints':
      return <ProbesEndpointsSim />;
    case 'hpa-autoscale':
      return <HpaAutoscaleSim />;
    case 'netpol-firewall':
      return <NetpolSim />;
    case 'rbac-cani':
      return <RbacSim />;
    case 'qos-oom':
      return <QosOomSim />;
    case 'etcd-quorum':
      return <EtcdQuorumSim />;
    case 'ingress-canary':
      return <IngressCanarySim />;
    case 'troubleshoot-clinic':
      return <TroubleshootClinicSim />;
  }
};
