import React from 'react';
import TenFrameSVG from './TenFrameSVG.jsx';
import BarModelSVG from './BarModelSVG.jsx';
import ClockSVG from './ClockSVG.jsx';
import RulerSVG from './RulerSVG.jsx';
import TriangleCountSVG from './TriangleCountSVG.jsx';
import BalanceScaleSVG from './BalanceScaleSVG.jsx';
import SolidShapesSVG from './SolidShapesSVG.jsx';
import NumberPyramidSVG from './NumberPyramidSVG.jsx';
import QuadrilateralCountSVG from './QuadrilateralCountSVG.jsx';
import ArrowChainSVG from './ArrowChainSVG.jsx';
import CollinearSVG from './CollinearSVG.jsx';

/**
 * Bộ hiển thị minh họa Toán học SVG sắc nét 100% từ dữ liệu:
 * ten-frame, bar-model, clock, column-card, polyline, balance-scale,
 * triangle-count, ruler, solid-shapes, number-pyramid, quad-count
 */
export default function MathVisual({ visual, compact = false }) {
  if (!visual || !visual.type) return null;

  switch (visual.type) {
    case 'ten-frame':
      return (
        <TenFrameSVG
          a={visual.a}
          b={visual.b}
          op={visual.op}
          mode={visual.mode}
          hideSecondGroup={visual.hideSecondGroup}
          targetTotal={visual.targetTotal}
          caption={visual.caption}
        />
      );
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
      return <BalanceScaleSVG {...visual} />;
    case 'triangle-count':
    case 'shape-count':
      return (
        <TriangleCountSVG
          variant={visual.variant}
          parts={visual.parts || 3}
          showNumbers={visual.showNumbers !== false}
          showLabels={visual.showLabels !== false}
          caption={visual.caption}
        />
      );
    case 'ruler':
      return <RulerSVG {...visual} />;
    case 'solid-shapes':
      return <SolidShapesSVG {...visual} />;
    case 'number-pyramid':
      return <NumberPyramidSVG {...visual} />;
    case 'quad-count':
      return <QuadrilateralCountSVG {...visual} />;
    case 'arrow-chain':
      return <ArrowChainSVG {...visual} />;
    case 'collinear':
      return <CollinearSVG {...visual} />;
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
  const headers =
    maxDigits === 4
      ? ['Nghìn', 'Trăm', 'Chục', 'Đ.vị']
      : maxDigits === 3
        ? ['Trăm', 'Chục', 'Đ.vị']
        : ['Chục', 'Đ.vị'];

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
  const coords =
    points.length >= 5
      ? [
          { x: 34, y: 94 },
          { x: 128, y: 34 },
          { x: 222, y: 90 },
          { x: 316, y: 34 },
          { x: 406, y: 90 },
        ]
      : [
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
