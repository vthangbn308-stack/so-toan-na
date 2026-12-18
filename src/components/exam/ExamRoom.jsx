import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  PencilLine,
  Send,
  Printer,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Play,
  Home,
  RotateCcw,
} from 'lucide-react';
import MathVisual from '../visuals/MathVisual.jsx';
import MascotSVG from '../visuals/MascotSVG.jsx';
import NumPad from '../layout/NumPad.jsx';
import ColumnMathGame from '../games/ColumnMathGame.jsx';
import { EXAM_TERM_MAP, gradeExam } from '../../engines/examGenerator.js';
import { buildNaturalExamFeedback } from '../../engines/feedbackCopy.js';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function isQuestionAnswered(q, ans) {
  if (!ans) return false;
  if (q.kind === 'two-step') {
    return Boolean(String(ans.step1 || '').trim() && String(ans.step2 || '').trim());
  }
  if (q.kind === 'column-math') {
    return Boolean(String(ans.value || '').trim());
  }
  return Boolean(String(typeof ans === 'object' ? ans.value || '' : ans).trim());
}

/**
 * Phòng Thi Thử tối ưu cho iPad (Pha 3):
 * - Ẩn hoàn toàn Trợ giảng & Gợi ý trong giờ thi; giữ nút mở Nháp ô ly Canvas 2D.
 * - Thanh điều hướng 10 ô số (Chưa làm / Đã làm / Gắn cờ xem lại).
 * - Bố cục 2 cột trên iPad ngang (>= 960px) vừa khít 1180x820 và 1180x700 không cắt nút.
 * - Câu 5 nhúng ColumnMathGame (examMode=true); Câu 8 tự luận 2 bước chấm thành phần 1.0 + 1.0đ.
 * - Tự động lưu bài đang làm dở vào localStorage để F5 vào lại giữ nguyên toàn bộ.
 */
export default function ExamRoom({
  exam,
  initialSession = null,
  settings,
  progress,
  onSaveSession,
  onClearSession,
  onCompleteExam, // ({ exam, answers, elapsedSec, gradeResult, feedbackText }) => awardInfo
  onOpenScratchpad,
  onPrintExam,
  onBackToHub,
  onBackHome,
}) {
  const isResuming = Boolean(initialSession && initialSession.exam?.id === exam?.id);
  const [phase, setPhase] = useState(isResuming ? 'taking' : 'prep'); // 'prep' | 'taking' | 'result'
  const [countdownEnabled, setCountdownEnabled] = useState(
    isResuming ? Boolean(initialSession.countdownEnabled) : false
  );
  const [currentIndex, setCurrentIndex] = useState(
    isResuming ? Number(initialSession.currentIndex || 0) : 0
  );
  const [answers, setAnswers] = useState(isResuming ? initialSession.answers || {} : {});
  const [flags, setFlags] = useState(isResuming ? initialSession.flags || {} : {});
  const [elapsedSec, setElapsedSec] = useState(
    isResuming ? Number(initialSession.elapsedSec || 0) : 0
  );
  const [activeStepIdx, setActiveStepIdx] = useState(0); // Dùng cho Câu 8 (0 hoặc 1)
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [timeUpModalOpen, setTimeUpModalOpen] = useState(false);

  // Kết quả sau khi nộp
  const [resultBundle, setResultBundle] = useState(null);
  const [reviewIdx, setReviewIdx] = useState(0);

  const questions = exam?.questions || [];
  const currentQ = questions[currentIndex] || questions[0];
  const durationSec = (exam?.durationMinutes || 40) * 60;
  const termInfo = EXAM_TERM_MAP[exam?.term] || { shortName: exam?.term || '', name: '' };

  // Reset activeStep khi chuyển câu
  useEffect(() => {
    setActiveStepIdx(0);
  }, [currentIndex]);

  // Lưu ngay lập tức vào localStorage khi đang làm bài
  useEffect(() => {
    if (phase !== 'taking' || !exam) return;
    onSaveSession?.({
      exam,
      answers,
      flags,
      currentIndex,
      elapsedSec,
      countdownEnabled,
      savedAt: new Date().toISOString(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, answers, flags, currentIndex, countdownEnabled]);

  // Bộ đếm thời gian (tăng mỗi giây; tự lưu mỗi 5 giây qua effect riêng để không gọi setState cha trong updater)
  useEffect(() => {
    if (phase !== 'taking') return;
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'taking' || !exam) return;
    if (elapsedSec > 0 && elapsedSec % 5 === 0) {
      onSaveSession?.({
        exam,
        answers,
        flags,
        currentIndex,
        elapsedSec,
        countdownEnabled,
        savedAt: new Date().toISOString(),
      });
    }
    if (countdownEnabled && elapsedSec >= durationSec && !timeUpModalOpen) {
      setTimeUpModalOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsedSec, phase, countdownEnabled, durationSec]);

  const submitStats = useMemo(() => {
    const unanswered = [];
    const flagged = [];
    questions.forEach((q, idx) => {
      if (!isQuestionAnswered(q, answers[q.id])) unanswered.push(idx + 1);
      if (flags[q.id]) flagged.push(idx + 1);
    });
    return { unanswered, flagged };
  }, [questions, answers, flags]);

  const setQuestionAnswer = (qId, val) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const toggleFlag = (qId) => {
    playTap();
    setFlags((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const finalizeSubmit = () => {
    setConfirmSubmitOpen(false);
    setTimeUpModalOpen(false);
    const gradeResult = gradeExam(exam, answers);
    const feedbackText = buildNaturalExamFeedback({
      childName: settings.childName,
      gradeResult,
    });
    const awardInfo = onCompleteExam?.({
      exam,
      answers,
      elapsedSec,
      gradeResult,
      feedbackText,
    });
    onClearSession?.();
    if (gradeResult.score >= 8) playCelebration();
    else if (gradeResult.score >= 5) playCorrect();
    else playTryAgain();

    setResultBundle({
      gradeResult,
      feedbackText,
      awardInfo: awardInfo || { stars: 0, note: '' },
    });
    // Mặc định chọn câu đầu tiên bị sai/partial để bé dễ xem ngay, hoặc câu 1 nếu đúng hết
    const firstIssue = gradeResult.details.findIndex((d) => d.status !== 'correct');
    setReviewIdx(firstIssue >= 0 ? firstIssue : 0);
    setPhase('result');
  };

  /* ===================== MÀN HÌNH CHUẨN BỊ TRƯỚC KHI THI ===================== */
  if (phase === 'prep') {
    return (
      <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-paper)] text-[var(--text-main)] overflow-hidden no-print">
        <header className="safe-top safe-x shrink-0 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]">
          <div className="max-w-4xl mx-auto h-14 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                onBackToHub();
              }}
              className="touch-target px-3 rounded-xl hover:bg-[var(--bg-paper)] text-sm font-extrabold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> Phòng Thi
            </button>
            <span className="text-sm font-extrabold text-[var(--primary-ink)]">
              Chuẩn bị vào thi · {termInfo.shortName}
            </span>
            <button
              type="button"
              onClick={() => {
                playTap();
                onPrintExam?.(exam);
              }}
              className="touch-target px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4 text-[var(--primary)]" />
              In đề PDF
            </button>
          </div>
        </header>

        <main className="flex-1 soft-scroll safe-x py-6 flex items-center justify-center">
          <div className="w-full max-w-2xl rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-6 sm:p-7 space-y-5 animate-gentle-pop" style={{ boxShadow: 'var(--book-shadow)' }}>
            <div className="flex items-start gap-4">
              <MascotSVG
                type={settings.mascot}
                mood="happy"
                accessory={progress.equippedAccessory}
                size={84}
              />
              <div className="space-y-1.5 min-w-0">
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                  {termInfo.name} · 10 câu · 10.0 điểm
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)] leading-snug">
                  {exam.title}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  {exam.subtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3.5 space-y-1">
                <div className="font-extrabold text-[var(--primary-ink)]">Phần I — Trắc nghiệm (3.0đ)</div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  Câu 1 đến Câu 4 (mỗi câu 0.75đ): chọn 1 trong 4 phương án A, B, C, D.
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3.5 space-y-1">
                <div className="font-extrabold text-[var(--accent-ink)]">Phần II — Tự luận tương tác (7.0đ)</div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  Câu 5 Đặt tính dọc (1đ), Câu 6–7 (2đ), Câu 8 Lời văn 2 bước chấm thành phần (2đ), Câu 9–10 nâng cao (2đ).
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-extrabold text-[var(--text-main)] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[var(--primary)]" />
                  Tập canh giờ 40 phút (đếm ngược)
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {countdownEnabled
                    ? 'Đang bật đếm ngược 40:00 — hết giờ sẽ nhẹ nhàng nhắc và chấm bài.'
                    : 'Mặc định tắt (đếm xuôi 00:00) để bé làm bài thật thoải mái, không áp lực.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={countdownEnabled}
                onClick={() => {
                  playTap();
                  setCountdownEnabled((v) => !v);
                }}
                className={`w-14 h-8 rounded-full p-1 transition shrink-0 ${
                  countdownEnabled ? 'bg-[var(--primary)]' : 'bg-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
                    countdownEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-[var(--text-secondary)] text-center">
              Trong giờ thi sẽ ẩn <strong>Trợ giảng &amp; Gợi ý</strong>, nhưng {settings.childName} vẫn mở được <strong>Nháp ô ly</strong> và bài được tự lưu nếu lỡ thoát trang.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setPhase('taking');
                }}
                className="touch-target px-5 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 transition"
              >
                <Play className="w-4 h-4 fill-current" />
                Bắt đầu làm bài
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onPrintExam?.(exam);
                }}
                className="touch-target px-5 rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] hover:border-[var(--primary)] text-sm font-bold text-[var(--text-main)] flex items-center justify-center gap-2 transition"
              >
                <Printer className="w-4 h-4 text-[var(--primary)]" />
                In đề sạch (PDF)
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  /* ===================== MÀN HÌNH KẾT QUẢ & XEM LẠI TỜ BÀI LÀM ===================== */
  if (phase === 'result' && resultBundle) {
    const { gradeResult, feedbackText, awardInfo } = resultBundle;
    const selectedDetail = gradeResult.details[reviewIdx] || gradeResult.details[0];

    return (
      <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-paper)] text-[var(--text-main)] overflow-hidden no-print">
        <header className="safe-top safe-x shrink-0 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]">
          <div className="max-w-5xl mx-auto h-14 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                onBackToHub();
              }}
              className="touch-target px-3 rounded-xl hover:bg-[var(--bg-paper)] text-sm font-extrabold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> Phòng Thi
            </button>
            <span className="text-sm font-extrabold text-[var(--text-main)] truncate">
              Kết quả · {exam.title}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onPrintExam?.(exam);
                }}
                className="touch-target px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4 text-[var(--primary)]" />
                <span className="hidden sm:inline">In đề PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onBackHome();
                }}
                className="touch-target px-3 rounded-xl bg-[var(--primary)] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">Trang chủ</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 soft-scroll safe-x py-4">
          <div className="max-w-5xl mx-auto space-y-4">
            {/* Tổng điểm + Lời nhận xét tự nhiên */}
            <section
              className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 items-center"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 text-center space-y-1.5">
                <div className="text-xs font-bold text-[var(--text-muted)] uppercase">Tổng điểm</div>
                <div className="text-4xl font-extrabold text-[var(--primary-ink)] tabular-nums">
                  {gradeResult.score}
                  <span className="text-lg text-[var(--text-muted)]">/10</span>
                </div>
                <div className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                  Thời gian: {formatTimer(elapsedSec)} · Đúng {gradeResult.correctCount}/10
                  {gradeResult.partialCount > 0 ? ` (+${gradeResult.partialCount} phần)` : ''}
                </div>
                {awardInfo?.note && (
                  <div className="mt-1.5 rounded-xl bg-[var(--warning-bg)] border border-[var(--warning-border)] px-2.5 py-1.5 text-[11px] font-extrabold text-[var(--warning-ink)]">
                    {awardInfo.note}
                  </div>
                )}
              </div>

              <div className="flex items-start gap-3.5">
                <div className="shrink-0">
                  <MascotSVG
                    type={settings.mascot}
                    mood={gradeResult.score >= 8 ? 'happy' : 'thinking'}
                    accessory={progress.equippedAccessory}
                    size={76}
                  />
                </div>
                <div className="space-y-2 min-w-0">
                  <p className="text-sm sm:text-[15px] font-bold text-[var(--text-main)] leading-relaxed">
                    {feedbackText}
                  </p>
                  {gradeResult.wrongCount + gradeResult.partialCount > 0 && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      Các câu sai, bỏ trống hoặc đạt điểm thành phần đã được tự động lưu vào <strong>Sổ lỗi sai</strong> để {settings.childName} ôn lại trong <em>Ôn nhanh 3 phút</em>.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Bảng 10 ô chọn xem lại từng câu */}
            <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[var(--text-main)]">
                  Tờ bài làm chi tiết (chạm vào từng ô để xem cách giải)
                </h2>
                <div className="flex items-center gap-3 text-[11px] font-bold text-[var(--text-secondary)]">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--success)]" /> Đúng
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--warning)]" /> Đúng 1 phần
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--danger)]" /> Chưa đúng
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {gradeResult.details.map((d, idx) => {
                  const active = idx === reviewIdx;
                  const tone =
                    d.status === 'correct'
                      ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success)]'
                      : d.status === 'partial'
                        ? 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--warning-ink)]'
                        : 'bg-[var(--danger-soft)] border-[var(--danger)]/60 text-[var(--danger)]';
                  return (
                    <button
                      key={d.questionId}
                      type="button"
                      onClick={() => {
                        playTap();
                        setReviewIdx(idx);
                      }}
                      className={`min-h-[44px] rounded-xl border-2 text-xs font-extrabold flex flex-col items-center justify-center tabular-nums transition ${tone} ${
                        active ? 'ring-2 ring-[var(--primary)] ring-offset-1' : ''
                      }`}
                    >
                      <span>C.{idx + 1}</span>
                      <span className="text-[10px] opacity-85">
                        {d.earned}/{d.maxPoints}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Chi tiết câu đang chọn */}
              {selectedDetail && (
                <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {selectedDetail.status === 'correct' ? (
                        <CheckCircle2 className="w-5 h-5 text-[var(--success)]" />
                      ) : selectedDetail.status === 'partial' ? (
                        <AlertCircle className="w-5 h-5 text-[var(--warning)]" />
                      ) : (
                        <XCircle className="w-5 h-5 text-[var(--danger)]" />
                      )}
                      <span className="text-sm font-extrabold text-[var(--text-main)]">
                        Câu {selectedDetail.index + 1} · {selectedDetail.topic}
                      </span>
                    </div>
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-soft)] tabular-nums">
                      {selectedDetail.earned} / {selectedDetail.maxPoints} điểm
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-bold text-[var(--text-main)] leading-snug">
                    {selectedDetail.question.prompt}
                  </p>

                  {selectedDetail.question.visual && (
                    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-3 flex justify-center">
                      <MathVisual visual={selectedDetail.question.visual} compact />
                    </div>
                  )}

                  {selectedDetail.missedCarryMark && (() => {
                    const op =
                      selectedDetail.question?.columnProblem?.op ||
                      selectedDetail.question?.mathCheck?.op ||
                      '+';
                    const markLabel = op === '-' ? 'Mượn 1' : 'Nhớ 1';
                    return (
                      <div className="rounded-xl bg-[var(--warning-bg)] border border-[var(--warning-border)] p-3 text-xs font-bold text-[var(--warning-ink)]">
                        Lưu ý Câu 5: {settings.childName} tính đúng kết quả rồi nhưng quên bấm đánh dấu {markLabel} — ra giấy thi nhớ đánh dấu {markLabel.toLowerCase()} cho chắc tay nhé!
                      </div>
                    );
                  })()}

                  {selectedDetail.kind === 'two-step' && selectedDetail.stepResults ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {selectedDetail.stepResults.map((st, sIdx) => (
                        <div
                          key={sIdx}
                          className={`rounded-xl p-3 border ${
                            st.correct
                              ? 'bg-[var(--success-soft)] border-[var(--success)]/50'
                              : 'bg-[var(--danger-soft)] border-[var(--danger)]/40'
                          }`}
                        >
                          <div className="font-extrabold text-[var(--text-main)]">
                            {st.label} ({st.earned}/{st.maxPoints}đ)
                          </div>
                          <div className="mt-1 text-[var(--text-secondary)]">
                            {settings.childName} điền: <strong className="text-[var(--text-main)]">{st.user || '(Bỏ trống)'}</strong> · Đáp án đúng:{' '}
                            <strong className="text-[var(--primary-ink)]">
                              {st.expected} {st.unit}
                            </strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-3">
                        <div className="text-[var(--text-muted)] font-bold">Bài làm của {settings.childName}</div>
                        <div className="text-sm font-extrabold text-[var(--text-main)] mt-0.5">
                          {selectedDetail.userDisplay}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--primary-soft)] border border-[var(--primary)]/30 p-3">
                        <div className="text-[var(--primary-ink)] font-bold">Đáp án đúng</div>
                        <div className="text-sm font-extrabold text-[var(--primary-ink)] mt-0.5">
                          {selectedDetail.correctDisplay}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-3 text-xs sm:text-sm text-[var(--text-main)] leading-relaxed">
                    <strong className="text-[var(--primary-ink)]">Lời giải từng bước:</strong>{' '}
                    {selectedDetail.question.explanation}
                  </div>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    );
  }

  /* ===================== MÀN HÌNH ĐANG LÀM BÀI THI ===================== */
  const displayClock = countdownEnabled
    ? formatTimer(Math.max(0, durationSec - elapsedSec))
    : formatTimer(elapsedSec);
  const lowTimeWarning = countdownEnabled && durationSec - elapsedSec <= 300;
  const curAns = answers[currentQ.id];
  const isTwoColLandscape = currentQ.kind === 'numpad' || currentQ.kind === 'two-step';

  const navFooterButtons = (
    <div className="flex items-center justify-between gap-2 pt-1">
      <button
        type="button"
        disabled={currentIndex === 0}
        onClick={() => {
          playTap();
          setCurrentIndex((i) => Math.max(0, i - 1));
        }}
        className="touch-target px-3.5 rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] disabled:opacity-35 text-xs sm:text-sm font-bold flex items-center gap-1"
      >
        <ChevronLeft className="w-4 h-4" /> Câu trước
      </button>

      <button
        type="button"
        onClick={() => toggleFlag(currentQ.id)}
        className={`touch-target px-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition ${
          flags[currentQ.id]
            ? 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--warning-ink)]'
            : 'bg-[var(--bg-paper)] border-[var(--border-soft)] text-[var(--text-secondary)]'
        }`}
      >
        <Flag className="w-4 h-4" />
        <span>{flags[currentQ.id] ? 'Đã gắn cờ' : 'Xem lại'}</span>
      </button>

      {currentIndex < questions.length - 1 ? (
        <button
          type="button"
          onClick={() => {
            playTap();
            setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
          }}
          className="touch-target px-4 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs sm:text-sm font-extrabold flex items-center gap-1"
        >
          Câu sau <ChevronRight className="w-4 h-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            playTap();
            setConfirmSubmitOpen(true);
          }}
          className="touch-target px-4 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" /> Nộp bài
        </button>
      )}
    </div>
  );

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-paper)] text-[var(--text-main)] overflow-hidden no-print">
      {/* Thanh trên phòng thi: Thoát (tự lưu) | Tên đề | Đồng hồ | Nháp ô ly | Nộp bài */}
      <header className="safe-top safe-x shrink-0 border-b border-[var(--border-soft)] bg-[var(--bg-surface)] z-20">
        <div className="max-w-6xl mx-auto h-13 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              onBackToHub();
            }}
            className="touch-target px-2.5 rounded-xl hover:bg-[var(--bg-paper)] text-xs sm:text-sm font-extrabold flex items-center gap-1 shrink-0"
            title="Thoát tạm (bài làm vẫn được tự lưu)"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Thoát tạm</span>
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="text-xs sm:text-sm font-extrabold text-[var(--text-main)] truncate">
              {exam.title}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`min-h-[38px] px-2.5 rounded-xl border text-xs sm:text-sm font-extrabold flex items-center gap-1 tabular-nums ${
                lowTimeWarning
                  ? 'bg-[var(--danger-soft)] border-[var(--danger)]/50 text-[var(--danger)]'
                  : 'bg-[var(--bg-paper)] border-[var(--border-soft)] text-[var(--text-main)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[var(--primary)]" />
              {displayClock}
            </span>

            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenScratchpad?.();
              }}
              className="min-h-[38px] px-2.5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] hover:border-[var(--accent)] text-xs font-bold flex items-center gap-1"
            >
              <PencilLine className="w-4 h-4 text-[var(--accent)]" />
              <span className="hidden sm:inline">Nháp ô ly</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTap();
                setConfirmSubmitOpen(true);
              }}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-extrabold flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" />
              Nộp bài
            </button>
          </div>
        </div>

        {/* Thanh điều hướng 10 ô số gọn */}
        <div className="max-w-6xl mx-auto pb-2 pt-1">
          <div className="grid grid-cols-10 gap-1.5">
            {questions.map((q, idx) => {
              const active = idx === currentIndex;
              const answered = isQuestionAnswered(q, answers[q.id]);
              const flagged = Boolean(flags[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setCurrentIndex(idx);
                  }}
                  aria-label={`Câu ${idx + 1}${flagged ? ' (đang gắn cờ)' : answered ? ' (đã làm)' : ' (chưa làm)'}`}
                  className={`min-h-[34px] rounded-lg border text-xs font-extrabold flex items-center justify-center gap-0.5 tabular-nums transition ${
                    active
                      ? 'bg-[var(--primary)] border-[var(--primary)] text-white shadow-2xs'
                      : flagged
                        ? 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--warning-ink)]'
                        : answered
                          ? 'bg-[var(--primary-soft)] border-[var(--primary)]/50 text-[var(--primary-ink)]'
                          : 'bg-[var(--bg-paper)] border-[var(--border-soft)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>{idx + 1}</span>
                  {flagged && <Flag className="w-2.5 h-2.5 fill-current" />}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Vùng hiển thị trọn 1 câu hỏi rộng rãi */}
      <main className="flex-1 soft-scroll safe-x py-3">
        <div className="max-w-4xl mx-auto">
          {currentQ.kind === 'column-math' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                  Phần II · Câu {currentIndex + 1} ({currentQ.points} điểm) · {currentQ.topic}
                </span>
                <span className="text-xs text-[var(--text-muted)] font-semibold">
                  Đặt tính dọc · Không hiện gợi ý trong giờ thi
                </span>
              </div>
              <ColumnMathGame
                examMode
                externalProblem={currentQ.columnProblem}
                examValue={curAns}
                onExamChange={(payload) => setQuestionAnswer(currentQ.id, payload)}
                settings={settings}
              />
              <div className="max-w-4xl mx-auto">{navFooterButtons}</div>
            </div>
          ) : (
            <div
              className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 sm:p-5 ${
                isTwoColLandscape
                  ? 'grid grid-cols-1 min-[960px]:grid-cols-[1.12fr_0.88fr] gap-4 items-start'
                  : 'space-y-4 max-w-2xl mx-auto'
              }`}
              style={{ boxShadow: 'var(--book-shadow)' }}
            >
              {/* Cột trái: đề bài + hình SVG + (MCQ hoặc 2 ô nhập Bước 1/Bước 2) */}
              <div className="space-y-3.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                    Phần {currentQ.part === 1 ? 'I · Trắc nghiệm' : 'II · Tự luận'} · Câu {currentIndex + 1} ({currentQ.points}đ)
                  </span>
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    {currentQ.topic}
                  </span>
                </div>

                <h2 className="text-base sm:text-xl font-extrabold text-[var(--text-main)] leading-snug">
                  {currentQ.prompt}
                </h2>

                {currentQ.visual && (
                  <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 flex justify-center">
                    <MathVisual visual={currentQ.visual} compact />
                  </div>
                )}

                {/* Phần I: Trắc nghiệm A/B/C/D */}
                {currentQ.kind === 'mcq' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(currentQ.options || []).map((opt, optIdx) => {
                      const letter = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                      const selected = curAns === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            playTap();
                            setQuestionAnswer(currentQ.id, opt);
                          }}
                          className={`touch-target px-4 py-3 rounded-2xl border-2 text-left flex items-center gap-3 font-extrabold text-sm sm:text-base transition ${
                            selected
                              ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)]'
                              : 'bg-[var(--bg-paper)] border-[var(--border-soft)] hover:border-[var(--primary)] text-[var(--text-main)]'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                              selected
                                ? 'bg-[var(--primary)] text-white'
                                : 'bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {letter}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Câu 8: Tự luận 2 bước chấm thành phần */}
                {currentQ.kind === 'two-step' && Array.isArray(currentQ.steps) && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-[var(--text-secondary)]">
                      Chạm chọn từng bước rồi nhập số bằng bàn phím bên cạnh (mỗi bước đúng được 1.0 điểm):
                    </p>
                    {currentQ.steps.map((st, sIdx) => {
                      const fieldKey = sIdx === 0 ? 'step1' : 'step2';
                      const val = String(curAns?.[fieldKey] || '');
                      const focused = activeStepIdx === sIdx;
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => {
                            playTap();
                            setActiveStepIdx(sIdx);
                          }}
                          className={`w-full rounded-2xl border-2 p-3 text-left flex items-center justify-between gap-3 transition ${
                            focused
                              ? 'bg-[var(--primary-soft)]/60 border-[var(--primary)]'
                              : 'bg-[var(--bg-paper)] border-[var(--border-soft)] hover:border-[var(--primary)]/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[var(--primary-ink)]">
                              {st.label} ({st.points ?? 1.0}đ):
                            </div>
                          </div>
                          <div className="shrink-0 flex items-center gap-1.5">
                            <span
                              className={`min-w-[68px] h-10 px-3 rounded-xl border-2 flex items-center justify-center text-lg font-extrabold tabular-nums ${
                                focused
                                  ? 'bg-[var(--bg-surface)] border-[var(--primary)] text-[var(--text-main)]'
                                  : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-main)]'
                              }`}
                            >
                              {val || '?'}
                            </span>
                            {st.unit && (
                              <span className="text-xs font-bold text-[var(--text-secondary)]">
                                {st.unit}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {!isTwoColLandscape && navFooterButtons}
              </div>

              {/* Cột phải: NumPad gọn + nút điều hướng (cho numpad & two-step) */}
              {isTwoColLandscape && (
                <div className="space-y-3">
                  {currentQ.kind === 'two-step' ? (
                    <NumPad
                      compact
                      value={String(curAns?.[activeStepIdx === 0 ? 'step1' : 'step2'] || '')}
                      unit={currentQ.steps?.[activeStepIdx]?.unit || currentQ.unit || ''}
                      placeholder={`Bước ${activeStepIdx + 1}...`}
                      onChange={(v) => {
                        const fieldKey = activeStepIdx === 0 ? 'step1' : 'step2';
                        setQuestionAnswer(currentQ.id, {
                          ...(curAns || {}),
                          [fieldKey]: v,
                        });
                      }}
                      onSubmit={() => {
                        if (activeStepIdx === 0) setActiveStepIdx(1);
                        else if (currentIndex < questions.length - 1) setCurrentIndex((i) => i + 1);
                      }}
                    />
                  ) : (
                    <NumPad
                      compact
                      value={String(typeof curAns === 'object' ? curAns?.value || '' : curAns || '')}
                      unit={currentQ.unit || ''}
                      onChange={(v) => setQuestionAnswer(currentQ.id, v)}
                      onSubmit={() => {
                        if (currentIndex < questions.length - 1) setCurrentIndex((i) => i + 1);
                      }}
                    />
                  )}
                  {navFooterButtons}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* HỘP XÁC NHẬN NỘP BÀI */}
      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setConfirmSubmitOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] shadow-2xl p-6 space-y-4 animate-gentle-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[var(--text-main)]">
              Xác nhận nộp bài thi?
            </h3>
            <div className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
              {submitStats.unanswered.length === 0 && submitStats.flagged.length === 0 ? (
                <p>
                  {settings.childName} đã điền đủ cả 10/10 câu và không có câu nào gắn cờ xem lại. Sẵn sàng nộp bài để xem điểm nhé!
                </p>
              ) : (
                <>
                  <p>
                    Còn{' '}
                    <strong className="text-[var(--text-main)]">
                      {submitStats.unanswered.length} câu chưa làm
                    </strong>
                    {submitStats.unanswered.length > 0 && (
                      <> (Câu {submitStats.unanswered.join(', ')})</>
                    )}{' '}
                    và{' '}
                    <strong className="text-[var(--warning-ink)]">
                      {submitStats.flagged.length} câu đang gắn cờ xem lại
                    </strong>
                    {submitStats.flagged.length > 0 && (
                      <> (Câu {submitStats.flagged.join(', ')})</>
                    )}
                    .
                  </p>
                  <p>{settings.childName} muốn kiểm tra lại hay nộp luôn?</p>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setConfirmSubmitOpen(false);
                }}
                className="touch-target rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-sm font-bold text-[var(--text-main)]"
              >
                Kiểm tra lại
              </button>
              <button
                type="button"
                onClick={finalizeSubmit}
                className="touch-target rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-extrabold"
              >
                Nộp bài luôn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HỘP THÔNG BÁO HẾT GIỜ 40 PHÚT */}
      {timeUpModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] shadow-2xl p-6 text-center space-y-4 animate-gentle-pop">
            <Clock className="w-10 h-10 text-[var(--accent)] mx-auto" />
            <h3 className="text-lg font-extrabold text-[var(--text-main)]">
              Hết thời gian 40 phút rồi!
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Mình cùng nộp bài và xem kết quả chấm chữa nhé {settings.childName}!
            </p>
            <button
              type="button"
              onClick={finalizeSubmit}
              className="touch-target w-full rounded-2xl bg-[var(--primary)] text-white text-sm font-extrabold"
            >
              Xem kết quả bài thi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
