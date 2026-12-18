import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Check,
  ArrowRight,
  Lightbulb,
  ShoppingBag,
  Link2,
  CheckCircle2,
  Hand,
} from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import NumPad from '../layout/NumPad.jsx';
import { shuffleArray } from '../../engines/problemGenerator.js';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

const SHOP_ITEMS = [
  { id: 'pencil', name: 'Bút chì gỗ', price: 12, color: '#E8B954' },
  { id: 'notebook', name: 'Vở ô ly', price: 18, color: '#6B9A84' },
  { id: 'eraser', name: 'Cục tẩy', price: 9, color: '#E07A5F' },
  { id: 'ruler', name: 'Thước kẻ', price: 15, color: '#5B8FB9' },
  { id: 'crayon', name: 'Hộp màu', price: 36, color: '#C97B73' },
  { id: 'comic', name: 'Truyện tranh', price: 45, color: '#7A9E9F' },
];

const SHOP_CHALLENGES = [
  {
    id: 'shop-1',
    subject: 'math',
    trackId: 'track-1',
    topic: 'Cửa hàng nhỏ: Tính tổng tiền',
    level: 2,
    buyIds: ['pencil', 'notebook'],
    prompt: 'Na mua 1 Bút chì gỗ (12 xu) và 1 Vở ô ly (18 xu). Hỏi Na cần trả tất cả bao nhiêu xu?',
    answer: '30',
    unit: 'xu',
    hints: [
      'Tính tổng giá tiền 2 món: 12 + 18.',
      '2 + 8 = 10 viết 0 nhớ 1.',
      '1 + 1 + 1 = 3 → 30 xu tròn chục!',
    ],
    explanation: '12 + 18 = 30 (xu).',
  },
  {
    id: 'shop-2',
    subject: 'math',
    trackId: 'track-3',
    topic: 'Cửa hàng nhỏ: Tiền thừa',
    level: 3,
    buyIds: ['ruler', 'crayon'],
    prompt: 'Na mua 1 Thước kẻ (15 xu) và 1 Hộp màu (36 xu). Na đưa cô bán hàng 100 xu. Hỏi cô trả lại Na bao nhiêu xu?',
    answer: '49',
    unit: 'xu',
    hints: [
      'Bước 1 — Tổng tiền 2 món: 15 + 36 = 51 xu.',
      'Bước 2 — Tiền thừa cô trả lại: 100 - 51.',
      '100 - 50 = 50, bớt thêm 1 nữa là 49 xu!',
    ],
    explanation: 'Tổng tiền hàng: 15 + 36 = 51 xu. Tiền thừa: 100 - 51 = 49 xu.',
  },
  {
    id: 'shop-3',
    subject: 'math',
    trackId: 'track-2',
    topic: 'Cửa hàng nhỏ: Thiếu bao nhiêu',
    level: 3,
    buyIds: ['comic', 'eraser'],
    prompt: 'Na muốn mua 1 Truyện tranh (45 xu) và 1 Cục tẩy (9 xu). Trong ví Na mới có 38 xu. Hỏi Na cần gom thêm bao nhiêu xu nữa?',
    answer: '16',
    unit: 'xu',
    hints: [
      'Bước 1 — Tổng giá 2 món: 45 + 9 = 54 xu.',
      'Bước 2 — Số xu còn thiếu: 54 - 38.',
      '14 - 8 = 6 nhớ 1; 5 - 3 - 1 = 1 → thiếu 16 xu!',
    ],
    explanation: 'Tổng giá 2 món: 45 + 9 = 54 xu. Cần thêm: 54 - 38 = 16 xu.',
  },
];

const MATCH_SETS = [
  {
    id: 'match-set-1',
    subject: 'math',
    trackId: 'track-2',
    topic: 'Ghép cặp biểu thức tương đương',
    level: 2,
    prompt: 'Ghép mỗi biểu thức bên trái với giá trị hoặc biểu thức bằng nhau bên phải',
    pairs: [
      { id: 'p1', left: '28 + 15', right: '43' },
      { id: 'p2', left: '5 × 6', right: '30' },
      { id: 'p3', left: '2 dm + 5 cm', right: '25 cm' },
      { id: 'p4', left: '18 + 27 + 12', right: '57' },
    ],
    hints: [
      'Tính nhanh: 18 + 12 = 30, rồi 30 + 27 = 57.',
      '2 dm = 20 cm, cộng 5 cm bằng 25 cm.',
      '5 × 6 = 30 và 28 + 15 = 43!',
    ],
    explanation: '28+15=43, 5×6=30, 2dm+5cm=25cm, 18+27+12=57.',
  },
  {
    id: 'match-set-2',
    subject: 'math',
    trackId: 'track-3',
    topic: 'Ghép cặp biểu thức tương đương',
    level: 3,
    prompt: 'Ghép hai biểu thức có giá trị BẰNG NHAU (kéo thả hoặc chạm chọn đều được!)',
    pairs: [
      { id: 'q1', left: '2 × 9', right: '9 + 9' },
      { id: 'q2', left: '5 × 4', right: '35 - 15' },
      { id: 'q3', left: '46 + 54', right: '100' },
      { id: 'q4', left: '72 - 28', right: '20 + 24' },
    ],
    hints: [
      '2 × 9 = 18 = 9 + 9; 46 + 54 = 100 tròn trăm!',
      '5 × 4 = 20 = 35 - 15.',
      '72 - 28 = 44 = 20 + 24!',
    ],
    explanation: 'Mỗi cặp biểu thức đều cho ra cùng một giá trị chính xác.',
  },
];

/**
 * Game Mốc 2 #4: Cửa hàng nhỏ mua bán & Ghép cặp biểu thức (ShopAndMatchGame)
 * Hỗ trợ song song cả 2 thao tác ghép cặp trên iPad: kéo thả Pointer Events VÀ chạm chọn 2 thẻ.
 */
export default function ShopAndMatchGame({
  settings,
  equippedAccessory = 'none',
  onQuestionChange,
  onOpenHint,
  onAnswerEvaluated,
  onFinishSession,
}) {
  const [subMode, setSubMode] = useState('shop'); // 'shop' | 'match'

  // State Cửa hàng nhỏ
  const [shopIdx, setShopIdx] = useState(0);
  const [shopInput, setShopInput] = useState('');
  const [shopStatus, setShopStatus] = useState('idle');
  const [shopFeedback, setShopFeedback] = useState('');
  const [shopStarNote, setShopStarNote] = useState('');
  const [shopDone, setShopDone] = useState(false);

  // State Ghép cặp biểu thức
  const [matchSetIdx, setMatchSetIdx] = useState(0);
  const currentMatch = MATCH_SETS[matchSetIdx];
  const rightShuffled = useMemo(() => shuffleArray(currentMatch.pairs), [currentMatch.id]);
  const [matchedIds, setMatchedIds] = useState([]);
  const [selLeft, setSelLeft] = useState(null);
  const [selRight, setSelRight] = useState(null);
  const [wrongPair, setWrongPair] = useState(null);
  const [matchFeedback, setMatchFeedback] = useState('');
  const [matchDone, setMatchDone] = useState(false);

  // Pointer drag state cho iPad
  const [dragging, setDragging] = useState(null);
  const [hoverRightId, setHoverRightId] = useState(null);
  const rightRefs = useRef({});
  const dragOriginRef = useRef({ x: 0, y: 0, moved: false });

  const currentShop = SHOP_CHALLENGES[shopIdx];

  useEffect(() => {
    if (subMode === 'shop') {
      setShopInput('');
      setShopStatus('idle');
      setShopFeedback('');
      setShopStarNote('');
      onQuestionChange?.(currentShop);
    } else {
      setMatchedIds([]);
      setSelLeft(null);
      setSelRight(null);
      setMatchFeedback('');
      onQuestionChange?.(currentMatch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subMode, shopIdx, matchSetIdx]);

  /* ---- Logic Cửa hàng nhỏ ---- */
  const handleCheckShop = () => {
    if (!shopInput.trim() || shopStatus === 'correct') return;
    if (shopInput.trim() === currentShop.answer) {
      playCorrect();
      setShopStatus('correct');
      const award = onAnswerEvaluated?.(currentShop, true);
      setShopStarNote(award?.note || '');
      setShopFeedback(currentShop.explanation);
    } else {
      playTryAgain();
      setShopStatus('wrong');
      onAnswerEvaluated?.(currentShop, false);
      setShopFeedback('Kiểm tra lại giá từng món hàng và phép tính nhé!');
    }
  };

  const handleNextShop = () => {
    playTap();
    if (shopIdx + 1 >= SHOP_CHALLENGES.length) {
      playCelebration();
      setShopDone(true);
    } else {
      setShopIdx((i) => i + 1);
    }
  };

  /* ---- Logic Ghép cặp (Kéo thả Pointer Events + Chạm chọn) ---- */
  const attemptPair = (lId, rId) => {
    if (!lId || !rId || matchedIds.includes(lId) || matchedIds.includes(rId)) return;
    if (lId === rId) {
      playCorrect();
      const next = [...matchedIds, lId];
      setMatchedIds(next);
      setSelLeft(null);
      setSelRight(null);
      setMatchFeedback(`Khớp chính xác rồi ${settings.childName} ơi!`);
      if (next.length >= currentMatch.pairs.length) {
        onAnswerEvaluated?.(currentMatch, true);
        setTimeout(() => {
          if (matchSetIdx + 1 < MATCH_SETS.length) {
            setMatchSetIdx((i) => i + 1);
          } else {
            playCelebration();
            setMatchDone(true);
          }
        }, 650);
      }
    } else {
      playTryAgain();
      setWrongPair({ lId, rId });
      setMatchFeedback('Hai biểu thức này chưa bằng nhau, thử cặp khác nhé!');
      onAnswerEvaluated?.(currentMatch, false);
      setTimeout(() => {
        setWrongPair(null);
        setSelLeft(null);
        setSelRight(null);
      }, 500);
    }
  };

  const hitTestRight = (cx, cy) => {
    for (const p of rightShuffled) {
      if (matchedIds.includes(p.id)) continue;
      const el = rightRefs.current[p.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (cx >= r.left - 8 && cx <= r.right + 8 && cy >= r.top - 8 && cy <= r.bottom + 8) {
        return p.id;
      }
    }
    return null;
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-3">
      {/* Chọn 1 trong 2 chế độ: Cửa hàng nhỏ | Ghép cặp biểu thức */}
      <div className="flex justify-center">
        <div className="inline-flex bg-[var(--bg-surface)] p-1 rounded-2xl border border-[var(--border-soft)]">
          <button
            type="button"
            onClick={() => {
              playTap();
              setSubMode('shop');
              setShopDone(false);
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition ${
              subMode === 'shop' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Cửa hàng nhỏ
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setSubMode('match');
              setMatchDone(false);
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition ${
              subMode === 'match' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Link2 className="w-4 h-4" />
            Ghép cặp biểu thức
          </button>
        </div>
      </div>

      {/* CHẾ ĐỘ 1: CỬA HÀNG NHỎ */}
      {subMode === 'shop' &&
        (shopDone ? (
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-7 text-center space-y-4 animate-gentle-pop">
            <div className="flex justify-center">
              <MascotSVG type={settings.mascot} mood="happy" accessory={equippedAccessory} size={96} />
            </div>
            <h3 className="text-xl font-extrabold text-[var(--text-main)]">
              Cô chủ nhỏ {settings.childName} tính tiền siêu chuẩn!
            </h3>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setSubMode('match');
                  setMatchSetIdx(0);
                  setMatchDone(false);
                }}
                className="touch-target px-5 rounded-2xl bg-[var(--accent)] text-white font-bold text-sm"
              >
                Chơi tiếp Ghép cặp
              </button>
              <button
                type="button"
                onClick={() => onFinishSession?.()}
                className="touch-target px-5 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm"
              >
                Chọn trò khác
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 sm:p-5">
            <div className="grid grid-cols-1 min-[960px]:grid-cols-[1.12fr_0.88fr] gap-4 min-[960px]:gap-5 items-start">
              {/* Cột trái: Quầy hàng + Đơn hàng + Phản hồi */}
              <div className="space-y-3.5">
                <div className="grid grid-cols-3 gap-2">
                  {SHOP_ITEMS.map((item) => {
                    const picked = currentShop.buyIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border-2 p-2 text-center transition ${
                          picked
                            ? 'bg-[var(--primary-soft)] border-[var(--primary)] scale-[1.02]'
                            : 'bg-[var(--bg-paper)] border-[var(--border-soft)] opacity-75'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full mx-auto mb-1 block"
                          style={{ backgroundColor: item.color }}
                        />
                        <div className="text-[11px] font-bold text-[var(--text-main)] leading-tight">
                          {item.name}
                        </div>
                        <div className="text-xs font-extrabold text-[var(--accent-ink)] mt-0.5 tabular-nums">
                          {item.price} xu
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                    Đơn hàng {shopIdx + 1}/{SHOP_CHALLENGES.length} · Bậc {currentShop.level}
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-main)] mt-1.5 leading-snug">
                    {currentShop.prompt}
                  </h3>
                </div>

                {shopFeedback && (
                  <div
                    className={`rounded-2xl p-3 text-sm border animate-gentle-pop ${
                      shopStatus === 'correct'
                        ? 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--text-main)]'
                        : 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--text-main)]'
                    }`}
                  >
                    {shopStarNote && (
                      <div className="font-extrabold text-[var(--primary-ink)] mb-0.5">{shopStarNote}</div>
                    )}
                    <p>{shopFeedback}</p>
                  </div>
                )}
              </div>

              {/* Cột phải: NumPad gọn + 2 nút hành động */}
              <div className="space-y-3">
                <NumPad
                  value={shopInput}
                  unit={currentShop.unit}
                  compact
                  disabled={shopStatus === 'correct'}
                  status={shopStatus}
                  onChange={(v) => {
                    setShopInput(v);
                    if (shopStatus === 'wrong') setShopStatus('idle');
                  }}
                  onSubmit={handleCheckShop}
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onOpenHint?.();
                    }}
                    className="touch-target rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-sm font-bold flex items-center justify-center gap-1.5"
                  >
                    <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
                    Gợi ý
                  </button>

                  {shopStatus === 'correct' ? (
                    <button
                      type="button"
                      onClick={handleNextShop}
                      className="touch-target rounded-2xl bg-[var(--primary)] text-white text-sm font-bold flex items-center justify-center gap-1.5"
                    >
                      <span>
                        {shopIdx + 1 >= SHOP_CHALLENGES.length ? 'Xong ca bán hàng' : 'Đơn tiếp theo'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!shopInput.trim()}
                      onClick={handleCheckShop}
                      className="touch-target rounded-2xl bg-[var(--primary)] disabled:opacity-45 text-white text-sm font-bold flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      Kiểm tra
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

      {/* CHẾ ĐỘ 2: GHÉP CẶP BIỂU THỨC (KÉO THẢ POINTER EVENTS + CHẠM CHỌN) */}
      {subMode === 'match' &&
        (matchDone ? (
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-7 text-center space-y-4 animate-gentle-pop">
            <div className="flex justify-center">
              <MascotSVG type={settings.mascot} mood="happy" accessory={equippedAccessory} size={96} />
            </div>
            <h3 className="text-xl font-extrabold text-[var(--text-main)]">
              Ghép chuẩn tất cả các cặp biểu thức rồi!
            </h3>
            <button
              type="button"
              onClick={() => onFinishSession?.()}
              className="touch-target px-6 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm"
            >
              Chọn trò chơi khác
            </button>
          </div>
        ) : (
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-main)]">
                  {currentMatch.prompt}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1 mt-0.5">
                  <Hand className="w-3.5 h-3.5 text-[var(--primary)]" />
                  Kéo thẻ trái thả sang thẻ phải, HOẶC chạm lần lượt hai thẻ đều được!
                </p>
              </div>
              <span className="shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)] tabular-nums">
                {matchedIds.length}/{currentMatch.pairs.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2.5">
                {currentMatch.pairs.map((p) => {
                  const doneItem = matchedIds.includes(p.id);
                  const active = selLeft === p.id;
                  const wrong = wrongPair?.lId === p.id;
                  return (
                    <div
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      style={{ touchAction: 'none' }}
                      onPointerDown={(e) => {
                        if (doneItem) return;
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        dragOriginRef.current = { x: e.clientX, y: e.clientY, moved: false };
                      }}
                      onPointerMove={(e) => {
                        if (doneItem || (!e.buttons && e.pointerType === 'mouse')) return;
                        if (
                          !dragOriginRef.current.moved &&
                          (Math.abs(e.clientX - dragOriginRef.current.x) > 8 ||
                            Math.abs(e.clientY - dragOriginRef.current.y) > 8)
                        ) {
                          dragOriginRef.current.moved = true;
                          setSelLeft(p.id);
                        }
                        if (dragOriginRef.current.moved) {
                          setDragging({ id: p.id, label: p.left, x: e.clientX, y: e.clientY });
                          setHoverRightId(hitTestRight(e.clientX, e.clientY));
                        }
                      }}
                      onPointerUp={(e) => {
                        if (doneItem) return;
                        if (dragOriginRef.current.moved) {
                          const target = hitTestRight(e.clientX, e.clientY);
                          setDragging(null);
                          setHoverRightId(null);
                          dragOriginRef.current.moved = false;
                          if (target) attemptPair(p.id, target);
                          return;
                        }
                        playTap();
                        if (selRight) attemptPair(p.id, selRight);
                        else setSelLeft((prev) => (prev === p.id ? null : p.id));
                      }}
                      className={`min-h-[58px] px-4 py-3 rounded-2xl border-2 font-extrabold text-sm sm:text-base flex items-center justify-between gap-2 select-none cursor-grab transition tabular-nums ${
                        doneItem
                          ? 'bg-[var(--success-soft)] border-[var(--success)]/45 text-[var(--text-muted)] opacity-75'
                          : wrong
                            ? 'bg-[var(--warning-soft)] border-[var(--warning)] animate-gentle-shake'
                            : active
                              ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)] scale-[1.02]'
                              : 'bg-[var(--bg-paper)] border-[var(--border-soft)] hover:border-[var(--primary)] text-[var(--text-main)]'
                      }`}
                    >
                      <span>{p.left}</span>
                      {doneItem && <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {rightShuffled.map((p) => {
                  const doneItem = matchedIds.includes(p.id);
                  const active = selRight === p.id;
                  const hover = hoverRightId === p.id;
                  const wrong = wrongPair?.rId === p.id;
                  return (
                    <button
                      key={p.id}
                      ref={(el) => {
                        rightRefs.current[p.id] = el;
                      }}
                      type="button"
                      disabled={doneItem}
                      onClick={() => {
                        playTap();
                        if (selLeft) attemptPair(selLeft, p.id);
                        else setSelRight((prev) => (prev === p.id ? null : p.id));
                      }}
                      className={`w-full min-h-[58px] px-4 py-3 rounded-2xl border-2 font-extrabold text-sm sm:text-base flex items-center justify-between gap-2 transition tabular-nums ${
                        doneItem
                          ? 'bg-[var(--success-soft)] border-[var(--success)]/45 text-[var(--text-muted)] opacity-75'
                          : wrong
                            ? 'bg-[var(--warning-soft)] border-[var(--warning)] animate-gentle-shake'
                            : hover
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-ink)] scale-[1.03]'
                              : active
                                ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)]'
                                : 'bg-[var(--bg-paper)] border-[var(--border-soft)] hover:border-[var(--accent)] text-[var(--text-main)]'
                      }`}
                    >
                      <span className="flex-1 text-center">{p.right}</span>
                      {doneItem && <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {matchFeedback && (
              <div className="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] px-4 py-2.5 text-center text-sm font-bold text-[var(--primary-ink)]">
                {matchFeedback}
              </div>
            )}

            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onOpenHint?.();
                }}
                className="touch-target px-5 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] hover:border-[var(--primary)] text-sm font-bold text-[var(--text-main)] inline-flex items-center gap-1.5"
              >
                <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
                Gợi ý cách ghép cặp
              </button>
            </div>

            {dragging && (
              <div
                className="fixed z-50 pointer-events-none px-4 py-2.5 rounded-2xl bg-[var(--primary)] text-white font-extrabold text-base shadow-xl"
                style={{ left: dragging.x, top: dragging.y, transform: 'translate(-50%, -50%)' }}
              >
                {dragging.label}
              </div>
            )}
          </div>
        ))}
    </div>
  );
}
