import React from 'react';
import TenFrameSVG from './TenFrameSVG.jsx';
import BarModelSVG from './BarModelSVG.jsx';
import ClockSVG from './ClockSVG.jsx';

/**
 * Bộ hiển thị minh họa Toán học SVG sắc nét 100% từ dữ liệu:
 * ten-frame, bar-model, clock, column-card, polyline, balance-scale, shape-count
 */
export default function MathVisual({ visual, compact = false }) {
  if (!visual || !visual.type) return null;

  switch (visual.type) {
    case 'ten-frame':
      return <TenFrameSVG a={visual.a} b={visual.b} op={visual.op} caption={visual.caption} />;
    case 'bar-model':
      return <BarModelSVG {...visual} />;
    case 'clock':
      return (
        <ClockSVG
          hour={visual.hour}
          minute={visual.minute}
          size={compact ? 144 : 168}
          caption={visual.caption}
        />
      );
    case 'column-card':
      return <ColumnCardVisual {...visual} />;
    case 'polyline':
      return <PolylineVisual {...visual} />;
    case 'balance-scale':
      return <BalanceScaleVisual {...visual} />;
    case 'shape-count':
      return <ShapeCountVisual {...visual} />;
    default:
      return null;
  }
}

function ColumnCardVisual({ a, b, op = '+', showAnswer = false, caption = '' }) {
  const ans = op === '+' ? a + b : a - b;
  const maxDigits = Math.max(String(a).length, String(b).length, String(ans).length);
  const pad = (n) => String(n).padStart(maxDigits, ' ').split('');
  const dA = pad(a);
  const dB = pad(b);
  const dR = pad(ans);
  const headers = maxDigits === 3 ? ['Trăm', 'Chục', 'Đ.vị'] : ['Chục', 'Đ.vị'];

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-6 py-4">
        <div
          className="grid items-center text-center tabular-nums"
          style={{ gridTemplateColumns: `28px repeat(${maxDigits}, 36px)` }}
        >
          <span />
          {headers.map((h) => (
            <span key={h} className="text-[11px] font-bold text-[var(--text-muted)] pb-1">
              {h}
            </span>
          ))}

          <span />
          {dA.map((ch, i) => (
            <span key={`a-${i}`} className="text-2xl font-extrabold text-[var(--text-main)]">
              {ch.trim()}
            </span>
          ))}

          <span className="text-2xl font-extrabold text-[var(--accent)]">{op}</span>
          {dB.map((ch, i) => (
            <span key={`b-${i}`} className="text-2xl font-extrabold text-[var(--text-main)]">
              {ch.trim()}
            </span>
          ))}

          <div
            className="my-1.5 border-t-2 border-[var(--text-main)]"
            style={{ gridColumn: `1 / span ${maxDigits + 1}` }}
          />

          <span />
          {dR.map((ch, i) => (
            <span key={`r-${i}`} className="text-2xl font-extrabold text-[var(--primary-ink)]">
              {showAnswer ? ch.trim() : '?'}
            </span>
          ))}
        </div>
      </div>
      {caption && <p className="text-sm font-bold text-[var(--primary-ink)] text-center">{caption}</p>}
    </div>
  );
}

function PolylineVisual({ points = ['A', 'B', 'C', 'D'], lengths = [14, 25, 16], unit = 'cm' }) {
  const coords = [
    { x: 42, y: 96 },
    { x: 148, y: 34 },
    { x: 280, y: 88 },
    { x: 396, y: 32 },
  ];
  return (
    <svg viewBox="0 0 440 124" className="w-full max-w-[430px] h-auto" role="img" aria-label="Hình đường gấp khúc">
      {lengths.map((len, i) => {
        const p1 = coords[i];
        const p2 = coords[i + 1];
        if (!p1 || !p2) return null;
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const offsetY = i % 2 === 0 ? -12 : 18;
        return (
          <g key={i}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
            <rect x={mx - 28} y={my + offsetY - 12} width="56" height="20" rx="10" fill="var(--bg-surface)" stroke="var(--border-strong)" strokeWidth="1.4" />
            <text x={mx} y={my + offsetY + 2} textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--accent-ink)">
              {len} {unit}
            </text>
          </g>
        );
      })}
      {points.map((pt, i) => {
        const c = coords[i];
        if (!c) return null;
        return (
          <g key={pt}>
            <circle cx={c.x} cy={c.y} r="6" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2" />
            <text x={c.x} y={c.y > 60 ? c.y + 20 : c.y - 12} textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--text-main)">
              {pt}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function FruitIcon({ kind, cx, cy }) {
  if (kind === 'orange') {
    return (
      <g>
        <circle cx={cx} cy={cy} r="12" fill="#E8985E" stroke="#8C4F20" strokeWidth="1.8" />
        <ellipse cx={cx + 3} cy={cy - 13} rx="4" ry="2" fill="#6B9A84" />
      </g>
    );
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r="12" fill="#D96B6B" stroke="#7A2D2D" strokeWidth="1.8" />
      <path d={`M ${cx} ${cy - 12} Q ${cx + 2} ${cy - 18} ${cx + 6} ${cy - 17}`} stroke="#5A8772" strokeWidth="2" strokeLinecap="round" fill="none" />
    </g>
  );
}

function BalanceRow({ items, rightValue, label }) {
  return (
    <svg viewBox="0 0 300 92" className="w-full max-w-[270px] h-auto">
      {/* Trụ tam giác */}
      <polygon points="150,54 134,84 166,84" fill="var(--border-strong)" />
      {/* Thanh đòn cân ngang */}
      <line x1="42" y1="54" x2="258" y2="54" stroke="var(--text-main)" strokeWidth="3.5" strokeLinecap="round" />
      {/* Đĩa trái & đĩa phải */}
      <line x1="30" y1="50" x2="108" y2="50" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
      <line x1="192" y1="50" x2="270" y2="50" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />

      {items.map((kind, i) => {
        const startX = items.length === 1 ? 69 : 52 + i * 34;
        return <FruitIcon key={i} kind={kind} cx={startX} cy={34} />;
      })}

      <rect x="210" y="18" width="42" height="30" rx="8" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2" />
      <text x="231" y="38" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--primary-ink)">
        {rightValue}
      </text>
      {label && (
        <text x="150" y="14" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-muted)">
          {label}
        </text>
      )}
    </svg>
  );
}

function BalanceScaleVisual({ leftItems = ['apple', 'apple'], rightValue = 10, secondLeftItems = null, secondRightValue = null, caption = '' }) {
  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="flex flex-wrap items-center justify-center gap-4 w-full">
        <BalanceRow items={leftItems} rightValue={rightValue} label="Cân 1" />
        {secondLeftItems && (
          <BalanceRow items={secondLeftItems} rightValue={secondRightValue} label="Cân 2" />
        )}
      </div>
      {caption && <p className="text-sm font-bold text-[var(--primary-ink)] text-center">{caption}</p>}
    </div>
  );
}

function ShapeCountVisual({ caption = '' }) {
  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg viewBox="0 0 320 154" className="w-full max-w-[300px] h-auto" role="img" aria-label="Hình tam giác chia 3 phần">
        <polygon
          points="160,16 32,138 288,138"
          fill="var(--primary-soft)"
          stroke="var(--primary)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <line x1="160" y1="16" x2="117" y2="138" stroke="var(--primary)" strokeWidth="2.6" />
        <line x1="160" y1="16" x2="203" y2="138" stroke="var(--primary)" strokeWidth="2.6" />

        <text x="98" y="114" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--primary-ink)">1</text>
        <text x="160" y="114" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--accent-ink)">2</text>
        <text x="222" y="114" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--primary-ink)">3</text>
      </svg>
      {caption && <p className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] text-center">{caption}</p>}
    </div>
  );
}
