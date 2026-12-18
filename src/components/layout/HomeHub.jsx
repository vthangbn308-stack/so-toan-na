import React from 'react';
import {
  BookOpen,
  RotateCcw,
  Compass,
  Gift,
  Star,
  Flame,
  Lock,
  Moon,
  Sun,
  CheckCircle2,
  ArrowRight,
  Target,
  Clock,
} from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import { resolveGoalTarget } from '../../store/appStore.js';
import { getErrorBookSummary } from '../../engines/spacedRepetition.js';
import { LEVEL_META } from '../../data/schema.js';
import { playTap } from '../../engines/soundEngine.js';

/**
 * Trang chủ cực thoáng mắt ("Một màn hình — Một việc chính"):
 * - Lời chào + nhân vật + Streak & Sao (không lặp icon sao)
 * - 1 thanh Hũ Sao Mục Tiêu
 * - Đúng 4 thẻ lớn (lưới 2x2 trên iPad ngang & dọc)
 * - Góc trên phải chỉ gồm Chế độ Đêm Sepia & Khóa Góc phụ huynh.
 */
export default function HomeHub({
  settings,
  progress,
  allQuestions = [],
  currentTrack,
  currentPage,
  onStartStudy,
  onStartQuickReview,
  onStartAdvanced,
  onOpenRewards,
  onOpenParent,
  onToggleWarmSepia,
}) {
  const goal = resolveGoalTarget(progress);
  const goalPct = Math.min(100, Math.round((progress.stars / Math.max(1, goal.cost)) * 100));
  const errorSummary = getErrorBookSummary(progress.errorBook, allQuestions);
  const pendingCouponsCount = (progress.coupons || []).filter((c) => c.status === 'pending').length;
  const defaultLvMeta = LEVEL_META[settings.defaultLevel] || LEVEL_META[2];

  const errorBadgeState =
    errorSummary.dueCount > 0 ? 'due' : errorSummary.totalCount > 0 ? 'waiting' : 'clean';

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-paper)] text-[var(--text-main)] overflow-hidden">
      {/* Thanh trên cực tối giản */}
      <header className="safe-top safe-x shrink-0">
        <div className="max-w-5xl mx-auto h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)]" />
            <span className="font-extrabold text-base sm:text-lg text-[var(--text-main)]">
              {settings.appName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                onToggleWarmSepia();
              }}
              className={`touch-target px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                settings.warmSepia
                  ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-soft)] text-[var(--text-secondary)] hover:border-[var(--primary)]'
              }`}
              title="Bật/tắt Chế độ Đêm Sepia bảo vệ mắt"
              aria-label="Chuyển chế độ đọc buổi tối"
            >
              {settings.warmSepia ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="hidden sm:inline">
                {settings.warmSepia ? 'Chế độ sáng' : 'Đêm Sepia'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenParent();
              }}
              className="touch-target px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] text-[var(--text-secondary)] hover:border-[var(--primary)] flex items-center gap-1.5 text-xs font-bold"
              title="Mở Góc phụ huynh (khóa PIN)"
              aria-label="Mở Góc phụ huynh"
            >
              <Lock className="w-4 h-4" />
              <span className="hidden sm:inline">Phụ huynh</span>
              {pendingCouponsCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Thân trang chủ thoáng rộng (>= 30% khoảng trắng) */}
      <main className="flex-1 soft-scroll safe-x safe-bottom py-4 sm:py-6 flex flex-col justify-center">
        <div className="w-full max-w-4xl mx-auto space-y-5 sm:space-y-6">
          {/* Lời chào + Nhân vật + Streak & Sao */}
          <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-1">
            <div className="flex items-center gap-4">
              <MascotSVG
                type={settings.mascot}
                mood="normal"
                accessory={progress.equippedAccessory}
                size={80}
                className="shrink-0"
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)] leading-snug">
                  Chào {settings.childName}, hôm nay mình chinh phục gì nào?
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                  Toán Lớp 2 Tư duy · Mức đang học:{' '}
                  <strong className="text-[var(--primary-ink)]">
                    {defaultLvMeta.shortName} ({defaultLvMeta.name})
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="h-11 px-3.5 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center gap-1.5 font-extrabold text-sm tabular-nums">
                <Flame className="w-4 h-4 text-[var(--accent)] fill-[var(--accent)]" />
                <span>{progress.streak} ngày</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onOpenRewards();
                }}
                className="touch-target px-4 rounded-2xl bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)] flex items-center gap-1.5 font-extrabold text-sm tabular-nums"
                aria-label={`Đang có ${progress.stars} sao`}
              >
                <Star className="w-4 h-4 text-[var(--warning)] fill-[var(--warning)]" />
                <span>{progress.stars}</span>
              </button>
            </div>
          </section>

          {/* 1 Thanh Hũ Sao Mục Tiêu gọn đẹp */}
          <button
            type="button"
            onClick={() => {
              playTap();
              onOpenRewards();
            }}
            className="w-full rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--primary)] p-4 sm:px-5 flex flex-col gap-2.5 text-left transition-transform active:scale-[0.99]"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)] flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-[var(--text-main)] truncate">
                  Hũ Sao Mục Tiêu: <span className="text-[var(--primary-ink)]">{goal.title}</span>
                </span>
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-[var(--warning-ink)] shrink-0 tabular-nums inline-flex items-center gap-1">
                <span>
                  {progress.stars} / {goal.cost}
                </span>
                <Star className="w-3.5 h-3.5 text-[var(--warning)] fill-[var(--warning)]" />
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </button>

          {/* ĐÚNG 4 THẺ LỚN, RỘNG, RÕ RÀNG (Lưới 2x2 trên iPad ngang & dọc) */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Thẻ 1: Học tiếp bài mới */}
            <button
              type="button"
              onClick={() => {
                playTap();
                onStartStudy();
              }}
              className="rounded-3xl bg-[var(--bg-surface)] border-2 border-[var(--primary)]/35 hover:border-[var(--primary)] p-5 sm:p-6 text-left flex flex-col justify-between gap-4 min-h-[156px] transition-transform active:scale-[0.98]"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                    Đang học dở
                  </span>
                  <h2 className="text-xl font-extrabold text-[var(--text-main)]">
                    Học tiếp bài mới
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-snug">
                    {currentTrack?.shortTitle} · Trang {currentPage?.pageLeft}–{currentPage?.pageRight}:{' '}
                    {currentPage?.title}
                  </p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[var(--primary)] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-6 h-6" />
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--primary-ink)]">
                <span>Mở trang sách ngay</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>

            {/* Thẻ 2: Ôn nhanh 3 phút (Sổ lỗi sai — tách rõ dueCount và totalCount) */}
            <button
              type="button"
              onClick={() => {
                playTap();
                onStartQuickReview();
              }}
              className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--accent)] p-5 sm:p-6 text-left flex flex-col justify-between gap-4 min-h-[156px] transition-transform active:scale-[0.98]"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      errorBadgeState === 'clean'
                        ? 'bg-[var(--success-soft)] text-[var(--success)]'
                        : errorBadgeState === 'waiting'
                          ? 'bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                          : 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    }`}
                  >
                    {errorBadgeState === 'clean' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Sổ lỗi sạch bong!</span>
                      </>
                    ) : errorBadgeState === 'waiting' ? (
                      <>
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Chưa đến lịch · {errorSummary.totalCount} câu chờ</span>
                      </>
                    ) : (
                      <span>{errorSummary.dueCount} câu đến hạn · +3 sao/câu</span>
                    )}
                  </span>
                  <h2 className="text-xl font-extrabold text-[var(--text-main)]">
                    Ôn nhanh 3 phút
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-snug">
                    {errorBadgeState === 'clean'
                      ? 'Chưa có câu nào trong Sổ lỗi sai. Khi gặp câu khó, máy sẽ tự lưu vào đây.'
                      : errorBadgeState === 'waiting'
                        ? `Chưa đến lịch ôn · ${errorSummary.totalCount} câu chờ ngày ôn tiếp theo chu kỳ 1 → 3 → 7 ngày.`
                        : `Sửa gọn tối đa 5 câu đến hạn hôm nay để nhớ sâu và nhận thưởng +3 sao mỗi câu.`}
                  </p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <RotateCcw className="w-6 h-6" />
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--accent-ink)]">
                <span>
                  {errorBadgeState === 'due' ? 'Bắt đầu ôn ngay' : 'Xem lịch Sổ lỗi sai'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>

            {/* Thẻ 3: Thử thách & Thi thử (giữ nguyên lưới 2x2 gọn mắt, nâng cấp cho Pha 3) */}
            <button
              type="button"
              onClick={() => {
                playTap();
                onStartAdvanced();
              }}
              className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--warning)] p-5 sm:p-6 text-left flex flex-col justify-between gap-4 min-h-[156px] transition-transform active:scale-[0.98]"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)]">
                    Bậc 3–4 · Đề thi 4 kỳ
                  </span>
                  <h2 className="text-xl font-extrabold text-[var(--text-main)]">
                    Thử thách &amp; Thi thử
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-snug">
                    Phòng Thám tử tư duy nâng cao và Phòng Thi Thử giữa/cuối học kỳ 1 &amp; 2 chuẩn 10 điểm.
                  </p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[var(--warning-bg)] text-[var(--warning)] flex items-center justify-center shrink-0">
                  <Compass className="w-6 h-6" />
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--primary-ink)]">
                <span>Vào phòng Thử thách</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>

            {/* Thẻ 4: Cửa hàng & Quà (4 tầng thưởng) */}
            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenRewards();
              }}
              className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--primary)] p-5 sm:p-6 text-left flex flex-col justify-between gap-4 min-h-[156px] transition-transform active:scale-[0.98]"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                    Phòng đọc · Phiếu quà · Tem
                  </span>
                  <h2 className="text-xl font-extrabold text-[var(--text-main)]">
                    Cửa hàng &amp; Quà
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-snug">
                    Trang trí phòng đọc, mở khóa cảnh cửa sổ, đổi phiếu quà ngoài đời &amp; sưu tập tem thành tựu.
                  </p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
                  <Gift className="w-6 h-6" />
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--primary-ink)]">
                <span>Ghé thăm góc thưởng</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}
