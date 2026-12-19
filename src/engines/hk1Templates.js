/**
 * 29 template Toán Lớp 2 thực chiến Giữa HK1 (11 mẫu `gk1`) & Cuối HK1 (18 mẫu `ck1`).
 * - Chuẩn sách Kết nối tri thức với cuộc sống: dùng `?` thay cho `X`, phạm vi số <= 100, không nhân/chia.
 * - `gk1`: TUYỆT ĐỐI KHÔNG chứa cộng/trừ 2 chữ số có nhớ/mượn, không đồng hồ/lịch.
 * - `ck1`: mở khóa cộng/trừ có nhớ/mượn (gồm 100 - xx), giờ 24h, đồng hồ +1h, lịch tuần trước/2 tuần trước,
 *   3 điểm thẳng hàng, đếm đoạn thẳng, đường gấp khúc 4 đoạn ABCDE, tứ giác, biến đổi hiệu ngược chiều.
 */

import {
  COLLINEAR_SEGMENT_ANSWERS,
  LINE_TYPE_LABELS,
  QUAD_VARIANT_ANSWERS,
  TRIANGLE_VARIANT_ANSWERS,
} from '../components/visuals/visualConstants.js';
import { readNumberVi } from './hk2Templates.js';
import { pickTwoDistinctNames } from './storyPools.js';

let _hk1Uid = 1;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function uid(prefix) {
  _hk1Uid += 1;
  return `${prefix}-${Date.now().toString(36)}-${_hk1Uid}-${randInt(10, 99)}`;
}

function sig(tag, parts = [], commutative = false) {
  const arr = commutative ? [...parts].map(Number).sort((a, b) => a - b) : parts;
  return `${tag}:${arr.join('_')}`;
}

function hasNoCarry2D(a, b, op) {
  if (op === '+') return (a % 10) + (b % 10) <= 9 && a + b <= 99;
  return (a % 10) >= (b % 10) && a >= b;
}

/* ============================================================
   A. 11 TEMPLATE GIỮA HK1 (`termTag: "gk1"`)
   ============================================================ */

const GK1_TEMPLATES = [
  // 1. m1_b1_col_2d_no_carry
  {
    id: 'm1_b1_col_2d_no_carry',
    trackId: 'track-1',
    level: 1,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const op = Math.random() < 0.5 ? '+' : '-';
      let a;
      let b;
      if (op === '+') {
        const o1 = randInt(0, 7);
        const o2 = randInt(0, 9 - o1);
        const t1 = randInt(2, 6);
        const t2 = randInt(1, 9 - t1);
        a = t1 * 10 + o1;
        b = t2 * 10 + o2;
      } else {
        const o2 = randInt(0, 7);
        const o1 = randInt(o2, 9);
        const t2 = randInt(1, 6);
        const t1 = randInt(t2 + 1, 9);
        a = t1 * 10 + o1;
        b = t2 * 10 + o2;
      }
      const ans = op === '+' ? a + b : a - b;
      return {
        id: uid('m1b1nc'),
        templateId: 'm1_b1_col_2d_no_carry',
        signature: sig(`m1_nc_${op}`, [a, b], op === '+'),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-1',
        topic: op === '+' ? 'Đặt tính cộng không nhớ phạm vi 100' : 'Đặt tính trừ không mượn phạm vi 100',
        level: 1,
        kind: 'numpad',
        prompt: `Đặt tính thẳng cột rồi tính: ${a} ${op} ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op, expected: ans },
        columnMeta: { a, b, op, carry: false },
        visual: { type: 'column-card', a, b, op, showAnswer: false },
        hints: [
          'Viết thẳng cột hàng đơn vị dưới hàng đơn vị, hàng chục dưới hàng chục.',
          `Tính hàng đơn vị trước: ${a % 10} ${op} ${b % 10} = ${ans % 10}.`,
          `Tính tiếp hàng chục: ${Math.floor(a / 10)} ${op} ${Math.floor(b / 10)} rồi ghép lại nhé!`,
        ],
        explanation: `Đặt tính thẳng cột: ${a} ${op} ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 2. m1_b2_read_2d_lam_mot
  {
    id: 'm1_b2_read_2d_lam_mot',
    trackId: 'track-1',
    level: 2,
    termTag: 'gk1',
    kind: 'mcq',
    smallPool: true,
    build() {
      const isLam = Math.random() < 0.55;
      const tens = randInt(2, 9);
      const n = tens * 10 + (isLam ? 5 : 1);
      const ans = readNumberVi(n);
      const tWords = ['', '', 'Hai', 'Ba', 'Bốn', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín'];
      const tw = tWords[tens];
      const distractors = isLam
        ? [`${tw} mươi năm`, `${tw} năm`, `${tw} lăm`]
        : [`${tw} mươi một`, `${tw} một`, `${tw} mốt`];
      return {
        id: uid('m1b2r2'),
        templateId: 'm1_b2_read_2d_lam_mot',
        signature: sig('m1_r2d', [n]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Đọc số 2 chữ số (quy tắc lăm / mốt)',
        level: 2,
        kind: 'mcq',
        prompt: `Số ${n} được đọc đúng theo chuẩn Toán lớp 2 là:`,
        options: shuffle([ans, ...distractors]),
        answer: ans,
        hints: [
          `Số ${n} gồm ${tens} chục và ${isLam ? 5 : 1} đơn vị.`,
          isLam
            ? 'Khi hàng chục từ 2 trở lên và hàng đơn vị là 5 thì đọc là "lăm" (không đọc "năm").'
            : 'Khi hàng chục từ 2 trở lên và hàng đơn vị là 1 thì đọc là "mốt" (không đọc "một").',
          'Nhớ có đủ chữ "mươi" ở giữa hai chữ số nhé!',
        ],
        explanation: `Số ${n} đọc đúng là "${ans}".`,
        source: 'generated',
      };
    },
  },

  // 3. m1_b2_round_tens_list
  {
    id: 'm1_b2_round_tens_list',
    trackId: 'track-1',
    level: 2,
    termTag: 'gk1',
    kind: 'mcq',
    smallPool: true,
    build() {
      if (Math.random() < 0.5) {
        const limit = pick([40, 50, 60, 70]);
        const list = [];
        for (let v = 10; v < limit; v += 10) list.push(v);
        const ans = list.join('; ');
        const wrong1 = [...list, limit].join('; ');
        const wrong2 = [0, ...list.slice(0, -1)].join('; ');
        const wrong3 = [...list.slice(1), limit].join('; ');
        return {
          id: uid('m1b2rt1'),
          templateId: 'm1_b2_round_tens_list',
          signature: sig('m1_rtl', [limit]),
          termTag: 'gk1',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Nhận biết các số tròn chục',
          level: 2,
          kind: 'mcq',
          prompt: `Các số tròn chục nhỏ hơn ${limit} là:`,
          options: shuffle([ans, wrong1, wrong2, wrong3]),
          answer: ans,
          hints: [
            'Số tròn chục có 2 chữ số và chữ số hàng đơn vị bằng 0 (bắt đầu từ 10).',
            `Đề yêu cầu NHỎ HƠN ${limit} nên không lấy số ${limit}!`,
            `Liệt kê từ 10 tăng thêm 10 mỗi bước cho tới số tròn chục liền trước ${limit} nhé!`,
          ],
          explanation: `Các số tròn chục nhỏ hơn ${limit} là: ${ans}.`,
          source: 'generated',
        };
      }
      const start = pick([30, 50, 70, 80, 90, 100]);
      const a = start - 1;
      const b = start - 2;
      const end = start - 3;
      const ans = `${a}; ${b}`;
      const opts = shuffle([
        ans,
        `${b}; ${a}`,
        `${start + 1}; ${start + 2}`,
        `${a - 10}; ${b - 10}`,
      ]);
      return {
        id: uid('m1b2rt2'),
        templateId: 'm1_b2_round_tens_list',
        signature: sig('m1_rtd', [start]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Điền số liên tiếp giảm dần',
        level: 2,
        kind: 'mcq',
        prompt: `Hai số thích hợp điền lần lượt vào chỗ chấm "${start}; ...; ...; ${end}" là:`,
        options: opts,
        answer: ans,
        hints: [
          `Quan sát chiều dãy số: từ ${start} về ${end} là đang đếm GIẢM DẦN từng 1 đơn vị.`,
          `Số đứng ngay sau ${start} khi đếm lùi là ${a}.`,
          `Đếm lùi thêm 1 bước nữa từ ${a} để chọn đúng thứ tự nhé!`,
        ],
        explanation: `Đếm lùi liên tiếp: ${start}; ${a}; ${b}; ${end}. Vậy điền ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 4. m1_b2_pair_equals_sum
  {
    id: 'm1_b2_pair_equals_sum',
    trackId: 'track-1',
    level: 2,
    termTag: 'gk1',
    kind: 'mcq',
    build() {
      const o1 = randInt(1, 5);
      const o2 = randInt(1, 9 - o1);
      const t1 = randInt(2, 5);
      const t2 = randInt(1, 8 - t1);
      const a = t1 * 10 + o1;
      const b = t2 * 10 + o2;
      const sum = a + b;
      const ans = `${a} và ${b}`;
      const distractors = [
        `${a - 1} và ${b - 1}`,
        `${a + 1} và ${b + 1}`,
        `${a + 2} và ${b + 1}`,
      ];
      return {
        id: uid('m1b2ps'),
        templateId: 'm1_b2_pair_equals_sum',
        signature: sig('m1_pair', [a, b], true),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Tìm cặp số có tổng cho trước (không nhớ)',
        level: 2,
        kind: 'mcq',
        prompt: `Số ${sum} bằng tổng của cặp số nào sau đây?`,
        options: shuffle([ans, ...distractors]),
        answer: ans,
        hints: [
          `Cộng nhẩm nhanh hàng đơn vị của từng cặp xem cặp nào ra đuôi ${sum % 10}!`,
          `Kiểm tra tiếp hàng chục của cặp vừa tìm xem có bằng ${Math.floor(sum / 10)} không.`,
          `Thử cộng trọn vẹn hai số của cặp đó xem đúng bằng ${sum} chưa nhé!`,
        ],
        explanation: `Vì ${a} + ${b} = ${sum} nên đáp án đúng là ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 5. m2_b2_arrow_chain_gk1
  {
    id: 'm2_b2_arrow_chain_gk1',
    trackId: 'track-2',
    level: 2,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      if (Math.random() < 0.4) {
        // Chuỗi phạm vi 20 (qua 10)
        const s0 = randInt(5, 9);
        const d1 = randInt(2, 5);
        const v1 = s0 + d1; // 7..14
        const d2 = randInt(2, Math.min(6, 17 - v1));
        const v2 = v1 + d2; // <= 17
        const d3 = randInt(2, Math.min(5, 20 - v2));
        const v3 = v2 + d3; // <= 20
        return {
          id: uid('m2b2ac1'),
          templateId: 'm2_b2_arrow_chain_gk1',
          signature: sig('m2_ac_g1a', [s0, d1, d2, d3]),
          termTag: 'gk1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Chuỗi mũi tên phép tính (phạm vi 20)',
          level: 2,
          kind: 'numpad',
          prompt: 'Tính lần lượt theo chiều mũi tên rồi điền số thích hợp vào ô dấu ?:',
          answer: String(v3),
          mathCheck: { a: v2, b: d3, op: '+', expected: v3 },
          visual: {
            type: 'arrow-chain',
            start: s0,
            steps: [
              { op: `+${d1}`, value: '' },
              { op: `+${d2}`, value: '' },
              { op: `+${d3}`, value: '?' },
            ],
          },
          hints: [
            `Ô thứ nhất sau mũi tên: ${s0} + ${d1} = ${v1}.`,
            `Ô thứ hai: ${v1} + ${d2} = ${v2}.`,
            `Tính tiếp ${v2} + ${d3} để điền vào ô ? nhé!`,
          ],
          explanation: `${s0} + ${d1} = ${v1}; ${v1} + ${d2} = ${v2}; ${v2} + ${d3} = ${v3}.`,
          source: 'generated',
        };
      }

      // Chuỗi 2 chữ số KHÔNG NHỚ / KHÔNG MƯỢN trong phạm vi 100
      for (let tries = 0; tries < 40; tries++) {
        const s0 = randInt(4, 7) * 10 + randInt(2, 8);
        const d1 = randInt(1, 2) * 10 + randInt(0, 9 - (s0 % 10));
        const v1 = s0 + d1;
        if (!hasNoCarry2D(s0, d1, '+') || v1 > 99) continue;

        const subT = randInt(2, Math.floor(v1 / 10) - 1);
        const subO = randInt(0, v1 % 10);
        const d2 = subT * 10 + subO;
        const v2 = v1 - d2;
        if (d2 < 11 || !hasNoCarry2D(v1, d2, '-')) continue;

        const addT = randInt(1, Math.min(4, 9 - Math.floor(v2 / 10)));
        const addO = randInt(1, Math.max(1, 9 - (v2 % 10)));
        const d3 = addT * 10 + addO;
        if (!hasNoCarry2D(v2, d3, '+')) continue;
        const v3 = v2 + d3;

        return {
          id: uid('m2b2ac2'),
          templateId: 'm2_b2_arrow_chain_gk1',
          signature: sig('m2_ac_g1b', [s0, d1, d2, d3]),
          termTag: 'gk1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Chuỗi mũi tên phép tính (không nhớ)',
          level: 2,
          kind: 'numpad',
          prompt: 'Tính lần lượt theo từng mũi tên rồi điền số vào ô dấu ?:',
          answer: String(v3),
          mathCheck: { a: v2, b: d3, op: '+', expected: v3 },
          visual: {
            type: 'arrow-chain',
            start: s0,
            steps: [
              { op: `+${d1}`, value: '' },
              { op: `-${d2}`, value: '' },
              { op: `+${d3}`, value: '?' },
            ],
          },
          hints: [
            `Bước 1: ${s0} + ${d1} = ${v1}.`,
            `Bước 2: ${v1} - ${d2} = ${v2}.`,
            `Bước 3: Tính ${v2} + ${d3} để ra ô ? nhé!`,
          ],
          explanation: `${s0} + ${d1} = ${v1}; ${v1} - ${d2} = ${v2}; ${v2} + ${d3} = ${v3}.`,
          source: 'generated',
        };
      }
      return {
        id: uid('m2b2acf'),
        templateId: 'm2_b2_arrow_chain_gk1',
        signature: sig('m2_ac_g1b', [64, 23, 45, 16]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Chuỗi mũi tên phép tính (không nhớ)',
        level: 2,
        kind: 'numpad',
        prompt: 'Tính lần lượt theo từng mũi tên rồi điền số vào ô dấu ?:',
        answer: '58',
        mathCheck: { a: 42, b: 16, op: '+', expected: 58 },
        visual: {
          type: 'arrow-chain',
          start: 64,
          steps: [
            { op: '+23', value: '' },
            { op: '-45', value: '' },
            { op: '+16', value: '?' },
          ],
        },
        hints: ['Bước 1: 64 + 23 = 87.', 'Bước 2: 87 - 45 = 42.', 'Bước 3: Tính 42 + 16 nhé!'],
        explanation: '64 + 23 = 87; 87 - 45 = 42; 42 + 16 = 58.',
        source: 'generated',
      };
    },
  },

  // 6. m2_b2_seq_const_step_gk1
  {
    id: 'm2_b2_seq_const_step_gk1',
    trackId: 'track-2',
    level: 2,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const step = pick([2, 3, 4, 5, -2]);
      const start = step > 0 ? randInt(10, 55) : randInt(32, 88);
      const seq = [start, start + step, start + step * 2, start + step * 3];
      const hideIdx = pick([2, 3]);
      const ans = seq[hideIdx];
      const shown = seq.map((v, i) => (i === hideIdx ? '?' : String(v))).join('; ');
      return {
        id: uid('m2b2sq'),
        templateId: 'm2_b2_seq_const_step_gk1',
        signature: sig('m2_seqg1', [start, step, hideIdx]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Dãy số cách đều (phạm vi 100)',
        level: 2,
        kind: 'numpad',
        prompt: `Cho dãy số theo quy luật: ${shown}. Số thích hợp điền vào dấu ? là:`,
        answer: String(ans),
        mathCheck: { a: seq[hideIdx - 1], b: Math.abs(step), op: step > 0 ? '+' : '-', expected: ans },
        hints: [
          `So sánh hai số liền nhau đầu tiên (${seq[0]} và ${seq[1]}): mỗi bước ${step > 0 ? `tăng thêm ${step}` : `giảm đi ${Math.abs(step)}`}.`,
          `Áp dụng quy luật đó từ số đứng ngay trước dấu ? là ${seq[hideIdx - 1]}.`,
          `Tính ${seq[hideIdx - 1]} ${step > 0 ? `+ ${step}` : `- ${Math.abs(step)}`} nhé!`,
        ],
        explanation: `Quy luật mỗi số ${step > 0 ? `tăng ${step}` : `giảm ${Math.abs(step)}`} đơn vị → ? = ${seq[hideIdx - 1]} ${step > 0 ? `+ ${step}` : `- ${Math.abs(step)}`} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 7. m2_b3_sum_change_gk1
  {
    id: 'm2_b3_sum_change_gk1',
    trackId: 'track-2',
    level: 3,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const isInc = Math.random() < 0.5;
      const t = randInt(3, 8);
      const o = isInc ? randInt(0, 5) : randInt(4, 9);
      const sum = t * 10 + o;
      const k = isInc ? randInt(2, 9 - o) : randInt(2, o);
      const ans = isInc ? sum + k : sum - k;
      return {
        id: uid('m2b3sc'),
        templateId: 'm2_b3_sum_change_gk1',
        signature: sig('m2_sumchg', [sum, isInc ? k : -k]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thay đổi tổng khi tăng/giảm một số hạng',
        level: 3,
        kind: 'numpad',
        prompt: `Trong một phép cộng có tổng bằng ${sum}, nếu giữ nguyên một số hạng và ${isInc ? 'tăng' : 'giảm'} số hạng kia đi ${k} đơn vị thì tổng mới bằng bao nhiêu?`,
        answer: String(ans),
        mathCheck: { a: sum, b: k, op: isInc ? '+' : '-', expected: ans },
        hints: [
          `Khi một số hạng ${isInc ? 'tăng thêm' : 'giảm đi'} ${k} đơn vị và số hạng kia giữ nguyên, tổng cũng ${isInc ? 'tăng thêm' : 'giảm đi'} đúng ${k} đơn vị.`,
          `Không cần tìm từng số hạng đâu, chỉ cần lấy tổng cũ ${isInc ? 'cộng' : 'trừ'} ${k}!`,
          `Tính nhẩm ${sum} ${isInc ? '+' : '-'} ${k} nhé!`,
        ],
        explanation: `Tổng mới bằng: ${sum} ${isInc ? '+' : '-'} ${k} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 8. m3_b1_unit_lit_kg_chain
  {
    id: 'm3_b1_unit_lit_kg_chain',
    trackId: 'track-3',
    level: 1,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const unit = pick(['l', 'kg']);
      const use20 = Math.random() < 0.45;
      if (use20) {
        const a = randInt(4, 9);
        const b = randInt(3, 8);
        const mid = a + b;
        const c = randInt(2, Math.min(7, mid - 2));
        const ans = mid - c;
        return {
          id: uid('m3b1ul1'),
          templateId: 'm3_b1_unit_lit_kg_chain',
          signature: sig('m3_ulk_20', [unit, a, b, c]),
          termTag: 'gk1',
          subject: 'math',
          trackId: 'track-3',
          topic: `Tính chuỗi có đơn vị ${unit === 'l' ? 'lít' : 'ki-lô-gam'}`,
          level: 1,
          kind: 'numpad',
          prompt: `Tính giá trị biểu thức có đơn vị đo: ${a} ${unit} + ${b} ${unit} - ${c} ${unit} = ? ${unit}`,
          answer: String(ans),
          unit,
          mathCheck: { a: mid, b: c, op: '-', expected: ans },
          hints: [
            `Tính lần lượt từ trái sang phải: ${a} + ${b} = ${mid} ${unit}.`,
            `Sau đó lấy ${mid} trừ tiếp ${c}.`,
            `Tính nhẩm ${mid} - ${c} nhé!`,
          ],
          explanation: `${a} ${unit} + ${b} ${unit} - ${c} ${unit} = ${mid} ${unit} - ${c} ${unit} = ${ans} ${unit}.`,
          source: 'generated',
        };
      }
      // 2 chữ số không nhớ/mượn
      const t1 = randInt(4, 8);
      const o1 = randInt(4, 8);
      const a = t1 * 10 + o1;
      const t2 = randInt(1, t1 - 2);
      const o2 = randInt(1, o1 - 1);
      const b = t2 * 10 + o2;
      const mid = a - b;
      const t3 = randInt(1, Math.min(3, 9 - Math.floor(mid / 10)));
      const o3 = randInt(1, Math.max(1, 9 - (mid % 10)));
      const c = t3 * 10 + o3;
      const ans = mid + c;
      return {
        id: uid('m3b1ul2'),
        templateId: 'm3_b1_unit_lit_kg_chain',
        signature: sig('m3_ulk_100', [unit, a, b, c]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-3',
        topic: `Tính chuỗi có đơn vị ${unit === 'l' ? 'lít' : 'ki-lô-gam'}`,
        level: 1,
        kind: 'numpad',
        prompt: `Tính giá trị biểu thức: ${a} ${unit} - ${b} ${unit} + ${c} ${unit} = ? ${unit}`,
        answer: String(ans),
        unit,
        mathCheck: { a: mid, b: c, op: '+', expected: ans },
        hints: [
          `Tính phép trừ bên trái trước: ${a} - ${b} = ${mid} ${unit}.`,
          `Sau đó cộng thêm ${c} ${unit}.`,
          `Tính ${mid} + ${c} nhé!`,
        ],
        explanation: `${a} - ${b} + ${c} = ${mid} + ${c} = ${ans} (${unit}).`,
        source: 'generated',
      };
    },
  },

  // 9. m3_b2_word_no_carry_2step
  {
    id: 'm3_b2_word_no_carry_2step',
    trackId: 'track-3',
    level: 2,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const contexts = [
        { g1: 'Tổ Một', g2: 'Tổ Hai', item: 'ki-lô-gam giấy vụn', unit: 'kg', verb: 'nhặt được' },
        { g1: 'Thùng thứ nhất', g2: 'Thùng thứ hai', item: 'lít dầu', unit: 'lít', verb: 'đựng' },
        { g1: 'Bao gạo thứ nhất', g2: 'Bao gạo thứ hai', item: 'ki-lô-gam gạo', unit: 'kg', verb: 'nặng' },
      ];
      const ctx = pick(contexts);
      const isMore = Math.random() < 0.5;
      if (isMore) {
        const o1 = randInt(1, 3);
        const t1 = randInt(2, 4);
        const v1 = t1 * 10 + o1;
        const diff = randInt(1, 2) * 10 + randInt(1, 4 - o1);
        const v2 = v1 + diff;
        const total = v1 + v2;
        if (hasNoCarry2D(v1, diff, '+') && hasNoCarry2D(v1, v2, '+')) {
          return {
            id: uid('m3b2nc1'),
            templateId: 'm3_b2_word_no_carry_2step',
            signature: sig('m3_nc2s_m', [v1, diff]),
            termTag: 'gk1',
            subject: 'math',
            trackId: 'track-3',
            topic: 'Lời văn 2 bước không nhớ',
            level: 2,
            kind: 'numpad',
            prompt: `${ctx.g1} ${ctx.verb} ${v1} ${ctx.item}. ${ctx.g2} ${ctx.verb} nhiều hơn ${ctx.g1.toLowerCase()} ${diff} ${ctx.unit}. Hỏi cả hai ${ctx.verb} tất cả bao nhiêu ${ctx.item}?`,
            answer: String(total),
            unit: ctx.unit,
            mathCheck: { a: v1, b: v2, op: '+', expected: total },
            steps: [
              {
                label: `Bước 1 — ${ctx.g2} ${ctx.verb} số ${ctx.unit} là`,
                answer: String(v2),
                unit: ctx.unit,
                points: 1.0,
                mathCheck: { a: v1, b: diff, op: '+', expected: v2 },
              },
              {
                label: `Bước 2 — Cả hai ${ctx.verb} tất cả`,
                answer: String(total),
                unit: ctx.unit,
                points: 1.0,
                mathCheck: { a: v1, b: v2, op: '+', expected: total },
              },
            ],
            hints: [
              `Bước 1 tìm phần của ${ctx.g2}: ${v1} + ${diff} = ${v2} (${ctx.unit}).`,
              `Bước 2 cộng cả hai phần lại.`,
              `Tính ${v1} + ${v2} nhé!`,
            ],
            explanation: `Bước 1: ${ctx.g2} có ${v1} + ${diff} = ${v2} (${ctx.unit}). Bước 2: Cả hai có ${v1} + ${v2} = ${total} (${ctx.unit}).`,
            source: 'generated',
          };
        }
      }
      // Nhánh ít hơn rồi thêm vào (không nhớ / không mượn)
      const t1 = randInt(3, 6);
      const o1 = randInt(5, 8);
      const v1 = t1 * 10 + o1;
      const diff = randInt(1, 2) * 10 + randInt(1, o1 - 2);
      const v2 = v1 - diff;
      const extra = randInt(1, 2) * 10 + randInt(1, Math.max(1, 9 - (v2 % 10)));
      const finalAns = v2 + extra;
      return {
        id: uid('m3b2nc2'),
        templateId: 'm3_b2_word_no_carry_2step',
        signature: sig('m3_nc2s_l', [v1, diff, extra]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn 2 bước ít hơn rồi thêm (không nhớ)',
        level: 2,
        kind: 'numpad',
        prompt: `${ctx.g1} ${ctx.verb} ${v1} ${ctx.item}. ${ctx.g2} ${ctx.verb} ít hơn ${ctx.g1.toLowerCase()} ${diff} ${ctx.unit}. Hỏi nếu ${ctx.g2.toLowerCase()} có thêm ${extra} ${ctx.unit} nữa thì được bao nhiêu ${ctx.unit}?`,
        answer: String(finalAns),
        unit: ctx.unit,
        mathCheck: { a: v2, b: extra, op: '+', expected: finalAns },
        steps: [
          {
            label: `Bước 1 — Lúc đầu ${ctx.g2.toLowerCase()} có số ${ctx.unit} là`,
            answer: String(v2),
            unit: ctx.unit,
            points: 1.0,
            mathCheck: { a: v1, b: diff, op: '-', expected: v2 },
          },
          {
            label: `Bước 2 — Sau khi thêm ${extra} ${ctx.unit} thì được`,
            answer: String(finalAns),
            unit: ctx.unit,
            points: 1.0,
            mathCheck: { a: v2, b: extra, op: '+', expected: finalAns },
          },
        ],
        hints: [
          `Bước 1 tìm số ${ctx.unit} của ${ctx.g2}: ${v1} - ${diff} = ${v2} (${ctx.unit}).`,
          `Bước 2 cộng thêm ${extra} ${ctx.unit}.`,
          `Tính ${v2} + ${extra} nhé!`,
        ],
        explanation: `Bước 1: ${ctx.g2} có ${v1} - ${diff} = ${v2} (${ctx.unit}). Bước 2: Sau khi thêm được ${v2} + ${extra} = ${finalAns} (${ctx.unit}).`,
        source: 'generated',
      };
    },
  },

  // 10. m4_b2_count_quad_strip_grid
  {
    id: 'm4_b2_count_quad_strip_grid',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const isGrid = Math.random() < 0.5;
      const variant = isGrid ? 'grid-2x2' : 'strip-3';
      const ans = QUAD_VARIANT_ANSWERS[variant];
      return {
        id: uid('m4b2qg'),
        templateId: 'm4_b2_count_quad_strip_grid',
        signature: sig('m4_qsg', [variant]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đếm hình chữ nhật / tứ giác ghép',
        level: 2,
        kind: 'numpad',
        prompt: isGrid
          ? 'Quan sát hình chữ nhật lớn được chia thành 4 ô nhỏ bên dưới (nhớ tính cả các hình ghép!). Có tất cả bao nhiêu hình chữ nhật?'
          : 'Quan sát dãy 3 hình chữ nhật ghép liền bên dưới (nhớ tính cả các hình ghép!). Có tất cả bao nhiêu hình chữ nhật?',
        answer: String(ans),
        unit: 'hình',
        visual: {
          type: 'quad-count',
          variant,
          showLabels: true,
        },
        hints: isGrid
          ? [
              'Đếm hình đơn trước: có 4 hình chữ nhật nhỏ (1, 2, 3, 4).',
              'Đếm hình ghép từ 2 ô: ghép ngang được 2 hình (1+2, 3+4); ghép dọc được 2 hình (1+3, 2+4).',
              'Đừng quên cộng thêm 1 hình chữ nhật lớn ngoài cùng (4 + 4 + 1)!',
            ]
          : [
              'Đếm hình đơn trước: có 3 hình nhỏ (1, 2, 3).',
              'Đếm hình ghép từ 2 ô cạnh nhau: (1+2) và (2+3) → được 2 hình.',
              'Cộng thêm 1 hình chữ nhật lớn gồm cả 3 ô (3 + 2 + 1) nhé!',
            ],
        explanation: isGrid
          ? 'Có 4 hình đơn + 2 hình ghép ngang + 2 hình ghép dọc + 1 hình lớn = 9 hình chữ nhật.'
          : 'Có 3 hình đơn + 2 hình ghép đôi + 1 hình lớn = 6 hình chữ nhật.',
        source: 'generated',
      };
    },
  },

  // 11. m4_b3_count_tri_interior
  {
    id: 'm4_b3_count_tri_interior',
    trackId: 'track-4',
    level: 3,
    termTag: 'gk1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const ans = TRIANGLE_VARIANT_ANSWERS['interior-median'];
      return {
        id: uid('m4b3ti'),
        templateId: 'm4_b3_count_tri_interior',
        signature: sig('m4_tri_int', [8]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đếm hình tam giác ghép nâng cao',
        level: 3,
        kind: 'numpad',
        prompt: 'Quan sát kỹ hình tam giác ABC có điểm O bên trong dưới đây. Hỏi có tất cả bao nhiêu hình tam giác?',
        answer: String(ans),
        unit: 'hình',
        visual: {
          type: 'triangle-count',
          variant: 'interior-median',
          showLabels: true,
        },
        hints: [
          'Đếm 4 tam giác nhỏ đơn lẻ trước: AOB, AOC, BOD, COD.',
          'Đếm các tam giác ghép từ 2 mảnh: ABD (trái), ACD (phải), và OBC (ở dưới đáy).',
          'Cộng thêm tam giác lớn ngoài cùng ABC nữa (4 + 3 + 1) nhé!',
        ],
        explanation: 'Gồm 4 tam giác đơn (AOB, AOC, BOD, COD) + 3 tam giác ghép đôi (ABD, ACD, OBC) + 1 tam giác lớn (ABC) = 8 hình tam giác.',
        source: 'generated',
      };
    },
  },
];

/* ============================================================
   B. 18 TEMPLATE CUỐI HK1 (`termTag: "ck1"`)
   ============================================================ */

const CK1_TEMPLATES = [
  // 12. m1_b2_col_100_minus_2d
  {
    id: 'm1_b2_col_100_minus_2d',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const subType = pick(['100-minus', 'round-sub', 'sum-round-tens', 'add-1digit-carry']);
      if (subType === '100-minus') {
        const b = randInt(12, 88);
        if (b % 10 === 0) return this.build();
        const ans = 100 - b;
        return {
          id: uid('m1b2c100'),
          templateId: 'm1_b2_col_100_minus_2d',
          signature: sig('m1_100m', [b]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Phép trừ 100 trừ số có 2 chữ số',
          level: 2,
          kind: 'numpad',
          prompt: `Đặt tính rồi tính cẩn thận: 100 - ${b} = ?`,
          answer: String(ans),
          mathCheck: { a: 100, b, op: '-', expected: ans },
          columnMeta: { a: 100, b, op: '-', carry: true },
          visual: { type: 'column-card', a: 100, b, op: '-', showAnswer: false },
          hints: [
            `Hàng đơn vị: 0 không trừ được ${b % 10}, lấy 10 - ${b % 10} = ${ans % 10}, viết ${ans % 10} nhớ mượn 1.`,
            `Hàng chục: trả 1 sang ${Math.floor(b / 10)} thành ${Math.floor(b / 10) + 1}, lấy 10 - ${Math.floor(b / 10) + 1}.`,
            `Thử cộng ngược đáp án với ${b} xem có tròn 100 không nhé!`,
          ],
          explanation: `100 - ${b} = ${ans} (thử lại: ${ans} + ${b} = 100).`,
          source: 'generated',
        };
      }
      if (subType === 'round-sub') {
        const a = randInt(4, 9) * 10;
        const b = randInt(1, Math.floor(a / 10) - 2) * 10 + randInt(2, 9);
        const ans = a - b;
        return {
          id: uid('m1b2rs'),
          templateId: 'm1_b2_col_100_minus_2d',
          signature: sig('m1_rsub', [a, b]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Trừ số tròn chục cho số có 2 chữ số',
          level: 2,
          kind: 'numpad',
          prompt: `Đặt tính rồi tính: ${a} - ${b} = ?`,
          answer: String(ans),
          mathCheck: { a, b, op: '-', expected: ans },
          columnMeta: { a, b, op: '-', carry: true },
          visual: { type: 'column-card', a, b, op: '-', showAnswer: false },
          hints: [
            `Hàng đơn vị: 10 - ${b % 10} = ${ans % 10}, nhớ mượn 1 sang hàng chục.`,
            `Hàng chục: ${a / 10} - (${Math.floor(b / 10)} + 1).`,
            `Thử cộng ngược với ${b} xem có đúng bằng ${a} không!`,
          ],
          explanation: `${a} - ${b} = ${ans}.`,
          source: 'generated',
        };
      }
      if (subType === 'sum-round-tens') {
        const o1 = randInt(2, 8);
        const o2 = 10 - o1;
        const t1 = randInt(2, 6);
        const t2 = randInt(1, 9 - t1);
        const a = t1 * 10 + o1;
        const b = t2 * 10 + o2;
        const ans = a + b;
        return {
          id: uid('m1b2sr'),
          templateId: 'm1_b2_col_100_minus_2d',
          signature: sig('m1_srt', [a, b], true),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Cộng có nhớ ra số tròn chục / 100',
          level: 2,
          kind: 'numpad',
          prompt: `Đặt tính rồi tính: ${a} + ${b} = ?`,
          answer: String(ans),
          mathCheck: { a, b, op: '+', expected: ans },
          columnMeta: { a, b, op: '+', carry: true },
          visual: { type: 'column-card', a, b, op: '+', showAnswer: false },
          hints: [
            `Hàng đơn vị: ${o1} + ${o2} = 10, viết 0 nhớ 1 sang hàng chục.`,
            `Hàng chục: ${t1} + ${t2} + 1 nhớ.`,
            `Ghép kết quả hàng chục và chữ số 0 ở hàng đơn vị nhé!`,
          ],
          explanation: `${a} + ${b} = ${ans}.`,
          source: 'generated',
        };
      }
      // Cộng 2 chữ số với 1 chữ số có nhớ (vd 58 + 4)
      const o1 = randInt(4, 9);
      const b = randInt(10 - o1, 9);
      const t1 = randInt(2, 8);
      const a = t1 * 10 + o1;
      const ans = a + b;
      return {
        id: uid('m1b2a1'),
        templateId: 'm1_b2_col_100_minus_2d',
        signature: sig('m1_a1c', [a, b]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Cộng số 2 chữ số với 1 chữ số có nhớ',
        level: 2,
        kind: 'numpad',
        prompt: `Đặt tính rồi tính: ${a} + ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '+', expected: ans },
        columnMeta: { a, b, op: '+', carry: true },
        visual: { type: 'column-card', a, b, op: '+', showAnswer: false },
        hints: [
          `Cẩn thận đặt số ${b} thẳng cột hàng đơn vị (dưới chữ số ${o1}).`,
          `Hàng đơn vị: ${o1} + ${b} = ${o1 + b}, viết ${ans % 10} nhớ 1.`,
          `Cộng thêm 1 nhớ vào hàng chục ${t1} nhé!`,
        ],
        explanation: `${a} + ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 13. m1_b2_compare_4_expr_100
  {
    id: 'm1_b2_compare_4_expr_100',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck1',
    kind: 'mcq',
    build() {
      const wantMax = Math.random() < 0.5;
      const items = [];
      const usedVals = new Set();
      let guard = 0;
      while (items.length < 4 && guard < 80) {
        guard += 1;
        const isAdd = items.length % 2 === 0;
        let a;
        let b;
        let val;
        if (isAdd) {
          const o1 = randInt(4, 9);
          const o2 = randInt(10 - o1, 9);
          const t1 = randInt(1, 5);
          const t2 = randInt(1, 8 - t1);
          a = t1 * 10 + o1;
          b = t2 * 10 + o2;
          val = a + b;
        } else {
          const o1 = randInt(0, 6);
          const o2 = randInt(o1 + 1, 9);
          const t2 = randInt(1, 5);
          const t1 = randInt(t2 + 2, 9);
          a = t1 * 10 + o1;
          b = t2 * 10 + o2;
          val = a - b;
        }
        if (usedVals.has(val) || val < 12 || val > 99) continue;
        usedVals.add(val);
        items.push({ text: `${a} ${isAdd ? '+' : '-'} ${b}`, val });
      }
      const best = items.reduce((acc, cur) =>
        wantMax ? (cur.val > acc.val ? cur : acc) : cur.val < acc.val ? cur : acc
      );
      return {
        id: uid('m1b2c4'),
        templateId: 'm1_b2_compare_4_expr_100',
        signature: sig('m1_cmp4', [wantMax ? 1 : 0, ...items.map((x) => x.val).sort((x, y) => x - y)]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'So sánh kết quả 4 phép tính phạm vi 100',
        level: 2,
        kind: 'mcq',
        prompt: `Trong 4 phép tính dưới đây, phép tính nào có kết quả ${wantMax ? 'LỚN NHẤT' : 'BÉ NHẤT'}?`,
        options: shuffle(items.map((x) => x.text)),
        answer: best.text,
        hints: [
          'Tính nhanh từng phép tính rồi ghi nháp kết quả bên cạnh.',
          `Kết quả lần lượt là: ${items.map((x) => `${x.text} = ${x.val}`).join('; ')}.`,
          `So sánh 4 kết quả vừa tính để chọn phép tính có giá trị ${wantMax ? 'lớn nhất' : 'bé nhất'}!`,
        ],
        explanation: `${items.map((x) => `${x.text} = ${x.val}`).join('; ')} → phép tính có kết quả ${wantMax ? 'lớn nhất' : 'bé nhất'} là ${best.text} (= ${best.val}).`,
        source: 'generated',
      };
    },
  },

  // 14. m1_b3_diff_2d_from_3_digits_zero
  {
    id: 'm1_b3_diff_2d_from_3_digits_zero',
    trackId: 'track-1',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const d1 = randInt(2, 6);
      const d2 = randInt(d1 + 1, 9);
      const max2d = d2 * 10 + d1;
      const min2d = d1 * 10; // hàng chục khác 0, hàng đơn vị là 0!
      const diff = max2d - min2d;
      const shown = shuffle([0, d1, d2]);
      return {
        id: uid('m1b3d2'),
        templateId: 'm1_b3_diff_2d_from_3_digits_zero',
        signature: sig('m1_d2z', [d1, d2]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Hiệu số lớn nhất & bé nhất 2 chữ số có thẻ 0',
        level: 3,
        kind: 'numpad',
        prompt: `Từ ba thẻ số [${shown.join('], [')}], lập số LỚN NHẤT và số BÉ NHẤT có hai chữ số khác nhau. Tính hiệu của hai số đó:`,
        answer: String(diff),
        mathCheck: { a: max2d, b: min2d, op: '-', expected: diff },
        steps: [
          {
            label: 'Bước 1 — Số bé nhất có hai chữ số khác nhau ghép được là',
            answer: String(min2d),
            unit: '',
            points: 1.0,
          },
          {
            label: `Bước 2 — Hiệu của số lớn nhất (${max2d}) và số bé nhất là`,
            answer: String(diff),
            unit: '',
            points: 1.0,
            mathCheck: { a: max2d, b: min2d, op: '-', expected: diff },
          },
        ],
        hints: [
          `Số lớn nhất có 2 chữ số khác nhau là ${max2d}.`,
          `Cẩn thận chữ số 0 không đứng hàng chục được → số bé nhất là ${min2d}.`,
          `Đặt tính trừ ${max2d} - ${min2d} nhé!`,
        ],
        explanation: `Số lớn nhất là ${max2d}, số bé nhất là ${min2d}. Hiệu là ${max2d} - ${min2d} = ${diff}.`,
        source: 'generated',
      };
    },
  },

  // 15. m1_b4_round_tens_range
  {
    id: 'm1_b4_round_tens_range',
    trackId: 'track-1',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      for (let tries = 0; tries < 40; tries++) {
        const a = randInt(12, 36);
        const low = randInt(35, 58);
        const high = low + randInt(18, 28);
        if (high > 98) continue;
        const sols = [];
        for (let t = 10; t <= 90; t += 10) {
          if (t + a > low && t + a < high) sols.push(t);
        }
        if (sols.length < 2) continue;
        const wantMax = Math.random() < 0.55;
        const ans = wantMax ? Math.max(...sols) : Math.min(...sols);
        return {
          id: uid('m1b4rr'),
          templateId: 'm1_b4_round_tens_range',
          signature: sig('m1_rtr', [wantMax ? 1 : 0, a, low, high]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Thám tử: Tìm số tròn chục trong khoảng',
          level: 4,
          kind: 'numpad',
          prompt: `Tìm số tròn chục ${wantMax ? 'LỚN NHẤT' : 'BÉ NHẤT'} điền vào dấu ? sao cho: ${low} < ? + ${a} < ${high}`,
          answer: String(ans),
          hints: [
            'Các số tròn chục là 10, 20, 30, 40, 50, 60, 70, 80, 90.',
            `Thử cộng lần lượt từng số tròn chục với ${a} xem những số nào cho kết quả lớn hơn ${low} và bé hơn ${high}.`,
            `Các số tròn chục thỏa mãn là ${sols.join(', ')} — chọn số ${wantMax ? 'LỚN NHẤT' : 'BÉ NHẤT'} nhé!`,
          ],
          explanation: `Các số tròn chục thỏa mãn ${low} < ? + ${a} < ${high} là ${sols.join(', ')}. Số ${wantMax ? 'lớn nhất' : 'bé nhất'} là ${ans}.`,
          source: 'generated',
        };
      }
      return {
        id: uid('m1b4rrf'),
        templateId: 'm1_b4_round_tens_range',
        signature: sig('m1_rtr', [1, 15, 40, 68]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Thám tử: Tìm số tròn chục trong khoảng',
        level: 4,
        kind: 'numpad',
        prompt: 'Tìm số tròn chục LỚN NHẤT điền vào dấu ? sao cho: 40 < ? + 15 < 68',
        answer: '50',
        hints: [
          'Thử cộng các số tròn chục 30, 40, 50, 60 với 15.',
          '30 + 15 = 45; 40 + 15 = 55; 50 + 15 = 65 (đều nằm giữa 40 và 68); còn 60 + 15 = 75 bị vượt.',
          'Chọn số tròn chục lớn nhất trong các số 30, 40, 50 nhé!',
        ],
        explanation: '30, 40, 50 đều thỏa mãn; số tròn chục lớn nhất là 50 (50 + 15 = 65 < 68).',
        source: 'generated',
      };
    },
  },

  // 16. m2_b2_arrow_chain_ck1
  {
    id: 'm2_b2_arrow_chain_ck1',
    trackId: 'track-2',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const s0 = randInt(16, 39);
      const d1 = randInt(17, Math.min(48, 88 - s0));
      const v1 = s0 + d1;
      const d2 = randInt(8, Math.min(29, v1 - 12));
      const v2 = v1 - d2;
      const d3 = randInt(7, Math.min(28, 99 - v2));
      const v3 = v2 + d3;
      return {
        id: uid('m2b2acc'),
        templateId: 'm2_b2_arrow_chain_ck1',
        signature: sig('m2_ac_ck1', [s0, d1, d2, d3]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Chuỗi mũi tên có nhớ/mượn phạm vi 100',
        level: 2,
        kind: 'numpad',
        prompt: 'Tính lần lượt theo chiều mũi tên rồi điền số thích hợp vào ô dấu ?:',
        answer: String(v3),
        mathCheck: { a: v2, b: d3, op: '+', expected: v3 },
        visual: {
          type: 'arrow-chain',
          start: s0,
          steps: [
            { op: `+${d1}`, value: '' },
            { op: `-${d2}`, value: '' },
            { op: `+${d3}`, value: '?' },
          ],
        },
        hints: [
          `Bước 1: ${s0} + ${d1} = ${v1}.`,
          `Bước 2: ${v1} - ${d2} = ${v2}.`,
          `Bước 3: Đặt tính ${v2} + ${d3} để tìm số ở ô ? nhé!`,
        ],
        explanation: `${s0} + ${d1} = ${v1}; ${v1} - ${d2} = ${v2}; ${v2} + ${d3} = ${v3}.`,
        source: 'generated',
      };
    },
  },

  // 17. m2_b2_chain_equal_two_sides
  {
    id: 'm2_b2_chain_equal_two_sides',
    trackId: 'track-2',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const a = randInt(18, 49);
      const b = randInt(14, Math.min(42, 95 - a));
      const valA = a + b;
      const c = randInt(15, valA - 12);
      const ans = valA - c;
      return {
        id: uid('m2b2ce'),
        templateId: 'm2_b2_chain_equal_two_sides',
        signature: sig('m2_ceq', [a, b, c]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tìm số chưa biết qua hai đẳng thức',
        level: 2,
        kind: 'numpad',
        prompt: `Biết ${a} + ${b} = A và A = ${c} + ?. Tìm số thích hợp điền vào dấu ?:`,
        answer: String(ans),
        mathCheck: { a: valA, b: c, op: '-', expected: ans },
        hints: [
          `Bước 1: Tính số A trước: A = ${a} + ${b} = ${valA}.`,
          `Bước 2: Thay A = ${valA} vào phép tính thứ hai: ${valA} = ${c} + ?`,
          `Lấy ${valA} trừ đi ${c} để tìm ? nhé!`,
        ],
        explanation: `A = ${a} + ${b} = ${valA}. Vì ${c} + ? = ${valA} nên ? = ${valA} - ${c} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 18. m2_b3_reverse_two_ops_100
  {
    id: 'm2_b3_reverse_two_ops_100',
    trackId: 'track-2',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const addFirst = Math.random() < 0.55;
      if (addFirst) {
        const x = randInt(15, 48);
        const a = randInt(14, Math.min(38, 96 - x));
        const mid = x + a;
        const b = randInt(12, Math.min(35, mid - 12));
        const c = mid - b;
        return {
          id: uid('m2b3rv1'),
          templateId: 'm2_b3_reverse_two_ops_100',
          signature: sig('m2_rev1', [a, b, c]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tính ngược 2 phép tính phạm vi 100',
          level: 3,
          kind: 'numpad',
          prompt: `Tìm một số, biết rằng lấy số đó cộng với ${a} rồi trừ đi ${b} thì được ${c}:`,
          answer: String(x),
          mathCheck: { a: mid, b: a, op: '-', expected: x },
          hints: [
            `Viết sơ đồ: ? → (+ ${a}) → [ô giữa] → (- ${b}) → ${c}.`,
            `Đi ngược từ cuối: trước khi trừ ${b} thì ô giữa là ${c} + ${b} = ${mid}.`,
            `Đi ngược tiếp bước đầu: lấy ${mid} trừ đi ${a} nhé!`,
          ],
          explanation: `Đi ngược từ cuối: ${c} + ${b} = ${mid}; số cần tìm là ${mid} - ${a} = ${x}.`,
          source: 'generated',
        };
      }
      const x = randInt(34, 78);
      const a = randInt(14, x - 12);
      const mid = x - a;
      const b = randInt(12, Math.min(35, 96 - mid));
      const c = mid + b;
      return {
        id: uid('m2b3rv2'),
        templateId: 'm2_b3_reverse_two_ops_100',
        signature: sig('m2_rev2', [a, b, c]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tính ngược 2 phép tính phạm vi 100',
        level: 3,
        kind: 'numpad',
        prompt: `Tìm một số, biết rằng lấy số đó trừ đi ${a} rồi cộng thêm ${b} thì được ${c}:`,
        answer: String(x),
        mathCheck: { a: mid, b: a, op: '+', expected: x },
        hints: [
          `Viết sơ đồ: ? → (- ${a}) → [ô giữa] → (+ ${b}) → ${c}.`,
          `Đi ngược từ cuối: trước khi cộng ${b} thì ô giữa là ${c} - ${b} = ${mid}.`,
          `Đi ngược bước đầu: lấy ${mid} cộng trả lại ${a} nhé!`,
        ],
        explanation: `Đi ngược từ cuối: ${c} - ${b} = ${mid}; số cần tìm là ${mid} + ${a} = ${x}.`,
        source: 'generated',
      };
    },
  },

  // 19. m2_b4_diff_change_trap
  {
    id: 'm2_b4_diff_change_trap',
    trackId: 'track-2',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const mode = pick(['inc-subtrahend', 'dec-subtrahend', 'dec-minuend']);
      const diff = randInt(24, 62);
      const k = randInt(5, 16);
      if (mode === 'inc-subtrahend') {
        const ans = diff - k;
        return {
          id: uid('m2b4dc1'),
          templateId: 'm2_b4_diff_change_trap',
          signature: sig('m2_dchg_is', [diff, k]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Thám tử: Biến đổi hiệu (bẫy ngược chiều)',
          level: 4,
          kind: 'numpad',
          prompt: `Hiệu của hai số là ${diff}. Nếu giữ nguyên số bị trừ và TĂNG số trừ thêm ${k} đơn vị thì hiệu mới bằng bao nhiêu?`,
          answer: String(ans),
          mathCheck: { a: diff, b: k, op: '-', expected: ans },
          hints: [
            `Cẩn thận bẫy nhé! Số trừ tăng thêm nghĩa là mình TRỪ BỚT ĐI NHIỀU HƠN.`,
            `Khi trừ đi nhiều thêm ${k} đơn vị thì phần còn lại (hiệu) sẽ GIẢM đi ${k} đơn vị.`,
            `Tính ${diff} - ${k} để tìm hiệu mới!`,
          ],
          explanation: `Tăng số trừ thêm ${k} thì hiệu giảm đi ${k}: ${diff} - ${k} = ${ans}.`,
          source: 'generated',
        };
      }
      if (mode === 'dec-subtrahend') {
        const ans = diff + k;
        return {
          id: uid('m2b4dc2'),
          templateId: 'm2_b4_diff_change_trap',
          signature: sig('m2_dchg_ds', [diff, k]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Thám tử: Biến đổi hiệu (bẫy ngược chiều)',
          level: 4,
          kind: 'numpad',
          prompt: `Hiệu của hai số là ${diff}. Nếu giữ nguyên số bị trừ và GIẢM số trừ đi ${k} đơn vị thì hiệu mới bằng bao nhiêu?`,
          answer: String(ans),
          mathCheck: { a: diff, b: k, op: '+', expected: ans },
          hints: [
            `Cẩn thận bẫy nhé! Giảm số trừ đi nghĩa là mình trừ bớt ÍT HƠN trước.`,
            `Trừ ít hơn ${k} đơn vị thì phần còn lại (hiệu) sẽ TĂNG thêm ${k} đơn vị.`,
            `Tính ${diff} + ${k} để tìm hiệu mới!`,
          ],
          explanation: `Giảm số trừ đi ${k} thì hiệu tăng thêm ${k}: ${diff} + ${k} = ${ans}.`,
          source: 'generated',
        };
      }
      const ans = diff - k;
      return {
        id: uid('m2b4dc3'),
        templateId: 'm2_b4_diff_change_trap',
        signature: sig('m2_dchg_dm', [diff, k]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thám tử: Biến đổi hiệu khi đổi số bị trừ',
        level: 4,
        kind: 'numpad',
        prompt: `Hiệu của hai số là ${diff}. Nếu giữ nguyên số trừ và bớt ở số bị trừ đi ${k} đơn vị thì hiệu mới bằng bao nhiêu?`,
        answer: String(ans),
        mathCheck: { a: diff, b: k, op: '-', expected: ans },
        hints: [
          `Số bị trừ là số ban đầu đem trừ; khi số ban đầu giảm đi ${k} thì hiệu cũng giảm theo.`,
          `Hiệu mới kém hiệu cũ đúng ${k} đơn vị.`,
          `Tính ${diff} - ${k} nhé!`,
        ],
        explanation: `Giảm số bị trừ đi ${k} thì hiệu giảm đi ${k}: ${diff} - ${k} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 20. m3_b2_tens_word_sub
  {
    id: 'm3_b2_tens_word_sub',
    trackId: 'track-3',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const tens = randInt(5, 9);
      const total = tens * 10;
      const used = randInt(2, tens - 2) * 10 + randInt(2, 9);
      const ans = total - used;
      const bank = [
        { s: `Cô giáo chuẩn bị ${tens} chục món quà, đã phát cho ${used} bạn mỗi bạn 1 món. Hỏi cô giáo còn lại bao nhiêu món quà?`, unit: 'món' },
        { s: `Cửa hàng nhập về ${tens} chục quyển vở, buổi sáng đã bán ${used} quyển. Hỏi cửa hàng còn lại bao nhiêu quyển vở?`, unit: 'quyển' },
        { s: `Mẹ mua ${tens} chục quả trứng, đã dùng hết ${used} quả để làm bánh. Hỏi mẹ còn lại bao nhiêu quả trứng?`, unit: 'quả' },
      ];
      const item = pick(bank);
      return {
        id: uid('m3b2ts'),
        templateId: 'm3_b2_tens_word_sub',
        signature: sig('m3_tens_sub', [tens, used]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn có từ "chục" & trừ có mượn',
        level: 2,
        kind: 'numpad',
        prompt: item.s,
        answer: String(ans),
        unit: item.unit,
        mathCheck: { a: total, b: used, op: '-', expected: ans },
        hints: [
          `Bước 1 đổi "${tens} chục" ra số tròn chục: ${tens} chục = ${total}.`,
          `Còn lại bao nhiêu thì làm phép trừ: ${total} - ${used}.`,
          `Nhớ mượn 1 khi trừ hàng đơn vị của ${total} - ${used} nhé!`,
        ],
        explanation: `Đổi ${tens} chục = ${total}. Số còn lại là: ${total} - ${used} = ${ans} (${item.unit}).`,
        source: 'generated',
      };
    },
  },

  // 21. m3_b4_give_to_equal_diff
  {
    id: 'm3_b4_give_to_equal_diff',
    trackId: 'track-3',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const [n1, n2] = pickTwoDistinctNames();
      const k = randInt(4, 15);
      const ans = k + k;
      const obj = pick([
        { name: 'cái kẹo', unit: 'cái' },
        { name: 'viên bi', unit: 'viên' },
        { name: 'nhãn vở', unit: 'chiếc' },
        { name: 'bông hoa giấy', unit: 'bông' },
      ]);
      return {
        id: uid('m3b4ge'),
        templateId: 'm3_b4_give_to_equal_diff',
        signature: sig('m3_g2eq', [k]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Thám tử: Cho nhau để bằng nhau',
        level: 4,
        kind: 'numpad',
        prompt: `${n1} có nhiều ${obj.name} hơn ${n2}. Nếu ${n1} cho ${n2} đúng ${k} ${obj.name} thì số ${obj.name} của hai bạn bằng nhau. Hỏi lúc đầu ${n1} có nhiều hơn ${n2} bao nhiêu ${obj.name}?`,
        answer: String(ans),
        unit: obj.unit,
        mathCheck: { a: k, b: k, op: '+', expected: ans },
        hints: [
          `Cẩn thận đừng trả lời ${k} nhé! Khi ${n1} cho đi ${k} thì ${n1} GIẢM ${k}, đồng thời ${n2} TĂNG thêm ${k}.`,
          `Hiệu số ban đầu giữa hai bạn gấp đôi số cho đi: bằng ${k} + ${k}.`,
          `Tính nhẩm ${k} + ${k} để chốt đáp án!`,
        ],
        explanation: `${n1} giảm ${k} và ${n2} tăng ${k} mới bằng nhau, nên lúc đầu ${n1} nhiều hơn ${n2} là: ${k} + ${k} = ${ans} (${obj.unit}).`,
        source: 'generated',
      };
    },
  },

  // 22. m3_b4_saw_wood_time_add
  {
    id: 'm3_b4_saw_wood_time_add',
    trackId: 'track-3',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const pieces = randInt(4, 8);
      const cuts = pieces - 1;
      const minsPerCut = 5;
      const ans = cuts * minsPerCut;
      const sumExpr = Array.from({ length: cuts }, () => String(minsPerCut)).join(' + ');
      return {
        id: uid('m3b4sw'),
        templateId: 'm3_b4_saw_wood_time_add',
        signature: sig('m3_saw_add', [pieces]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Thám tử: Cưa gỗ (cộng lặp, không dùng phép nhân)',
        level: 4,
        kind: 'numpad',
        prompt: `Bác thợ mộc cưa một khúc gỗ thành ${pieces} đoạn bằng nhau. Biết mỗi lần cưa mất 5 phút. Hỏi bác thợ mộc cưa xong khúc gỗ đó hết tất cả bao nhiêu phút?`,
        answer: String(ans),
        unit: 'phút',
        hints: [
          `Cẩn thận bẫy nhé! Muốn chia khúc gỗ thành ${pieces} đoạn thì KHÔNG cần tới ${pieces} lần cưa đâu.`,
          `Số lần cưa luôn ít hơn số đoạn đúng 1: ${pieces} - 1 = ${cuts} lần cưa.`,
          `Cộng ${cuts} lần số 5 phút lại (${sumExpr}) nhé!`,
        ],
        explanation: `Để được ${pieces} đoạn cần ${pieces} - 1 = ${cuts} lần cưa. Tổng thời gian: ${sumExpr} = ${ans} (phút).`,
        source: 'generated',
      };
    },
  },

  // 23. m4_b1_time_24h_and_facts
  {
    id: 'm4_b1_time_24h_and_facts',
    trackId: 'track-4',
    level: 1,
    termTag: 'ck1',
    kind: 'mcq',
    smallPool: true,
    build() {
      const bank = [
        { p: '13 giờ còn gọi là mấy giờ?', opts: ['1 giờ chiều', '3 giờ chiều', '1 giờ sáng', '2 giờ chiều'], ans: '1 giờ chiều', h: 'Lấy 13 - 12 để đổi sang giờ buổi chiều.' },
        { p: '15 giờ còn gọi là mấy giờ?', opts: ['3 giờ chiều', '3 giờ sáng', '5 giờ chiều', '1 giờ chiều'], ans: '3 giờ chiều', h: 'Lấy 15 - 12 để đổi sang giờ buổi chiều.' },
        { p: '17 giờ còn gọi là mấy giờ?', opts: ['5 giờ chiều', '7 giờ tối', '5 giờ sáng', '6 giờ chiều'], ans: '5 giờ chiều', h: 'Lấy 17 - 12 để đổi sang giờ buổi chiều.' },
        { p: '20 giờ còn gọi là mấy giờ?', opts: ['8 giờ tối', '10 giờ tối', '8 giờ sáng', '9 giờ tối'], ans: '8 giờ tối', h: 'Lấy 20 - 12 để đổi sang giờ buổi tối.' },
        { p: '21 giờ còn gọi là mấy giờ?', opts: ['9 giờ tối', '11 giờ tối', '9 giờ sáng', '7 giờ tối'], ans: '9 giờ tối', h: 'Lấy 21 - 12 để đổi sang giờ buổi tối.' },
        { p: 'Một ngày có tất cả bao nhiêu giờ?', opts: ['12 giờ', '24 giờ', '60 giờ', '30 giờ'], ans: '24 giờ', h: 'Gồm 12 giờ ban ngày và 12 giờ ban đêm.' },
        { p: 'Một giờ có bao nhiêu phút?', opts: ['30 phút', '45 phút', '60 phút', '100 phút'], ans: '60 phút', h: 'Khi kim phút quay đủ 1 vòng mặt đồng hồ là 60 phút.' },
        { p: 'Tháng 12 có tất cả bao nhiêu ngày?', opts: ['28 ngày', '29 ngày', '30 ngày', '31 ngày'], ans: '31 ngày', h: 'Tháng 12 là tháng cuối năm có đủ 31 ngày.' },
        { p: 'Tháng 4 có tất cả bao nhiêu ngày?', opts: ['28 ngày', '29 ngày', '30 ngày', '31 ngày'], ans: '30 ngày', h: 'Các tháng 4, 6, 9, 11 đều có đúng 30 ngày.' },
      ];
      const it = pick(bank);
      return {
        id: uid('m4b1tf'),
        templateId: 'm4_b1_time_24h_and_facts',
        signature: sig('m4_t24', [it.p.slice(0, 18)]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đổi giờ 24h & kiến thức thời gian',
        level: 1,
        kind: 'mcq',
        prompt: it.p,
        options: shuffle(it.opts),
        answer: it.ans,
        hints: [
          'Nhớ mốc 12 giờ trưa là ranh giới giữa buổi sáng và buổi chiều/tối.',
          it.h,
          'Chọn phương án khớp chính xác nhất nhé!',
        ],
        explanation: `Đáp án đúng là: ${it.ans}.`,
        source: 'generated',
      };
    },
  },

  // 24. m4_b2_clock_plus_1h
  {
    id: 'm4_b2_clock_plus_1h',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck1',
    kind: 'mcq',
    build() {
      const hour = randInt(2, 10);
      const minute = pick([0, 15, 30]);
      const nextHour = hour + 1;
      const fmt = (h, m) => (m === 0 ? `${h} giờ` : `${h} giờ ${m} phút`);
      const ans = fmt(nextHour, minute);
      const otherMin = minute === 15 ? 30 : 15;
      const opts = shuffle([
        ans,
        fmt(hour, minute),
        fmt(nextHour, otherMin),
        fmt(hour - 1, minute),
      ]);
      const [name] = pickTwoDistinctNames();
      return {
        id: uid('m4b2cp'),
        templateId: 'm4_b2_clock_plus_1h',
        signature: sig('m4_clk1h', [hour, minute]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Xem đồng hồ & tính sau đó 1 giờ',
        level: 2,
        kind: 'mcq',
        prompt: `${name} bắt đầu học bài lúc đồng hồ chỉ như hình vẽ. Hỏi SAU ĐÓ 1 GIỜ đồng hồ chỉ mấy giờ?`,
        options: opts,
        answer: ans,
        visual: {
          type: 'clock',
          hour,
          minute,
        },
        hints: [
          `Đọc giờ hiện tại trên đồng hồ trước: kim ngắn qua số ${hour}, kim dài chỉ số ${minute === 0 ? 12 : minute === 15 ? 3 : 6} → ${fmt(hour, minute)}.`,
          'Sau đó 1 giờ thì giữ nguyên số phút và cộng thêm 1 vào số giờ!',
          `Tính ${hour} + 1 giờ rồi chọn đáp án khớp nhé!`,
        ],
        explanation: `Đồng hồ đang chỉ ${fmt(hour, minute)}. Sau đó 1 giờ sẽ chỉ ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 25. m4_b2_calendar_prev_2weeks
  {
    id: 'm4_b2_calendar_prev_2weeks',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const weekday = pick(['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']);
      const isTwoWeeks = Math.random() < 0.6;
      const delta = isTwoWeeks ? 14 : 7;
      const day = isTwoWeeks ? randInt(16, 30) : randInt(9, 28);
      const ans = day - delta;
      return {
        id: uid('m4b2cal'),
        templateId: 'm4_b2_calendar_prev_2weeks',
        signature: sig('m4_calp', [day, delta]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Xem lịch tuần trước / hai tuần trước',
        level: 2,
        kind: 'numpad',
        prompt: `Hôm nay là ${weekday} ngày ${day} tháng 12. Hỏi ${weekday} ${isTwoWeeks ? 'HAI TUẦN TRƯỚC' : 'TUẦN TRƯỚC'} là ngày mấy tháng 12?`,
        answer: String(ans),
        mathCheck: { a: day, b: delta, op: '-', expected: ans },
        hints: [
          isTwoWeeks
            ? '1 tuần có 7 ngày → 2 tuần có 7 + 7 = 14 ngày.'
            : '1 tuần lễ có đúng 7 ngày.',
          `Tìm ngày ở tuần TRƯỚC thì ta thực hiện phép TRỪ ${delta} ngày.`,
          `Tính ${day} - ${delta} để ra ngày cần tìm nhé!`,
        ],
        explanation: `${isTwoWeeks ? 'Hai tuần = 14 ngày' : 'Một tuần = 7 ngày'}. Ngày cần tìm là: ${day} - ${delta} = ngày ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 26. m4_b2_polyline_4_segments
  {
    id: 'm4_b2_polyline_4_segments',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const unit = pick(['cm', 'dm']);
      const s1 = randInt(5, 22);
      const s2 = randInt(4, 20);
      const s3 = randInt(6, 22);
      const s4 = randInt(5, Math.min(20, 95 - s1 - s2 - s3));
      const total = s1 + s2 + s3 + s4;
      return {
        id: uid('m4b2p4'),
        templateId: 'm4_b2_polyline_4_segments',
        signature: sig('m4_poly4', [s1, s2, s3, s4]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Tính độ dài đường gấp khúc 4 đoạn ABCDE',
        level: 2,
        kind: 'numpad',
        prompt: `Tính độ dài đường gấp khúc ABCDE biết AB = ${s1} ${unit}, BC = ${s2} ${unit}, CD = ${s3} ${unit} và DE = ${s4} ${unit}:`,
        answer: String(total),
        unit,
        visual: {
          type: 'polyline',
          points: ['A', 'B', 'C', 'D', 'E'],
          lengths: [s1, s2, s3, s4],
          unit,
        },
        hints: [
          'Độ dài đường gấp khúc bằng tổng độ dài của cả 4 đoạn thẳng.',
          `Cộng hai đoạn đầu trước: ${s1} + ${s2} = ${s1 + s2}; hai đoạn sau: ${s3} + ${s4} = ${s3 + s4}.`,
          `Cộng hai tổng vừa tìm (${s1 + s2} + ${s3 + s4}) nhé!`,
        ],
        explanation: `Độ dài đường gấp khúc ABCDE là: ${s1} + ${s2} + ${s3} + ${s4} = ${total} (${unit}).`,
        source: 'generated',
      };
    },
  },

  // 27. m4_b2_collinear_and_line_types
  {
    id: 'm4_b2_collinear_and_line_types',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck1',
    kind: 'mcq',
    build() {
      const mode = pick(['segments', 'three-collinear', 'line-type']);
      if (mode === 'segments') {
        const n = pick([3, 4]);
        const pts = n === 3 ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];
        const ans = String(COLLINEAR_SEGMENT_ANSWERS[n]);
        const opts = n === 3 ? ['2', '3', '4', '5'] : ['3', '4', '6', '7'];
        return {
          id: uid('m4b2cl1'),
          templateId: 'm4_b2_collinear_and_line_types',
          signature: sig('m4_col_seg', [n]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đếm số đoạn thẳng trên đường thẳng',
          level: 2,
          kind: 'mcq',
          prompt: `Quan sát hình vẽ gồm ${n} điểm ${pts.join(', ')} bên dưới (nhớ tính cả các đoạn thẳng ghép!). Có tất cả bao nhiêu đoạn thẳng?`,
          options: opts,
          answer: ans,
          visual: {
            type: 'collinear',
            mode: 'segments',
            points: pts,
          },
          hints:
            n === 3
              ? [
                  'Đếm các đoạn ngắn trước: AB và BC (2 đoạn).',
                  'Ghép cả hai đoạn lại thành đoạn dài AC.',
                  'Cộng 2 + 1 để chọn số đoạn thẳng đúng nhé!',
                ]
              : [
                  'Đếm 3 đoạn đơn ngắn trước: AB, BC, CD.',
                  'Đếm 2 đoạn ghép đôi: AC, BD; và 1 đoạn dài nhất AD.',
                  'Cộng 3 + 2 + 1 để chọn đáp án!',
                ],
          explanation:
            n === 3
              ? 'Có 3 đoạn thẳng: AB, BC và AC.'
              : 'Có 6 đoạn thẳng: AB, BC, CD, AC, BD và AD.',
          source: 'generated',
        };
      }

      if (mode === 'three-collinear') {
        const sets = [
          { on: ['A', 'B', 'C'], wrongs: ['A, B, D', 'B, D, E', 'A, C, E'] },
          { on: ['M', 'N', 'P'], pts: ['M', 'N', 'P', 'Q', 'K'], wrongs: ['M, N, Q', 'N, Q, K', 'M, P, K'] },
          { on: ['A', 'C', 'D'], pts: ['A', 'B', 'C', 'D', 'E'], wrongs: ['A, B, C', 'B, C, E', 'A, B, E'] },
        ];
        const cfg = pick(sets);
        const ans = cfg.on.join(', ');
        return {
          id: uid('m4b2cl2'),
          templateId: 'm4_b2_collinear_and_line_types',
          signature: sig('m4_col_3pt', [ans]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Nhận biết 3 điểm thẳng hàng',
          level: 2,
          kind: 'mcq',
          prompt: 'Quan sát hình vẽ dưới đây. Ba điểm nào cùng nằm trên một đường thẳng (thẳng hàng)?',
          options: shuffle([ans, ...cfg.wrongs]),
          answer: ans,
          visual: {
            type: 'collinear',
            mode: 'three-collinear',
            points: cfg.pts || ['A', 'B', 'C', 'D', 'E'],
            collinear: cfg.on,
          },
          hints: [
            'Ba điểm thẳng hàng là ba điểm cùng nằm trên một đường thẳng kẻ thẳng tắp.',
            'Nhìn dọc theo đường thẳng màu xanh trong hình xem nó đi qua đúng 3 chấm cam nào.',
            'Đọc tên 3 điểm nằm trên đường thẳng đó rồi chọn đáp án!',
          ],
          explanation: `Ba điểm cùng nằm trên đường thẳng trong hình là ${ans}.`,
          source: 'generated',
        };
      }

      const lt = pick(['segment', 'line', 'curve', 'polyline']);
      const ans = LINE_TYPE_LABELS[lt];
      return {
        id: uid('m4b2cl3'),
        templateId: 'm4_b2_collinear_and_line_types',
        signature: sig('m4_col_lt', [lt]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Phân biệt đoạn thẳng, đường thẳng, đường cong, đường gấp khúc',
        level: 2,
        kind: 'mcq',
        prompt: 'Hình vẽ dưới đây minh họa loại hình nào trong Toán học?',
        options: ['Đoạn thẳng', 'Đường thẳng', 'Đường cong', 'Đường gấp khúc'],
        answer: ans,
        visual: {
          type: 'collinear',
          mode: 'line-type',
          lineType: lt,
        },
        hints: [
          'Đoạn thẳng bị chặn ở đúng 2 chấm đầu mút; Đường thẳng kéo dài vượt ra ngoài 2 điểm.',
          'Đường cong uốn lượn mềm mại; Đường gấp khúc gồm nhiều đoạn thẳng nối tiếp gấp góc.',
          'Đối chiếu đặc điểm của hình vẽ rồi chọn tên gọi đúng nhé!',
        ],
        explanation: `Hình vẽ minh họa đúng đặc điểm của ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 28. m4_b3_count_quad_left_diag
  {
    id: 'm4_b3_count_quad_left_diag',
    trackId: 'track-4',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const ans = QUAD_VARIANT_ANSWERS['trapezoid-left-diag'];
      return {
        id: uid('m4b3ql'),
        templateId: 'm4_b3_count_quad_left_diag',
        signature: sig('m4_quad_ld', [4]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đếm hình tứ giác ghép (tránh nhầm tam giác)',
        level: 3,
        kind: 'numpad',
        prompt: 'Quan sát hình thang ABCD bên dưới (nhớ KHÔNG đếm hình tam giác!). Hỏi có tất cả bao nhiêu hình tứ giác?',
        answer: String(ans),
        unit: 'hình',
        visual: {
          type: 'quad-count',
          variant: 'trapezoid-left-diag',
          showLabels: true,
        },
        hints: [
          'Nửa bên phải MBCN đã là 1 hình tứ giác đơn; còn nửa bên trái bị chia thành 2 hình tam giác.',
          'Ghép 2 tam giác bên trái lại được tứ giác AMND; ghép tam giác MND với MBCN được tứ giác MBCD.',
          'Đừng quên cộng thêm hình thang lớn ABCD bên ngoài (1 + 2 + 1) nhé!',
        ],
        explanation: 'Có đúng 4 hình tứ giác: MBCN, AMND, MBCD và ABCD.',
        source: 'generated',
      };
    },
  },

  // 29. m4_b4_lineup_both_ranks
  {
    id: 'm4_b4_lineup_both_ranks',
    trackId: 'track-4',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const fromFront = randInt(5, 16);
      const fromBack = randInt(5, 16);
      const ans = fromFront + fromBack - 1;
      return {
        id: uid('m4b4lr'),
        templateId: 'm4_b4_lineup_both_ranks',
        signature: sig('m4_lrank', [fromFront, fromBack], true),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Xếp hàng biết thứ tự hai đầu',
        level: 4,
        kind: 'numpad',
        prompt: `Các bạn xếp thành một hàng dọc. ${name} đứng thứ ${fromFront} tính từ đầu hàng và đứng thứ ${fromBack} tính từ cuối hàng. Hỏi hàng đó có tất cả bao nhiêu bạn?`,
        answer: String(ans),
        unit: 'bạn',
        mathCheck: { a: fromFront + fromBack, b: 1, op: '-', expected: ans },
        hints: [
          `Cẩn thận nhé! Nếu cộng thẳng ${fromFront} + ${fromBack} thì bạn ${name} đã bị đếm HAI LẦN (1 lần từ đầu, 1 lần từ cuối).`,
          `Vì ${name} bị đếm lặp 1 lần nên ta phải trừ bớt đi 1.`,
          `Tính ${fromFront} + ${fromBack} - 1 để tìm tổng số bạn nhé!`,
        ],
        explanation: `Tổng số bạn trong hàng là: ${fromFront} + ${fromBack} - 1 = ${ans} (bạn).`,
        source: 'generated',
      };
    },
  },
];

export const HK1_TEMPLATES = [...GK1_TEMPLATES, ...CK1_TEMPLATES];
