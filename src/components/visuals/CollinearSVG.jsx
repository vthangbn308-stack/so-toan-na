import React from 'react';
import { COLLINEAR_SEGMENT_ANSWERS, LINE_TYPE_LABELS } from './visualConstants.js';

/**
 * Hình học Điểm – Đoạn thẳng – Đường thẳng – Đường cong – Đường gấp khúc (Toán Lớp 2 Cuối HK1):
 * - mode="segments": đoạn thẳng có 3, 4 hoặc 5 điểm thẳng hàng (đếm 3, 6 hoặc 10 đoạn thẳng).
 * - mode="three-collinear": 5 điểm A, B, C, D, E với DUY NHẤT 1 bộ 3 điểm nằm trên đường thẳng vẽ sẵn.
 * - mode="line-type": vẽ rõ 1 trong 4 hình (`segment`, `line`, `curve`, `polyline`).
 */
export { COLLINEAR_SEGMENT_ANSWERS, LINE_TYPE_LABELS };

export default function CollinearSVG({
  mode = 'segments',
  points = ['A', 'B', 'C', 'D'],
  collinear = ['A', 'B', 'C'],
  lineType = 'segment',
  labels = null,
  caption = '',
}) {
  if (mode === 'segments') {
    const pts = Array.isArray(points) && points.length >= 3 ? points.slice(0, 5) : ['A', 'B', 'C', 'D'];
    const n = pts.length;
    const viewW = 380;
    const viewH = 92;
    const xStart = 42;
    const xEnd = 338;
    const yLine = 58;
    const step = (xEnd - xStart) / (n - 1);

    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="w-full max-w-[370px] h-auto"
          role="img"
          aria-label={`Đoạn thẳng gồm ${n} điểm ${pts.join(', ')}`}
        >
          <rect
            x="8"
            y="8"
            width={viewW - 16}
            height={viewH - 16}
            rx="16"
            fill="var(--bg-subtle)"
            stroke="var(--border-soft)"
            strokeWidth="1.5"
          />
          <line
            x1={xStart}
            y1={yLine}
            x2={xEnd}
            y2={yLine}
            stroke="var(--primary)"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          {pts.map((label, idx) => {
            const cx = xStart + idx * step;
            return (
              <g key={label}>
                <circle
                  cx={cx}
                  cy={yLine}
                  r="6"
                  fill="var(--accent)"
                  stroke="var(--bg-surface)"
                  strokeWidth="2.2"
                />
                <text
                  x={cx}
                  y={yLine - 16}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="800"
                  fill="var(--text-main)"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
        {caption && (
          <p className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] text-center">
            {caption}
          </p>
        )}
      </div>
    );
  }

  if (mode === 'three-collinear') {
    const allPts = Array.isArray(points) && points.length === 5 ? points : ['A', 'B', 'C', 'D', 'E'];
    const onLine = Array.isArray(collinear) && collinear.length === 3 ? collinear : allPts.slice(0, 3);
    const offLine = allPts.filter((p) => !onLine.includes(p)).slice(0, 2);

    const viewW = 380;
    const viewH = 148;
    // Đường thẳng nghiêng nhẹ đi qua đúng 3 điểm onLine
    const lx1 = 28;
    const ly1 = 108;
    const lx2 = 352;
    const ly2 = 44;
    const lerp = (t) => ({
      x: lx1 + (lx2 - lx1) * t,
      y: ly1 + (ly2 - ly1) * t,
    });
    const lineCoords = [lerp(0.16), lerp(0.5), lerp(0.84)];
    // 2 điểm nằm lệch hẳn trên và dưới đường thẳng (đảm bảo không thẳng hàng với bất kỳ cặp nào)
    const offCoords = [
      { x: 112, y: 34, dy: -11 },
      { x: 266, y: 122, dy: 20 },
    ];

    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="w-full max-w-[370px] h-auto"
          role="img"
          aria-label={`Hình 5 điểm ${allPts.join(', ')} trong đó có 3 điểm thẳng hàng`}
        >
          <rect
            x="8"
            y="8"
            width={viewW - 16}
            height={viewH - 16}
            rx="16"
            fill="var(--bg-subtle)"
            stroke="var(--border-soft)"
            strokeWidth="1.5"
          />
          <line
            x1={lx1}
            y1={ly1}
            x2={lx2}
            y2={ly2}
            stroke="var(--primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {onLine.map((label, idx) => {
            const pt = lineCoords[idx];
            return (
              <g key={label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="5.8"
                  fill="var(--accent)"
                  stroke="var(--bg-surface)"
                  strokeWidth="2"
                />
                <text
                  x={pt.x - 4}
                  y={pt.y - 12}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="800"
                  fill="var(--text-main)"
                >
                  {label}
                </text>
              </g>
            );
          })}
          {offLine.map((label, idx) => {
            const pt = offCoords[idx];
            return (
              <g key={label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="5.8"
                  fill="var(--primary)"
                  stroke="var(--bg-surface)"
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={pt.y + pt.dy}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="800"
                  fill="var(--text-main)"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
        {caption && (
          <p className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] text-center">
            {caption}
          </p>
        )}
      </div>
    );
  }

  // mode === 'line-type'
  const viewW = 360;
  const viewH = 120;
  const lbls = Array.isArray(labels) ? labels : null;

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full max-w-[350px] h-auto"
        role="img"
        aria-label={`Minh họa ${LINE_TYPE_LABELS[lineType] || 'hình học'}`}
      >
        <rect
          x="8"
          y="8"
          width={viewW - 16}
          height={viewH - 16}
          rx="16"
          fill="var(--bg-subtle)"
          stroke="var(--border-soft)"
          strokeWidth="1.5"
        />

        {lineType === 'segment' && (
          <g>
            <line x1="78" y1="68" x2="282" y2="68" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="78" cy="68" r="6" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2" />
            <circle cx="282" cy="68" r="6" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2" />
            <text x="78" y="48" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--text-main)">
              {lbls?.[0] || 'A'}
            </text>
            <text x="282" y="48" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--text-main)">
              {lbls?.[1] || 'B'}
            </text>
          </g>
        )}

        {lineType === 'line' && (
          <g>
            {/* Kéo dài vượt qua hẳn 2 điểm C, D để phân biệt với đoạn thẳng */}
            <line x1="28" y1="68" x2="332" y2="68" stroke="var(--primary)" strokeWidth="3.6" strokeLinecap="round" />
            <circle cx="116" cy="68" r="5.5" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2" />
            <circle cx="244" cy="68" r="5.5" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2" />
            <text x="116" y="48" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--text-main)">
              {lbls?.[0] || 'C'}
            </text>
            <text x="244" y="48" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--text-main)">
              {lbls?.[1] || 'D'}
            </text>
          </g>
        )}

        {lineType === 'curve' && (
          <path
            d="M 42 84 C 110 16, 232 118, 318 38"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
        )}

        {lineType === 'polyline' && (
          <g>
            <polyline
              points="46,84 128,36 226,86 314,38"
              fill="none"
              stroke="var(--primary)"
              strokeWidth="4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {[
              { x: 46, y: 84, dy: 20, l: lbls?.[0] || 'M' },
              { x: 128, y: 36, dy: -11, l: lbls?.[1] || 'N' },
              { x: 226, y: 86, dy: 20, l: lbls?.[2] || 'P' },
              { x: 314, y: 38, dy: -11, l: lbls?.[3] || 'Q' },
            ].map((p) => (
              <g key={p.l}>
                <circle cx={p.x} cy={p.y} r="5.5" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2" />
                <text x={p.x} y={p.y + p.dy} textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--text-main)">
                  {p.l}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
      {caption && (
        <p className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] text-center">
          {caption}
        </p>
      )}
    </div>
  );
}
