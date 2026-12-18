import React from 'react';

/**
 * Khung 10 ô (TenFrameSVG) vẽ chính xác 100% số chấm theo a, b, op (+ hoặc -).
 * Hỗ trợ chế độ ẩn nhóm cần tìm (mode="missing" hoặc hideSecondGroup=true)
 * để các bài tìm số bí ẩn (vd: 9 + ? = 16) KHÔNG bao giờ lộ đáp án trên hình.
 */
export default function TenFrameSVG({
  a = 8,
  b = 7,
  op = '+',
  mode = 'normal',
  hideSecondGroup = false,
  targetTotal = null,
  caption = '',
}) {
  const isMissingMode = mode === 'missing' || Boolean(hideSecondGroup);
  const total = targetTotal !== null ? Number(targetTotal) : op === '+' ? a + b : a;

  if (isMissingMode) {
    const known = Math.max(0, Math.min(20, Number(a) || 0));
    const cell = 40;
    const gap = 6;
    const pad = 8;
    const w = pad * 2 + 5 * cell + 4 * gap;
    const h = pad * 2 + 2 * cell + gap;

    return (
      <div className="flex flex-col items-center gap-2 w-full">
        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          {/* Khung 10 ô hiển thị duy nhất phần đã biết (không vẽ chấm cam đáp án) */}
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full max-w-[238px] h-auto"
            role="img"
            aria-label={`Khung 10 ô có ${known} chấm đã biết`}
          >
            <rect
              x="1"
              y="1"
              width={w - 2}
              height={h - 2}
              rx="14"
              fill="var(--bg-surface)"
              stroke="var(--border-strong)"
              strokeWidth="2"
            />
            {Array.from({ length: 10 }).map((_, idx) => {
              const col = idx % 5;
              const row = Math.floor(idx / 5);
              const x = pad + col * (cell + gap);
              const y = pad + row * (cell + gap);
              const filled = idx < known;
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width={cell}
                    height={cell}
                    rx="9"
                    fill="var(--bg-paper)"
                    stroke="var(--border-soft)"
                    strokeWidth="1.5"
                  />
                  {filled && (
                    <circle cx={x + cell / 2} cy={y + cell / 2} r="13" fill="var(--primary)" />
                  )}
                </g>
              );
            })}
          </svg>

          <span className="text-xl font-extrabold text-[var(--text-secondary)]">+</span>

          {/* Khung dấu ? trung tính cho phần chưa biết */}
          <svg
            viewBox="0 0 116 102"
            className="w-[110px] h-auto shrink-0"
            role="img"
            aria-label="Phần chấm cần tìm ẩn bằng dấu hỏi chấm"
          >
            <rect
              x="3"
              y="3"
              width="110"
              height="96"
              rx="16"
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="2.2"
              strokeDasharray="6 5"
            />
            <text
              x="58"
              y="55"
              textAnchor="middle"
              fontSize="32"
              fontWeight="800"
              fill="var(--accent-ink)"
            >
              ?
            </text>
            <text
              x="58"
              y="80"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="var(--accent-ink)"
            >
              Cần thêm
            </text>
          </svg>

          <div className="px-3.5 py-2 rounded-2xl bg-[var(--primary-soft)] border border-[var(--primary)]/35 text-center shrink-0">
            <div className="text-[11px] font-bold text-[var(--primary-ink)]">Tổng tất cả</div>
            <div className="text-xl font-extrabold text-[var(--primary-ink)] tabular-nums">
              {total} chấm
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[var(--primary)] inline-block" /> Đã có {known} chấm
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border border-dashed border-[var(--accent)] bg-[var(--accent-soft)] inline-block" />{' '}
            Thêm ? chấm để đủ {total}
          </span>
        </div>
        {caption && (
          <p className="text-sm font-bold text-[var(--primary-ink)] text-center tabular-nums">
            {caption}
          </p>
        )}
      </div>
    );
  }

  const framesCount = total > 10 ? 2 : 1;

  const getCellState = (idx) => {
    if (op === '+') {
      if (idx < a) return 'a';
      if (idx < a + b) return 'b';
      return null;
    }
    const remain = Math.max(0, a - b);
    if (idx < remain) return 'a';
    if (idx < a) return 'removed';
    return null;
  };

  const renderFrame = (frameIdx) => {
    const startIdx = frameIdx * 10;
    const cell = 40;
    const gap = 6;
    const pad = 8;
    const w = pad * 2 + 5 * cell + 4 * gap;
    const h = pad * 2 + 2 * cell + gap;

    return (
      <svg
        key={frameIdx}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full max-w-[240px] h-auto"
        role="img"
        aria-label={`Khung 10 ô số ${frameIdx + 1}`}
      >
        <rect
          x="1"
          y="1"
          width={w - 2}
          height={h - 2}
          rx="14"
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth="2"
        />
        {Array.from({ length: 10 }).map((_, localIdx) => {
          const gIdx = startIdx + localIdx;
          const col = localIdx % 5;
          const row = Math.floor(localIdx / 5);
          const x = pad + col * (cell + gap);
          const y = pad + row * (cell + gap);
          const st = getCellState(gIdx);
          return (
            <g key={gIdx}>
              <rect
                x={x}
                y={y}
                width={cell}
                height={cell}
                rx="9"
                fill="var(--bg-paper)"
                stroke="var(--border-soft)"
                strokeWidth="1.5"
              />
              {st === 'a' && (
                <circle cx={x + cell / 2} cy={y + cell / 2} r="13" fill="var(--primary)" />
              )}
              {st === 'b' && (
                <circle cx={x + cell / 2} cy={y + cell / 2} r="13" fill="var(--accent)" />
              )}
              {st === 'removed' && (
                <g opacity="0.7">
                  <circle
                    cx={x + cell / 2}
                    cy={y + cell / 2}
                    r="12.5"
                    fill="var(--accent-soft)"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={x + 12}
                    y1={y + 12}
                    x2={x + cell - 12}
                    y2={y + cell - 12}
                    stroke="var(--accent)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        {Array.from({ length: framesCount }).map((_, i) => renderFrame(i))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--text-secondary)]">
        {op === '+' ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[var(--primary)] inline-block" /> {a} chấm
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[var(--accent)] inline-block" /> thêm {b} chấm
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[var(--primary)] inline-block" /> phần còn lại
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full border border-dashed border-[var(--accent)] bg-[var(--accent-soft)] inline-block" />{' '}
              bớt {b} chấm (từ {a})
            </span>
          </>
        )}
      </div>
      {caption && (
        <p className="text-sm font-bold text-[var(--primary-ink)] text-center tabular-nums">
          {caption}
        </p>
      )}
    </div>
  );
}
