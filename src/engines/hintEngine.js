/**
 * Trợ giảng gợi ý 3 cấp độ hoàn toàn Offline.
 * Mở dần từ gợi ý nhẹ → hướng giải rõ hơn → bước cuối sát đáp án (không lộ đáp án ngay từ bước 1).
 */

export const HINT_LABELS = [
  'Gợi ý 1 — Gỡ nút nhỏ',
  'Gợi ý 2 — Rõ hướng đi',
  'Gợi ý 3 — Sát đáp án rồi',
];

export function getProgressiveHint(question, level, childName = 'Na') {
  if (!question) {
    return {
      level: 1,
      label: HINT_LABELS[0],
      text: `${childName} mở một bài toán để cùng mình suy luận nhé!`,
    };
  }
  const hints =
    Array.isArray(question.hints) && question.hints.length > 0
      ? question.hints
      : [
          `${childName} đọc chậm lại đề bài và tìm những con số chính nhé.`,
          `Hãy tách bài toán thành từng bước nhỏ rồi tính cẩn thận.`,
          `Kiểm tra lại bằng phép tính ngược để chốt đáp án nhé!`,
        ];

  const clamped = Math.max(1, Math.min(3, level));
  return {
    level: clamped,
    label: HINT_LABELS[clamped - 1],
    text: hints[Math.min(clamped - 1, hints.length - 1)],
  };
}

export function getFullExplanation(question, childName = 'Na') {
  if (!question) return '';
  const unitStr = question.unit ? ` ${question.unit}` : '';
  return `${question.explanation}\nĐáp án chuẩn cho ${childName}: ${question.answer}${unitStr}.`;
}
