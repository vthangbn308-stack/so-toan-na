import React from 'react';

/**
 * Tháp số 3–4 tầng tham số hóa (Pha mở rộng HK2):
 * - mode="add-up": ô trên = tổng 2 ô liền dưới (`rows` từ đỉnh xuống đáy: 1, 2, 3, 4 ô).
 * - mode="sub-down": ô dưới = hiệu 2 ô liền trên (trái >= phải; `rows` từ trên xuống đáy: 4, 3, 2, 1 ô).
 * - Đánh dấu nổi bật ô ẩn (`?`, `A`, `B`).
 * - Sắc nét trên mọi bảng màu, Đêm Sepia và bản in PDF đen trắng.
 */
export default function NumberPyramidSVG({
  mode = 'add-up',
  rows = [
    ['B'],
    [140, 186],
    [56, 84, 'A'],
    [26, 30, 54, 48],
  ],
  caption = '',
}) {
  const safeRows = Array.isArray(rows) ? rows.slice(0, 4) : [];
  const maxCols = Math.max(1, ...safeRows.map((r) => (Array.isArray(r) ? r.length : 1)));
  const cellW = 72;
  const cellH = 38;
  const gapX = 8;
  const gapY = 10;
  const topPad = 24;
  const padX = 20;

  const viewW = maxCols * cellW + (maxCols - 1) * gapX + padX * 2;
  const viewH = topPad + safeRows.length * cellH + Math.max(0, safeRows.length - 1) * gapY + 14;

  const ruleText =
    mode === 'sub-down'
      ? 'Quy luật: Ô dưới = Hiệu 2 ô liền trên (trái − phải)'
      : 'Quy luật: Ô trên = Tổng 2 ô liền dưới';

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full max-w-[360px] h-auto"
        role="img"
        aria-label={`Tháp số ${safeRows.length} tầng`}
      >
        <text
          x={viewW / 2}
          y="15"
          textAnchor="middle"
          fontSize="11"
          fontWeight="800"
          fill="var(--text-secondary)"
        >
          {ruleText}
        </text>

        {safeRows.map((row, rIdx) => {
          const cols = Array.isArray(row) ? row : [];
          const rowW = cols.length * cellW + Math.max(0, cols.length - 1) * gapX;
          const startX = (viewW - rowW) / 2;
          const y = topPad + rIdx * (cellH + gapY);

          return (
            <g key={rIdx}>
              {cols.map((val, cIdx) => {
                const x = startX + cIdx * (cellW + gapX);
                const strVal = String(val ?? '');
                const isUnknown = strVal === '?' || /^[A-Z]$/.test(strVal);

                return (
                  <g key={`${rIdx}-${cIdx}`}>
                    <rect
                      x={x}
                      y={y}
                      width={cellW}
                      height={cellH}
                      rx="10"
                      fill={isUnknown ? 'var(--warning-bg)' : 'var(--bg-surface)'}
                      stroke={isUnknown ? 'var(--accent)' : 'var(--primary)'}
                      strokeWidth={isUnknown ? '2.4' : '1.8'}
                      strokeDasharray={isUnknown ? '5 3' : undefined}
                    />
                    <text
                      x={x + cellW / 2}
                      y={y + cellH / 2 + 5}
                      textAnchor="middle"
                      fontSize={isUnknown ? '17' : '15'}
                      fontWeight="900"
                      fill={isUnknown ? 'var(--accent-ink)' : 'var(--text-main)'}
                    >
                      {strVal}
                    </text>
                  </g>
                );
              })}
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
