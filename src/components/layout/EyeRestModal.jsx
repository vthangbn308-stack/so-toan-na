import React, { useState, useEffect } from 'react';
import { Eye, Clock, Sparkles } from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import { playCelebration, playTap } from '../../engines/soundEngine.js';

/**
 * Hộp thoại nhắc nghỉ mắt nhẹ nhàng sau 20–25 phút học tích cực.
 * TUYỆT ĐỐI KHÔNG khóa cứng màn hình — Na có thể bấm nghỉ xong (+2 ⭐) hoặc hoãn 5 phút.
 */
export default function EyeRestModal({
  open,
  settings,
  equippedAccessory,
  onCompleteRest,
  onSnooze5Min,
}) {
  const [countdown, setCountdown] = useState(20);

  useEffect(() => {
    if (!open) return;
    setCountdown(20);
  }, [open]);

  useEffect(() => {
    if (!open || countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [open, countdown]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] shadow-2xl p-6 text-center space-y-4 animate-gentle-pop">
        <div className="flex justify-center">
          <MascotSVG
            type={settings.mascot}
            mood="happy"
            accessory={equippedAccessory}
            size={92}
          />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)] text-xs font-extrabold">
          <Eye className="w-3.5 h-3.5" />
          Giờ thư giãn đôi mắt nhỏ
        </div>

        <h2 className="text-xl font-extrabold text-[var(--text-main)]">
          {settings.childName} học chăm quá rồi! Nghỉ mắt 20 giây nhé
        </h2>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Mình cùng nhìn ra cửa sổ hoặc một vật ở thật xa, chớp mắt nhẹ, vươn vai và uống một ngụm nước mát nhé!
        </p>

        {/* Bộ đếm 20 giây nhẹ nhàng (chỉ gợi ý, không khóa nút bấm) */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border-4 border-[var(--primary)] bg-[var(--primary-soft)] text-xl font-extrabold text-[var(--primary-ink)] tabular-nums">
          {countdown > 0 ? `${countdown}s` : '✓'}
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              playCelebration();
              onCompleteRest();
            }}
            className="touch-target w-full rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4" />
            Mình nghỉ xong rồi (+2 ⭐ Đôi mắt khỏe)
          </button>

          <button
            type="button"
            onClick={() => {
              playTap();
              onSnooze5Min();
            }}
            className="touch-target w-full rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--text-secondary)] font-bold text-sm flex items-center justify-center gap-1.5 transition"
          >
            <Clock className="w-4 h-4" />
            Nhắc lại sau 5 phút
          </button>
        </div>
      </div>
    </div>
  );
}
