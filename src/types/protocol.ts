export type ProtocolCategory = 'core' | 'application' | 'security';

export type DeviceType =
  | 'client'
  | 'router'
  | 'switch'
  | 'internet'
  | 'dns'
  | 'server'
  | 'proxy'
  | 'ap'
  | 'firewall'
  | 'phone'
  | 'camera'
  | 'media'
  | 'mail'
  | 'plc'
  | 'auth'
  | 'vpn';

export type OsiLayerNum = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PacketColorKind =
  | 'dns'
  | 'tcp'
  | 'udp'
  | 'tls'
  | 'http'
  | 'control'
  | 'media'
  | 'vpn'
  | 'alert';

export interface TopologyNode {
  id: string;
  label: string;
  ip?: string;
  mac?: string;
  type: DeviceType;
  /** Isometric grid coordinates (e.g., x: -3..3, y: -3..3) */
  x: number;
  y: number;
}

export interface TopologyLink {
  from: string;
  to: string;
  kind?: 'wired' | 'wireless' | 'tunnel' | 'wan';
  label?: string;
}

export interface PacketField {
  name: string;
  value: string;
  description?: string;
  byteOffset: number;
  byteLength: number;
  children?: PacketField[];
}

export interface PacketLayer {
  id: string;
  name: string;
  summary: string;
  byteOffset: number;
  byteLength: number;
  fields: PacketField[];
}

export interface BuiltPacket {
  id: string;
  name: string;
  timestamp: string;
  fromNode: string;
  toNode: string;
  path: string[];
  colorKind: PacketColorKind;
  summary: string;
  bytes: number[];
  layers: PacketLayer[];
}

export interface EthernetSpec {
  srcMac?: string;
  dstMac?: string;
  etherType?: number; // default 0x0800
}

export interface Wifi80211Spec {
  frameType: string; // e.g., 'Authentication', 'Association Req', '4-Way EAPOL', 'Data'
  subtypeCode?: number;
  srcMac?: string;
  dstMac?: string;
  bssid?: string;
  seq?: number;
  protected?: boolean;
}

export interface PppoeSpec {
  code: 'PADI' | 'PADO' | 'PADR' | 'PADS' | 'SESSION';
  sessionId?: number;
  payloadProtocol?: number;
  tagSummary?: string;
}

export interface Ipv4Spec {
  srcIp: string;
  dstIp: string;
  protocol: number; // 1=ICMP, 2=IGMP, 6=TCP, 17=UDP, 50=ESP
  ttl?: number;
  id?: number;
  flags?: number;
}

export interface Ipv6Spec {
  srcIp: string;
  dstIp: string;
  nextHeader: number; // 6=TCP, 17=UDP, 58=ICMPv6
  hopLimit?: number;
}

export interface ArpSpec {
  opcode: 1 | 2; // 1=Request, 2=Reply
  senderMac: string;
  senderIp: string;
  targetMac: string;
  targetIp: string;
}

export interface IcmpSpec {
  type: number; // 8=Echo Req, 0=Echo Reply, 3=Dest Unreach, 11=Time Exceeded
  code?: number;
  identifier?: number;
  seq?: number;
  payloadText?: string;
}

export interface Icmpv6Spec {
  type: number; // 133=RS, 134=RA, 135=NS, 136=NA, 128=EchoReq, 129=EchoRep
  code?: number;
  targetAddr?: string;
  prefix?: string;
}

export interface IgmpSpec {
  version: 2 | 3;
  type: number; // 0x11=Query, 0x16=v2 Report, 0x17=Leave, 0x22=v3 Report
  groupIp: string;
}

export interface TcpSpec {
  srcPort: number;
  dstPort: number;
  seq: number;
  ack: number;
  flags: Array<'SYN' | 'ACK' | 'FIN' | 'PSH' | 'RST' | 'URG'>;
  window?: number;
}

export interface UdpSpec {
  srcPort: number;
  dstPort: number;
}

export interface DnsSpec {
  txId?: number;
  isResponse: boolean;
  qname: string;
  qtype: 'A' | 'AAAA' | 'HTTPS' | 'DNSKEY' | 'RRSIG' | 'TXT' | 'SRV' | 'NS' | 'DS';
  answerIp?: string;
  answerText?: string;
  ttl?: number;
  dnssecOk?: boolean;
  adFlag?: boolean;
  /** Referral: NS record placed in the Authority section (no Answer). */
  authorityNs?: { zone: string; ns: string };
}

export interface DhcpSpec {
  msgType: 'DISCOVER' | 'OFFER' | 'REQUEST' | 'ACK';
  xid?: number;
  clientMac?: string;
  yourIp?: string;
  serverIp?: string;
  /** Option 50 (Requested IP Address), used in DHCPREQUEST instead of yiaddr. */
  requestedIp?: string;
  subnetMask?: string;
  dnsIp?: string;
}

export interface NtpSpec {
  mode: 3 | 4; // 3=Client, 4=Server
  stratum?: number;
  precision?: number;
  txSeconds?: number;
}

export interface TlsSpec {
  recordType: 'Handshake' | 'ChangeCipherSpec' | 'ApplicationData' | 'Alert';
  handshakeType?: string;
  tlsVersion?: string; // e.g., 'TLS 1.3', 'TLS 1.2'
  sni?: string;
  cipherSuite?: string;
  alpn?: string;
  payloadSummary?: string;
  encryptedLength?: number;
}

export interface QuicSpec {
  headerForm: 'Long (Initial)' | 'Long (Handshake)' | 'Long (Initial + Handshake, coalesced)' | 'Short (1-RTT)';
  version?: string;
  dcid?: string;
  scid?: string;
  packetNumber?: number;
  frames: string[];
  payloadPreview?: string;
}

export interface BgpSpec {
  msgType: 'OPEN' | 'UPDATE' | 'KEEPALIVE' | 'NOTIFICATION';
  asn?: number;
  holdTime?: number;
  routerId?: string;
  nlriPrefix?: string;
  asPath?: string;
  nextHop?: string;
  /** Withdrawn Routes field; a withdraw-only UPDATE carries no path attributes or NLRI. */
  withdrawnPrefix?: string;
}

export interface Smb2Spec {
  command: 'NEGOTIATE' | 'SESSION_SETUP' | 'TREE_CONNECT' | 'CREATE' | 'READ' | 'WRITE';
  messageId?: number;
  sessionId?: string;
  treeId?: string;
  detail?: string;
}

export interface ModbusSpec {
  txId?: number;
  unitId?: number;
  functionCode: number; // 3=Read Holding Registers, 6=Write Single Register, 1=Read Coils
  functionName: string;
  isResponse?: boolean;
  startAddr?: number;
  quantityOrValue?: number;
  registerValues?: number[];
}

export interface Socks5Spec {
  phase: 'GREETING' | 'METHOD_SELECT' | 'AUTH' | 'CONNECT_REQ' | 'CONNECT_REP' | 'DATA';
  method?: string;
  targetHost?: string;
  targetPort?: number;
  status?: string;
}

export interface RadiusSpec {
  code: 'Access-Request' | 'Access-Challenge' | 'Access-Accept' | 'Access-Reject';
  identifier?: number;
  username?: string;
  nasIp?: string;
  eapMessage?: string;
}

export interface SshSpec {
  phase: 'BANNER' | 'KEXINIT' | 'KEX_ECDH' | 'NEWKEYS' | 'USERAUTH' | 'CHANNEL_DATA';
  banner?: string;
  detail?: string;
}

export interface RtmpSpec {
  phase: 'C0/C1' | 'S0/S1/S2' | 'C2' | 'CONNECT' | 'CREATE_STREAM' | 'PUBLISH' | 'VIDEO_DATA';
  appName?: string;
  streamKey?: string;
  chunkStreamId?: number;
  detail?: string;
}

export interface WireGuardSpec {
  msgType: 'Handshake Initiation' | 'Handshake Response' | 'Transport Data';
  senderIndex?: number;
  receiverIndex?: number;
  counter?: number;
  detail?: string;
}

export interface EspSpec {
  spi: number;
  sequence: number;
  ivHex?: string;
  encryptedSummary?: string;
}

export interface Ikev2Spec {
  exchangeType: 'IKE_SA_INIT' | 'IKE_AUTH';
  isResponse?: boolean;
  initiatorSpi?: string;
  responderSpi?: string;
  detail?: string;
}

export interface EapolSpec {
  messageNum: 'Message 1/4' | 'Message 2/4' | 'Message 3/4' | 'Message 4/4' | 'EAPOL-Start' | 'EAP-Identity';
  keyInfo?: string;
  noncePreview?: string;
  micPresent?: boolean;
}

export interface TextAppSpec {
  protocolName: string;
  summary: string;
  lines: string[];
  body?: string;
}

export interface StepPacketSpec {
  id: string;
  name: string;
  timestamp: string;
  fromNode: string;
  toNode: string;
  path: string[];
  colorKind: PacketColorKind;
  summary: string;
  l2?:
    | { kind: 'ethernet'; spec: EthernetSpec }
    | { kind: 'wifi80211'; spec: Wifi80211Spec }
    | { kind: 'pppoe'; spec: PppoeSpec };
  l3?:
    | { kind: 'ipv4'; spec: Ipv4Spec }
    | { kind: 'ipv6'; spec: Ipv6Spec }
    | { kind: 'arp'; spec: ArpSpec }
    | { kind: 'wireguard'; spec: WireGuardSpec }
    | { kind: 'esp'; spec: EspSpec };
  l4?:
    | { kind: 'tcp'; spec: TcpSpec }
    | { kind: 'udp'; spec: UdpSpec };
  app?:
    | { kind: 'icmp'; spec: IcmpSpec }
    | { kind: 'icmpv6'; spec: Icmpv6Spec }
    | { kind: 'igmp'; spec: IgmpSpec }
    | { kind: 'dns'; spec: DnsSpec }
    | { kind: 'dhcp'; spec: DhcpSpec }
    | { kind: 'ntp'; spec: NtpSpec }
    | { kind: 'tls'; spec: TlsSpec }
    | { kind: 'quic'; spec: QuicSpec }
    | { kind: 'bgp'; spec: BgpSpec }
    | { kind: 'smb2'; spec: Smb2Spec }
    | { kind: 'modbus'; spec: ModbusSpec }
    | { kind: 'socks5'; spec: Socks5Spec }
    | { kind: 'radius'; spec: RadiusSpec }
    | { kind: 'ssh'; spec: SshSpec }
    | { kind: 'rtmp'; spec: RtmpSpec }
    | { kind: 'ikev2'; spec: Ikev2Spec }
    | { kind: 'eapol'; spec: EapolSpec }
    | { kind: 'text'; spec: TextAppSpec };
}

export interface KeyValuePair {
  label: string;
  value: string;
}

export interface ProtocolStep {
  id: string;
  title: string;
  description: string;
  keyFields: KeyValuePair[];
  packets: StepPacketSpec[];
}

export interface ProtocolOverview {
  summary: string;
  osiLayer: string;
  defaultPort: string;
  transport: string;
  dataFormat: string;
  commonUses: string[];
  rfcLinks: Array<{ code: string; title: string; url: string }>;
}

export interface ProtocolDef {
  id: string;
  name: string;
  fullName: string;
  subtitle: string;
  category: ProtocolCategory;
  osiLayer: OsiLayerNum;
  nodes: TopologyNode[];
  links: TopologyLink[];
  steps: ProtocolStep[];
  overview: ProtocolOverview;
}

export interface ExamExpectedMessage {
  type: string;
  from: string;
  to: string;
  colorKind?: PacketColorKind;
}

export interface ExamScenario {
  id: string;
  protocolId: string;
  title: string;
  difficulty: '基礎' | '進階' | '實戰';
  goal: string;
  context: string;
  nodes: TopologyNode[];
  expectedLinks: Array<{ from: string; to: string }>;
  availableMessageTypes: string[];
  expectedMessages: ExamExpectedMessage[];
  hint: string;
  explanation: string;
}

export interface ExamUserMessage {
  id: string;
  type: string;
  from: string;
  to: string;
}

export interface ExamDraft {
  scenarioId: string;
  links: Array<{ from: string; to: string }>;
  messages: ExamUserMessage[];
  updatedAt: number;
}

export interface ExamAttempt {
  scenarioId: string;
  protocolId: string;
  passed: boolean;
  score: number;
  linkScore: number;
  messageScore: number;
  timestamp: number;
}

export type BitcoinSimulatorId =
  | 'payment-flow'
  | 'sha256-hash'
  | 'chain-tamper'
  | 'keys-schnorr'
  | 'utxo-builder'
  | 'tx-anatomy'
  | 'segwit-taproot'
  | 'mempool-relay'
  | 'rbf-cpfp'
  | 'merkle-proof'
  | 'pow-miner'
  | 'pool-shares'
  | 'stratum-v2'
  | 'subsidy-halving'
  | 'chain-reorg'
  | 'double-spend'
  | 'exchange-ledgers'
  | 'capstone-payment';

export interface BitcoinQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface BitcoinLessonDef {
  id: number;
  slug: string;
  unit: string;
  title: string;
  subtitle: string;
  duration: string;
  objectives: string[];
  sections: Array<{
    heading: string;
    body: string;
    highlight?: string;
  }>;
  simulatorId: BitcoinSimulatorId;
  simulatorTitle: string;
  simulatorHint: string;
  quiz: BitcoinQuizQuestion[];
}

export interface UserProgress {
  theme: 'dark' | 'light';
  completedProtocolSteps: Record<string, string[]>;
  completedProtocols: string[];
  examDrafts: Record<string, ExamDraft>;
  examAttempts: ExamAttempt[];
  passedScenarios: string[];
  completedBitcoinLessons: number[];
}
