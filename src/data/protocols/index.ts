import type { ProtocolCategory, ProtocolDef } from '../../types/protocol';
import { CORE_PROTOCOLS } from './coreProtocols';
import { APP_PROTOCOLS_A } from './appProtocolsA';
import { APP_PROTOCOLS_B } from './appProtocolsB';
import { SECURITY_PROTOCOLS } from './securityProtocols';

export const ALL_PROTOCOLS: ProtocolDef[] = [
  ...CORE_PROTOCOLS,
  ...APP_PROTOCOLS_A,
  ...APP_PROTOCOLS_B,
  ...SECURITY_PROTOCOLS,
];

export const PROTOCOL_MAP: Record<string, ProtocolDef> = Object.fromEntries(
  ALL_PROTOCOLS.map((p) => [p.id, p])
);

export const CATEGORY_META: Record<
  ProtocolCategory,
  { id: ProtocolCategory; label: string; description: string }
> = {
  core: {
    id: 'core',
    label: '網路核心',
    description: 'L2–L4 傳輸、定址、路由與無線網路基礎協定',
  },
  application: {
    id: 'application',
    label: '應用層',
    description: '網頁、即時影音、電子郵件、代理與工業控制協定',
  },
  security: {
    id: 'security',
    label: '安全協定',
    description: '加密通訊、身份驗證、無線安全與 VPN 隧道技術',
  },
};
