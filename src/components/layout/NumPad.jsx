import React, { useEffect } from 'react';
import { Delete, RotateCcw } from 'lucide-react';
import { playTap } from '../../engines/soundEngine.js';

/**
 * Bàn phím số tích hợp lớn đẹp cho iPad (tránh bàn phím ảo iPadOS bật lên che mất đề bài).
 * Hỗ trợ chế độ `compact` cho bố cục 2 cột trên iPad ngang (1180×700 / 1180×820) — vẫn đạt chuẩn cảm ứng ≥ 44px.
 */
export default function NumPad({
  value = '',
  unit = '',
  maxLength = 4,
  disabled = false,
  compact = false,
  status = 'idle', // 'idle' | 'correct' | 'wrong'
  onChange,
  onSubmit,
}) {
  useEffect(() => {
    if (disabled) return;
    const handleKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (/^[0-9]$/.test(e.key)) {
        if (value.length < maxLength) {
          playTap();
          onChange(value + e.key);
        }
      } else if (e.key === 'Backspace') {
        if (value.length > 0) {
          playTap();
          onChange(value.slice(0, -1));
        }
      } else if (e.key === 'Enter' && value.length > 0 && onSubmit) {
        onSubmit();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [value, maxLength, disabled, onChange, onSubmit]);

  const appendDigit = (digit) => {
    if (disabled || value.length >= maxLength) return;
    playTap();
    onChange(value + String(digit));
  };

  const handleBackspace = () => {
    if (disabled || value.length === 0) return;
    playTap();
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled || value.length === 0) return;
    playTap();
    onChange('');
  };

  const boxBorder =
    status === 'correct'
      ? 'border-[var(--success)] bg-[var(--success-soft)]'
      : status === 'wrong'
        ? 'border-[var(--warning)] bg-[var(--warning-soft)]'
        : 'border-[var(--primary)]/50 bg-[var(--bg-surface)]';

  const keyHeight = compact ? 'min-h-[45px]' : 'min-h-[50px]';

  return (
    <div className={`w-full max-w-sm mx-auto select-none ${compact ? 'space-y-2' : 'space-y-2.5'}`}>
      {/* Ô hiển thị đáp án Na vừa nhập */}
      <div
        className={`${compact ? 'h-12 px-4' : 'h-13 px-5'} rounded-2xl border-2 flex items-center justify-center gap-2 ${boxBorder}`}
      >
        <span
          className={`${compact ? 'text-2xl' : 'text-3xl'} font-extrabold tabular-nums tracking-wide ${
            value ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'
          }`}
        >
          {value || '?'}
        </span>
        {unit && (
          <span className="text-sm sm:text-base font-bold text-[var(--text-secondary)]">{unit}</span>
        )}
      </div>

      {/* Lưới phím số lớn thân thiện ngón tay iPad (>= 45px) */}
      <div className={`grid grid-cols-3 ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            onClick={() => appendDigit(n)}
            className={`${keyHeight} rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--primary)] active:scale-95 text-xl font-extrabold text-[var(--text-main)] tabular-nums shadow-2xs transition-transform disabled:opacity-50`}
          >
            {n}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled || !value}
          onClick={handleClear}
          className={`${keyHeight} rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-soft)] text-[var(--text-secondary)] active:scale-95 flex items-center justify-center transition-transform disabled:opacity-40`}
          aria-label="Xóa hết số"
          title="Xóa hết"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => appendDigit(0)}
          className={`${keyHeight} rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--primary)] active:scale-95 text-xl font-extrabold text-[var(--text-main)] tabular-nums shadow-2xs transition-transform disabled:opacity-50`}
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled || !value}
          onClick={handleBackspace}
          className={`${keyHeight} rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent-ink)] active:scale-95 flex items-center justify-center transition-transform disabled:opacity-40`}
          aria-label="Xóa 1 chữ số"
          title="Xóa 1 số"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
