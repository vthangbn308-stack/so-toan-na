import React from 'react';
import { QUAD_VARIANT_ANSWERS } from './visualConstants.js';

/**
 * Hình đếm số hình tứ giác / hình chữ nhật ghép (6 khuôn đã kiểm chứng toán học chính xác 100%):
 *  - variant="trapezoid-ah-bh"     -> ĐÚNG 3 hình tứ giác (ABHD, ABCH, ABCD)
 *  - variant="trapezoid-3-bands"   -> ĐÚNG 4 hình tứ giác (ABKH, ABKD, ABCH, ABCD)
 *  - variant="trapezoid-2-wings"   -> ĐÚNG 8 hình tứ giác (AMNH, MBKN, AMND, MBCN, ABKH, ABKD, ABCH, ABCD)
 *  - variant="strip-3"             -> ĐÚNG 6 hình chữ nhật/tứ giác (3 + 2 + 1)
 *  - variant="grid-2x2"            -> ĐÚNG 9 hình chữ nhật/tứ giác (4 + 4 + 1)
 *  - variant="trapezoid-left-diag" -> ĐÚNG 4 hình tứ giác (MBCN, AMND, MBCD, ABCD)
 */
export { QUAD_VARIANT_ANSWERS };

export default function QuadrilateralCountSVG({
  variant = 'trapezoid-ah-bh',
  showLabels = true,
  caption = '',
}) {
  const viewW = 360;
  const viewH = 176;

  // Tọa độ hình thang cân chuẩn ABCD (AB // DC)
  const A = { x: 96, y: 34 };
  const B = { x: 264, y: 34 };
  const C = { x: 322, y: 142 };
  const D = { x: 38, y: 142 };

  const H_mid = { x: 180, y: 142 };
  const H_left = { x: 96, y: 142 };
  const K_right = { x: 264, y: 142 };
  const M_top = { x: 180, y: 34 };
  const N_bot = { x: 180, y: 142 };

  const renderDot = (pt, label, dx = 0, dy = -10) => (
    <g key={label}>
      <circle cx={pt.x} cy={pt.y} r="3.5" fill="var(--accent)" />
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
  );

  // Khuôn strip-3: 3 hình chữ nhật ghép thành 1 hàng ngang -> ĐÚNG 6 hình
  if (variant === 'strip-3') {
    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox="0 0 360 132"
          className="w-full max-w-[350px] h-auto"
          role="img"
          aria-label="Ba hình chữ nhật ghép liền nhau thành một hàng ngang"
        >
          <rect
            x="36"
            y="28"
            width="288"
            height="76"
            rx="4"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth="3"
          />
          <line x1="132" y1="28" x2="132" y2="104" stroke="var(--primary)" strokeWidth="2.6" />
          <line x1="228" y1="28" x2="228" y2="104" stroke="var(--primary)" strokeWidth="2.6" />
          {showLabels &&
            [84, 180, 276].map((cx, i) => (
              <text
                key={i}
                x={cx}
                y="72"
                textAnchor="middle"
                fontSize="16"
                fontWeight="800"
                fill="var(--primary-ink)"
              >
                {i + 1}
              </text>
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

  // Khuôn grid-2x2: hình chữ nhật chia lưới 2x2 -> ĐÚNG 9 hình chữ nhật/tứ giác
  if (variant === 'grid-2x2') {
    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox="0 0 360 166"
          className="w-full max-w-[340px] h-auto"
          role="img"
          aria-label="Hình chữ nhật chia thành lưới 2 hàng 2 cột"
        >
          <rect
            x="64"
            y="22"
            width="232"
            height="122"
            rx="4"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth="3"
          />
          <line x1="180" y1="22" x2="180" y2="144" stroke="var(--primary)" strokeWidth="2.6" />
          <line x1="64" y1="83" x2="296" y2="83" stroke="var(--primary)" strokeWidth="2.6" />
          {showLabels &&
            [
              { x: 122, y: 58, n: 1 },
              { x: 238, y: 58, n: 2 },
              { x: 122, y: 118, n: 3 },
              { x: 238, y: 118, n: 4 },
            ].map((cell) => (
              <text
                key={cell.n}
                x={cell.x}
                y={cell.y}
                textAnchor="middle"
                fontSize="15"
                fontWeight="800"
                fill="var(--primary-ink)"
              >
                {cell.n}
              </text>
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

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full max-w-[350px] h-auto"
        role="img"
        aria-label="Hình thang ghép để đếm số hình tứ giác"
      >
        {/* Hình thang lớn ABCD */}
        <polygon
          points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}`}
          fill="var(--primary-soft)"
          stroke="var(--primary)"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Variant 1: AH và BH gặp nhau tại H trên đáy DC -> ĐÚNG 3 hình tứ giác */}
        {variant === 'trapezoid-ah-bh' && (
          <g>
            <line x1={A.x} y1={A.y} x2={H_mid.x} y2={H_mid.y} stroke="var(--primary)" strokeWidth="2.5" />
            <line x1={B.x} y1={B.y} x2={H_mid.x} y2={H_mid.y} stroke="var(--primary)" strokeWidth="2.5" />
            {renderDot(A, 'A', -6, -10)}
            {renderDot(B, 'B', 6, -10)}
            {renderDot(C, 'C', 8, 18)}
            {renderDot(D, 'D', -8, 18)}
            {renderDot(H_mid, 'H', 0, 18)}
          </g>
        )}

        {/* Variant 2: AH và BK vuông góc đáy DC -> ĐÚNG 4 hình tứ giác */}
        {variant === 'trapezoid-3-bands' && (
          <g>
            <line x1={A.x} y1={A.y} x2={H_left.x} y2={H_left.y} stroke="var(--primary)" strokeWidth="2.5" />
            <line x1={B.x} y1={B.y} x2={K_right.x} y2={K_right.y} stroke="var(--primary)" strokeWidth="2.5" />
            {renderDot(A, 'A', -4, -10)}
            {renderDot(B, 'B', 4, -10)}
            {renderDot(C, 'C', 8, 18)}
            {renderDot(D, 'D', -8, 18)}
            {renderDot(H_left, 'H', 0, 18)}
            {renderDot(K_right, 'K', 0, 18)}
          </g>
        )}

        {/* Variant 3: 2 cánh tam giác + HCN giữa chia đôi bởi MN -> ĐÚNG 8 hình tứ giác */}
        {variant === 'trapezoid-2-wings' && (
          <g>
            <line x1={A.x} y1={A.y} x2={H_left.x} y2={H_left.y} stroke="var(--primary)" strokeWidth="2.5" />
            <line x1={M_top.x} y1={M_top.y} x2={N_bot.x} y2={N_bot.y} stroke="var(--primary)" strokeWidth="2.5" />
            <line x1={B.x} y1={B.y} x2={K_right.x} y2={K_right.y} stroke="var(--primary)" strokeWidth="2.5" />
            {renderDot(A, 'A', -4, -10)}
            {renderDot(M_top, 'M', 0, -10)}
            {renderDot(B, 'B', 4, -10)}
            {renderDot(C, 'C', 8, 18)}
            {renderDot(D, 'D', -8, 18)}
            {renderDot(H_left, 'H', 0, 18)}
            {renderDot(N_bot, 'N', 0, 18)}
            {renderDot(K_right, 'K', 0, 18)}
          </g>
        )}

        {/* Variant 4 (HK1): Hình thang chia đôi bởi nét dọc MN, nửa trái kẻ đường chéo DM -> ĐÚNG 4 hình tứ giác */}
        {variant === 'trapezoid-left-diag' && (
          <g>
            <line x1={M_top.x} y1={M_top.y} x2={N_bot.x} y2={N_bot.y} stroke="var(--primary)" strokeWidth="2.5" />
            <line x1={D.x} y1={D.y} x2={M_top.x} y2={M_top.y} stroke="var(--primary)" strokeWidth="2.5" />
            {renderDot(A, 'A', -6, -10)}
            {renderDot(M_top, 'M', 0, -10)}
            {renderDot(B, 'B', 6, -10)}
            {renderDot(C, 'C', 8, 18)}
            {renderDot(N_bot, 'N', 0, 18)}
            {renderDot(D, 'D', -8, 18)}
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
