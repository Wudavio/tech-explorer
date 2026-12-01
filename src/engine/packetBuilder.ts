import type {
  BuiltPacket,
  PacketField,
  PacketLayer,
  StepPacketSpec,
} from '../types/protocol';

const encoder = new TextEncoder();

class ByteCursor {
  public bytes: number[] = [];

  get offset(): number {
    return this.bytes.length;
  }

  pushByte(b: number): void {
    this.bytes.push(b & 0xff);
  }

  pushUint16(val: number): void {
    this.bytes.push((val >> 8) & 0xff, val & 0xff);
  }

  pushUint32(val: number): void {
    this.bytes.push(
      (val >>> 24) & 0xff,
      (val >>> 16) & 0xff,
      (val >>> 8) & 0xff,
      val & 0xff
    );
  }

  pushBytes(arr: number[] | Uint8Array): void {
    for (let i = 0; i < arr.length; i++) {
      this.bytes.push(arr[i] & 0xff);
    }
  }

  pushAscii(str: string): number {
    const encoded = encoder.encode(str);
    this.pushBytes(encoded);
    return encoded.length;
  }

  setUint16At(pos: number, val: number): void {
    if (pos + 1 < this.bytes.length) {
      this.bytes[pos] = (val >> 8) & 0xff;
      this.bytes[pos + 1] = val & 0xff;
    }
  }
}

function parseMac(mac: string): number[] {
  const parts = mac.split(/[:-]/).map((p) => parseInt(p, 16));
  if (parts.length === 6 && parts.every((n) => !Number.isNaN(n))) {
    return parts;
  }
  return [0x00, 0x1a, 0x2b, 0x3c, 0x4d, 0x5e];
}

function parseIpv4(ip: string): number[] {
  const parts = ip.split('.').map((p) => parseInt(p, 10));
  if (parts.length === 4 && parts.every((n) => !Number.isNaN(n) && n >= 0 && n <= 255)) {
    return parts;
  }
  return [192, 168, 1, 10];
}

function parseIpv6(ip: string): number[] {
  const clean = ip.split('%')[0];
  const halves = clean.split('::');
  const parsePart = (part: string) =>
    part
      ? part
          .split(':')
          .filter(Boolean)
          .map((h) => parseInt(h, 16) || 0)
      : [];
  const left = parsePart(halves[0] || '');
  const right = halves.length > 1 ? parsePart(halves[1] || '') : [];
  const missing = Math.max(0, 8 - left.length - right.length);
  const groups = [...left, ...new Array(missing).fill(0), ...right].slice(0, 8);
  while (groups.length < 8) groups.push(0);
  const out: number[] = [];
  for (const g of groups) {
    out.push((g >> 8) & 0xff, g & 0xff);
  }
  return out;
}

function parseHexBytes(hexStr: string, targetLen: number): number[] {
  const clean = hexStr.replace(/[^0-9a-fA-F]/g, '');
  const out: number[] = [];
  for (let i = 0; i + 1 < clean.length && out.length < targetLen; i += 2) {
    out.push(parseInt(clean.slice(i, i + 2), 16));
  }
  while (out.length < targetLen) {
    out.push((out.length * 37 + 0x5a) & 0xff);
  }
  return out;
}

function computeIpv4Checksum(headerBytes: number[]): number {
  let sum = 0;
  for (let i = 0; i < headerBytes.length; i += 2) {
    const word = ((headerBytes[i] ?? 0) << 8) + (headerBytes[i + 1] ?? 0);
    sum += word;
  }
  while (sum > 0xffff) {
    sum = (sum & 0xffff) + (sum >>> 16);
  }
  return (~sum) & 0xffff;
}

function encodeDnsName(name: string): number[] {
  const labels = name.replace(/\.$/, '').split('.').filter(Boolean);
  const out: number[] = [];
  for (const label of labels) {
    const b = encoder.encode(label);
    out.push(b.length & 0x3f);
    for (let i = 0; i < b.length; i++) out.push(b[i]);
  }
  out.push(0x00);
  return out;
}

function recordField(
  cursor: ByteCursor,
  fields: PacketField[],
  name: string,
  value: string,
  description: string | undefined,
  writer: () => void
): void {
  const start = cursor.offset;
  writer();
  const len = cursor.offset - start;
  fields.push({
    name,
    value,
    description,
    byteOffset: start,
    byteLength: len,
  });
}

function etherTypeName(et: number): string {
  switch (et) {
    case 0x0800:
      return '0x0800 (IPv4)';
    case 0x86dd:
      return '0x86DD (IPv6)';
    case 0x0806:
      return '0x0806 (ARP)';
    case 0x8863:
      return '0x8863 (PPPoE Discovery)';
    case 0x8864:
      return '0x8864 (PPPoE Session)';
    case 0x888e:
      return '0x888E (802.1X EAPOL)';
    default:
      return `0x${et.toString(16).padStart(4, '0').toUpperCase()}`;
  }
}

export function buildPacket(spec: StepPacketSpec): BuiltPacket {
  const cursor = new ByteCursor();
  const layers: PacketLayer[] = [];

  // Track offset positions that need backpatching after upper layers are built
  let ipv4TotalLenPos: number | null = null;
  let ipv4StartOffset: number | null = null;
  let ipv4ChecksumPos: number | null = null;
  let ipv6PayloadLenPos: number | null = null;
  let ipv6PayloadStart: number | null = null;
  let udpLenPos: number | null = null;
  let udpStartOffset: number | null = null;
  let bgpLenPos: number | null = null;
  let bgpStartOffset: number | null = null;
  let pppoeLenPos: number | null = null;
  let pppoePayloadStart: number | null = null;
  let tlsRecordLenPos: number | null = null;
  let tlsPayloadStart: number | null = null;

  // ---------- L2 ----------
  if (spec.l2) {
    const l2Start = cursor.offset;
    const fields: PacketField[] = [];
    if (spec.l2.kind === 'ethernet') {
      const dst = spec.l2.spec.dstMac ?? '00:50:56:c0:00:08';
      const src = spec.l2.spec.srcMac ?? '3c:22:fb:9a:10:44';
      const et = spec.l2.spec.etherType ?? (spec.l3?.kind === 'ipv6' ? 0x86dd : spec.l3?.kind === 'arp' ? 0x0806 : 0x0800);
      recordField(cursor, fields, 'Destination MAC', dst, '目的端乙太網路硬體位址', () => {
        cursor.pushBytes(parseMac(dst));
      });
      recordField(cursor, fields, 'Source MAC', src, '來源端乙太網路硬體位址', () => {
        cursor.pushBytes(parseMac(src));
      });
      recordField(cursor, fields, 'EtherType', etherTypeName(et), '上層封裝協定類型', () => {
        cursor.pushUint16(et);
      });
      layers.push({
        id: 'l2',
        name: 'Ethernet II',
        summary: `${src} → ${dst} (${etherTypeName(et)})`,
        byteOffset: l2Start,
        byteLength: cursor.offset - l2Start,
        fields,
      });
    } else if (spec.l2.kind === 'wifi80211') {
      const s = spec.l2.spec;
      const addr1 = s.dstMac ?? 'c4:ad:34:71:22:01';
      const addr2 = s.srcMac ?? 'a8:5c:2c:8e:19:f0';
      const addr3 = s.bssid ?? 'c4:ad:34:71:22:01';
      const fc = s.protected ? 0x4808 : (s.subtypeCode ?? 0x00b0);
      recordField(cursor, fields, 'Frame Control', `0x${fc.toString(16).padStart(4, '0')} (${s.frameType})`, '802.11 訊框類型、子類型與保護旗標', () => {
        cursor.pushUint16(fc);
      });
      recordField(cursor, fields, 'Duration / ID', '44 µs', 'NAV 通道預約時間', () => {
        cursor.pushUint16(44);
      });
      recordField(cursor, fields, 'Receiver / Addr1', addr1, '接收端 MAC 位址', () => {
        cursor.pushBytes(parseMac(addr1));
      });
      recordField(cursor, fields, 'Transmitter / Addr2', addr2, '傳送端 MAC 位址', () => {
        cursor.pushBytes(parseMac(addr2));
      });
      recordField(cursor, fields, 'BSSID / Addr3', addr3, '無線基地台 BSSID', () => {
        cursor.pushBytes(parseMac(addr3));
      });
      const seqVal = ((s.seq ?? 12) << 4) & 0xfff0;
      recordField(cursor, fields, 'Sequence Control', `Seq=${s.seq ?? 12}`, '訊框序號與分段編號', () => {
        cursor.pushUint16(seqVal);
      });
      if (!spec.l3 && !spec.app) {
        recordField(cursor, fields, 'Management / Body', s.frameType, '802.11 管理或認證訊框酬載', () => {
          cursor.pushAscii(s.frameType);
        });
      }
      layers.push({
        id: 'l2',
        name: 'IEEE 802.11 Wi-Fi',
        summary: `${s.frameType} (${addr2} → ${addr1})`,
        byteOffset: l2Start,
        byteLength: cursor.offset - l2Start,
        fields,
      });
    } else if (spec.l2.kind === 'pppoe') {
      const s = spec.l2.spec;
      const codeMap: Record<string, number> = {
        PADI: 0x09,
        PADO: 0x07,
        PADR: 0x19,
        PADS: 0x65,
        SESSION: 0x00,
      };
      const codeByte = codeMap[s.code] ?? 0x00;
      const sid = s.sessionId ?? (s.code === 'SESSION' ? 0x002a : 0x0000);
      recordField(cursor, fields, 'Version & Type', '0x11 (Ver=1, Type=1)', 'PPPoE 版本與類型', () => {
        cursor.pushByte(0x11);
      });
      recordField(cursor, fields, 'Code', `0x${codeByte.toString(16).padStart(2, '0')} (${s.code})`, 'PPPoE 探索或連線階段代碼', () => {
        cursor.pushByte(codeByte);
      });
      recordField(cursor, fields, 'Session ID', `0x${sid.toString(16).padStart(4, '0')}`, 'PPPoE 連線識別碼', () => {
        cursor.pushUint16(sid);
      });
      recordField(cursor, fields, 'Payload Length', 'Auto', 'PPPoE 酬載位元組長度', () => {
        pppoeLenPos = cursor.offset;
        cursor.pushUint16(0);
      });
      pppoePayloadStart = cursor.offset;
      if (s.code !== 'SESSION') {
        recordField(cursor, fields, 'PPPoE Tags', s.tagSummary ?? 'Service-Name, Host-Uniq', '探索標籤內容', () => {
          cursor.pushAscii(s.tagSummary ?? 'Service-Name');
        });
      } else if (s.payloadProtocol) {
        recordField(cursor, fields, 'PPP Protocol', `0x${s.payloadProtocol.toString(16).padStart(4, '0')}`, 'PPP 封裝協定（如 LCP/PAP/IPCP/IP）', () => {
          cursor.pushUint16(s.payloadProtocol!);
        });
        if (s.tagSummary) {
          recordField(cursor, fields, 'PPP Control Data', s.tagSummary, 'PPP 協商選項與參數', () => {
            cursor.pushAscii(s.tagSummary!);
          });
        }
      }
      layers.push({
        id: 'l2-pppoe',
        name: 'PPPoE',
        summary: `${s.code} (Session 0x${sid.toString(16).padStart(4, '0')})`,
        byteOffset: l2Start,
        byteLength: cursor.offset - l2Start,
        fields,
      });
    }
  }

  // ---------- L3 ----------
  if (spec.l3) {
    const l3Start = cursor.offset;
    const fields: PacketField[] = [];
    if (spec.l3.kind === 'ipv4') {
      const s = spec.l3.spec;
      ipv4StartOffset = l3Start;
      const ttl = s.ttl ?? 64;
      const id = s.id ?? 0x4b12;
      const flags = s.flags ?? 0x4000;
      const protoName =
        s.protocol === 6
          ? 'TCP (6)'
          : s.protocol === 17
          ? 'UDP (17)'
          : s.protocol === 1
          ? 'ICMP (1)'
          : s.protocol === 2
          ? 'IGMP (2)'
          : s.protocol === 50
          ? 'ESP (50)'
          : `Proto (${s.protocol})`;
      recordField(cursor, fields, 'Version & IHL', '0x45 (IPv4, 20 B)', '版本 4，標頭長度 5×4=20 bytes', () => {
        cursor.pushByte(0x45);
      });
      recordField(cursor, fields, 'DSCP / ECN', '0x00', '服務品質差異化標記', () => {
        cursor.pushByte(0x00);
      });
      recordField(cursor, fields, 'Total Length', 'Pending', 'IPv4 封包總長度（含標頭與酬載）', () => {
        ipv4TotalLenPos = cursor.offset;
        cursor.pushUint16(20);
      });
      recordField(cursor, fields, 'Identification', `0x${id.toString(16).padStart(4, '0')}`, '分片識別碼', () => {
        cursor.pushUint16(id);
      });
      recordField(cursor, fields, 'Flags & Fragment Offset', `0x${flags.toString(16).padStart(4, '0')} (${flags === 0x4000 ? 'DF' : 'Frag'})`, 'Don\'t Fragment / 分片位移', () => {
        cursor.pushUint16(flags);
      });
      recordField(cursor, fields, 'Time to Live (TTL)', `${ttl}`, '封包剩餘最大跳躍次數', () => {
        cursor.pushByte(ttl);
      });
      recordField(cursor, fields, 'Protocol', protoName, '上層傳輸協定編號', () => {
        cursor.pushByte(s.protocol);
      });
      recordField(cursor, fields, 'Header Checksum', 'Calculated', 'IPv4 標頭檢查碼', () => {
        ipv4ChecksumPos = cursor.offset;
        cursor.pushUint16(0);
      });
      recordField(cursor, fields, 'Source IP', s.srcIp, '來源 IPv4 位址', () => {
        cursor.pushBytes(parseIpv4(s.srcIp));
      });
      recordField(cursor, fields, 'Destination IP', s.dstIp, '目的 IPv4 位址', () => {
        cursor.pushBytes(parseIpv4(s.dstIp));
      });
      layers.push({
        id: 'l3',
        name: 'IPv4',
        summary: `${s.srcIp} → ${s.dstIp} (${protoName})`,
        byteOffset: l3Start,
        byteLength: cursor.offset - l3Start,
        fields,
      });
    } else if (spec.l3.kind === 'ipv6') {
      const s = spec.l3.spec;
      const hop = s.hopLimit ?? 64;
      recordField(cursor, fields, 'Version / Traffic / Flow', '0x60000000 (IPv6)', '版本 6，流量類別與流標籤', () => {
        cursor.pushUint32(0x60000000);
      });
      recordField(cursor, fields, 'Payload Length', 'Pending', 'IPv6 酬載長度（不含 40 B 固定標頭）', () => {
        ipv6PayloadLenPos = cursor.offset;
        cursor.pushUint16(0);
      });
      recordField(cursor, fields, 'Next Header', `${s.nextHeader} (${s.nextHeader === 58 ? 'ICMPv6' : s.nextHeader === 6 ? 'TCP' : 'UDP'})`, '下一個標頭協定', () => {
        cursor.pushByte(s.nextHeader);
      });
      recordField(cursor, fields, 'Hop Limit', `${hop}`, '最大跳躍數', () => {
        cursor.pushByte(hop);
      });
      recordField(cursor, fields, 'Source IPv6', s.srcIp, '128-bit 來源 IPv6 位址', () => {
        cursor.pushBytes(parseIpv6(s.srcIp));
      });
      recordField(cursor, fields, 'Destination IPv6', s.dstIp, '128-bit 目的 IPv6 位址', () => {
        cursor.pushBytes(parseIpv6(s.dstIp));
      });
      ipv6PayloadStart = cursor.offset;
      layers.push({
        id: 'l3',
        name: 'IPv6',
        summary: `${s.srcIp} → ${s.dstIp}`,
        byteOffset: l3Start,
        byteLength: cursor.offset - l3Start,
        fields,
      });
    } else if (spec.l3.kind === 'arp') {
      const s = spec.l3.spec;
      recordField(cursor, fields, 'Hardware Type', '1 (Ethernet)', '硬體類型', () => cursor.pushUint16(1));
      recordField(cursor, fields, 'Protocol Type', '0x0800 (IPv4)', '協定類型', () => cursor.pushUint16(0x0800));
      recordField(cursor, fields, 'HW / Proto Size', '6 / 4', 'MAC 與 IP 長度', () => {
        cursor.pushByte(6);
        cursor.pushByte(4);
      });
      recordField(cursor, fields, 'Opcode', `${s.opcode} (${s.opcode === 1 ? 'Request' : 'Reply'})`, 'ARP 操作碼', () => cursor.pushUint16(s.opcode));
      recordField(cursor, fields, 'Sender MAC', s.senderMac, '傳送端 MAC', () => cursor.pushBytes(parseMac(s.senderMac)));
      recordField(cursor, fields, 'Sender IP', s.senderIp, '傳送端 IP', () => cursor.pushBytes(parseIpv4(s.senderIp)));
      recordField(cursor, fields, 'Target MAC', s.targetMac, '目標 MAC', () => cursor.pushBytes(parseMac(s.targetMac)));
      recordField(cursor, fields, 'Target IP', s.targetIp, '目標 IP', () => cursor.pushBytes(parseIpv4(s.targetIp)));
      layers.push({
        id: 'l3',
        name: 'ARP',
        summary: `${s.opcode === 1 ? 'Who has' : 'Is at'} ${s.targetIp}`,
        byteOffset: l3Start,
        byteLength: cursor.offset - l3Start,
        fields,
      });
    } else if (spec.l3.kind === 'wireguard') {
      const s = spec.l3.spec;
      const typeCode = s.msgType === 'Handshake Initiation' ? 1 : s.msgType === 'Handshake Response' ? 2 : 4;
      recordField(cursor, fields, 'Message Type', `${typeCode} (${s.msgType})`, 'WireGuard 封包類型', () => {
        cursor.pushByte(typeCode);
        cursor.pushBytes([0, 0, 0]);
      });
      recordField(cursor, fields, 'Sender / Receiver Index', `0x${(s.senderIndex ?? 0x1f2a3b4c).toString(16)}`, '會談索引識別碼', () => {
        cursor.pushUint32(s.senderIndex ?? 0x1f2a3b4c);
      });
      if (typeCode === 4) {
        recordField(cursor, fields, 'Counter (Nonce)', `${s.counter ?? 0}`, '64-bit 防重放計數器', () => {
          cursor.pushUint32(0);
          cursor.pushUint32(s.counter ?? 0);
        });
        recordField(cursor, fields, 'ChaCha20-Poly1305 Ciphertext', s.detail ?? 'Encrypted Inner IP Packet', '加密內部封包與 16 B Tag', () => {
          cursor.pushAscii(s.detail ?? 'WG-ENC-PAYLOAD');
        });
      } else {
        recordField(cursor, fields, 'Ephemeral Curve25519 Key (32 B)', s.detail ?? 'Noise_IKpsk2 Handshake Payload', 'Curve25519 暫時公鑰與靜態認證', () => {
          cursor.pushBytes(parseHexBytes('a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90', 32));
        });
      }
      layers.push({
        id: 'l3-wg',
        name: 'WireGuard',
        summary: s.msgType,
        byteOffset: l3Start,
        byteLength: cursor.offset - l3Start,
        fields,
      });
    } else if (spec.l3.kind === 'esp') {
      const s = spec.l3.spec;
      recordField(cursor, fields, 'Security Parameters Index (SPI)', `0x${s.spi.toString(16).padStart(8, '0')}`, 'IPsec SA 安全關聯識別碼', () => {
        cursor.pushUint32(s.spi);
      });
      recordField(cursor, fields, 'Sequence Number', `${s.sequence}`, '防重放攻擊序號', () => {
        cursor.pushUint32(s.sequence);
      });
      recordField(cursor, fields, 'IV (8 B)', s.ivHex ?? '7a91c042e81b3309', 'AES-GCM 初始向量', () => {
        cursor.pushBytes(parseHexBytes(s.ivHex ?? '7a91c042e81b3309', 8));
      });
      recordField(cursor, fields, 'Encrypted Payload & ICV', s.encryptedSummary ?? 'Encrypted IP + Pad + Auth Tag', '加密後的內部封包與驗證標籤', () => {
        cursor.pushAscii(s.encryptedSummary ?? 'ESP-ENCRYPTED-DATA');
      });
      layers.push({
        id: 'l3-esp',
        name: 'IPsec ESP',
        summary: `SPI 0x${s.spi.toString(16)} Seq=${s.sequence}`,
        byteOffset: l3Start,
        byteLength: cursor.offset - l3Start,
        fields,
      });
    }
  }

  // ---------- L4 ----------
  if (spec.l4) {
    const l4Start = cursor.offset;
    const fields: PacketField[] = [];
    if (spec.l4.kind === 'tcp') {
      const s = spec.l4.spec;
      let flagBits = 0;
      if (s.flags.includes('FIN')) flagBits |= 0x01;
      if (s.flags.includes('SYN')) flagBits |= 0x02;
      if (s.flags.includes('RST')) flagBits |= 0x04;
      if (s.flags.includes('PSH')) flagBits |= 0x08;
      if (s.flags.includes('ACK')) flagBits |= 0x10;
      if (s.flags.includes('URG')) flagBits |= 0x20;
      recordField(cursor, fields, 'Source Port', `${s.srcPort}`, '來源傳輸埠號', () => cursor.pushUint16(s.srcPort));
      recordField(cursor, fields, 'Destination Port', `${s.dstPort}`, '目的傳輸埠號', () => cursor.pushUint16(s.dstPort));
      recordField(cursor, fields, 'Sequence Number', `${s.seq}`, '位元組串流序號', () => cursor.pushUint32(s.seq));
      recordField(cursor, fields, 'Acknowledgment Number', `${s.ack}`, '確認收到之下一位元組序號', () => cursor.pushUint32(s.ack));
      recordField(cursor, fields, 'Data Offset & Flags', `Header=20 B, Flags=[${s.flags.join(', ')}] (0x${flagBits.toString(16).padStart(2, '0')})`, 'TCP 控制旗標', () => {
        cursor.pushByte(0x50); // 5 * 4 = 20 bytes
        cursor.pushByte(flagBits);
      });
      recordField(cursor, fields, 'Window Size', `${s.window ?? 64240}`, '接收視窗緩衝區大小', () => cursor.pushUint16(s.window ?? 64240));
      recordField(cursor, fields, 'Checksum', '0xb812', 'TCP 檢查碼', () => cursor.pushUint16(0xb812));
      recordField(cursor, fields, 'Urgent Pointer', '0', '緊急指標', () => cursor.pushUint16(0));
      layers.push({
        id: 'l4',
        name: 'TCP',
        summary: `${s.srcPort} → ${s.dstPort} [${s.flags.join(', ')}] Seq=${s.seq} Ack=${s.ack}`,
        byteOffset: l4Start,
        byteLength: cursor.offset - l4Start,
        fields,
      });
    } else if (spec.l4.kind === 'udp') {
      const s = spec.l4.spec;
      udpStartOffset = l4Start;
      recordField(cursor, fields, 'Source Port', `${s.srcPort}`, '來源 UDP 埠號', () => cursor.pushUint16(s.srcPort));
      recordField(cursor, fields, 'Destination Port', `${s.dstPort}`, '目的 UDP 埠號', () => cursor.pushUint16(s.dstPort));
      recordField(cursor, fields, 'Length', 'Pending', 'UDP 標頭＋資料總長度', () => {
        udpLenPos = cursor.offset;
        cursor.pushUint16(8);
      });
      recordField(cursor, fields, 'Checksum', '0x71c4', 'UDP 檢查碼', () => cursor.pushUint16(0x71c4));
      layers.push({
        id: 'l4',
        name: 'UDP',
        summary: `${s.srcPort} → ${s.dstPort}`,
        byteOffset: l4Start,
        byteLength: cursor.offset - l4Start,
        fields,
      });
    }
  }

  // ---------- APP (L5-L7) ----------
  if (spec.app) {
    const appStart = cursor.offset;
    const fields: PacketField[] = [];
    switch (spec.app.kind) {
      case 'icmp': {
        const s = spec.app.spec;
        const typeName =
          s.type === 8 ? 'Echo Request' : s.type === 0 ? 'Echo Reply' : s.type === 11 ? 'Time Exceeded' : s.type === 3 ? 'Destination Unreachable' : `Type ${s.type}`;
        recordField(cursor, fields, 'Type', `${s.type} (${typeName})`, 'ICMP 訊息類型', () => cursor.pushByte(s.type));
        recordField(cursor, fields, 'Code', `${s.code ?? 0}`, 'ICMP 子代碼', () => cursor.pushByte(s.code ?? 0));
        recordField(cursor, fields, 'Checksum', '0x4d21', 'ICMP 檢查碼', () => cursor.pushUint16(0x4d21));
        recordField(cursor, fields, 'Identifier', `0x${(s.identifier ?? 0x0100).toString(16).padStart(4, '0')}`, '連線識別碼', () => cursor.pushUint16(s.identifier ?? 0x0100));
        recordField(cursor, fields, 'Sequence Number', `${s.seq ?? 1}`, 'Ping 序號', () => cursor.pushUint16(s.seq ?? 1));
        if (s.payloadText) {
          recordField(cursor, fields, 'Payload', s.payloadText, 'ICMP 測試資料', () => cursor.pushAscii(s.payloadText!));
        }
        layers.push({
          id: 'l3-icmp',
          name: 'ICMP',
          summary: `${typeName} (seq=${s.seq ?? 1})`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'icmpv6': {
        const s = spec.app.spec;
        const names: Record<number, string> = {
          133: 'Router Solicitation (RS)',
          134: 'Router Advertisement (RA)',
          135: 'Neighbor Solicitation (NS)',
          136: 'Neighbor Advertisement (NA)',
          128: 'Echo Request',
          129: 'Echo Reply',
        };
        const tName = names[s.type] ?? `Type ${s.type}`;
        recordField(cursor, fields, 'Type', `${s.type} (${tName})`, 'ICMPv6 / NDP 訊息類型', () => cursor.pushByte(s.type));
        recordField(cursor, fields, 'Code', `${s.code ?? 0}`, '代碼', () => cursor.pushByte(s.code ?? 0));
        recordField(cursor, fields, 'Checksum', '0x9a3c', 'ICMPv6 檢查碼', () => cursor.pushUint16(0x9a3c));
        recordField(cursor, fields, 'Flags / Reserved', '0x40000000', 'NDP 旗標位元', () => cursor.pushUint32(0x40000000));
        if (s.targetAddr) {
          recordField(cursor, fields, 'Target / Prefix', s.targetAddr, '目標或前綴位址', () => cursor.pushBytes(parseIpv6(s.targetAddr!)));
        }
        if (s.prefix) {
          recordField(cursor, fields, 'Prefix Option', s.prefix, 'SLAAC 公告前綴', () => cursor.pushAscii(s.prefix!));
        }
        layers.push({
          id: 'l3-icmpv6',
          name: 'ICMPv6 (NDP)',
          summary: tName,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'igmp': {
        const s = spec.app.spec;
        const tName = s.type === 0x11 ? 'Membership Query' : s.type === 0x16 ? 'v2 Membership Report' : s.type === 0x17 ? 'Leave Group' : 'v3 Membership Report';
        recordField(cursor, fields, 'Type', `0x${s.type.toString(16)} (${tName})`, 'IGMP 群播控制類型', () => cursor.pushByte(s.type));
        recordField(cursor, fields, 'Max Resp Time', '100 (10.0s)', '最大回應時間', () => cursor.pushByte(100));
        recordField(cursor, fields, 'Checksum', '0x0c88', 'IGMP 檢查碼', () => cursor.pushUint16(0x0c88));
        recordField(cursor, fields, 'Group Address', s.groupIp, '群播群組 IP 位址', () => cursor.pushBytes(parseIpv4(s.groupIp)));
        layers.push({
          id: 'l3-igmp',
          name: `IGMPv${s.version}`,
          summary: `${tName} (${s.groupIp})`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'text': {
        const s = spec.app.spec;
        for (let i = 0; i < s.lines.length; i++) {
          const line = s.lines[i];
          const label = i === 0 ? 'Request / Status Line' : line.split(':')[0] || `Header ${i}`;
          recordField(cursor, fields, label, line, undefined, () => {
            cursor.pushAscii(line + '\r\n');
          });
        }
        recordField(cursor, fields, 'Header End (CRLF)', '\\r\\n', '標頭與主體分隔空白行', () => {
          cursor.pushAscii('\r\n');
        });
        if (s.body) {
          recordField(cursor, fields, 'Message Body', s.body, '應用層訊息主體', () => {
            cursor.pushAscii(s.body!);
          });
        }
        layers.push({
          id: 'app',
          name: s.protocolName,
          summary: s.summary,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'dns': {
        const s = spec.app.spec;
        const txId = s.txId ?? 0x1a2b;
        const flags = s.isResponse ? (s.adFlag ? 0x81a0 : 0x8180) : 0x0100;
        const qtypeMap: Record<string, number> = {
          A: 1,
          AAAA: 28,
          TXT: 16,
          SRV: 33,
          HTTPS: 65,
          DNSKEY: 48,
          RRSIG: 46,
          NS: 2,
          DS: 43,
        };
        const hasAnswer = s.isResponse && !!(s.answerIp || s.answerText);
        const nsCount = s.isResponse && s.authorityNs ? 1 : 0;
        const qtypeCode = qtypeMap[s.qtype] ?? 1;
        recordField(cursor, fields, 'Transaction ID', `0x${txId.toString(16).padStart(4, '0')}`, 'DNS 請求回應配對 ID', () => cursor.pushUint16(txId));
        recordField(cursor, fields, 'Flags', `0x${flags.toString(16).padStart(4, '0')} (${s.isResponse ? 'Response' : 'Standard Query'}${s.adFlag ? ', AD=1' : ''})`, '查詢/回應與遞迴旗標', () => cursor.pushUint16(flags));
        recordField(cursor, fields, 'Questions / Answers', `QD=1, AN=${hasAnswer ? 1 : 0}, NS=${nsCount}, AR=${s.dnssecOk ? 1 : 0}`, '各區段記錄數量', () => {
          cursor.pushUint16(1);
          cursor.pushUint16(hasAnswer ? 1 : 0);
          cursor.pushUint16(nsCount);
          cursor.pushUint16(s.dnssecOk ? 1 : 0);
        });
        recordField(cursor, fields, 'Question Name', s.qname, '查詢網域名稱（Label 編碼）', () => {
          cursor.pushBytes(encodeDnsName(s.qname));
        });
        recordField(cursor, fields, 'Question Type & Class', `${s.qtype} (${qtypeCode}), IN (1)`, '記錄類型與類別', () => {
          cursor.pushUint16(qtypeCode);
          cursor.pushUint16(1);
        });
        if (hasAnswer) {
          recordField(cursor, fields, 'Answer RR', `${s.qname} ${s.qtype} → ${s.answerIp ?? s.answerText}`, `TTL=${s.ttl ?? 300}s`, () => {
            cursor.pushUint16(0xc00c); // pointer to question name
            cursor.pushUint16(qtypeCode);
            cursor.pushUint16(1);
            cursor.pushUint32(s.ttl ?? 300);
            if (s.qtype === 'A' && s.answerIp) {
              cursor.pushUint16(4);
              cursor.pushBytes(parseIpv4(s.answerIp));
            } else if (s.qtype === 'AAAA' && s.answerIp) {
              cursor.pushUint16(16);
              cursor.pushBytes(parseIpv6(s.answerIp));
            } else {
              const txt = encoder.encode(s.answerText ?? s.answerIp ?? 'OK');
              cursor.pushUint16(txt.length);
              cursor.pushBytes(txt);
            }
          });
        }
        if (nsCount && s.authorityNs) {
          const auth = s.authorityNs;
          recordField(cursor, fields, 'Authority RR (Referral)', `${auth.zone} NS → ${auth.ns}`, `TTL=${s.ttl ?? 172800}s · 轉介至下一層名稱伺服器`, () => {
            const nsName = encodeDnsName(auth.ns);
            cursor.pushBytes(encodeDnsName(auth.zone));
            cursor.pushUint16(2);
            cursor.pushUint16(1);
            cursor.pushUint32(s.ttl ?? 172800);
            cursor.pushUint16(nsName.length);
            cursor.pushBytes(nsName);
          });
        }
        layers.push({
          id: 'app',
          name: 'DNS',
          summary: `${s.isResponse ? 'Response' : 'Query'}: ${s.qtype} ${s.qname}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'dhcp': {
        const s = spec.app.spec;
        const isClient = s.msgType === 'DISCOVER' || s.msgType === 'REQUEST';
        const op = isClient ? 1 : 2;
        const msgCode = s.msgType === 'DISCOVER' ? 1 : s.msgType === 'OFFER' ? 2 : s.msgType === 'REQUEST' ? 3 : 5;
        recordField(cursor, fields, 'Op / Htype / Hlen', `${op} (${isClient ? 'BOOTREQUEST' : 'BOOTREPLY'}), Ethernet 6 B`, 'DHCP 訊息方向與硬體類型', () => {
          cursor.pushByte(op);
          cursor.pushByte(1);
          cursor.pushByte(6);
          cursor.pushByte(0);
        });
        recordField(cursor, fields, 'Transaction ID (xid)', `0x${(s.xid ?? 0x3903f326).toString(16)}`, '租約協商識別碼', () => cursor.pushUint32(s.xid ?? 0x3903f326));
        recordField(cursor, fields, 'Your IP (yiaddr)', s.yourIp ?? '0.0.0.0', '伺服器指派給用戶端的 IP', () => cursor.pushBytes(parseIpv4(s.yourIp ?? '0.0.0.0')));
        const siaddr = s.msgType === 'REQUEST' ? '0.0.0.0' : s.serverIp ?? '0.0.0.0';
        recordField(cursor, fields, 'Server IP (siaddr)', siaddr, s.msgType === 'REQUEST' ? 'REQUEST 不填 siaddr，伺服器識別改放 Option 54' : 'DHCP 伺服器位址', () => cursor.pushBytes(parseIpv4(siaddr)));
        recordField(cursor, fields, 'Client MAC (chaddr)', s.clientMac ?? 'a8:5c:2c:8e:19:f0', '用戶端硬體位址', () => cursor.pushBytes(parseMac(s.clientMac ?? 'a8:5c:2c:8e:19:f0')));
        recordField(cursor, fields, 'Magic Cookie & Option 53', `0x63825363 · DHCP ${s.msgType} (${msgCode})${s.requestedIp ? ` · Opt 50 Requested IP=${s.requestedIp}${s.serverIp ? ` · Opt 54 Server ID=${s.serverIp}` : ""}` : ""}`, 'DHCP 選項識別與訊息類型', () => {
          cursor.pushUint32(0x63825363);
          cursor.pushBytes([53, 1, msgCode]);
          if (s.requestedIp) {
            cursor.pushBytes([50, 4, ...parseIpv4(s.requestedIp)]);
            if (s.serverIp) cursor.pushBytes([54, 4, ...parseIpv4(s.serverIp)]);
          }
          if (s.subnetMask) {
            cursor.pushBytes([1, 4, ...parseIpv4(s.subnetMask)]);
          }
          if (s.dnsIp) {
            cursor.pushBytes([6, 4, ...parseIpv4(s.dnsIp)]);
          }
          cursor.pushByte(255);
        });
        layers.push({
          id: 'app',
          name: 'DHCPv4',
          summary: `DHCP ${s.msgType}${s.yourIp ? ` (${s.yourIp})` : s.requestedIp ? ` (Requested ${s.requestedIp})` : ''}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'ntp': {
        const s = spec.app.spec;
        const flags = (4 << 3) | s.mode; // LI=0, VN=4, Mode=3 or 4
        recordField(cursor, fields, 'LI / Version / Mode', `VN=4, Mode=${s.mode} (${s.mode === 3 ? 'Client' : 'Server'})`, 'NTP 版本 4 與模式', () => {
          cursor.pushByte(flags);
          cursor.pushByte(s.stratum ?? (s.mode === 4 ? 1 : 0));
          cursor.pushByte(6);
          cursor.pushByte(s.precision ?? 0xec);
        });
        recordField(cursor, fields, 'Root Delay & Dispersion', '0.0005s / 0.0012s', '往返延遲與誤差估計', () => {
          cursor.pushUint32(0x00000020);
          cursor.pushUint32(0x0000004e);
        });
        recordField(cursor, fields, 'Reference ID', s.mode === 4 ? 'GPS (0x47505300)' : 'INIT', '上游參考時鐘源', () => {
          cursor.pushAscii(s.mode === 4 ? 'GPS\0' : 'INIT');
        });
        recordField(cursor, fields, 'Timestamps (T1..T4)', `Tx=${s.txSeconds ?? 3942012345}`, '64-bit NTP 紀元時間戳記（含小數秒）', () => {
          for (let i = 0; i < 4; i++) {
            cursor.pushUint32((s.txSeconds ?? 3942012345) + i);
            cursor.pushUint32(0x80000000 + i * 0x1234);
          }
        });
        layers.push({
          id: 'app',
          name: 'NTPv4',
          summary: `${s.mode === 3 ? 'Client Request' : 'Server Response'} (Stratum ${s.stratum ?? (s.mode === 4 ? 1 : 0)})`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'tls': {
        const s = spec.app.spec;
        const recTypeMap: Record<string, number> = {
          Handshake: 22,
          ChangeCipherSpec: 20,
          ApplicationData: 23,
          Alert: 21,
        };
        const rt = recTypeMap[s.recordType] ?? 22;
        recordField(cursor, fields, 'Content Type', `${rt} (${s.recordType})`, 'TLS 記錄層內容類型', () => cursor.pushByte(rt));
        recordField(cursor, fields, 'Legacy Record Version', '0x0303 (TLS 1.2 compat)', 'TLS 紀錄層相容版本號', () => cursor.pushUint16(0x0303));
        recordField(cursor, fields, 'Record Length', 'Pending', 'TLS 記錄酬載長度', () => {
          tlsRecordLenPos = cursor.offset;
          cursor.pushUint16(0);
        });
        tlsPayloadStart = cursor.offset;
        if (s.recordType === 'Handshake') {
          recordField(cursor, fields, 'Handshake Message', `${s.handshakeType ?? 'ClientHello'} (${s.tlsVersion ?? 'TLS 1.3'})`, '交握訊息類型與協商版本', () => {
            cursor.pushByte(s.handshakeType?.includes('Server') ? 0x02 : 0x01);
            cursor.pushBytes([0x00, 0x00, 0x20]);
            cursor.pushBytes(parseHexBytes('1b2c3d4e5f60718293a4b5c6d7e8f901', 16));
          });
          if (s.sni) {
            recordField(cursor, fields, 'Extension: SNI', s.sni, '伺服器名稱指示擴充', () => cursor.pushAscii(s.sni!));
          }
          if (s.cipherSuite) {
            recordField(cursor, fields, 'Cipher Suite', s.cipherSuite, '密碼套件', () => cursor.pushAscii(s.cipherSuite!));
          }
          if (s.alpn) {
            recordField(cursor, fields, 'Extension: ALPN', s.alpn, '應用層協定協商', () => cursor.pushAscii(s.alpn!));
          }
        } else {
          recordField(cursor, fields, 'Encrypted Application / Alert Data', s.payloadSummary ?? 'AEAD Ciphertext + 16 B Auth Tag', '受對稱金鑰加密保護的資料', () => {
            cursor.pushAscii(s.payloadSummary ?? 'TLS-AEAD-CIPHERTEXT');
          });
        }
        layers.push({
          id: 'app-tls',
          name: s.tlsVersion ?? 'TLS 1.3',
          summary: s.handshakeType ? `${s.handshakeType}${s.sni ? ` (${s.sni})` : ''}` : `${s.recordType}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'quic': {
        const s = spec.app.spec;
        const isLong = s.headerForm.startsWith('Long');
        const firstByte = isLong ? (s.headerForm.includes('Initial') ? 0xc3 : 0xe3) : 0x43;
        recordField(cursor, fields, 'Header Byte', `0x${firstByte.toString(16)} (${s.headerForm})`, 'QUIC 長/短標頭與固定位元', () => cursor.pushByte(firstByte));
        if (isLong) {
          recordField(cursor, fields, 'Version', s.version ?? '0x00000001 (QUIC v1)', 'QUIC 協定版本', () => cursor.pushUint32(1));
        }
        recordField(cursor, fields, 'DCID', s.dcid ?? '8f3a1c02e4b91022', '目的連線識別碼（支援無縫漫遊）', () => {
          const b = parseHexBytes(s.dcid ?? '8f3a1c02e4b91022', 8);
          if (isLong) cursor.pushByte(b.length);
          cursor.pushBytes(b);
        });
        if (isLong) {
          recordField(cursor, fields, 'SCID', s.scid ?? '41d09c7701ab3320', '來源連線識別碼', () => {
            const b = parseHexBytes(s.scid ?? '41d09c7701ab3320', 8);
            cursor.pushByte(b.length);
            cursor.pushBytes(b);
          });
        }
        recordField(cursor, fields, 'Packet Number', `${s.packetNumber ?? 1}`, '單調遞增封包序號', () => cursor.pushUint16(s.packetNumber ?? 1));
        recordField(cursor, fields, 'QUIC Frames', s.frames.join(' + '), s.payloadPreview ?? '多工串流與控制訊框', () => {
          cursor.pushAscii(s.frames.join('|') + (s.payloadPreview ? ':' + s.payloadPreview : ''));
        });
        layers.push({
          id: 'app-quic',
          name: 'QUIC (RFC 9000)',
          summary: `${s.headerForm} [${s.frames.join(', ')}]`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'bgp': {
        const s = spec.app.spec;
        bgpStartOffset = appStart;
        const typeMap: Record<string, number> = { OPEN: 1, UPDATE: 2, NOTIFICATION: 3, KEEPALIVE: 4 };
        recordField(cursor, fields, 'Marker (16 B)', 'ff:ff:...:ff', '16 位元組同步標記', () => {
          cursor.pushBytes(new Array(16).fill(0xff));
        });
        recordField(cursor, fields, 'Length', 'Pending', 'BGP 訊息總長度', () => {
          bgpLenPos = cursor.offset;
          cursor.pushUint16(19);
        });
        recordField(cursor, fields, 'Type', `${typeMap[s.msgType]} (${s.msgType})`, 'BGP 訊息類型', () => {
          cursor.pushByte(typeMap[s.msgType]);
        });
        if (s.msgType === 'OPEN') {
          recordField(cursor, fields, 'Version / My AS / Hold Time', `v4, AS${s.asn ?? 65001}, Hold=${s.holdTime ?? 90}s`, '自治系統號與保持時間', () => {
            cursor.pushByte(4);
            cursor.pushUint16(s.asn ?? 65001);
            cursor.pushUint16(s.holdTime ?? 90);
          });
          recordField(cursor, fields, 'BGP Identifier', s.routerId ?? '198.51.100.1', '路由器 ID', () => {
            cursor.pushBytes(parseIpv4(s.routerId ?? '198.51.100.1'));
          });
        } else if (s.msgType === 'UPDATE' && s.withdrawnPrefix) {
          recordField(cursor, fields, 'Withdrawn Routes', s.withdrawnPrefix, '撤銷不再可達的前綴（純撤銷 UPDATE 不帶路徑屬性與 NLRI）', () => {
            cursor.pushAscii(s.withdrawnPrefix!);
          });
          recordField(cursor, fields, 'Total Path Attribute Length', '0', '無路徑屬性', () => cursor.pushUint16(0));
        } else if (s.msgType === 'UPDATE') {
          recordField(cursor, fields, 'Path Attributes', `AS_PATH=[${s.asPath ?? '65001'}], NEXT_HOP=${s.nextHop ?? '198.51.100.1'}`, 'BGP 路徑屬性', () => {
            cursor.pushAscii(`AS:${s.asPath ?? '65001'} NH:${s.nextHop ?? '198.51.100.1'}`);
          });
          recordField(cursor, fields, 'NLRI Prefix', s.nlriPrefix ?? '203.0.113.0/24', '宣告可達 IP 前綴', () => {
            cursor.pushAscii(s.nlriPrefix ?? '203.0.113.0/24');
          });
        }
        layers.push({
          id: 'app-bgp',
          name: 'BGP-4',
          summary: `${s.msgType}${s.withdrawnPrefix ? ` Withdraw ${s.withdrawnPrefix}` : s.nlriPrefix ? ` ${s.nlriPrefix}` : ''}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'smb2': {
        const s = spec.app.spec;
        const cmdMap: Record<string, number> = {
          NEGOTIATE: 0x0000,
          SESSION_SETUP: 0x0001,
          TREE_CONNECT: 0x0003,
          CREATE: 0x0005,
          READ: 0x0008,
          WRITE: 0x0009,
        };
        recordField(cursor, fields, 'Protocol ID', '0xFE "SMB" (SMB2/3)', 'SMB2 魔術簽章位元組', () => {
          cursor.pushBytes([0xfe, 0x53, 0x4d, 0x42]);
        });
        recordField(cursor, fields, 'Header Size / Credit', '64 B / Credits=1', 'SMB2 固定 64-byte 標頭與流控額度', () => {
          cursor.pushUint16(64);
          cursor.pushUint16(0);
          cursor.pushUint32(0);
        });
        recordField(cursor, fields, 'Command', `0x${(cmdMap[s.command] ?? 0).toString(16).padStart(4, '0')} (${s.command})`, 'SMB2 操作命令', () => {
          cursor.pushUint16(cmdMap[s.command] ?? 0);
          cursor.pushUint16(1);
        });
        recordField(cursor, fields, 'Message ID & Session ID', `MsgID=${s.messageId ?? 1}, Sess=${s.sessionId ?? '0x00000001'}`, '要求配對與會談識別碼', () => {
          cursor.pushUint32(0);
          cursor.pushUint32(s.messageId ?? 1);
          cursor.pushUint32(0);
          cursor.pushUint32(0);
        });
        recordField(cursor, fields, 'SMB2 Payload', s.detail ?? s.command, 'SMB2 命令參數或檔案資料', () => {
          cursor.pushAscii(s.detail ?? s.command);
        });
        layers.push({
          id: 'app-smb2',
          name: 'SMB 3.1.1',
          summary: `${s.command}${s.detail ? ` (${s.detail})` : ''}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'modbus': {
        const s = spec.app.spec;
        const unit = s.unitId ?? 1;
        const tx = s.txId ?? 0x0001;
        const pduLen = s.isResponse && s.registerValues ? 3 + s.registerValues.length * 2 : 6;
        recordField(cursor, fields, 'Transaction ID', `0x${tx.toString(16).padStart(4, '0')}`, 'MBAP 交易序號', () => cursor.pushUint16(tx));
        recordField(cursor, fields, 'Protocol ID', '0x0000 (Modbus)', '固定 0 代表 Modbus 協定', () => cursor.pushUint16(0));
        recordField(cursor, fields, 'Length', `${pduLen}`, '後續 Unit ID + PDU 長度', () => cursor.pushUint16(pduLen));
        recordField(cursor, fields, 'Unit ID', `${unit}`, 'PLC 裝置站號', () => cursor.pushByte(unit));
        recordField(cursor, fields, 'Function Code', `0x${s.functionCode.toString(16).padStart(2, '0')} (${s.functionName})`, 'Modbus 功能碼', () => cursor.pushByte(s.functionCode));
        if (s.isResponse && s.registerValues) {
          recordField(cursor, fields, 'Byte Count', `${s.registerValues.length * 2}`, '回傳暫存器資料位元組數', () => cursor.pushByte(s.registerValues!.length * 2));
          recordField(cursor, fields, 'Register Values', s.registerValues.map((v) => `0x${v.toString(16).padStart(4, '0')} (${v})`).join(', '), '讀取到的 16-bit 暫存器數值', () => {
            for (const v of s.registerValues!) cursor.pushUint16(v);
          });
        } else {
          recordField(cursor, fields, 'Starting Address', `0x${(s.startAddr ?? 0).toString(16).padStart(4, '0')}`, '起始暫存器位址', () => cursor.pushUint16(s.startAddr ?? 0));
          recordField(cursor, fields, 'Quantity / Value', `${s.quantityOrValue ?? 2}`, '讀取數量或寫入值', () => cursor.pushUint16(s.quantityOrValue ?? 2));
        }
        layers.push({
          id: 'app-modbus',
          name: 'Modbus/TCP',
          summary: `${s.functionName} (Unit ${unit})`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'socks5': {
        const s = spec.app.spec;
        if (s.phase === 'GREETING') {
          recordField(cursor, fields, 'VER / NMETHODS', '0x05, 2 methods', 'SOCKS 版本 5 與支援驗證方式數量', () => {
            cursor.pushByte(0x05);
            cursor.pushByte(0x02);
          });
          recordField(cursor, fields, 'Methods', '0x00 (No Auth), 0x02 (User/Pass)', '用戶端支援的驗證方法列表', () => {
            cursor.pushBytes([0x00, 0x02]);
          });
        } else if (s.phase === 'METHOD_SELECT') {
          recordField(cursor, fields, 'VER / Selected Method', `0x05, ${s.method ?? '0x02 (Username/Password)'}`, '代理伺服器選定之驗證方法', () => {
            cursor.pushBytes([0x05, s.method?.includes('0x00') ? 0x00 : 0x02]);
          });
        } else if (s.phase === 'CONNECT_REQ' || s.phase === 'CONNECT_REP') {
          const isReq = s.phase === 'CONNECT_REQ';
          recordField(cursor, fields, 'VER / CMD-REP / RSV / ATYP', `0x05, ${isReq ? 'CMD=0x01 (CONNECT)' : `REP=0x00 (${s.status ?? 'Succeeded'})`}, ATYP=0x03 (Domain)`, 'SOCKS5 連線請求/回覆標頭', () => {
            cursor.pushBytes([0x05, isReq ? 0x01 : 0x00, 0x00, 0x03]);
          });
          const host = s.targetHost ?? 'api.example.com';
          recordField(cursor, fields, 'Target Domain', host, '目標主機名稱', () => {
            const b = encoder.encode(host);
            cursor.pushByte(b.length);
            cursor.pushBytes(b);
          });
          recordField(cursor, fields, 'Target Port', `${s.targetPort ?? 443}`, '目標連接埠', () => {
            cursor.pushUint16(s.targetPort ?? 443);
          });
        } else {
          recordField(cursor, fields, 'SOCKS5 Tunnel Payload', s.status ?? 'Relayed TCP Stream', '已建立通道後的透明轉發資料', () => {
            cursor.pushAscii(s.status ?? 'TUNNEL-DATA');
          });
        }
        layers.push({
          id: 'app-socks5',
          name: 'SOCKS5',
          summary: `${s.phase}${s.targetHost ? ` ${s.targetHost}:${s.targetPort ?? 443}` : ''}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'radius': {
        const s = spec.app.spec;
        const codeMap: Record<string, number> = {
          'Access-Request': 1,
          'Access-Accept': 2,
          'Access-Reject': 3,
          'Access-Challenge': 11,
        };
        recordField(cursor, fields, 'Code & Identifier', `${codeMap[s.code]} (${s.code}), ID=${s.identifier ?? 7}`, 'RADIUS 封包代碼與識別碼', () => {
          cursor.pushByte(codeMap[s.code] ?? 1);
          cursor.pushByte(s.identifier ?? 7);
          cursor.pushUint16(48);
        });
        recordField(cursor, fields, 'Authenticator (16 B)', 'MD5 Request/Response Auth', '16-byte 共享密鑰訊息摘要', () => {
          cursor.pushBytes(parseHexBytes('4e81f20a9b3c7d124e81f20a9b3c7d12', 16));
        });
        if (s.username) {
          recordField(cursor, fields, 'AVP: User-Name', s.username, '屬性 1：帳號名稱', () => {
            cursor.pushAscii(`User=${s.username}`);
          });
        }
        if (s.eapMessage) {
          recordField(cursor, fields, 'AVP: EAP-Message', s.eapMessage, '屬性 79：封裝 EAP 認證訊息', () => {
            cursor.pushAscii(s.eapMessage!);
          });
        }
        layers.push({
          id: 'app-radius',
          name: 'RADIUS',
          summary: `${s.code}${s.username ? ` (${s.username})` : ''}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'ssh': {
        const s = spec.app.spec;
        recordField(cursor, fields, 'SSH Phase', s.phase, 'SSH 協定階段', () => {
          cursor.pushAscii(s.banner ?? s.phase);
        });
        if (s.detail) {
          recordField(cursor, fields, 'SSH Payload / Algorithms', s.detail, '演算法協商、金鑰交換或加密通道資料', () => {
            cursor.pushAscii(s.detail!);
          });
        }
        layers.push({
          id: 'app-ssh',
          name: 'SSH-2.0',
          summary: `${s.phase}${s.detail ? ` · ${s.detail}` : ''}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'rtmp': {
        const s = spec.app.spec;
        recordField(cursor, fields, 'RTMP Chunk Header', `CSID=${s.chunkStreamId ?? 3}, Phase=${s.phase}`, 'RTMP 分塊串流標頭', () => {
          cursor.pushByte(s.chunkStreamId ?? 0x03);
          cursor.pushBytes([0x00, 0x00, 0x00]);
        });
        recordField(cursor, fields, 'RTMP Command / Media', s.detail ?? `${s.phase} ${s.appName ?? ''} ${s.streamKey ?? ''}`.trim(), 'AMF0 控制命令或 H.264/AAC 影音訊框', () => {
          cursor.pushAscii(s.detail ?? `${s.phase}:${s.appName ?? 'live'}`);
        });
        layers.push({
          id: 'app-rtmp',
          name: 'RTMP',
          summary: `${s.phase}${s.streamKey ? ` (${s.streamKey})` : ''}`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'ikev2': {
        const s = spec.app.spec;
        recordField(cursor, fields, 'Initiator SPI (8 B)', s.initiatorSpi ?? '9a4b1022c8e17701', '發起端 IKE SA SPI', () => {
          cursor.pushBytes(parseHexBytes(s.initiatorSpi ?? '9a4b1022c8e17701', 8));
        });
        recordField(cursor, fields, 'Responder SPI (8 B)', s.responderSpi ?? (s.isResponse ? '3f120089ab44210c' : '0000000000000000'), '回應端 IKE SA SPI', () => {
          cursor.pushBytes(parseHexBytes(s.responderSpi ?? (s.isResponse ? '3f120089ab44210c' : '0000000000000000'), 8));
        });
        recordField(cursor, fields, 'Exchange Type & Flags', `${s.exchangeType} (${s.isResponse ? 'Response' : 'Initiator'})`, 'IKEv2 交握階段與旗標', () => {
          cursor.pushByte(33);
          cursor.pushByte(0x20);
          cursor.pushByte(s.exchangeType === 'IKE_SA_INIT' ? 34 : 35);
          cursor.pushByte(s.isResponse ? 0x20 : 0x08);
          cursor.pushUint32(1);
        });
        recordField(cursor, fields, 'IKEv2 Payloads', s.detail ?? 'SA, KE, Nonce', '安全提議、Diffie-Hellman 公鑰或認證負載', () => {
          cursor.pushAscii(s.detail ?? 'SA|KE|Ni');
        });
        layers.push({
          id: 'app-ikev2',
          name: 'IKEv2',
          summary: `${s.exchangeType} (${s.isResponse ? 'Resp' : 'Req'})`,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
      case 'eapol': {
        const s = spec.app.spec;
        recordField(cursor, fields, 'Protocol Version & Type', '802.1X-2010, EAPOL-Key (3)', 'EAPOL 金鑰交換訊框', () => {
          cursor.pushByte(0x02);
          cursor.pushByte(0x03);
          cursor.pushUint16(95);
        });
        recordField(cursor, fields, 'Descriptor & Key Info', `${s.messageNum} · ${s.keyInfo ?? 'Pairwise, Install/ACK'}`, '4-Way Handshake 金鑰旗標', () => {
          cursor.pushByte(0x02);
          cursor.pushUint16(s.micPresent ? 0x010a : 0x008a);
        });
        recordField(cursor, fields, 'Nonce / MIC', `${s.noncePreview ?? 'ANonce/SNonce'} ${s.micPresent ? '+ MIC Valid' : ''}`, '隨機數與訊息完整性檢查碼', () => {
          cursor.pushAscii(`${s.messageNum}:${s.noncePreview ?? 'NONCE'}`);
        });
        layers.push({
          id: 'app-eapol',
          name: 'EAPOL (4-Way Handshake)',
          summary: s.messageNum,
          byteOffset: appStart,
          byteLength: cursor.offset - appStart,
          fields,
        });
        break;
      }
    }
  }

  // ---------- Backpatch dynamic lengths & checksums ----------
  if (pppoeLenPos !== null && pppoePayloadStart !== null) {
    cursor.setUint16At(pppoeLenPos, cursor.offset - pppoePayloadStart);
  }
  if (tlsRecordLenPos !== null && tlsPayloadStart !== null) {
    cursor.setUint16At(tlsRecordLenPos, cursor.offset - tlsPayloadStart);
  }
  if (bgpLenPos !== null && bgpStartOffset !== null) {
    cursor.setUint16At(bgpLenPos, cursor.offset - bgpStartOffset);
  }
  if (udpLenPos !== null && udpStartOffset !== null) {
    cursor.setUint16At(udpLenPos, cursor.offset - udpStartOffset);
  }
  if (ipv6PayloadLenPos !== null && ipv6PayloadStart !== null) {
    cursor.setUint16At(ipv6PayloadLenPos, cursor.offset - ipv6PayloadStart);
  }
  if (ipv4TotalLenPos !== null && ipv4StartOffset !== null && ipv4ChecksumPos !== null) {
    const totalLen = cursor.offset - ipv4StartOffset;
    cursor.setUint16At(ipv4TotalLenPos, totalLen);
    const hdr = cursor.bytes.slice(ipv4StartOffset, ipv4StartOffset + 20);
    const csum = computeIpv4Checksum(hdr);
    cursor.setUint16At(ipv4ChecksumPos, csum);
    const l3Layer = layers.find((l) => l.id === 'l3');
    if (l3Layer) {
      const lenField = l3Layer.fields.find((f) => f.name === 'Total Length');
      if (lenField) lenField.value = `${totalLen} bytes`;
      const csumField = l3Layer.fields.find((f) => f.name === 'Header Checksum');
      if (csumField) csumField.value = `0x${csum.toString(16).padStart(4, '0')} (Valid)`;
    }
  }

  // Update pending field descriptions with exact byte length
  for (const layer of layers) {
    for (const f of layer.fields) {
      if (f.value === 'Pending' || f.value === 'Auto') {
        if (f.name === 'Length' && layer.name === 'UDP' && udpStartOffset !== null) {
          f.value = `${cursor.offset - udpStartOffset} bytes`;
        } else if (f.name === 'Payload Length' && layer.name === 'IPv6' && ipv6PayloadStart !== null) {
          f.value = `${cursor.offset - ipv6PayloadStart} bytes`;
        } else if (f.name === 'Record Length' && tlsPayloadStart !== null) {
          f.value = `${cursor.offset - tlsPayloadStart} bytes`;
        } else if (f.name === 'Length' && layer.name === 'BGP-4' && bgpStartOffset !== null) {
          f.value = `${cursor.offset - bgpStartOffset} bytes`;
        } else if (f.name === 'Payload Length' && layer.name === 'PPPoE' && pppoePayloadStart !== null) {
          f.value = `${cursor.offset - pppoePayloadStart} bytes`;
        }
      }
    }
  }

  return {
    id: spec.id,
    name: spec.name,
    timestamp: spec.timestamp,
    fromNode: spec.fromNode,
    toNode: spec.toNode,
    path: spec.path,
    colorKind: spec.colorKind,
    summary: spec.summary,
    bytes: cursor.bytes,
    layers,
  };
}
