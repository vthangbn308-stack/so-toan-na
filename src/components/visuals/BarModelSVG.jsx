import React from 'react';

/**
 * Tách nhãn dài bên phải ngoặc tổng thành tối đa 2 dòng để không bao giờ tràn viewBox.
 */
function splitTotalLines(text = '') {
  const clean = String(text || '').trim();
  if (clean.length <= 13) return [clean];
  const eqIdx = clean.indexOf('=');
  if (eqIdx > 0 && eqIdx < clean.length - 1) {
    return [clean.slice(0, eqIdx).trim(), clean.slice(eqIdx).trim()];
  }
  const words = clean.split(/\s+/);
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

/**
 * Sơ đồ đoạn thẳng (BarModelSVG) trực quan chuẩn Toán tiểu học
 * Hỗ trợ:
 *  - mode: 'part-whole' (tìm số bí ẩn, ghép tròn chục, bài toán xếp hàng)
 *  - mode: 'compare-one' (nhiều hơn / ít hơn 1 bước)
 *  - mode: 'compare-total' (nhiều hơn / ít hơn rồi tính tổng 2 bước)
 * Luôn đảm bảo lề phải an toàn ≥ 20px, không bao giờ cắt chữ.
 */
export default function BarModelSVG({
  mode = 'part-whole',
  wholeLabel = '',
  parts = [],
  row1 = null,
  row2 = null,
  totalQuestion = '',
  caption = '',
}) {
  if (mode === 'part-whole') {
    const totalVal = parts.reduce((acc, p) => acc + Math.max(1, Number(p.value) || 1), 0);
    const width = 460;
    const padX = 24;
    const barW = width - padX * 2;
    let cursorX = padX;

    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox={`0 0 ${width} 104`}
          className="w-full max-w-[460px] h-auto"
          role="img"
          aria-label="Sơ đồ đoạn thẳng phần và toàn thể"
        >
          {wholeLabel && (
            <g>
              <path
                d={`M ${padX} 34 Q ${padX} 24 ${padX + 12} 24 L ${width / 2 - 8} 24 Q ${width / 2} 24 ${width / 2} 18 Q ${width / 2} 24 ${width / 2 + 8} 24 L ${width - padX - 12} 24 Q ${width - padX} 24 ${width - padX} 34`}
                fill="none"
                stroke="var(--text-secondary)"
                strokeWidth="1.8"
              />
              <text
                x={width / 2}
                y="14"
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill="var(--text-main)"
              >
                {wholeLabel}
              </text>
            </g>
          )}

          {parts.map((p, idx) => {
            const segW = (Math.max(1, Number(p.value) || 1) / totalVal) * barW;
            const x = cursorX;
            cursorX += segW;
            const isHl = Boolean(p.highlight);
            return (
              <g key={idx}>
                <rect
                  x={x + 1}
                  y="42"
                  width={Math.max(28, segW - 2)}
                  height="42"
                  rx="8"
                  fill={isHl ? 'var(--accent-soft)' : 'var(--primary-soft)'}
                  stroke={isHl ? 'var(--accent)' : 'var(--primary)'}
                  strokeWidth="2"
                />
                <text
                  x={x + segW / 2}
                  y="68"
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="800"
                  fill={isHl ? 'var(--accent-ink)' : 'var(--primary-ink)'}
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>
        {caption && (
          <p className="text-sm font-bold text-[var(--primary-ink)] text-center tabular-nums">
            {caption}
          </p>
        )}
      </div>
    );
  }

  // So sánh 2 đoạn (1 bước hoặc 2 bước tính tổng)
  const v1 = Math.max(1, Number(row1?.value) || 10);
  const v2 = Math.max(1, Number(row2?.value) || 10);
  const maxV = Math.max(v1, v2);
  const hasTotal = mode === 'compare-total' && Boolean(totalQuestion);

  const width = 520;
  const labelW = 98;
  const rightPad = hasTotal ? 168 : 28;
  const maxBarW = width - labelW - rightPad; // 254px khi hasTotal
  const w1 = Math.max(54, (v1 / maxV) * maxBarW);
  const w2 = Math.max(54, (v2 / maxV) * maxBarW);
  const shorterW = Math.min(w1, w2);
  const longerW = Math.max(w1, w2);
  const totalLines = hasTotal ? splitTotalLines(totalQuestion) : [];
  const textStartX = labelW + maxBarW + 34; // ~386px, còn 134px tới mép phải (520)

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${width} 126`}
        className="w-full max-w-[520px] h-auto"
        role="img"
        aria-label="Sơ đồ đoạn thẳng so sánh"
      >
        {/* Hàng 1 */}
        <text
          x={labelW - 10}
          y="40"
          textAnchor="end"
          fontSize="13"
          fontWeight="700"
          fill="var(--text-main)"
        >
          {row1?.label}
        </text>
        <rect
          x={labelW}
          y="18"
          width={w1}
          height="34"
          rx="8"
          fill="var(--primary-soft)"
          stroke="var(--primary)"
          strokeWidth="2"
        />
        <text
          x={labelW + w1 / 2}
          y="40"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill="var(--primary-ink)"
        >
          {row1?.value}
        </text>

        {/* Hàng 2 */}
        <text
          x={labelW - 10}
          y="96"
          textAnchor="end"
          fontSize="13"
          fontWeight="700"
          fill="var(--text-main)"
        >
          {row2?.label}
        </text>
        <rect
          x={labelW}
          y="74"
          width={w2}
          height="34"
          rx="8"
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <text
          x={labelW + w2 / 2}
          y="96"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill="var(--accent-ink)"
        >
          {row2?.ask || mode === 'compare-total' ? '?' : row2?.value}
        </text>

        {/* Đường gióng nét đứt & nhãn phần chênh lệch */}
        {Math.abs(w1 - w2) > 8 && row2?.diffText && (
          <g>
            <line
              x1={labelW + shorterW}
              y1="16"
              x2={labelW + shorterW}
              y2="110"
              stroke="var(--text-muted)"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
            <rect
              x={labelW + shorterW + (longerW - shorterW) / 2 - 22}
              y="53"
              width="44"
              height="20"
              rx="10"
              fill="var(--bg-surface)"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
            <text
              x={labelW + shorterW + (longerW - shorterW) / 2}
              y="67"
              textAnchor="middle"
              fontSize="12"
              fontWeight="800"
              fill="var(--accent-ink)"
            >
              {row2.diffText}
            </text>
          </g>
        )}

        {/* Ngoặc tổng 2 hàng cho toán lời văn 2 bước — tách 2 dòng an toàn, lề phải >= 20px */}
        {hasTotal && (
          <g>
            <path
              d={`M ${labelW + maxBarW + 10} 22 Q ${labelW + maxBarW + 20} 22 ${labelW + maxBarW + 20} 36 L ${labelW + maxBarW + 20} 54 Q ${labelW + maxBarW + 20} 63 ${labelW + maxBarW + 28} 63 Q ${labelW + maxBarW + 20} 63 ${labelW + maxBarW + 20} 72 L ${labelW + maxBarW + 20} 92 Q ${labelW + maxBarW + 20} 106 ${labelW + maxBarW + 10} 106`}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2"
            />
            {totalLines.length === 1 ? (
              <text
                x={textStartX}
                y="67"
                textAnchor="start"
                fontSize="12.5"
                fontWeight="800"
                fill="var(--primary-ink)"
              >
                {totalLines[0]}
              </text>
            ) : (
              <text
                x={textStartX}
                y="58"
                textAnchor="start"
                fontSize="12.5"
                fontWeight="800"
                fill="var(--primary-ink)"
              >
                <tspan x={textStartX} dy="0">
                  {totalLines[0]}
                </tspan>
                <tspan x={textStartX} dy="17">
                  {totalLines[1]}
                </tspan>
              </text>
            )}
          </g>
        )}
      </svg>
      {caption && (
        <p className="text-sm font-bold text-[var(--primary-ink)] text-center tabular-nums">
          {caption}
        </p>
      )}
    </div>
  );
}
