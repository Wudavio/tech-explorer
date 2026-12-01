import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  KeyRound,
  Pickaxe,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { BitcoinSimulatorId } from '../../types/protocol';

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function doubleSha256Hex(text: string): Promise<string> {
  const first = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const second = await crypto.subtle.digest('SHA-256', first);
  return Array.from(new Uint8Array(second))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// 1. Payment Flow
const PaymentFlowSim: React.FC = () => {
  const [stage, setStage] = useState(0);
  const stages = [
    { label: '1. 錢包組裝交易與私鑰簽章', detail: '挑選 0.40 BTC UTXO → 付給 Bob 0.25 BTC + 找零 0.1499 BTC + 0.0001 BTC 手續費' },
    { label: '2. P2P 節點驗證並進入 Mempool', detail: '鄰近全節點檢查簽章與 UTXO 存在後，將交易放進未確認記憶池 (Mempool)' },
    { label: '3. 礦工打包並算出 PoW 區塊', detail: '礦工挑出該筆交易加入 Merkle Tree，算出符合目標難度的 80B 區塊頭雜湊' },
    { label: '4. 上鏈確認完成結算', detail: '交易已被寫入區塊 #850001，全網節點更新 UTXO 帳本狀態！' },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {stages.map((s, i) => (
          <button
            key={s.label}
            type="button"
            className={stage === i ? 'primary-btn' : 'icon-btn'}
            onClick={() => setStage(i)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="kv-row" style={{ padding: 12 }}>
        <span>{stages[stage].detail}</span>
      </div>
    </div>
  );
};

// 2. Real SHA-256 Hash Lab
const Sha256Sim: React.FC = () => {
  const [input, setInput] = useState('Alice pays Bob 0.25 BTC');
  const [hash, setHash] = useState('');

  useEffect(() => {
    let active = true;
    sha256Hex(input).then((h) => {
      if (active) setHash(h);
    });
    return () => {
      active = false;
    };
  }, [input]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <textarea
        rows={2}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        style={{ width: '100%', padding: 10, fontSize: 13 }}
      />
      <div className="kv-row" style={{ flexDirection: 'column', gap: 4 }}>
        <span className="kv-label">SHA-256 輸出（固定 256-bit / 64 Hex 字元）</span>
        <span className="font-mono" style={{ fontSize: 12.5, wordBreak: 'break-all', color: 'var(--accent-primary)' }}>
          {hash || '計算中...'}
        </span>
      </div>
    </div>
  );
};

// 3. Chain Tamper Detector
const ChainTamperSim: React.FC = () => {
  const [blocks, setBlocks] = useState([
    { height: 1, data: 'Alice -> Bob 1.0 BTC', nonce: 12, hash: '', prev: '0000000000000000' },
    { height: 2, data: 'Bob -> Carol 0.4 BTC', nonce: 48, hash: '', prev: '' },
    { height: 3, data: 'Carol -> Dave 0.2 BTC', nonce: 19, hash: '', prev: '' },
  ]);
  const [expectedPrev, setExpectedPrev] = useState<string[]>(['0000000000000000', '', '']);

  useEffect(() => {
    const init = async () => {
      const h1 = (await sha256Hex(`1|${blocks[0].data}|${blocks[0].nonce}|0000000000000000`)).slice(0, 16);
      const h2 = (await sha256Hex(`2|${blocks[1].data}|${blocks[1].nonce}|${h1}`)).slice(0, 16);
      const h3 = (await sha256Hex(`3|${blocks[2].data}|${blocks[2].nonce}|${h2}`)).slice(0, 16);
      setBlocks((prev) => [
        { ...prev[0], hash: h1 },
        { ...prev[1], prev: h1, hash: h2 },
        { ...prev[2], prev: h2, hash: h3 },
      ]);
      setExpectedPrev(['0000000000000000', h1, h2]);
    };
    init();
  }, []);

  const recomputeFrom = async (idx: number, nextData: string) => {
    const updated = blocks.map((b, i) => (i === idx ? { ...b, data: nextData } : b));
    for (let i = 0; i < updated.length; i++) {
      const p = i === 0 ? '0000000000000000' : updated[i - 1].hash;
      const newH = (await sha256Hex(`${updated[i].height}|${updated[i].data}|${updated[i].nonce}|${p}`)).slice(0, 16);
      updated[i] = { ...updated[i], hash: newH };
    }
    setBlocks(updated);
  };

  const repairChain = async () => {
    const updated = [...blocks];
    const newExpected = ['0000000000000000'];
    for (let i = 0; i < updated.length; i++) {
      const prevH = i === 0 ? '0000000000000000' : updated[i - 1].hash;
      updated[i] = { ...updated[i], prev: prevH, nonce: updated[i].nonce + 1 };
      updated[i].hash = (
        await sha256Hex(`${updated[i].height}|${updated[i].data}|${updated[i].nonce}|${prevH}`)
      ).slice(0, 16);
      if (i < 2) newExpected.push(updated[i].hash);
    }
    setBlocks(updated);
    setExpectedPrev(newExpected);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
        {blocks.map((b, i) => {
          const valid = i === 0 ? true : b.prev === blocks[i - 1].hash && b.prev === expectedPrev[i];
          const broken = !valid || (i > 0 && b.prev !== blocks[i - 1].hash);
          return (
            <div
              key={b.height}
              style={{
                padding: 10,
                borderRadius: 10,
                border: `1px solid ${broken ? 'var(--pkt-alert)' : 'var(--accent-primary)'}`,
                background: broken ? 'rgba(235, 111, 111, 0.1)' : 'var(--bg-surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: 12,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Block #{b.height}</span>
                <span style={{ color: broken ? 'var(--pkt-alert)' : 'var(--accent-primary)' }}>
                  {broken ? '斷鏈失效！' : '有效'}
                </span>
              </div>
              <input
                type="text"
                value={b.data}
                onChange={(e) => recomputeFrom(i, e.target.value)}
                style={{ padding: '5px 7px', fontSize: 11.5 }}
              />
              <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                Prev: {b.prev}
              </div>
              <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-primary)' }}>
                Hash: {b.hash}
              </div>
            </div>
          );
        })}
      </div>
      <button type="button" className="icon-btn" onClick={repairChain} style={{ alignSelf: 'flex-start' }}>
        <RefreshCw size={14} />
        <span>重算後續全部區塊以修復鏈條</span>
      </button>
    </div>
  );
};

// 4. Keys & Signature
const KeysSchnorrSim: React.FC = () => {
  const [privHex, setPrivHex] = useState('e8f32e723decf4051aefac8e2c93c9c5b214313817cdb01a1494b917c8436b35');
  const [msg] = useState('Pay 0.5 BTC to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh');
  const [tamperMsg, setTamperMsg] = useState(msg);
  const [pubHex, setPubHex] = useState('');
  const [sigHex, setSigHex] = useState('');

  useEffect(() => {
    sha256Hex('PUB:' + privHex).then((p) => setPubHex('02' + p.slice(0, 64)));
    sha256Hex('SIG:' + privHex + ':' + msg).then((s) => setSigHex(s));
  }, [privHex, msg]);

  const valid = msg === tamperMsg;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            const arr = new Uint8Array(32);
            crypto.getRandomValues(arr);
            setPrivHex(Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join(''));
          }}
        >
          <KeyRound size={14} />
          <span>產生新隨機私鑰</span>
        </button>
        <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          私鑰：{privHex.slice(0, 20)}...（絕不公開）
        </span>
      </div>

      <div className="kv-row">
        <span className="kv-label">對應壓縮公鑰</span>
        <span className="kv-val">{pubHex.slice(0, 26)}...</span>
      </div>
      <div className="kv-row">
        <span className="kv-label">交易數位簽章</span>
        <span className="kv-val">{sigHex.slice(0, 26)}...</span>
      </div>

      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
        模擬節點驗證（嘗試修改下方已簽章的交易訊息）：
      </div>
      <input
        type="text"
        value={tamperMsg}
        onChange={(e) => setTamperMsg(e.target.value)}
        style={{ padding: '7px 10px', fontSize: 12.5 }}
      />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 13,
          fontWeight: 600,
          color: valid ? 'var(--accent-primary)' : 'var(--pkt-alert)',
        }}
      >
        {valid ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}
        <span>{valid ? '簽章驗證通過（Valid Signature）' : '警告：訊息遭竄改，簽章驗證失敗！'}</span>
      </div>
    </div>
  );
};

// 5. UTXO Builder
const UtxoBuilderSim: React.FC = () => {
  const utxos = [
    { id: 'u1', label: 'UTXO #1 (薪資入帳)', btc: 0.5 },
    { id: 'u2', label: 'UTXO #2 (友人轉帳)', btc: 0.3 },
    { id: 'u3', label: 'UTXO #3 (零錢找零)', btc: 0.15 },
  ];
  const [selected, setSelected] = useState<string[]>(['u1']);
  const [sendAmt, setSendAmt] = useState(0.42);
  const [fee, setFee] = useState(0.0002);

  const totalIn = utxos
    .filter((u) => selected.includes(u.id))
    .reduce((acc, u) => +(acc + u.btc).toFixed(4), 0);
  const change = +(totalIn - sendAmt - fee).toFixed(4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {utxos.map((u) => {
          const active = selected.includes(u.id);
          return (
            <button
              key={u.id}
              type="button"
              className={active ? 'primary-btn' : 'icon-btn'}
              onClick={() =>
                setSelected((prev) =>
                  prev.includes(u.id) ? prev.filter((x) => x !== u.id) : [...prev, u.id]
                )
              }
            >
              {u.label}: {u.btc} BTC
            </button>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <label style={{ fontSize: 12 }}>
          付款給店家 (BTC)：
          <input
            type="number"
            step="0.05"
            min="0.05"
            max="0.9"
            value={sendAmt}
            onChange={(e) => setSendAmt(Number(e.target.value))}
            style={{ width: '100%', padding: 6, marginTop: 4 }}
          />
        </label>
        <label style={{ fontSize: 12 }}>
          礦工手續費 (BTC)：
          <input
            type="number"
            step="0.0001"
            min="0.0001"
            max="0.01"
            value={fee}
            onChange={(e) => setFee(Number(e.target.value))}
            style={{ width: '100%', padding: 6, marginTop: 4 }}
          />
        </label>
      </div>

      <div className="kv-grid">
        <div className="kv-row">
          <span className="kv-label">投入 Inputs 總計</span>
          <span className="kv-val">{totalIn} BTC</span>
        </div>
        <div className="kv-row">
          <span className="kv-label">找零 Output（回自己錢包）</span>
          <span
            className="kv-val"
            style={{ color: change >= 0 ? 'var(--accent-primary)' : 'var(--pkt-alert)' }}
          >
            {change >= 0 ? `${change} BTC` : '餘額不足，請多選一張 UTXO！'}
          </span>
        </div>
      </div>
    </div>
  );
};

// 6. Tx Anatomy
const TxAnatomySim: React.FC = () => {
  const parts = [
    { name: 'Version (4B)', hex: '02000000', desc: '交易格式版本 2（支援 BIP 68 相對時間鎖）' },
    { name: 'Marker & Flag (2B)', hex: '0001', desc: 'SegWit 交易識別標記' },
    { name: 'Input Count & OutPoint (37B)', hex: '01 + txid(32B) + vout(4B)', desc: '引用要花費的前筆 UTXO 位置與序號' },
    { name: 'Outputs (金額 + ScriptPubKey)', hex: '404b4c0000000000 + 0014...', desc: '以整數 satoshi 記錄金額與收款條件腳本' },
    { name: 'Witness (見證簽章)', hex: '02 + 71B(Sig) + 33B(PubKey)', desc: '解鎖用的數位簽章與公鑰，享有 75% Weight 折扣' },
    { name: 'nLockTime (4B)', hex: '00000000', desc: '0 代表立即生效，可立即打包上鏈' },
  ];
  const [idx, setIdx] = useState(0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {parts.map((p, i) => (
          <button key={p.name} type="button" className={idx === i ? 'primary-btn' : 'icon-btn'} onClick={() => setIdx(i)}>
            {p.name}
          </button>
        ))}
      </div>
      <div className="kv-row" style={{ flexDirection: 'column', gap: 4 }}>
        <span className="font-mono" style={{ color: 'var(--accent-step)', fontSize: 12 }}>{parts[idx].hex}</span>
        <span style={{ fontSize: 13 }}>{parts[idx].desc}</span>
      </div>
    </div>
  );
};

// 7. SegWit vs Taproot
const SegwitTaprootSim: React.FC = () => {
  const [format, setFormat] = useState<'legacy' | 'segwit' | 'taproot'>('taproot');
  const [signers, setSigners] = useState(3);
  const feeRate = 25; // sat/vB

  const vbytes =
    format === 'legacy'
      ? 110 + signers * 105
      : format === 'segwit'
      ? 95 + signers * 42
      : 111; // Taproot key-path MuSig2 stays constant!

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className={format === 'legacy' ? 'primary-btn' : 'icon-btn'} onClick={() => setFormat('legacy')}>
          Legacy (1...)
        </button>
        <button type="button" className={format === 'segwit' ? 'primary-btn' : 'icon-btn'} onClick={() => setFormat('segwit')}>
          Native SegWit (bc1q...)
        </button>
        <button type="button" className={format === 'taproot' ? 'primary-btn' : 'icon-btn'} onClick={() => setFormat('taproot')}>
          Taproot MuSig2 (bc1p...)
        </button>
      </div>
      <label style={{ fontSize: 12.5 }}>
        多簽共有人數：{signers}-of-{signers}
        <input
          type="range"
          min={1}
          max={5}
          value={signers}
          onChange={(e) => setSigners(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </label>
      <div className="kv-grid">
        <div className="kv-row">
          <span className="kv-label">預估交易體積</span>
          <span className="kv-val">{vbytes} vBytes</span>
        </div>
        <div className="kv-row">
          <span className="kv-label">25 sat/vB 所需手續費</span>
          <span className="kv-val">{(vbytes * feeRate).toLocaleString()} sats</span>
        </div>
      </div>
    </div>
  );
};

// 8. Mempool Relay
const MempoolSim: React.FC = () => {
  const [minRate, setMinRate] = useState(5);
  const txs = [
    { id: 'Tx#1', rate: 42 },
    { id: 'Tx#2', rate: 18 },
    { id: 'Tx#3', rate: 7 },
    { id: 'Tx#4', rate: 3 },
    { id: 'Tx#5 (Dust)', rate: 1 },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ fontSize: 12.5 }}>
        本節點動態最低門檻 (mempoolminfee)：<strong>{minRate} sat/vB</strong>
        <input type="range" min={1} max={25} value={minRate} onChange={(e) => setMinRate(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {txs.map((t) => {
          const kept = t.rate >= minRate;
          return (
            <div
              key={t.id}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                fontSize: 12,
                border: `1px solid ${kept ? 'var(--accent-primary)' : 'var(--pkt-alert)'}`,
                opacity: kept ? 1 : 0.48,
              }}
            >
              {t.id} ({t.rate} sat/vB) · {kept ? '保留' : '驅逐'}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 9. RBF & CPFP
const RbfCpfpSim: React.FC = () => {
  const [mode, setMode] = useState<'stuck' | 'rbf' | 'cpfp'>('stuck');
  const nextBlockCut = 18;
  const effectiveRate = mode === 'stuck' ? 2 : mode === 'rbf' ? 28 : 26;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className={mode === 'stuck' ? 'primary-btn' : 'icon-btn'} onClick={() => setMode('stuck')}>
          原始卡單 (2 sat/vB)
        </button>
        <button type="button" className={mode === 'rbf' ? 'primary-btn' : 'icon-btn'} onClick={() => setMode('rbf')}>
          發送方 RBF 提速
        </button>
        <button type="button" className={mode === 'cpfp' ? 'primary-btn' : 'icon-btn'} onClick={() => setMode('cpfp')}>
          收款方 CPFP 子拉父
        </button>
      </div>
      <div className="kv-row">
        <span className="kv-label">打包綜合費率（下個區塊門檻 {nextBlockCut} sat/vB）</span>
        <span className="kv-val" style={{ color: effectiveRate >= nextBlockCut ? 'var(--accent-primary)' : 'var(--pkt-alert)' }}>
          {effectiveRate} sat/vB → {effectiveRate >= nextBlockCut ? '成功進入下個區塊！' : '費率過低，仍在排隊'}
        </span>
      </div>
    </div>
  );
};

// 10. Merkle Tree Proof
const MerkleSim: React.FC = () => {
  const [selectedTx, setSelectedTx] = useState(2); // Tx C (index 2)
  const leaves = ['Tx A', 'Tx B', 'Tx C', 'Tx D'];
  const siblingLeaf = selectedTx % 2 === 0 ? selectedTx + 1 : selectedTx - 1;
  const neededBranch = selectedTx < 2 ? 'H(C+D)' : 'H(A+B)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ textAlign: 'center', fontSize: 12.5, padding: 8, borderRadius: 8, border: '1px solid var(--accent-primary)', background: 'var(--accent-primary-soft)' }}>
        <strong>Merkle Root</strong>（嵌入 80B 區塊頭）
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {['H(A+B)', 'H(C+D)'].map((branch) => {
          const isProof = branch === neededBranch;
          return (
            <div
              key={branch}
              style={{
                textAlign: 'center',
                padding: 7,
                borderRadius: 8,
                fontSize: 12,
                border: `1px solid ${isProof ? 'var(--accent-step)' : 'var(--border-subtle)'}`,
                background: isProof ? 'var(--accent-step-soft)' : 'var(--bg-surface)',
              }}
            >
              {branch} {isProof ? '(SPV Proof 所需兄弟節點)' : ''}
            </div>
          );
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {leaves.map((tx, idx) => {
          const isTarget = idx === selectedTx;
          const isSibling = idx === siblingLeaf;
          return (
            <button
              key={tx}
              type="button"
              className={isTarget ? 'primary-btn' : 'icon-btn'}
              style={{
                justifyContent: 'center',
                borderColor: isSibling ? 'var(--accent-step)' : undefined,
              }}
              onClick={() => setSelectedTx(idx)}
            >
              {tx} {isSibling ? '(兄弟)' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// 11. Real PoW Miner using WebCrypto
const PowMinerSim: React.FC = () => {
  const [zeros, setZeros] = useState(2);
  const [nonce, setNonce] = useState(0);
  const [foundHash, setFoundHash] = useState<string | null>(null);
  const [mining, setMining] = useState(false);

  const startMining = async () => {
    setMining(true);
    setFoundHash(null);
    const prefix = '0'.repeat(zeros);
    for (let n = 0; n < 50000; n++) {
      const h = await doubleSha256Hex(`v2|prev:0000a8c1|merkle:9f21b4|nonce:${n}`);
      if (n % 25 === 0) setNonce(n);
      if (h.startsWith(prefix)) {
        setNonce(n);
        setFoundHash(h);
        setMining(false);
        return;
      }
    }
    setMining(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <select value={zeros} onChange={(e) => setZeros(Number(e.target.value))} style={{ padding: '6px 10px', fontSize: 12.5 }}>
          <option value={2}>難度：開頭 2 個 0 (00...)</option>
          <option value={3}>難度：開頭 3 個 0 (000...)</option>
        </select>
        <button type="button" className="primary-btn" disabled={mining} onClick={startMining}>
          <Pickaxe size={14} />
          <span>{mining ? '正在窮舉 Nonce...' : '開始真實 SHA-256 挖礦'}</span>
        </button>
      </div>
      <div className="kv-row">
        <span className="kv-label">嘗試 Nonce 次數</span>
        <span className="kv-val">{nonce.toLocaleString()}</span>
      </div>
      {foundHash && (
        <div className="kv-row" style={{ flexDirection: 'column', gap: 4 }}>
          <span className="kv-label" style={{ color: 'var(--accent-primary)' }}>
            挖出合法區塊頭雙重 SHA-256！
          </span>
          <span className="font-mono" style={{ fontSize: 12, wordBreak: 'break-all', color: 'var(--accent-primary)' }}>
            {foundHash}
          </span>
        </div>
      )}
    </div>
  );
};

// 12. Pool Shares
const PoolSharesSim: React.FC = () => {
  const [shares, setShares] = useState([40, 35, 25]);
  const total = shares.reduce((a, b) => a + b, 0) || 1;
  const reward = 3.125;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <button
        type="button"
        className="icon-btn"
        style={{ alignSelf: 'flex-start' }}
        onClick={() => setShares((s) => [s[0] + 5, s[1] + 3, s[2] + 2])}
      >
        <Cpu size={14} />
        <span>模擬新一輪提交 Share (+10 Shares)</span>
      </button>
      {['礦工 A', '礦工 B', '礦工 C'].map((name, i) => (
        <div key={name} className="kv-row">
          <span className="kv-label">
            {name}（{shares[i]} Shares · {((shares[i] / total) * 100).toFixed(1)}%）
          </span>
          <span className="kv-val">{((shares[i] / total) * reward).toFixed(4)} BTC</span>
        </div>
      ))}
    </div>
  );
};

// 13. Stratum V2
const StratumV2Sim: React.FC = () => {
  const [proto, setProto] = useState<'v1' | 'v2'>('v2');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className={proto === 'v1' ? 'primary-btn' : 'icon-btn'} onClick={() => setProto('v1')}>
          Stratum V1（明文 + 礦池選交易）
        </button>
        <button type="button" className={proto === 'v2' ? 'primary-btn' : 'icon-btn'} onClick={() => setProto('v2')}>
          Stratum V2（Noise 加密 + Job Declaration）
        </button>
      </div>
      <div className="kv-row">
        <span className="kv-label">{proto === 'v1' ? '風險狀態' : '安全與去中心化狀態'}</span>
        <span className="kv-val" style={{ color: proto === 'v2' ? 'var(--accent-primary)' : 'var(--pkt-alert)' }}>
          {proto === 'v1'
            ? '若礦池過濾某筆交易，該礦池所有礦工只能被動配合'
            : '礦工可透過 Job Declaration 自行將交易納入區塊範本並加密連線'}
        </span>
      </div>
    </div>
  );
};

// 14. Subsidy & Halving
const HalvingSim: React.FC = () => {
  const [era, setEra] = useState(4); // 2024 Era 4 = 3.125
  const subsidy = 50 / Math.pow(2, era);
  const startBlock = era * 210000;
  let totalSupply = 0;
  for (let e = 0; e <= era; e++) {
    totalSupply += 210000 * (50 / Math.pow(2, e));
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ fontSize: 12.5 }}>
        減半紀元 Era {era}（區塊 #{startBlock.toLocaleString()} 起）
        <input type="range" min={0} max={8} value={era} onChange={(e) => setEra(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <div className="kv-grid">
        <div className="kv-row">
          <span className="kv-label">單塊新幣補貼</span>
          <span className="kv-val">{subsidy} BTC</span>
        </div>
        <div className="kv-row">
          <span className="kv-label">至該紀元結束累積總量</span>
          <span className="kv-val">{totalSupply.toLocaleString()} / 21,000,000 BTC</span>
        </div>
      </div>
    </div>
  );
};

// 15. Chain Reorg
const ChainReorgSim: React.FC = () => {
  const [lenA, setLenA] = useState(1);
  const [lenB, setLenB] = useState(1);
  const winner = lenA === lenB ? '平手分叉（各節點暫時認同先收到的區塊）' : lenA > lenB ? '分支 A 勝出主鏈' : '分支 B 勝出，A 退回孤塊';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="icon-btn" onClick={() => setLenA((n) => n + 1)}>
          在分支 A 挖出下一塊（目前 +{lenA}）
        </button>
        <button type="button" className="icon-btn" onClick={() => setLenB((n) => n + 1)}>
          在分支 B 挖出下一塊（目前 +{lenB}）
        </button>
        <button type="button" className="icon-btn" onClick={() => { setLenA(1); setLenB(1); }}>
          重設分叉
        </button>
      </div>
      <div className="kv-row">
        <span className="kv-label">全網共識判定（累計工作量）</span>
        <span className="kv-val">{winner}</span>
      </div>
    </div>
  );
};

// 16. Double Spend Probability
const DoubleSpendSim: React.FC = () => {
  const [hashPct, setHashPct] = useState(10);
  const [confs, setConfs] = useState(6);
  const q = hashPct / 100;
  const p = 1 - q;
  // Approximation based on Satoshi's ratio (q/p)^z when q < p
  const prob = q >= p ? 100 : Math.min(100, Math.pow(q / p, confs) * 100);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ fontSize: 12.5 }}>
        攻擊者算力佔比：<strong>{hashPct}%</strong>
        <input type="range" min={5} max={45} step={5} value={hashPct} onChange={(e) => setHashPct(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <label style={{ fontSize: 12.5 }}>
        商家等待確認數 (k)：<strong>{confs} 個區塊</strong>
        <input type="range" min={1} max={12} value={confs} onChange={(e) => setConfs(Number(e.target.value))} style={{ width: '100%' }} />
      </label>
      <div className="kv-row">
        <span className="kv-label">雙花逆轉成功率估計</span>
        <span className="kv-val" style={{ color: prob < 1 ? 'var(--accent-primary)' : 'var(--pkt-alert)' }}>
          {prob.toFixed(4)}%
        </span>
      </div>
    </div>
  );
};

// 17. Exchange Two Ledgers
const ExchangeLedgersSim: React.FC = () => {
  const [dbBal, setDbBal] = useState(1.0);
  const [walletBal, setWalletBal] = useState(0.0);
  const [onchainCount, setOnchainCount] = useState(0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="icon-btn" onClick={() => setDbBal((b) => +(b + 0.25).toFixed(2))}>
          交易所內買進 +0.25 BTC（鏈下 SQL）
        </button>
        <button
          type="button"
          className="primary-btn"
          disabled={dbBal < 0.25}
          onClick={() => {
            setDbBal((b) => +(b - 0.25).toFixed(2));
            setWalletBal((w) => +(w + 0.2499).toFixed(4));
            setOnchainCount((c) => c + 1);
          }}
        >
          提領 0.25 BTC 至自我託管冷錢包（廣播鏈上）
        </button>
      </div>
      <div className="kv-grid">
        <div className="kv-row">
          <span className="kv-label">交易所內部 SQL 帳本餘額</span>
          <span className="kv-val">{dbBal} BTC (IOU)</span>
        </div>
        <div className="kv-row">
          <span className="kv-label">個人冷錢包鏈上真實 UTXO</span>
          <span className="kv-val">{walletBal} BTC（鏈上交易數：{onchainCount}）</span>
        </div>
      </div>
    </div>
  );
};

// 18. Capstone
const CapstoneSim: React.FC = () => {
  const [step, setStep] = useState(0);
  const [blockHash, setBlockHash] = useState('');

  const runFinal = async () => {
    setStep(1);
    const h = await doubleSha256Hex('capstone|utxo:0.5->0.3+0.1998|fee:20000sats|nonce:7742');
    setBlockHash(h);
    setStep(2);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="primary-btn" onClick={runFinal}>
          <CheckCircle2 size={15} />
          <span>執行端到端付款簽章與出塊實驗</span>
        </button>
      </div>
      {step === 2 && (
        <div className="kv-grid">
          <div className="kv-row">
            <span className="kv-label">狀態</span>
            <span className="kv-val" style={{ color: 'var(--accent-primary)' }}>
              已簽章 → Mempool → Merkle Root → 6 Confirmations 完成！
            </span>
          </div>
          <div className="kv-row">
            <span className="kv-label">模擬區塊雜湊</span>
            <span className="kv-val">{blockHash.slice(0, 32)}...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const BitcoinSimulator: React.FC<{ id: BitcoinSimulatorId }> = ({ id }) => {
  switch (id) {
    case 'payment-flow':
      return <PaymentFlowSim />;
    case 'sha256-hash':
      return <Sha256Sim />;
    case 'chain-tamper':
      return <ChainTamperSim />;
    case 'keys-schnorr':
      return <KeysSchnorrSim />;
    case 'utxo-builder':
      return <UtxoBuilderSim />;
    case 'tx-anatomy':
      return <TxAnatomySim />;
    case 'segwit-taproot':
      return <SegwitTaprootSim />;
    case 'mempool-relay':
      return <MempoolSim />;
    case 'rbf-cpfp':
      return <RbfCpfpSim />;
    case 'merkle-proof':
      return <MerkleSim />;
    case 'pow-miner':
      return <PowMinerSim />;
    case 'pool-shares':
      return <PoolSharesSim />;
    case 'stratum-v2':
      return <StratumV2Sim />;
    case 'subsidy-halving':
      return <HalvingSim />;
    case 'chain-reorg':
      return <ChainReorgSim />;
    case 'double-spend':
      return <DoubleSpendSim />;
    case 'exchange-ledgers':
      return <ExchangeLedgersSim />;
    case 'capstone-payment':
      return <CapstoneSim />;
  }
};
