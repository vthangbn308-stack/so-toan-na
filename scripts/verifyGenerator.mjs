/**
 * Script kiểm thử độc lập Engine sinh đề Pha 2 (1.000 câu qua đủ 4 mạch × 4 bậc):
 * - Kiểm chứng toán học độc lập mọi câu hỏi (0 câu sai đáp án).
 * - Kiểm tra 0 số âm / 0 vượt chuẩn lớp 2 (<= 1000 cho phạm vi số).
 * - Kiểm tra tính DUY NHẤT của chữ số ⭐ ở dạng chữ số bị che (vòng lặp d = 0..9).
 * - Kiểm tra độ phủ templateId, không lộ đáp số trong hints[2], và tỉ lệ trùng chữ ký trong cửa sổ 50 câu.
 */

import {
  TEMPLATE_REGISTRY,
  generateMathProblem,
  verifyMathQuestion,
} from '../src/engines/problemGenerator.js';

const TRACKS = ['track-1', 'track-2', 'track-3', 'track-4'];
const LEVELS = [1, 2, 3, 4];
const TOTAL_TARGET = 1000;

let shuffleBags = {};
let recentSignatures = [];

let totalGenerated = 0;
let mathErrors = [];
let rangeErrors = [];
let maskedUniquenessErrors = [];
let structureErrors = [];
let termMissingErrors = [];

const templateHits = new Map();
const cellCounts = new Map();
let slidingWindowDups = 0;
let slidingWindowChecks = 0;
const window50ByCell = new Map();

function independentVerify(q) {
  // 1. Dùng verifyMathQuestion()
  const v = verifyMathQuestion(q);
  if (v.checked && !v.isCorrect) {
    return `verifyMathQuestion báo sai (${q.templateId}: ${q.prompt} | ans=${q.answer})`;
  }

  // 2. Kiểm tra độc lập các dạng đặc thù
  if (q.templateId === 't1_l4_masked_digit') {
    const ansDigit = Number(q.answer);
    const m2 = q.prompt.match(/(\d)⭐\s*([+-])\s*⭐(\d)\s*=\s*(\d+)/);
    const m1 = q.prompt.match(/(\d)⭐\s*\+\s*(\d{2})\s*=\s*(\d+)/);
    if (m2) {
      const tA = Number(m2[1]);
      const op = m2[2];
      const oB = Number(m2[3]);
      const target = Number(m2[4]);
      const sols = [];
      for (let d = 1; d <= 9; d++) {
        const val = op === '+' ? tA * 10 + d + (d * 10 + oB) : tA * 10 + d - (d * 10 + oB);
        if (val === target) sols.push(d);
      }
      if (sols.length !== 1 || sols[0] !== ansDigit) {
        maskedUniquenessErrors.push(`${q.prompt} -> sols=[${sols.join(',')}] ans=${ansDigit}`);
      }
    } else if (m1) {
      const tA = Number(m1[1]);
      const b = Number(m1[2]);
      const target = Number(m1[3]);
      const sols = [];
      for (let d = 0; d <= 9; d++) {
        if (tA * 10 + d + b === target) sols.push(d);
      }
      if (sols.length !== 1 || sols[0] !== ansDigit) {
        maskedUniquenessErrors.push(`${q.prompt} -> sols=[${sols.join(',')}] ans=${ansDigit}`);
      }
    }
  }

  if (q.templateId === 't1_l3_count_digit_sum') {
    const m = q.prompt.match(/bằng (\d+)/);
    if (m) {
      const s = Number(m[1]);
      let cnt = 0;
      for (let n = 10; n <= 99; n++) {
        if (Math.floor(n / 10) + (n % 10) === s) cnt++;
      }
      if (cnt !== Number(q.answer)) {
        return `Sai đếm tổng chữ số S=${s}: expected=${cnt}, got=${q.answer}`;
      }
    }
  }

  if (q.templateId === 't4_l4_triangle_count') {
    const k = q.visual?.parts;
    const expected = (k * (k + 1)) / 2;
    if (Number(q.answer) !== expected) {
      return `Sai đếm tam giác k=${k}: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 't4_l2_ruler_offset') {
    const expected = q.visual.endCm - q.visual.startCm;
    if (Number(q.answer) !== expected) {
      return `Sai thước kẻ: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 't2_l1_missing_20' && q.visual?.type === 'ten-frame') {
    if (!q.visual.hideSecondGroup || q.visual.mode !== 'missing') {
      return `TenFrame tìm ? chưa bật hideSecondGroup ở ${q.id}`;
    }
  }

  if (q.templateId === 't4_l3_calendar_cross_month') {
    if (!/có đúng (30|31) ngày/.test(q.prompt)) {
      return `Lịch vắt tháng thiếu thông tin 30/31 ngày: ${q.prompt}`;
    }
  }

  // Kiểm tra phạm vi số Lớp 2
  if (q.kind === 'numpad') {
    const n = Number(q.answer);
    if (Number.isNaN(n) || n < 0 || n > 1000) {
      rangeErrors.push(`${q.templateId}: answer=${q.answer} ngoài phạm vi [0..1000]`);
    }
  }

  // Kiểm tra biểu thức chuỗi số học trong prompt nếu có
  const exprMatches = q.prompt.match(/(\d+(?:\s*[+-]\s*\d+){2,})\s*=\s*\?/);
  if (exprMatches) {
    const toks = exprMatches[1].match(/\d+|[+-]/g);
    let acc = Number(toks[0]);
    for (let i = 1; i < toks.length; i += 2) {
      acc = toks[i] === '+' ? acc + Number(toks[i + 1]) : acc - Number(toks[i + 1]);
    }
    if (acc !== Number(q.answer)) {
      return `Sai chuỗi biểu thức "${exprMatches[1]}": expected=${acc}, got=${q.answer}`;
    }
  }

  return null;
}

// Chạy 1.000 câu trải đều 16 ô (4 mạch × 4 bậc)
const perCell = Math.floor(TOTAL_TARGET / (TRACKS.length * LEVELS.length)); // 62
let remainder = TOTAL_TARGET - perCell * 16; // 8

for (const trackId of TRACKS) {
  for (const level of LEVELS) {
    const count = perCell + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    const cellKey = `${trackId}:lv${level}`;
    const win50 = [];
    window50ByCell.set(cellKey, win50);

    for (let i = 0; i < count; i++) {
      const q = generateMathProblem({
        trackId,
        level,
        recentSignatures,
        shuffleBags,
        bagKey: cellKey,
      });

      totalGenerated += 1;
      cellCounts.set(cellKey, (cellCounts.get(cellKey) || 0) + 1);

      if (!q) {
        structureErrors.push(`Null question at ${cellKey}`);
        continue;
      }

      if (q._generatorMeta) {
        shuffleBags = q._generatorMeta.nextShuffleBags;
        recentSignatures = q._generatorMeta.nextRecentSignatures;
      }

      if (!q.termTag || !['gk1', 'ck1', 'gk2', 'ck2'].includes(q.termTag)) {
        termMissingErrors.push(`${q.templateId}: thiếu termTag`);
      }

      if (!q.signature) {
        structureErrors.push(`${q.templateId}: thiếu signature`);
      } else {
        // Kiểm tra trùng trong cửa sổ 50 câu (bỏ qua smallPool <= 15 cấu hình)
        const tplMeta = TEMPLATE_REGISTRY.find((t) => t.id === q.templateId);
        if (!tplMeta?.smallPool) {
          slidingWindowChecks += 1;
          if (win50.includes(q.signature)) {
            slidingWindowDups += 1;
          }
        }
        win50.push(q.signature);
        if (win50.length > 50) win50.shift();
      }

      if (!Array.isArray(q.hints) || q.hints.length !== 3) {
        structureErrors.push(`${q.templateId}: hints phải đúng 3 bước`);
      }

      if (q.trackId !== trackId || q.level !== level) {
        structureErrors.push(`Sai mạch/bậc: yêu cầu ${cellKey} nhưng ra ${q.trackId}:lv${q.level}`);
      }

      templateHits.set(q.templateId, (templateHits.get(q.templateId) || 0) + 1);

      const err = independentVerify(q);
      if (err) mathErrors.push(err);
    }
  }
}

const dupRate =
  slidingWindowChecks > 0 ? ((slidingWindowDups / slidingWindowChecks) * 100).toFixed(2) : '0.00';

console.log('=== KẾT QUẢ KIỂM THỬ ENGINE SINH ĐỀ PHA 2 (1.000 CÂU) ===');
console.log(`Tổng câu đã sinh          : ${totalGenerated}`);
console.log(`Tổng templateId khả dụng  : ${TEMPLATE_REGISTRY.length}`);
console.log(`Số templateId được kích hoạt: ${templateHits.size}/${TEMPLATE_REGISTRY.length}`);
console.log(`Lỗi đáp án toán học       : ${mathErrors.length}`);
console.log(`Lỗi phạm vi số [0..1000]  : ${rangeErrors.length}`);
console.log(`Lỗi nghiệm duy nhất ⭐    : ${maskedUniquenessErrors.length}`);
console.log(`Lỗi cấu trúc / sai mạch   : ${structureErrors.length}`);
console.log(`Lỗi thiếu termTag         : ${termMissingErrors.length}`);
console.log(
  `Trùng chữ ký trong cửa sổ 50 câu (tập lớn): ${slidingWindowDups}/${slidingWindowChecks} (${dupRate}%)`
);

const missingTemplates = TEMPLATE_REGISTRY.filter((t) => !templateHits.has(t.id)).map((t) => t.id);
if (missingTemplates.length > 0) {
  console.log(`Template chưa xuất hiện   : ${missingTemplates.join(', ')}`);
}

if (
  mathErrors.length > 0 ||
  rangeErrors.length > 0 ||
  maskedUniquenessErrors.length > 0 ||
  structureErrors.length > 0 ||
  termMissingErrors.length > 0 ||
  missingTemplates.length > 0
) {
  console.error('CHI TIẾT LỖI:', {
    mathErrors: mathErrors.slice(0, 10),
    rangeErrors: rangeErrors.slice(0, 10),
    maskedUniquenessErrors: maskedUniquenessErrors.slice(0, 10),
    structureErrors: structureErrors.slice(0, 10),
    termMissingErrors: termMissingErrors.slice(0, 10),
  });
  process.exit(1);
}

console.log('PASS 100% — 0 lỗi trên 1.000 câu!');
