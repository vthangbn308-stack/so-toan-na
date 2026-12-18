import React, { useState } from 'react';
import { X, Star, Home, Sparkles, Ticket, Award, Target } from 'lucide-react';
import ReadingRoomSVG from '../visuals/ReadingRoomSVG.jsx';
import MascotSVG from '../visuals/MascotSVG.jsx';
import CouponManager from './CouponManager.jsx';
import PassportStamps from './PassportStamps.jsx';
import {
  ACCESSORIES_CATALOG,
  ROOM_ITEMS_CATALOG,
  THEMES_CATALOG,
  WEATHER_CATALOG,
  resolveGoalTarget,
} from '../../store/appStore.js';
import { playCelebration, playTap } from '../../engines/soundEngine.js';

/**
 * Trung tâm Phần thưởng 4 Tầng + Hũ Sao Mục Tiêu:
 *  - Tầng 1 (20–50 ⭐): Phụ kiện SVG nhân vật & Đồ trang trí Phòng đọc
 *  - Tầng 2 (60–120 ⭐): Cảnh khung cửa sổ Phòng đọc & Mở khóa Bảng màu
 *  - Tầng 3 (120–350 ⭐): Phiếu đổi quà ngoài đời (duyệt PIN)
 *  - Tầng 4 (Nỗ lực): Hộ chiếu Tem thành tựu
 */
export default function RewardsCenter({
  open,
  settings,
  progress,
  onClose,
  onBuyAccessory,
  onEquipAccessory,
  onBuyRoomItem,
  onToggleRoomItem,
  onBuyWeather,
  onSelectWeather,
  onBuyTheme,
  onSelectTheme,
  onRequestCoupon,
  onCancelCouponRequest,
  onApproveCouponWithPin,
  onSetGoalTarget,
}) {
  const [tierTab, setTierTab] = useState('tier1');

  if (!open) return null;

  const goal = resolveGoalTarget(progress);
  const goalPct = Math.min(100, Math.round((progress.stars / Math.max(1, goal.cost)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[var(--bg-paper)] border border-[var(--border-soft)] shadow-2xl flex flex-col overflow-hidden animate-gentle-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Đầu modal + Hũ Sao Mục Tiêu + 4 Tab tầng thưởng */}
        <div className="px-5 pt-4 pb-3 bg-[var(--bg-surface)] border-b border-[var(--border-soft)] space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-extrabold text-[var(--text-main)]">
                Cửa hàng &amp; Quà của {settings.childName}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)] text-sm font-extrabold tabular-nums">
                <Star className="w-4 h-4 text-[var(--warning)] fill-[var(--warning)]" />
                {progress.stars}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="touch-target rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              aria-label="Đóng cửa hàng quà"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Thanh Hũ Sao Mục Tiêu */}
          <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] px-4 py-2.5 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--primary-ink)]">
              <Target className="w-4 h-4" />
              <span>Hũ mục tiêu: {goal.title}</span>
            </div>
            <div className="flex-1 min-w-[120px] h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <span className="text-xs font-extrabold text-[var(--accent-ink)] tabular-nums">
              {progress.stars} / {goal.cost} ⭐
            </span>
          </div>

          {/* 4 Tab tương ứng 4 Tầng thưởng */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[var(--bg-paper)] p-1 rounded-2xl border border-[var(--border-soft)]">
            {[
              { id: 'tier1', label: 'Phòng đọc', icon: Home },
              { id: 'tier2', label: 'Cửa sổ & Màu', icon: Sparkles },
              { id: 'tier3', label: 'Phiếu quà', icon: Ticket },
              { id: 'tier4', label: 'Hộ chiếu Tem', icon: Award },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setTierTab(t.id);
                  }}
                  className={`min-h-[42px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    tierTab === t.id
                      ? 'bg-[var(--primary)] text-white shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Nội dung từng Tầng */}
        <div className="flex-1 soft-scroll p-5 space-y-6">
          {/* TẦNG 1: PHÒNG ĐỌC & PHỤ KIỆN */}
          {tierTab === 'tier1' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4">
                <ReadingRoomSVG
                  mascot={settings.mascot}
                  accessory={progress.equippedAccessory}
                  placedItems={progress.placedRoomItems}
                  weather={progress.roomWeather}
                />
              </div>

              {/* Phụ kiện gắn lên nhân vật */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                  Phụ kiện nhân vật (20–50 ⭐)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ACCESSORIES_CATALOG.map((acc) => {
                    const owned = (progress.unlockedAccessories || ['none']).includes(acc.id);
                    const equipped = progress.equippedAccessory === acc.id;
                    const canBuy = progress.stars >= acc.cost;
                    return (
                      <div
                        key={acc.id}
                        className={`rounded-2xl bg-[var(--bg-surface)] border p-3.5 flex items-center justify-between gap-2.5 ${
                          equipped ? 'border-[var(--primary)]' : 'border-[var(--border-soft)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MascotSVG type={settings.mascot} accessory={acc.id} size={46} className="shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[var(--text-main)] leading-snug">
                              {acc.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] leading-snug">
                              {acc.note}
                            </div>
                          </div>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              onEquipAccessory(acc.id);
                            }}
                            className={`touch-target px-3 rounded-xl text-xs font-bold shrink-0 ${
                              equipped
                                ? 'bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                                : 'bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {equipped ? 'Đang đeo' : 'Đeo thử'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              playCelebration();
                              onBuyAccessory(acc.id, acc.cost);
                            }}
                            className={`touch-target px-3 rounded-xl text-xs font-extrabold shrink-0 inline-flex items-center gap-1 ${
                              canBuy
                                ? 'bg-[var(--accent)] text-white'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {acc.cost}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Đồ bài trí Phòng đọc */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                  Đồ bài trí Góc phòng đọc (20–50 ⭐)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ROOM_ITEMS_CATALOG.map((item) => {
                    const owned = (progress.unlockedRoomItems || ['rug']).includes(item.id);
                    const placed = (progress.placedRoomItems || ['rug']).includes(item.id);
                    const canBuy = progress.stars >= item.cost;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl bg-[var(--bg-surface)] border p-3.5 flex items-center justify-between gap-2 ${
                          placed ? 'border-[var(--primary)]' : 'border-[var(--border-soft)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[var(--text-main)] truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)]">{item.note}</div>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              onToggleRoomItem(item.id);
                            }}
                            className={`touch-target px-3 rounded-xl text-xs font-bold shrink-0 ${
                              placed
                                ? 'bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                                : 'bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {placed ? 'Đang bày' : 'Đặt vào'}
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                playTap();
                                onSetGoalTarget({ type: 'room', id: item.id });
                              }}
                              className="w-9 h-9 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--text-muted)] flex items-center justify-center"
                              title="Đặt vào Hũ mục tiêu"
                            >
                              <Target className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!canBuy}
                              onClick={() => {
                                playCelebration();
                                onBuyRoomItem(item.id, item.cost);
                              }}
                              className={`touch-target px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 ${
                                canBuy
                                  ? 'bg-[var(--accent)] text-white'
                                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                              }`}
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                              {item.cost}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TẦNG 2: MỞ KHÓA CẢNH CỬA SỔ & BẢNG MÀU */}
          {tierTab === 'tier2' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                  Cảnh khung cửa sổ Phòng đọc (60–100 ⭐)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {WEATHER_CATALOG.map((w) => {
                    const owned = (progress.unlockedWeathers || ['morning']).includes(w.id);
                    const active = progress.roomWeather === w.id;
                    const canBuy = progress.stars >= w.cost;
                    return (
                      <div
                        key={w.id}
                        className={`rounded-2xl bg-[var(--bg-surface)] border p-4 flex items-center justify-between gap-3 ${
                          active ? 'border-[var(--primary)]' : 'border-[var(--border-soft)]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-extrabold text-[var(--text-main)]">{w.name}</div>
                          <div className="text-xs text-[var(--text-secondary)]">{w.note}</div>
                        </div>
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              onSelectWeather(w.id);
                            }}
                            className={`touch-target px-3.5 rounded-xl text-xs font-bold shrink-0 ${
                              active
                                ? 'bg-[var(--primary)] text-white'
                                : 'bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--text-main)]'
                            }`}
                          >
                            {active ? 'Đang dùng' : 'Chọn cảnh'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              playCelebration();
                              onBuyWeather(w.id, w.cost);
                            }}
                            className={`touch-target px-3.5 rounded-xl text-xs font-extrabold shrink-0 inline-flex items-center gap-1 ${
                              canBuy
                                ? 'bg-[var(--accent)] text-white'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {w.cost}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                  Bảng màu giao diện Sổ Toán (90–120 ⭐)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {THEMES_CATALOG.map((th) => {
                    const owned = (progress.unlockedThemes || ['cream-sage']).includes(th.id);
                    const active = settings.theme === th.id && !settings.warmSepia;
                    const canBuy = progress.stars >= th.cost;
                    return (
                      <div
                        key={th.id}
                        className={`rounded-2xl bg-[var(--bg-surface)] border p-4 flex flex-col justify-between gap-3 ${
                          active ? 'border-[var(--primary)]' : 'border-[var(--border-soft)]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            {th.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-6 h-6 rounded-full border border-black/10"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <div className="text-sm font-extrabold text-[var(--text-main)]">{th.name}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{th.note}</div>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              onSelectTheme(th.id);
                            }}
                            className={`touch-target w-full rounded-xl text-xs font-bold ${
                              active
                                ? 'bg-[var(--primary)] text-white'
                                : 'bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--text-main)]'
                            }`}
                          >
                            {active ? 'Đang dùng' : 'Áp dụng màu này'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              playCelebration();
                              onBuyTheme(th.id, th.cost);
                            }}
                            className={`touch-target w-full rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 ${
                              canBuy
                                ? 'bg-[var(--accent)] text-white'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            Mở khóa ({th.cost} ⭐)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TẦNG 3: PHIẾU ĐỔI QUÀ NGOÀI ĐỜI */}
          {tierTab === 'tier3' && (
            <CouponManager
              coupons={progress.coupons}
              stars={progress.stars}
              goalTarget={progress.goalTarget}
              parentPin={settings.parentPin}
              onRequestCoupon={onRequestCoupon}
              onCancelCouponRequest={onCancelCouponRequest}
              onApproveCouponWithPin={onApproveCouponWithPin}
              onSetGoalTarget={onSetGoalTarget}
            />
          )}

          {/* TẦNG 4: HỘ CHIẾU TEM THÀNH TỰU */}
          {tierTab === 'tier4' && <PassportStamps progress={progress} />}
        </div>
      </div>
    </div>
  );
}
