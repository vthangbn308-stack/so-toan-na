import React from 'react';
import MascotSVG from './MascotSVG.jsx';

/**
 * Góc phòng đọc SVG hiển thị các món đồ trang trí (Tầng 1) + Cảnh khung cửa sổ thời tiết (Tầng 2)
 * cùng nhân vật đồng hành đeo phụ kiện.
 */
export default function ReadingRoomSVG({
  mascot = 'cat',
  accessory = 'none',
  placedItems = ['rug'],
  weather = 'morning', // 'morning' | 'autumn' | 'rain' | 'night-lamp'
}) {
  const has = (id) => placedItems.includes(id);

  const skyPalette = {
    morning: { bg: '#E4F1FA', hill: '#CFE3D3' },
    autumn: { bg: '#F8DFC2', hill: '#DFB17E' },
    rain: { bg: '#CFDCE6', hill: '#9EB5B8' },
    'night-lamp': { bg: '#2B364E', hill: '#3D4C64' },
  }[weather] || { bg: '#E4F1FA', hill: '#CFE3D3' };

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <svg
        viewBox="0 0 640 310"
        className="w-full h-auto rounded-2xl border border-[var(--border-soft)]"
        role="img"
        aria-label="Góc phòng đọc của nhân vật"
      >
        {/* Tường & sàn gỗ dịu */}
        <rect x="0" y="0" width="640" height="225" fill={weather === 'night-lamp' ? '#F3EBDD' : 'var(--bg-paper)'} />
        <rect x="0" y="225" width="640" height="85" fill="#E5D8C3" />
        <line x1="0" y1="225" x2="640" y2="225" stroke="#CFC0A6" strokeWidth="3" />
        <line x1="0" y1="255" x2="640" y2="255" stroke="#DACBB2" strokeWidth="1.5" />
        <line x1="0" y1="285" x2="640" y2="285" stroke="#DACBB2" strokeWidth="1.5" />

        {/* Cửa sổ 4 cảnh thời tiết (Tầng 2) */}
        <g transform="translate(242 30)">
          <rect x="0" y="0" width="156" height="122" rx="14" fill={skyPalette.bg} stroke="#C2B59E" strokeWidth="5" />

          {weather === 'morning' && (
            <g>
              <circle cx="116" cy="34" r="14" fill="#F8DE94" />
              <ellipse cx="44" cy="34" rx="20" ry="8" fill="#FFFFFF" opacity="0.85" />
              <path d="M12 102 Q52 78 92 102 T146 98 L146 118 L12 118 Z" fill={skyPalette.hill} opacity="0.8" />
            </g>
          )}

          {weather === 'autumn' && (
            <g>
              <circle cx="78" cy="72" r="22" fill="#F2AE6B" opacity="0.9" />
              <path d="M12 104 Q56 86 100 104 T146 100 L146 118 L12 118 Z" fill={skyPalette.hill} />
              <ellipse cx="38" cy="40" rx="5" ry="2.5" fill="#D97352" transform="rotate(-20 38 40)" />
              <ellipse cx="118" cy="46" rx="5" ry="2.5" fill="#E29A48" transform="rotate(25 118 46)" />
              <ellipse cx="102" cy="28" rx="4" ry="2" fill="#D97352" transform="rotate(-10 102 28)" />
            </g>
          )}

          {weather === 'rain' && (
            <g>
              <ellipse cx="54" cy="32" rx="24" ry="11" fill="#A8BAC9" />
              <ellipse cx="104" cy="36" rx="26" ry="12" fill="#9BB0C2" />
              <g stroke="#6A8CA8" strokeWidth="2" strokeLinecap="round" opacity="0.75">
                <line x1="36" y1="54" x2="30" y2="70" />
                <line x1="62" y1="58" x2="56" y2="74" />
                <line x1="90" y1="54" x2="84" y2="70" />
                <line x1="118" y1="60" x2="112" y2="76" />
                <line x1="48" y1="84" x2="42" y2="98" />
                <line x1="104" y1="84" x2="98" y2="98" />
              </g>
              <path d="M12 106 Q54 92 102 106 T146 104 L146 118 L12 118 Z" fill={skyPalette.hill} />
            </g>
          )}

          {weather === 'night-lamp' && (
            <g>
              <path d="M114 24 A14 14 0 1 0 128 40 A10 10 0 1 1 114 24 Z" fill="#F9E3A0" />
              <circle cx="34" cy="32" r="2.2" fill="#FAF0C8" />
              <circle cx="58" cy="22" r="1.8" fill="#FAF0C8" />
              <circle cx="76" cy="42" r="2.4" fill="#FAF0C8" />
              <circle cx="46" cy="64" r="1.6" fill="#FAF0C8" />
              <circle cx="100" cy="68" r="2" fill="#FAF0C8" />
              <path d="M12 104 Q56 88 98 104 T146 102 L146 118 L12 118 Z" fill={skyPalette.hill} />
            </g>
          )}

          <line x1="78" y1="0" x2="78" y2="122" stroke="#C2B59E" strokeWidth="4" />
          <line x1="0" y1="61" x2="156" y2="61" stroke="#C2B59E" strokeWidth="4" />
          <rect x="-8" y="118" width="172" height="10" rx="5" fill="#D2C3A8" />
        </g>

        {/* Kệ sách gỗ */}
        {has('bookshelf') && (
          <g transform="translate(42 56)">
            <rect x="0" y="0" width="124" height="158" rx="10" fill="#D6B996" stroke="#8C7154" strokeWidth="2.4" />
            <rect x="10" y="12" width="104" height="40" rx="4" fill="#F6EFE6" />
            <rect x="10" y="60" width="104" height="40" rx="4" fill="#F6EFE6" />
            <rect x="10" y="108" width="104" height="38" rx="4" fill="#F6EFE6" />
            <rect x="18" y="20" width="14" height="32" rx="2" fill="#6B9A84" />
            <rect x="35" y="24" width="12" height="28" rx="2" fill="#E07A5F" />
            <rect x="50" y="18" width="15" height="34" rx="2" fill="#5B8FB9" />
            <rect x="70" y="26" width="13" height="26" rx="2" fill="#E6B84C" />
            <rect x="20" y="68" width="16" height="32" rx="2" fill="#C97B73" />
            <rect x="39" y="72" width="14" height="28" rx="2" fill="#7A9E9F" />
            <rect x="58" y="66" width="13" height="34" rx="2" fill="#6B9A84" />
          </g>
        )}

        {/* Khung tranh nhỏ */}
        {has('frame') && (
          <g transform="translate(458 42)">
            <rect x="0" y="0" width="116" height="90" rx="10" fill="#FFFFFF" stroke="#B59B7B" strokeWidth="5" />
            <rect x="10" y="10" width="96" height="70" rx="4" fill="var(--primary-soft)" />
            <path d="M58 22 L64 36 L79 38 L68 48 L71 62 L58 55 L45 62 L48 48 L37 38 L52 36 Z" fill="var(--accent)" />
          </g>
        )}

        {/* Thảm dệt */}
        {has('rug') && (
          <g>
            <ellipse cx="320" cy="264" rx="158" ry="29" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2.4" strokeDasharray="8 6" />
            <ellipse cx="320" cy="264" rx="122" ry="19" fill="#FFFFFF" opacity="0.45" />
          </g>
        )}

        {/* Chậu cây xanh */}
        {has('plant') && (
          <g transform="translate(176 168)">
            <path d="M26 42 C10 34 8 14 22 8 C28 18 30 28 28 42 Z" fill="#6B9A84" />
            <path d="M30 42 C46 32 48 12 34 6 C28 16 28 28 30 42 Z" fill="#5A8772" />
            <path d="M28 44 C18 26 24 4 28 0 C34 8 34 26 28 44 Z" fill="#7FB098" />
            <path d="M12 40 H44 L39 70 H17 Z" fill="#D4846A" stroke="#8C4E3A" strokeWidth="2" strokeLinejoin="round" />
            <rect x="9" y="36" width="38" height="8" rx="4" fill="#E0947A" stroke="#8C4E3A" strokeWidth="1.8" />
          </g>
        )}

        {/* Đệm ngồi */}
        {has('cushion') && (
          <g transform="translate(410 218)">
            <ellipse cx="46" cy="26" rx="44" ry="21" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.4" />
            <circle cx="46" cy="24" r="4" fill="var(--accent)" />
          </g>
        )}

        {/* Bàn học nhỏ */}
        <g transform="translate(466 186)">
          <rect x="0" y="0" width="124" height="14" rx="6" fill="#C9A882" stroke="#8C7154" strokeWidth="2" />
          <rect x="14" y="14" width="10" height="58" rx="3" fill="#B5936E" />
          <rect x="100" y="14" width="10" height="58" rx="3" fill="#B5936E" />
        </g>

        {/* Đèn bàn ánh vàng */}
        {has('lamp') && (
          <g transform="translate(534 114)">
            <circle cx="24" cy="40" r={weather === 'night-lamp' ? 54 : 34} fill="#FBE8A6" opacity={weather === 'night-lamp' ? 0.52 : 0.34} />
            <path d="M8 38 L16 14 H32 L40 38 Z" fill="#E8B954" stroke="#8C6B28" strokeWidth="2" strokeLinejoin="round" />
            <rect x="21" y="38" width="6" height="30" fill="#8C7154" />
            <ellipse cx="24" cy="70" rx="16" ry="5" fill="#8C7154" />
          </g>
        )}

        {/* Tách trà nóng */}
        {has('tea') && (
          <g transform="translate(476 160)">
            <path d="M10 2 Q12 -4 10 -8 M18 2 Q20 -4 18 -8" stroke="#A6998A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <path d="M26 11 C33 11 33 21 26 21" stroke="#5B8FB9" strokeWidth="2.6" fill="none" />
            <rect x="6" y="7" width="20" height="18" rx="5" fill="#8CB5D6" stroke="#3B6282" strokeWidth="2" />
            <rect x="3" y="24" width="26" height="4" rx="2" fill="#5B8FB9" />
          </g>
        )}
      </svg>

      {/* Nhân vật ngồi giữa căn phòng */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-[14%] pointer-events-none">
        <MascotSVG type={mascot} mood="happy" accessory={accessory} size={112} />
      </div>
    </div>
  );
}
