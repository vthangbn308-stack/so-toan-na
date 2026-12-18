import React, { useState, useEffect, useMemo } from 'react';
import { Check, ArrowRight, Lightbulb, Delete, Sparkles } from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function createColumnRound(level, idx) {
  if (level >= 3 && idx % 2 === 1) {
    const isAdd = idx % 4 === 1;
    if (isAdd) {
      const a1 = randInt(1, 5);
      const a2 = randInt(1, 4);
      const a3 = randInt(4, 9);
      const b1 = randInt(1, 8 - a1);
      const b2 = randInt(1, 8 - a2 - 1);
      const b3 = randInt(10 - a3, 9);
      const a = a1 * 100 + a2 * 10 + a3;
      const b = b1 * 100 + b2 * 10 + b3;
      const ans = a + b;
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      return {
        id: `col-3d-add-${idx}-${a}-${b}`,
        signature: `col_add3_${lo}_${hi}`,
        subject: 'math',
        trackId: 'track-1',
        topic: 'Đặt tính dọc có nhớ',
        level: 3,
        a,
        b,
        op: '+',
        expected: ans,
        needsCarry: true,
        prompt: `Đặt tính dọc và điền từng hàng: ${a} + ${b}`,
        hints: [
          `Cộng hàng đơn vị trước: ${a3} + ${b3} = ${a3 + b3}, viết ${ans % 10} rồi bấm nút "Nhớ 1"!`,
          `Cộng hàng chục: ${a2} + ${b2} + 1 (nhớ) = ${a2 + b2 + 1}.`,
          `Tính nốt hàng trăm ${a1} + ${b1} rồi ghép đủ 3 chữ số lại nhé.`,
        ],
        explanation: `${a} + ${b} = ${ans}.`,
      };
    }
    const a1 = randInt(4, 8);
    const a2 = randInt(3, 8);
    const a3 = randInt(1, 5);
    const b1 = randInt(1, a1 - 1);
    const b2 = randInt(1, a2 - 2);
    const b3 = randInt(a3 + 2, 9);
    const a = a1 * 100 + a2 * 10 + a3;
    const b = b1 * 100 + b2 * 10 + b3;
    const ans = a - b;
    return {
      id: `col-3d-sub-${idx}-${a}-${b}`,
      signature: `col_sub3_${a}_${b}`,
      subject: 'math',
      trackId: 'track-1',
      topic: 'Đặt tính dọc có nhớ',
      level: 3,
      a,
      b,
      op: '-',
      expected: ans,
      needsCarry: true,
      prompt: `Đặt tính dọc và điền từng hàng: ${a} - ${b}`,
      hints: [
        `${a3} không trừ được ${b3}, bấm "Mượn 1" rồi tính ${a3 + 10} - ${b3} = ${ans % 10}.`,
        `Hàng chục: ${b2} thêm 1 bằng ${b2 + 1}; lấy ${a2} - ${b2 + 1} = ${a2 - b2 - 1}.`,
        `Tính nốt hàng trăm ${a1} - ${b1} rồi ghép đủ 3 chữ số lại nhé.`,
      ],
      explanation: `${a} - ${b} = ${ans}.`,
    };
  }

  if (idx % 2 === 0) {
    const oA = randInt(4, 9);
    const oB = randInt(10 - oA, 9);
    const tA = randInt(2, 5);
    const tB = randInt(1, 8 - tA);
    const a = tA * 10 + oA;
    const b = tB * 10 + oB;
    const ans = a + b;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    return {
      id: `col-2d-add-${idx}-${a}-${b}`,
      signature: `col_add2_${lo}_${hi}`,
      subject: 'math',
      trackId: 'track-1',
      topic: 'Đặt tính dọc có nhớ',
      level: 2,
      a,
      b,
      op: '+',
      expected: ans,
      needsCarry: true,
      prompt: `Đặt tính dọc và điền từng hàng: ${a} + ${b}`,
      hints: [
        `Hàng đơn vị: ${oA} + ${oB} = ${oA + oB}, viết ${ans % 10} và bật nút "Nhớ 1"!`,
        `Hàng chục: lấy ${tA} + ${tB} rồi cộng thêm 1 nhớ.`,
        `Ghép chữ số hàng chục vừa tìm với chữ số ${ans % 10} ở hàng đơn vị nhé.`,
      ],
      explanation: `${a} + ${b} = ${ans}.`,
    };
  }

  const oA = randInt(0, 6);
  const oB = randInt(oA + 2, 9);
  const tB = randInt(1, 4);
  const tA = randInt(tB + 2, 8);
  const a = tA * 10 + oA;
  const b = tB * 10 + oB;
  const ans = a - b;
  return {
    id: `col-2d-sub-${idx}-${a}-${b}`,
    signature: `col_sub2_${a}_${b}`,
    subject: 'math',
    trackId: 'track-1',
    topic: 'Đặt tính dọc có nhớ',
    level: 2,
    a,
    b,
    op: '-',
    expected: ans,
    needsCarry: true,
    prompt: `Đặt tính dọc và điền từng hàng: ${a} - ${b}`,
    hints: [
      `${oA} không trừ được ${oB}, bật "Mượn 1" rồi tính ${oA + 10} - ${oB} = ${ans % 10}.`,
      `Hàng chục: ${tB} thêm 1 bằng ${tB + 1}, lấy ${tA} - ${tB + 1}.`,
      `Ghép chữ số hàng chục vừa tính với ${ans % 10} ở hàng đơn vị nhé.`,
    ],
    explanation: `${a} - ${b} = ${ans}.`,
  };
}

/**
 * Game Đặt tính dọc có nhớ (ColumnMathGame)
 * - Chế độ Luyện tập: bố cục 2 cột trên iPad ngang (>= 960px), nhắc nhẹ nếu quên bật nút "Nhớ 1 / Mượn 1".
 * - Chế độ Phòng Thi (`examMode=true`): nhúng vào Câu 5 của ExamRoom, không nhắc ngay mà lưu cờ `missedCarryMark`.
 */
export default function ColumnMathGame({
  selectedLevel = 2,
  settings,
  equippedAccessory = 'none',
  examMode = false,
  externalProblem = null, // { a, b, op, expected, needsCarry, prompt }
  examValue = null, // { digits?: string[], carryMarked?: boolean }
  onExamChange = null,
  onQuestionChange,
  onOpenHint,
  onAnswerEvaluated,
  onFinishSession,
}) {
  const deck = useMemo(
    () =>
      examMode && externalProblem
        ? [externalProblem]
        : Array.from({ length: 5 }, (_, i) => createColumnRound(selectedLevel, i)),
    [selectedLevel, examMode, externalProblem]
  );

  const [idx, setIdx] = useState(0);
  const current = deck[examMode ? 0 : idx];
  const expectedVal =
    typeof current.expected === 'number'
      ? current.expected
      : typeof current.answer === 'number'
        ? current.answer
        : current.op === '-'
          ? current.a - current.b
          : current.a + current.b;
  const cols = Math.max(String(current.a).length, String(current.b).length, String(expectedVal).length);
  const answerCols = String(expectedVal).length;
  const answerOffset = cols - answerCols;
  const needsCarry =
    current.needsCarry !== undefined
      ? Boolean(current.needsCarry)
      : current.carry !== undefined
        ? Boolean(current.carry)
        : current.op === '+'
          ? (current.a % 10) + (current.b % 10) >= 10 ||
            Math.floor((current.a % 100) / 10) + Math.floor((current.b % 100) / 10) >= 10
          : current.a % 10 < current.b % 10 ||
            Math.floor((current.a % 100) / 10) < Math.floor((current.b % 100) / 10) ||
            current.a >= 1000;

  const [digits, setDigits] = useState(() =>
    examMode && Array.isArray(examValue?.digits) && examValue.digits.length === answerCols
      ? examValue.digits
      : Array(answerCols).fill('')
  );
  const [activeCol, setActiveCol] = useState(answerCols - 1);
  const [carryMarked, setCarryMarked] = useState(() =>
    examMode ? Boolean(examValue?.carryMarked) : false
  );
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const [carryNudge, setCarryNudge] = useState('');
  const [starNote, setStarNote] = useState('');
  const [earnedSum, setEarnedSum] = useState(0);
  const [done, setDone] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (examMode) {
      const nextDigits =
        Array.isArray(examValue?.digits) && examValue.digits.length === answerCols
          ? examValue.digits
          : Array(answerCols).fill('');
      setDigits(nextDigits);
      setCarryMarked(Boolean(examValue?.carryMarked));
      setActiveCol(answerCols - 1);
      return;
    }
    setDigits(Array(answerCols).fill(''));
    setActiveCol(answerCols - 1);
    setCarryMarked(false);
    setStatus('idle');
    setFeedback('');
    setCarryNudge('');
    setStarNote('');
    onQuestionChange?.(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, current.id, current.a, current.b, examMode]);

  const emitExamUpdate = (nextDigits, nextCarry) => {
    if (!examMode || !onExamChange) return;
    const filled = nextDigits.every((d) => d !== '');
    const rawStr = nextDigits.join('');
    const numVal = filled ? String(Number(rawStr)) : '';
    onExamChange({
      value: numVal,
      digits: nextDigits,
      carryMarked: nextCarry,
      missedCarryMark: Boolean(needsCarry && !nextCarry),
    });
  };

  if (!examMode && done) {
    return (
      <div className="max-w-lg mx-auto my-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-7 text-center space-y-4 animate-gentle-pop">
        <div className="flex justify-center">
          <MascotSVG type={settings.mascot} mood="happy" accessory={equippedAccessory} size={102} />
        </div>
        <h3 className="text-2xl font-extrabold text-[var(--text-main)]">
          Đặt tính siêu thẳng hàng {settings.childName} ơi!
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">
          Hoàn thành 5 phép đặt tính dọc có nhớ · Nhận thêm{' '}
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

  const padDigits = (n) => String(n).padStart(cols, ' ').split('');
  const dA = padDigits(current.a);
  const dB = padDigits(current.b);
  const headers =
    cols === 4
      ? ['Nghìn', 'Trăm', 'Chục', 'Đ.vị']
      : cols === 3
        ? ['Trăm', 'Chục', 'Đ.vị']
        : ['Chục', 'Đ.vị'];

  const handleDigitPress = (d) => {
    if (!examMode && status === 'correct') return;
    playTap();
    const next = [...digits];
    next[activeCol] = String(d);
    setDigits(next);
    if (!examMode && status === 'wrong') setStatus('idle');
    if (activeCol > 0) setActiveCol(activeCol - 1);
    emitExamUpdate(next, carryMarked);
  };

  const handleBackspace = () => {
    if (!examMode && status === 'correct') return;
    playTap();
    const next = [...digits];
    if (next[activeCol] !== '') {
      next[activeCol] = '';
    } else if (activeCol < answerCols - 1) {
      next[activeCol + 1] = '';
      setActiveCol(activeCol + 1);
    }
    setDigits(next);
    emitExamUpdate(next, carryMarked);
  };

  const handleToggleCarry = () => {
    if (!examMode && status === 'correct') return;
    playTap();
    const nextCarry = !carryMarked;
    setCarryMarked(nextCarry);
    emitExamUpdate(digits, nextCarry);
  };

  const allFilled = digits.every((d) => d !== '');

  const handleCheck = () => {
    if (examMode || !allFilled || status === 'correct') return;
    const givenNum = Number(digits.join(''));
    if (givenNum === expectedVal) {
      playCorrect();
      setStatus('correct');
      const award = onAnswerEvaluated?.(current, true);
      setEarnedSum((s) => s + (award?.stars || 0));
      setStarNote(award?.note || '');
      setFeedback(`Chính xác! ${current.a} ${current.op} ${current.b} = ${expectedVal}.`);
      if (needsCarry && !carryMarked) {
        setCarryNudge(
          `Mẹo nhỏ: Đáp số đúng rồi, lần sau nhớ bấm thêm nút "${current.op === '+' ? 'Nhớ 1' : 'Mượn 1'}" để quen tay khi làm bài giấy nhé!`
        );
      } else {
        setCarryNudge('');
      }
    } else {
      playTryAgain();
      setStatus('wrong');
      setShakeKey((k) => k + 1);
      setCarryNudge('');
      onAnswerEvaluated?.(current, false);
      const expectedOnes = expectedVal % 10;
      const givenOnes = Number(digits[answerCols - 1]);
      if (givenOnes !== expectedOnes) {
        setFeedback('Kiểm tra lại Hàng đơn vị (cột bên phải) trước nhé!');
        setActiveCol(answerCols - 1);
      } else if (needsCarry && !carryMarked) {
        setFeedback(
          `Hàng đơn vị đúng rồi! Bật nút "${current.op === '+' ? 'Nhớ 1' : 'Mượn 1'}" rồi tính lại Hàng chục nhé!`
        );
        setActiveCol(Math.max(0, answerCols - 2));
      } else {
        setFeedback('Hàng đơn vị chuẩn rồi — kiểm tra lại Hàng chục hoặc Hàng trăm nhé!');
        setActiveCol(Math.max(0, answerCols - 2));
      }
    }
  };

  const handleNext = () => {
    playTap();
    if (idx + 1 >= deck.length) {
      playCelebration();
      setDone(true);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const columnBoard = (
    <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 flex flex-col items-center gap-2.5">
      <button
        type="button"
        disabled={!examMode && status === 'correct'}
        onClick={handleToggleCarry}
        className={`min-h-[40px] px-4 rounded-full border-2 text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95 ${
          carryMarked
            ? 'bg-[var(--accent)] border-[var(--accent)] text-white shadow-xs'
            : 'bg-[var(--bg-surface)] border-dashed border-[var(--accent)] text-[var(--accent-ink)]'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>
          {carryMarked
            ? current.op === '+'
              ? 'Đang bật: Nhớ 1 sang hàng chục ✓'
              : 'Đang bật: Đã mượn 1 chục ✓'
            : current.op === '+'
              ? 'Chạm bật: Nhớ 1'
              : 'Chạm bật: Mượn 1'}
        </span>
      </button>

      <div
        className="grid items-center text-center tabular-nums gap-y-1 gap-x-2"
        style={{ gridTemplateColumns: `30px repeat(${cols}, 50px)` }}
      >
        <span />
        {headers.map((h, i) => (
          <span key={h} className="text-[11px] font-bold text-[var(--text-muted)]">
            {h}
            {i === cols - 2 && carryMarked && (
              <span className="ml-1 inline-block px-1.5 rounded-full bg-[var(--accent)] text-white text-[10px]">
                {current.op === '+' ? '+1' : '-1'}
              </span>
            )}
          </span>
        ))}

        <span />
        {dA.map((ch, i) => (
          <span key={`a-${i}`} className="text-2xl sm:text-3xl font-extrabold text-[var(--text-main)]">
            {ch.trim()}
          </span>
        ))}

        <span className="text-2xl sm:text-3xl font-extrabold text-[var(--accent)]">{current.op}</span>
        {dB.map((ch, i) => (
          <span key={`b-${i}`} className="text-2xl sm:text-3xl font-extrabold text-[var(--text-main)]">
            {ch.trim()}
          </span>
        ))}

        <div
          className="my-1 border-t-2 border-[var(--text-main)]"
          style={{ gridColumn: `1 / span ${cols + 1}` }}
        />

        <span />
        {Array.from({ length: answerOffset }).map((_, spIdx) => (
          <span key={`sp-${spIdx}`} />
        ))}
        {digits.map((val, colIdx) => {
          const isSelected = activeCol === colIdx && (examMode || status !== 'correct');
          return (
            <button
              key={`ans-${colIdx}`}
              type="button"
              disabled={!examMode && status === 'correct'}
              onClick={() => {
                playTap();
                setActiveCol(colIdx);
              }}
              className={`h-13 w-12.5 rounded-2xl border-2 text-2xl sm:text-3xl font-extrabold flex items-center justify-center transition ${
                !examMode && status === 'correct'
                  ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success)]'
                  : isSelected
                    ? 'bg-[var(--bg-surface)] border-[var(--primary)] ring-2 ring-[var(--primary-soft)] text-[var(--primary-ink)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-main)]'
              }`}
            >
              {val || '?'}
            </button>
          );
        })}
      </div>
    </div>
  );

  const digitKeypad = (
    <div className="grid grid-cols-3 gap-1.5">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
        <button
          key={d}
          type="button"
          disabled={!examMode && status === 'correct'}
          onClick={() => handleDigitPress(d)}
          className="min-h-[45px] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] hover:border-[var(--primary)] active:scale-95 text-lg font-extrabold text-[var(--text-main)] tabular-nums"
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        disabled={!examMode && status === 'correct'}
        onClick={() => {
          playTap();
          const blank = Array(answerCols).fill('');
          setDigits(blank);
          setActiveCol(answerCols - 1);
          emitExamUpdate(blank, carryMarked);
        }}
        className="min-h-[45px] rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-soft)] text-xs font-bold text-[var(--text-secondary)] active:scale-95"
      >
        Xóa hết
      </button>
      <button
        type="button"
        disabled={!examMode && status === 'correct'}
        onClick={() => handleDigitPress(0)}
        className="min-h-[45px] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] hover:border-[var(--primary)] active:scale-95 text-lg font-extrabold text-[var(--text-main)] tabular-nums"
      >
        0
      </button>
      <button
        type="button"
        disabled={!examMode && status === 'correct'}
        onClick={handleBackspace}
        className="min-h-[45px] rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent-ink)] font-bold text-sm flex items-center justify-center gap-1 active:scale-95"
        aria-label="Xóa 1 chữ số"
      >
        <Delete className="w-4 h-4" />
      </button>
    </div>
  );

  if (examMode) {
    return (
      <div className="grid grid-cols-1 min-[960px]:grid-cols-2 gap-4 items-center">
        {columnBoard}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[var(--text-secondary)] text-center">
            Điền từ Hàng đơn vị (bên phải) sang trái
          </div>
          {digitKeypad}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div
        key={`${current.id}-${shakeKey}`}
        className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 sm:p-5 space-y-4 ${
          status === 'wrong' ? 'animate-gentle-shake' : ''
        }`}
        style={{ boxShadow: 'var(--book-shadow)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
              Đặt tính dọc · Câu {idx + 1}/{deck.length}
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-main)] mt-1">
              Điền từ Hàng đơn vị sang trái &amp; bật nút {current.op === '+' ? '"Nhớ 1"' : '"Mượn 1"'}!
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
        <div className="grid grid-cols-1 min-[960px]:grid-cols-[1.1fr_0.9fr] gap-4 min-[960px]:gap-6 items-start">
          <div className="space-y-3">
            {columnBoard}
            {feedback && (
              <div
                className={`rounded-2xl p-3 text-sm border animate-gentle-pop space-y-1 ${
                  status === 'correct'
                    ? 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--text-main)]'
                    : 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--text-main)]'
                }`}
              >
                {starNote && (
                  <div className="font-extrabold text-[var(--primary-ink)]">{starNote}</div>
                )}
                <p>{feedback}</p>
                {carryNudge && (
                  <p className="text-xs font-bold text-[var(--warning-ink)] bg-[var(--warning-bg)] rounded-xl px-2.5 py-1.5 border border-[var(--warning-border)]">
                    {carryNudge}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3">
            {digitKeypad}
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
                  <span>{idx + 1 >= deck.length ? 'Hoàn thành' : 'Tiếp tục'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!allFilled}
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
