import React from 'react';
import type { DeviceType } from '../../types/protocol';

interface Props {
  type: DeviceType;
  selected?: boolean;
}

export const IsometricDevice: React.FC<Props> = ({ type, selected }) => {
  const stroke = selected ? 'var(--accent-step)' : '#1c2028';
  const strokeWidth = selected ? 2 : 1.4;

  switch (type) {
    case 'client':
      return (
        <g transform="translate(-24, -28)">
          {/* Laptop screen */}
          <polygon
            points="10,4 38,0 42,20 14,24"
            fill="#dde1e7"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <polygon points="13,7 36,3 39,18 16,21" fill="#1f2a3a" />
          {/* Code lines */}
          <line x1="17" y1="10" x2="31" y2="8" stroke="#8fb4f0" strokeWidth="1.5" />
          <line x1="18" y1="14" x2="28" y2="13" stroke="#de8a61" strokeWidth="1.5" />
          {/* Base */}
          <polygon
            points="14,24 42,20 48,30 18,35"
            fill="#eef0f3"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <polygon
            points="18,35 48,30 48,33 18,38"
            fill="#b8bec8"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        </g>
      );

    case 'router':
    case 'vpn':
      return (
        <g transform="translate(-24, -26)">
          {/* Antennas */}
          <line x1="14" y1="14" x2="12" y2="0" stroke="#8fb4f0" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="34" y1="11" x2="36" y2="-2" stroke="#8fb4f0" strokeWidth="2.4" strokeLinecap="round" />
          {/* Isometric router box */}
          <polygon points="6,18 24,10 44,16 26,24" fill={type === 'vpn' ? '#cfe0ec' : '#eef0f3'} stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="6,18 26,24 26,33 6,27" fill={type === 'vpn' ? '#8fb2ca' : '#c9ced6'} stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="26,24 44,16 44,25 26,33" fill={type === 'vpn' ? '#6b91ac' : '#9ea6b2'} stroke={stroke} strokeWidth={strokeWidth} />
          {/* Status LEDs */}
          <circle cx="13" cy="24" r="1.6" fill="#63d488" />
          <circle cx="18" cy="25.5" r="1.6" fill="#de8a61" />
          {type === 'vpn' && (
            <circle cx="25" cy="17" r="4" fill="#2f5fa8" stroke="#fff" strokeWidth="1" />
          )}
        </g>
      );

    case 'ap':
      return (
        <g transform="translate(-22, -24)">
          <ellipse cx="22" cy="20" rx="19" ry="10" fill="#eef0f3" stroke={stroke} strokeWidth={strokeWidth} />
          <path d="M 22 20 L 41 20 A 19 10 0 0 1 3 20 Z" fill="#c4cad3" stroke={stroke} strokeWidth={strokeWidth} />
          <path d="M 14 10 Q 22 4 30 10" fill="none" stroke="#8fb4f0" strokeWidth="2" strokeLinecap="round" />
          <path d="M 10 6 Q 22 -2 34 6" fill="none" stroke="#8fb4f0" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <circle cx="22" cy="18" r="2.2" fill="#63d488" />
        </g>
      );

    case 'switch':
      return (
        <g transform="translate(-24, -22)">
          <polygon points="4,14 24,6 46,14 26,22" fill="#dce4dc" stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="4,14 26,22 26,31 4,23" fill="#adbda9" stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="26,22 46,14 46,23 26,31" fill="#899c87" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="10" y1="20" x2="21" y2="24" stroke="#63d488" strokeWidth="2" strokeDasharray="2 2" />
        </g>
      );

    case 'internet':
      return (
        <g transform="translate(-28, -24)">
          <path
            d="M 14 28 C 6 28 3 22 6 16 C 8 11 14 10 17 12 C 20 6 31 5 36 11 C 42 10 49 14 48 21 C 51 25 46 29 40 29 Z"
            fill="#eef2ec"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <ellipse cx="27" cy="19" rx="9" ry="6" fill="none" stroke="#3c7352" strokeWidth="1.4" />
          <line x1="18" y1="19" x2="36" y2="19" stroke="#3c7352" strokeWidth="1.2" />
          <line x1="27" y1="13" x2="27" y2="25" stroke="#3c7352" strokeWidth="1.2" />
        </g>
      );

    case 'dns':
    case 'auth':
    case 'server':
    case 'proxy':
    case 'mail':
    case 'media':
    case 'plc': {
      const topFill =
        type === 'dns'
          ? '#4b73b8'
          : type === 'auth'
          ? '#7f57b8'
          : type === 'proxy'
          ? '#c48342'
          : type === 'mail'
          ? '#4b8d7a'
          : type === 'media'
          ? '#b4527d'
          : type === 'plc'
          ? '#6f7c85'
          : '#d8dce3';
      return (
        <g transform="translate(-20, -34)">
          {/* Server Tower */}
          <polygon points="4,10 20,2 38,10 22,18" fill={topFill} stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="4,10 22,18 22,44 4,36" fill="#dadee5" stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="22,18 38,10 38,36 22,44" fill="#a0a8b4" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Drive bays */}
          <line x1="8" y1="18" x2="18" y2="23" stroke="#4d6053" strokeWidth="1.6" />
          <line x1="8" y1="24" x2="18" y2="29" stroke="#4d6053" strokeWidth="1.6" />
          <line x1="8" y1="30" x2="18" y2="35" stroke="#4d6053" strokeWidth="1.6" />
          <circle cx="9" cy="15" r="1.5" fill="#63d488" />
        </g>
      );
    }

    case 'firewall':
      return (
        <g transform="translate(-22, -30)">
          <polygon points="4,12 22,4 40,12 22,20" fill="#de8a61" stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="4,12 22,20 22,38 4,30" fill="#c96436" stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="22,20 40,12 40,30 22,38" fill="#9d4b26" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="4" y1="21" x2="22" y2="29" stroke="#f5dfd0" strokeWidth="1.1" />
          <line x1="22" y1="29" x2="40" y2="21" stroke="#f5dfd0" strokeWidth="1.1" />
        </g>
      );

    case 'phone':
      return (
        <g transform="translate(-18, -26)">
          <rect x="6" y="4" width="24" height="32" rx="4" fill="#dce3d8" stroke={stroke} strokeWidth={strokeWidth} />
          <rect x="10" y="8" width="16" height="10" rx="2" fill="#1f2a3a" />
          <circle cx="14" cy="24" r="1.5" fill="#4d6053" />
          <circle cx="18" cy="24" r="1.5" fill="#4d6053" />
          <circle cx="22" cy="24" r="1.5" fill="#4d6053" />
          <circle cx="14" cy="29" r="1.5" fill="#4d6053" />
          <circle cx="18" cy="29" r="1.5" fill="#4d6053" />
          <circle cx="22" cy="29" r="1.5" fill="#4d6053" />
        </g>
      );

    case 'camera':
      return (
        <g transform="translate(-22, -24)">
          <polygon points="6,12 30,6 38,16 14,22" fill="#e5ebe1" stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="6,12 14,22 14,30 6,20" fill="#b7c4b4" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="34" cy="14" r="5" fill="#233329" stroke="#8fb4f0" strokeWidth="1.5" />
          <circle cx="34" cy="14" r="2" fill="#de8a61" />
        </g>
      );
  }
};
