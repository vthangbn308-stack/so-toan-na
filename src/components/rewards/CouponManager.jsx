import React, { useState } from 'react';
import { Star, Target, Clock, CheckCircle2, Lock } from 'lucide-react';
import { playCelebration, playTap, playTryAgain } from '../../engines/soundEngine.js';

/**
 * Tầng 3: Phiếu thưởng đổi quà ngoài đời (có xác nhận PIN phụ huynh mới trừ sao).
 */
export default function CouponManager({
  coupons = [],
  stars = 0,
  goalTarget,
  parentPin = '2026',
  onRequestCoupon,
  onCancelCouponRequest,
  onApproveCouponWithPin,
  onSetGoalTarget,
}) {
  const [approvingId, setApprovingId] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [pinErr, setPinErr] = useState('');

  const handleConfirmPin = (e, coupon) => {
    e.preventDefault();
    if (pinInput.trim() === String(parentPin || '2026')) {
      playCelebration();
      onApproveCouponWithPin(coupon.id);
      setApprovingId(null);
      setPinInput('');
      setPinErr('');
    } else {
      playTryAgain();
      setPinErr('Mã PIN phụ huynh chưa khớp.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
        Khi đủ sao, bấm <strong className="text-[var(--text-main)]">&ldquo;Đổi phiếu này&rdquo;</strong> để gửi yêu cầu tới anh/ba mẹ.{' '}
        <strong>Sao chỉ bị trừ sau khi anh/ba mẹ nhập mã PIN duyệt quà!</strong>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {coupons.map((c) => {
          const isGoal = goalTarget?.type === 'coupon' && goalTarget?.id === c.id;
          const isPending = c.status === 'pending';
          const canAfford = stars >= c.cost;

          return (
            <div
              key={c.id}
              className={`rounded-2xl bg-[var(--bg-surface)] border-2 p-4 flex flex-col justify-between gap-3.5 transition ${
                isPending
                  ? 'border-[var(--warning)]'
                  : isGoal
                    ? 'border-[var(--primary)]'
                    : 'border-[var(--border-soft)]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-base font-extrabold text-[var(--text-main)] leading-snug">
                    {c.title}
                  </h4>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)] text-xs font-extrabold tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[var(--warning)] fill-[var(--warning)]" />
                    {c.cost}
                  </span>
                </div>

                {c.redeemedCount > 0 && (
                  <p className="text-[11px] font-bold text-[var(--success)] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã đổi {c.redeemedCount} lần
                  </p>
                )}

                {isPending && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-xl bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)]">
                    <Clock className="w-3.5 h-3.5" />
                    Đang chờ anh/ba mẹ duyệt (chưa trừ sao)
                  </div>
                )}
              </div>

              {/* Form nhập PIN duyệt nhanh ngay tại phiếu nếu phụ huynh đang ngồi cạnh */}
              {approvingId === c.id ? (
                <form onSubmit={(e) => handleConfirmPin(e, c)} className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Nhập PIN phụ huynh..."
                      autoFocus
                      className="flex-1 h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-strong)] text-sm font-bold text-center"
                    />
                    <button
                      type="submit"
                      className="touch-target px-4 rounded-xl bg-[var(--primary)] text-white text-xs font-bold"
                    >
                      Duyệt (-{c.cost}⭐)
                    </button>
                  </div>
                  {pinErr && <p className="text-xs font-bold text-[var(--danger)]">{pinErr}</p>}
                  <button
                    type="button"
                    onClick={() => {
                      setApprovingId(null);
                      setPinInput('');
                      setPinErr('');
                    }}
                    className="text-xs font-semibold text-[var(--text-muted)] underline"
                  >
                    Đóng
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          playTap();
                          setApprovingId(c.id);
                          setPinInput('');
                          setPinErr('');
                        }}
                        className="touch-target flex-1 px-3 rounded-xl bg-[var(--primary)] disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Phụ huynh duyệt PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onCancelCouponRequest(c.id);
                        }}
                        className="touch-target px-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-xs font-bold text-[var(--text-secondary)]"
                      >
                        Hủy chờ
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          playTap();
                          onRequestCoupon(c.id);
                        }}
                        className={`touch-target flex-1 px-3 rounded-xl text-xs font-bold transition ${
                          canAfford
                            ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'Đổi phiếu này' : `Cần thêm ${c.cost - stars} ⭐`}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onSetGoalTarget({ type: 'coupon', id: c.id });
                        }}
                        className={`touch-target px-3 rounded-xl border text-xs font-bold flex items-center gap-1 transition ${
                          isGoal
                            ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)]'
                            : 'bg-[var(--bg-paper)] border-[var(--border-soft)] text-[var(--text-secondary)]'
                        }`}
                        title="Đặt làm Hũ Sao Mục Tiêu trên Trang chủ"
                      >
                        <Target className="w-3.5 h-3.5" />
                        <span>{isGoal ? 'Mục tiêu' : 'Gom sao'}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
