import React from 'react';

/**
 * Mặt đồng hồ kim vẽ SVG chuẩn xác 100% theo giờ & phút.
 */
export default function ClockSVG({ hour = 9, minute = 15, size = 166, caption = '' }) {
  const cx = 100;
  const cy = 100;
  const radius = 84;

  const hourAngle = (((hour % 12) + minute / 60) * 30 - 90) * (Math.PI / 180);
  const minuteAngle = (minute * 6 - 90) * (Math.PI / 180);

  const hx = cx + Math.cos(hourAngle) * 43;
  const hy = cy + Math.sin(hourAngle) * 43;
  const mx = cx + Math.cos(minuteAngle) * 62;
  const my = cy + Math.sin(minuteAngle) * 62;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        role="img"
        aria-label={`Đồng hồ chỉ ${hour} giờ ${minute} phút`}
      >
        <circle cx={cx} cy={cy} r={radius + 6} fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="4" />
        <circle cx={cx} cy={cy} r={radius} fill="var(--bg-surface)" />

        {Array.from({ length: 60 }).map((_, i) => {
          const angle = (i * 6 - 90) * (Math.PI / 180);
          const isFive = i % 5 === 0;
          return (
            <line
              key={i}
              x1={cx + Math.cos(angle) * (radius - (isFive ? 10 : 5))}
              y1={cy + Math.sin(angle) * (radius - (isFive ? 10 : 5))}
              x2={cx + Math.cos(angle) * (radius - 2)}
              y2={cy + Math.sin(angle) * (radius - 2)}
              stroke={isFive ? 'var(--text-secondary)' : 'var(--border-strong)'}
              strokeWidth={isFive ? '2.4' : '1.2'}
              strokeLinecap="round"
            />
          );
        })}

        {Array.from({ length: 12 }).map((_, i) => {
          const num = i + 1;
          const angle = (num * 30 - 90) * (Math.PI / 180);
          const nr = radius - 22;
          const hl = num === 12 || num === 3 || num === 6 || num === 9;
          return (
            <text
              key={num}
              x={cx + Math.cos(angle) * nr}
              y={cy + Math.sin(angle) * nr + 5}
              textAnchor="middle"
              fontSize={hl ? '15' : '13'}
              fontWeight={hl ? '800' : '600'}
              fill={hl ? 'var(--primary-ink)' : 'var(--text-main)'}
            >
              {num}
            </text>
          );
        })}

        <line x1={cx} y1={cy} x2={mx} y2={my} stroke="var(--accent)" strokeWidth="4.2" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="var(--text-main)" strokeWidth="6.2" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="6" fill="var(--primary)" stroke="var(--bg-surface)" strokeWidth="2" />
      </svg>
      {caption && <p className="text-sm font-bold text-[var(--primary-ink)] text-center">{caption}</p>}
    </div>
  );
}
