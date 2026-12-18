import React from 'react';

/**
 * Thước kẻ tham số hóa 0..20 cm (Pha 2):
 * - Vật đặt chính xác từ `startCm` tới `endCm` (không in sẵn đáp án).
 * - Có đường gióng mờ từ 2 đầu vật xuống vạch thước để bé tự trừ `endCm - startCm`.
 * - Hiển thị sắc nét trên mọi bảng màu, Đêm Sepia và bản in A4 đen trắng.
 */
export default function RulerSVG({
  startCm = 2,
  endCm = 9,
  maxCm = 15,
  objectLabel = 'Bút chì',
  objectKind = 'pencil', // 'pencil' | 'crayon' | 'ribbon' | 'bar'
  caption = '',
}) {
  const safeMax = Math.max(12, Math.min(20, Math.max(maxCm, endCm + 2)));
  const safeStart = Math.max(0, Math.min(startCm, safeMax - 1));
  const safeEnd = Math.max(safeStart + 1, Math.min(endCm, safeMax));

  const viewW = 460;
  const viewH = 136;
  const padX = 28;
  const rulerW = viewW - padX * 2;
  const step = rulerW / safeMax;
  const xOf = (cm) => padX + cm * step;

  const x1 = xOf(safeStart);
  const x2 = xOf(safeEnd);
  const objW = x2 - x1;

  const rulerY = 66;
  const rulerH = 44;

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full max-w-[460px] h-auto"
        role="img"
        aria-label={`Thước kẻ đo ${objectLabel} đặt từ vạch ${safeStart} cm đến vạch ${safeEnd} cm`}
      >
        {/* Đường gióng mờ từ 2 đầu vật xuống vạch thước */}
        <line
          x1={x1}
          y1={24}
          x2={x1}
          y2={rulerY}
          stroke="var(--accent)"
          strokeWidth="1.6"
          strokeDasharray="4 3"
          opacity="0.85"
        />
        <line
          x1={x2}
          y1={24}
          x2={x2}
          y2={rulerY}
          stroke="var(--accent)"
          strokeWidth="1.6"
          strokeDasharray="4 3"
          opacity="0.85"
        />

        {/* Vật cần đo đặt chính xác từ x1 tới x2 */}
        {objectKind === 'pencil' ? (
          <g>
            {/* Đầu tẩy */}
            <rect
              x={x1}
              y={24}
              width={Math.min(14, objW * 0.14)}
              height={22}
              rx="4"
              fill="var(--accent-soft)"
              stroke="var(--accent-ink)"
              strokeWidth="1.8"
            />
            {/* Thân bút */}
            <rect
              x={x1 + Math.min(12, objW * 0.12)}
              y={24}
              width={Math.max(14, objW - Math.min(12, objW * 0.12) - Math.min(18, objW * 0.18))}
              height={22}
              fill="var(--accent)"
              stroke="var(--accent-ink)"
              strokeWidth="1.8"
            />
            {/* Đầu nhọn chì chạm đúng x2 */}
            <polygon
              points={`${x2 - Math.min(18, objW * 0.18)},24 ${x2},35 ${x2 - Math.min(18, objW * 0.18)},46`}
              fill="var(--bg-paper)"
              stroke="var(--accent-ink)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <polygon
              points={`${x2 - 6},31.3 ${x2},35 ${x2 - 6},38.7`}
              fill="var(--text-main)"
            />
          </g>
        ) : objectKind === 'ribbon' ? (
          <g>
            <rect
              x={x1}
              y={26}
              width={objW}
              height={18}
              rx="4"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth="2"
            />
            <line
              x1={x1 + 4}
              y1={35}
              x2={x2 - 4}
              y2={35}
              stroke="var(--primary)"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
          </g>
        ) : (
          <g>
            <rect
              x={x1}
              y={24}
              width={objW}
              height={22}
              rx="6"
              fill="var(--accent)"
              stroke="var(--accent-ink)"
              strokeWidth="1.8"
            />
            <rect
              x={x1 + 8}
              y={28}
              width={Math.max(8, objW - 16)}
              height={5}
              rx="2.5"
              fill="var(--bg-surface)"
              opacity="0.35"
            />
          </g>
        )}

        {/* Nhãn tên vật (tuyệt đối KHÔNG in độ dài đáp án) */}
        <text
          x={(x1 + x2) / 2}
          y={16}
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="800"
          fill="var(--text-main)"
        >
          {objectLabel} (? cm)
        </text>

        {/* Thân thước kẻ */}
        <rect
          x={padX - 10}
          y={rulerY}
          width={rulerW + 20}
          height={rulerH}
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth="2"
        />

        {/* Vạch 0.5 cm và 1 cm */}
        {Array.from({ length: safeMax * 2 + 1 }).map((_, idx) => {
          const isWhole = idx % 2 === 0;
          const cmVal = idx / 2;
          const x = xOf(cmVal);
          const isHighlight = isWhole && (cmVal === safeStart || cmVal === safeEnd);
          const tickH = isWhole ? 18 : 10;
          return (
            <g key={idx}>
              <line
                x1={x}
                y1={rulerY}
                x2={x}
                y2={rulerY + tickH}
                stroke={isHighlight ? 'var(--accent)' : 'var(--text-main)'}
                strokeWidth={isHighlight ? '2.4' : isWhole ? '1.6' : '1'}
                opacity={isWhole ? 1 : 0.55}
              />
              {isWhole && (
                <text
                  x={x}
                  y={rulerY + 33}
                  textAnchor="middle"
                  fontSize={safeMax > 16 ? '10' : '11'}
                  fontWeight={isHighlight ? '900' : '700'}
                  fill={isHighlight ? 'var(--accent-ink)' : 'var(--text-main)'}
                >
                  {cmVal}
                </text>
              )}
            </g>
          );
        })}

        {/* Đơn vị cm */}
        <text
          x={viewW - 14}
          y={rulerY + rulerH + 14}
          textAnchor="end"
          fontSize="11"
          fontWeight="800"
          fill="var(--text-muted)"
        >
          Đơn vị: cm
        </text>
      </svg>

      {caption && (
        <p className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] text-center">
          {caption}
        </p>
      )}
    </div>
  );
}
