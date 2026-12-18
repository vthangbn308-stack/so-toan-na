import React, { useState, useEffect } from 'react';
import { Volume2, Lightbulb, Flag, Check, ArrowRight } from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import MathVisual from '../visuals/MathVisual.jsx';
import NumPad from '../layout/NumPad.jsx';
import { LEVEL_META } from '../../data/schema.js';
import { speakVietnamese } from '../../engines/speechEngine.js';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

/**
 * Mini-game Mốc 1 #1: Vượt đá qua sông (PathQuestGame)
 * Hỗ trợ đầy đủ tự nhập số qua NumPad.jsx (giảm trắc nghiệm đoán mò) và trắc nghiệm (đồng hồ/so sánh).
 * Luôn giữ tối đa 2 nút hành động chính (Kiểm tra / Tiếp tục và Gợi ý).
 */
export default function PathQuestGame({
  questions = [],
  settings,
  equippedAccessory = 'none',
  onQuestionChange,
  onOpenHint,
  onAnswerEvaluated,
  onFinishSession,
}) {
  const deck = questions.slice(0, 6);
  const [idx, setIdx] = useState(0);
  const [numVal, setNumVal] = useState('');
  const [mcqVal, setMcqVal] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'correct' | 'wrong'
  const [feedback, setFeedback] = useState('');
  const [starNote, setStarNote] = useState('');
  const [mood, setMood] = useState('normal');
  const [shakeKey, setShakeKey] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [earnedSum, setEarnedSum] = useState(0);
  const [done, setDone] = useState(false);

  const current = deck[idx];

  useEffect(() => {
    setNumVal('');
    setMcqVal('');
    setStatus('idle');
    setFeedback('');
    setStarNote('');
    setMood('normal');
    onQuestionChange?.(current || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, current?.id]);

  if (deck.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
        Chưa có đủ câu hỏi ở bậc này cho trò Vượt đá qua sông.
      </div>
    );
  }

  if (done) {
    return (
      <div className="max-w-lg mx-auto my-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-7 text-center space-y-4 animate-gentle-pop">
        <div className="flex justify-center">
          <MascotSVG type={settings.mascot} mood="happy" accessory={equippedAccessory} size={104} />
        </div>
        <h3 className="text-2xl font-extrabold text-[var(--text-main)]">
          Qua sông an toàn rồi {settings.childName} ơi!
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">
          {settings.childName} đã vượt hết {deck.length} phiến đá và nhận thêm{' '}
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
          Quay lại bài học
        </button>
      </div>
    );
  }

  const lvMeta = LEVEL_META[current.level] || LEVEL_META[2];
  const canSubmit = current.kind === 'numpad' ? numVal.trim().length > 0 : mcqVal.trim().length > 0;

  const handleCheck = () => {
    if (status === 'correct' || !canSubmit) return;
    const given = current.kind === 'numpad' ? numVal.trim() : mcqVal.trim();
    const isRight = String(given) === String(current.answer).trim();

    if (isRight) {
      playCorrect();
      setStatus('correct');
      setMood('happy');
      setCorrectCount((c) => c + 1);
      const award = onAnswerEvaluated?.(current, true);
      setEarnedSum((s) => s + (award?.stars || 0));
      setFeedback(current.explanation);
      setStarNote(award?.note || '');
    } else {
      playTryAgain();
      setStatus('wrong');
      setMood('thinking');
      setShakeKey((k) => k + 1);
      onAnswerEvaluated?.(current, false);
      setFeedback(`Chưa chuẩn một xíu thôi! ${settings.childName} kiểm tra lại hoặc bấm Gợi ý nhé.`);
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

  const progressPct = Math.round(((idx + (status === 'correct' ? 1 : 0)) / deck.length) * 100);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-3">
      {/* Dòng suối & các phiến đá tối giản */}
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-3 sm:px-4">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--text-secondary)] mb-1.5">
          <span>
            Vượt đá qua sông · Phiến đá {idx + 1}/{deck.length}
          </span>
          <span className="text-[var(--primary-ink)]">
            {lvMeta.shortName} · +{lvMeta.stars} ⭐
          </span>
        </div>

        <div className="relative h-20 rounded-2xl bg-[var(--primary-soft)] border border-[var(--border-soft)] overflow-hidden px-4 flex items-end pb-2">
          <div className="absolute left-0 top-0 bottom-0 w-9 bg-[var(--bg-subtle)] border-r border-[var(--border-soft)]" />
          <div className="absolute right-0 top-0 bottom-0 w-11 bg-[var(--bg-subtle)] border-l border-[var(--border-soft)] flex flex-col items-center justify-center">
            <Flag className="w-4 h-4 text-[var(--accent)]" />
            <span className="text-[10px] font-extrabold text-[var(--primary-ink)]">Đích</span>
          </div>

          <div className="relative z-10 w-full flex items-center justify-between px-7">
            {deck.map((q, i) => {
              const passed = i < idx || (i === idx && status === 'correct');
              const active = i === idx && status !== 'correct';
              return (
                <div
                  key={q.id || i}
                  className={`w-9 h-6 rounded-full border-2 flex items-center justify-center text-[11px] font-extrabold transition-all ${
                    passed
                      ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                      : active
                        ? 'bg-[var(--bg-surface)] border-[var(--accent)] text-[var(--accent-ink)] scale-110'
                        : 'bg-[var(--bg-paper)] border-[var(--border-strong)] text-[var(--text-muted)]'
                  }`}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>

          <div
            className="absolute bottom-5 z-20 transition-all duration-500 ease-out pointer-events-none"
            style={{ left: `calc(${Math.max(4, Math.min(88, progressPct * 0.82 + 4))}% - 22px)` }}
          >
            <MascotSVG type={settings.mascot} mood={mood} accessory={equippedAccessory} size={46} />
          </div>
        </div>
      </div>

      {/* Câu hỏi chính — 2 cột song song trên iPad ngang (>= 960px), 1 cột trên dọc */}
      <div
        key={`${current.id}-${shakeKey}`}
        className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 sm:p-5 ${
          status === 'wrong' ? 'animate-gentle-shake' : ''
        }`}
      >
        <div className="grid grid-cols-1 min-[960px]:grid-cols-[1.12fr_0.88fr] gap-4 min-[960px]:gap-6 items-start">
          {/* Cột trái: Đề + Hình SVG + Phản hồi */}
          <div className="space-y-3.5 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-main)] leading-snug">
                {current.prompt}
              </h3>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  speakVietnamese(current.speechText || current.prompt);
                }}
                className="touch-target rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--primary-ink)] flex items-center justify-center shrink-0"
                title="Đọc đề bài"
                aria-label="Đọc đề bài"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {current.visual && (
              <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 flex justify-center">
                <MathVisual visual={current.visual} compact />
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

          {/* Cột phải: NumPad / Trắc nghiệm + 2 nút hành động */}
          <div className="space-y-3">
            {current.kind === 'numpad' ? (
              <NumPad
                value={numVal}
                unit={current.unit}
                compact
                disabled={status === 'correct'}
                status={status}
                onChange={(v) => {
                  setNumVal(v);
                  if (status === 'wrong') setStatus('idle');
                }}
                onSubmit={handleCheck}
              />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {(current.options || []).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={status === 'correct'}
                    onClick={() => {
                      playTap();
                      setMcqVal(opt);
                      if (status === 'wrong') setStatus('idle');
                    }}
                    className={`touch-target px-3.5 py-3 rounded-2xl border-2 text-base font-bold transition ${
                      status === 'correct' && opt === current.answer
                        ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--text-main)]'
                        : mcqVal === opt
                          ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)]'
                          : 'bg-[var(--bg-paper)] border-[var(--border-soft)] text-[var(--text-main)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onOpenHint?.();
                }}
                className="touch-target rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--text-main)] font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
                Gợi ý
              </button>

              {status === 'correct' ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="touch-target rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold text-sm flex items-center justify-center gap-1.5"
                >
                  <span>{idx + 1 >= deck.length ? 'Về đích' : 'Tiếp tục'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={handleCheck}
                  className="touch-target rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-45 text-white font-bold text-sm flex items-center justify-center gap-1.5"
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
