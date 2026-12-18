import React from 'react';

/**
 * Khung 10 ô (TenFrameSVG) vẽ chính xác 100% số chấm theo a, b, op (+ hoặc -).
 */
export default function TenFrameSVG({ a = 8, b = 7, op = '+', caption = '' }) {
  const total = op === '+' ? a + b : a;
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
    const cell = 42;
    const gap = 6;
    const pad = 8;
    const w = pad * 2 + 5 * cell + 4 * gap;
    const h = pad * 2 + 2 * cell + gap;

    return (
      <svg
        key={frameIdx}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full max-w-[258px] h-auto"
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
              {st === 'a' && <circle cx={x + cell / 2} cy={y + cell / 2} r="13.5" fill="var(--primary)" />}
              {st === 'b' && <circle cx={x + cell / 2} cy={y + cell / 2} r="13.5" fill="var(--accent)" />}
              {st === 'removed' && (
                <g opacity="0.7">
                  <circle
                    cx={x + cell / 2}
                    cy={y + cell / 2}
                    r="13"
                    fill="var(--accent-soft)"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={x + 13}
                    y1={y + 13}
                    x2={x + cell - 13}
                    y2={y + cell - 13}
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
      {caption && <p className="text-sm font-bold text-[var(--primary-ink)] text-center tabular-nums">{caption}</p>}
    </div>
  );
}
