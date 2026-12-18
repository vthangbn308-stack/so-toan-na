import React, { useState, useEffect } from 'react';
import { Check, ArrowRight, Lightbulb, Plus, Minus } from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import NumPad from '../layout/NumPad.jsx';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

const VISUAL_ROUNDS = [
  {
    id: 'vm-tf-1',
    mode: 'ten-frame',
    subject: 'math',
    trackId: 'track-1',
    topic: 'Khung 10 ô trực quan',
    level: 1,
    a: 8,
    b: 6,
    op: '+',
    target: 14,
    prompt: 'Đặt thêm 6 chấm cam vào khung 10 ô rồi nhập tổng 8 + 6!',
    hints: [
      'Đang có 8 chấm xanh, khung đầu còn trống 2 ô.',
      'Thêm 6 chấm cam: 2 chấm lấp đầy 10, còn 4 chấm ở khung dưới.',
      '10 + 4 = 14 chấm tất cả!',
    ],
    explanation: '8 + 6 = (8 + 2) + 4 = 10 + 4 = 14.',
  },
  {
    id: 'vm-bar-1',
    mode: 'bar-2step',
    subject: 'math',
    trackId: 'track-3',
    topic: 'Sơ đồ đoạn thẳng 2 bước',
    level: 3,
    row1Label: 'Giỏ táo',
    row1Val: 26,
    row2Label: 'Giỏ lê',
    diff: 8,
    diffOp: '+',
    step1Ans: 34,
    step2Ans: 60,
    unit: 'quả',
    prompt: 'Giỏ táo có 26 quả, giỏ lê có nhiều hơn giỏ táo 8 quả. Điền số vào Sơ đồ đoạn thẳng để tìm tổng cả hai giỏ!',
    hints: [
      'Bước 1 (Giỏ lê): 26 + 8 = 34 quả.',
      'Bước 2 (Cả hai giỏ): lấy Giỏ táo + Giỏ lê = 26 + 34.',
      '26 + 34 = 60 quả tròn chục!',
    ],
    explanation: 'Giỏ lê: 26 + 8 = 34 quả. Cả hai giỏ: 26 + 34 = 60 quả.',
  },
  {
    id: 'vm-tf-2',
    mode: 'ten-frame',
    subject: 'math',
    trackId: 'track-1',
    topic: 'Khung 10 ô trực quan',
    level: 2,
    a: 15,
    b: 7,
    op: '-',
    target: 8,
    prompt: 'Chạm bớt đi 7 chấm từ 15 chấm trên khung 10 ô rồi nhập kết quả 15 - 7!',
    hints: [
      'Bớt 5 chấm ở khung dưới để lùi về đúng 10.',
      'Bớt thêm 2 chấm ở khung trên nữa.',
      'Còn lại đúng 8 chấm (15 - 7 = 8)!',
    ],
    explanation: '15 - 7 = 15 - 5 - 2 = 10 - 2 = 8.',
  },
  {
    id: 'vm-bar-2',
    mode: 'bar-2step',
    subject: 'math',
    trackId: 'track-3',
    topic: 'Sơ đồ đoạn thẳng 2 bước',
    level: 3,
    row1Label: 'Đội A',
    row1Val: 35,
    row2Label: 'Đội B',
    diff: 9,
    diffOp: '-',
    step1Ans: 26,
    step2Ans: 61,
    unit: 'cây',
    prompt: 'Đội A trồng được 35 cây xanh, Đội B trồng ít hơn Đội A 9 cây. Điền đủ 2 bước trên sơ đồ để tìm tổng số cây cả hai đội!',
    hints: [
      'Bước 1 (Đội B): 35 - 9 = 26 cây.',
      'Bước 2 (Cả hai đội): 35 + 26.',
      '35 + 26 = 61 cây xanh!',
    ],
    explanation: 'Đội B trồng 35 - 9 = 26 cây. Cả hai đội trồng 35 + 26 = 61 cây.',
  },
];

/**
 * Game Mốc 2 #3: Tương tác Ten-Frame & Sơ đồ đoạn thẳng (VisualModelGame)
 * - Chạm thêm/bớt chấm trực tiếp trên khung 10 ô
 * - Điền từng bước vào Sơ đồ đoạn thẳng 2 bước bằng NumPad tích hợp.
 */
export default function VisualModelGame({
  settings,
  equippedAccessory = 'none',
  onQuestionChange,
  onOpenHint,
  onAnswerEvaluated,
  onFinishSession,
}) {
  const [idx, setIdx] = useState(0);
  const current = VISUAL_ROUNDS[idx];

  // State Ten-Frame
  const [cells, setCells] = useState(() => Array(20).fill(null));
  const [tfInput, setTfInput] = useState('');

  // State Bar Model 2 bước (2 ô điền: step1 & step2)
  const [activeSlot, setActiveSlot] = useState('step1'); // 'step1' | 'step2'
  const [step1Val, setStep1Val] = useState('');
  const [step2Val, setStep2Val] = useState('');

  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const [starNote, setStarNote] = useState('');
  const [earnedSum, setEarnedSum] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setStatus('idle');
    setFeedback('');
    setStarNote('');
    setTfInput('');
    setStep1Val('');
    setStep2Val('');
    setActiveSlot('step1');
    if (current.mode === 'ten-frame') {
      const init = Array(20).fill(null);
      for (let i = 0; i < current.a; i++) init[i] = 'a';
      setCells(init);
    }
    onQuestionChange?.(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, current.id]);

  if (done) {
    return (
      <div className="max-w-lg mx-auto my-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-7 text-center space-y-4 animate-gentle-pop">
        <div className="flex justify-center">
          <MascotSVG type={settings.mascot} mood="happy" accessory={equippedAccessory} size={102} />
        </div>
        <h3 className="text-2xl font-extrabold text-[var(--text-main)]">
          Tư duy hình ảnh xuất sắc quá {settings.childName} ơi!
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">
          Đã chinh phục cả Khung 10 ô và Sơ đồ đoạn thẳng 2 bước · Nhận thêm{' '}
          <strong className="text-[var(--primary-ink)]">+{earnedSum} ⭐</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            playTap();
            onFinishSession?.();
          }}
          className="touch-target px-6 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm"
        >
          Chọn trò chơi khác
        </button>
      </div>
    );
  }

  const activeDots = cells.filter((c) => c === 'a' || c === 'b').length;

  const toggleCell = (i) => {
    if (status === 'correct') return;
    playTap();
    setCells((prev) => {
      const copy = [...prev];
      if (copy[i] === 'a' || copy[i] === 'b') copy[i] = current.op === '-' ? 'removed' : null;
      else copy[i] = current.op === '+' ? 'b' : 'a';
      return copy;
    });
  };

  const stepDot = (delta) => {
    if (status === 'correct') return;
    playTap();
    setCells((prev) => {
      const copy = [...prev];
      if (delta > 0) {
        const empty = copy.findIndex((c) => c === null || c === 'removed');
        if (empty !== -1) copy[empty] = current.op === '+' ? 'b' : 'a';
      } else {
        for (let i = copy.length - 1; i >= 0; i--) {
          if (copy[i] === 'a' || copy[i] === 'b') {
            copy[i] = current.op === '-' ? 'removed' : null;
            break;
          }
        }
      }
      return copy;
    });
  };

  const handleCheck = () => {
    if (status === 'correct') return;
    if (current.mode === 'ten-frame') {
      if (!tfInput.trim()) return;
      const numOk = Number(tfInput) === current.target;
      const dotsOk = activeDots === current.target;

      if (numOk && dotsOk) {
        playCorrect();
        setStatus('correct');
        const award = onAnswerEvaluated?.(current, true);
        setEarnedSum((s) => s + (award?.stars || 0));
        setStarNote(award?.note || '');
        setFeedback(current.explanation);
      } else if (numOk && !dotsOk) {
        playTryAgain();
        setStatus('wrong');
        const actionWord = current.op === '+' ? 'đặt thêm' : 'bớt đi';
        setFeedback(
          `Số nhập đúng rồi, nhưng trên khung 10 ô đang có ${activeDots} chấm! ${settings.childName} chạm ${actionWord} chấm cho đủ đúng ${current.target} chấm trên khung rồi bấm Kiểm tra nhé!`
        );
      } else {
        playTryAgain();
        setStatus('wrong');
        onAnswerEvaluated?.(current, false);
        setFeedback(
          dotsOk
            ? `Số chấm trên khung chuẩn (${activeDots} chấm) rồi! Đếm kỹ rồi nhập lại kết quả nhé.`
            : `Đặt đúng số chấm lên khung 10 ô và kiểm tra lại kết quả nhé!`
        );
      }
      return;
    }

    // Bar model 2 bước
    if (!step1Val.trim() || !step2Val.trim()) return;
    const ok1 = Number(step1Val) === current.step1Ans;
    const ok2 = Number(step2Val) === current.step2Ans;
    if (ok1 && ok2) {
      playCorrect();
      setStatus('correct');
      const award = onAnswerEvaluated?.(current, true);
      setEarnedSum((s) => s + (award?.stars || 0));
      setStarNote(award?.note || '');
      setFeedback(current.explanation);
    } else {
      playTryAgain();
      setStatus('wrong');
      onAnswerEvaluated?.(current, false);
      if (!ok1) {
        setActiveSlot('step1');
        setFeedback(`Kiểm tra lại Bước 1 (${current.row2Label}): ${current.row1Val} ${current.diffOp} ${current.diff} bằng mấy nhỉ?`);
      } else {
        setActiveSlot('step2');
        setFeedback(`Bước 1 chuẩn (${current.step1Ans}) rồi! Giờ tính Bước 2: ${current.row1Val} + ${current.step1Ans} nhé!`);
      }
    }
  };

  const handleNext = () => {
    playTap();
    if (idx + 1 >= VISUAL_ROUNDS.length) {
      playCelebration();
      setDone(true);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const canCheck =
    current.mode === 'ten-frame'
      ? tfInput.trim().length > 0
      : step1Val.trim().length > 0 && step2Val.trim().length > 0;

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
              {current.mode === 'ten-frame' ? 'Khung 10 ô tương tác' : 'Sơ đồ đoạn thẳng 2 bước'} · Câu{' '}
              {idx + 1}/{VISUAL_ROUNDS.length}
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-main)] mt-1 leading-snug">
              {current.prompt}
            </h3>
          </div>
          <MascotSVG
            type={settings.mascot}
            mood={status === 'correct' ? 'happy' : status === 'wrong' ? 'thinking' : 'normal'}
            accessory={equippedAccessory}
            size={48}
            className="shrink-0"
          />
        </div>

        {/* Bố cục 2 cột song song trên iPad ngang (>= 960px) */}
        <div className="grid grid-cols-1 min-[960px]:grid-cols-[1.15fr_0.85fr] gap-4 min-[960px]:gap-5 items-start">
          {/* Cột trái: Khung tương tác trực quan + phản hồi */}
          <div className="space-y-3">
            {current.mode === 'ten-frame' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-paper)] rounded-2xl px-3.5 py-2 border border-[var(--border-soft)]">
                  <span className="text-lg font-extrabold text-[var(--text-main)] tabular-nums">
                    {current.a} {current.op} {current.b} = ?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepDot(-1)}
                      className="touch-target px-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-xs font-bold flex items-center gap-1"
                    >
                      <Minus className="w-3.5 h-3.5 text-[var(--accent)]" /> Bớt 1
                    </button>
                    <span className="px-2.5 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)] text-xs font-extrabold tabular-nums">
                      Đang có: {activeDots}
                    </span>
                    <button
                      type="button"
                      onClick={() => stepDot(1)}
                      className="touch-target px-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 text-[var(--primary)]" /> Thêm 1
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-2.5">
                  {[0, 1].map((frameIdx) => (
                    <div
                      key={frameIdx}
                      className="grid grid-cols-5 gap-1 p-2 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-paper)]"
                    >
                      {Array.from({ length: 10 }).map((_, local) => {
                        const g = frameIdx * 10 + local;
                        const st = cells[g];
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => toggleCell(g)}
                            className="w-11 h-11 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] flex items-center justify-center active:scale-90 transition"
                            aria-label={`Ô ${g + 1}`}
                          >
                            {st === 'a' && <span className="w-6.5 h-6.5 rounded-full bg-[var(--primary)]" />}
                            {st === 'b' && <span className="w-6.5 h-6.5 rounded-full bg-[var(--accent)]" />}
                            {st === 'removed' && (
                              <span className="w-6.5 h-6.5 rounded-full border-2 border-dashed border-[var(--accent)] bg-[var(--accent-soft)] opacity-60" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-20 text-xs font-extrabold text-[var(--text-main)] text-right shrink-0">
                      {current.row1Label}
                    </span>
                    <div
                      className="h-11 rounded-xl bg-[var(--primary-soft)] border-2 border-[var(--primary)] flex items-center justify-center font-extrabold text-base text-[var(--primary-ink)] tabular-nums"
                      style={{ width: `${current.diffOp === '+' ? 58 : 74}%` }}
                    >
                      {current.row1Val} {current.unit}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="w-20 text-xs font-extrabold text-[var(--text-main)] text-right shrink-0">
                      {current.row2Label}
                    </span>
                    <button
                      type="button"
                      disabled={status === 'correct'}
                      onClick={() => {
                        playTap();
                        setActiveSlot('step1');
                      }}
                      style={{ width: `${current.diffOp === '+' ? 76 : 54}%` }}
                      className={`h-12 rounded-xl border-2 font-extrabold text-base flex items-center justify-center gap-2 transition tabular-nums ${
                        activeSlot === 'step1' && status !== 'correct'
                          ? 'bg-[var(--bg-surface)] border-[var(--accent)] ring-2 ring-[var(--accent-soft)] text-[var(--accent-ink)]'
                          : 'bg-[var(--accent-soft)] border-[var(--accent)]/60 text-[var(--accent-ink)]'
                      }`}
                    >
                      <span>Bước 1: {step1Val || '?'}</span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                        {current.diffOp}
                        {current.diff}
                      </span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-dashed border-[var(--border-strong)] flex items-center justify-between gap-3">
                    <span className="text-xs font-extrabold text-[var(--primary-ink)]">
                      Bước 2 — Tổng CẢ HAI:
                    </span>
                    <button
                      type="button"
                      disabled={status === 'correct'}
                      onClick={() => {
                        playTap();
                        setActiveSlot('step2');
                      }}
                      className={`min-h-[46px] px-5 rounded-xl border-2 font-extrabold text-base tabular-nums transition ${
                        activeSlot === 'step2' && status !== 'correct'
                          ? 'bg-[var(--bg-surface)] border-[var(--primary)] ring-2 ring-[var(--primary-soft)] text-[var(--primary-ink)]'
                          : 'bg-[var(--primary-soft)] border-[var(--primary)]/50 text-[var(--primary-ink)]'
                      }`}
                    >
                      {step2Val || '?'} {current.unit}
                    </button>
                  </div>
                </div>

                <div className="text-center text-xs font-bold text-[var(--text-secondary)]">
                  Đang nhập cho:{' '}
                  <strong className="text-[var(--primary-ink)]">
                    {activeSlot === 'step1' ? `Bước 1 (${current.row2Label})` : 'Bước 2 (Tổng cả hai)'}
                  </strong>{' '}
                  — Chạm ô trên sơ đồ để đổi ô
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-2xl p-3 text-sm border animate-gentle-pop ${
                  status === 'correct'
                    ? 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--text-main)]'
                    : 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--text-main)]'
                }`}
              >
                {starNote && (
                  <div className="font-extrabold text-[var(--primary-ink)] mb-0.5">{starNote}</div>
                )}
                <p>{feedback}</p>
              </div>
            )}
          </div>

          {/* Cột phải: NumPad gọn + 2 nút hành động */}
          <div className="space-y-3">
            {current.mode === 'ten-frame' ? (
              <NumPad
                value={tfInput}
                compact
                disabled={status === 'correct'}
                status={status}
                onChange={(v) => {
                  setTfInput(v);
                  if (status === 'wrong') setStatus('idle');
                }}
                onSubmit={handleCheck}
              />
            ) : (
              <NumPad
                value={activeSlot === 'step1' ? step1Val : step2Val}
                unit={current.unit}
                compact
                disabled={status === 'correct'}
                status={status}
                onChange={(v) => {
                  if (activeSlot === 'step1') setStep1Val(v);
                  else setStep2Val(v);
                  if (status === 'wrong') setStatus('idle');
                }}
                onSubmit={() => {
                  if (activeSlot === 'step1' && step1Val && !step2Val) {
                    setActiveSlot('step2');
                  } else {
                    handleCheck();
                  }
                }}
              />
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onOpenHint?.();
                }}
                className="touch-target rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-sm font-bold text-[var(--text-main)] flex items-center justify-center gap-1.5"
              >
                <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
                Gợi ý
              </button>

              {status === 'correct' ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="touch-target rounded-2xl bg-[var(--primary)] text-white text-sm font-bold flex items-center justify-center gap-1.5"
                >
                  <span>{idx + 1 >= VISUAL_ROUNDS.length ? 'Hoàn thành' : 'Tiếp tục'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canCheck}
                  onClick={handleCheck}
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
    </div>
  );
}
