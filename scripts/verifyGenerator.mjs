/**
 * Script kiểm thử độc lập Engine sinh đề (1.000 câu qua đủ 4 mạch × 4 bậc — 99 templateId):
 * - Kiểm chứng toán học độc lập toàn bộ template cũ & 36 template mới (GK2 & CK2):
 *   + Tính duy nhất của tích 3 chữ số P (`m1_b4_max_min_digit_product`)
 *   + Nghiệm max/min 2 chữ số theo P & D (`m2_b4_two_digit_prod_diff`)
 *   + Tổ hợp duy nhất 3 bao thóc <= cap (`m3_b4_weight_cap_leftover`)
 *   + Tháp số cộng & trừ úp ngược (`m2_b3_number_pyramid_add`, `m2_b4_number_pyramid_sub`)
 *   + Bốc không nhìn chắc chắn `m - a` (`m4_b4_guaranteed_other_color`)
 *   + Số lẻ/chẵn từ 3 thẻ số (`m1_b4_odd_even_from_3_cards`)
 *   + Đọc số chuẩn lớp 2 (`m1_b2_read_number_rules`), khối 3D, tứ giác ghép, cân 2 đĩa...
 * - Kiểm tra 0 số âm / 0 vượt 1000 / 0 bảng chia 6 / độ phủ templateId / tỉ lệ trùng cửa sổ 50 câu.
 */

import {
  TEMPLATE_REGISTRY,
  generateMathProblem,
  verifyMathQuestion,
} from '../src/engines/problemGenerator.js';
import { readNumberVi } from '../src/engines/hk2Templates.js';
import {
  COLLINEAR_SEGMENT_ANSWERS,
  LINE_TYPE_LABELS,
  QUAD_VARIANT_ANSWERS,
  SOLID_SHAPE_NAMES,
  TRIANGLE_VARIANT_ANSWERS,
} from '../src/components/visuals/visualConstants.js';

const TRACKS = ['track-1', 'track-2', 'track-3', 'track-4'];
const LEVELS = [1, 2, 3, 4];
const TOTAL_TARGET = 1200;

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
  // 0. Không dùng bảng chia 6 (phép chia luôn có khoảng trắng trước ":", tránh nhầm dấu ":" cuối vế câu "10: 6")
  if (/(?:\d\s+:\s+6\b|÷\s*6\b|chia cho 6\b)/i.test(q.prompt || '')) {
    return `Chứa phép chia 6 vượt chuẩn KNTT lớp 2 (${q.templateId}: ${q.prompt})`;
  }

  // 0b. Kiểm tra MCQ hợp lệ
  if (q.kind === 'mcq') {
    const opts = q.options || [];
    const uniq = new Set(opts);
    if (uniq.size < 3 || uniq.size !== opts.length || !uniq.has(q.answer)) {
      return `MCQ options không hợp lệ (${q.templateId}: opts=${JSON.stringify(opts)} ans=${q.answer})`;
    }
  }

  // 1. Dùng verifyMathQuestion()
  const v = verifyMathQuestion(q);
  if (v.checked && !v.isCorrect) {
    return `verifyMathQuestion báo sai (${q.templateId}: ${q.prompt} | ans=${q.answer})`;
  }

  // 2. Kiểm tra độc lập các dạng Pha 2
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

  // 3. Kiểm tra độc lập 36 template mới (GK2 & CK2)
  if (q.templateId === 'm1_b2_read_number_rules') {
    const m = q.prompt.match(/Số (\d+)/);
    if (!m) return `read_number_rules không khớp regex: ${q.prompt}`;
    const n = Number(m[1]);
    const expected = readNumberVi(n);
    if (q.answer !== expected) {
      return `Sai đọc số ${n}: expected="${expected}", got="${q.answer}"`;
    }
  }

  if (q.templateId === 'm1_b4_odd_even_from_3_cards') {
    const m = q.prompt.match(/\[(\d)\],\s*\[(\d)\],\s*\[(\d)\]/);
    if (!m) return `odd_even_from_3_cards không trích được 3 thẻ: ${q.prompt}`;
    const cards = [Number(m[1]), Number(m[2]), Number(m[3])];
    const perms = [
      [cards[0], cards[1], cards[2]],
      [cards[0], cards[2], cards[1]],
      [cards[1], cards[0], cards[2]],
      [cards[1], cards[2], cards[0]],
      [cards[2], cards[0], cards[1]],
      [cards[2], cards[1], cards[0]],
    ]
      .filter((p) => p[0] !== 0)
      .map((p) => p[0] * 100 + p[1] * 10 + p[2]);
    const wantOdd = q.prompt.includes('SỐ LẺ');
    const wantMax = q.prompt.includes('LỚN NHẤT');
    const filtered = perms.filter((v) => (wantOdd ? v % 2 === 1 : v % 2 === 0));
    const expected = wantMax ? Math.max(...filtered) : Math.min(...filtered);
    if (Number(q.answer) !== expected) {
      return `Sai ghép số lẻ/chẵn 3 thẻ [${cards}]: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm2_b2_sum_to_mul_order') {
    const m = q.prompt.match(/tổng\s+([\d\s+]+)\s+thành/);
    if (m) {
      const terms = m[1].split('+').map((s) => Number(s.trim()));
      const expected = `${terms[0]} × ${terms.length}`;
      if (q.answer !== expected) {
        return `Sai thứ tự tổng->nhân: expected="${expected}", got="${q.answer}"`;
      }
    }
  }

  if (q.templateId === 'm2_b4_two_digit_prod_diff') {
    const m = q.prompt.match(/tích của hai chữ số bằng (\d+) và hiệu của hai chữ số bằng (\d+)/);
    if (!m) return `two_digit_prod_diff không khớp regex: ${q.prompt}`;
    const p = Number(m[1]);
    const d = Number(m[2]);
    const sols = [];
    for (let n = 10; n <= 99; n++) {
      const a = Math.floor(n / 10);
      const b = n % 10;
      if (a * b === p && Math.abs(a - b) === d) sols.push(n);
    }
    if (sols.length === 0) return `two_digit_prod_diff vô nghiệm P=${p}, D=${d}`;
    const wantMax = q.prompt.includes('SỐ LỚN NHẤT');
    const expected = wantMax ? Math.max(...sols) : Math.min(...sols);
    if (Number(q.answer) !== expected) {
      return `Sai two_digit_prod_diff P=${p}, D=${d}: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm1_b2_place_value_shuffled') {
    const mh = q.prompt.match(/(\d+)\s*trăm/);
    const mt = q.prompt.match(/(\d+)\s*chục/);
    const mo = q.prompt.match(/(\d+)\s*đơn vị/);
    if (!mh || !mt || !mo) return `place_value_shuffled thiếu hàng: ${q.prompt}`;
    const expected = Number(mh[1]) * 100 + Number(mt[1]) * 10 + Number(mo[1]);
    if (Number(q.answer) !== expected) {
      return `Sai place_value_shuffled: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm1_b3_diff_from_4_digits') {
    const m = q.prompt.match(/\[(\d)\],\s*\[(\d)\],\s*\[(\d)\],\s*\[(\d)\]/);
    if (!m) return `diff_from_4_digits không khớp 4 thẻ: ${q.prompt}`;
    const ds = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
    const nums = [];
    for (let i = 0; i < 4; i++) {
      if (ds[i] === 0) continue;
      for (let j = 0; j < 4; j++) {
        if (j === i) continue;
        for (let k = 0; k < 4; k++) {
          if (k === i || k === j) continue;
          nums.push(ds[i] * 100 + ds[j] * 10 + ds[k]);
        }
      }
    }
    const expected = Math.max(...nums) - Math.min(...nums);
    if (Number(q.answer) !== expected) {
      return `Sai hiệu 4 thẻ [${ds}]: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm1_b4_max_min_digit_product') {
    const m = q.prompt.match(/bằng (\d+)/);
    if (!m) return `max_min_digit_product không khớp P: ${q.prompt}`;
    const p = Number(m[1]);
    const matches = [];
    const digitSets = new Set();
    for (let n = 100; n <= 999; n++) {
      const d1 = Math.floor(n / 100);
      const d2 = Math.floor((n % 100) / 10);
      const d3 = n % 10;
      if (d1 !== d2 && d2 !== d3 && d1 !== d3 && d1 * d2 * d3 === p) {
        matches.push(n);
        digitSets.add([d1, d2, d3].sort((a, b) => a - b).join(','));
      }
    }
    if (digitSets.size !== 1) {
      return `Tích 3 chữ số P=${p} không duy nhất bộ chữ số (sets=${digitSets.size})`;
    }
    const wantMax = q.prompt.includes('SỐ LỚN NHẤT');
    const expected = wantMax ? Math.max(...matches) : Math.min(...matches);
    if (Number(q.answer) !== expected) {
      return `Sai max_min_digit_product P=${p}: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm2_b2_two_box_sum') {
    const m = q.prompt.match(/(\d+)\s*\+\s*A\s*=\s*(\d+)\s*và\s*(\d+)\s*-\s*B\s*=\s*(\d+)/);
    if (!m) return `two_box_sum không khớp: ${q.prompt}`;
    const valA = Number(m[2]) - Number(m[1]);
    const valB = Number(m[3]) - Number(m[4]);
    if (valA + valB !== Number(q.answer)) {
      return `Sai two_box_sum: expected=${valA + valB}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm2_b3_number_pyramid_add') {
    const rows = q.visual?.rows;
    if (!Array.isArray(rows) || rows.length !== 4) {
      return `Tháp cộng sai số tầng: ${JSON.stringify(rows)}`;
    }
    const [r0, r1, r2, r3] = rows;
    const c20 = r3[0] + r3[1];
    const c21 = r3[1] + r3[2];
    const c22 = r3[2] + r3[3];
    const c10 = c20 + c21;
    const c11 = c21 + c22;
    const c00 = c10 + c11;
    if (r2[0] !== c20 || r2[1] !== c21 || r1[0] !== c10 || r1[1] !== c11) {
      return `Tháp cộng lệch ô số học: ${JSON.stringify(rows)}`;
    }
    const expected = r2[2] === 'A' && r0[0] === 'B' ? c22 + c00 : c00;
    if (Number(q.answer) !== expected) {
      return `Sai đáp án tháp cộng: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm2_b4_number_pyramid_sub') {
    const rows = q.visual?.rows;
    if (!Array.isArray(rows) || rows.length !== 4) {
      return `Tháp trừ sai số tầng: ${JSON.stringify(rows)}`;
    }
    const [r0, r1, r2] = rows;
    const c10 = r0[0] - r0[1];
    const c11 = r0[1] - r0[2];
    const c12 = r0[2] - r0[3];
    const c20 = c10 - c11;
    const c21 = c11 - c12;
    const c30 = c20 - c21;
    if (
      c10 < 0 ||
      c11 < 0 ||
      c12 < 0 ||
      c20 < 0 ||
      c21 < 0 ||
      c30 < 0 ||
      r1[0] !== c10 ||
      r1[1] !== c11 ||
      r1[2] !== c12 ||
      r2[0] !== c20
    ) {
      return `Tháp trừ lệch số hoặc có số âm: ${JSON.stringify(rows)}`;
    }
    if (Number(q.answer) !== c30) {
      return `Sai đáp án tháp trừ: expected=${c30}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm2_b4_sum_shift') {
    const m = q.prompt.match(/số lớn (\d+).*số bé (\d+).*tổng mới bằng (\d+)/);
    if (m) {
      const expected = Number(m[3]) - Number(m[1]) + Number(m[2]);
      if (Number(q.answer) !== expected) {
        return `Sai sum_shift: expected=${expected}, got=${q.answer}`;
      }
    }
  }

  if (q.templateId === 'm3_b3_three_day_word_sum') {
    const nums = (q.prompt.match(/\d+/g) || []).map(Number);
    if (nums.length >= 3) {
      const d1 = nums[0];
      const d2 = d1 + nums[1];
      const d3 = d2 + nums[2];
      const total = d1 + d2 + d3;
      if (Number(q.answer) !== total) {
        return `Sai lời văn 3 ngày: expected=${total}, got=${q.answer}`;
      }
    }
  }

  if (q.templateId === 'm3_b4_weight_cap_leftover') {
    const wMatches = [...q.prompt.matchAll(/(\d+)\s*kg/g)].map((m) => Number(m[1]));
    if (wMatches.length < 5) {
      return `weight_cap_leftover thiếu cân nặng hoặc tải trọng: ${q.prompt}`;
    }
    const bags = wMatches.slice(0, 4);
    const cap = wMatches[4];
    const validLeftovers = [];
    for (let i = 0; i < 4; i++) {
      const sum3 = bags.reduce((s, v, idx) => (idx === i ? s : s + v), 0);
      if (sum3 <= cap) validLeftovers.push(bags[i]);
    }
    if (validLeftovers.length !== 1 || validLeftovers[0] !== Number(q.answer)) {
      return `Sai tổ hợp 4 bao thóc [${bags}] cap=${cap}: valid=[${validLeftovers}] ans=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b1_solid_count') {
    const counts = q.visual?.counts || {};
    const targetEntry = Object.entries(SOLID_SHAPE_NAMES).find(([, label]) =>
      q.prompt.toLowerCase().includes(label.toLowerCase())
    );
    if (!targetEntry) return `solid_count không xác định được khối mục tiêu: ${q.prompt}`;
    const expected = counts[targetEntry[0]];
    if (Number(q.answer) !== expected) {
      return `Sai đếm khối 3D ${targetEntry[0]}: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b2_solid_labeled_compare') {
    const items = q.visual?.labeledShapes || [];
    const askMax = q.prompt.includes('LỚN NHẤT');
    const best = items.reduce((b, c) => (askMax ? (c.value > b.value ? c : b) : c.value < b.value ? c : b));
    if (best.name !== q.answer) {
      return `Sai so sánh khối 3D: expected=${best.name}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b2_solid_pattern') {
    const seq = q.visual?.sequence || [];
    if (seq[seq.length - 1] !== '?') return `solid_pattern không kết thúc bằng ?`;
    // Tìm chu kỳ 3 hoặc 4
    let foundCycle = null;
    for (const len of [3, 4]) {
      let ok = true;
      for (let i = len; i < seq.length - 1; i++) {
        if (seq[i] !== seq[i % len]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        foundCycle = len;
        break;
      }
    }
    if (!foundCycle) return `solid_pattern không lặp chu kỳ 3/4: ${JSON.stringify(seq)}`;
    const expectedShape = seq[(seq.length - 1) % foundCycle];
    if (SOLID_SHAPE_NAMES[expectedShape] !== q.answer) {
      return `Sai đáp án solid_pattern: expected=${SOLID_SHAPE_NAMES[expectedShape]}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b2_compare_units_mul5') {
    const m = q.prompt.match(/(\d+)\s*dm\s*×\s*(\d+)\s*\.\.\.\s*(\d+)\s*cm\s*-\s*(\d+)\s*cm/);
    if (m) {
      const left = Number(m[1]) * Number(m[2]) * 10;
      const right = Number(m[3]) - Number(m[4]);
      const expected = left < right ? '<' : left > right ? '>' : '=';
      if (q.answer !== expected) {
        return `Sai compare_units_mul5: ${left} vs ${right}, expected=${expected}, got=${q.answer}`;
      }
    }
  }

  if (q.templateId === 'm4_b3_balance_both_sides') {
    const expected = (q.visual?.leftWeight || 0) - (q.visual?.rightWeight || 0);
    if (expected <= 0 || Number(q.answer) !== expected) {
      return `Sai cân 2 đĩa both-sides: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b4_guaranteed_other_color') {
    const m = q.prompt.match(/có (\d+) .+ và (\d+) .+?lấy ra ngẫu nhiên (\d+)/);
    if (!m) return `guaranteed_other_color không khớp: ${q.prompt}`;
    const a = Number(m[1]);
    const b = Number(m[2]);
    const draw = Number(m[3]);
    if (!(a < draw && draw <= a + b) || Number(q.answer) !== draw - a) {
      return `Sai bốc chắc chắn a=${a}, b=${b}, m=${draw}: expected=${draw - a}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b4_count_quad_variant') {
    const expected = QUAD_VARIANT_ANSWERS[q.visual?.variant];
    if (!expected || Number(q.answer) !== expected) {
      return `Sai đếm tứ giác variant=${q.visual?.variant}: expected=${expected}, got=${q.answer}`;
    }
  }

  // 4. Kiểm tra độc lập 29 template mới HK1 (gk1 & ck1)
  if (q.termTag === 'gk1') {
    if (/(đồng hồ|\bgiờ\b|\btuần\b|\btháng\b)/i.test(q.prompt || '')) {
      return `[gk1] Chứa kiến thức đồng hồ/lịch vượt phạm vi Giữa HK1 (${q.templateId}: ${q.prompt})`;
    }
    if (q.columnMeta) {
      const { a, b, op, carry } = q.columnMeta;
      const hasCarry = op === '+' ? (a % 10) + (b % 10) >= 10 : (a % 10) < (b % 10);
      if (carry || (a >= 10 && b >= 10 && hasCarry)) {
        return `[gk1] Chứa cộng/trừ 2 chữ số có nhớ/mượn (${q.templateId}: ${a} ${op} ${b})`;
      }
    }
  }

  if (q.templateId === 'm1_b2_read_2d_lam_mot') {
    const m = q.prompt.match(/Số (\d+)/);
    if (!m || readNumberVi(Number(m[1])) !== q.answer) {
      return `Sai đọc số 2 chữ số (${q.prompt} -> ${q.answer})`;
    }
  }

  if (q.templateId === 'm2_b2_arrow_chain_gk1' || q.templateId === 'm2_b2_arrow_chain_ck1') {
    let cur = Number(q.visual?.start);
    for (const st of q.visual?.steps || []) {
      const sign = st.op[0];
      const delta = Number(st.op.slice(1));
      if (q.templateId === 'm2_b2_arrow_chain_gk1' && cur >= 10 && delta >= 10) {
        const hasCarry = sign === '+' ? (cur % 10) + (delta % 10) >= 10 : (cur % 10) < (delta % 10);
        if (hasCarry) return `[gk1] Chuỗi mũi tên có nhớ/mượn ở bước ${cur} ${st.op}`;
      }
      cur = sign === '+' ? cur + delta : cur - delta;
      if (cur < 0 || cur > 100) return `Chuỗi mũi tên vượt [0..100]: cur=${cur}`;
    }
    if (cur !== Number(q.answer)) {
      return `Sai chuỗi mũi tên: expected=${cur}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm1_b3_diff_2d_from_3_digits_zero') {
    const m = q.prompt.match(/\[(\d)\],\s*\[(\d)\],\s*\[(\d)\]/);
    if (!m) return `diff_2d_from_3_digits_zero thiếu 3 thẻ: ${q.prompt}`;
    const ds = [Number(m[1]), Number(m[2]), Number(m[3])];
    const nums = [];
    for (let i = 0; i < 3; i++) {
      if (ds[i] === 0) continue;
      for (let j = 0; j < 3; j++) {
        if (i !== j) nums.push(ds[i] * 10 + ds[j]);
      }
    }
    const expected = Math.max(...nums) - Math.min(...nums);
    if (Number(q.answer) !== expected) {
      return `Sai hiệu 2 chữ số từ [${ds}]: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm1_b4_round_tens_range') {
    const m = q.prompt.match(/(\d+)\s*<\s*\?\s*\+\s*(\d+)\s*<\s*(\d+)/);
    if (!m) return `round_tens_range không khớp regex: ${q.prompt}`;
    const low = Number(m[1]);
    const a = Number(m[2]);
    const high = Number(m[3]);
    const sols = [];
    for (let t = 10; t <= 90; t += 10) {
      if (t + a > low && t + a < high) sols.push(t);
    }
    const wantMax = q.prompt.includes('LỚN NHẤT');
    const expected = wantMax ? Math.max(...sols) : Math.min(...sols);
    if (sols.length === 0 || Number(q.answer) !== expected) {
      return `Sai round_tens_range (${low} < ?+${a} < ${high}): sols=[${sols}] ans=${q.answer}`;
    }
  }

  if (q.templateId === 'm2_b3_reverse_two_ops_100') {
    const mAdd = q.prompt.match(/cộng với (\d+) rồi trừ đi (\d+) thì được (\d+)/);
    const mSub = q.prompt.match(/trừ đi (\d+) rồi cộng thêm (\d+) thì được (\d+)/);
    const x = Number(q.answer);
    if (mAdd) {
      const mid = x + Number(mAdd[1]);
      if (mid > 100 || mid - Number(mAdd[2]) !== Number(mAdd[3])) {
        return `Sai đi ngược (+ rồi -): x=${x}, prompt=${q.prompt}`;
      }
    } else if (mSub) {
      const mid = x - Number(mSub[1]);
      if (mid < 0 || mid + Number(mSub[2]) !== Number(mSub[3])) {
        return `Sai đi ngược (- rồi +): x=${x}, prompt=${q.prompt}`;
      }
    }
  }

  if (q.templateId === 'm2_b4_diff_change_trap') {
    const m = q.prompt.match(/Hiệu của hai số là (\d+).*?(TĂNG số trừ|GIẢM số trừ|bớt ở số bị trừ)[^\d]+(\d+)/);
    if (m) {
      const d = Number(m[1]);
      const kind = m[2];
      const k = Number(m[3]);
      const expected = kind === 'GIẢM số trừ' ? d + k : d - k;
      if (Number(q.answer) !== expected) {
        return `Sai biến đổi hiệu (${kind} ${k} từ ${d}): expected=${expected}, got=${q.answer}`;
      }
    }
  }

  if (q.templateId === 'm3_b4_give_to_equal_diff') {
    const m = q.prompt.match(/đúng (\d+)/);
    if (m && Number(q.answer) !== Number(m[1]) * 2) {
      return `Sai cho nhau bằng nhau k=${m[1]}: got=${q.answer}`;
    }
    if (/×/.test(`${q.prompt} ${q.explanation}`)) {
      return `m3_b4_give_to_equal_diff (ck1) không được dùng dấu nhân ×`;
    }
  }

  if (q.templateId === 'm3_b4_saw_wood_time_add') {
    const m = q.prompt.match(/thành (\d+) đoạn/);
    if (m && Number(q.answer) !== (Number(m[1]) - 1) * 5) {
      return `Sai cưa gỗ n=${m[1]}: expected=${(Number(m[1]) - 1) * 5}, got=${q.answer}`;
    }
    if (/×/.test(`${q.prompt} ${(q.hints || []).join(' ')} ${q.explanation}`)) {
      return `m3_b4_saw_wood_time_add (ck1) không được dùng dấu nhân ×`;
    }
  }

  if (q.templateId === 'm4_b4_lineup_both_ranks') {
    const m = q.prompt.match(/thứ (\d+) tính từ đầu hàng và đứng thứ (\d+) tính từ cuối hàng/);
    if (m && Number(q.answer) !== Number(m[1]) + Number(m[2]) - 1) {
      return `Sai xếp hàng 2 đầu (${m[1]}, ${m[2]}): got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b2_count_quad_strip_grid' || q.templateId === 'm4_b3_count_quad_left_diag') {
    const expected = QUAD_VARIANT_ANSWERS[q.visual?.variant];
    if (!expected || Number(q.answer) !== expected) {
      return `Sai đếm tứ giác/HCN variant=${q.visual?.variant}: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b3_count_tri_interior') {
    const expected = TRIANGLE_VARIANT_ANSWERS[q.visual?.variant];
    if (!expected || Number(q.answer) !== expected) {
      return `Sai đếm tam giác interior-median: expected=${expected}, got=${q.answer}`;
    }
  }

  if (q.templateId === 'm4_b2_collinear_and_line_types') {
    if (q.visual?.mode === 'segments') {
      const expected = String(COLLINEAR_SEGMENT_ANSWERS[(q.visual.points || []).length]);
      if (q.answer !== expected) return `Sai đếm đoạn thẳng: expected=${expected}, got=${q.answer}`;
    } else if (q.visual?.mode === 'three-collinear') {
      const expected = (q.visual.collinear || []).join(', ');
      if (q.answer !== expected) return `Sai 3 điểm thẳng hàng: expected=${expected}, got=${q.answer}`;
    } else if (q.visual?.mode === 'line-type') {
      const expected = LINE_TYPE_LABELS[q.visual.lineType];
      if (q.answer !== expected) return `Sai loại đường: expected=${expected}, got=${q.answer}`;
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

console.log(`=== KẾT QUẢ KIỂM THỬ ENGINE SINH ĐỀ (${TOTAL_TARGET} CÂU — BAO GỒM HK1 & HK2) ===`);
console.log(`Tổng câu đã sinh            : ${totalGenerated}`);
console.log(`Tổng templateId khả dụng    : ${TEMPLATE_REGISTRY.length}`);
console.log(`Số templateId được kích hoạt: ${templateHits.size}/${TEMPLATE_REGISTRY.length}`);
console.log(`Lỗi đáp án toán học         : ${mathErrors.length}`);
console.log(`Lỗi phạm vi số [0..1000]    : ${rangeErrors.length}`);
console.log(`Lỗi nghiệm duy nhất ⭐      : ${maskedUniquenessErrors.length}`);
console.log(`Lỗi cấu trúc / sai mạch     : ${structureErrors.length}`);
console.log(`Lỗi thiếu termTag           : ${termMissingErrors.length}`);
console.log(
  `Trùng chữ ký trong cửa sổ 50 câu (tập lớn): ${slidingWindowDups}/${slidingWindowChecks} (${dupRate}%)`
);

const missingTemplates = TEMPLATE_REGISTRY.filter((t) => !templateHits.has(t.id)).map((t) => t.id);
if (missingTemplates.length > 0) {
  console.log(`Template chưa xuất hiện     : ${missingTemplates.join(', ')}`);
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

console.log(`PASS 100% — 0 lỗi trên ${TOTAL_TARGET} câu (${templateHits.size}/${TEMPLATE_REGISTRY.length} templateId)!`);
