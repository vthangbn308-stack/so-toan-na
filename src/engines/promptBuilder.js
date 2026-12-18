/**
 * Bộ tạo Prompt Copy–Paste JSON 0 đồng cho phụ huynh (Mốc 2).
 * Phụ huynh chọn Mạch kiến thức + Bậc độ khó (1–4) + Số câu (10 hoặc 15),
 * bấm Sao chép Prompt -> dán sang Gemini Web (miễn phí 0 đồng) -> dán JSON kết quả vào Góc phụ huynh.
 */

import { LEVEL_META } from '../data/schema.js';
import { EXAM_TERM_MAP } from './examGenerator.js';

export const TRACK_DESCRIPTIONS = {
  'track-1': 'Mạch 1: Phép cộng, trừ qua 10, có nhớ phạm vi 100 và mở rộng cộng/trừ số 3 chữ số phạm vi 1000',
  'track-2': 'Mạch 2: Tìm số bí ẩn (?) đổi chiều phép tính, tính nhanh bằng cách ghép cặp tròn chục / tròn trăm, so sánh biểu thức',
  'track-3': 'Mạch 3: Bảng nhân/chia 2 và 5, biểu thức hỗn hợp (nhân trước cộng/trừ sau), bài toán lời văn 1–2 bước (nhiều hơn/ít hơn rồi tính tổng)',
  'track-4': 'Mạch 4: Đo lường (cm, dm, m, kg, lít), độ dài đường gấp khúc, xem đồng hồ (:15, :30, :45) và Toán tư duy Thám tử (dãy số quy luật, xếp hàng, cân thăng bằng, đếm hình)',
};

export function buildCopyPastePrompt({
  trackId = 'track-1',
  level = 2,
  count = 10,
  childName = 'Na',
} = {}) {
  const lv = LEVEL_META[level] || LEVEL_META[2];
  const trackDesc = TRACK_DESCRIPTIONS[trackId] || TRACK_DESCRIPTIONS['track-1'];
  const numpadCount = Math.max(6, Math.round(count * 0.7));
  const spotCount = Math.max(2, Math.floor(count * 0.2));
  const mcqCount = Math.max(0, count - numpadCount - spotCount);

  return `Hãy đóng vai giáo viên Toán tiểu học giỏi, tạo cho mình 1 gói đề Toán Lớp 2 (sách Kết nối tri thức với cuộc sống mở rộng tư duy) cho bé ${childName}.

THÔNG TIN GÓI ĐỀ:
- Mạch kiến thức: ${trackDesc} (trackId: "${trackId}")
- Bậc độ khó: ${lv.shortName} — ${lv.name} (${lv.desc}) -> trường "level": ${lv.level}
- Tổng số câu: đúng ${count} câu, phân bổ:
  + ${numpadCount} câu điền số trực tiếp ("kind": "numpad", đáp án là SỐ NGUYÊN duy nhất trong trường "answer", nếu có đơn vị thì để riêng ở trường "unit", vd: "unit": "cm")
  + ${spotCount} câu Cô giáo nhí tìm lỗi sai ("kind": "spot-mistake")
  ${mcqCount > 0 ? `+ ${mcqCount} câu trắc nghiệm ngắn ("kind": "mcq", vd so sánh > < = hoặc xem giờ)` : ''}

YÊU CẦU ĐỊNH DẠNG JSON BẮT BUỘC (chỉ trả về DUY NHẤT 1 khối JSON hợp lệ, không viết thêm lời giải thích bên ngoài):
{
  "subject": "math",
  "title": "Gói đề ${lv.shortName} (${lv.name}) — ${count} câu",
  "trackId": "${trackId}",
  "questions": [
    {
      "subject": "math",
      "trackId": "${trackId}",
      "topic": "Tên dạng bài ngắn gọn (vd: Tìm số bí ẩn, Lời văn 2 bước...)",
      "level": ${lv.level},
      "kind": "numpad",
      "prompt": "Đề bài rõ ràng, ngôn ngữ ấm áp dễ hiểu cho học sinh lớp 2...",
      "answer": "45",
      "unit": "",
      "mathCheck": { "a": 28, "b": 17, "op": "+", "expected": 45 },
      "hints": [
        "Gợi ý 1 nhẹ nhàng, KHÔNG lộ đáp án",
        "Gợi ý 2 chỉ rõ phép tính trung gian",
        "Gợi ý 3 sát đáp án để bé tự chốt"
      ],
      "explanation": "Lời giải ngắn gọn chính xác 100%."
    },
    {
      "subject": "math",
      "trackId": "${trackId}",
      "topic": "Tên dạng bài",
      "level": ${lv.level},
      "kind": "spot-mistake",
      "prompt": "Tìm chỗ bạn nhỏ làm nhầm và sửa lại cho đúng nhé!",
      "mistake": {
        "context": "Bài làm của bạn Mèo:",
        "segments": ["47", "+", "28", "=", "65"],
        "errorIndex": 4,
        "correctionOptions": ["75", "74", "85"],
        "correctFix": "75"
      },
      "mathCheck": { "a": 47, "b": 28, "op": "+", "expected": 75 },
      "hints": ["Gợi ý 1", "Gợi ý 2", "Gợi ý 3"],
      "explanation": "47 + 28 = 75 (7+8=15 viết 5 nhớ 1; 4+2+1=7)."
    }
  ]
}

QUY TẮC KIỂM TRA CHẶT:
1. Kiểm tra lại TỪNG phép tính hai lần để đáp án chuẩn 100%, không vượt quá phạm vi số Lớp 2 (cộng trừ trong 1000, nhân chia bảng 2 và 5).
2. Với câu "numpad", trường "answer" CHỈ chứa chữ số (vd "57", không viết "57 quả" — chữ "quả" đặt vào "unit").
3. Chỉ điền "mathCheck" (op là "+", "-", "*", "/") khi bài toán quy về 1 phép tính 2 số khớp trực tiếp với "answer".`;
}

export const SAMPLE_IMPORT_JSON = {
  subject: 'math',
  title: 'Gói mẫu Toán Tư duy — Bậc 3 (3 câu)',
  trackId: 'track-2',
  questions: [
    {
      subject: 'math',
      trackId: 'track-2',
      topic: 'Tính nhanh tròn chục',
      level: 3,
      kind: 'numpad',
      prompt: 'Tính nhanh bằng cách ghép cặp tròn chục: 24 + 37 + 16 = ?',
      answer: '77',
      unit: '',
      hints: [
        'Ghép hai số có đuôi 4 và 6 trước cho tròn chục.',
        '24 + 16 = 40.',
        '40 + 37 = 77!',
      ],
      explanation: '24 + 37 + 16 = (24 + 16) + 37 = 40 + 37 = 77.',
    },
    {
      subject: 'math',
      trackId: 'track-2',
      topic: 'Tìm số bí ẩn',
      level: 2,
      kind: 'numpad',
      prompt: 'Tìm số thích hợp điền vào dấu hỏi chấm: ? + 26 = 63',
      answer: '37',
      mathCheck: { a: 63, b: 26, op: '-', expected: 37 },
      hints: [
        'Lấy tổng trừ đi số hạng đã biết: 63 - 26.',
        '13 - 6 = 7 viết 7 nhớ 1.',
        '6 - 2 - 1 = 3 → 37!',
      ],
      explanation: '? = 63 - 26 = 37.',
    },
    {
      subject: 'math',
      trackId: 'track-2',
      topic: 'Cộng có nhớ',
      level: 2,
      kind: 'spot-mistake',
      prompt: 'Bạn Thỏ cộng nhầm hàng chục mất rồi! Chạm chỗ sai và sửa giúp bạn nhé.',
      mistake: {
        context: 'Bài làm của bạn Thỏ:',
        segments: ['39', '+', '24', '=', '53'],
        errorIndex: 4,
        correctionOptions: ['63', '62', '73'],
        correctFix: '63',
      },
      mathCheck: { a: 39, b: 24, op: '+', expected: 63 },
      hints: [
        '9 + 4 = 13 viết 3 nhớ 1.',
        'Bạn Thỏ tính 3 + 2 = 5 nhưng quên thêm 1 nhớ!',
        '5 + 1 = 6 → kết quả là 63.',
      ],
      explanation: '39 + 24 = 63.',
    },
  ],
};

/**
 * Tạo Prompt Copy–Paste JSON 0 đồng cho ĐỀ THI THỬ 10 CÂU (đúng 10.0 điểm) theo kỳ thi (Pha 3).
 */
export function buildExamCopyPastePrompt({ term = 'ck1', childName = 'Na' } = {}) {
  const info = EXAM_TERM_MAP[term] || EXAM_TERM_MAP.ck1;
  return `Hãy đóng vai giáo viên Toán tiểu học giỏi, soạn cho mình 1 ĐỀ THI THỬ TOÁN LỚP 2 (bộ Kết nối tri thức, mức trung–cao chuẩn Thông tư 27) cho bé ${childName}.

PHẠM VI BẮT BUỘC (${info.name} — term: "${info.id}"):
- Nội dung cho phép: ${info.scopeDesc}
- Ràng buộc cứng: ${info.badge}. Tuyệt đối KHÔNG đưa kiến thức vượt kỳ này!

MA TRẬN 10 CÂU — TỔNG ĐÚNG 10.0 ĐIỂM:
- Phần I (Trắc nghiệm, 4 câu × 0.75đ = 3.0đ): Câu 1–4 ("part": 1, "points": 0.75, "kind": "mcq", đủ 4 options khác nhau).
- Phần II (Tự luận tương tác, 7.0đ):
  + Câu 5 (1.0đ, "kind": "column-math"): Đặt tính dọc, có "columnProblem": { "a": 58, "b": 36, "op": "+", "carry": true, "answer": 94 }.
  + Câu 6 (1.0đ, "kind": "numpad"): Đo lường / đồng hồ / thước lệch / lịch / đường gấp khúc.
  + Câu 7 (1.0đ, "kind": "numpad"): Tìm ? hoặc Tính nhanh ghép cặp.
  + Câu 8 (2.0đ, "kind": "two-step"): Lời văn 2 bước chấm thành phần (Bước 1 = 1.0đ, Bước 2 = 1.0đ trong mảng "steps").
  + Câu 9 & Câu 10 (mỗi câu 1.0đ, "kind": "numpad"): 2 câu phân loại điểm 9–10 mức Bậc 3–4.

CHỈ TRẢ VỀ DUY NHẤT 1 KHỐI JSON HỢP LỆ THEO MẪU SAU:
{
  "term": "${info.id}",
  "title": "Đề tự nhập — ${info.shortName}",
  "subtitle": "Đề ôn nâng cao 10 câu chuẩn ${info.shortName}",
  "durationMinutes": 40,
  "questions": [
    {
      "part": 1,
      "points": 0.75,
      "kind": "mcq",
      "trackId": "track-1",
      "topic": "Tên dạng bài",
      "level": 2,
      "prompt": "Câu hỏi trắc nghiệm...",
      "options": ["Đáp án 1", "Đáp án 2", "Đáp án 3", "Đáp án 4"],
      "answer": "Đáp án 2",
      "explanation": "Lời giải ngắn gọn."
    },
    {
      "part": 2,
      "points": 1.0,
      "kind": "column-math",
      "trackId": "track-1",
      "topic": "Đặt tính có nhớ",
      "level": 2,
      "prompt": "Đặt tính rồi tính: 58 + 36 = ?",
      "answer": "94",
      "columnProblem": { "a": 58, "b": 36, "op": "+", "carry": true, "answer": 94 },
      "mathCheck": { "a": 58, "b": 36, "op": "+", "expected": 94 },
      "explanation": "58 + 36 = 94."
    },
    {
      "part": 2,
      "points": 2.0,
      "kind": "two-step",
      "trackId": "track-3",
      "topic": "Lời văn 2 bước",
      "level": 3,
      "prompt": "Ngăn trên có 24 quyển truyện, ngăn dưới nhiều hơn ngăn trên 13 quyển. Hỏi cả hai ngăn có tất cả bao nhiêu quyển?",
      "answer": "61",
      "unit": "quyển",
      "steps": [
        { "label": "Bước 1 — Số truyện ngăn dưới là", "answer": "37", "unit": "quyển", "points": 1.0, "mathCheck": { "a": 24, "b": 13, "op": "+", "expected": 37 } },
        { "label": "Bước 2 — Cả hai ngăn có tất cả", "answer": "61", "unit": "quyển", "points": 1.0, "mathCheck": { "a": 24, "b": 37, "op": "+", "expected": 61 } }
      ],
      "explanation": "Ngăn dưới: 24 + 13 = 37 (quyển). Cả hai ngăn: 24 + 37 = 61 (quyển)."
    }
  ]
}

QUY TẮC KIỂM TRA: Đủ ĐÚNG 10 câu trong mảng "questions", tổng trường "points" bằng CHÍNH XÁC 10.0, mọi phép tính kiểm tra lại 2 lần chuẩn 100%, trường "answer" của câu numpad/column-math/two-step chỉ chứa chữ số nguyên.`;
}
