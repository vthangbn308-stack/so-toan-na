/**
 * Bộ sinh đề thi thử 4 kỳ chuẩn Thông tư 27 (Pha 3) + Hàm chấm thành phần + Validator JSON đề thi 10 câu.
 * - Mỗi đề đúng 10 câu — tổng đúng 10.0 điểm:
 *   + Phần I (Trắc nghiệm, Câu 1–4): 4 câu × 0.75đ = 3.0đ
 *   + Phần II (Tự luận tương tác, Câu 5–10):
 *       Câu 5 (1.0đ): Đặt tính dọc (`column-math`, dùng ColumnMathGame examMode)
 *       Câu 6 (1.0đ): Đo lường / Thước kẻ lệch vạch 0 / Đồng hồ / Đường gấp khúc / Lịch
 *       Câu 7 (1.0đ): Tìm `?` hoặc Tính nhanh ghép cặp
 *       Câu 8 (2.0đ): Lời văn 2 bước CHẤM THÀNH PHẦN (Bước 1 = 1.0đ, Bước 2 = 1.0đ)
 *       Câu 9 (1.0đ) & Câu 10 (1.0đ): 2 câu phân loại điểm 9–10 đúng phạm vi học kỳ
 */

import {
  ALLOWED_TERMS_BY_EXAM,
  canonicalSignature,
  generateByTemplateId,
  shuffleArray,
  verifyMathQuestion,
} from './problemGenerator.js';
import { TWO_STEP_CONTEXTS, pickItem } from './storyPools.js';

export const EXAM_TERMS = [
  {
    id: 'gk1',
    name: 'Giữa Học kỳ 1',
    shortName: 'Giữa HK1',
    scopeDesc:
      'Cộng/trừ qua 10 phạm vi 20, đặt tính không nhớ phạm vi 100, đọc số lăm/mốt, chuỗi mũi tên, dm–cm–kg–lít, đếm tam giác & lưới chữ nhật. Chưa có nhớ 2 chữ số, chưa đồng hồ/lịch.',
    badge: 'Không nhớ 100 · Không đồng hồ/nhân chia',
  },
  {
    id: 'ck1',
    name: 'Cuối Học kỳ 1',
    shortName: 'Cuối HK1',
    scopeDesc:
      'Cộng/trừ có nhớ phạm vi 100 (gồm 100 − xx), chuỗi mũi tên, giờ 24h, đồng hồ +1 giờ, lịch 1–2 tuần trước, 3 điểm thẳng hàng, đếm đoạn thẳng, đường gấp khúc 4 đoạn ABCDE, tứ giác, biến đổi hiệu.',
    badge: 'Có nhớ 100 · Chưa nhân/chia',
  },
  {
    id: 'gk2',
    name: 'Giữa Học kỳ 2',
    shortName: 'Giữa HK2',
    scopeDesc:
      'Bảng nhân/chia 2 & 5, tên thành phần, khối trụ/cầu/lập phương/hộp chữ nhật, đọc–viết–so sánh số đến 1000, đơn vị cm/dm/m/km (1000 m = 1 km). Chưa đặt tính 3 chữ số.',
    badge: 'Nhân/chia 2–5 · Số đến 1000 · Chưa đặt tính 3 chữ số',
  },
  {
    id: 'ck2',
    name: 'Cuối Học kỳ 2',
    shortName: 'Cuối HK2',
    scopeDesc:
      'Tổng hợp cả năm: đặt tính 3 chữ số có nhớ/mượn, 1000 − xxx, lời văn 3 ngày, thời gian qua 12h trưa, đếm tứ giác, xác suất, tháp số, cân 2 đĩa.',
    badge: 'Tổng hợp cả năm · Đặt tính phạm vi 1000',
  },
];

export const EXAM_TERM_MAP = Object.fromEntries(EXAM_TERMS.map((t) => [t.id, t]));

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function lowerFirst(str) {
  const s = String(str || '');
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : '';
}

function make4NumericOptions(ans, suffix = '') {
  const n = Number(ans);
  const fmt = (v) => (suffix ? `${v} ${suffix}` : String(v));
  const set = new Set([fmt(n)]);
  const offsets = shuffleArray([-10, -2, -1, 1, 2, 10, 3, -3, 5, -5]);
  for (const d of offsets) {
    if (set.size >= 4) break;
    if (n + d >= 0) set.add(fmt(n + d));
  }
  let bump = 4;
  while (set.size < 4) {
    set.add(fmt(n + bump));
    bump += 1;
  }
  return shuffleArray([...set]);
}

function convertNumpadToMcq(q) {
  if (!q) return null;
  if (q.kind === 'mcq' && Array.isArray(q.options) && q.options.length >= 3) {
    return q;
  }
  const suffix = q.unit || '';
  const numAns = Number(q.answer);
  const answerText = suffix ? `${numAns} ${suffix}` : String(q.answer);
  return {
    ...q,
    kind: 'mcq',
    options: make4NumericOptions(numAns, suffix),
    answer: answerText,
  };
}

/**
 * Sinh Câu 5 Đặt tính dọc (`column-math`) chuẩn phạm vi từng học kỳ.
 */
function buildExamQ5ColumnMath(term, usedSigs) {
  for (let i = 0; i < 25; i++) {
    let a, b, op, carry, prompt, explanation;
    if (term === 'gk1') {
      // Giữa HK1: 2 chữ số KHÔNG nhớ (trong phạm vi 100)
      op = Math.random() < 0.5 ? '+' : '-';
      carry = false;
      if (op === '+') {
        const o1 = randInt(1, 5);
        const o2 = randInt(1, 9 - o1);
        const t1 = randInt(2, 5);
        const t2 = randInt(1, 9 - t1);
        a = t1 * 10 + o1;
        b = t2 * 10 + o2;
      } else {
        const o2 = randInt(1, 5);
        const o1 = randInt(o2 + 1, 9);
        const t2 = randInt(1, 4);
        const t1 = randInt(t2 + 2, 9);
        a = t1 * 10 + o1;
        b = t2 * 10 + o2;
      }
      const ans = op === '+' ? a + b : a - b;
      const sig = canonicalSignature(`ex_q5_gk1_${op}`, [a, b], op === '+');
      if (usedSigs.has(sig)) continue;
      prompt = `Đặt tính rồi tính theo từng hàng: ${a} ${op} ${b} = ?`;
      explanation = `Đặt tính thẳng cột: ${a} ${op} ${b} = ${ans}.`;
      return {
        id: `ex-q5-${Date.now().toString(36)}-${randInt(10, 99)}`,
        subject: 'math',
        trackId: 'track-1',
        topic: op === '+' ? 'Đặt tính cộng (không nhớ)' : 'Đặt tính trừ (không nhớ)',
        level: 2,
        termTag: 'gk1',
        part: 2,
        points: 1.0,
        kind: 'column-math',
        prompt,
        answer: String(ans),
        signature: sig,
        mathCheck: { a, b, op, expected: ans },
        columnProblem: { a, b, op, carry, answer: ans },
        hints: [
          'Viết thẳng cột hàng đơn vị và hàng chục.',
          'Tính hàng đơn vị trước rồi tính hàng chục.',
          'Kiểm tra lại kết quả từng cột một lần nữa.',
        ],
        explanation,
      };
    }

    if (term === 'ck1' || term === 'gk2') {
      // Cuối HK1 & Giữa HK2: 2 chữ số CÓ NHỚ / MƯỢN phạm vi 100 (riêng ck1 có thêm nhánh 100 - xx)
      if (term === 'ck1' && Math.random() < 0.25) {
        op = '-';
        carry = true;
        a = 100;
        b = randInt(12, 88);
        if (b % 10 === 0) b += 3;
      } else {
        op = Math.random() < 0.5 ? '+' : '-';
        carry = true;
        if (op === '+') {
          const o1 = randInt(4, 9);
          const o2 = randInt(10 - o1, 9);
          const t1 = randInt(2, 5);
          const t2 = randInt(1, 8 - t1);
          a = t1 * 10 + o1;
          b = t2 * 10 + o2;
        } else {
          const o1 = randInt(0, 6);
          const o2 = randInt(o1 + 2, 9);
          const t2 = randInt(1, 5);
          const t1 = randInt(t2 + 2, 9);
          a = t1 * 10 + o1;
          b = t2 * 10 + o2;
        }
      }
      const ans = op === '+' ? a + b : a - b;
      const sig = canonicalSignature(`ex_q5_${op}`, [a, b], op === '+');
      if (usedSigs.has(sig)) continue;
      const markLabel = op === '+' ? 'Nhớ 1' : 'Mượn 1';
      prompt = `Đặt tính rồi tính (nhớ đánh dấu ${markLabel} nếu cần): ${a} ${op} ${b} = ?`;
      explanation =
        op === '+'
          ? `${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)} viết ${ans % 10} nhớ 1; hàng chục cộng thêm 1 nhớ được ${Math.floor(ans / 10)} → ${ans}.`
          : `${(a % 10) + 10} - ${b % 10} = ${ans % 10} nhớ 1; hàng chục trả 1 còn ${Math.floor(ans / 10)} → ${ans}.`;
      return {
        id: `ex-q5-${Date.now().toString(36)}-${randInt(10, 99)}`,
        subject: 'math',
        trackId: 'track-1',
        topic: op === '+' ? 'Đặt tính cộng có nhớ' : 'Đặt tính trừ có nhớ',
        level: 2,
        termTag: 'ck1',
        part: 2,
        points: 1.0,
        kind: 'column-math',
        prompt,
        answer: String(ans),
        signature: sig,
        mathCheck: { a, b, op, expected: ans },
        columnProblem: { a, b, op, carry, answer: ans },
        hints: [
          'Tính từ hàng đơn vị sang hàng chục.',
          `Đánh dấu nút ${markLabel} ở trên đầu hàng chục cho khỏi quên.`,
          'Thử cộng ngược lại để kiểm tra đáp số.',
        ],
        explanation,
      };
    }

    // Cuối HK2: Đặt tính 3 chữ số có nhớ/mượn, lệch hàng (3 chữ số - 2 chữ số), số 0 hàng chục, hoặc 1000 - xxx
    const ck2Mode = pickItem(['3d-add', '3d-sub', '3d-minus-2d', '1000-minus']);
    carry = true;
    if (ck2Mode === '1000-minus') {
      op = '-';
      a = 1000;
      b = randInt(118, 789);
    } else if (ck2Mode === '3d-minus-2d') {
      op = '-';
      const h = randInt(3, 9);
      const tA = randInt(2, 8);
      const oA = randInt(0, 6);
      const tB = randInt(1, tA - 1);
      const oB = randInt(oA + 1, 9);
      a = h * 100 + tA * 10 + oA;
      b = tB * 10 + oB;
    } else if (ck2Mode === '3d-add') {
      op = '+';
      const o1 = randInt(4, 9);
      const o2 = randInt(10 - o1, 9);
      const t1 = randInt(1, 4);
      const t2 = randInt(1, 7 - t1);
      const h1 = randInt(1, 5);
      const h2 = randInt(1, 8 - h1);
      a = h1 * 100 + t1 * 10 + o1;
      b = h2 * 100 + t2 * 10 + o2;
    } else {
      op = '-';
      const o1 = randInt(0, 6);
      const o2 = randInt(o1 + 2, 9);
      const t2 = randInt(1, 4);
      const t1 = randInt(t2 + 2, 9);
      const h2 = randInt(1, 4);
      const h1 = randInt(h2 + 1, 9);
      a = h1 * 100 + t1 * 10 + o1;
      b = h2 * 100 + t2 * 10 + o2;
    }
    const ans = op === '+' ? a + b : a - b;
    const sig = canonicalSignature(`ex_q5_ck2_${op}`, [a, b], op === '+');
    if (usedSigs.has(sig)) continue;
    return {
      id: `ex-q5-${Date.now().toString(36)}-${randInt(10, 99)}`,
      subject: 'math',
      trackId: 'track-1',
      topic:
        ck2Mode === '1000-minus'
          ? 'Đặt tính 1000 trừ số 3 chữ số'
          : ck2Mode === '3d-minus-2d'
            ? 'Đặt tính trừ 3 chữ số cho 2 chữ số'
            : op === '+'
              ? 'Đặt tính cộng 3 chữ số'
              : 'Đặt tính trừ 3 chữ số',
      level: 3,
      termTag: 'ck2',
      part: 2,
      points: 1.0,
      kind: 'column-math',
      prompt: `Đặt tính rồi tính (viết thẳng cột từng hàng): ${a} ${op} ${b} = ?`,
      answer: String(ans),
      signature: sig,
      mathCheck: { a, b, op, expected: ans },
      columnProblem: { a, b, op, carry, answer: ans },
      hints: [
        'Tính lần lượt từng cột từ phải sang trái: Đơn vị → Chục → Trăm.',
        `Đừng quên bấm đánh dấu ${op === '+' ? 'Nhớ 1' : 'Mượn 1'} khi qua 10 ở hàng đơn vị.`,
        'Ghép đủ các chữ số hàng trăm, chục, đơn vị.',
      ],
      explanation: `Đặt tính thẳng cột: ${a} ${op} ${b} = ${ans}.`,
    };
  }
  return null;
}

/**
 * Sinh Câu 8 Lời văn 2 bước CHẤM THÀNH PHẦN (2.0đ = 1.0đ Bước 1 + 1.0đ Bước 2) đúng phạm vi từng kỳ.
 */
function buildExamQ8TwoStep(term, usedSigs) {
  for (let i = 0; i < 25; i++) {
    const ctx = pickItem(TWO_STEP_CONTEXTS);
    if (term === 'gk1') {
      // Nhánh mới Giữa HK1: bài toán 2 bước không nhớ / không mượn (nhiều hơn hoặc ít hơn rồi thêm)
      if (Math.random() < 0.45) {
        const qNc = generateByTemplateId('m3_b2_word_no_carry_2step', {
          recentSignatures: [...usedSigs],
        });
        if (qNc && Array.isArray(qNc.steps) && qNc.steps.length === 2) {
          return {
            ...qNc,
            id: `ex-q8-${Date.now().toString(36)}-${randInt(10, 99)}`,
            part: 2,
            points: 2.0,
            kind: 'two-step',
          };
        }
      }
      // Giữa HK1: 2 bước KHÔNG nhớ trong phạm vi 100 (cộng/trừ chữ số đơn vị không vượt 9)
      const more = Math.random() < 0.5;
      const t1 = randInt(2, 4);
      const o1 = more ? randInt(1, 3) : randInt(5, 8);
      const v1 = t1 * 10 + o1;
      const diff = more ? randInt(2, 4) : randInt(2, o1 - 1);
      const v2 = more ? v1 + diff : v1 - diff;
      // Kiểm tra cả v1 + v2 không có nhớ để tuyệt đối chuẩn gk1
      if ((v1 % 10) + (v2 % 10) >= 10 || v1 + v2 > 99) continue;
      const total = v1 + v2;
      const op1 = more ? '+' : '-';
      const sig = canonicalSignature('ex_q8_gk1', [more ? 1 : 0, v1, diff]);
      if (usedSigs.has(sig)) continue;
      return {
        id: `ex-q8-${Date.now().toString(36)}-${randInt(10, 99)}`,
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn 2 bước',
        level: 3,
        termTag: 'gk1',
        part: 2,
        points: 2.0,
        kind: 'two-step',
        prompt: `${ctx.l1} có ${v1} ${ctx.item}. ${ctx.l2} có ${more ? 'nhiều hơn' : 'ít hơn'} ${lowerFirst(ctx.l1)} ${diff} ${ctx.unit}. Hỏi cả hai có tất cả bao nhiêu ${ctx.item}?`,
        answer: String(total),
        unit: ctx.unit,
        signature: sig,
        visual: {
          type: 'bar-model',
          mode: 'compare-total',
          row1: { label: ctx.l1, value: v1 },
          row2: { label: ctx.l2, value: v2, diffText: `${op1}${diff}` },
          totalQuestion: `Cả hai = ? ${ctx.unit}`,
        },
        steps: [
          {
            label: `Bước 1 — Số ${ctx.item} ở ${lowerFirst(ctx.l2)} là`,
            answer: String(v2),
            unit: ctx.unit,
            points: 1.0,
            mathCheck: { a: v1, b: diff, op: op1, expected: v2 },
          },
          {
            label: `Bước 2 — Cả hai có tất cả`,
            answer: String(total),
            unit: ctx.unit,
            points: 1.0,
            mathCheck: { a: v1, b: v2, op: '+', expected: total },
          },
        ],
        hints: [
          `Bước 1: Tìm số ${ctx.item} ở ${lowerFirst(ctx.l2)}.`,
          `Bước 2: Cộng cả hai bên lại.`,
          `Kiểm tra lại cả 2 phép tính trước khi nộp nhé!`,
        ],
        explanation: `Bước 1: ${ctx.l2} có ${v1} ${op1} ${diff} = ${v2} (${ctx.unit}). Bước 2: Cả hai có ${v1} + ${v2} = ${total} (${ctx.unit}).`,
      };
    }

    if (term === 'ck1' && Math.random() < 0.3) {
      // Cuối HK1: Lập số lớn nhất & bé nhất 2 chữ số khác nhau có thẻ 0 rồi tính hiệu (chấm thành phần 2 bước)
      const qDiff2d = generateByTemplateId('m1_b3_diff_2d_from_3_digits_zero', {
        recentSignatures: [...usedSigs],
      });
      if (qDiff2d && Array.isArray(qDiff2d.steps) && qDiff2d.steps.length === 2) {
        return {
          ...qDiff2d,
          id: `ex-q8-${Date.now().toString(36)}-${randInt(10, 99)}`,
          part: 2,
          points: 2.0,
          kind: 'two-step',
        };
      }
    }

    if (term === 'gk2' && Math.random() < 0.45) {
      // Giữa HK2: Lời văn 2 bước phép chia (đôi đũa / cắt dây nối đoạn)
      const qDiv = generateByTemplateId('m3_b3_two_step_div_pairs', {
        recentSignatures: [...usedSigs],
      });
      if (qDiv && Array.isArray(qDiv.steps) && qDiv.steps.length === 2) {
        return {
          ...qDiv,
          id: `ex-q8-${Date.now().toString(36)}-${randInt(10, 99)}`,
          part: 2,
          points: 2.0,
          kind: 'two-step',
        };
      }
    }

    if (term === 'ck2' && Math.random() < 0.45) {
      // Cuối HK2: Lời văn 3 ngày tăng nối tiếp (chấm thành phần: B1 = Ngày 3, B2 = Cả 3 ngày)
      const q3Day = generateByTemplateId('m3_b3_three_day_word_sum', {
        recentSignatures: [...usedSigs],
      });
      if (q3Day && Array.isArray(q3Day.steps) && q3Day.steps.length === 2) {
        return {
          ...q3Day,
          id: `ex-q8-${Date.now().toString(36)}-${randInt(10, 99)}`,
          part: 2,
          points: 2.0,
          kind: 'two-step',
        };
      }
    }

    if (term === 'gk2' && Math.random() < 0.5) {
      // Giữa HK2: Bước 1 nhân (bảng 2 hoặc 5), Bước 2 cộng hoặc trừ
      const base = pickItem([2, 5]);
      const groups = randInt(4, 9);
      const prod = base * groups;
      const isAdd = Math.random() < 0.55;
      const delta = isAdd ? randInt(7, 18) : randInt(4, Math.min(15, prod - 4));
      const finalAns = isAdd ? prod + delta : prod - delta;
      const sig = canonicalSignature('ex_q8_gk2', [base, groups, isAdd ? 1 : 0, delta]);
      if (usedSigs.has(sig)) continue;
      const op2 = isAdd ? '+' : '-';
      return {
        id: `ex-q8-${Date.now().toString(36)}-${randInt(10, 99)}`,
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn 2 bước (nhân & cộng/trừ)',
        level: 3,
        termTag: 'gk2',
        part: 2,
        points: 2.0,
        kind: 'two-step',
        prompt: isAdd
          ? `Cô giáo xếp đều ${groups} hộp bánh, mỗi hộp có ${base} chiếc bánh. Ngoài ra trên bàn còn thêm ${delta} chiếc bánh lẻ. Hỏi cô giáo có tất cả bao nhiêu chiếc bánh?`
          : `Mẹ mua ${groups} túi cam, mỗi túi có ${base} quả cam. Cả nhà đã ăn hết ${delta} quả cam. Hỏi còn lại bao nhiêu quả cam?`,
        answer: String(finalAns),
        unit: isAdd ? 'chiếc' : 'quả',
        signature: sig,
        steps: [
          {
            label: isAdd ? `Bước 1 — Số bánh trong ${groups} hộp là` : `Bước 1 — Tổng số cam mẹ mua là`,
            answer: String(prod),
            unit: isAdd ? 'chiếc' : 'quả',
            points: 1.0,
            mathCheck: { a: base, b: groups, op: '*', expected: prod },
          },
          {
            label: isAdd ? 'Bước 2 — Có tất cả số chiếc bánh là' : 'Bước 2 — Số quả cam còn lại là',
            answer: String(finalAns),
            unit: isAdd ? 'chiếc' : 'quả',
            points: 1.0,
            mathCheck: { a: prod, b: delta, op: op2, expected: finalAns },
          },
        ],
        hints: [
          `Bước 1: Dùng phép nhân ${base} × ${groups}.`,
          `Bước 2: Lấy kết quả Bước 1 ${isAdd ? 'cộng thêm' : 'trừ đi'} ${delta}.`,
          `Kiểm tra lại cả hai bước cho chắc nhé!`,
        ],
        explanation: `Bước 1: ${base} × ${groups} = ${prod}. Bước 2: ${prod} ${op2} ${delta} = ${finalAns}.`,
      };
    }

    // Cuối HK1, Giữa HK2 (nhánh 2) & Cuối HK2: Lời văn 2 bước nhiều hơn / ít hơn có nhớ rồi tính tổng
    const more = Math.random() < 0.5;
    const v1 = term === 'ck2' ? randInt(125, 285) : more ? randInt(17, 36) : randInt(26, 48);
    const diff = term === 'ck2' ? randInt(35, 115) : randInt(7, 16);
    const v2 = more ? v1 + diff : v1 - diff;
    const total = v1 + v2;
    if (term !== 'ck2' && total > 100) continue;
    const op1 = more ? '+' : '-';
    const sig = canonicalSignature(`ex_q8_${term}`, [more ? 1 : 0, v1, diff]);
    if (usedSigs.has(sig)) continue;
    return {
      id: `ex-q8-${Date.now().toString(36)}-${randInt(10, 99)}`,
      subject: 'math',
      trackId: 'track-3',
      topic: 'Lời văn 2 bước',
      level: 3,
      termTag: term === 'ck2' ? 'ck2' : 'ck1',
      part: 2,
      points: 2.0,
      kind: 'two-step',
      prompt: `${ctx.l1} có ${v1} ${ctx.item}. ${ctx.l2} có ${more ? 'nhiều hơn' : 'ít hơn'} ${lowerFirst(ctx.l1)} ${diff} ${ctx.unit}. Hỏi cả hai có tất cả bao nhiêu ${ctx.item}?`,
      answer: String(total),
      unit: ctx.unit,
      signature: sig,
      visual: {
        type: 'bar-model',
        mode: 'compare-total',
        row1: { label: ctx.l1, value: v1 },
        row2: { label: ctx.l2, value: v2, diffText: `${op1}${diff}` },
        totalQuestion: `Cả hai = ? ${ctx.unit}`,
      },
      steps: [
        {
          label: `Bước 1 — Số ${ctx.item} ở ${lowerFirst(ctx.l2)} là`,
          answer: String(v2),
          unit: ctx.unit,
          points: 1.0,
          mathCheck: { a: v1, b: diff, op: op1, expected: v2 },
        },
        {
          label: `Bước 2 — Cả hai có tất cả`,
          answer: String(total),
          unit: ctx.unit,
          points: 1.0,
          mathCheck: { a: v1, b: v2, op: '+', expected: total },
        },
      ],
      hints: [
        `Bước 1: Tìm số ${ctx.item} của ${lowerFirst(ctx.l2)}.`,
        `Bước 2: Cộng tổng cả hai bên lại.`,
        `Thử kiểm tra lại phép cộng/trừ có nhớ nhé!`,
      ],
      explanation: `Bước 1: ${ctx.l2} có ${v1} ${op1} ${diff} = ${v2} (${ctx.unit}). Bước 2: Cả hai có ${v1} + ${v2} = ${total} (${ctx.unit}).`,
    };
  }
  return null;
}

const TERM_EXAM_MATRIX = {
  gk1: {
    part1Slots: [
      ['t1_l1_add_over10', 'm1_b1_col_2d_no_carry', 'm1_b2_read_2d_lam_mot'],
      ['t1_l1_sub_over10', 'm1_b2_round_tens_list', 'm1_b2_pair_equals_sum'],
      ['t4_l2_ruler_offset', 'm3_b1_unit_lit_kg_chain'],
      ['t4_l1_dm_cm', 't4_l2_dm_cm_compound', 'm4_b2_count_quad_strip_grid'],
    ],
    q6: ['m2_b2_arrow_chain_gk1', 't4_l2_dm_cm_compound', 't4_l2_ruler_offset'],
    q7: ['t2_l1_missing_20', 'm2_b2_seq_const_step_gk1'],
    q9: ['m4_b3_count_tri_interior', 't4_l4_triangle_count', 'm4_b2_count_quad_strip_grid'],
    q10: ['m2_b3_sum_change_gk1', 't4_l4_queue_two_ways'],
  },
  ck1: {
    part1Slots: [
      ['m4_b1_time_24h_and_facts', 'm1_b2_compare_4_expr_100', 't2_l2_compare_expr'],
      ['m4_b2_collinear_and_line_types', 'm4_b2_clock_plus_1h', 't4_l1_clock_basic'],
      ['m4_b2_calendar_prev_2weeks', 'm4_b3_count_quad_left_diag', 't4_l2_calendar_same_month'],
      ['m3_b2_tens_word_sub', 't1_l3_chain_sub', 't2_l2_quick_3_round10'],
    ],
    q6: ['m2_b2_arrow_chain_ck1', 'm4_b2_polyline_4_segments', 't4_l3_polyline_fwd_rev', 't4_l3_counterweight_scale'],
    q7: ['m2_b2_chain_equal_two_sides', 'm1_b2_col_100_minus_2d', 't2_l2_missing_100', 't2_l3_same_tail_swap'],
    q9: ['m2_b3_reverse_two_ops_100', 'm2_b4_diff_change_trap', 't1_l4_masked_digit', 't2_l4_balance_equation'],
    q10: ['m3_b4_give_to_equal_diff', 'm4_b4_lineup_both_ranks', 'm1_b4_round_tens_range', 'm3_b4_saw_wood_time_add', 't3_l4_age_diff_constant'],
  },
  gk2: {
    part1Slots: [
      ['m2_b1_mul_to_div_match', 'm2_b2_sum_to_mul_order', 't3_l1_mul_2_5'],
      ['m1_b2_read_number_rules', 'm1_b2_sort_compare_table_ds', 'm1_b3_even_odd_prev_3d'],
      ['m4_b2_solid_labeled_compare', 'm4_b2_solid_pattern', 'm4_b1_solid_count'],
      ['m4_b2_estimate_real_unit', 't4_l2_clock_add_15_30', 't3_l3_mixed_mul_addsub'],
    ],
    q6: ['m4_b2_unit_km_zero_trap', 't4_l3_water_cans', 'm3_b2_school_days_weeks', 'm3_b2_pairs_and_bundles'],
    q7: ['m2_b2_find_dividend_divisor', 'm2_b3_component_word_twist', 't3_l3_mixed_mul_addsub'],
    q9: ['m2_b3_component_word_twist', 'm1_b3_even_odd_prev_3d', 't3_l4_bag_remainder_ceil', 't4_l4_trees_both_ends'],
    q10: ['m2_b4_two_digit_prod_diff', 'm1_b4_odd_even_from_3_cards', 't4_l4_saw_wood', 't3_l4_reverse_half_eat'],
  },
  ck2: {
    part1Slots: [
      ['m1_b2_place_value_shuffled', 'm1_b2_prev_next_twist', 't1_l2_place_value_3digit', 't1_l2_build_minmax_3digit'],
      ['m4_b1_solid_count', 'm4_b2_probability_words', 't4_l3_day_after_k'],
      ['m4_b2_compare_units_mul5', 'm4_b2_polyline_mixed_3units', 't4_l2_m_minus_cm'],
      ['m4_b3_elapsed_time', 'm3_b4_weight_cap_leftover', 't2_l3_preserve_diff'],
    ],
    q6: ['m4_b2_polyline_mixed_3units', 'm4_b3_elapsed_time', 'm4_b3_balance_both_sides', 't4_l3_calendar_cross_month'],
    q7: ['m2_b2_two_box_sum', 't2_l3_quick_4_pairs', 't2_l3_group_subtract', 'm1_b3_diff_from_4_digits'],
    q9: ['m2_b3_number_pyramid_add', 'm1_b3_diff_from_4_digits', 'm1_b4_even_odd_extreme_diff', 't4_l4_sequence_pattern'],
    q10: ['m1_b4_max_min_digit_product', 'm2_b4_number_pyramid_sub', 'm2_b4_sum_shift', 'm4_b4_guaranteed_other_color', 'm4_b4_count_quad_variant', 't4_l4_balance_substitution'],
  },
};

function drawSlotQuestion(tplIds, usedSigs, recentSignatures, forceMcq = false) {
  const pool = shuffleArray(tplIds);
  const combinedRecent = [...recentSignatures, ...usedSigs];
  for (const tid of pool) {
    const q = generateByTemplateId(tid, { recentSignatures: combinedRecent });
    if (!q) continue;
    const finalQ = forceMcq ? convertNumpadToMcq(q) : q;
    if (finalQ.signature) usedSigs.add(finalQ.signature);
    return finalQ;
  }
  return null;
}

/**
 * Lắp ráp 1 đề thi thử mới hoàn toàn (10 câu, đúng 10.0 điểm, không trùng câu trong cùng đề,
 * tôn trọng tuyệt đối phạm vi học kỳ `gk1` | `ck1` | `gk2` | `ck2`).
 */
export function generateDynamicExam({ term = 'ck1', recentSignatures = [] } = {}) {
  const safeTerm = ALLOWED_TERMS_BY_EXAM[term] ? term : 'ck1';
  const matrix = TERM_EXAM_MATRIX[safeTerm];
  const termInfo = EXAM_TERM_MAP[safeTerm];
  const usedSigs = new Set();
  const questions = [];

  // Phần I — Câu 1..4 (Trắc nghiệm 0.75đ × 4 = 3.0đ)
  matrix.part1Slots.forEach((slotIds, idx) => {
    const q = drawSlotQuestion(slotIds, usedSigs, recentSignatures, true);
    if (q) {
      questions.push({
        ...q,
        id: `dyn-${safeTerm}-q${idx + 1}-${Date.now().toString(36)}`,
        part: 1,
        points: 0.75,
        examNumber: idx + 1,
      });
    }
  });

  // Phần II — Câu 5 (Đặt tính dọc 1.0đ)
  const q5 = buildExamQ5ColumnMath(safeTerm, usedSigs);
  if (q5) {
    usedSigs.add(q5.signature);
    questions.push({ ...q5, examNumber: 5 });
  }

  // Câu 6 (Đo lường / Đồng hồ / Đường gấp khúc / Lịch — 1.0đ)
  const q6 = drawSlotQuestion(matrix.q6, usedSigs, recentSignatures, false);
  if (q6) {
    questions.push({
      ...q6,
      id: `dyn-${safeTerm}-q6-${Date.now().toString(36)}`,
      part: 2,
      points: 1.0,
      examNumber: 6,
    });
  }

  // Câu 7 (Tìm ? / Tính nhanh — 1.0đ)
  const q7 = drawSlotQuestion(matrix.q7, usedSigs, recentSignatures, false);
  if (q7) {
    questions.push({
      ...q7,
      id: `dyn-${safeTerm}-q7-${Date.now().toString(36)}`,
      part: 2,
      points: 1.0,
      examNumber: 7,
    });
  }

  // Câu 8 (Tự luận lời văn 2 bước CHẤM THÀNH PHẦN — 2.0đ)
  const q8 = buildExamQ8TwoStep(safeTerm, usedSigs);
  if (q8) {
    usedSigs.add(q8.signature);
    questions.push({ ...q8, examNumber: 8 });
  }

  // Câu 9 (Phân loại điểm 9–10 — 1.0đ)
  const q9 = drawSlotQuestion(matrix.q9, usedSigs, recentSignatures, false);
  if (q9) {
    questions.push({
      ...q9,
      id: `dyn-${safeTerm}-q9-${Date.now().toString(36)}`,
      part: 2,
      points: 1.0,
      examNumber: 9,
    });
  }

  // Câu 10 (Phân loại điểm 9–10 — 1.0đ, tránh trùng template với Câu 9)
  const q10Candidates = matrix.q10.filter((id) => id !== q9?.templateId);
  const q10 = drawSlotQuestion(
    q10Candidates.length > 0 ? q10Candidates : matrix.q10,
    usedSigs,
    recentSignatures,
    false
  );
  if (q10) {
    questions.push({
      ...q10,
      id: `dyn-${safeTerm}-q10-${Date.now().toString(36)}`,
      part: 2,
      points: 1.0,
      examNumber: 10,
    });
  }

  const stamp = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return {
    id: `dyn-${safeTerm}-${Date.now().toString(36)}`,
    term: safeTerm,
    title: `Đề sinh mới — ${termInfo.shortName} (${stamp})`,
    subtitle: 'Đề 10 câu tự động theo ma trận chuẩn nâng cao, không trùng câu cũ',
    isCurated: false,
    source: 'generated',
    durationMinutes: 40,
    totalPoints: 10,
    questions,
    generatedSignatures: [...usedSigs],
  };
}

/**
 * Chấm bài thi thử 10 câu có hỗ trợ:
 * - Chấm thành phần cho Câu 8 (`two-step`: Bước 1 = 1.0đ, Bước 2 = 1.0đ).
 * - Ghi nhận `missedCarryMark` ở Câu 5 (`column-math`).
 */
export function gradeExam(exam, answers = {}) {
  const details = [];
  let rawScore = 0;
  let correctCount = 0;
  let partialCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  let missedCarryOnQ5 = false;

  (exam?.questions || []).forEach((q, idx) => {
    const ans = answers?.[q.id];
    const maxPoints = Number(q.points || 1);

    if (q.kind === 'two-step' && Array.isArray(q.steps) && q.steps.length === 2) {
      const s1User = String(ans?.step1 ?? '').trim();
      const s2User = String(ans?.step2 ?? '').trim();
      const s1Expected = String(q.steps[0].answer).trim();
      const s2Expected = String(q.steps[1].answer).trim();
      const s1Ok = s1User !== '' && s1User === s1Expected;
      const s2Ok = s2User !== '' && s2User === s2Expected;
      const p1 = Number(q.steps[0].points ?? maxPoints / 2);
      const p2 = Number(q.steps[1].points ?? maxPoints / 2);
      const earned = (s1Ok ? p1 : 0) + (s2Ok ? p2 : 0);
      const isBlank = s1User === '' && s2User === '';

      let status = 'wrong';
      if (s1Ok && s2Ok) {
        status = 'correct';
        correctCount += 1;
      } else if (s1Ok || s2Ok) {
        status = 'partial';
        partialCount += 1;
      } else {
        wrongCount += 1;
        if (isBlank) blankCount += 1;
      }

      rawScore += earned;
      details.push({
        index: idx,
        questionId: q.id,
        part: q.part || 2,
        topic: q.topic || 'Lời văn 2 bước',
        kind: q.kind,
        maxPoints,
        earned,
        status,
        isBlank,
        userDisplay: `B1: ${s1User || '—'} · B2: ${s2User || '—'}`,
        correctDisplay: `B1: ${s1Expected}${q.steps[0].unit ? ` ${q.steps[0].unit}` : ''} · B2: ${s2Expected}${q.steps[1].unit ? ` ${q.steps[1].unit}` : ''}`,
        stepResults: [
          {
            label: q.steps[0].label,
            user: s1User,
            expected: s1Expected,
            unit: q.steps[0].unit || '',
            correct: s1Ok,
            earned: s1Ok ? p1 : 0,
            maxPoints: p1,
          },
          {
            label: q.steps[1].label,
            user: s2User,
            expected: s2Expected,
            unit: q.steps[1].unit || '',
            correct: s2Ok,
            earned: s2Ok ? p2 : 0,
            maxPoints: p2,
          },
        ],
        question: q,
      });
      return;
    }

    if (q.kind === 'column-math') {
      const userVal = String(ans?.value ?? '').trim();
      const expected = String(q.answer).trim();
      const isBlank = userVal === '';
      const isOk = !isBlank && Number(userVal) === Number(expected);
      const missedCarryMark = Boolean(ans?.missedCarryMark);
      if (isOk && missedCarryMark) missedCarryOnQ5 = true;
      const earned = isOk ? maxPoints : 0;

      if (isOk) correctCount += 1;
      else {
        wrongCount += 1;
        if (isBlank) blankCount += 1;
      }

      rawScore += earned;
      details.push({
        index: idx,
        questionId: q.id,
        part: q.part || 2,
        topic: q.topic || 'Đặt tính dọc',
        kind: q.kind,
        maxPoints,
        earned,
        status: isOk ? 'correct' : 'wrong',
        isBlank,
        missedCarryMark: isOk ? missedCarryMark : false,
        userDisplay: userVal || '(Bỏ trống)',
        correctDisplay: expected,
        question: q,
      });
      return;
    }

    // mcq & numpad
    const userVal = typeof ans === 'object' && ans !== null ? String(ans.value ?? '').trim() : String(ans ?? '').trim();
    const expected = String(q.answer).trim();
    const isBlank = userVal === '';
    const isOk =
      !isBlank &&
      (q.kind === 'numpad' ? Number(userVal) === Number(expected) : userVal === expected);
    const earned = isOk ? maxPoints : 0;

    if (isOk) correctCount += 1;
    else {
      wrongCount += 1;
      if (isBlank) blankCount += 1;
    }

    rawScore += earned;
    details.push({
      index: idx,
      questionId: q.id,
      part: q.part || (idx < 4 ? 1 : 2),
      topic: q.topic || 'Toán Lớp 2',
      kind: q.kind,
      maxPoints,
      earned,
      status: isOk ? 'correct' : 'wrong',
      isBlank,
      userDisplay: userVal ? (q.kind === 'numpad' && q.unit ? `${userVal} ${q.unit}` : userVal) : '(Bỏ trống)',
      correctDisplay: q.kind === 'numpad' && q.unit ? `${expected} ${q.unit}` : expected,
      question: q,
    });
  });

  const score = Math.round(rawScore * 100) / 100;
  const weakTopicMap = {};
  details.forEach((d) => {
    if (d.status !== 'correct') {
      weakTopicMap[d.topic] = (weakTopicMap[d.topic] || 0) + 1;
    }
  });
  const weakTopics = Object.entries(weakTopicMap)
    .sort((a, b) => b[1] - a[1])
    .map(([topic]) => topic)
    .slice(0, 3);

  return {
    score,
    maxScore: 10,
    details,
    correctCount,
    partialCount,
    wrongCount,
    blankCount,
    weakTopics,
    missedCarryOnQ5,
  };
}

/**
 * Kiểm duyệt JSON đề thi thử 10 câu do phụ huynh tự nhập (Tab 4 Góc phụ huynh):
 * - Đủ đúng 10 câu, tổng điểm đúng 10.0, chạy verifyMathQuestion() cho từng câu.
 */
export function validateExamJSON(raw) {
  const errors = [];
  const warnings = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Dữ liệu không phải đối tượng JSON hợp lệ.'], warnings };
  }

  const term = ALLOWED_TERMS_BY_EXAM[raw.term] ? raw.term : 'ck1';
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  if (list.length !== 10) {
    errors.push(`Đề thi cần đúng 10 câu (hiện có ${list.length} câu).`);
  }

  let sumPoints = 0;
  const normalizedQs = [];

  list.forEach((rq, idx) => {
    if (!rq || typeof rq !== 'object' || !String(rq.prompt || '').trim()) {
      errors.push(`Câu ${idx + 1}: thiếu đề bài (prompt).`);
      return;
    }
    const pts = Number(rq.points ?? (idx < 4 ? 0.75 : idx === 7 ? 2.0 : 1.0));
    if (Number.isNaN(pts) || pts <= 0) {
      errors.push(`Câu ${idx + 1}: điểm số không hợp lệ.`);
      return;
    }
    sumPoints += pts;

    const kind = ['mcq', 'numpad', 'column-math', 'two-step'].includes(rq.kind)
      ? rq.kind
      : idx < 4
        ? 'mcq'
        : 'numpad';

    let q = {
      id: String(rq.id || `custom-ex-${Date.now()}-${idx + 1}`),
      subject: 'math',
      trackId: String(rq.trackId || 'track-1'),
      topic: String(rq.topic || 'Toán Lớp 2'),
      level: [1, 2, 3, 4].includes(Number(rq.level)) ? Number(rq.level) : idx >= 8 ? 4 : 2,
      termTag: rq.termTag || term,
      part: Number(rq.part || (idx < 4 ? 1 : 2)),
      points: pts,
      examNumber: idx + 1,
      kind,
      prompt: String(rq.prompt).trim(),
      answer: String(rq.answer ?? '').trim(),
      unit: rq.unit ? String(rq.unit).trim() : '',
      options: Array.isArray(rq.options) ? rq.options.map((o) => String(o).trim()) : undefined,
      columnProblem: rq.columnProblem || undefined,
      steps: Array.isArray(rq.steps) ? rq.steps : undefined,
      visual: rq.visual || null,
      mathCheck: rq.mathCheck || null,
      hints: Array.isArray(rq.hints) && rq.hints.length >= 3
        ? rq.hints.slice(0, 3)
        : [
            'Đọc kỹ lại các số liệu trong đề bài.',
            'Tách bài toán ra giấy nháp ô ly rồi tính cẩn thận.',
            'Kiểm tra lại bằng phép tính ngược nhé!',
          ],
      explanation: String(rq.explanation || 'Kiểm tra lại các bước tính toán cẩn thận.').trim(),
      source: 'imported',
    };

    if (kind === 'mcq' && (!q.options || q.options.length < 2 || !q.answer)) {
      errors.push(`Câu ${idx + 1}: câu trắc nghiệm cần đủ options và answer.`);
      return;
    }
    if (kind === 'two-step' && (!Array.isArray(q.steps) || q.steps.length !== 2)) {
      errors.push(`Câu ${idx + 1}: câu lời văn 2 bước (two-step) cần đúng 2 bước trong trường steps.`);
      return;
    }
    if (kind === 'column-math' && !q.columnProblem) {
      errors.push(`Câu ${idx + 1}: câu đặt tính dọc (column-math) cần trường columnProblem { a, b, op, carry }.`);
      return;
    }

    const v = verifyMathQuestion(q);
    if (v.checked && !v.isCorrect) {
      if (v.fixedQuestion) {
        q = v.fixedQuestion;
        warnings.push(`Câu ${idx + 1}: đã tự hiệu chỉnh lại đáp án toán học.`);
      } else {
        errors.push(`Câu ${idx + 1}: phép tính kiểm chứng không khớp đáp án.`);
        return;
      }
    }

    normalizedQs.push(q);
  });

  const roundedSum = Math.round(sumPoints * 100) / 100;
  if (list.length === 10 && roundedSum !== 10) {
    errors.push(`Tổng điểm 10 câu phải bằng đúng 10.0 (hiện tại là ${roundedSum}).`);
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  return {
    valid: true,
    exam: {
      id: `custom-exam-${Date.now().toString(36)}`,
      term,
      title: String(raw.title || `Đề tự nhập — ${EXAM_TERM_MAP[term]?.shortName || term}`).trim(),
      subtitle: String(raw.subtitle || 'Đề thi 10 câu do phụ huynh nhập JSON').trim(),
      isCurated: false,
      source: 'imported',
      durationMinutes: Number(raw.durationMinutes) || 40,
      totalPoints: 10,
      questions: normalizedQs,
    },
    errors: [],
    warnings,
  };
}
