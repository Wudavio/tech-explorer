import React from 'react';
import type { K8sNodeKind } from '../../types/k8s';

export const K8sIsometricNode: React.FC<{ kind: K8sNodeKind; selected?: boolean }> = ({
  kind,
  selected,
}) => {
  const stroke = selected ? 'var(--accent-step)' : '#1c2028';
  const sw = selected ? 2 : 1.4;

  switch (kind) {
    case 'kubectl':
    case 'client':
      return (
        <g transform="translate(-24, -28)">
          <polygon points="10,4 38,0 42,20 14,24" fill="#dde1e7" stroke={stroke} strokeWidth={sw} />
          <polygon points="13,7 36,3 39,18 16,21" fill="#1f2a3a" />
          <line x1="17" y1="10" x2="31" y2="8" stroke="#8fb4f0" strokeWidth="1.5" />
          <line x1="18" y1="14" x2="27" y2="13" stroke="#de8a61" strokeWidth="1.5" />
          <polygon points="14,24 42,20 48,30 18,35" fill="#eef0f3" stroke={stroke} strokeWidth={sw} />
        </g>
      );

    case 'apiserver':
      return (
        <g transform="translate(-22, -30)">
          {/* Hexagonal K8s API Hub */}
          <polygon points="22,2 40,12 40,32 22,42 4,32 4,12" fill="#4b73b8" stroke={stroke} strokeWidth={sw} />
          <polygon points="22,8 34,15 34,29 22,36 10,29 10,15" fill="#233a63" stroke="#8fb4f0" strokeWidth="1.2" />
          <circle cx="22" cy="22" r="4" fill="#8fb4f0" />
        </g>
      );

    case 'etcd':
      return (
        <g transform="translate(-20, -30)">
          {/* Cylinder stack */}
          <ellipse cx="20" cy="34" rx="16" ry="7" fill="#7f57b8" stroke={stroke} strokeWidth={sw} />
          <rect x="4" y="14" width="32" height="20" fill="#9a74d1" stroke={stroke} strokeWidth={sw} />
          <ellipse cx="20" cy="14" rx="16" ry="7" fill="#c7b0ea" stroke={stroke} strokeWidth={sw} />
          <line x1="6" y1="24" x2="34" y2="24" stroke="#472a73" strokeWidth="1.3" />
        </g>
      );

    case 'scheduler':
    case 'controller':
      return (
        <g transform="translate(-22, -28)">
          <polygon
            points="4,14 22,6 42,14 24,22"
            fill={kind === 'scheduler' ? '#e2be69' : '#82c897'}
            stroke={stroke}
            strokeWidth={sw}
          />
          <polygon points="4,14 24,22 24,36 4,28" fill="#c9ced6" stroke={stroke} strokeWidth={sw} />
          <polygon points="24,22 42,14 42,28 24,36" fill="#9aa2ae" stroke={stroke} strokeWidth={sw} />
          <circle cx="14" cy="24" r="2.2" fill="#232832" />
          <circle cx="22" cy="14" r="3" fill="#232832" />
        </g>
      );

    case 'node':
      return (
        <g transform="translate(-24, -34)">
          <polygon points="4,10 24,2 44,10 24,18" fill="#d8dce3" stroke={stroke} strokeWidth={sw} />
          <polygon points="4,10 24,18 24,44 4,36" fill="#e6e9ee" stroke={stroke} strokeWidth={sw} />
          <polygon points="24,18 44,10 44,36 24,44" fill="#a8b0bc" stroke={stroke} strokeWidth={sw} />
          <line x1="9" y1="20" x2="19" y2="24" stroke="#4a5463" strokeWidth="1.7" />
          <line x1="9" y1="26" x2="19" y2="30" stroke="#4a5463" strokeWidth="1.7" />
          <circle cx="10" cy="15" r="1.8" fill="#63d488" />
        </g>
      );

    case 'pod':
      return (
        <g transform="translate(-20, -26)">
          {/* Isometric Cube Pod */}
          <polygon points="20,2 38,11 20,20 2,11" fill="#de8a61" stroke={stroke} strokeWidth={sw} />
          <polygon points="2,11 20,20 20,38 2,29" fill="#c96436" stroke={stroke} strokeWidth={sw} />
          <polygon points="20,20 38,11 38,29 20,38" fill="#9b4b25" stroke={stroke} strokeWidth={sw} />
          <circle cx="20" cy="11" r="2.5" fill="#fff5ee" />
        </g>
      );

    case 'service':
    case 'ingress':
      return (
        <g transform="translate(-22, -24)">
          <polygon
            points="4,14 22,6 40,14 22,22"
            fill={kind === 'ingress' ? '#e57da8' : '#6cc5b8'}
            stroke={stroke}
            strokeWidth={sw}
          />
          <polygon points="4,14 22,22 22,31 4,23" fill="#b4d5ce" stroke={stroke} strokeWidth={sw} />
          <polygon points="22,22 40,14 40,23 22,31" fill="#88b1a9" stroke={stroke} strokeWidth={sw} />
        </g>
      );

    case 'coredns':
    case 'metrics':
    case 'registry':
      return (
        <g transform="translate(-20, -32)">
          <polygon
            points="4,10 20,2 38,10 22,18"
            fill={kind === 'coredns' ? '#69a7e8' : kind === 'metrics' ? '#63d488' : '#c48342'}
            stroke={stroke}
            strokeWidth={sw}
          />
          <polygon points="4,10 22,18 22,40 4,32" fill="#dadee5" stroke={stroke} strokeWidth={sw} />
          <polygon points="22,18 38,10 38,32 22,40" fill="#a0a8b4" stroke={stroke} strokeWidth={sw} />
        </g>
      );

    case 'storage':
      return (
        <g transform="translate(-20, -28)">
          <ellipse cx="20" cy="30" rx="16" ry="7" fill="#467a9c" stroke={stroke} strokeWidth={sw} />
          <rect x="4" y="12" width="32" height="18" fill="#639ec4" stroke={stroke} strokeWidth={sw} />
          <ellipse cx="20" cy="12" rx="16" ry="7" fill="#a2cfe8" stroke={stroke} strokeWidth={sw} />
        </g>
      );
  }
};
