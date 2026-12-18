import React, { useState } from 'react';
import { X, Printer } from 'lucide-react';
import MathVisual from '../visuals/MathVisual.jsx';
import { EXAM_TERM_MAP } from '../../engines/examGenerator.js';
import { playTap } from '../../engines/soundEngine.js';

/**
 * Chế độ In đề sạch ra giấy A4 / PDF (`window.print()` + `@media print`):
 * - Ẩn toàn bộ thanh điều hướng app khi in, xuất tờ đề đen trắng sắc nét tiết kiệm mực.
 * - Giữ nguyên toàn bộ hình SVG (TenFrame, BarModel, Clock, Ruler, TriangleCount, BalanceScale, Polyline).
 * - Tùy chọn kèm Trang Đáp án riêng ở trang sau cho phụ huynh chấm.
 */
export default function ExamPrintView({ exam, onClose }) {
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);

  if (!exam) return null;
  const termInfo = EXAM_TERM_MAP[exam.term] || { name: 'Toán Lớp 2', shortName: 'Toán 2' };
  const part1 = (exam.questions || []).filter((q, idx) => (q.part ?? (idx < 4 ? 1 : 2)) === 1);
  const part2 = (exam.questions || []).filter((q, idx) => (q.part ?? (idx < 4 ? 1 : 2)) !== 1);

  const handlePrint = () => {
    playTap();
    window.print();
  };

  return (
    <div className="print-modal-root fixed inset-0 z-60 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
      <div className="print-modal-shell w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[var(--bg-paper)] border border-[var(--border-soft)] shadow-2xl flex flex-col overflow-hidden">
        {/* Thanh công cụ xem trước (ẩn khi in) */}
        <div className="no-print px-5 py-3.5 bg-[var(--bg-surface)] border-b border-[var(--border-soft)] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-base font-extrabold text-[var(--text-main)]">
              Xem trước bản in A4 sạch (PDF)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Khi bấm In, chọn &ldquo;Lưu dưới dạng PDF&rdquo; hoặc máy in gia đình (tự động đen trắng tiết kiệm mực).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 text-xs font-bold text-[var(--text-main)] cursor-pointer bg-[var(--bg-paper)] border border-[var(--border-soft)] px-3 py-2 rounded-xl">
              <input
                type="checkbox"
                checked={includeAnswerKey}
                onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                className="w-4 h-4 accent-[var(--primary)]"
              />
              Kèm Trang Đáp án riêng
            </label>
            <button
              type="button"
              onClick={handlePrint}
              className="touch-target px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              In / Lưu PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="touch-target rounded-xl border border-[var(--border-soft)] text-[var(--text-secondary)] flex items-center justify-center"
              aria-label="Đóng xem trước in"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tờ đề A4 thực sự sẽ được in (luôn dùng nền sáng chuẩn giấy in kể cả khi đang bật Đêm Sepia) */}
        <div className="print-sheet-scroll flex-1 soft-scroll p-4 sm:p-6 bg-[#EDEDEA]">
          <article
            data-theme="cream-sage"
            className="print-sheet mx-auto max-w-[794px] bg-white text-black border border-neutral-300 shadow-sm p-6 sm:p-8 space-y-5"
          >
            {/* Quốc hiệu / Tiêu đề đề kiểm tra */}
            <header className="border-b-2 border-black pb-3 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2 text-xs font-bold">
                <div>SỔ TOÁN CỦA NA · BỘ SÁCH KẾT NỐI TRI THỨC</div>
                <div>Thời gian làm bài: {exam.durationMinutes || 40} phút</div>
              </div>
              <h1 className="text-center text-lg font-extrabold uppercase tracking-wide">
                ĐỀ KIỂM TRA TOÁN LỚP 2 — {termInfo.name.toUpperCase()}
              </h1>
              <div className="text-center text-xs font-semibold text-neutral-700">{exam.title}</div>
              <div className="grid grid-cols-3 gap-3 pt-2 text-xs font-semibold">
                <div>Họ và tên: ........................................</div>
                <div>Lớp: ...................</div>
                <div>Điểm: ............ / 10</div>
              </div>
            </header>

            {/* PHẦN I: TRẮC NGHIỆM */}
            <section className="space-y-3">
              <h2 className="print-section-heading text-sm font-extrabold uppercase border-b border-neutral-400 pb-1">
                PHẦN I. TRẮC NGHIỆM (3,0 điểm — Khoanh tròn vào chữ cái trước đáp án đúng)
              </h2>
              <div className="space-y-3.5">
                {part1.map((q, idx) => (
                  <div key={q.id} className="print-avoid-break space-y-1.5 text-[13px] leading-relaxed">
                    <p>
                      <strong>
                        Câu {idx + 1} ({q.points} điểm):
                      </strong>{' '}
                      {q.prompt}
                    </p>
                    {q.visual && (
                      <div className="py-1 flex justify-center print-svg-box">
                        <MathVisual visual={q.visual} compact />
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-3">
                      {(q.options || []).map((opt, oIdx) => (
                        <div key={opt} className="font-semibold">
                          <strong>{['A', 'B', 'C', 'D'][oIdx]}.</strong> {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* PHẦN II: TỰ LUẬN */}
            <section className="space-y-3.5">
              <h2 className="print-section-heading text-sm font-extrabold uppercase border-b border-neutral-400 pb-1">
                PHẦN II. TỰ LUẬN (7,0 điểm)
              </h2>
              <div className="space-y-4">
                {part2.map((q, idx) => {
                  const num = part1.length + idx + 1;
                  return (
                    <div key={q.id} className="print-avoid-break space-y-2 text-[13px] leading-relaxed">
                      <p>
                        <strong>
                          Câu {num} ({q.points} điểm):
                        </strong>{' '}
                        {q.prompt}
                      </p>

                      {q.visual && (
                        <div className="py-1 flex justify-center print-svg-box">
                          <MathVisual visual={q.visual} compact />
                        </div>
                      )}

                      {q.kind === 'column-math' && q.columnProblem ? (
                        <div className="pl-6 py-2">
                          <div className="inline-block border border-neutral-400 rounded-lg px-6 py-3 font-mono text-base font-bold leading-7 text-right">
                            <div>{q.columnProblem.a}</div>
                            <div className="border-b-2 border-black pb-0.5">
                              {q.columnProblem.op} {q.columnProblem.b}
                            </div>
                            <div className="h-7" />
                          </div>
                        </div>
                      ) : q.kind === 'two-step' && Array.isArray(q.steps) ? (
                        <div className="pl-4 space-y-2 text-xs text-neutral-700">
                          <div>Bài giải:</div>
                          <div className="border-b border-dotted border-neutral-500 h-6">
                            {q.steps[0].label}: ..................................................................
                          </div>
                          <div className="border-b border-dotted border-neutral-500 h-6" />
                          <div className="border-b border-dotted border-neutral-500 h-6">
                            {q.steps[1].label}: ..................................................................
                          </div>
                          <div className="border-b border-dotted border-neutral-500 h-6">
                            Đáp số: ....................................... {q.unit || ''}
                          </div>
                        </div>
                      ) : q.kind === 'mcq' && Array.isArray(q.options) ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-4">
                          {q.options.map((opt, oIdx) => (
                            <div key={opt} className="font-semibold">
                              <strong>{['A', 'B', 'C', 'D'][oIdx]}.</strong> {opt}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="pl-4 space-y-2">
                          <div className="border-b border-dotted border-neutral-500 h-6 text-xs text-neutral-600">
                            Trả lời: ...................................................................................... {q.unit || ''}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* TRANG ĐÁP ÁN RIÊNG CHO PHỤ HUYNH (NẾU BẬT) */}
            {includeAnswerKey && (
              <section className="print-page-break pt-6 mt-6 border-t-2 border-dashed border-neutral-400 space-y-3">
                <h2 className="print-section-heading text-base font-extrabold uppercase text-center">
                  ĐÁP ÁN &amp; HƯỚNG DẪN CHẤM (DÀNH CHO PHỤ HUYNH)
                </h2>
                <div className="text-center text-xs text-neutral-600">
                  {exam.title} · Tổng điểm: 10,0 điểm
                </div>
                <div className="space-y-2 text-xs leading-relaxed">
                  {(exam.questions || []).map((q, idx) => (
                    <div
                      key={q.id}
                      className="print-avoid-break border-b border-neutral-200 pb-1.5 flex items-start gap-2"
                    >
                      <strong className="shrink-0">
                        Câu {idx + 1} ({q.points}đ):
                      </strong>
                      <div>
                        {q.kind === 'two-step' && Array.isArray(q.steps) ? (
                          <span>
                            <strong>
                              Bước 1 ({q.steps[0].points ?? 1}đ): {q.steps[0].answer} {q.steps[0].unit || ''} · Bước 2 ({q.steps[1].points ?? 1}đ): {q.steps[1].answer} {q.steps[1].unit || ''}
                            </strong>{' '}
                            — {q.explanation}
                          </span>
                        ) : (
                          <span>
                            <strong>
                              {q.answer} {q.kind === 'numpad' && q.unit ? q.unit : ''}
                            </strong>{' '}
                            — {q.explanation}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
