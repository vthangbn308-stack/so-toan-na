/**
 * Sổ lỗi sai & Ôn nhanh 3 phút — lặp lại ngắt quãng chuẩn chu kỳ 1 -> 3 -> 7 ngày.
 * - Lưu kèm `questionSnapshot` đầy đủ cho MỌI câu sai (đề tĩnh, đề sinh mới, 6 mini-game, Phòng Thi)
 *   để trị dứt điểm "lỗi ma" và hiển thị đúng đề bài trong Báo cáo 10s.
 * - Tách rạch ròi `dueCount` (đến hạn ôn hôm nay) vs `totalCount` (tổng câu đang theo dõi trong sổ).
 * - Chỉ câu ĐẾN HẠN hôm nay (dueDate <= today) mới được thăng hộp (1 -> 2 -> 3 -> Tốt nghiệp),
 *   cộng +3 ⭐ và tính vào tem "Dọn sạch Sổ lỗi" — bịt hoàn toàn kẽ hở cày sao trong ngày.
 */

const BOX_INTERVAL_DAYS = {
  1: 1, // Sau lần sửa đúng ở Hộp 1 -> hẹn +1 ngày (lên Hộp 2)
  2: 3, // Sau lần sửa đúng ở Hộp 2 -> hẹn +3 ngày (lên Hộp 3)
  3: 7, // Sau lần sửa đúng ở Hộp 3 -> hẹn +7 ngày (lên Hộp 4 - chốt nhớ sâu, sửa đúng nữa là Tốt nghiệp)
};

export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

/**
 * Chuẩn hóa mọi đối tượng câu hỏi (tĩnh, sinh mới, game, đề thi) thành questionSnapshot
 * chơi mượt 100% trong màn hình Ôn nhanh 3 phút.
 */
export function buildQuestionSnapshot(q) {
  if (!q || !q.id) return null;

  const base = {
    id: String(q.id),
    subject: q.subject || 'math',
    trackId: q.trackId || 'track-1',
    topic: q.topic || 'Toán Lớp 2',
    level: Number(q.level) || 2,
    prompt: String(q.prompt || '').trim(),
    unit: q.unit ? String(q.unit) : '',
    hints:
      Array.isArray(q.hints) && q.hints.length > 0
        ? q.hints.slice(0, 3)
        : [
            'Đọc kỹ lại các con số trong đề bài nhé.',
            'Tách từng bước nhỏ rồi kiểm tra phép tính.',
            'Thử kiểm tra ngược lại để chốt đáp số nhé!',
          ],
    explanation: String(q.explanation || 'Làm tốt lắm!'),
    mathCheck: q.mathCheck || null,
    speechText: String(q.speechText || q.prompt || ''),
    source: q.source || 'builtin',
    signature: q.signature || null,
  };

  // 1. Câu từ ColumnMathGame (có a, b, op, expected)
  if (typeof q.expected === 'number' && typeof q.a === 'number' && typeof q.b === 'number') {
    return {
      ...base,
      kind: 'numpad',
      type: 'numpad',
      answer: String(q.expected),
      visual: { type: 'column-card', a: q.a, b: q.b, op: q.op || '+', showAnswer: false },
      mathCheck: { a: q.a, b: q.b, op: q.op || '+', expected: q.expected },
    };
  }

  // 2. Câu từ InteractiveClockGame (có targetHour, targetMinute)
  if (typeof q.targetHour === 'number' && typeof q.targetMinute === 'number') {
    const h = q.targetHour;
    const m = q.targetMinute;
    const fmt = (hr, mn) => (mn === 0 ? `${hr} giờ đúng` : `${hr} giờ ${mn} phút`);
    const ans = fmt(h, m);
    const otherMin = m === 30 ? 15 : 30;
    const nextH = h === 12 ? 1 : h + 1;
    const opts = [...new Set([ans, fmt(h, otherMin), fmt(nextH, m), fmt(h, m === 0 ? 45 : 0)])];
    return {
      ...base,
      kind: 'mcq',
      type: 'mcq',
      prompt: q.prompt.includes('Xoay')
        ? `Quan sát đồng hồ và chọn đúng giờ: (${q.prompt})`
        : q.prompt,
      answer: ans,
      options: opts,
      visual: { type: 'clock', hour: h, minute: m },
    };
  }

  // 3. Câu từ VisualModelGame
  if (q.mode === 'ten-frame' && typeof q.target === 'number') {
    return {
      ...base,
      kind: 'numpad',
      type: 'numpad',
      answer: String(q.target),
      visual: { type: 'ten-frame', a: q.a, b: q.b, op: q.op || '+' },
    };
  }
  if (q.mode === 'bar-2step' && typeof q.step2Ans === 'number') {
    return {
      ...base,
      kind: 'numpad',
      type: 'numpad',
      answer: String(q.step2Ans),
      visual: {
        type: 'bar-model',
        mode: 'compare-total',
        row1: { label: q.row1Label, value: q.row1Val },
        row2: { label: q.row2Label, value: q.step1Ans, diffText: `${q.diffOp}${q.diff}` },
        totalQuestion: 'Cả hai = ?',
      },
      steps: [
        { label: `Bước 1 (${q.row2Label})`, answer: String(q.step1Ans) },
        { label: 'Bước 2 (Tổng cả hai)', answer: String(q.step2Ans) },
      ],
    };
  }

  // 4. Câu từ ShopAndMatchGame (chế độ Ghép cặp biểu thức)
  if (Array.isArray(q.pairs) && q.pairs.length > 0) {
    const first = q.pairs[0];
    const opts = [...new Set(q.pairs.map((p) => String(p.right)))];
    return {
      ...base,
      kind: 'mcq',
      type: 'mcq',
      prompt: `Biểu thức nào có giá trị bằng "${first.left}"?`,
      answer: String(first.right),
      options: opts,
    };
  }

  // 5. Câu lời văn 2 bước từ Phòng Thi (two-step / partial grading)
  if (q.kind === 'two-step' && Array.isArray(q.steps) && q.steps.length >= 2) {
    const lastStep = q.steps[q.steps.length - 1];
    return {
      ...base,
      kind: 'numpad',
      type: 'two-step',
      answer: String(lastStep.answer),
      unit: lastStep.unit || q.unit || '',
      visual: q.visual || null,
      steps: q.steps,
    };
  }

  // 6. Câu tiêu chuẩn (numpad, mcq, spot-mistake)
  const kind = q.kind || q.type || (q.mistake ? 'spot-mistake' : q.options ? 'mcq' : 'numpad');
  const snap = {
    ...base,
    kind,
    type: kind,
    answer:
      kind === 'spot-mistake' && q.mistake
        ? String(q.mistake.correctFix || q.answer || '')
        : String(q.answer ?? ''),
    visual: q.visual || null,
  };
  if (Array.isArray(q.options)) snap.options = [...q.options];
  if (q.mistake) snap.mistake = { ...q.mistake };
  if (Array.isArray(q.steps)) snap.steps = q.steps;
  return snap;
}

/**
 * Kiểm tra một mục trong Sổ lỗi đã đến hạn ôn hôm nay hay chưa.
 */
export function isEntryDueToday(entry, today = getLocalDateString()) {
  if (!entry) return false;
  return !entry.dueDate || entry.dueDate <= today;
}

/**
 * Dọn sạch các ID mồ côi cũ (không có trong allQuestions và không có questionSnapshot hợp lệ)
 * đồng thời bổ sung questionSnapshot cho các entry cũ trỏ tới câu tĩnh.
 */
export function sanitizeErrorBook(errorBook = {}, allQuestions = []) {
  const qMap = new Map((allQuestions || []).map((q) => [q.id, q]));
  const cleaned = {};
  let changed = false;

  Object.entries(errorBook || {}).forEach(([id, entry]) => {
    if (!entry || typeof entry !== 'object') {
      changed = true;
      return;
    }
    const qId = entry.questionId || id;
    const fromStatic = qMap.get(qId);
    const hasValidSnap =
      entry.questionSnapshot &&
      typeof entry.questionSnapshot.prompt === 'string' &&
      entry.questionSnapshot.prompt.trim().length > 0;

    if (hasValidSnap) {
      cleaned[qId] = entry;
    } else if (fromStatic) {
      cleaned[qId] = {
        ...entry,
        questionId: qId,
        questionSnapshot: buildQuestionSnapshot(fromStatic),
      };
      changed = true;
    } else {
      // Mục mồ côi cũ từ phiên trước (không có đề để ôn) -> dọn sạch để không kẹt bộ đếm
      changed = true;
    }
  });

  return { errorBook: cleaned, changed };
}

/**
 * Ghi nhận một câu cần ôn lại vào Sổ lỗi sai (đưa về Hộp 1, sẵn sàng sửa ngay hôm nay,
 * kèm questionSnapshot đầy đủ).
 */
export function addOrResetErrorEntry(errorBook = {}, question) {
  const snapshot = buildQuestionSnapshot(question);
  if (!snapshot?.id) return errorBook;
  const today = getLocalDateString();
  const prev = errorBook[snapshot.id];
  return {
    ...errorBook,
    [snapshot.id]: {
      questionId: snapshot.id,
      trackId: snapshot.trackId,
      topic: snapshot.topic || 'Toán Lớp 2',
      level: snapshot.level || 2,
      box: 1,
      dueDate: today, // Sẵn sàng sửa lần 1 hôm nay; sau khi sửa đúng sẽ khóa sang +1 -> +3 -> +7 ngày!
      addedAt: prev?.addedAt || today,
      mistakes: (prev?.mistakes || 0) + 1,
      questionSnapshot: snapshot,
    },
  };
}

/**
 * Xử lý khi Na sửa đúng 1 câu trong chế độ Ôn nhanh 3 phút.
 * QUY TẮC CHỐNG CÀY: Chỉ câu đã đến hạn hôm nay (dueDate <= today) mới được thăng hộp & tốt nghiệp!
 * Chu kỳ: Hộp 1 (hôm nay) -> Hộp 2 (+1 ngày) -> Hộp 3 (+3 ngày) -> Hộp 4 (+7 ngày) -> Tốt nghiệp!
 */
export function advanceErrorEntry(errorBook = {}, questionId) {
  const entry = errorBook[questionId];
  if (!entry) {
    return {
      nextErrorBook: errorBook,
      advanced: false,
      graduated: false,
      nextBox: 1,
      nextIntervalDays: 1,
    };
  }

  const today = getLocalDateString();
  if (!isEntryDueToday(entry, today)) {
    // Chưa đến lịch ôn hôm nay -> tuyệt đối không thăng hộp sớm
    return {
      nextErrorBook: errorBook,
      advanced: false,
      graduated: false,
      nextBox: entry.box || 1,
      nextIntervalDays: 0,
    };
  }

  const currentBox = entry.box || 1;
  const nextBox = currentBox + 1;
  if (nextBox > 4) {
    // Đã vượt qua đủ chu kỳ 1 -> 3 -> 7 ngày: Tốt nghiệp khỏi Sổ lỗi sai!
    const copy = { ...errorBook };
    delete copy[questionId];
    return {
      nextErrorBook: copy,
      advanced: true,
      graduated: true,
      nextBox: 5,
      nextIntervalDays: 0,
    };
  }

  const days = BOX_INTERVAL_DAYS[currentBox] || 7;
  return {
    nextErrorBook: {
      ...errorBook,
      [questionId]: {
        ...entry,
        box: nextBox,
        dueDate: addDaysToDateStr(days),
        lastReviewedAt: today,
      },
    },
    advanced: true,
    graduated: false,
    nextBox,
    nextIntervalDays: days,
  };
}

/**
 * Đếm rõ `dueCount` (đến hạn hôm nay) và `total` / `totalCount` (tổng số câu trong Sổ lỗi),
 * chỉ tính các mục hợp lệ có thể hiển thị & ôn được.
 */
export function getErrorBookSummary(errorBook = {}, allQuestions = null) {
  const qMap = Array.isArray(allQuestions) ? new Map(allQuestions.map((q) => [q.id, q])) : null;
  const today = getLocalDateString();

  const entries = Object.values(errorBook || {}).filter((e) => {
    if (!e) return false;
    const hasSnap = Boolean(e.questionSnapshot?.prompt);
    if (hasSnap) return true;
    return qMap ? qMap.has(e.questionId) : true;
  });

  const dueEntries = entries.filter((e) => isEntryDueToday(e, today));
  const upcomingEntries = entries
    .filter((e) => !isEntryDueToday(e, today))
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  return {
    total: entries.length,
    totalCount: entries.length,
    dueCount: dueEntries.length,
    upcomingCount: upcomingEntries.length,
    nextDueDate: upcomingEntries[0]?.dueDate || null,
    entries,
    dueEntries,
    upcomingEntries,
  };
}

/**
 * Lấy tối đa `limit` (mặc định 5) câu ĐẾN HẠN HÔM NAY cho chế độ "Ôn nhanh 3 phút".
 * Đọc trực tiếp từ `entry.questionSnapshot` nếu ID không có trong kho câu tĩnh!
 */
export function getQuickReviewQuestions(errorBook = {}, allQuestions = [], limit = 5) {
  const today = getLocalDateString();
  const qMap = new Map((allQuestions || []).map((q) => [q.id, q]));

  const dueEntries = Object.values(errorBook || [])
    .filter((e) => {
      if (!e || !isEntryDueToday(e, today)) return false;
      return Boolean(e.questionSnapshot?.prompt || qMap.get(e.questionId));
    })
    .sort((a, b) => {
      if ((a.box || 1) !== (b.box || 1)) return (a.box || 1) - (b.box || 1);
      return (a.addedAt || '').localeCompare(b.addedAt || '');
    });

  return dueEntries.slice(0, limit).map((e) => {
    const resolved = qMap.get(e.questionId) || e.questionSnapshot;
    return {
      ...resolved,
      id: e.questionId,
      _errorMeta: e,
    };
  });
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
