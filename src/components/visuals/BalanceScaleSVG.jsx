import React from 'react';

/**
 * Hình cân đĩa thăng bằng tham số hóa (Pha 2 + Mở rộng HK2):
 * - Hỗ trợ 3 chế độ:
 *   1) mode="counterweight": 1 cân đối trọng (vd: Đĩa trái [Túi gạo, 2 kg] = Đĩa phải [5 kg, 5 kg])
 *   2) mode="substitution": 2 cân suy luận thay thế / bắc cầu (vd: Cân 1: 1 mèo = 5 kg; Cân 2: 4 mèo = 1 chó)
 *   3) mode="both-sides": 1 cân có con vật + quả cân ở CẢ HAI ĐĨA (vd: Trái: Vịt + 10 kg; Phải: Chó + 3 kg).
 * - Tương phản cao trên mọi bảng màu, Đêm Sepia và bản in A4 đen trắng.
 */

const ANIMAL_META = {
  cat: { label: 'Mèo', bg: '#F4DCD4', stroke: '#8E4B3E' },
  dog: { label: 'Chó', bg: '#EAD9C5', stroke: '#7B532B' },
  duck: { label: 'Vịt', bg: '#F4EAC8', stroke: '#8C6B18' },
  chicken: { label: 'Gà', bg: '#F5E1CE', stroke: '#8F4C24' },
  rabbit: { label: 'Thỏ', bg: '#E6E4F0', stroke: '#544B7A' },
  goose: { label: 'Ngỗng', bg: '#E3EFE9', stroke: '#356651' },
};

function AnimalBadge({ animal, customLabel, cx, cy }) {
  const meta = ANIMAL_META[animal] || { label: customLabel || 'Vật', bg: 'var(--accent-soft)', stroke: 'var(--accent)' };
  const text = customLabel || meta.label;
  const w = Math.max(44, text.length * 7.5 + 16);
  return (
    <g>
      <rect
        x={cx - w / 2}
        y={cy - 15}
        width={w}
        height={28}
        rx="14"
        fill={meta.bg}
        stroke={meta.stroke}
        strokeWidth="2"
      />
      <text
        x={cx}
        y={cy + 3}
        textAnchor="middle"
        fontSize="11.5"
        fontWeight="900"
        fill="#242220"
      >
        {text}
      </text>
    </g>
  );
}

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
    if (ANIMAL_META[item]) {
      return <AnimalBadge animal={item} cx={cx} cy={cy} />;
    }
  }

  const obj = typeof item === 'object' && item !== null ? item : { kind: 'weight', label: String(item) };
  if (obj.kind === 'animal') {
    return <AnimalBadge animal={obj.animal} customLabel={obj.label} cx={cx} cy={cy} />;
  }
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

  const w = Math.max(40, String(obj.label || '').length * 7.4 + 14);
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
        fontSize="12"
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
  const hasWide = list.some(
    (it) =>
      (typeof it === 'object' && it !== null) ||
      (typeof it === 'string' && Boolean(ANIMAL_META[it]))
  );
  // Nếu đĩa có >= 3 phần tử rộng (vd 4 con mèo), xếp 2 hàng gọn không tràn mép
  if (hasWide && n >= 3) {
    const topCount = Math.ceil(n / 2);
    const botCount = n - topCount;
    const gap = 50;
    const nodes = [];
    for (let i = 0; i < botCount; i++) {
      const x = centerX - ((botCount - 1) * gap) / 2 + i * gap;
      nodes.push(<PanToken key={`b-${i}`} item={list[i]} cx={x} cy={panY - 15} />);
    }
    for (let i = 0; i < topCount; i++) {
      const x = centerX - ((topCount - 1) * gap) / 2 + i * gap;
      nodes.push(<PanToken key={`t-${i}`} item={list[botCount + i]} cx={x} cy={panY - 45} />);
    }
    return nodes;
  }

  const gap = hasWide ? 58 : n >= 3 ? 28 : 34;
  const startX = centerX - ((n - 1) * gap) / 2;
  return list.map((it, idx) => (
    <PanToken key={idx} item={it} cx={startX + idx * gap} cy={panY - 16} />
  ));
}

function SingleBalance({ leftItems, rightItems, title, tall = false }) {
  const viewH = tall ? 124 : 102;
  const beamY = tall ? 84 : 62;
  const panY = beamY - 6;

  return (
    <svg
      viewBox={`0 0 360 ${viewH}`}
      className="w-full max-w-[330px] h-auto"
      role="img"
      aria-label={title || 'Cân đĩa thăng bằng'}
    >
      {title && (
        <text
          x="180"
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
      <polygon points={`180,${beamY} 162,${viewH - 8} 198,${viewH - 8}`} fill="var(--border-strong)" />
      <circle cx="180" cy={beamY} r="4" fill="var(--text-main)" />
      {/* Thanh đòn ngang */}
      <line
        x1="48"
        y1={beamY}
        x2="312"
        y2={beamY}
        stroke="var(--text-main)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* 2 đĩa cân */}
      <line x1="16" y1={panY} x2="144" y2={panY} stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
      <line x1="216" y1={panY} x2="344" y2={panY} stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />

      {renderPanGroup(leftItems, 80, panY)}
      {renderPanGroup(rightItems, 280, panY)}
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
  // Hỗ trợ shorthand mode="both-sides": { leftAnimal, leftWeight, rightAnimal, rightWeight }
  leftAnimal = null,
  leftWeight = null,
  rightAnimal = null,
  rightWeight = null,
  label1 = '',
  label2 = '',
  caption = '',
}) {
  let resolvedLeft1 = leftItems;
  let resolvedRight1 =
    rightItems ||
    (rightValue !== null && rightValue !== undefined
      ? [{ kind: 'weight', label: String(rightValue) }]
      : []);

  if (mode === 'both-sides' && (leftAnimal || rightAnimal)) {
    resolvedLeft1 = [
      ...(leftAnimal
        ? [typeof leftAnimal === 'string' ? { kind: 'animal', animal: leftAnimal } : leftAnimal]
        : []),
      ...(leftWeight !== null && leftWeight !== undefined
        ? [{ kind: 'weight', label: typeof leftWeight === 'number' ? `${leftWeight} kg` : String(leftWeight) }]
        : []),
    ];
    resolvedRight1 = [
      ...(rightAnimal
        ? [typeof rightAnimal === 'string' ? { kind: 'animal', animal: rightAnimal } : rightAnimal]
        : []),
      ...(rightWeight !== null && rightWeight !== undefined
        ? [{ kind: 'weight', label: typeof rightWeight === 'number' ? `${rightWeight} kg` : String(rightWeight) }]
        : []),
    ];
  }

  const resolvedRight2 =
    secondRightItems ||
    (secondRightValue !== null && secondRightValue !== undefined
      ? [{ kind: 'weight', label: String(secondRightValue) }]
      : null);

  const needsTall1 =
    (Array.isArray(resolvedLeft1) && resolvedLeft1.length >= 3) ||
    (Array.isArray(resolvedRight1) && resolvedRight1.length >= 3);
  const needsTall2 =
    (Array.isArray(secondLeftItems) && secondLeftItems.length >= 3) ||
    (Array.isArray(resolvedRight2) && resolvedRight2.length >= 3);

  const defaultTitle1 =
    mode === 'counterweight' || mode === 'both-sides' ? 'Cân đang thăng bằng' : 'Cân 1';

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <SingleBalance
          leftItems={resolvedLeft1}
          rightItems={resolvedRight1}
          title={label1 || defaultTitle1}
          tall={needsTall1}
        />
        {secondLeftItems && resolvedRight2 && (
          <SingleBalance
            leftItems={secondLeftItems}
            rightItems={resolvedRight2}
            title={label2 || 'Cân 2'}
            tall={needsTall2}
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
