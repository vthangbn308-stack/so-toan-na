import React from 'react';

export const MASCOTS = [
  { id: 'cat', name: 'Mèo đeo kính', shortName: 'Mèo Kính', desc: 'Điềm đạm, mê giải đố Toán cùng bé' },
  { id: 'owl', name: 'Cú nhỏ', shortName: 'Cú Nhỏ', desc: 'Tinh mắt, hay phát hiện bẫy đề bài' },
  { id: 'rabbit', name: 'Thỏ cầm bút', shortName: 'Thỏ Bút', desc: 'Chăm chỉ, luôn cổ vũ bé từng bước' },
];

export function getMascotInfo(id) {
  return MASCOTS.find((m) => m.id === id) || MASCOTS[0];
}

/**
 * 3 Nhân vật đồng hành vẽ SVG phẳng tối giản + 3 biểu cảm (normal | happy | thinking)
 * + Hỗ trợ gắn Phụ kiện Tầng 1: glasses | bow | scarf | beret | star-pin
 */
export default function MascotSVG({
  type = 'cat',
  mood = 'normal',
  accessory = 'none',
  size = 76,
  className = '',
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={getMascotInfo(type).name}
    >
      <circle cx="60" cy="64" r="49" fill="var(--primary-soft)" />

      {/* Biểu cảm phụ nhẹ nhàng */}
      {mood === 'happy' && (
        <g>
          <path
            d="M101 23 L103.5 28.5 L109 30 L103.5 32 L101 37.5 L98.5 32 L93 30 L98.5 28.5 Z"
            fill="var(--accent)"
          />
          <circle cx="19" cy="32" r="3.5" fill="var(--primary)" opacity="0.7" />
        </g>
      )}
      {mood === 'thinking' && (
        <g fill="var(--primary)">
          <circle cx="96" cy="34" r="3" opacity="0.6" />
          <circle cx="104" cy="24" r="4.5" opacity="0.85" />
        </g>
      )}

      {type === 'cat' && <CatFace mood={mood} accentGlasses={accessory === 'glasses'} />}
      {type === 'owl' && <OwlFace mood={mood} withGlasses={accessory === 'glasses'} />}
      {type === 'rabbit' && <RabbitFace mood={mood} withGlasses={accessory === 'glasses'} />}

      {/* Phụ kiện Tầng 1 gắn tinh tế */}
      {accessory === 'bow' && (
        <g transform="translate(74 28) rotate(14)">
          <ellipse cx="-7" cy="0" rx="8" ry="5.5" fill="#E07A5F" stroke="#3D3834" strokeWidth="1.8" />
          <ellipse cx="7" cy="0" rx="8" ry="5.5" fill="#E07A5F" stroke="#3D3834" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="3.6" fill="#F6C8B8" stroke="#3D3834" strokeWidth="1.6" />
        </g>
      )}

      {accessory === 'scarf' && (
        <g>
          <path
            d="M34 90 Q60 100 86 90 L88 101 Q60 110 32 101 Z"
            fill="#6B9A84"
            stroke="#2E4A3D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="68" y="95" width="12" height="16" rx="4" fill="#5A8772" stroke="#2E4A3D" strokeWidth="1.8" />
          <line x1="71" y1="103" x2="77" y2="103" stroke="#FAF8F4" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {accessory === 'beret' && (
        <g transform="translate(60 26)">
          <path
            d="M-24 6 C-26 -8 -8 -16 10 -12 C24 -9 28 2 22 8 Q0 12 -24 6 Z"
            fill="#C97B73"
            stroke="#3D3834"
            strokeWidth="2"
          />
          <path d="M2 -14 L5 -19" stroke="#3D3834" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {accessory === 'star-pin' && (
        <g transform="translate(24 85)">
          <circle cx="0" cy="0" r="11" fill="#FCF5E6" stroke="#D69635" strokeWidth="2" />
          <path
            d="M0 -6.5 L2 -1.8 L7 -1.2 L3.2 2.2 L4.3 7 L0 4.5 L-4.3 7 L-3.2 2.2 L-7 -1.2 L-2 -1.8 Z"
            fill="#D69635"
          />
        </g>
      )}
    </svg>
  );
}

function CatFace({ mood, accentGlasses }) {
  const frameColor = accentGlasses ? '#D69635' : '#2C5040';
  return (
    <g>
      <path d="M32 46 L27 20 L51 34 Z" fill="#F3D8BD" stroke="#3D3834" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M88 46 L93 20 L69 34 Z" fill="#F3D8BD" stroke="#3D3834" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M34 40 L32 27 L45 35 Z" fill="#E8A99D" />
      <path d="M86 40 L88 27 L75 35 Z" fill="#E8A99D" />

      <ellipse cx="60" cy="66" rx="34" ry="30" fill="#F8E4CE" stroke="#3D3834" strokeWidth="2.5" />
      <path d="M55 38 V44 M60 37 V46 M65 38 V44" stroke="#C99A73" strokeWidth="2.4" strokeLinecap="round" />

      <circle cx="46" cy="64" r="10.5" fill="#FFFFFF" fillOpacity="0.55" stroke={frameColor} strokeWidth={accentGlasses ? '3' : '2.4'} />
      <circle cx="74" cy="64" r="10.5" fill="#FFFFFF" fillOpacity="0.55" stroke={frameColor} strokeWidth={accentGlasses ? '3' : '2.4'} />
      <line x1="56.5" y1="64" x2="63.5" y2="64" stroke={frameColor} strokeWidth="2.5" />

      {mood === 'happy' ? (
        <g stroke="#2B303A" strokeWidth="2.5" strokeLinecap="round">
          <path d="M41 65 Q46 59 51 65" />
          <path d="M69 65 Q74 59 79 65" />
        </g>
      ) : mood === 'thinking' ? (
        <g>
          <circle cx="47.5" cy="62.5" r="2.8" fill="#2B303A" />
          <circle cx="75.5" cy="62.5" r="2.8" fill="#2B303A" />
          <line x1="40" y1="53" x2="51" y2="55" stroke="#3D3834" strokeWidth="2" strokeLinecap="round" />
          <line x1="69" y1="55" x2="80" y2="52" stroke="#3D3834" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="46" cy="64" r="3" fill="#2B303A" />
          <circle cx="74" cy="64" r="3" fill="#2B303A" />
          <circle cx="47.2" cy="62.7" r="1" fill="#FFFFFF" />
          <circle cx="75.2" cy="62.7" r="1" fill="#FFFFFF" />
        </g>
      )}

      <ellipse cx="35" cy="74" rx="4.5" ry="2.6" fill="#E5988E" opacity={mood === 'happy' ? '0.65' : '0.35'} />
      <ellipse cx="85" cy="74" rx="4.5" ry="2.6" fill="#E5988E" opacity={mood === 'happy' ? '0.65' : '0.35'} />
      <polygon points="57,72 63,72 60,75.5" fill="#D97B73" />
      {mood === 'happy' ? (
        <path d="M53 78 Q60 85 67 78" stroke="#3D3834" strokeWidth="2.3" strokeLinecap="round" fill="none" />
      ) : mood === 'thinking' ? (
        <path d="M56 80 Q60 78.5 64 80" stroke="#3D3834" strokeWidth="2.1" strokeLinecap="round" />
      ) : (
        <path d="M54 78 Q57 81.5 60 78 Q63 81.5 66 78" stroke="#3D3834" strokeWidth="2.1" strokeLinecap="round" fill="none" />
      )}
      <g stroke="#3D3834" strokeWidth="1.7" strokeLinecap="round" opacity="0.6">
        <line x1="22" y1="69" x2="31" y2="70" />
        <line x1="23" y1="75" x2="31" y2="74" />
        <line x1="89" y1="70" x2="98" y2="69" />
        <line x1="89" y1="74" x2="97" y2="75" />
      </g>
    </g>
  );
}

function OwlFace({ mood, withGlasses }) {
  return (
    <g>
      <rect x="27" y="30" width="66" height="67" rx="33" fill="#C7A78B" stroke="#3D3834" strokeWidth="2.5" />
      <path d="M35 37 L28 24 L45 32" fill="#B59275" stroke="#3D3834" strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M85 37 L92 24 L75 32" fill="#B59275" stroke="#3D3834" strokeWidth="2.3" strokeLinejoin="round" />
      <ellipse cx="60" cy="81" rx="21" ry="15" fill="#F8EFE4" />
      <path d="M51 79 Q54 82 57 79 M63 79 Q66 82 69 79" stroke="#C7A78B" strokeWidth="2" strokeLinecap="round" />

      <circle cx="46" cy="56" r="13" fill="#FAF8F4" stroke="#3D3834" strokeWidth="2.1" />
      <circle cx="74" cy="56" r="13" fill="#FAF8F4" stroke="#3D3834" strokeWidth="2.1" />

      {mood === 'happy' ? (
        <g stroke="#2B303A" strokeWidth="2.5" strokeLinecap="round">
          <path d="M40 57 Q46 50 52 57" />
          <path d="M68 57 Q74 50 80 57" />
        </g>
      ) : mood === 'thinking' ? (
        <g>
          <circle cx="48" cy="54" r="3.4" fill="#2B303A" />
          <circle cx="76" cy="54" r="3.4" fill="#2B303A" />
          <line x1="39" y1="45" x2="53" y2="47" stroke="#3D3834" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="46" cy="56" r="3.5" fill="#2B303A" />
          <circle cx="74" cy="56" r="3.5" fill="#2B303A" />
          <circle cx="47.3" cy="54.5" r="1.2" fill="#FFFFFF" />
          <circle cx="75.3" cy="54.5" r="1.2" fill="#FFFFFF" />
        </g>
      )}

      {withGlasses && (
        <g stroke="#D69635" strokeWidth="2.8" fill="none">
          <circle cx="46" cy="56" r="11" />
          <circle cx="74" cy="56" r="11" />
          <line x1="57" y1="56" x2="63" y2="56" />
        </g>
      )}

      <polygon points="55,63 65,63 60,72" fill="#E6A54B" stroke="#3D3834" strokeWidth="2" strokeLinejoin="round" />
    </g>
  );
}

function RabbitFace({ mood, withGlasses }) {
  return (
    <g>
      <rect x="37" y="13" width="16" height="40" rx="8" fill="#FFFFFF" stroke="#3D3834" strokeWidth="2.5" />
      <rect x="67" y="13" width="16" height="40" rx="8" fill="#FFFFFF" stroke="#3D3834" strokeWidth="2.5" />
      <rect x="41.5" y="19" width="7" height="27" rx="3.5" fill="#F2C6C2" />
      <rect x="71.5" y="19" width="7" height="27" rx="3.5" fill="#F2C6C2" />

      <ellipse cx="60" cy="70" rx="31" ry="27" fill="#FFFFFF" stroke="#3D3834" strokeWidth="2.5" />

      {mood === 'happy' ? (
        <g stroke="#2B303A" strokeWidth="2.5" strokeLinecap="round">
          <path d="M43 68 Q48 62 53 68" />
          <path d="M67 68 Q72 62 77 68" />
        </g>
      ) : mood === 'thinking' ? (
        <g>
          <circle cx="49" cy="66" r="3" fill="#2B303A" />
          <circle cx="73" cy="66" r="3" fill="#2B303A" />
          <line x1="66" y1="58" x2="77" y2="56" stroke="#3D3834" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="48" cy="67" r="3.2" fill="#2B303A" />
          <circle cx="72" cy="67" r="3.2" fill="#2B303A" />
          <circle cx="49.2" cy="65.7" r="1.1" fill="#FFFFFF" />
          <circle cx="73.2" cy="65.7" r="1.1" fill="#FFFFFF" />
        </g>
      )}

      {withGlasses && (
        <g stroke="#D69635" strokeWidth="2.6" fill="#FFFFFF" fillOpacity="0.35">
          <circle cx="48" cy="67" r="9.5" />
          <circle cx="72" cy="67" r="9.5" />
          <line x1="57.5" y1="67" x2="62.5" y2="67" />
        </g>
      )}

      <ellipse cx="38" cy="75" rx="4.5" ry="2.6" fill="#F0A6A0" opacity={mood === 'happy' ? '0.7' : '0.4'} />
      <ellipse cx="82" cy="75" rx="4.5" ry="2.6" fill="#F0A6A0" opacity={mood === 'happy' ? '0.7' : '0.4'} />
      <ellipse cx="60" cy="74" rx="3.2" ry="2.2" fill="#E07A5F" />
      {mood === 'happy' ? (
        <path d="M53 79 Q60 86 67 79" stroke="#3D3834" strokeWidth="2.3" strokeLinecap="round" fill="none" />
      ) : mood === 'thinking' ? (
        <circle cx="60" cy="81" r="2" fill="#3D3834" />
      ) : (
        <path d="M55 79 Q57.5 82 60 79 Q62.5 82 65 79" stroke="#3D3834" strokeWidth="2.1" strokeLinecap="round" fill="none" />
      )}

      <g transform="translate(88 68) rotate(22)">
        <rect x="0" y="0" width="8" height="24" rx="2" fill="#E8B954" stroke="#3D3834" strokeWidth="1.7" />
        <polygon points="0,24 8,24 4,31" fill="#F7DEC4" stroke="#3D3834" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="0" y="-4" width="8" height="5" rx="1.5" fill="#E07A5F" stroke="#3D3834" strokeWidth="1.5" />
      </g>
    </g>
  );
}
