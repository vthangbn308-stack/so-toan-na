import React from 'react';
import { TRIANGLE_VARIANT_ANSWERS } from './visualConstants.js';

/**
 * Hình đếm tam giác ghép tham số hóa:
 * - Mặc định (`variant="fan"`): tam giác lớn cân đối chia đáy làm `parts` phần (2..5) -> k*(k+1)/2 hình.
 * - `variant="interior-median"`: tam giác lớn ABC có nét AD xuống đáy BC, điểm O trên AD nối tới B, C
 *   -> kiểm chứng toán học ĐÚNG 8 hình tam giác (AOB, AOC, BOD, COD, ABD, ACD, OBC, ABC).
 */
export { TRIANGLE_VARIANT_ANSWERS };

export default function TriangleCountSVG({
  variant = 'fan',
  parts = 3,
  showNumbers = true,
  showLabels = true,
  caption = '',
}) {
  if (variant === 'interior-median') {
    const viewW = 340;
    const viewH = 176;
    const A = { x: 170, y: 24 };
    const B = { x: 46, y: 150 };
    const C = { x: 294, y: 150 };
    const D = { x: 170, y: 150 };
    const O = { x: 170, y: 98 };

    const pts = [
      { pt: A, label: 'A', dx: 0, dy: -10 },
      { pt: B, label: 'B', dx: -14, dy: 6 },
      { pt: C, label: 'C', dx: 14, dy: 6 },
      { pt: D, label: 'D', dx: 0, dy: 19 },
      { pt: O, label: 'O', dx: 14, dy: -6 },
    ];

    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="w-full max-w-[330px] h-auto"
          role="img"
          aria-label="Hình tam giác ABC có trung tuyến AD và điểm O bên trong nối tới B và C"
        >
          <polygon
            points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`}
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1={A.x} y1={A.y} x2={D.x} y2={D.y} stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
          <line x1={O.x} y1={O.y} x2={B.x} y2={B.y} stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
          <line x1={O.x} y1={O.y} x2={C.x} y2={C.y} stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />

          {pts.map(({ pt, label, dx, dy }) => (
            <g key={label}>
              <circle cx={pt.x} cy={pt.y} r="3.8" fill="var(--accent)" />
              {showLabels && (
                <text
                  x={pt.x + dx}
                  y={pt.y + dy}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill="var(--text-main)"
                >
                  {label}
                </text>
              )}
            </g>
          ))}
        </svg>

        {caption && (
          <p className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] text-center">
            {caption}
          </p>
        )}
      </div>
    );
  }

  const k = Math.max(2, Math.min(5, Number(parts) || 3));
  const viewW = 340;
  const viewH = 162;
  const apexX = viewW / 2;
  const apexY = 18;
  const baseLeft = 28;
  const baseRight = viewW - 28;
  const baseY = 144;
  const segW = (baseRight - baseLeft) / k;

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full max-w-[320px] h-auto"
        role="img"
        aria-label={`Hình tam giác lớn được chia thành ${k} tam giác nhỏ chung đỉnh`}
      >
        <polygon
          points={`${apexX},${apexY} ${baseLeft},${baseY} ${baseRight},${baseY}`}
          fill="var(--primary-soft)"
          stroke="var(--primary)"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {Array.from({ length: k - 1 }).map((_, idx) => {
          const bx = baseLeft + segW * (idx + 1);
          return (
            <line
              key={idx}
              x1={apexX}
              y1={apexY}
              x2={bx}
              y2={baseY}
              stroke="var(--primary)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          );
        })}

        {showNumbers &&
          Array.from({ length: k }).map((_, idx) => {
            const cx = baseLeft + segW * (idx + 0.5);
            const labelX = cx * 0.88 + apexX * 0.12;
            const labelY = baseY - 22;
            return (
              <text
                key={idx}
                x={labelX}
                y={labelY}
                textAnchor="middle"
                fontSize={k >= 5 ? '13' : '15'}
                fontWeight="800"
                fill={idx % 2 === 1 ? 'var(--accent-ink)' : 'var(--primary-ink)'}
              >
                {idx + 1}
              </text>
            );
          })}

        <circle cx={apexX} cy={apexY} r="3.5" fill="var(--accent)" />
        {Array.from({ length: k + 1 }).map((_, idx) => (
          <circle
            key={idx}
            cx={baseLeft + segW * idx}
            cy={baseY}
            r="3"
            fill="var(--primary)"
          />
        ))}
      </svg>

      {caption && (
        <p className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] text-center">
          {caption}
        </p>
      )}
    </div>
  );
}
