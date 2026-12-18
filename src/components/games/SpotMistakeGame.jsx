import React, { useState, useEffect } from 'react';
import { Volume2, Lightbulb, ArrowRight, CheckCircle2, PenLine } from 'lucide-react';
import MascotSVG from '../visuals/MascotSVG.jsx';
import { LEVEL_META } from '../../data/schema.js';
import { speakVietnamese } from '../../engines/speechEngine.js';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

/**
 * Mini-game Mốc 1 #2: Cô giáo nhí – Tìm lỗi sai (SpotMistakeGame)
 * Chạm đúng vị trí bị sai trong bài giải mẫu rồi chọn cách sửa chính xác.
 */
export default function SpotMistakeGame({
  questions = [],
  settings,
  equippedAccessory = 'none',
  onQuestionChange,
  onOpenHint,
  onAnswerEvaluated,
  onFinishSession,
}) {
  const deck = questions.slice(0, 5);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState('spot'); // 'spot' | 'fix' | 'done'
  const [wrongSeg, setWrongSeg] = useState(null);
  const [pickedFix, setPickedFix] = useState(null);
  const [mood, setMood] = useState('normal');
  const [feedback, setFeedback] = useState('');
  const [starNote, setStarNote] = useState('');
  const [earnedSum, setEarnedSum] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = deck[idx];

  useEffect(() => {
    setStage('spot');
    setWrongSeg(null);
    setPickedFix(null);
    setMood('normal');
    setFeedback('');
    setStarNote('');
    onQuestionChange?.(current || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, current?.id]);

  if (deck.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
        Chưa có câu tìm lỗi sai cho phần này.
      </div>
    );
  }

  if (finished) {
    return (
      <div className="max-w-lg mx-auto my-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-7 text-center space-y-4 animate-gentle-pop">
        <div className="flex justify-center">
          <MascotSVG type={settings.mascot} mood="happy" accessory={equippedAccessory} size={104} />
        </div>
        <h3 className="text-2xl font-extrabold text-[var(--text-main)]">
          Cô giáo nhí {settings.childName} chấm bài siêu chuẩn!
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">
          Đã soi đúng và sửa sạch {deck.length} bài tập mẫu · Nhận thêm{' '}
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

  const { context, segments, errorIndex, correctionOptions, correctFix } = current.mistake;
  const lvMeta = LEVEL_META[current.level] || LEVEL_META[2];

  const handleTapSegment = (sIdx) => {
    if (stage !== 'spot') return;
    if (sIdx === errorIndex) {
      playCorrect();
      setStage('fix');
      setMood('happy');
      setWrongSeg(null);
      setFeedback(`Mắt tinh quá ${settings.childName} ơi! Chọn cách sửa đúng ở bên dưới nhé.`);
    } else {
      playTryAgain();
      setMood('thinking');
      setWrongSeg(sIdx);
      setFeedback(`Chỗ "${segments[sIdx]}" bạn ấy làm đúng rồi! Soi kỹ chỗ khác nhé.`);
      onAnswerEvaluated?.(current, false);
    }
  };

  const handleChooseFix = (opt) => {
    if (stage !== 'fix') return;
    setPickedFix(opt);
    if (String(opt).trim() === String(correctFix).trim()) {
      playCorrect();
      setStage('done');
      setMood('happy');
      const award = onAnswerEvaluated?.(current, true);
      setEarnedSum((s) => s + (award?.stars || 0));
      setStarNote(award?.note || '');
      setFeedback(current.explanation);
    } else {
      playTryAgain();
      setMood('thinking');
      setFeedback(`Chưa khớp rồi! Bấm Gợi ý để soi lại phép tính nhé ${settings.childName}.`);
      onAnswerEvaluated?.(current, false);
    }
  };

  const handleNext = () => {
    playTap();
    if (idx + 1 >= deck.length) {
      playCelebration();
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5">
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <MascotSVG
              type={settings.mascot}
              mood={mood}
              accessory={equippedAccessory}
              size={54}
              className="shrink-0"
            />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                <PenLine className="w-3 h-3" />
                Cô giáo nhí · Bài {idx + 1}/{deck.length} · {lvMeta.shortName}
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-main)] mt-1 leading-snug">
                {current.prompt}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTap();
              speakVietnamese(current.speechText || current.prompt);
            }}
            className="touch-target rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--primary-ink)] flex items-center justify-center shrink-0"
            aria-label="Đọc đề bài"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        {/* Giấy bài làm mẫu */}
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-4 sm:p-5 space-y-4 paper-grid">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[var(--text-muted)] uppercase tracking-wider">{context}</span>
            <span className="text-[var(--primary-ink)]">
              {stage === 'spot' ? 'Bước 1: Chạm ô bị sai' : stage === 'fix' ? 'Bước 2: Chọn cách sửa' : 'Đã sửa xong!'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 py-3">
            {segments.map((seg, sIdx) => {
              const isErr = sIdx === errorIndex;
              const spotted = stage !== 'spot' && isErr;
              const fixed = stage === 'done' && isErr;
              const isWrong = wrongSeg === sIdx;

              return (
                <button
                  key={sIdx}
                  type="button"
                  disabled={stage !== 'spot'}
                  onClick={() => handleTapSegment(sIdx)}
                  className={`touch-target px-4 py-2.5 rounded-2xl border-2 text-lg font-extrabold transition active:scale-95 ${
                    fixed
                      ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success)]'
                      : spotted
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-ink)] line-through decoration-2'
                        : isWrong
                          ? 'bg-[var(--warning-soft)] border-[var(--warning)] animate-gentle-shake text-[var(--text-main)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-soft)] hover:border-[var(--primary)] text-[var(--text-main)]'
                  }`}
                >
                  {fixed ? correctFix : seg}
                </button>
              );
            })}
          </div>

          {stage === 'fix' && (
            <div className="grid grid-cols-3 gap-2.5 pt-1 animate-gentle-pop">
              {correctionOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleChooseFix(opt)}
                  className={`touch-target px-3 py-3 rounded-2xl border-2 text-base font-extrabold transition active:scale-95 ${
                    pickedFix === opt && opt !== correctFix
                      ? 'bg-[var(--warning-soft)] border-[var(--warning)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-soft)] hover:border-[var(--primary)] text-[var(--text-main)]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {stage === 'done' && (
            <div className="flex items-center justify-center gap-1.5 text-sm font-extrabold text-[var(--success)]">
              <CheckCircle2 className="w-4 h-4" />
              Đã sửa chuẩn thành &ldquo;{correctFix}&rdquo;!
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-2xl p-3.5 text-sm border animate-gentle-pop ${
              stage === 'done'
                ? 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--text-main)]'
                : 'bg-[var(--warning-soft)] border-[var(--warning)]/40 text-[var(--text-main)]'
            }`}
          >
            {starNote && <div className="font-extrabold text-[var(--primary-ink)] mb-0.5">{starNote}</div>}
            <p>{feedback}</p>
          </div>
        )}

        {/* Tối đa 2 nút hành động chính */}
        <div className="grid grid-cols-2 gap-3">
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

          <button
            type="button"
            disabled={stage !== 'done'}
            onClick={handleNext}
            className="touch-target rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-1.5"
          >
            <span>{idx + 1 >= deck.length ? 'Hoàn thành' : 'Tiếp tục'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
