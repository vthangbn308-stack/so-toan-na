/**
 * Script kiểm thử toàn diện Phòng Thi Thử (12 Đề Tuyển Chọn + 20 đề sinh ngẫu nhiên):
 * 1. Toàn bộ 12 Đề Tuyển Chọn (8 đề cũ + 4 đề mới `gk2-03, gk2-04, ck2-03, ck2-04`, tổng 120 câu):
 *    đúng 10 câu/đề, tổng điểm = 10.0, 0 sai đáp án, 0 trùng 52 câu luyện tập, đúng ranh giới kỳ.
 * 2. Ranh giới KNTT mới của `gk2` (Giữa HK2): cho phép đọc/viết/so sánh/đổi đơn vị đến 1000,
 *    nhưng TUYỆT ĐỐI KHÔNG chứa đặt tính cộng/trừ 3 chữ số (Q5 phải <= 100).
 * 3. Sinh thử 20 đề ngẫu nhiên (5 đề mỗi kỳ): đúng 10 câu/đề, tổng = 10.0, đúng phạm vi kỳ, 0 trùng câu.
 * 4. Kiểm tra chấm thành phần Câu 8, tách "Nhớ 1" vs "Mượn 1" ở Câu 5 (gồm cả 1000 - 209), lời nhận xét tự nhiên.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_TERMS_BY_EXAM,
  verifyMathQuestion,
} from '../src/engines/problemGenerator.js';
import {
  EXAM_TERMS,
  generateDynamicExam,
  gradeExam,
} from '../src/engines/examGenerator.js';
import { buildNaturalExamFeedback } from '../src/engines/feedbackCopy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const examsPack = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/exams_g2_kntt.json'), 'utf8')
);
const practicePack = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/math_g2_kntt_pack.json'), 'utf8')
);

const practicePrompts = new Set(
  (practicePack.tracks || [])
    .flatMap((t) => t.questions || [])
    .map((q) => String(q.prompt || '').trim().toLowerCase())
);

const BANNED_CLICHES = [
  'tuyệt vời!',
  'xuất sắc!',
  'bạn đã hoàn thành xuất sắc bài thi',
  'hãy tiếp tục phát huy',
  'đừng nản lòng',
  'thất bại là mẹ thành công',
];

const EXPECTED_CURATED_IDS = [
  'gk1-de-1',
  'gk1-de-2',
  'gk1-03',
  'gk1-04',
  'ck1-de-1',
  'ck1-de-2',
  'ck1-03',
  'ck1-04',
  'gk2-de-1',
  'gk2-de-2',
  'gk2-03',
  'gk2-04',
  'ck2-de-1',
  'ck2-de-2',
  'ck2-03',
  'ck2-04',
];

const GK2_FORBIDDEN_TEMPLATES = new Set([
  'm1_b3_col_3d_carry_borrow',
  't1_l3_add_sub_3digit',
  't1_l2_round_tens_1000',
  'm1_b3_diff_from_4_digits',
  'm3_b3_three_day_word_sum',
  'm2_b3_number_pyramid_add',
  'm2_b4_number_pyramid_sub',
]);

function checkTermScope(q, examTerm, errors) {
  const allowedTerms = ALLOWED_TERMS_BY_EXAM[examTerm] || [];
  if (q.termTag && !allowedTerms.includes(q.termTag)) {
    errors.push(`[${examTerm}] ${q.id}: termTag="${q.termTag}" vượt phạm vi kỳ`);
  }

  const promptText = String(q.prompt || '');

  // Không bao giờ dùng bảng chia 6 ở lớp 2 KNTT (yêu cầu khoảng trắng trước ":" để không nhầm "10: 6")
  if (/(?:\d\s+:\s+6\b|÷\s*6\b|chia cho 6\b)/i.test(promptText)) {
    errors.push(`[${examTerm}] ${q.id}: chứa phép chia 6 vượt chuẩn KNTT ("${promptText}")`);
  }

  // Giữa HK1 & Cuối HK1 không có phép nhân/chia
  const hasMulDiv = /[×]|(?:\d\s+:\s+\d)/.test(promptText);
  if ((examTerm === 'gk1' || examTerm === 'ck1') && hasMulDiv) {
    errors.push(`[${examTerm}] ${q.id}: chứa phép nhân/chia trong prompt "${promptText}"`);
  }

  // Kiểm tra phạm vi số theo chuẩn KNTT:
  // - gk1, ck1: mọi số <= 100
  // - gk2: đọc/viết/so sánh/đổi đơn vị cho phép <= 1000, NHƯNG TUYỆT ĐỐI KHÔNG đặt tính 3 chữ số!
  // - ck2: toàn bộ phạm vi <= 1000
  const nums = (promptText.match(/\d+/g) || []).map(Number);
  const over1000 = nums.filter((n) => n > 1000);
  if (over1000.length > 0) {
    errors.push(`[${examTerm}] ${q.id}: có số > 1000 (${over1000.join(',')}) trong "${promptText}"`);
  }

  if (examTerm === 'gk1' || examTerm === 'ck1') {
    const over100 = nums.filter((n) => n > 100);
    if (over100.length > 0) {
      errors.push(`[${examTerm}] ${q.id}: có số > 100 (${over100.join(',')}) trong "${promptText}"`);
    }
    if ((q.kind === 'numpad' || q.kind === 'column-math') && Number(q.answer) > 100) {
      errors.push(`[${examTerm}] ${q.id}: đáp án ${q.answer} > 100`);
    }
  }

  if (examTerm === 'gk2') {
    if (q.kind === 'column-math') {
      const a = Number(q.columnProblem?.a ?? 0);
      const b = Number(q.columnProblem?.b ?? 0);
      if (a >= 100 || b >= 100 || Number(q.answer) > 100) {
        errors.push(`[gk2] ${q.id}: vi phạm cấm đặt tính 3 chữ số (${a} ${q.columnProblem?.op} ${b} = ${q.answer})`);
      }
    }
    if (q.templateId && GK2_FORBIDDEN_TEMPLATES.has(q.templateId)) {
      errors.push(`[gk2] ${q.id}: templateId="${q.templateId}" thuộc phần tính 3 chữ số Cuối HK2`);
    }
  }

  // Kiểm tra Q5 Giữa HK1 không có nhớ / không mượn & không đồng hồ/lịch ở toàn bộ đề Giữa HK1
  if (examTerm === 'gk1') {
    if (/(đồng hồ|\bgiờ\b|\btuần\b|\btháng\b)/i.test(promptText)) {
      errors.push(`[gk1] ${q.id}: chứa kiến thức đồng hồ/lịch vượt phạm vi Giữa HK1 ("${promptText}")`);
    }
    if (q.kind === 'column-math') {
      const a = Number(q.columnProblem?.a ?? 0);
      const b = Number(q.columnProblem?.b ?? 0);
      const op = q.columnProblem?.op || '+';
      const hasCarry = op === '+' ? (a % 10) + (b % 10) >= 10 : (a % 10) < (b % 10);
      if (q.columnProblem?.carry || hasCarry) {
        errors.push(`[gk1] ${q.id}: Q5 đặt tính Giữa HK1 không được có nhớ/mượn (${a} ${op} ${b})`);
      }
    }
  }
}

function validateSingleExam(exam, { isCurated = false } = {}) {
  const errors = [];
  const qs = exam.questions || [];
  if (qs.length !== 10) {
    errors.push(`${exam.id}: có ${qs.length} câu (yêu cầu đúng 10)`);
  }

  const totalPoints = Math.round(qs.reduce((s, q) => s + Number(q.points || 0), 0) * 100) / 100;
  if (totalPoints !== 10) {
    errors.push(`${exam.id}: tổng điểm = ${totalPoints} (yêu cầu đúng 10.0)`);
  }

  const seenPrompts = new Set();
  const seenSigs = new Set();

  qs.forEach((q, idx) => {
    const normPrompt = String(q.prompt || '').trim().toLowerCase();
    if (seenPrompts.has(normPrompt)) {
      errors.push(`${exam.id} Câu ${idx + 1}: trùng đề trong cùng bài thi`);
    }
    seenPrompts.add(normPrompt);

    if (q.signature) {
      if (seenSigs.has(q.signature)) {
        errors.push(`${exam.id} Câu ${idx + 1}: trùng signature (${q.signature}) trong cùng bài thi`);
      }
      seenSigs.add(q.signature);
    }

    if (isCurated && practicePrompts.has(normPrompt)) {
      errors.push(`${exam.id} Câu ${idx + 1}: trùng lặp đề với 52 câu luyện tập`);
    }

    const v = verifyMathQuestion(q);
    if (v.checked && !v.isCorrect) {
      errors.push(`${exam.id} Câu ${idx + 1}: verifyMathQuestion báo sai (${q.prompt} | ans=${q.answer})`);
    }

    if (q.kind === 'mcq') {
      const uniqueOpts = new Set(q.options || []);
      if (uniqueOpts.size < 3 || !uniqueOpts.has(q.answer)) {
        errors.push(`${exam.id} Câu ${idx + 1}: MCQ options không hợp lệ (${JSON.stringify(q.options)} vs ${q.answer})`);
      }
    }

    if (idx === 4 && q.kind !== 'column-math') {
      errors.push(`${exam.id} Câu 5 phải là column-math`);
    }
    if (idx === 7) {
      if (q.kind !== 'two-step' || !Array.isArray(q.steps) || q.steps.length !== 2) {
        errors.push(`${exam.id} Câu 8 phải là two-step đủ 2 bước`);
      } else {
        const sSum = (q.steps[0].points ?? 1) + (q.steps[1].points ?? 1);
        if (sSum !== 2) errors.push(`${exam.id} Câu 8 tổng điểm 2 bước = ${sSum} != 2.0`);
        for (const st of q.steps) {
          if (st.mathCheck) {
            const sv = verifyMathQuestion({ mathCheck: st.mathCheck, answer: st.answer });
            if (sv.checked && !sv.isCorrect) {
              errors.push(`${exam.id} Câu 8 bước "${st.label}" sai mathCheck (${st.answer})`);
            }
          }
        }
      }
    }

    checkTermScope(q, exam.term, errors);
  });

  return errors;
}

// 1. Kiểm thử 16 Đề Tuyển Chọn (4 đề/kỳ × 4 kỳ = 160 câu)
const curatedErrors = [];
const curatedExams = examsPack.exams || [];
if (curatedExams.length !== 16) {
  curatedErrors.push(`Số Đề Tuyển Chọn = ${curatedExams.length} (yêu cầu đúng 16)`);
}
const curatedIds = new Set(curatedExams.map((e) => e.id));
for (const reqId of EXPECTED_CURATED_IDS) {
  if (!curatedIds.has(reqId)) {
    curatedErrors.push(`Thiếu Đề Tuyển Chọn bắt buộc: ${reqId}`);
  }
}
curatedExams.forEach((ex) => {
  curatedErrors.push(...validateSingleExam(ex, { isCurated: true }));
});

// Kiểm chứng riêng tháp số & tổ hợp ở ck2-04 và đếm khối ở ck2-03
const ck204 = curatedExams.find((e) => e.id === 'ck2-04');
if (ck204) {
  const q9 = ck204.questions[8];
  const [r0, r1, r2, r3] = q9.visual.rows;
  const aVal = r3[2] + r3[3]; // 54 + 48 = 102
  const bVal = r1[0] + r1[1]; // 140 + 186 = 326
  if (r3[0] + r3[1] !== r2[0] || r3[1] + r3[2] !== r2[1] || r2[0] + r2[1] !== r1[0] || r2[1] + aVal !== r1[1] || r0[0] !== 'B' || aVal + bVal !== Number(q9.answer)) {
    curatedErrors.push(`ck2-04 Câu 9 tháp số không khớp số học (A=${aVal}, B=${bVal}, ans=${q9.answer})`);
  }
}

// 2. Sinh thử 20 đề ngẫu nhiên (5 đề mỗi kỳ)
const dynamicErrors = [];
let recentSigs = [];
let dynamicCount = 0;

for (const termObj of EXAM_TERMS) {
  for (let i = 0; i < 5; i++) {
    const dyn = generateDynamicExam({ term: termObj.id, recentSignatures: recentSigs });
    dynamicCount += 1;
    dynamicErrors.push(...validateSingleExam(dyn, { isCurated: false }));
    recentSigs = [...recentSigs, ...(dyn.generatedSignatures || [])].slice(-100);
  }
}

// 3. Kiểm thử chấm thành phần Câu 8 + missedCarryMark Câu 5 (bao gồm 1000 - 209 ở ck2-04) + lời nhận xét tự nhiên
const gradingErrors = [];
const sampleExam = curatedExams.find((e) => e.id === 'ck1-de-1');
const partialAnswers = {};
sampleExam.questions.forEach((q, idx) => {
  if (idx === 4) {
    partialAnswers[q.id] = { value: q.answer, carryMarked: false, missedCarryMark: true };
  } else if (idx === 7) {
    partialAnswers[q.id] = { step1: q.steps[0].answer, step2: '999' };
  } else if (idx === 9) {
    partialAnswers[q.id] = '99';
  } else {
    partialAnswers[q.id] = q.answer;
  }
});
const gr = gradeExam(sampleExam, partialAnswers);
if (gr.score !== 8 || gr.partialCount !== 1 || !gr.missedCarryOnQ5) {
  gradingErrors.push(
    `Sai chấm thành phần/missedCarry: score=${gr.score} (expected 8), partial=${gr.partialCount}, missedCarry=${gr.missedCarryOnQ5}`
  );
}

// Kiểm tra chấm điểm toàn bộ ck2-04 (đúng hết 10 câu => 10.0đ, Q5 = 1000 - 209 = 791)
if (ck204) {
  const fullAns = {};
  ck204.questions.forEach((q) => {
    if (q.kind === 'column-math') fullAns[q.id] = { value: '791', carryMarked: true, missedCarryMark: false };
    else if (q.kind === 'two-step') fullAns[q.id] = { step1: '335', step2: '756' };
    else fullAns[q.id] = q.answer;
  });
  const grCk204 = gradeExam(ck204, fullAns);
  if (grCk204.score !== 10 || grCk204.correctCount !== 10) {
    gradingErrors.push(`Sai chấm điểm ck2-04: score=${grCk204.score}, correct=${grCk204.correctCount}`);
  }
}

// Kiểm tra 50 mẫu lời nhận xét across 5 score bands: 0 cụm AI sáo rỗng
const feedbackErrors = [];
const sampleFeedbacks = [];
const testScores = [10, 9.25, 8, 7, 5.25];
for (let round = 0; round < 10; round++) {
  for (const sc of testScores) {
    const fakeDetails = sampleExam.questions.map((q, idx) => ({
      index: idx,
      part: q.part,
      topic: q.topic,
      question: q,
      status: sc === 10 ? 'correct' : idx === 7 && sc === 8 ? 'partial' : idx >= 8 && sc < 9 ? 'wrong' : 'correct',
      isBlank: false,
      missedCarryMark: idx === 4 && sc === 9.25,
      stepResults: idx === 7 ? [{ correct: true }, { correct: sc === 10 }] : undefined,
    }));
    const text = buildNaturalExamFeedback({
      childName: 'Na',
      gradeResult: { score: sc, details: fakeDetails },
    });
    const low = text.toLowerCase();
    for (const banned of BANNED_CLICHES) {
      if (low.includes(banned)) {
        feedbackErrors.push(`Phát hiện cụm AI cấm "${banned}" trong: ${text}`);
      }
    }
    if (text.includes('Nhớ 1 / Mượn 1')) {
      feedbackErrors.push(`Vẫn còn viết gộp "Nhớ 1 / Mượn 1" trong: ${text}`);
    }
    if (round === 0 && (sc === 10 || sc === 9.25 || sc === 8 || sc === 7)) {
      sampleFeedbacks.push({ score: sc, text });
    }
  }
}

// Kiểm tra riêng tách biệt phép cộng ("Nhớ 1") vs phép trừ ("Mượn 1") ở Câu 5
const subExam = curatedExams.find((e) => e.id === 'ck2-04'); // Q5: 1000 - 209
const addFb = buildNaturalExamFeedback({
  childName: 'Na',
  gradeResult: {
    score: 9.25,
    details: sampleExam.questions.map((q, idx) => ({
      index: idx,
      part: q.part,
      topic: q.topic,
      question: q,
      status: idx === 0 ? 'wrong' : 'correct',
      missedCarryMark: idx === 4,
    })),
  },
});
const subFb = buildNaturalExamFeedback({
  childName: 'Na',
  gradeResult: {
    score: 9.25,
    details: subExam.questions.map((q, idx) => ({
      index: idx,
      part: q.part,
      topic: q.topic,
      question: q,
      status: idx === 0 ? 'wrong' : 'correct',
      missedCarryMark: idx === 4,
    })),
  },
});
if (!addFb.includes('Nhớ 1') || addFb.includes('Mượn 1')) {
  feedbackErrors.push(`Phép cộng Q5 phải nhắc riêng "Nhớ 1": ${addFb}`);
}
if (!subFb.includes('Mượn 1') || subFb.includes('Nhớ 1')) {
  feedbackErrors.push(`Phép trừ Q5 (1000 - 209) phải nhắc riêng "Mượn 1": ${subFb}`);
}

console.log('=== KẾT QUẢ KIỂM THỬ PHÒNG THI THỬ (16 ĐỀ TUYỂN CHỌN + 20 ĐỀ SINH THỬ) ===');
console.log(`Đề Tuyển Chọn kiểm tra    : ${curatedExams.length} đề (${curatedExams.reduce((s, e) => s + e.questions.length, 0)} câu)`);
console.log(`Lỗi Đề Tuyển Chọn         : ${curatedErrors.length}`);
console.log(`Đề ngẫu nhiên sinh thử    : ${dynamicCount} đề (5 đề × 4 kỳ = ${dynamicCount * 10} câu)`);
console.log(`Lỗi Đề ngẫu nhiên         : ${dynamicErrors.length}`);
console.log(`Lỗi chấm thành phần/Q5    : ${gradingErrors.length}`);
console.log(`Lỗi văn phong AI sáo rỗng : ${feedbackErrors.length}`);
console.log('\n--- VÍ DỤ LỜI NHẬN XÉT TỰ NHIÊN THỰC TẾ ---');
sampleFeedbacks.forEach((s) => {
  console.log(`[${s.score}/10đ]: ${s.text}`);
});

const allErrs = [...curatedErrors, ...dynamicErrors, ...gradingErrors, ...feedbackErrors];
if (allErrs.length > 0) {
  console.error('\nCHI TIẾT LỖI:', allErrs.slice(0, 15));
  process.exit(1);
}

console.log('\nPASS 100% — Toàn bộ 16 Đề Tuyển Chọn (160 câu) + 20 đề sinh thử (200 câu) đạt chuẩn KNTT!');
