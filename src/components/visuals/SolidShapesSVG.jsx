import React from 'react';
import { SOLID_SHAPE_NAMES } from './visualConstants.js';

/**
 * Hình minh họa khối hình học 3D phẳng tối giản (Toán Lớp 2 KNTT):
 * - Khối trụ (cylinder), Khối cầu (sphere), Khối lập phương (cube), Khối hộp chữ nhật (prism).
 * - Hỗ trợ 3 chế độ:
 *   1) mode="count": vẽ tách biệt rõ từng khối (không chồng che) đúng 100% theo `counts`.
 *   2) mode="pattern": dãy quy luật khối 3D lặp chu kỳ 3–4 hình kết thúc bằng ô `?`.
 *   3) mode="labeled-compare": 4 khối hình in số 3 chữ số rõ nét trên thân để so sánh lớn nhất / bé nhất.
 * - Sắc nét trên mọi bảng màu, Đêm Sepia và bản in A4 đen trắng.
 */

export { SOLID_SHAPE_NAMES };

function SolidPrimitive({ shape, cx, cy, scale = 1, badgeText = null }) {
  const s = scale;
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${s})`}>
      {shape === 'cylinder' && (
        <g>
          {/* Thân trụ */}
          <path
            d="M -22 -18 L -22 20 A 22 8 0 0 0 22 20 L 22 -18 Z"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Nét đứt đáy sau */}
          <path
            d="M -22 20 A 22 8 0 0 1 22 20"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.55"
          />
          {/* Mặt đáy trên */}
          <ellipse
            cx="0"
            cy="-18"
            rx="22"
            ry="8"
            fill="var(--bg-surface)"
            stroke="var(--primary)"
            strokeWidth="2.4"
          />
        </g>
      )}

      {shape === 'sphere' && (
        <g>
          <circle
            cx="0"
            cy="2"
            r="24"
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth="2.4"
          />
          {/* Đường kinh/vĩ tuyến tạo cảm giác khối cầu 3D rõ cả khi in đen trắng */}
          <ellipse
            cx="0"
            cy="2"
            rx="24"
            ry="8"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.7"
          />
          <ellipse
            cx="-7"
            cy="-7"
            rx="5"
            ry="3"
            transform="rotate(-28 -7 -7)"
            fill="var(--bg-surface)"
            opacity="0.75"
          />
        </g>
      )}

      {shape === 'cube' && (
        <g>
          {/* Mặt trên */}
          <polygon
            points="-18,-10 -6,-22 22,-22 10,-10"
            fill="var(--bg-surface)"
            stroke="var(--primary-ink)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Mặt bên phải */}
          <polygon
            points="10,-10 22,-22 22,10 10,22"
            fill="var(--border-soft)"
            stroke="var(--primary-ink)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Mặt trước hình vuông */}
          <rect
            x="-18"
            y="-10"
            width="28"
            height="32"
            fill="var(--primary-soft)"
            stroke="var(--primary-ink)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {shape === 'prism' && (
        <g>
          {/* Mặt trên hình hộp chữ nhật nằm ngang */}
          <polygon
            points="-28,-8 -16,-20 28,-20 16,-8"
            fill="var(--bg-surface)"
            stroke="var(--accent-ink)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Mặt bên phải */}
          <polygon
            points="16,-8 28,-20 28,10 16,22"
            fill="var(--border-soft)"
            stroke="var(--accent-ink)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Mặt trước chữ nhật rộng */}
          <rect
            x="-28"
            y="-8"
            width="44"
            height="30"
            fill="var(--warning-bg)"
            stroke="var(--accent-ink)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {badgeText !== null && badgeText !== undefined && (
        <g>
          <rect
            x={shape === 'prism' ? -24 : -20}
            y={shape === 'sphere' ? -9 : -4}
            width={shape === 'prism' ? 38 : 40}
            height="22"
            rx="7"
            fill="var(--bg-surface)"
            stroke="var(--text-main)"
            strokeWidth="1.5"
          />
          <text
            x={shape === 'prism' ? -5 : 0}
            y={shape === 'sphere' ? 7 : 12}
            textAnchor="middle"
            fontSize="13.5"
            fontWeight="900"
            fill="var(--text-main)"
          >
            {badgeText}
          </text>
        </g>
      )}
    </g>
  );
}

export default function SolidShapesSVG({
  mode = 'count',
  counts = { cylinder: 4, sphere: 3, cube: 2, prism: 1 },
  items = null,
  sequence = ['cylinder', 'sphere', 'cube', 'cylinder', 'sphere', 'cube', 'cylinder', '?'],
  labeledShapes = [
    { shape: 'cylinder', name: 'Khối trụ', value: 372 },
    { shape: 'sphere', name: 'Khối cầu', value: 518 },
    { shape: 'cube', name: 'Khối lập phương', value: 400 },
    { shape: 'prism', name: 'Khối hộp chữ nhật', value: 502 },
  ],
  showNames = true,
  caption = '',
}) {
  if (mode === 'labeled-compare') {
    const list = Array.isArray(labeledShapes) ? labeledShapes : [];
    const viewW = 460;
    const viewH = showNames ? 128 : 104;
    const step = viewW / Math.max(1, list.length);
    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="w-full max-w-[460px] h-auto"
          role="img"
          aria-label="So sánh số trên 4 khối hình học"
        >
          {list.map((entry, idx) => {
            const cx = step * (idx + 0.5);
            const name = entry.name || SOLID_SHAPE_NAMES[entry.shape] || entry.shape;
            return (
              <g key={`${entry.shape}-${idx}`}>
                <rect
                  x={step * idx + 6}
                  y="8"
                  width={step - 12}
                  height={viewH - 16}
                  rx="14"
                  fill="var(--bg-surface)"
                  stroke="var(--border-soft)"
                  strokeWidth="1.5"
                />
                <SolidPrimitive
                  shape={entry.shape}
                  cx={cx}
                  cy={50}
                  scale={1.08}
                  badgeText={entry.value}
                />
                {showNames && (
                  <text
                    x={cx}
                    y={viewH - 18}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="800"
                    fill="var(--text-main)"
                  >
                    {name}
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

  if (mode === 'pattern') {
    const seq = Array.isArray(sequence) ? sequence : [];
    const cols = Math.max(4, seq.length);
    const cellW = 58;
    const viewW = cols * cellW + 16;
    const viewH = 88;
    return (
      <div className="flex flex-col items-center gap-1.5 w-full">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="w-full max-w-[480px] h-auto"
          role="img"
          aria-label="Dãy quy luật các khối hình học"
        >
          {seq.map((item, idx) => {
            const cx = 8 + idx * cellW + cellW / 2;
            const isUnknown = item === '?';
            return (
              <g key={idx}>
                <rect
                  x={8 + idx * cellW + 4}
                  y="10"
                  width={cellW - 8}
                  height="68"
                  rx="12"
                  fill={isUnknown ? 'var(--warning-bg)' : 'var(--bg-surface)'}
                  stroke={isUnknown ? 'var(--accent)' : 'var(--border-soft)'}
                  strokeWidth={isUnknown ? '2.2' : '1.4'}
                  strokeDasharray={isUnknown ? '5 3' : undefined}
                />
                {isUnknown ? (
                  <text
                    x={cx}
                    y="53"
                    textAnchor="middle"
                    fontSize="26"
                    fontWeight="900"
                    fill="var(--accent-ink)"
                  >
                    ?
                  </text>
                ) : (
                  <SolidPrimitive shape={item} cx={cx} cy={44} scale={0.78} />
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

  // mode="count": liệt kê từng khối rõ ràng, không chồng che, đảm bảo đếm khớp 100% counts
  const flatItems = Array.isArray(items)
    ? items
    : (() => {
        const out = [];
        const order = ['cylinder', 'sphere', 'cube', 'prism'];
        // Xếp đan xen đều mắt nhưng vẫn cố định theo counts để không bị nhấp nháy re-render
        const buckets = order
          .map((k) => ({ shape: k, n: Math.max(0, Number(counts?.[k] || 0)) }))
          .filter((b) => b.n > 0);
        let remaining = buckets.reduce((s, b) => s + b.n, 0);
        while (remaining > 0) {
          for (const b of buckets) {
            if (b.n > 0) {
              out.push(b.shape);
              b.n -= 1;
              remaining -= 1;
            }
          }
        }
        return out;
      })();

  const perRow = Math.min(5, Math.max(4, Math.ceil(flatItems.length / 2)));
  const rows = Math.max(1, Math.ceil(flatItems.length / perRow));
  const cellW = 84;
  const cellH = 74;
  const viewW = perRow * cellW + 20;
  const viewH = rows * cellH + 16;

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full max-w-[440px] h-auto"
        role="img"
        aria-label={`Tập hợp gồm ${flatItems.length} khối hình học 3D tách biệt`}
      >
        <rect
          x="2"
          y="2"
          width={viewW - 4}
          height={viewH - 4}
          rx="16"
          fill="var(--bg-surface)"
          stroke="var(--border-soft)"
          strokeWidth="1.5"
        />
        {flatItems.map((shape, idx) => {
          const r = Math.floor(idx / perRow);
          const c = idx % perRow;
          const itemsInRow = r === rows - 1 ? flatItems.length - r * perRow : perRow;
          const rowOffset = ((perRow - itemsInRow) * cellW) / 2;
          const cx = 10 + rowOffset + c * cellW + cellW / 2;
          const cy = 8 + r * cellH + cellH / 2;
          return <SolidPrimitive key={`${shape}-${idx}`} shape={shape} cx={cx} cy={cy} scale={0.92} />;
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
