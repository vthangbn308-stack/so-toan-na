import React, { useState, useEffect, useMemo } from 'react';
import { Check, ArrowRight, Lightbulb, Delete, Sparkles } from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function createColumnRound(level, idx) {
  // Bậc 3 & 4 pha thêm số 3 chữ số + cộng trừ có nhớ 2 chữ số khó
  if (level >= 3 && idx % 2 === 1) {
    const isAdd = idx % 4 === 1;
    if (isAdd) {
      const a1 = randInt(1, 5);
      const a2 = randInt(1, 4);
      const a3 = randInt(4, 9);
      const b1 = randInt(1, 8 - a1);
      const b2 = randInt(1, 8 - a2 - 1);
      const b3 = randInt(10 - a3, 9); // Có nhớ từ hàng đơn vị sang hàng chục!
      const a = a1 * 100 + a2 * 10 + a3;
      const b = b1 * 100 + b2 * 10 + b3;
      const ans = a + b;
      return {
        id: `col-3d-add-${idx}-${a}-${b}`,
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
          `Cộng hàng trăm: ${a1} + ${b1} = ${a1 + b1} → kết quả ${ans}.`,
        ],
        explanation: `${a} + ${b} = ${ans}.`,
      };
    }
    const a1 = randInt(4, 8);
    const a2 = randInt(3, 8);
    const a3 = randInt(1, 5);
    const b1 = randInt(1, a1 - 1);
    const b2 = randInt(1, a2 - 2);
    const b3 = randInt(a3 + 2, 9); // Mượn 1 chục ở hàng đơn vị!
    const a = a1 * 100 + a2 * 10 + a3;
    const b = b1 * 100 + b2 * 10 + b3;
    const ans = a - b;
    return {
      id: `col-3d-sub-${idx}-${a}-${b}`,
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
        `Hàng trăm: ${a1} - ${b1} = ${a1 - b1} → kết quả ${ans}.`,
      ],
      explanation: `${a} - ${b} = ${ans}.`,
    };
  }

  // Cộng hoặc trừ có nhớ 2 chữ số (phạm vi 100)
  if (idx % 2 === 0) {
    const oA = randInt(4, 9);
    const oB = randInt(10 - oA, 9);
    const tA = randInt(2, 5);
    const tB = randInt(1, 8 - tA);
    const a = tA * 10 + oA;
    const b = tB * 10 + oB;
    const ans = a + b;
    return {
      id: `col-2d-add-${idx}-${a}-${b}`,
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
        `Hàng chục: ${tA} + ${tB} thêm 1 nhớ bằng ${tA + tB + 1}.`,
        `Kết quả là ${ans}!`,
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
      `Hàng chục: ${tB} thêm 1 bằng ${tB + 1}, lấy ${tA} - ${tB + 1} = ${tA - tB - 1}.`,
      `Kết quả là ${ans}!`,
    ],
    explanation: `${a} - ${b} = ${ans}.`,
  };
}

/**
 * Game Mốc 2 #1: Đặt tính dọc có nhớ (ColumnMathGame)
 * Điền từng hàng từ phải sang trái (Đơn vị -> bật nút "Nhớ 1 / Mượn 1" -> Chục -> Trăm).
 */
export default function ColumnMathGame({
  selectedLevel = 2,
  settings,
  equippedAccessory = 'none',
  onQuestionChange,
  onOpenHint,
  onAnswerEvaluated,
  onFinishSession,
}) {
  const deck = useMemo(
    () => Array.from({ length: 5 }, (_, i) => createColumnRound(selectedLevel, i)),
    [selectedLevel]
  );

  const [idx, setIdx] = useState(0);
  const current = deck[idx];
  const cols = String(current.expected).length; // 2 hoặc 3 cột

  // cells lưu từ trái sang phải: [trăm, chục, đơn vị] hoặc [chục, đơn vị]
  const [digits, setDigits] = useState(() => Array(cols).fill(''));
  const [activeCol, setActiveCol] = useState(cols - 1); // Bắt đầu từ Hàng đơn vị (cột phải cùng!)
  const [carryMarked, setCarryMarked] = useState(false);
  const [status, setStatus] = useState('idle'); // 'idle' | 'correct' | 'wrong'
  const [feedback, setFeedback] = useState('');
  const [starNote, setStarNote] = useState('');
  const [earnedSum, setEarnedSum] = useState(0);
  const [done, setDone] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    const c = String(current.expected).length;
    setDigits(Array(c).fill(''));
    setActiveCol(c - 1); // Luôn bắt đầu ở Hàng đơn vị
    setCarryMarked(false);
    setStatus('idle');
    setFeedback('');
    setStarNote('');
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
  const headers = cols === 3 ? ['Trăm', 'Chục', 'Đ.vị'] : ['Chục', 'Đ.vị'];

  const handleDigitPress = (d) => {
    if (status === 'correct') return;
    playTap();
    setDigits((prev) => {
      const next = [...prev];
      next[activeCol] = String(d);
      return next;
    });
    if (status === 'wrong') setStatus('idle');
    // Tự động chuyển sang cột bên trái (Đơn vị -> Chục -> Trăm)
    if (activeCol > 0) {
      setActiveCol(activeCol - 1);
    }
  };

  const handleBackspace = () => {
    if (status === 'correct') return;
    playTap();
    setDigits((prev) => {
      const next = [...prev];
      if (next[activeCol] !== '') {
        next[activeCol] = '';
      } else if (activeCol < cols - 1) {
        next[activeCol + 1] = '';
        setActiveCol(activeCol + 1);
      }
      return next;
    });
  };

  const allFilled = digits.every((d) => d !== '');

  const handleCheck = () => {
    if (!allFilled || status === 'correct') return;
    const givenNum = Number(digits.join(''));
    if (givenNum === current.expected) {
      playCorrect();
      setStatus('correct');
      const award = onAnswerEvaluated?.(current, true);
      setEarnedSum((s) => s + (award?.stars || 0));
      setStarNote(award?.note || '');
      setFeedback(`Chính xác tuyệt đối! ${current.a} ${current.op} ${current.b} = ${current.expected}.`);
    } else {
      playTryAgain();
      setStatus('wrong');
      setShakeKey((k) => k + 1);
      onAnswerEvaluated?.(current, false);
      const expectedOnes = current.expected % 10;
      const givenOnes = Number(digits[cols - 1]);
      if (givenOnes !== expectedOnes) {
        setFeedback('Kiểm tra lại Hàng đơn vị (cột bên phải) trước nhé!');
        setActiveCol(cols - 1);
      } else if (current.needsCarry && !carryMarked) {
        setFeedback(
          `Hàng đơn vị đúng rồi! Nhưng nhớ bật nút "${current.op === '+' ? 'Nhớ 1' : 'Mượn 1'}" rồi tính lại Hàng chục nhé!`
        );
        setActiveCol(cols - 2);
      } else {
        setFeedback('Hàng đơn vị chuẩn rồi — kiểm tra lại Hàng chục hoặc Hàng trăm nhé!');
        setActiveCol(cols - 2);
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

  return (
    <div className="w-full max-w-xl mx-auto space-y-4">
      <div
        key={`${current.id}-${shakeKey}`}
        className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 sm:p-6 space-y-5 ${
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
              Điền từ Hàng đơn vị sang trái &amp; nhớ bật nút {current.op === '+' ? '"Nhớ 1"' : '"Mượn 1"'}!
            </h3>
          </div>
          <MascotSVG
            type={settings.mascot}
            mood={status === 'correct' ? 'happy' : status === 'wrong' ? 'thinking' : 'normal'}
            accessory={equippedAccessory}
            size={52}
            className="shrink-0"
          />
        </div>

        {/* Bảng đặt tính dọc tương tác từng hàng */}
        <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-5 flex flex-col items-center gap-3">
          {/* Nút bật/tắt Nhớ 1 / Mượn 1 ngay trên cột Hàng chục */}
          <button
            type="button"
            disabled={status === 'correct'}
            onClick={() => {
              playTap();
              setCarryMarked((v) => !v);
            }}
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
            style={{ gridTemplateColumns: `34px repeat(${cols}, 54px)` }}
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
              <span key={`a-${i}`} className="text-3xl font-extrabold text-[var(--text-main)]">
                {ch.trim()}
              </span>
            ))}

            <span className="text-3xl font-extrabold text-[var(--accent)]">{current.op}</span>
            {dB.map((ch, i) => (
              <span key={`b-${i}`} className="text-3xl font-extrabold text-[var(--text-main)]">
                {ch.trim()}
              </span>
            ))}

            <div
              className="my-1.5 border-t-2 border-[var(--text-main)]"
              style={{ gridColumn: `1 / span ${cols + 1}` }}
            />

            <span />
            {digits.map((val, colIdx) => {
              const isSelected = activeCol === colIdx && status !== 'correct';
              return (
                <button
                  key={`ans-${colIdx}`}
                  type="button"
                  disabled={status === 'correct'}
                  onClick={() => {
                    playTap();
                    setActiveCol(colIdx);
                  }}
                  className={`h-14 w-13.5 rounded-2xl border-2 text-3xl font-extrabold flex items-center justify-center transition ${
                    status === 'correct'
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

        {/* Hàng phím số gọn cho iPad (tránh bàn phím iOS) */}
        <div className="grid grid-cols-6 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
            <button
              key={d}
              type="button"
              disabled={status === 'correct'}
              onClick={() => handleDigitPress(d)}
              className="min-h-[48px] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] hover:border-[var(--primary)] active:scale-95 text-lg font-extrabold text-[var(--text-main)] tabular-nums"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            disabled={status === 'correct'}
            onClick={handleBackspace}
            className="col-span-2 min-h-[48px] rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent-ink)] font-bold text-sm flex items-center justify-center gap-1 active:scale-95"
          >
            <Delete className="w-4 h-4" /> Xóa
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-2xl p-3.5 text-sm border animate-gentle-pop ${
              status === 'correct'
                ? 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--text-main)]'
                : 'bg-[var(--warning-soft)] border-[var(--warning)]/40 text-[var(--text-main)]'
            }`}
          >
            {starNote && <div className="font-extrabold text-[var(--primary-ink)] mb-0.5">{starNote}</div>}
            <p>{feedback}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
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
  );
}
