import React from 'react';
import { Sparkles, Mountain, Search, Flame, Eye, Check, Lock } from 'lucide-react';
import { PASSPORT_STAMPS_CATALOG } from '../../store/appStore.js';

const ICONS = {
  sparkles: Sparkles,
  mountain: Mountain,
  search: Search,
  flame: Flame,
  eye: Eye,
};

/**
 * Tầng 4: Hộ chiếu Tem thành tựu (CHỈ mở bằng nỗ lực học tập, không mua bằng sao).
 */
export default function PassportStamps({ progress }) {
  const unlocked = progress.unlockedStamps || [];

  const getProgressText = (id) => {
    switch (id) {
      case 'clean-error-book':
        return `${progress.errorBookClearedCount || 0}/1 lần dọn sạch`;
      case 'conquer-10':
        return `${Math.min(10, progress.totalHardSolved || 0)}/10 câu khó`;
      case 'detective-5':
        return `${Math.min(5, progress.totalLevel4Solved || 0)}/5 câu Bậc 4`;
      case 'streak-7':
        return `${Math.min(7, progress.streak || 0)}/7 ngày liên tiếp`;
      case 'healthy-eyes':
        return `${Math.min(5, progress.eyeRestCount || 0)}/5 lần nghỉ mắt`;
      default:
        return '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 text-xs sm:text-sm text-[var(--text-secondary)]">
        <strong className="text-[var(--text-main)]">Hộ chiếu Tem nỗ lực:</strong> Những con tem này không mua được bằng sao — chỉ mở khóa khi bé kiên trì rèn luyện và bảo vệ đôi mắt khỏe!
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {PASSPORT_STAMPS_CATALOG.map((stamp) => {
          const isUnlocked = unlocked.includes(stamp.id);
          const Icon = ICONS[stamp.icon] || Sparkles;
          return (
            <div
              key={stamp.id}
              className={`rounded-2xl border-2 border-dashed p-5 flex flex-col items-center text-center gap-2.5 transition ${
                isUnlocked
                  ? 'bg-[var(--bg-surface)] border-[var(--primary)]/50'
                  : 'bg-[var(--bg-paper)] border-[var(--border-soft)] opacity-75'
              }`}
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{
                  backgroundColor: isUnlocked ? `${stamp.color}22` : 'var(--bg-subtle)',
                  color: isUnlocked ? stamp.color : 'var(--text-muted)',
                }}
              >
                {isUnlocked ? <Icon className="w-7 h-7" /> : <Lock className="w-6 h-6" />}
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-[var(--text-main)]">{stamp.title}</h4>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                  {stamp.desc}
                </p>
              </div>
              {isUnlocked ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--success-soft)] text-[var(--success)]">
                  <Check className="w-3 h-3" /> Đã đóng dấu
                </span>
              ) : (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)] tabular-nums">
                  {getProgressText(stamp.id)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
