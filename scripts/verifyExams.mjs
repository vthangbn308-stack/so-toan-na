/**
 * Script kiểm thử toàn diện Phòng Thi Thử Pha 3:
 * 1. Toàn bộ 8 Đề Tuyển Chọn (80 câu): đúng 10 câu/đề, tổng điểm = 10.0, 0 sai đáp án,
 *    0 trùng với 52 câu luyện tập, 0 vượt phạm vi học kỳ.
 * 2. Sinh thử 20 đề ngẫu nhiên (5 đề mỗi kỳ): đúng 10 câu/đề, tổng = 10.0,
 *    đúng ranh giới kiến thức kỳ đó, 0 trùng câu trong cùng đề.
 * 3. Kiểm tra chấm thành phần Câu 8 (1.0/2.0đ), cờ missedCarryMark Câu 5,
 *    và kiểm duyệt lời nhận xét tự nhiên (0 cụm văn phong AI sáo rỗng).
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

function checkTermScope(q, examTerm, errors) {
  const allowedTerms = ALLOWED_TERMS_BY_EXAM[examTerm] || [];
  if (q.termTag && !allowedTerms.includes(q.termTag)) {
    errors.push(`[${examTerm}] ${q.id}: termTag="${q.termTag}" vượt phạm vi kỳ`);
  }

  // Kiểm tra nội dung câu chữ & con số không vi phạm ranh giới kỳ
  // Phép chia trong đề luôn có khoảng trắng trước dấu ":" (vd "18 : 2"), tránh nhầm dấu hai chấm câu "10: 9"
  const promptText = String(q.prompt || '');
  const hasMulDiv = /[×]|(?:\d\s+:\s+\d)/.test(promptText);
  if ((examTerm === 'gk1' || examTerm === 'ck1') && hasMulDiv) {
    errors.push(`[${examTerm}] ${q.id}: chứa phép nhân/chia trong prompt "${promptText}"`);
  }

  // Kiểm tra số vượt > 100 ở gk1, ck1, gk2 (bỏ qua tên năm/ngày không có)
  if (examTerm !== 'ck2') {
    const nums = (promptText.match(/\d+/g) || []).map(Number);
    const over100 = nums.filter((n) => n > 100);
    if (over100.length > 0) {
      errors.push(`[${examTerm}] ${q.id}: có số > 100 (${over100.join(',')}) trong "${promptText}"`);
    }
    if (q.kind === 'numpad' || q.kind === 'column-math') {
      if (Number(q.answer) > 100) {
        errors.push(`[${examTerm}] ${q.id}: đáp án ${q.answer} > 100`);
      }
    }
  }

  // Kiểm tra Q5 Giữa HK1 không có nhớ
  if (examTerm === 'gk1' && q.kind === 'column-math' && q.columnProblem?.carry) {
    errors.push(`[gk1] ${q.id}: Q5 đặt tính Giữa HK1 không được có nhớ`);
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
      }
    }

    checkTermScope(q, exam.term, errors);
  });

  return errors;
}

// 1. Kiểm thử 8 Đề Tuyển Chọn (80 câu)
const curatedErrors = [];
const curatedExams = examsPack.exams || [];
if (curatedExams.length !== 8) {
  curatedErrors.push(`Số Đề Tuyển Chọn = ${curatedExams.length} (yêu cầu đúng 8)`);
}
curatedExams.forEach((ex) => {
  curatedErrors.push(...validateSingleExam(ex, { isCurated: true }));
});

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

// 3. Kiểm thử chấm thành phần Câu 8 (đúng B1, sai B2 -> 1.0/2.0đ) + missedCarryMark Câu 5 + lời nhận xét tự nhiên
const gradingErrors = [];
const sampleExam = curatedExams.find((e) => e.id === 'ck1-de-1');
const partialAnswers = {};
sampleExam.questions.forEach((q, idx) => {
  if (idx === 4) {
    // Câu 5: đúng đáp án nhưng cố tình quên bấm Nhớ 1
    partialAnswers[q.id] = { value: q.answer, carryMarked: false, missedCarryMark: true };
  } else if (idx === 7) {
    // Câu 8: đúng Bước 1, sai Bước 2
    partialAnswers[q.id] = { step1: q.steps[0].answer, step2: '999' };
  } else if (idx === 9) {
    // Câu 10: sai
    partialAnswers[q.id] = '99';
  } else {
    partialAnswers[q.id] = q.answer;
  }
});
const gr = gradeExam(sampleExam, partialAnswers);
// Kỳ vọng: mất 1.0đ ở B2 Câu 8 + 1.0đ ở Câu 10 => 8.0 điểm!
if (gr.score !== 8 || gr.partialCount !== 1 || !gr.missedCarryOnQ5) {
  gradingErrors.push(
    `Sai chấm thành phần/missedCarry: score=${gr.score} (expected 8), partial=${gr.partialCount}, missedCarry=${gr.missedCarryOnQ5}`
  );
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
const subExam = curatedExams.find((e) => e.id === 'ck1-de-2'); // Q5: 83 - 47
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
  feedbackErrors.push(`Phép trừ Q5 phải nhắc riêng "Mượn 1": ${subFb}`);
}

console.log('=== KẾT QUẢ KIỂM THỬ PHÒNG THI THỬ PHA 3 ===');
console.log(`Đề Tuyển Chọn kiểm tra    : ${curatedExams.length} đề (${curatedExams.reduce((s, e) => s + e.questions.length, 0)} câu)`);
console.log(`Lỗi Đề Tuyển Chọn         : ${curatedErrors.length}`);
console.log(`Đề ngẫu nhiên sinh thử    : ${dynamicCount} đề (5 đề × 4 kỳ = ${dynamicCount * 10} câu)`);
console.log(`Lỗi Đề ngẫu nhiên         : ${dynamicErrors.length}`);
console.log(`Lỗi chấm thành phần/Q5    : ${gradingErrors.length}`);
console.log(`Lỗi văn phong AI sáo rỗng : ${feedbackErrors.length}`);
console.log('\n--- 3+ VÍ DỤ LỜI NHẬN XÉT TỰ NHIÊN THỰC TẾ ---');
sampleFeedbacks.forEach((s) => {
  console.log(`[${s.score}/10đ]: ${s.text}`);
});

const allErrs = [...curatedErrors, ...dynamicErrors, ...gradingErrors, ...feedbackErrors];
if (allErrs.length > 0) {
  console.error('\nCHI TIẾT LỖI:', allErrs.slice(0, 15));
  process.exit(1);
}

console.log('\nPASS 100% — Toàn bộ 8 Đề Tuyển Chọn (80 câu) + 20 đề sinh thử (200 câu) đạt chuẩn!');
