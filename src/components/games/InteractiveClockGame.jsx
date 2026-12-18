import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Check, ArrowRight, Lightbulb, Minus, Plus, RotateCw } from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

const CLOCK_CHALLENGES = [
  {
    id: 'clk-1',
    subject: 'math',
    trackId: 'track-4',
    topic: 'Xoay kim đồng hồ',
    level: 2,
    targetHour: 7,
    targetMinute: 30,
    prompt: 'Hãy xoay hai kim đồng hồ chỉ đúng: 7 giờ 30 phút (7 giờ rưỡi).',
    hints: [
      '30 phút (giờ rưỡi) thì kim dài màu cam chỉ thẳng xuống số 6.',
      'Chỉnh kim giờ về 7 giờ (kim ngắn sẽ tự nhích giữa số 7 và số 8).',
      'Kéo kim hoặc bấm nút + / - bên dưới để đạt 7 giờ 30 phút nhé!',
    ],
    explanation: '7 giờ 30 phút: kim ngắn ở giữa 7 và 8, kim dài chỉ số 6.',
  },
  {
    id: 'clk-2',
    subject: 'math',
    trackId: 'track-4',
    topic: 'Xoay kim đồng hồ',
    level: 2,
    targetHour: 9,
    targetMinute: 15,
    prompt: 'Xoay kim đồng hồ đến đúng lúc: 9 giờ 15 phút.',
    hints: [
      '15 phút thì kim dài màu cam chỉ thẳng vào số 3.',
      'Kim ngắn chỉ giờ đặt ở 9 giờ.',
      'Đáp án đúng: 9 giờ 15 phút!',
    ],
    explanation: '9 giờ 15 phút: kim ngắn nhích qua số 9, kim dài chỉ số 3.',
  },
  {
    id: 'clk-3',
    subject: 'math',
    trackId: 'track-4',
    topic: 'Xoay kim đồng hồ',
    level: 3,
    targetHour: 4,
    targetMinute: 45,
    prompt: 'Xoay kim đồng hồ đến lúc: 4 giờ 45 phút (5 giờ kém 15 phút).',
    hints: [
      '45 phút thì kim dài chỉ thẳng sang số 9.',
      'Kim giờ đang ở 4 giờ 45 phút (gần tới số 5 nhưng vẫn thuộc 4 giờ!).',
      'Đặt 4 giờ và 45 phút nhé!',
    ],
    explanation: '4 giờ 45 phút: kim dài chỉ số 9, kim ngắn gần sát số 5.',
  },
  {
    id: 'clk-4',
    subject: 'math',
    trackId: 'track-4',
    topic: 'Tính thời gian & Xoay kim',
    level: 3,
    targetHour: 8,
    targetMinute: 45,
    prompt: 'Bây giờ là 8 giờ 15 phút. Sau 30 phút nữa là mấy giờ? Hãy xoay kim đến giờ đó!',
    hints: [
      'Giữ nguyên 8 giờ, cộng thêm phút: 15 phút + 30 phút = 45 phút.',
      'Vậy 30 phút sau sẽ là 8 giờ 45 phút.',
      'Xoay kim giờ đến 8 và kim phút đến số 9 (45 phút)!',
    ],
    explanation: '8 giờ 15 phút + 30 phút = 8 giờ 45 phút.',
  },
  {
    id: 'clk-5',
    subject: 'math',
    trackId: 'track-4',
    topic: 'Tính thời gian & Xoay kim',
    level: 4,
    targetHour: 10,
    targetMinute: 0,
    prompt: 'Na bắt đầu đọc sách lúc 9 giờ 30 phút và đọc trong 30 phút. Xoay kim chỉ giờ Na đọc xong!',
    hints: [
      '9 giờ 30 phút cộng thêm 30 phút nữa là tròn 1 giờ mới!',
      '30 phút + 30 phút = 60 phút = 1 giờ.',
      '9 giờ + 1 giờ = 10 giờ đúng (kim dài chỉ số 12)!',
    ],
    explanation: '9 giờ 30 phút + 30 phút = 10 giờ đúng.',
  },
];

/**
 * Game Mốc 2 #2: Xoay kim đồng hồ bằng ngón tay (InteractiveClockGame)
 * Hỗ trợ kéo xoay kim giờ/kim phút trực tiếp bằng Pointer Events trên SVG + nút bấm chỉnh nhanh chuẩn từng bước 15 phút.
 */
export default function InteractiveClockGame({
  settings,
  equippedAccessory = 'none',
  onQuestionChange,
  onOpenHint,
  onAnswerEvaluated,
  onFinishSession,
}) {
  const deck = useMemo(() => CLOCK_CHALLENGES, []);
  const [idx, setIdx] = useState(0);
  const [hour, setHour] = useState(12);
  const [minute, setMinute] = useState(0);
  const [activeHand, setActiveHand] = useState('minute'); // 'hour' | 'minute'
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const [starNote, setStarNote] = useState('');
  const [earnedSum, setEarnedSum] = useState(0);
  const [done, setDone] = useState(false);

  const svgRef = useRef(null);
  const draggingRef = useRef(false);
  const current = deck[idx];

  useEffect(() => {
    setHour(12);
    setMinute(0);
    setActiveHand('hour');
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
          Chuyên gia xem giờ {settings.childName} đây rồi!
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">
          Xoay chính xác cả {deck.length} chiếc đồng hồ · Nhận thêm{' '}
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

  const updateHandFromPointer = (clientX, clientY) => {
    if (!svgRef.current || status === 'correct') return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (activeHand === 'hour') {
      let h = Math.round(deg / 30) % 12;
      if (h === 0) h = 12;
      setHour(h);
    } else {
      // Khớp mượt về bội 15 phút (0, 15, 30, 45) để bé lớp 2 xoay cực chuẩn trên iPad
      const quarter = Math.round(deg / 90) % 4;
      setMinute(quarter * 15);
    }
    if (status === 'wrong') setStatus('idle');
  };

  const handlePointerDown = (e) => {
    if (status === 'correct') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    updateHandFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    updateHandFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    if (draggingRef.current) {
      draggingRef.current = false;
      playTap();
    }
  };

  const stepHour = (delta) => {
    if (status === 'correct') return;
    playTap();
    setHour((h) => {
      let n = ((h - 1 + delta) % 12 + 12) % 12 + 1;
      return n;
    });
    if (status === 'wrong') setStatus('idle');
  };

  const stepMinute = (delta) => {
    if (status === 'correct') return;
    playTap();
    setMinute((m) => ((m + delta) % 60 + 60) % 60);
    if (status === 'wrong') setStatus('idle');
  };

  const handleCheck = () => {
    if (status === 'correct') return;
    const ok = hour === current.targetHour && minute === current.targetMinute;
    if (ok) {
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
      if (minute !== current.targetMinute) {
        setFeedback(`Kim phút đang chỉ ${minute} phút chưa khớp! Chạm chọn "Kim phút" hoặc bấm +/- 15 phút nhé.`);
      } else {
        setFeedback(`Kim phút chuẩn rồi, kiểm tra lại kim giờ (đang là ${hour} giờ) nhé!`);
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

  const cx = 120;
  const cy = 120;
  const r = 98;
  const hourAngle = (((hour % 12) + minute / 60) * 30 - 90) * (Math.PI / 180);
  const minuteAngle = (minute * 6 - 90) * (Math.PI / 180);
  const hx = cx + Math.cos(hourAngle) * 50;
  const hy = cy + Math.sin(hourAngle) * 50;
  const mx = cx + Math.cos(minuteAngle) * 74;
  const my = cy + Math.sin(minuteAngle) * 74;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
              Xoay kim đồng hồ · Câu {idx + 1}/{deck.length} · Bậc {current.level}
            </span>
            <h3 className="text-base sm:text-xl font-extrabold text-[var(--text-main)] mt-1.5 leading-snug">
              {current.prompt}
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

        {/* Đồng hồ SVG tương tác kéo bằng ngón tay */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-6 bg-[var(--bg-paper)] rounded-2xl border border-[var(--border-soft)] p-4">
          <div className="flex flex-col items-center gap-2">
            <svg
              ref={svgRef}
              width="230"
              height="230"
              viewBox="0 0 240 240"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{ touchAction: 'none' }}
              className="cursor-pointer select-none"
              role="img"
              aria-label="Đồng hồ tương tác xoay kim"
            >
              <circle cx={cx} cy={cy} r={r + 8} fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="4" />
              <circle cx={cx} cy={cy} r={r} fill="var(--bg-surface)" />

              {Array.from({ length: 12 }).map((_, i) => {
                const n = i + 1;
                const ang = (n * 30 - 90) * (Math.PI / 180);
                const hl = n === 12 || n === 3 || n === 6 || n === 9;
                return (
                  <g key={n}>
                    <line
                      x1={cx + Math.cos(ang) * (r - 11)}
                      y1={cy + Math.sin(ang) * (r - 11)}
                      x2={cx + Math.cos(ang) * (r - 2)}
                      y2={cy + Math.sin(ang) * (r - 2)}
                      stroke="var(--text-secondary)"
                      strokeWidth={hl ? '3' : '1.8'}
                    />
                    <text
                      x={cx + Math.cos(ang) * (r - 24)}
                      y={cy + Math.sin(ang) * (r - 24) + 5}
                      textAnchor="middle"
                      fontSize={hl ? '16' : '14'}
                      fontWeight={hl ? '800' : '600'}
                      fill={hl ? 'var(--primary-ink)' : 'var(--text-main)'}
                    >
                      {n}
                    </text>
                  </g>
                );
              })}

              {/* Kim phút */}
              <line
                x1={cx}
                y1={cy}
                x2={mx}
                y2={my}
                stroke="var(--accent)"
                strokeWidth={activeHand === 'minute' ? '6' : '4.5'}
                strokeLinecap="round"
              />
              <circle
                cx={mx}
                cy={my}
                r={activeHand === 'minute' ? '9' : '6'}
                fill="var(--accent)"
                opacity="0.85"
              />

              {/* Kim giờ */}
              <line
                x1={cx}
                y1={cy}
                x2={hx}
                y2={hy}
                stroke="var(--text-main)"
                strokeWidth={activeHand === 'hour' ? '8' : '6.5'}
                strokeLinecap="round"
              />
              <circle
                cx={hx}
                cy={hy}
                r={activeHand === 'hour' ? '8' : '5'}
                fill="var(--text-main)"
              />

              <circle cx={cx} cy={cy} r="7" fill="var(--primary)" stroke="var(--bg-surface)" strokeWidth="2.5" />
            </svg>
            <span className="text-[11px] font-bold text-[var(--text-muted)] flex items-center gap-1">
              <RotateCw className="w-3.5 h-3.5" /> Chạm hoặc kéo ngón tay quanh mặt đồng hồ
            </span>
          </div>

          {/* Bộ điều khiển chọn kim & nút chỉnh từng bước */}
          <div className="w-full max-w-[230px] space-y-3">
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] py-3 px-4 text-center">
              <div className="text-[11px] font-bold text-[var(--text-muted)]">Đồng hồ đang chỉ</div>
              <div className="text-2xl font-extrabold text-[var(--primary-ink)] tabular-nums mt-0.5">
                {hour} giờ {String(minute).padStart(2, '0')} phút
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--border-soft)]">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setActiveHand('hour');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-extrabold transition ${
                  activeHand === 'hour'
                    ? 'bg-[var(--text-main)] text-[var(--bg-surface)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Kéo Kim giờ
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setActiveHand('minute');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-extrabold transition ${
                  activeHand === 'minute'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Kéo Kim phút
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => stepHour(-1)}
                  aria-label="Giảm 1 giờ"
                  className="touch-target flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] font-bold text-xs flex items-center justify-center gap-1"
                >
                  <Minus className="w-3.5 h-3.5" /> 1 giờ
                </button>
                <button
                  type="button"
                  onClick={() => stepHour(1)}
                  aria-label="Tăng 1 giờ"
                  className="touch-target flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] font-bold text-xs flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> 1 giờ
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => stepMinute(-15)}
                  aria-label="Giảm 15 phút"
                  className="touch-target flex-1 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent-ink)] font-bold text-xs flex items-center justify-center gap-1"
                >
                  <Minus className="w-3.5 h-3.5" /> 15 phút
                </button>
                <button
                  type="button"
                  onClick={() => stepMinute(15)}
                  aria-label="Tăng 15 phút"
                  className="touch-target flex-1 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent-ink)] font-bold text-xs flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> 15 phút
                </button>
              </div>
            </div>
          </div>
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
              onClick={handleCheck}
              className="touch-target rounded-2xl bg-[var(--primary)] text-white text-sm font-bold flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Kiểm tra giờ
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
