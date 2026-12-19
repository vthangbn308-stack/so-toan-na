import React from 'react';

/**
 * Chuỗi 3 phép tính nối tiếp bằng mũi tên ngang (Toán Lớp 2 HK1):
 *   start --(op1)--> [box1] --(op2)--> [box2] --(op3)--> [box3]
 * - Không dùng <defs><marker> ID cố định nên in nhiều câu trên cùng trang A4 không bao giờ lỗi mũi tên.
 * - Gọn gàng trên cả iPad ngang 1180×700, dọc 768×1024, Đêm Sepia và bản in A4.
 */
export default function ArrowChainSVG({
  start = 78,
  steps = [
    { op: '+20', value: '' },
    { op: '-65', value: '' },
    { op: '+23', value: '?' },
  ],
  caption = '',
}) {
  const safeSteps = Array.isArray(steps) && steps.length > 0 ? steps.slice(0, 3) : [];
  const boxCount = safeSteps.length + 1; // mặc định 4 ô
  const boxW = 68;
  const boxH = 44;
  const gap = 82;
  const padX = 14;
  const viewW = padX * 2 + boxCount * boxW + (boxCount - 1) * gap;
  const viewH = 92;
  const boxY = 36;
  const midY = boxY + boxH / 2;

  const isTarget = (val) => {
    const s = String(val ?? '').trim();
    return s === '?' || s === 'A' || s === 'B';
  };

  const boxes = [
    { label: String(start), isStart: true, target: false },
    ...safeSteps.map((st) => ({
      label: st?.value === undefined || st?.value === null ? '' : String(st.value),
      isStart: false,
      target: isTarget(st?.value),
    })),
  ];

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full max-w-[520px] h-auto"
        role="img"
        aria-label={`Chuỗi phép tính bắt đầu từ ${start}`}
      >
        {/* Các mũi tên và nhãn phép tính */}
        {safeSteps.map((st, idx) => {
          const x1 = padX + idx * (boxW + gap) + boxW + 5;
          const x2 = x1 + gap - 14;
          const midX = (x1 + x2) / 2;
          return (
            <g key={`arrow-${idx}`}>
              {/* Viên thuốc phép tính phía trên mũi tên */}
              <rect
                x={midX - 27}
                y={8}
                width="54"
                height="24"
                rx="12"
                fill="var(--primary-soft)"
                stroke="var(--primary)"
                strokeWidth="1.6"
              />
              <text
                x={midX}
                y={24}
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill="var(--primary-ink)"
              >
                {st.op}
              </text>

              {/* Thân mũi tên */}
              <line
                x1={x1}
                y1={midY}
                x2={x2 - 6}
                y2={midY}
                stroke="var(--primary)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* Đầu mũi tên vẽ trực tiếp không cần marker ID */}
              <polygon
                points={`${x2 + 2},${midY} ${x2 - 8},${midY - 6} ${x2 - 8},${midY + 6}`}
                fill="var(--primary)"
              />
            </g>
          );
        })}

        {/* Các ô số */}
        {boxes.map((b, idx) => {
          const x = padX + idx * (boxW + gap);
          const fill = b.target
            ? 'var(--accent-soft)'
            : b.isStart
              ? 'var(--bg-surface)'
              : 'var(--bg-subtle)';
          const stroke = b.target
            ? 'var(--accent)'
            : b.isStart
              ? 'var(--primary)'
              : 'var(--border-strong)';
          const textFill = b.target ? 'var(--accent-ink)' : 'var(--text-main)';

          return (
            <g key={`box-${idx}`}>
              <rect
                x={x}
                y={boxY}
                width={boxW}
                height={boxH}
                rx="13"
                fill={fill}
                stroke={stroke}
                strokeWidth={b.target || b.isStart ? '2.5' : '1.8'}
                strokeDasharray={b.target ? '5 3' : undefined}
              />
              {b.label && (
                <text
                  x={x + boxW / 2}
                  y={boxY + 29}
                  textAnchor="middle"
                  fontSize={b.target ? '21' : '19'}
                  fontWeight="800"
                  fill={textFill}
                >
                  {b.label}
                </text>
              )}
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
