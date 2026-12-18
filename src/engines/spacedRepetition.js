/**
 * Sổ lỗi sai & Ôn nhanh 3 phút — lặp lại ngắt quãng theo chu kỳ 1 -> 3 -> 7 ngày.
 * - Câu trả lời sai hoặc phải mở đủ 3 bước gợi ý mới làm được sẽ vào Hộp 1 (hẹn +1 ngày).
 * - Khi Na ôn đúng trong Ôn nhanh 3 phút:
 *   Hộp 1 (+1 ngày) -> Hộp 2 (+3 ngày) -> Hộp 3 (+7 ngày) -> Tốt nghiệp khỏi Sổ lỗi!
 */

const BOX_INTERVAL_DAYS = {
  1: 1,
  2: 3,
  3: 7,
};

export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToDateStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

/**
 * Ghi nhận một câu cần ôn lại vào Sổ lỗi sai (đưa về Hộp 1, chu kỳ 1 ngày).
 */
export function addOrResetErrorEntry(errorBook = {}, question) {
  if (!question?.id) return errorBook;
  const prev = errorBook[question.id];
  return {
    ...errorBook,
    [question.id]: {
      questionId: question.id,
      trackId: question.trackId,
      topic: question.topic || 'Toán Lớp 2',
      level: question.level || 2,
      box: 1,
      dueDate: addDaysToDateStr(BOX_INTERVAL_DAYS[1]),
      addedAt: prev?.addedAt || getLocalDateString(),
      mistakes: (prev?.mistakes || 0) + 1,
    },
  };
}

/**
 * Xử lý khi Na sửa đúng 1 câu trong chế độ Ôn nhanh 3 phút.
 * Trả về { nextErrorBook, graduated, nextBox, nextIntervalDays }.
 */
export function advanceErrorEntry(errorBook = {}, questionId) {
  const entry = errorBook[questionId];
  if (!entry) {
    return { nextErrorBook: errorBook, graduated: false, nextBox: 1, nextIntervalDays: 1 };
  }

  const nextBox = (entry.box || 1) + 1;
  if (nextBox > 3) {
    // Tốt nghiệp khỏi Sổ lỗi sai!
    const copy = { ...errorBook };
    delete copy[questionId];
    return { nextErrorBook: copy, graduated: true, nextBox: 4, nextIntervalDays: 0 };
  }

  const days = BOX_INTERVAL_DAYS[nextBox] || 3;
  return {
    nextErrorBook: {
      ...errorBook,
      [questionId]: {
        ...entry,
        box: nextBox,
        dueDate: addDaysToDateStr(days),
        lastReviewedAt: getLocalDateString(),
      },
    },
    graduated: false,
    nextBox,
    nextIntervalDays: days,
  };
}

/**
 * Đếm tổng câu hiện còn trong Sổ lỗi & số câu đã đến hạn hôm nay.
 */
export function getErrorBookSummary(errorBook = {}) {
  const entries = Object.values(errorBook);
  const today = getLocalDateString();
  const dueEntries = entries.filter((e) => !e.dueDate || e.dueDate <= today);
  return {
    total: entries.length,
    dueCount: dueEntries.length,
    entries,
  };
}

/**
 * Lấy tối đa 5 câu cho chế độ "Ôn nhanh 3 phút":
 * Ưu tiên các câu đã đến hạn ôn (dueDate <= hôm nay), sau đó bổ sung các câu cũ nhất trong Sổ lỗi.
 */
export function getQuickReviewQuestions(errorBook = {}, allQuestions = [], limit = 5) {
  const today = getLocalDateString();
  const qMap = new Map(allQuestions.map((q) => [q.id, q]));
  const entries = Object.values(errorBook).filter((e) => qMap.has(e.questionId));

  entries.sort((a, b) => {
    const aDue = !a.dueDate || a.dueDate <= today ? 0 : 1;
    const bDue = !b.dueDate || b.dueDate <= today ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    if ((a.box || 1) !== (b.box || 1)) return (a.box || 1) - (b.box || 1);
    return (a.addedAt || '').localeCompare(b.addedAt || '');
  });

  return entries.slice(0, limit).map((e) => ({
    ...qMap.get(e.questionId),
    _errorMeta: e,
  }));
}

/**
 * Lấy 2 dạng bài Na hay nhầm nhất cho Báo cáo 10 giây trong Góc phụ huynh.
 */
export function getTopWeakTopics(topicStats = {}, limit = 2) {
  return Object.entries(topicStats)
    .map(([topic, st]) => {
      const correct = st.correct || 0;
      const wrong = st.wrong || 0;
      const total = correct + wrong;
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;
      return { topic, correct, wrong, total, accuracy };
    })
    .filter((item) => item.wrong > 0)
    .sort((a, b) => {
      if (b.wrong !== a.wrong) return b.wrong - a.wrong;
      return a.accuracy - b.accuracy;
    })
    .slice(0, limit);
}
