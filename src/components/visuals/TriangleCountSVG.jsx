import React from 'react';

/**
 * Hình đếm tam giác ghép tham số hóa (Pha 2):
 * - Vẽ tam giác lớn cân đối có đáy chia làm `parts` đoạn bằng nhau (`parts` trong 2..5).
 * - Không cắt nét, không in đáp án, hiển thị rõ cả Đêm Sepia và bản in PDF đen trắng.
 */
export default function TriangleCountSVG({
  parts = 3,
  showNumbers = true,
  caption = '',
}) {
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
        {/* Tam giác lớn ngoài cùng */}
        <polygon
          points={`${apexX},${apexY} ${baseLeft},${baseY} ${baseRight},${baseY}`}
          fill="var(--primary-soft)"
          stroke="var(--primary)"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Các nét chia từ đỉnh xuống đáy */}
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

        {/* Đánh số nhẹ các phần nhỏ 1..k */}
        {showNumbers &&
          Array.from({ length: k }).map((_, idx) => {
            const cx = baseLeft + segW * (idx + 0.5);
            // Kéo tâm nhãn hơi hướng về giữa trục để luôn nằm gọn trong miền tam giác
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

        {/* Dấu chấm đỉnh & các điểm trên đáy cho rõ nét hình học */}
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
