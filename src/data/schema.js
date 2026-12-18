/**
 * Schema chuẩn và bộ kiểm duyệt câu hỏi cho Sổ Toán của Na.
 * Luôn giữ trường `subject: "math"` để tương lai có thể mở rộng đa môn sạch sẽ.
 */

export const LEVEL_META = {
  1: {
    level: 1,
    id: 'lv1',
    name: 'Khởi động',
    shortName: 'Bậc 1',
    stars: 1,
    desc: 'Kiến thức chuẩn SGK KNTT',
  },
  2: {
    level: 2,
    id: 'lv2',
    name: 'Thành thạo',
    shortName: 'Bậc 2',
    stars: 2,
    desc: 'Đổi chiều câu hỏi, phạm vi 100–1000, lời văn 1 bước',
  },
  3: {
    level: 3,
    id: 'lv3',
    name: 'Chinh phục',
    shortName: 'Bậc 3',
    stars: 3,
    desc: 'Lời văn 2 bước, tính nhanh, đường gấp khúc & sửa lỗi',
  },
  4: {
    level: 4,
    id: 'lv4',
    name: 'Thám tử ⭐',
    shortName: 'Bậc 4',
    stars: 5,
    desc: 'Toán tư duy tiểu học: quy luật, xếp hàng, cân thăng bằng, đếm hình',
  },
};

export const VALID_KINDS = ['numpad', 'mcq', 'spot-mistake'];

/**
 * Kiểm tra & chuẩn hóa một câu hỏi đơn lẻ.
 */
export function validateQuestion(raw, fallback = {}) {
  const errors = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Câu hỏi không hợp lệ.'] };
  }

  const subject = raw.subject || fallback.subject || 'math';
  const trackId = String(raw.trackId || fallback.trackId || 'track-1').trim();
  const level = [1, 2, 3, 4].includes(Number(raw.level)) ? Number(raw.level) : Number(fallback.level) || 2;
  const kind = VALID_KINDS.includes(raw.kind) ? raw.kind : 'numpad';
  const prompt = typeof raw.prompt === 'string' ? raw.prompt.trim() : '';

  if (!prompt) errors.push('Thiếu đề bài (prompt).');

  let hints = Array.isArray(raw.hints)
    ? raw.hints.map((h) => String(h || '').trim()).filter(Boolean)
    : [];
  while (hints.length < 3) {
    if (hints.length === 0) hints.push('Na đọc chậm lại đề bài và tìm các con số quan trọng nhé.');
    else if (hints.length === 1) hints.push('Thử tách bài toán thành từng bước nhỏ rồi tính cẩn thận nha.');
    else hints.push('Kiểm tra lại kết quả bằng phép tính ngược để chắc chắn 100% nhé!');
  }

  const normalized = {
    id: String(raw.id || `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
    subject,
    trackId,
    topic: String(raw.topic || fallback.topic || 'Toán Lớp 2').trim(),
    level,
    kind,
    prompt,
    unit: raw.unit ? String(raw.unit).trim() : '',
    hints: hints.slice(0, 3),
    explanation: String(raw.explanation || 'Làm rất chính xác!').trim(),
    tip: raw.tip ? String(raw.tip).trim() : '',
    visual: raw.visual || null,
    mathCheck: raw.mathCheck || null,
    speechText: String(raw.speechText || prompt).trim(),
    source: raw.source || fallback.source || 'builtin',
  };

  if (kind === 'numpad') {
    const answer = raw.answer !== undefined && raw.answer !== null ? String(raw.answer).trim() : '';
    if (!answer || !/^-?\d+$/.test(answer)) {
      errors.push('Câu điền số (numpad) cần đáp án là số nguyên hợp lệ.');
    }
    normalized.answer = answer;
  } else if (kind === 'mcq') {
    const options = Array.isArray(raw.options)
      ? [...new Set(raw.options.map((o) => String(o).trim()).filter(Boolean))]
      : [];
    const answer = raw.answer !== undefined && raw.answer !== null ? String(raw.answer).trim() : '';
    if (options.length < 2) errors.push('Câu trắc nghiệm cần ít nhất 2 lựa chọn.');
    if (!answer) errors.push('Thiếu đáp án đúng.');
    else if (options.length >= 2 && !options.includes(answer)) options[0] = answer;
    normalized.options = options;
    normalized.answer = answer;
  } else if (kind === 'spot-mistake') {
    const m = raw.mistake;
    if (!m || !Array.isArray(m.segments) || m.segments.length < 2) {
      errors.push('Câu tìm lỗi sai thiếu segments.');
    } else {
      const errorIndex = Number(m.errorIndex);
      if (Number.isNaN(errorIndex) || errorIndex < 0 || errorIndex >= m.segments.length) {
        errors.push('Chỉ số lỗi sai (errorIndex) không hợp lệ.');
      }
      const correctFix = String(m.correctFix || '').trim();
      const correctionOptions = Array.isArray(m.correctionOptions)
        ? [...new Set(m.correctionOptions.map((c) => String(c).trim()).filter(Boolean))]
        : [];
      if (!correctFix || correctionOptions.length < 2) {
        errors.push('Câu tìm lỗi sai cần correctFix và ít nhất 2 phương án sửa.');
      } else if (!correctionOptions.includes(correctFix)) {
        correctionOptions[0] = correctFix;
      }
      normalized.mistake = {
        context: String(m.context || 'Bài làm mẫu của bạn nhỏ:').trim(),
        segments: m.segments.map((s) => String(s)),
        errorIndex,
        correctionOptions,
        correctFix,
      };
      normalized.answer = correctFix;
    }
  }

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, question: normalized, errors: [] };
}

/**
 * Kiểm duyệt gói bài học (cho dữ liệu khởi tạo & mở rộng sau này).
 */
export function validateMathPack(pack, mathVerifier = null) {
  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Gói đề không phải đối tượng JSON hợp lệ.'], warnings: [] };
  }
  const rawList = Array.isArray(pack.questions) ? pack.questions : [];
  const validQuestions = [];
  const warnings = [];

  rawList.forEach((rq, idx) => {
    const res = validateQuestion(rq, {
      subject: pack.subject || 'math',
      trackId: pack.trackId || 'track-1',
    });
    if (!res.valid) {
      warnings.push(`Câu #${idx + 1} bỏ qua: ${res.errors.join(' ')}`);
      return;
    }
    let q = res.question;
    if (typeof mathVerifier === 'function') {
      const check = mathVerifier(q);
      if (check.checked && !check.isCorrect) {
        if (check.fixedQuestion) {
          q = check.fixedQuestion;
          warnings.push(`Câu #${idx + 1}: Đã tự chỉnh lại đáp án Toán chuẩn xác.`);
        } else {
          warnings.push(`Câu #${idx + 1}: Loại bỏ do phép tính không khớp.`);
          return;
        }
      }
    }
    validQuestions.push(q);
  });

  if (validQuestions.length === 0) {
    return { valid: false, errors: ['Không có câu hỏi hợp lệ nào trong gói.'], warnings };
  }
  return {
    valid: true,
    pack: {
      ...pack,
      subject: pack.subject || 'math',
      questions: validQuestions,
    },
    errors: [],
    warnings,
  };
}
