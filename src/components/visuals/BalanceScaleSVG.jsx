import React from 'react';

/**
 * Hình cân đĩa thăng bằng tham số hóa (Pha 2):
 * - Hỗ trợ 2 chế độ:
 *   1) mode="counterweight": 1 cân đối trọng (vd: Đĩa trái [Túi gạo, 2 kg] = Đĩa phải [5 kg, 5 kg])
 *   2) mode="substitution": 2 cân suy luận thay thế / bắc cầu (vd: Cân 1: 2 táo = 10; Cân 2: 1 táo + 1 cam = 12,
 *      hoặc Cân 1: 1 dưa = 2 cam; Cân 2: 1 cam = 3 táo).
 * - Tương phản cao trên mọi bảng màu, Đêm Sepia và bản in A4 đen trắng.
 */

function PanToken({ item, cx, cy }) {
  if (typeof item === 'string') {
    if (item === 'apple') {
      return (
        <g>
          <circle cx={cx} cy={cy} r="11.5" fill="#D96B6B" stroke="#7A2D2D" strokeWidth="1.8" />
          <path
            d={`M ${cx} ${cy - 11.5} Q ${cx + 2} ${cy - 17} ${cx + 6} ${cy - 16}`}
            stroke="#5A8772"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    }
    if (item === 'orange') {
      return (
        <g>
          <circle cx={cx} cy={cy} r="11.5" fill="#E8985E" stroke="#8C4F20" strokeWidth="1.8" />
          <ellipse cx={cx + 3} cy={cy - 12.5} rx="4" ry="2" fill="#6B9A84" />
        </g>
      );
    }
    if (item === 'melon') {
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx="14" ry="11.5" fill="#6B9A84" stroke="#2D5A47" strokeWidth="1.8" />
          <path
            d={`M ${cx - 5} ${cy - 10} Q ${cx - 8} ${cy} ${cx - 5} ${cy + 10} M ${cx + 5} ${cy - 10} Q ${cx + 8} ${cy} ${cx + 5} ${cy + 10}`}
            stroke="#2D5A47"
            strokeWidth="1.3"
            fill="none"
          />
        </g>
      );
    }
    if (item === 'pear') {
      return (
        <g>
          <circle cx={cx} cy={cy + 2} r="10.5" fill="#C7B658" stroke="#6F621E" strokeWidth="1.8" />
          <circle cx={cx} cy={cy - 7} r="6.5" fill="#C7B658" stroke="#6F621E" strokeWidth="1.6" />
        </g>
      );
    }
  }

  // Quả cân hoặc túi/hộp ghi chữ (vd: { kind: 'weight', label: '5 kg' } hoặc { kind: 'bag', label: 'Gạo ?' })
  const obj = typeof item === 'object' && item !== null ? item : { kind: 'weight', label: String(item) };
  if (obj.kind === 'bag') {
    const w = Math.max(46, String(obj.label || '').length * 7 + 16);
    return (
      <g>
        <rect
          x={cx - w / 2}
          y={cy - 14}
          width={w}
          height={27}
          rx="8"
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="800"
          fill="var(--accent-ink)"
        >
          {obj.label}
        </text>
      </g>
    );
  }

  const w = Math.max(38, String(obj.label || '').length * 7.5 + 14);
  return (
    <g>
      <rect
        x={cx - w / 2}
        y={cy - 13}
        width={w}
        height={26}
        rx="7"
        fill="var(--primary-soft)"
        stroke="var(--primary)"
        strokeWidth="2"
      />
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        fontSize="12.5"
        fontWeight="800"
        fill="var(--primary-ink)"
      >
        {obj.label}
      </text>
    </g>
  );
}

function renderPanGroup(items, centerX, panY) {
  const list = Array.isArray(items) ? items : [items];
  const n = list.length;
  // Tính khoảng cách linh hoạt để không đè nhau
  const hasWide = list.some((it) => typeof it === 'object' && it !== null);
  const gap = hasWide ? 54 : n >= 3 ? 28 : 34;
  const startX = centerX - ((n - 1) * gap) / 2;
  return list.map((it, idx) => (
    <PanToken key={idx} item={it} cx={startX + idx * gap} cy={panY - 16} />
  ));
}

function SingleBalance({ leftItems, rightItems, title }) {
  return (
    <svg
      viewBox="0 0 320 98"
      className="w-full max-w-[300px] h-auto"
      role="img"
      aria-label={title || 'Cân đĩa thăng bằng'}
    >
      {title && (
        <text
          x="160"
          y="14"
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="800"
          fill="var(--text-secondary)"
        >
          {title}
        </text>
      )}
      {/* Trụ cân */}
      <polygon points="160,60 142,90 178,90" fill="var(--border-strong)" />
      <circle cx="160" cy="60" r="4" fill="var(--text-main)" />
      {/* Thanh đòn ngang */}
      <line
        x1="44"
        y1="60"
        x2="276"
        y2="60"
        stroke="var(--text-main)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* 2 đĩa cân */}
      <line x1="20" y1="54" x2="124" y2="54" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
      <line x1="196" y1="54" x2="300" y2="54" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />

      {renderPanGroup(leftItems, 72, 54)}
      {renderPanGroup(rightItems, 248, 54)}
    </svg>
  );
}

export default function BalanceScaleSVG({
  mode = 'substitution',
  leftItems = ['apple', 'apple'],
  rightValue = null,
  rightItems = null,
  secondLeftItems = null,
  secondRightValue = null,
  secondRightItems = null,
  label1 = '',
  label2 = '',
  caption = '',
}) {
  const resolvedRight1 =
    rightItems || (rightValue !== null && rightValue !== undefined ? [{ kind: 'weight', label: String(rightValue) }] : []);
  const resolvedRight2 =
    secondRightItems ||
    (secondRightValue !== null && secondRightValue !== undefined
      ? [{ kind: 'weight', label: String(secondRightValue) }]
      : null);

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <SingleBalance
          leftItems={leftItems}
          rightItems={resolvedRight1}
          title={label1 || (mode === 'counterweight' ? 'Cân đang thăng bằng' : 'Cân 1')}
        />
        {secondLeftItems && resolvedRight2 && (
          <SingleBalance
            leftItems={secondLeftItems}
            rightItems={resolvedRight2}
            title={label2 || 'Cân 2'}
          />
        )}
      </div>
      {caption && (
        <p className="text-xs sm:text-sm font-bold text-[var(--primary-ink)] text-center">
          {caption}
        </p>
      )}
    </div>
  );
}
