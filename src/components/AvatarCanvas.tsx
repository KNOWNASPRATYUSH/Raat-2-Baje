import React from 'react';
import type { AvatarConfig } from '../types/game';

interface AvatarCanvasProps {
  avatar: AvatarConfig;
  age: number;
  mentalPeace?: number;
  size?: number;
}

export const AvatarCanvas: React.FC<AvatarCanvasProps> = ({
  avatar,
  age,
  mentalPeace = 75,
  size = 160,
}) => {
  const isChild = age < 13;
  const isMature = age >= 32;
  const isStressed = mentalPeace < 40;
  const isHappy = mentalPeace >= 70;

  const renderHair = () => {
    const color = avatar.hairColor;
    switch (avatar.hairStyle) {
      case 'champi':
        return (
          <path
            d="M 55 72 C 55 38, 145 38, 145 72 C 135 55, 110 52, 100 56 C 85 52, 65 55, 55 72 Z"
            fill={color}
          />
        );
      case 'spiky':
        return (
          <path
            d="M 54 74 L 58 46 L 74 54 L 84 34 L 100 48 L 118 32 L 128 52 L 142 44 L 146 74 C 135 58, 65 58, 54 74 Z"
            fill={color}
          />
        );
      case 'sidepart':
        return (
          <path
            d="M 54 76 C 52 40, 148 36, 146 76 C 138 56, 115 52, 95 62 C 80 54, 62 60, 54 76 Z"
            fill={color}
          />
        );
      case 'messy':
        return (
          <path
            d="M 52 78 C 48 38, 152 38, 148 78 C 140 60, 126 66, 114 54 C 102 64, 86 52, 74 64 C 64 58, 56 68, 52 78 Z"
            fill={color}
          />
        );
      case 'fade':
        return (
          <path
            d="M 56 70 C 56 42, 144 42, 144 70 L 140 58 C 122 50, 78 50, 60 58 Z"
            fill={color}
          />
        );
      case 'receding':
        return (
          <path
            d="M 56 76 C 56 54, 72 46, 84 52 C 94 46, 106 46, 116 52 C 128 46, 144 54, 144 76 C 138 62, 124 58, 100 58 C 76 58, 62 62, 56 76 Z"
            fill={color}
          />
        );
    }
  };

  const renderOutfit = () => {
    const c = avatar.outfitColor;
    switch (avatar.outfit) {
      case 'uniform':
        return (
          <g>
            <path d="M 42 195 C 42 152, 158 152, 158 195 Z" fill="#f5f5f4" />
            <polygon points="90,154 100,174 110,154" fill="#e7e5e4" />
            <polygon points="96,158 104,158 106,195 94,195" fill="#991b1b" />
          </g>
        );
      case 'hoodie':
        return (
          <g>
            <path d="M 40 195 C 40 150, 160 150, 160 195 Z" fill={c} />
            <path d="M 74 152 Q 100 172 126 152" fill="none" stroke="#1c1917" strokeWidth="3" opacity="0.4" />
            <line x1="88" y1="164" x2="88" y2="188" stroke="#fafaf9" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="112" y1="164" x2="112" y2="188" stroke="#fafaf9" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'formal':
        return (
          <g>
            <path d="M 40 195 C 40 150, 160 150, 160 195 Z" fill={c} />
            <polygon points="84,150 100,172 116,150" fill="#ffffff" opacity="0.9" />
            <polygon points="96,156 104,156 105,195 95,195" fill="#1e293b" />
          </g>
        );
      case 'kurta':
        return (
          <g>
            <path d="M 40 195 C 40 150, 160 150, 160 195 Z" fill={c} />
            <line x1="100" y1="154" x2="100" y2="195" stroke="#fef3c7" strokeWidth="2" opacity="0.7" />
            <circle cx="100" cy="166" r="2" fill="#fef3c7" />
            <circle cx="100" cy="178" r="2" fill="#fef3c7" />
          </g>
        );
      case 'tshirt':
      default:
        return (
          <g>
            <path d="M 42 195 C 42 152, 158 152, 158 195 Z" fill={c} />
            <path d="M 80 154 Q 100 168 120 154" fill="none" stroke="#1c1917" strokeWidth="2.5" opacity="0.3" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className="rounded-2xl bg-gradient-to-b from-amber-500/15 via-stone-900 to-stone-950 border border-stone-700/60 shadow-inner"
    >
      {/* Subtle aura */}
      <circle cx="100" cy="96" r="68" fill="rgba(245, 158, 11, 0.06)" />

      {/* Outfit */}
      {renderOutfit()}

      {/* Neck */}
      <rect x="86" y="130" width="28" height="28" rx="10" fill={avatar.skinTone} />
      <path d="M 86 138 Q 100 146 114 138" fill="rgba(0,0,0,0.12)" />

      {/* Ears */}
      <circle cx="56" cy="96" r="9" fill={avatar.skinTone} />
      <circle cx="144" cy="96" r="9" fill={avatar.skinTone} />

      {/* Head */}
      <rect
        x="58"
        y="48"
        width="84"
        height={isChild ? 88 : 94}
        rx={isChild ? 40 : 36}
        fill={avatar.skinTone}
      />

      {/* Kaala teeka behind ear for childhood */}
      {isChild && <circle cx="62" cy="110" r="2.2" fill="#1c1917" opacity="0.7" />}

      {/* Hair */}
      {renderHair()}

      {/* Graying temples for mature age */}
      {isMature && (
        <g opacity="0.7">
          <rect x="57" y="70" width="5" height="12" rx="2" fill="#d6d3d1" />
          <rect x="138" y="70" width="5" height="12" rx="2" fill="#d6d3d1" />
        </g>
      )}

      {/* Eyebrows */}
      <path
        d={isStressed ? 'M 72 80 Q 81 84 88 80' : 'M 72 80 Q 80 76 88 80'}
        fill="none"
        stroke="#1c1917"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d={isStressed ? 'M 112 80 Q 119 84 128 80' : 'M 112 80 Q 120 76 128 80'}
        fill="none"
        stroke="#1c1917"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Eyes */}
      <circle cx="80" cy="92" r="4.5" fill="#1c1917" />
      <circle cx="120" cy="92" r="4.5" fill="#1c1917" />
      <circle cx="81.5" cy="90.5" r="1.4" fill="#ffffff" />
      <circle cx="121.5" cy="90.5" r="1.4" fill="#ffffff" />

      {/* Under-eye dark circles when stressed */}
      {isStressed && (
        <g opacity="0.35">
          <path d="M 73 99 Q 80 103 87 99" fill="none" stroke="#44403c" strokeWidth="2" />
          <path d="M 113 99 Q 120 103 127 99" fill="none" stroke="#44403c" strokeWidth="2" />
        </g>
      )}

      {/* Glasses */}
      {avatar.glasses && (
        <g stroke="#292524" strokeWidth="2.6" fill="rgba(255,255,255,0.08)">
          <rect x="67" y="83" width="26" height="18" rx="5" />
          <rect x="107" y="83" width="26" height="18" rx="5" />
          <line x1="93" y1="91" x2="107" y2="91" />
        </g>
      )}

      {/* Nose */}
      <path d="M 100 94 L 97 108 L 103 109" fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="2.2" strokeLinecap="round" />

      {/* Facial Hair (Age 17+) */}
      {age >= 17 && avatar.facialHair === 'stubble' && (
        <path
          d="M 65 112 Q 100 144 135 112 Q 132 138 100 140 Q 68 138 65 112 Z"
          fill={avatar.hairColor}
          opacity="0.22"
        />
      )}
      {age >= 17 && avatar.facialHair === 'beard' && (
        <path
          d="M 62 108 Q 100 152 138 108 Q 136 144 100 146 Q 64 144 62 108 Z"
          fill={avatar.hairColor}
          opacity="0.88"
        />
      )}
      {age >= 17 && avatar.facialHair === 'mustache' && (
        <path
          d="M 84 115 Q 100 109 116 115 Q 100 119 84 115 Z"
          fill={avatar.hairColor}
        />
      )}

      {/* Mouth */}
      {isHappy ? (
        <path
          d="M 88 120 Q 100 130 112 120"
          fill="none"
          stroke="#1c1917"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : isStressed ? (
        <path
          d="M 89 124 Q 100 118 111 124"
          fill="none"
          stroke="#1c1917"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ) : (
        <line
          x1="90"
          y1="122"
          x2="110"
          y2="122"
          stroke="#1c1917"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};
