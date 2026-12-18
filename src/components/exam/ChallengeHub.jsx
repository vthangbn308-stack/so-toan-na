import React, { useState } from 'react';
import {
  ArrowLeft,
  Compass,
  ClipboardCheck,
  Sparkles,
  Printer,
  Play,
  RotateCcw,
  Star,
  CheckCircle2,
  Award,
  Trash2,
} from 'lucide-react';
import { EXAM_TERMS, EXAM_TERM_MAP } from '../../engines/examGenerator.js';
import { playTap } from '../../engines/soundEngine.js';

/**
 * Trung tâm "Thử thách & Thi thử" mở từ Thẻ 3 Trang chủ:
 *  1) Phòng Thám tử (Bậc 3 & Bậc 4)
 *  2) Phòng Thi Thử 4 kỳ (Giữa HK1, Cuối HK1, Giữa HK2, Cuối HK2)
 */
export default function ChallengeHub({
  settings,
  progress,
  curatedExams = [],
  customExams = [],
  activeExamSession = null,
  onBackHome,
  onEnterDetectiveRoom,
  onSelectExam,
  onResumeExam,
  onDiscardActiveExam,
  onGenerateNewExam,
  onPrintExam,
}) {
  const [selectedTerm, setSelectedTerm] = useState('ck1');

  const termInfo = EXAM_TERM_MAP[selectedTerm] || EXAM_TERMS[1];
  const rewardedIds = new Set(
    Array.isArray(progress.rewardedExamIds) ? progress.rewardedExamIds : []
  );
  const examHistory = progress.examHistory || [];

  const examsInTerm = [
    ...curatedExams.filter((e) => e.term === selectedTerm),
    ...customExams.filter((e) => e.term === selectedTerm),
  ];

  const getBestScoreForExam = (examId) => {
    const attempts = examHistory.filter((h) => h.examId === examId);
    if (attempts.length === 0) return null;
    return Math.max(...attempts.map((a) => Number(a.score || 0)));
  };

  const answeredInSession = activeExamSession
    ? Object.values(activeExamSession.answers || {}).filter((v) => {
        if (!v) return false;
        if (typeof v === 'string') return v.trim().length > 0;
        if (typeof v === 'object') {
          return Boolean(
            String(v.value || '').trim() ||
              String(v.step1 || '').trim() ||
              String(v.step2 || '').trim()
          );
        }
        return false;
      }).length
    : 0;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-paper)] text-[var(--text-main)] overflow-hidden no-print">
      {/* Thanh trên gọn */}
      <header className="safe-top safe-x shrink-0 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/95">
        <div className="max-w-5xl mx-auto h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              playTap();
              onBackHome();
            }}
            className="touch-target px-3 rounded-xl hover:bg-[var(--bg-paper)] text-sm font-extrabold text-[var(--text-main)] flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </button>

          <h1 className="text-sm sm:text-base font-extrabold text-[var(--text-main)] truncate">
            Thử thách &amp; Thi thử
          </h1>

          <span className="min-h-[38px] px-3 rounded-xl bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[var(--warning-ink)] text-sm font-extrabold flex items-center gap-1.5 tabular-nums">
            <Star className="w-4 h-4 text-[var(--warning)] fill-[var(--warning)]" />
            <span>{progress.stars}</span>
          </span>
        </div>
      </header>

      <main className="flex-1 soft-scroll safe-x py-4 sm:py-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Lời mời tiếp tục bài thi đang làm dở (nếu vừa F5 hoặc thoát dở) */}
          {activeExamSession?.exam && (
            <section className="rounded-3xl bg-[var(--warning-bg)] border-2 border-[var(--warning-border)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 animate-gentle-pop">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--warning-ink)] uppercase tracking-wide">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Bài thi đang làm dở (tự động lưu)
                </div>
                <h2 className="text-base font-extrabold text-[var(--text-main)] truncate">
                  {activeExamSession.exam.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Đã điền {answeredInSession}/10 câu · Kỳ{' '}
                  {EXAM_TERM_MAP[activeExamSession.exam.term]?.shortName || activeExamSession.exam.term}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onResumeExam();
                  }}
                  className="touch-target px-4 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-extrabold flex items-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Tiếp tục bài thi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onDiscardActiveExam();
                  }}
                  className="touch-target px-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] text-[var(--text-secondary)] hover:text-[var(--danger)]"
                  title="Bỏ bài đang làm dở"
                  aria-label="Bỏ bài đang làm dở"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {/* Chế độ 1: Phòng Thám tử (Luyện Bậc 3 & Bậc 4) */}
          <section
            className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 flex flex-wrap items-center justify-between gap-4"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <span className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center justify-center shrink-0">
                <Compass className="w-6 h-6" />
              </span>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[var(--text-main)]">
                    1. Phòng Thám tử (Luyện Bậc 3 &amp; Bậc 4)
                  </h2>
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                    +3 đến +5 ⭐/câu
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  Luyện tự do các bài toán tư duy, chữ số bị che, cân thăng bằng, dãy số, xếp hàng — có Trợ giảng gợi ý 3 bước nếu cần.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playTap();
                onEnterDetectiveRoom();
              }}
              className="touch-target px-5 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-extrabold shrink-0 transition"
            >
              Vào Phòng Thám tử →
            </button>
          </section>

          {/* Chế độ 2: Phòng Thi Thử 4 kỳ (Giữa/Cuối HK1 & HK2) */}
          <section
            className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 space-y-4"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <span className="w-12 h-12 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-ink)] flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-6 h-6" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[var(--text-main)]">
                    2. Phòng Thi Thử (4 Kỳ · Chuẩn Thông tư 27)
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                    Mỗi đề đúng 10 câu (10.0 điểm), khóa đúng kiến thức từng kỳ, ẩn gợi ý khi làm bài, chấm điểm thành phần câu lời văn.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)]">
                ≥8đ +10⭐ · ≥9đ +15⭐ · 10đ +20⭐
              </span>
            </div>

            {/* 4 Tab kỳ thi */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[var(--bg-paper)] p-1.5 rounded-2xl border border-[var(--border-soft)]">
              {EXAM_TERMS.map((t) => {
                const active = selectedTerm === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setSelectedTerm(t.id);
                    }}
                    className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                      active
                        ? 'bg-[var(--primary)] text-white shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {t.shortName}
                  </button>
                );
              })}
            </div>

            {/* Khung tóm tắt phạm vi kỳ đang chọn */}
            <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-main)]">{termInfo.name}:</strong> {termInfo.scopeDesc}
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)] shrink-0">
                {termInfo.badge}
              </span>
            </div>

            {/* Danh sách Đề Tuyển Chọn + Đề tự nhập */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {examsInTerm.map((ex) => {
                const best = getBestScoreForExam(ex.id);
                const starClaimed = ex.isCurated && rewardedIds.has(ex.id);
                return (
                  <div
                    key={ex.id}
                    className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                          {ex.isCurated ? 'Đề Tuyển Chọn' : 'Đề tự nhập JSON'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {best !== null && (
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[var(--success-soft)] text-[var(--success)] flex items-center gap-1 tabular-nums">
                              <Award className="w-3 h-3" />
                              Cao nhất: {best}/10
                            </span>
                          )}
                          {starClaimed && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Đã nhận sao
                            </span>
                          )}
                        </div>
                      </div>
                      <h3 className="text-base font-extrabold text-[var(--text-main)] leading-snug">
                        {ex.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {ex.subtitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onSelectExam(ex);
                        }}
                        className="touch-target flex-1 px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Vào thi (10 câu)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onPrintExam(ex);
                        }}
                        className="touch-target px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--primary)] text-xs font-bold text-[var(--text-main)] flex items-center gap-1.5 shrink-0 transition"
                        title="Xem & In đề sạch ra giấy (PDF)"
                      >
                        <Printer className="w-4 h-4 text-[var(--primary)]" />
                        <span className="hidden sm:inline">In PDF</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Thẻ Tạo đề mới không trùng */}
              <div className="md:col-span-2 rounded-2xl border-2 border-dashed border-[var(--primary)]/50 bg-[var(--primary-soft)]/35 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-extrabold text-[var(--primary-ink)] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Tạo đề mới không trùng ({termInfo.shortName})
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Tự lắp ráp đề 10 câu (đúng 10.0 điểm) lọc qua 100 câu {settings.childName} vừa làm, bám sát ma trận {termInfo.name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onGenerateNewExam(selectedTerm);
                  }}
                  className="touch-target px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shrink-0 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  Tạo đề mới không trùng
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
