/**
 * 36 template Toán Lớp 2 thực chiến Giữa HK2 (17 mẫu `gk2`) & Cuối HK2 (19 mẫu `ck2`).
 * - Chuẩn sách Kết nối tri thức với cuộc sống: dùng `?`, chỉ dùng bảng nhân/chia 2 và 5.
 * - Mọi mẫu đều có `signature`, `termTag`, 3 cấp `hints` KHÔNG lộ đáp số cuối, `explanation`
 *   và được kiểm chứng toán học độc lập.
 */

import { QUAD_VARIANT_ANSWERS, SOLID_SHAPE_NAMES } from '../components/visuals/visualConstants.js';
import { pickTwoDistinctNames } from './storyPools.js';

let _hk2Uid = 1;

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
  _hk2Uid += 1;
  return `${prefix}-${Date.now().toString(36)}-${_hk2Uid}-${randInt(10, 99)}`;
}

function sig(tag, parts = [], commutative = false) {
  const arr = commutative ? [...parts].map(Number).sort((a, b) => a - b) : parts;
  return `${tag}:${arr.join('_')}`;
}

/* ============================================================
   HÀM ĐỌC SỐ TIẾNG VIỆT CHUẨN LỚP 2 (LĂM / MỐT / LINH)
   ============================================================ */

const DIGITS_VI = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

export function readNumberVi(n) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  const parts = [];
  if (h > 0) parts.push(`${DIGITS_VI[h]} trăm`);
  if (t === 0) {
    if (o > 0 && h > 0) parts.push('linh', DIGITS_VI[o]);
    else if (o > 0) parts.push(DIGITS_VI[o]);
  } else if (t === 1) {
    parts.push('mười');
    if (o === 5) parts.push('lăm');
    else if (o > 0) parts.push(DIGITS_VI[o]);
  } else {
    parts.push(`${DIGITS_VI[t]} mươi`);
    if (o === 1) parts.push('mốt');
    else if (o === 5) parts.push('lăm');
    else if (o > 0) parts.push(DIGITS_VI[o]);
  }
  return capitalize(parts.join(' '));
}

function buildReadNumberDistractors(n, correctText) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  const set = new Set([correctText]);
  const add = (s) => {
    const cap = capitalize(s.replace(/\s+/g, ' ').trim());
    if (cap && cap !== correctText) set.add(cap);
  };

  if (t === 0 && o > 0) {
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[o]}`);
    add(`${DIGITS_VI[h]} không ${DIGITS_VI[o]}`);
    add(`${DIGITS_VI[h]} lẻ ${DIGITS_VI[o]}`);
    if (o === 1) add(`${DIGITS_VI[h]} trăm linh mốt`);
    if (o === 5) add(`${DIGITS_VI[h]} trăm linh lăm`);
  } else if (t === 1 && o === 5) {
    add(`${DIGITS_VI[h]} trăm mười năm`);
    add(`${DIGITS_VI[h]} trăm một năm`);
    add(`${DIGITS_VI[h]} trăm một mươi lăm`);
  } else if (t >= 2 && o === 5) {
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[t]} mươi năm`);
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[t]} năm`);
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[t]} lăm`);
  } else if (t >= 2 && o === 1) {
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[t]} mươi một`);
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[t]} một`);
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[t]} mốt`);
  } else {
    add(`${DIGITS_VI[h]} trăm ${DIGITS_VI[t]} ${DIGITS_VI[o]}`);
    add(`${DIGITS_VI[h]} ${DIGITS_VI[t]} ${DIGITS_VI[o]}`);
    add(`${DIGITS_VI[h]} trăm linh ${DIGITS_VI[o]}`);
  }

  return shuffle([...set].slice(0, 4));
}

/* ============================================================
   A. 17 TEMPLATE GIỮA HK2 (`termTag: "gk2"`)
   ============================================================ */

const GK2_TEMPLATES = [
  // 1. m1_b2_read_number_rules
  {
    id: 'm1_b2_read_number_rules',
    trackId: 'track-1',
    level: 2,
    termTag: 'gk2',
    kind: 'mcq',
    build() {
      const ruleKind = pick(['lam', 'mot', 'linh', 'linh1', 'muoi-lam']);
      let n;
      if (ruleKind === 'lam') n = randInt(1, 9) * 100 + randInt(2, 9) * 10 + 5;
      else if (ruleKind === 'mot') n = randInt(1, 9) * 100 + randInt(2, 9) * 10 + 1;
      else if (ruleKind === 'linh') n = randInt(1, 9) * 100 + pick([2, 3, 4, 6, 7, 8, 9]);
      else if (ruleKind === 'linh1') n = randInt(1, 9) * 100 + pick([1, 5]);
      else n = randInt(1, 9) * 100 + 15;

      const ans = readNumberVi(n);
      const opts = buildReadNumberDistractors(n, ans);
      const t = Math.floor((n % 100) / 10);
      const o = n % 10;
      const hint2 =
        t === 0
          ? `Hàng chục là 0 nên đọc là "linh", sau "linh" thì ${o === 1 ? 'đọc "một" (không đọc mốt)' : o === 5 ? 'đọc "năm" (không đọc lăm)' : `đọc "${DIGITS_VI[o]}"`}.`
          : o === 5
            ? `Hàng chục khác 0 và hàng đơn vị là 5 nên đọc là "lăm" (không đọc "năm").`
            : `Hàng chục từ 2 trở lên và hàng đơn vị là 1 nên đọc là "mốt" (không đọc "một").`;
      return {
        id: uid('m1b2rd'),
        templateId: 'm1_b2_read_number_rules',
        signature: sig('m1_read', [n]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Đọc số đến 1000 (quy tắc lăm / mốt / linh)',
        level: 2,
        kind: 'mcq',
        prompt: `Số ${n} đọc đúng theo chuẩn Toán lớp 2 là:`,
        options: opts,
        answer: ans,
        hints: [
          `Tách số ${n} thành 3 hàng: ${Math.floor(n / 100)} trăm, ${t} chục và ${o} đơn vị.`,
          hint2,
          `Ghép đủ chữ "trăm", "${t === 0 ? 'linh' : t === 1 ? 'mười' : 'mươi'}" và hàng đơn vị để chọn đáp án chuẩn!`,
        ],
        explanation: `Số ${n} gồm ${Math.floor(n / 100)} trăm, ${t} chục, ${o} đơn vị → đọc là "${ans}".`,
        source: 'generated',
      };
    },
  },

  // 2. m1_b2_sort_compare_table_ds
  {
    id: 'm1_b2_sort_compare_table_ds',
    trackId: 'track-1',
    level: 2,
    termTag: 'gk2',
    kind: 'mcq',
    build() {
      const contexts = [
        { title: 'Chiều cao 4 tòa nhà', names: ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D'], unit: 'm', hiWord: 'cao nhất', loWord: 'thấp nhất', moreWord: 'cao hơn' },
        { title: 'Độ dài 4 quãng đường', names: ['Đường A', 'Đường B', 'Đường C', 'Đường D'], unit: 'm', hiWord: 'dài nhất', loWord: 'ngắn nhất', moreWord: 'dài hơn' },
        { title: 'Số quyển sách ở 4 kệ', names: ['Kệ A', 'Kệ B', 'Kệ C', 'Kệ D'], unit: 'quyển', hiWord: 'nhiều sách nhất', loWord: 'ít sách nhất', moreWord: 'nhiều sách hơn' },
      ];
      const ctx = pick(contexts);
      const valsSet = new Set();
      while (valsSet.size < 4) valsSet.add(randInt(180, 940));
      const vals = [...valsSet];
      const rows = ctx.names.map((name, i) => ({ name, val: vals[i] }));
      const sorted = [...rows].sort((a, b) => a.val - b.val); // [min, second, third, max]
      const minR = sorted[0];
      const secR = sorted[1];
      const thiR = sorted[2];
      const maxR = sorted[3];

      const askFalse = Math.random() < 0.6;
      const trueStmts = [
        `${maxR.name} ${ctx.hiWord}`,
        `${minR.name} ${ctx.loWord}`,
        `${thiR.name} ${ctx.moreWord} ${secR.name}`,
        `${maxR.name} ${ctx.moreWord} ${thiR.name}`,
      ];
      const falseStmts = [
        `${secR.name} ${ctx.loWord}`,
        `${thiR.name} ${ctx.hiWord}`,
        `${minR.name} ${ctx.moreWord} ${secR.name}`,
        `${secR.name} ${ctx.moreWord} ${maxR.name}`,
      ];

      const answer = askFalse ? falseStmts[0] : trueStmts[0];
      const options = askFalse
        ? shuffle([falseStmts[0], trueStmts[0], trueStmts[1], trueStmts[2]])
        : shuffle([trueStmts[0], falseStmts[0], falseStmts[1], falseStmts[2]]);

      const tableText = rows.map((r) => `${r.name}: ${r.val} ${ctx.unit}`).join('; ');
      return {
        id: uid('m1b2tb'),
        templateId: 'm1_b2_sort_compare_table_ds',
        signature: sig('m1_tbl', [askFalse ? 0 : 1, ...sorted.map((x) => x.val)]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'So sánh & sắp xếp số đến 1000',
        level: 2,
        kind: 'mcq',
        prompt: `${ctx.title}: ${tableText}. Khẳng định nào dưới đây là ${askFalse ? 'SAI' : 'ĐÚNG'}?`,
        options,
        answer,
        hints: [
          `So sánh số có 3 chữ số từ hàng trăm, rồi đến hàng chục và hàng đơn vị.`,
          `Xếp thứ tự từ bé đến lớn: ${minR.name} (${minR.val}) < ${secR.name} (${secR.val}) < ${thiR.name} (${thiR.val}) < ${maxR.name} (${maxR.val}).`,
          `Đối chiếu từng lựa chọn với thứ tự vừa xếp để tìm câu ${askFalse ? 'SAI' : 'ĐÚNG'}!`,
        ],
        explanation: `Thứ tự tăng dần: ${minR.val} (${minR.name}) < ${secR.val} (${secR.name}) < ${thiR.val} (${thiR.name}) < ${maxR.val} (${maxR.name}). Vậy câu ${askFalse ? 'SAI' : 'ĐÚNG'} là "${answer}".`,
        source: 'generated',
      };
    },
  },

  // 3. m1_b3_even_odd_prev_3d
  {
    id: 'm1_b3_even_odd_prev_3d',
    trackId: 'track-1',
    level: 3,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const variant = pick(['even-before-hundred', 'even-before-999', 'odd-after-even', 'even-after-even', 'odd-before-odd']);
      if (variant === 'even-before-hundred') {
        const h = randInt(2, 9);
        const base = h * 100;
        const ans = base - 2;
        return {
          id: uid('m1b3eo1'),
          templateId: 'm1_b3_even_odd_prev_3d',
          signature: sig('m1_eo_h', [base]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Số chẵn / lẻ liền trước – liền sau',
          level: 3,
          kind: 'numpad',
          prompt: `Số CHẴN liền trước của số ${base} là số nào?`,
          answer: String(ans),
          mathCheck: { a: base, b: 2, op: '-', expected: ans },
          hints: [
            `Cẩn thận nhé: số liền trước của ${base} là ${base - 1}, nhưng ${base - 1} là số lẻ!`,
            `Muốn tìm số CHẴN liền trước của một số chẵn, ta bớt đi 2 đơn vị.`,
            `Tính nhẩm ${base} - 2 để chốt đáp án nhé!`,
          ],
          explanation: `Số liền trước ${base} là ${base - 1} (lẻ), nên số chẵn liền trước ${base} là ${base} - 2 = ${ans}.`,
          source: 'generated',
        };
      }
      if (variant === 'even-before-999') {
        return {
          id: uid('m1b3eo2'),
          templateId: 'm1_b3_even_odd_prev_3d',
          signature: sig('m1_eo_999', [999]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Số chẵn / lẻ liền trước – liền sau',
          level: 3,
          kind: 'numpad',
          prompt: 'Số CHẴN liền trước của số lớn nhất có 3 chữ số là số nào?',
          answer: '998',
          mathCheck: { a: 999, b: 1, op: '-', expected: 998 },
          hints: [
            'Số lớn nhất có 3 chữ số là 999 (là số lẻ).',
            'Lùi xuống 1 đơn vị từ 999 sẽ gặp ngay một số chẵn.',
            'Tính 999 - 1 để tìm số chẵn đó!',
          ],
          explanation: 'Số lớn nhất có 3 chữ số là 999. Số chẵn liền trước 999 là 998.',
          source: 'generated',
        };
      }
      if (variant === 'odd-after-even') {
        const base = randInt(12, 48) * 20; // số chẵn tròn chục
        const ans = base + 1;
        return {
          id: uid('m1b3eo3'),
          templateId: 'm1_b3_even_odd_prev_3d',
          signature: sig('m1_eo_oae', [base]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Số chẵn / lẻ liền trước – liền sau',
          level: 3,
          kind: 'numpad',
          prompt: `Số LẺ liền sau của số ${base} là số nào?`,
          answer: String(ans),
          mathCheck: { a: base, b: 1, op: '+', expected: ans },
          hints: [
            `Số ${base} có chữ số tận cùng là 0 nên là số chẵn.`,
            `Số liền sau của số chẵn luôn là số lẻ.`,
            `Cộng thêm 1 vào ${base} để tìm đáp án!`,
          ],
          explanation: `Số lẻ liền sau số chẵn ${base} là ${base} + 1 = ${ans}.`,
          source: 'generated',
        };
      }
      if (variant === 'even-after-even') {
        const base = randInt(101, 495) * 2;
        const ans = base + 2;
        return {
          id: uid('m1b3eo4'),
          templateId: 'm1_b3_even_odd_prev_3d',
          signature: sig('m1_eo_eae', [base]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Số chẵn / lẻ liền trước – liền sau',
          level: 3,
          kind: 'numpad',
          prompt: `Số CHẴN liền sau của số ${base} là số nào?`,
          answer: String(ans),
          mathCheck: { a: base, b: 2, op: '+', expected: ans },
          hints: [
            `${base} đã là số chẵn nên ${base + 1} là số lẻ.`,
            `Hai số chẵn liên tiếp hơn kém nhau 2 đơn vị.`,
            `Cộng thêm 2 vào ${base} để tìm số chẵn kế tiếp!`,
          ],
          explanation: `Số chẵn liền sau ${base} là ${base} + 2 = ${ans}.`,
          source: 'generated',
        };
      }
      const base = randInt(102, 498) * 2 + 1;
      const ans = base - 2;
      return {
        id: uid('m1b3eo5'),
        templateId: 'm1_b3_even_odd_prev_3d',
        signature: sig('m1_eo_obo', [base]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Số chẵn / lẻ liền trước – liền sau',
        level: 3,
        kind: 'numpad',
        prompt: `Số LẺ liền trước của số ${base} là số nào?`,
        answer: String(ans),
        mathCheck: { a: base, b: 2, op: '-', expected: ans },
        hints: [
          `${base} là số lẻ nên số liền trước ngay sát nó (${base - 1}) là số chẵn!`,
          `Hai số lẻ liên tiếp cách nhau đúng 2 đơn vị.`,
          `Lấy ${base} trừ đi 2 để ra số lẻ liền trước nhé!`,
        ],
        explanation: `Số lẻ liền trước ${base} là ${base} - 2 = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 4. m1_b4_odd_even_from_3_cards
  {
    id: 'm1_b4_odd_even_from_3_cards',
    trackId: 'track-1',
    level: 4,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const wantOddMax = Math.random() < 0.55;
      // Chọn 3 thẻ số khác nhau có ít nhất 1 thẻ lẻ và 1 thẻ chẵn (để thực sự có bẫy!)
      for (let tries = 0; tries < 40; tries++) {
        const oddD = pick([1, 3, 5, 7, 9]);
        const evenD = pick([0, 2, 4, 6, 8]);
        const thirdD = randInt(1, 9);
        const cards = [oddD, evenD, thirdD];
        if (new Set(cards).size < 3) continue;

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

        const matching = wantOddMax
          ? perms.filter((v) => v % 2 === 1)
          : perms.filter((v) => v % 2 === 0);
        if (matching.length === 0) continue;

        const ans = wantOddMax ? Math.max(...matching) : Math.min(...matching);
        const allExt = wantOddMax ? Math.max(...perms) : Math.min(...perms);
        // Ưu tiên bộ thẻ có bẫy (tức số cực trị thông thường khác số chẵn/lẻ cần tìm)
        if (ans === allExt && tries < 25) continue;

        const shown = shuffle(cards);
        return {
          id: uid('m1b4oe'),
          templateId: 'm1_b4_odd_even_from_3_cards',
          signature: sig('m1_oe3', [wantOddMax ? 1 : 0, ...[...cards].sort((a, b) => a - b)]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Thám tử: Ghép số chẵn / lẻ từ 3 thẻ',
          level: 4,
          kind: 'numpad',
          prompt: `Từ ba thẻ số [${shown.join('], [')}], hãy ghép thành ${wantOddMax ? 'SỐ LẺ LỚN NHẤT' : 'SỐ CHẴN BÉ NHẤT'} có ba chữ số khác nhau:`,
          answer: String(ans),
          hints: [
            wantOddMax
              ? `Muốn là SỐ LẺ thì chữ số hàng đơn vị bắt buộc phải là chữ số lẻ!`
              : `Muốn là SỐ CHẴN thì chữ số hàng đơn vị bắt buộc phải là chữ số chẵn (và hàng trăm khác 0)!`,
            wantOddMax
              ? `Chọn chữ số lẻ nhỏ hơn giữ cho hàng đơn vị để nhường chữ số lớn nhất đứng ở hàng trăm (${Math.floor(ans / 100)}).`
              : `Đặt chữ số bé nhất khác 0 ở hàng trăm (${Math.floor(ans / 100)}), rồi chọn chữ số chẵn đứng ở hàng đơn vị.`,
            `Ghép đủ 3 hàng Trăm – Chục – Đơn vị và kiểm tra lại xem đã là ${wantOddMax ? 'số lẻ lớn nhất' : 'số chẵn bé nhất'} chưa nhé!`,
          ],
          explanation: `Từ ba thẻ [${shown.join(', ')}], ${wantOddMax ? 'số lẻ lớn nhất' : 'số chẵn bé nhất'} có 3 chữ số khác nhau là ${ans}.`,
          source: 'generated',
        };
      }
      // Fallback chuẩn xác
      return {
        id: uid('m1b4oef'),
        templateId: 'm1_b4_odd_even_from_3_cards',
        signature: sig('m1_oe3', [1, 2, 5, 6]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Thám tử: Ghép số chẵn / lẻ từ 3 thẻ',
        level: 4,
        kind: 'numpad',
        prompt: 'Từ ba thẻ số [5], [6], [2], hãy ghép thành SỐ LẺ LỚN NHẤT có ba chữ số khác nhau:',
        answer: '625',
        hints: [
          'Chỉ có duy nhất thẻ 5 là số lẻ nên 5 bắt buộc đứng ở hàng đơn vị.',
          'Hai thẻ còn lại là 6 và 2: đặt số lớn hơn ở hàng trăm.',
          'Ghép hàng trăm 6, hàng chục 2 và hàng đơn vị 5!',
        ],
        explanation: 'Hàng đơn vị phải là 5 (lẻ), còn lại xếp 6 ở hàng trăm, 2 ở hàng chục → 625.',
        source: 'generated',
      };
    },
  },

  // 5. m2_b1_mul_to_div_match
  {
    id: 'm2_b1_mul_to_div_match',
    trackId: 'track-2',
    level: 1,
    termTag: 'gk2',
    kind: 'mcq',
    smallPool: true,
    build() {
      const base = pick([2, 5]);
      const other = pick([3, 4, 6, 7, 8, 9].filter((x) => x !== base));
      const prod = base * other;
      const ans = `${prod} : ${base} = ${other}`;
      const distractors = [
        `${base} : ${other} = ${prod}`,
        `${prod} : ${other} = ${other}`,
        `${other} : ${base} = ${prod}`,
      ];
      return {
        id: uid('m2b1md'),
        templateId: 'm2_b1_mul_to_div_match',
        signature: sig('m2_m2d', [base, other]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Quan hệ phép nhân và phép chia',
        level: 1,
        kind: 'mcq',
        prompt: `Từ phép nhân ${base} × ${other} = ${prod}, phép chia tương ứng ĐÚNG là:`,
        options: shuffle([ans, ...distractors]),
        answer: ans,
        hints: [
          `Khi đổi phép nhân sang phép chia, TÍCH (${prod}) luôn đứng đầu làm số bị chia!`,
          `Lấy tích (${prod}) chia cho một thừa số sẽ được thừa số kia.`,
          `Tìm phép chia bắt đầu bằng ${prod} và kết quả khớp với ${other}!`,
        ],
        explanation: `Từ ${base} × ${other} = ${prod}, lấy tích chia cho ${base} được ${other}: ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 6. m2_b2_sum_to_mul_order
  {
    id: 'm2_b2_sum_to_mul_order',
    trackId: 'track-2',
    level: 2,
    termTag: 'gk2',
    kind: 'mcq',
    smallPool: true,
    build() {
      // Chuẩn SGK KNTT lớp 2: k lấy n lần -> k × n (gài bẫy n × k!)
      const k = pick([2, 3, 4, 5, 6, 7]);
      const nChoices = k === 2 || k === 5 ? [3, 4, 6, 7, 8] : [2, 5];
      const n = pick(nChoices.filter((x) => x !== k));
      const sumStr = Array.from({ length: n }, () => String(k)).join(' + ');
      const ans = `${k} × ${n}`;
      const opts = shuffle([ans, `${n} × ${k}`, `${k} × ${n - 1}`, `${k} × ${n + 1}`]);
      return {
        id: uid('m2b2so'),
        templateId: 'm2_b2_sum_to_mul_order',
        signature: sig('m2_s2mo', [k, n]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Viết tổng các số hạng bằng nhau thành phép nhân',
        level: 2,
        kind: 'mcq',
        prompt: `Viết tổng ${sumStr} thành phép nhân đúng thứ tự (số hạng × số lần lấy):`,
        options: opts,
        answer: ans,
        hints: [
          `Cẩn thận thứ tự nhé: số hạng lặp lại (${k}) viết TRƯỚC dấu nhân!`,
          `Đếm xem có đúng bao nhiêu số ${k} được cộng với nhau (${n} số).`,
          `"${k} được lấy ${n} lần" viết thành phép nhân nào?`,
        ],
        explanation: `Số ${k} được lấy ${n} lần, viết đúng thứ tự thành phép nhân ${k} × ${n}.`,
        source: 'generated',
      };
    },
  },

  // 7. m2_b2_find_dividend_divisor
  {
    id: 'm2_b2_find_dividend_divisor',
    trackId: 'track-2',
    level: 2,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const mode = pick(['dividend-eq', 'divisor-eq', 'factor-eq', 'dividend-word']);
      const base = pick([2, 5]);
      const q = randInt(2, 10);
      const prod = base * q;

      if (mode === 'dividend-eq') {
        return {
          id: uid('m2b2dd1'),
          templateId: 'm2_b2_find_dividend_divisor',
          signature: sig('m2_fd_1', [base, q]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tìm thành phần phép nhân / chia',
          level: 2,
          kind: 'numpad',
          prompt: `Điền số thích hợp vào ô trống: ? : ${base} = ${q}`,
          answer: String(prod),
          mathCheck: { a: base, b: q, op: '*', expected: prod },
          hints: [
            `Số đứng đầu phép chia là số bị chia (số lớn nhất).`,
            `Muốn tìm số bị chia, lấy thương nhân với số chia.`,
            `Nhẩm bảng nhân ${base} × ${q} nhé!`,
          ],
          explanation: `? = ${q} × ${base} = ${prod}.`,
          source: 'generated',
        };
      }
      if (mode === 'divisor-eq') {
        return {
          id: uid('m2b2dd2'),
          templateId: 'm2_b2_find_dividend_divisor',
          signature: sig('m2_fd_2', [prod, q]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tìm thành phần phép nhân / chia',
          level: 2,
          kind: 'numpad',
          prompt: `Điền số chia thích hợp vào dấu hỏi chấm: ${prod} : ? = ${q}`,
          answer: String(base),
          mathCheck: { a: prod, b: q, op: '/', expected: base },
          hints: [
            `Trong bảng chia lớp 2, số chia ở đây là 2 hoặc 5.`,
            `Thử nhẩm ngược: ${q} nhân với mấy thì bằng ${prod}?`,
            `Kiểm tra lại phép chia ${prod} : ? xem có đúng bằng ${q} không nhé!`,
          ],
          explanation: `Vì ${base} × ${q} = ${prod} nên ${prod} : ${base} = ${q}. Vậy ? = ${base}.`,
          source: 'generated',
        };
      }
      if (mode === 'factor-eq') {
        return {
          id: uid('m2b2dd3'),
          templateId: 'm2_b2_find_dividend_divisor',
          signature: sig('m2_fd_3', [base, q]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tìm thành phần phép nhân / chia',
          level: 2,
          kind: 'numpad',
          prompt: `Điền số thích hợp vào dấu hỏi chấm: ${base} × ? = ${prod}`,
          answer: String(q),
          mathCheck: { a: prod, b: base, op: '/', expected: q },
          hints: [
            `Muốn tìm thừa số chưa biết, lấy tích chia cho thừa số đã biết.`,
            `Nhẩm theo bảng chia ${base}: ${prod} : ${base}.`,
            `Thử nhân ngược lại với ${base} xem có bằng ${prod} không nhé!`,
          ],
          explanation: `? = ${prod} : ${base} = ${q}.`,
          source: 'generated',
        };
      }
      return {
        id: uid('m2b2dd4'),
        templateId: 'm2_b2_find_dividend_divisor',
        signature: sig('m2_fd_4', [base, q]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tìm một số qua phép chia',
        level: 2,
        kind: 'numpad',
        prompt: `Tìm một số biết rằng nếu lấy số đó chia cho ${base} thì được thương là ${q}:`,
        answer: String(prod),
        mathCheck: { a: base, b: q, op: '*', expected: prod },
        hints: [
          `Viết thành phép tính có dấu hỏi: ? : ${base} = ${q}.`,
          `Số cần tìm là số bị chia: lấy thương nhân với số chia.`,
          `Nhẩm phép nhân ${base} × ${q} để tìm ra số đó!`,
        ],
        explanation: `Số cần tìm là: ${q} × ${base} = ${prod}.`,
        source: 'generated',
      };
    },
  },

  // 8. m2_b3_component_word_twist
  {
    id: 'm2_b3_component_word_twist',
    trackId: 'track-2',
    level: 3,
    termTag: 'gk2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const variant = pick(['tens-div5', 'prev-round-div2', 'factor-min2d', 'factor-max1d']);
      if (variant === 'tens-div5') {
        const tens = randInt(2, 5); // 20, 30, 40, 50 -> chia 5 nằm gọn bảng chia 5
        const dividend = tens * 10;
        const ans = dividend / 5;
        return {
          id: uid('m2b3cw1'),
          templateId: 'm2_b3_component_word_twist',
          signature: sig('m2_cw_t5', [tens]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Thành phần phép chia nâng cao',
          level: 3,
          kind: 'numpad',
          prompt: `Biết số bị chia là ${tens} chục, số chia là 5. Tìm thương của hai số đó:`,
          answer: String(ans),
          mathCheck: { a: dividend, b: 5, op: '/', expected: ans },
          hints: [
            `Đổi "${tens} chục" ra số tròn chục trước: đó là ${dividend}.`,
            `Thương = Số bị chia : Số chia.`,
            `Nhẩm bảng chia 5: ${dividend} : 5 để tìm thương nhé!`,
          ],
          explanation: `${tens} chục = ${dividend}. Thương là: ${dividend} : 5 = ${ans}.`,
          source: 'generated',
        };
      }
      if (variant === 'prev-round-div2') {
        const target = pick([20, 30]); // số tròn chục liền trước 20 là 10; liền trước 30 là 20 -> đều <= 20 chuẩn bảng chia 2!
        const dividend = target - 10;
        const ans = dividend / 2;
        return {
          id: uid('m2b3cw2'),
          templateId: 'm2_b3_component_word_twist',
          signature: sig('m2_cw_pr2', [target]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Thành phần phép chia nâng cao',
          level: 3,
          kind: 'numpad',
          prompt: `Số bị chia là số tròn chục liền trước của số ${target}, số chia là 2. Tìm thương của hai số đó:`,
          answer: String(ans),
          mathCheck: { a: dividend, b: 2, op: '/', expected: ans },
          hints: [
            `Cẩn thận nhé: "số tròn chục liền trước của ${target}" là ${dividend} (không phải ${target - 1})!`,
            `Thương = Số bị chia : Số chia = ${dividend} : 2.`,
            `Nhẩm bảng chia 2 với ${dividend} để chốt đáp án!`,
          ],
          explanation: `Số tròn chục liền trước ${target} là ${dividend}. Thương là: ${dividend} : 2 = ${ans}.`,
          source: 'generated',
        };
      }
      if (variant === 'factor-min2d') {
        const base = pick([2, 5]);
        const ans = base * 10;
        return {
          id: uid('m2b3cw3'),
          templateId: 'm2_b3_component_word_twist',
          signature: sig('m2_cw_m2d', [base]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Thành phần phép nhân nâng cao',
          level: 3,
          kind: 'numpad',
          prompt: `Thừa số thứ nhất là ${base}, thừa số thứ hai là số bé nhất có hai chữ số. Tính tích của hai số đó:`,
          answer: String(ans),
          mathCheck: { a: base, b: 10, op: '*', expected: ans },
          hints: [
            `Số bé nhất có hai chữ số là số 10.`,
            `Tích = Thừa số thứ nhất × Thừa số thứ hai.`,
            `Nhẩm bảng nhân ${base} × 10 nhé!`,
          ],
          explanation: `Số bé nhất có hai chữ số là 10. Tích là: ${base} × 10 = ${ans}.`,
          source: 'generated',
        };
      }
      const base = pick([2, 5]);
      const ans = base * 9;
      return {
        id: uid('m2b3cw4'),
        templateId: 'm2_b3_component_word_twist',
        signature: sig('m2_cw_m1d', [base]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thành phần phép nhân nâng cao',
        level: 3,
        kind: 'numpad',
        prompt: `Thừa số thứ nhất là ${base}, thừa số thứ hai là số lớn nhất có một chữ số. Tính tích của hai số đó:`,
        answer: String(ans),
        mathCheck: { a: base, b: 9, op: '*', expected: ans },
        hints: [
          `Số lớn nhất có một chữ số là số 9.`,
          `Tích = Thừa số thứ nhất × Thừa số thứ hai.`,
          `Nhẩm bảng nhân ${base} × 9 để ra kết quả!`,
        ],
        explanation: `Số lớn nhất có một chữ số là 9. Tích là: ${base} × 9 = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 9. m2_b4_two_digit_prod_diff
  {
    id: 'm2_b4_two_digit_prod_diff',
    trackId: 'track-2',
    level: 4,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const pairs = [
        { p: 10, d: 3 },
        { p: 12, d: 4 },
        { p: 14, d: 5 },
        { p: 15, d: 2 },
        { p: 16, d: 6 },
        { p: 18, d: 3 },
        { p: 20, d: 1 },
        { p: 21, d: 4 },
        { p: 24, d: 2 },
        { p: 24, d: 5 },
        { p: 28, d: 3 },
        { p: 35, d: 2 },
        { p: 40, d: 3 },
        { p: 45, d: 4 },
      ];
      const item = pick(pairs);
      const wantMax = Math.random() < 0.55;
      // Kiểm chứng bằng vòng lặp 10..99
      const sols = [];
      for (let n = 10; n <= 99; n++) {
        const a = Math.floor(n / 10);
        const b = n % 10;
        if (a * b === item.p && Math.abs(a - b) === item.d) sols.push(n);
      }
      const ans = wantMax ? Math.max(...sols) : Math.min(...sols);
      const hiD = Math.max(Math.floor(ans / 10), ans % 10);
      const loD = Math.min(Math.floor(ans / 10), ans % 10);
      return {
        id: uid('m2b4pd'),
        templateId: 'm2_b4_two_digit_prod_diff',
        signature: sig('m2_pd', [item.p, item.d, wantMax ? 1 : 0]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thám tử: Tìm số theo tích & hiệu chữ số',
        level: 4,
        kind: 'numpad',
        prompt: `Tìm ${wantMax ? 'SỐ LỚN NHẤT' : 'SỐ BÉ NHẤT'} có hai chữ số, biết tích của hai chữ số bằng ${item.p} và hiệu của hai chữ số bằng ${item.d}:`,
        answer: String(ans),
        hints: [
          `Thử tìm cặp 2 chữ số có tích bằng ${item.p} trước.`,
          `Cặp chữ số vừa nhân nhau bằng ${item.p}, vừa trừ nhau bằng ${item.d} là ${hiD} và ${loD}.`,
          `Muốn lập ${wantMax ? 'số LỚN NHẤT' : 'số BÉ NHẤT'}, hãy đặt chữ số ${wantMax ? 'lớn hơn' : 'bé hơn'} ở hàng chục nhé!`,
        ],
        explanation: `Hai chữ số có tích ${item.p} và hiệu ${item.d} là ${hiD} và ${loD} (${hiD} × ${loD} = ${item.p}, ${hiD} - ${loD} = ${item.d}). ${wantMax ? 'Số lớn nhất' : 'Số bé nhất'} là ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 10. m3_b2_school_days_weeks
  {
    id: 'm3_b2_school_days_weeks',
    trackId: 'track-3',
    level: 2,
    termTag: 'gk2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const [name] = pickTwoDistinctNames();
      const weeks = randInt(3, 10);
      const ans = 5 * weeks;
      return {
        id: uid('m3b2sd'),
        templateId: 'm3_b2_school_days_weeks',
        signature: sig('m3_sch', [weeks]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn bảng nhân 5 (tuần học)',
        level: 2,
        kind: 'numpad',
        prompt: `Mỗi tuần lễ ${name} đi học 5 ngày (từ Thứ Hai đến Thứ Sáu). Hỏi trong ${weeks} tuần lễ, ${name} đi học tất cả bao nhiêu ngày?`,
        answer: String(ans),
        unit: 'ngày',
        mathCheck: { a: 5, b: weeks, op: '*', expected: ans },
        hints: [
          `Mỗi tuần có 5 ngày đi học, và có tất cả ${weeks} tuần.`,
          `Lấy số ngày đi học trong 1 tuần nhân với số tuần.`,
          `Tính theo bảng nhân 5: 5 × ${weeks}!`,
        ],
        explanation: `Số ngày ${name} đi học trong ${weeks} tuần là: 5 × ${weeks} = ${ans} (ngày).`,
        source: 'generated',
      };
    },
  },

  // 11. m3_b2_pairs_and_bundles
  {
    id: 'm3_b2_pairs_and_bundles',
    trackId: 'track-3',
    level: 2,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const variant = pick(['pairs-students', 'pairs-chopsticks', 'bundles-flowers', 'cans-liters']);
      if (variant === 'pairs-students') {
        const groups = randInt(4, 10);
        const total = groups * 2;
        return {
          id: uid('m3b2pb1'),
          templateId: 'm3_b2_pairs_and_bundles',
          signature: sig('m3_pb_st', [total]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-3',
          topic: 'Chia nhóm theo cặp / đôi',
          level: 2,
          kind: 'numpad',
          prompt: `Trong giờ thể dục có ${total} bạn xếp thành từng cặp đôi (mỗi cặp 2 bạn). Hỏi chia được tất cả bao nhiêu cặp?`,
          answer: String(groups),
          unit: 'cặp',
          mathCheck: { a: total, b: 2, op: '/', expected: groups },
          hints: [
            `Mỗi cặp gồm đúng 2 bạn.`,
            `Muốn biết chia được mấy cặp, thực hiện phép chia cho 2.`,
            `Nhẩm bảng chia 2: ${total} : 2 nhé!`,
          ],
          explanation: `Chia được tất cả: ${total} : 2 = ${groups} (cặp).`,
          source: 'generated',
        };
      }
      if (variant === 'pairs-chopsticks') {
        const pairs = randInt(5, 10);
        const total = pairs * 2;
        return {
          id: uid('m3b2pb2'),
          templateId: 'm3_b2_pairs_and_bundles',
          signature: sig('m3_pb_ch', [total]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-3',
          topic: 'Chia nhóm theo cặp / đôi',
          level: 2,
          kind: 'numpad',
          prompt: `Trên bàn ăn có ${total} chiếc đũa. Biết mỗi đôi gồm 2 chiếc đũa. Hỏi có tất cả bao nhiêu đôi đũa?`,
          answer: String(pairs),
          unit: 'đôi',
          mathCheck: { a: total, b: 2, op: '/', expected: pairs },
          hints: [
            `Một đôi đũa có 2 chiếc đũa.`,
            `Lấy tổng số chiếc đũa chia cho 2.`,
            `Tính nhẩm ${total} : 2 theo bảng chia 2!`,
          ],
          explanation: `Có tất cả: ${total} : 2 = ${pairs} (đôi đũa).`,
          source: 'generated',
        };
      }
      if (variant === 'bundles-flowers') {
        const bundles = randInt(3, 10);
        const total = bundles * 5;
        return {
          id: uid('m3b2pb3'),
          templateId: 'm3_b2_pairs_and_bundles',
          signature: sig('m3_pb_fl', [total]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-3',
          topic: 'Chia bó theo bảng chia 5',
          level: 2,
          kind: 'numpad',
          prompt: `${name} hái được ${total} bông hoa, bó đều vào các bó, mỗi bó 5 bông. Hỏi ${name} bó được mấy bó hoa?`,
          answer: String(bundles),
          unit: 'bó',
          mathCheck: { a: total, b: 5, op: '/', expected: bundles },
          hints: [
            `Mỗi bó có đúng 5 bông hoa.`,
            `Muốn tìm số bó hoa, ta chia tổng số hoa cho 5.`,
            `Nhẩm bảng chia 5: ${total} : 5 nhé!`,
          ],
          explanation: `Số bó hoa là: ${total} : 5 = ${bundles} (bó).`,
          source: 'generated',
        };
      }
      const cap = pick([2, 5]);
      const cans = randInt(3, 10);
      const total = cap * cans;
      return {
        id: uid('m3b2pb4'),
        templateId: 'm3_b2_pairs_and_bundles',
        signature: sig('m3_pb_cn', [total, cap]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Chia nước vào can 2 / 5 lít',
        level: 2,
        kind: 'numpad',
        prompt: `Rót đều ${total} lít mật ong vào các can loại ${cap} lít. Hỏi rót đầy được bao nhiêu can?`,
        answer: String(cans),
        unit: 'can',
        mathCheck: { a: total, b: cap, op: '/', expected: cans },
        hints: [
          `Mỗi can chứa đúng ${cap} lít.`,
          `Thực hiện phép chia ${total} : ${cap}.`,
          `Nhẩm bảng chia ${cap} để tìm số can!`,
        ],
        explanation: `Số can mật ong rót được là: ${total} : ${cap} = ${cans} (can).`,
        source: 'generated',
      };
    },
  },

  // 12. m3_b3_two_step_div_pairs
  {
    id: 'm3_b3_two_step_div_pairs',
    trackId: 'track-3',
    level: 3,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const variant = Math.random() < 0.5 ? 'chopsticks-tables' : 'rope-cut-join';
      if (variant === 'chopsticks-tables') {
        const eachTable = pick([3, 4, 5]); // bảng chia 2 -> pairs = 6, 8, 10 -> sticks = 12, 16, 20
        const pairs = eachTable * 2;
        const sticks = pairs * 2;
        return {
          id: uid('m3b3dp1'),
          templateId: 'm3_b3_two_step_div_pairs',
          signature: sig('m3_dp_ch', [sticks]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-3',
          topic: 'Lời văn 2 bước phép chia',
          level: 3,
          kind: 'numpad',
          prompt: `Một đôi đũa có 2 chiếc đũa. Mẹ lấy ra ${sticks} chiếc đũa rồi xếp đều lên 2 mâm cơm. Hỏi mỗi mâm có bao nhiêu đôi đũa?`,
          answer: String(eachTable),
          unit: 'đôi',
          mathCheck: { a: pairs, b: 2, op: '/', expected: eachTable },
          steps: [
            {
              label: `Bước 1 — Mẹ lấy ra tất cả số đôi đũa là`,
              answer: String(pairs),
              unit: 'đôi',
              points: 1.0,
              mathCheck: { a: sticks, b: 2, op: '/', expected: pairs },
            },
            {
              label: `Bước 2 — Mỗi mâm cơm có số đôi đũa là`,
              answer: String(eachTable),
              unit: 'đôi',
              points: 1.0,
              mathCheck: { a: pairs, b: 2, op: '/', expected: eachTable },
            },
          ],
          hints: [
            `Chú ý đơn vị đề hỏi là ĐÔI đũa, trong khi đề cho ${sticks} CHIẾC đũa!`,
            `Bước 1 đổi ra đôi: ${sticks} : 2 = ${pairs} đôi đũa.`,
            `Bước 2 chia đều ${pairs} đôi cho 2 mâm (${pairs} : 2) nhé!`,
          ],
          explanation: `Bước 1: ${sticks} chiếc đũa là ${sticks} : 2 = ${pairs} (đôi). Bước 2: Mỗi mâm có ${pairs} : 2 = ${eachTable} (đôi).`,
          source: 'generated',
        };
      }
      const eachLen = randInt(3, 9);
      const totalLen = eachLen * 5;
      const joined = eachLen * 2;
      return {
        id: uid('m3b3dp2'),
        templateId: 'm3_b3_two_step_div_pairs',
        signature: sig('m3_dp_rp', [totalLen]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn 2 bước chia rồi nhân',
        level: 3,
        kind: 'numpad',
        prompt: `Một sợi dây dài ${totalLen} dm được cắt thành 5 đoạn bằng nhau. ${name} lấy 2 đoạn dây đó nối lại với nhau. Hỏi 2 đoạn dây nối lại dài bao nhiêu đề-xi-mét?`,
        answer: String(joined),
        unit: 'dm',
        mathCheck: { a: eachLen, b: 2, op: '*', expected: joined },
        steps: [
          {
            label: `Bước 1 — Độ dài mỗi đoạn dây là`,
            answer: String(eachLen),
            unit: 'dm',
            points: 1.0,
            mathCheck: { a: totalLen, b: 5, op: '/', expected: eachLen },
          },
          {
            label: `Bước 2 — 2 đoạn dây nối lại dài tất cả`,
            answer: String(joined),
            unit: 'dm',
            points: 1.0,
            mathCheck: { a: eachLen, b: 2, op: '*', expected: joined },
          },
        ],
        hints: [
          `Bước 1: Tìm độ dài 1 đoạn dây bằng phép chia ${totalLen} : 5.`,
          `Mỗi đoạn dây dài ${eachLen} dm.`,
          `Bước 2: Lấy độ dài 1 đoạn nhân với 2 (hoặc ${eachLen} + ${eachLen}) nhé!`,
        ],
        explanation: `Bước 1: Mỗi đoạn dài ${totalLen} : 5 = ${eachLen} (dm). Bước 2: 2 đoạn nối lại dài ${eachLen} × 2 = ${joined} (dm).`,
        source: 'generated',
      };
    },
  },

  // 13. m4_b1_solid_count
  {
    id: 'm4_b1_solid_count',
    trackId: 'track-4',
    level: 1,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const counts = {
        cylinder: randInt(1, 5),
        sphere: randInt(1, 4),
        cube: randInt(1, 3),
        prism: randInt(1, 3),
      };
      const targetKey = pick(['cylinder', 'sphere', 'cube', 'prism']);
      const ans = counts[targetKey];
      const name = SOLID_SHAPE_NAMES[targetKey];
      return {
        id: uid('m4b1sc'),
        templateId: 'm4_b1_solid_count',
        signature: sig('m4_sc', [targetKey, counts.cylinder, counts.sphere, counts.cube, counts.prism]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Nhận biết & đếm khối hình 3D',
        level: 1,
        kind: 'numpad',
        prompt: `Quan sát kỹ các khối hình trong khung bên dưới. Hỏi có tất cả bao nhiêu ${name.toLowerCase()}?`,
        answer: String(ans),
        unit: 'khối',
        visual: {
          type: 'solid-shapes',
          mode: 'count',
          counts,
        },
        hints: [
          targetKey === 'cylinder'
            ? `Khối trụ có 2 mặt đáy hình tròn và thân tròn đều như ống lon.`
            : targetKey === 'sphere'
              ? `Khối cầu tròn đều mọi phía như quả bóng.`
              : targetKey === 'cube'
                ? `Khối lập phương có 6 mặt đều là hình vuông bằng nhau như cục xúc xắc.`
                : `Khối hộp chữ nhật dài hơn khối lập phương, giống hộp sữa hoặc viên gạch.`,
          `Đếm lần lượt từng hàng từ trái sang phải để khỏi sót khối nào.`,
          `Đếm lại 1 lần nữa các ${name.toLowerCase()} rồi nhập số nhé!`,
        ],
        explanation: `Đếm đúng theo từng hàng trong hình vẽ có tất cả ${ans} ${name.toLowerCase()}.`,
        source: 'generated',
      };
    },
  },

  // 14. m4_b2_solid_labeled_compare
  {
    id: 'm4_b2_solid_labeled_compare',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk2',
    kind: 'mcq',
    build() {
      const vals = new Set();
      while (vals.size < 4) vals.add(randInt(140, 960));
      const nums = [...vals];
      const shapes = ['cylinder', 'sphere', 'cube', 'prism'];
      const labeledShapes = shapes.map((sh, i) => ({
        shape: sh,
        name: SOLID_SHAPE_NAMES[sh],
        value: nums[i],
      }));
      const askMax = Math.random() < 0.55;
      const target = labeledShapes.reduce((best, cur) =>
        askMax ? (cur.value > best.value ? cur : best) : cur.value < best.value ? cur : best
      );
      return {
        id: uid('m4b2sl'),
        templateId: 'm4_b2_solid_labeled_compare',
        signature: sig('m4_slc', [askMax ? 1 : 0, ...nums]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Khối hình 3D & so sánh số đến 1000',
        level: 2,
        kind: 'mcq',
        prompt: `Quan sát 4 khối hình có ghi số ở bên dưới. Khối hình nào mang số ${askMax ? 'LỚN NHẤT' : 'BÉ NHẤT'}?`,
        options: shapes.map((s) => SOLID_SHAPE_NAMES[s]),
        answer: target.name,
        visual: {
          type: 'solid-shapes',
          mode: 'labeled-compare',
          labeledShapes,
          showNames: false,
        },
        hints: [
          `Đọc 4 số trên 4 khối: ${labeledShapes.map((x) => x.value).join(', ')}.`,
          `Số ${askMax ? 'lớn nhất' : 'bé nhất'} trong 4 số này là ${target.value}.`,
          `Nhìn xem số ${target.value} đang in trên khối hình nào để chọn đúng tên khối nhé!`,
        ],
        explanation: `Số ${askMax ? 'lớn nhất' : 'bé nhất'} là ${target.value}, được ghi trên ${target.name}.`,
        source: 'generated',
      };
    },
  },

  // 15. m4_b2_solid_pattern
  {
    id: 'm4_b2_solid_pattern',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk2',
    kind: 'mcq',
    build() {
      const allShapes = ['cylinder', 'sphere', 'cube', 'prism'];
      const cycleLen = pick([3, 4]);
      const cycle = shuffle(allShapes).slice(0, cycleLen);
      // Độ dài dãy = 7 hoặc 8 phần tử, phần tử cuối là '?'
      const totalLen = cycleLen === 3 ? pick([7, 8]) : 7;
      const sequence = [];
      for (let i = 0; i < totalLen - 1; i++) {
        sequence.push(cycle[i % cycleLen]);
      }
      const answerShape = cycle[(totalLen - 1) % cycleLen];
      sequence.push('?');
      const answerName = SOLID_SHAPE_NAMES[answerShape];
      return {
        id: uid('m4b2sp'),
        templateId: 'm4_b2_solid_pattern',
        signature: sig('m4_spat', [cycleLen, ...cycle, totalLen]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Quy luật dãy khối hình 3D',
        level: 2,
        kind: 'mcq',
        prompt: 'Quan sát quy luật lặp lại của dãy khối hình dưới đây. Hình thích hợp điền vào ô dấu ? là:',
        options: allShapes.map((s) => SOLID_SHAPE_NAMES[s]),
        answer: answerName,
        visual: {
          type: 'solid-shapes',
          mode: 'pattern',
          sequence,
        },
        hints: [
          `Thử chia dãy thành từng nhóm ${cycleLen} hình giống hệt nhau lặp đi lặp lại.`,
          `Mỗi nhóm lặp gồm: ${cycle.map((s) => SOLID_SHAPE_NAMES[s]).join(' → ')}.`,
          `Xem vị trí dấu ? đứng sau khối nào để chọn khối tiếp theo nhé!`,
        ],
        explanation: `Dãy lặp theo chu kỳ ${cycleLen} hình (${cycle.map((s) => SOLID_SHAPE_NAMES[s]).join(' → ')}), nên ô ? là ${answerName}.`,
        source: 'generated',
      };
    },
  },

  // 16. m4_b2_estimate_real_unit
  {
    id: 'm4_b2_estimate_real_unit',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk2',
    kind: 'mcq',
    smallPool: true,
    build() {
      const bank = [
        { text: 'Bàn học lớp em dài khoảng 12 ...', ans: 'dm', reason: '12 dm = 120 cm (vừa bằng chiếc bàn học)' },
        { text: 'Bạn học sinh lớp 2 cao khoảng 132 ...', ans: 'cm', reason: '132 cm = 1 m 32 cm (chiều cao thực tế học sinh lớp 2)' },
        { text: 'Chiều dài sân bóng đá mini khoảng 150 ...', ans: 'm', reason: 'Sân bóng đá dài hàng trăm mét' },
        { text: 'Cột cờ sân trường cao khoảng 29 ...', ans: 'm', reason: 'Cột cờ cao tính theo mét' },
        { text: 'Quãng đường ô tô đi giữa hai thành phố dài 96 ...', ans: 'km', reason: 'Quãng đường liên tỉnh tính bằng ki-lô-mét (km)' },
        { text: 'Chiếc bút chì mới dài khoảng 18 ...', ans: 'cm', reason: 'Bút chì dài gần bằng thước kẻ 20 cm' },
        { text: 'Chiếc tẩy nhỏ dài khoảng 4 ...', ans: 'cm', reason: 'Cục tẩy nhỏ chỉ vài xăng-ti-mét' },
        { text: 'Cửa ra vào lớp học cao khoảng 2 ...', ans: 'm', reason: 'Cửa lớp học cao khoảng 2 mét' },
        { text: 'Bảng xanh trên lớp dài khoảng 30 ...', ans: 'dm', reason: '30 dm = 3 m (chiều dài chiếc bảng lớp)' },
        { text: 'Quãng đường từ Hà Nội đến Hải Phòng dài khoảng 105 ...', ans: 'km', reason: 'Quãng đường đi tỉnh tính bằng km' },
        { text: 'Gang tay của bạn Na dài khoảng 15 ...', ans: 'cm', reason: 'Gang tay học sinh lớp 2 khoảng 15 cm' },
        { text: 'Cây phượng ở sân trường cao khoảng 8 ...', ans: 'm', reason: 'Cây lớn ở sân trường cao khoảng 8 mét' },
      ];
      const item = pick(bank);
      return {
        id: uid('m4b2eu'),
        templateId: 'm4_b2_estimate_real_unit',
        signature: sig('m4_est', [item.text.slice(0, 20)]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Ước lượng đơn vị đo (cm, dm, m, km)',
        level: 2,
        kind: 'mcq',
        prompt: `Chọn đơn vị đo độ dài thích hợp điền vào chỗ chấm: "${item.text}"`,
        options: ['cm', 'dm', 'm', 'km'],
        answer: item.ans,
        hints: [
          `Nhớ độ lớn từng đơn vị: 1 cm bằng đốt ngón tay, 1 dm = 10 cm, 1 m bằng sải tay nhỏ, 1 km = 1000 m.`,
          `Thử tưởng tượng vật/quãng đường trong thực tế rồi loại trừ các đơn vị quá nhỏ hoặc quá lớn.`,
          `Chọn đơn vị phù hợp nhất với con số đã cho nhé!`,
        ],
        explanation: `Đơn vị đúng là "${item.ans}" vì ${item.reason}.`,
        source: 'generated',
      };
    },
  },

  // 17. m4_b2_unit_km_zero_trap
  {
    id: 'm4_b2_unit_km_zero_trap',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const mode = pick(['m-cm-zero', 'km-to-m', 'm-to-km', 'm-plus-dm', 'm-dm-combine', 'cm-to-dm-cm']);
      if (mode === 'm-cm-zero') {
        if (mode === 'cm-to-dm-cm') {
        const dm = randInt(2, 9) * 10;
        const remCm = randInt(1, 9);
        const totalCm = dm * 10 + remCm;
        return {
          id: uid('m4b2uz5'),
          templateId: 'm4_b2_unit_km_zero_trap',
          signature: sig('m4_uz_cdm', [dm, remCm]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đổi đơn vị cm sang dm và cm',
          level: 2,
          kind: 'numpad',
          prompt: `Đổi đơn vị đo độ dài: ${totalCm} cm = ? dm ${remCm} cm`,
          answer: String(dm),
          unit: 'dm',
          mathCheck: { a: totalCm - remCm, b: 10, op: '/', expected: dm },
          hints: [
            `Tách phần chẵn chục cm: ${totalCm} cm = ${totalCm - remCm} cm + ${remCm} cm.`,
            `Nhớ quy tắc 10 cm = 1 dm (bỏ 1 chữ số 0 ở cuối khi đổi cm sang dm).`,
            `Đổi ${totalCm - remCm} cm ra đề-xi-mét nhé!`,
          ],
          explanation: `${totalCm} cm = ${totalCm - remCm} cm + ${remCm} cm = ${dm} dm ${remCm} cm.`,
          source: 'generated',
        };
      }
      const m = randInt(2, 9);
        const cm = randInt(1, 9);
        const ans = m * 100 + cm;
        return {
          id: uid('m4b2uz1'),
          templateId: 'm4_b2_unit_km_zero_trap',
          signature: sig('m4_uz_mc', [m, cm]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đổi đơn vị đo (bẫy chữ số 0)',
          level: 2,
          kind: 'numpad',
          prompt: `Đổi sang đơn vị xăng-ti-mét (cẩn thận hàng chục!): ${m} m ${cm} cm = ? cm`,
          answer: String(ans),
          unit: 'cm',
          mathCheck: { a: m * 100, b: cm, op: '+', expected: ans },
          hints: [
            `Ghi nhớ: 1 m = 100 cm, nên ${m} m = ${m * 100} cm.`,
            `Cẩn thận bẫy ghi nhầm thành ${m}${cm} cm nhé!`,
            `Cộng ${m * 100} với ${cm} (nhớ giữ số 0 ở hàng chục)!`,
          ],
          explanation: `${m} m ${cm} cm = ${m * 100} cm + ${cm} cm = ${ans} cm.`,
          source: 'generated',
        };
      }
      if (mode === 'km-to-m') {
        return {
          id: uid('m4b2uz2'),
          templateId: 'm4_b2_unit_km_zero_trap',
          signature: sig('m4_uz_km1', [1]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đổi đơn vị km và m',
          level: 2,
          kind: 'numpad',
          prompt: 'Đổi đơn vị đo độ dài: 1 km = ? m',
          answer: '1000',
          unit: 'm',
          hints: [
            'Ki-lô-mét (km) dùng để đo quãng đường dài.',
            '1 km lớn hơn 1 m đúng một nghìn lần.',
            'Viết số một nghìn gồm chữ số 1 và ba chữ số 0!',
          ],
          explanation: '1 km = 1000 m.',
          source: 'generated',
        };
      }
      if (mode === 'm-to-km') {
        return {
          id: uid('m4b2uz3'),
          templateId: 'm4_b2_unit_km_zero_trap',
          signature: sig('m4_uz_m1k', [1000]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đổi đơn vị km và m',
          level: 2,
          kind: 'numpad',
          prompt: 'Đổi đơn vị đo độ dài: 1000 m = ? km',
          answer: '1',
          unit: 'km',
          hints: [
            'Ghi nhớ mốc chuẩn: 1000 m bằng đúng mấy km?',
            'Cứ đủ 1000 mét thì đổi được 1 ki-lô-mét.',
            'Nhập số ki-lô-mét tương ứng nhé!',
          ],
          explanation: '1000 m = 1 km.',
          source: 'generated',
        };
      }
      if (mode === 'cm-to-dm-cm') {
        const dm = randInt(2, 9) * 10;
        const remCm = randInt(1, 9);
        const totalCm = dm * 10 + remCm;
        return {
          id: uid('m4b2uz5'),
          templateId: 'm4_b2_unit_km_zero_trap',
          signature: sig('m4_uz_cdm', [dm, remCm]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đổi đơn vị cm sang dm và cm',
          level: 2,
          kind: 'numpad',
          prompt: `Đổi đơn vị đo độ dài: ${totalCm} cm = ? dm ${remCm} cm`,
          answer: String(dm),
          unit: 'dm',
          mathCheck: { a: totalCm - remCm, b: 10, op: '/', expected: dm },
          hints: [
            `Tách phần chẵn chục cm: ${totalCm} cm = ${totalCm - remCm} cm + ${remCm} cm.`,
            `Nhớ quy tắc 10 cm = 1 dm (bỏ 1 chữ số 0 ở cuối khi đổi cm sang dm).`,
            `Đổi ${totalCm - remCm} cm ra đề-xi-mét nhé!`,
          ],
          explanation: `${totalCm} cm = ${totalCm - remCm} cm + ${remCm} cm = ${dm} dm ${remCm} cm.`,
          source: 'generated',
        };
      }
      const m = randInt(2, 9);
      const dm = randInt(1, 9);
      const ans = m * 10 + dm;
      const isPlus = mode === 'm-plus-dm';
      return {
        id: uid('m4b2uz4'),
        templateId: 'm4_b2_unit_km_zero_trap',
        signature: sig('m4_uz_mdm', [isPlus ? 1 : 0, m, dm]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đổi đơn vị m và dm',
        level: 2,
        kind: 'numpad',
        prompt: isPlus
          ? `Tính theo đơn vị đề-xi-mét: ${m} m + ${dm} dm = ? dm`
          : `Đổi sang đơn vị đề-xi-mét: ${m} m ${dm} dm = ? dm`,
        answer: String(ans),
        unit: 'dm',
        mathCheck: { a: m * 10, b: dm, op: '+', expected: ans },
        hints: [
          `Đổi ${m} m ra dm trước: 1 m = 10 dm nên ${m} m = ${m * 10} dm.`,
          `Cộng tiếp với ${dm} dm.`,
          `Tính nhẩm ${m * 10} + ${dm} nhé!`,
        ],
        explanation: `${m} m = ${m * 10} dm, cộng thêm ${dm} dm được ${ans} dm.`,
        source: 'generated',
      };
    },
  },
];

/* ============================================================
   B. 19 TEMPLATE CUỐI HK2 (`termTag: "ck2"`)
   ============================================================ */

const CK2_TEMPLATES = [
  // 18. m1_b2_place_value_shuffled
  {
    id: 'm1_b2_place_value_shuffled',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const h = randInt(1, 9);
      const t = randInt(0, 9);
      const o = randInt(0, 9);
      const ans = h * 100 + t * 10 + o;
      const chunks = shuffle([`${h} trăm`, `${t} chục`, `${o} đơn vị`]);
      // Đảm bảo thực sự bị đảo thứ tự (không đứng nguyên trăm-chục-đơn vị)
      if (chunks[0].includes('trăm') && chunks[1].includes('chục')) {
        [chunks[0], chunks[1]] = [chunks[1], chunks[0]];
      }
      return {
        id: uid('m1b2sh'),
        templateId: 'm1_b2_place_value_shuffled',
        signature: sig('m1_pvsh', [h, t, o]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Cấu tạo số 3 chữ số (đảo thứ tự hàng)',
        level: 2,
        kind: 'numpad',
        prompt: `Đọc kỹ tên từng hàng (đã bị đảo thứ tự!): Viết số gồm ${chunks[0]}, ${chunks[1]} và ${chunks[2]}:`,
        answer: String(ans),
        hints: [
          `Đừng chép vội các chữ số theo thứ tự đề đọc nhé!`,
          `Xếp lại đúng thứ tự: hàng TRĂM (${h}) → hàng CHỤC (${t}) → hàng ĐƠN VỊ (${o}).`,
          `Ghép 3 chữ số theo đúng vị trí Trăm – Chục – Đơn vị!`,
        ],
        explanation: `Xếp đúng hàng: ${h} trăm, ${t} chục, ${o} đơn vị → số ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 19. m1_b2_prev_next_twist
  {
    id: 'm1_b2_prev_next_twist',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const mode = pick(['is-prev-of', 'is-next-of', 'before-max-round-tens', 'before-max-distinct']);
      if (mode === 'is-prev-of') {
        const n = randInt(150, 989);
        const ans = n + 1;
        return {
          id: uid('m1b2pn1'),
          templateId: 'm1_b2_prev_next_twist',
          signature: sig('m1_pn_ip', [n]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Bẫy đọc ngược liền trước / liền sau',
          level: 2,
          kind: 'numpad',
          prompt: `Đọc kỹ câu hỏi ngược: Số ${n} là số liền TRƯỚC của số nào?`,
          answer: String(ans),
          mathCheck: { a: n, b: 1, op: '+', expected: ans },
          hints: [
            `Cẩn thận kẻo nhầm trừ đi 1! "${n} đứng liền trước số ?" nghĩa là số ? đứng SAU ${n}.`,
            `Số đứng ngay sau ${n} thì lớn hơn ${n} đúng 1 đơn vị.`,
            `Cộng 1 vào ${n} để tìm số cần điền!`,
          ],
          explanation: `Vì ${n} đứng ngay trước ${ans}, nên ${n} là số liền trước của ${ans}.`,
          source: 'generated',
        };
      }
      if (mode === 'is-next-of') {
        const n = randInt(150, 998);
        const ans = n - 1;
        return {
          id: uid('m1b2pn2'),
          templateId: 'm1_b2_prev_next_twist',
          signature: sig('m1_pn_in', [n]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Bẫy đọc ngược liền trước / liền sau',
          level: 2,
          kind: 'numpad',
          prompt: `Đọc kỹ câu hỏi ngược: Số ${n} là số liền SAU của số nào?`,
          answer: String(ans),
          mathCheck: { a: n, b: 1, op: '-', expected: ans },
          hints: [
            `"${n} là số liền sau của số ?" nghĩa là số ? đứng ngay TRƯỚC ${n}.`,
            `Số đứng ngay trước ${n} thì bé hơn ${n} đúng 1 đơn vị.`,
            `Lấy ${n} trừ đi 1 nhé!`,
          ],
          explanation: `${n} là số liền sau của ${n} - 1 = ${ans}.`,
          source: 'generated',
        };
      }
      if (mode === 'before-max-round-tens') {
        return {
          id: uid('m1b2pn3'),
          templateId: 'm1_b2_prev_next_twist',
          signature: sig('m1_pn_990', [990]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Số liền trước số đặc biệt 3 chữ số',
          level: 2,
          kind: 'numpad',
          prompt: 'Tìm số liền trước của số tròn chục lớn nhất có 3 chữ số:',
          answer: '989',
          mathCheck: { a: 990, b: 1, op: '-', expected: 989 },
          hints: [
            'Số tròn chục lớn nhất có 3 chữ số là 990 (tận cùng là 0).',
            'Số liền trước kém số đó 1 đơn vị.',
            'Tính 990 - 1 để chốt đáp án!',
          ],
          explanation: 'Số tròn chục lớn nhất có 3 chữ số là 990. Số liền trước của 990 là 989.',
          source: 'generated',
        };
      }
      return {
        id: uid('m1b2pn4'),
        templateId: 'm1_b2_prev_next_twist',
        signature: sig('m1_pn_987', [987]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Số liền trước số đặc biệt 3 chữ số',
        level: 2,
        kind: 'numpad',
        prompt: 'Tìm số liền trước của số lớn nhất có 3 chữ số khác nhau:',
        answer: '986',
        mathCheck: { a: 987, b: 1, op: '-', expected: 986 },
        hints: [
          'Số lớn nhất có 3 chữ số khác nhau là 987.',
          'Số liền trước bé hơn 1 đơn vị.',
          'Tính 987 - 1 nhé!',
        ],
        explanation: 'Số lớn nhất có 3 chữ số khác nhau là 987. Số liền trước là 986.',
        source: 'generated',
      };
    },
  },

  // 20. m1_b3_col_3d_carry_borrow
  {
    id: 'm1_b3_col_3d_carry_borrow',
    trackId: 'track-1',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const subType = pick(['3d-minus-2d', 'zero-tens-sub', '1000-minus', '3d-add-carry']);
      if (subType === '3d-minus-2d') {
        const h = randInt(2, 9);
        const tA = randInt(2, 8);
        const oA = randInt(0, 6);
        const tB = randInt(1, tA - 1);
        const oB = randInt(oA + 1, 9);
        const a = h * 100 + tA * 10 + oA;
        const b = tB * 10 + oB;
        const ans = a - b;
        return {
          id: uid('m1b3c1'),
          templateId: 'm1_b3_col_3d_carry_borrow',
          signature: sig('m1_c3_m2', [a, b]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Trừ 3 chữ số cho 2 chữ số (lệch hàng)',
          level: 3,
          kind: 'numpad',
          prompt: `Đặt tính thẳng hàng đơn vị rồi tính: ${a} - ${b} = ?`,
          answer: String(ans),
          mathCheck: { a, b, op: '-', expected: ans },
          columnMeta: { a, b, op: '-', carry: true },
          visual: { type: 'column-card', a, b, op: '-', showAnswer: false },
          hints: [
            `Cẩn thận đặt thẳng cột: số ${b} chỉ có hàng chục và hàng đơn vị!`,
            `Hàng đơn vị: ${oA + 10} - ${oB} = ${ans % 10}, nhớ mượn 1 sang hàng chục.`,
            `Tính tiếp hàng chục ${tA} - (${tB} + 1) và hạ hàng trăm ${h} xuống nhé!`,
          ],
          explanation: `${a} - ${b} = ${ans}.`,
          source: 'generated',
        };
      }
      if (subType === 'zero-tens-sub') {
        const hA = randInt(4, 9);
        const oA = randInt(0, 8);
        const a = hA * 100 + oA;
        const b = randInt(1, hA - 2) * 100 + randInt(2, 8) * 10 + randInt(1, 9);
        const ans = a - b;
        return {
          id: uid('m1b3c2'),
          templateId: 'm1_b3_col_3d_carry_borrow',
          signature: sig('m1_c3_z0', [a, b]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Trừ 3 chữ số có số 0 hàng chục',
          level: 3,
          kind: 'numpad',
          prompt: `Đặt tính rồi tính (chú ý chữ số 0 ở hàng chục): ${a} - ${b} = ?`,
          answer: String(ans),
          mathCheck: { a, b, op: '-', expected: ans },
          columnMeta: { a, b, op: '-', carry: true },
          visual: { type: 'column-card', a, b, op: '-', showAnswer: false },
          hints: [
            `Trừ lần lượt từ phải sang trái: Đơn vị → Chục → Trăm.`,
            `Khi hàng chục là 0 không trừ được thì mượn 1 trăm thành 10 chục, nhớ trả 1 sang hàng trăm.`,
            `Thử cộng ngược đáp án với ${b} xem có đúng bằng ${a} không nhé!`,
          ],
          explanation: `${a} - ${b} = ${ans}.`,
          source: 'generated',
        };
      }
      if (subType === '1000-minus') {
        const b = randInt(112, 789);
        const ans = 1000 - b;
        return {
          id: uid('m1b3c3'),
          templateId: 'm1_b3_col_3d_carry_borrow',
          signature: sig('m1_c3_1k', [b]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Phép trừ 1000 trừ số 3 chữ số',
          level: 3,
          kind: 'numpad',
          prompt: `Đặt tính rồi tính cẩn thận: 1000 - ${b} = ?`,
          answer: String(ans),
          mathCheck: { a: 1000, b, op: '-', expected: ans },
          columnMeta: { a: 1000, b, op: '-', carry: true },
          visual: { type: 'column-card', a: 1000, b, op: '-', showAnswer: false },
          hints: [
            `Mẹo siêu nhanh: 1000 = 999 + 1. Tính 999 - ${b} (không cần mượn!) rồi cộng thêm 1.`,
            `999 - ${b} = ${999 - b}.`,
            `Cộng thêm 1 vào ${999 - b} để ra đáp án chuẩn 100%!`,
          ],
          explanation: `1000 - ${b} = (999 - ${b}) + 1 = ${999 - b} + 1 = ${ans}.`,
          source: 'generated',
        };
      }
      // 3 chữ số cộng có nhớ
      const a3 = randInt(4, 9);
      const b3 = randInt(10 - a3, 9);
      const a2 = randInt(3, 8);
      const b2 = randInt(10 - a2, 9);
      const a1 = randInt(1, 4);
      const b1 = randInt(1, 7 - a1);
      const a = a1 * 100 + a2 * 10 + a3;
      const b = b1 * 100 + b2 * 10 + b3;
      const ans = a + b;
      return {
        id: uid('m1b3c4'),
        templateId: 'm1_b3_col_3d_carry_borrow',
        signature: sig('m1_c3_add', [a, b], true),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Cộng 3 chữ số có nhớ',
        level: 3,
        kind: 'numpad',
        prompt: `Đặt tính rồi tính phép cộng có nhớ: ${a} + ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '+', expected: ans },
        columnMeta: { a, b, op: '+', carry: true },
        visual: { type: 'column-card', a, b, op: '+', showAnswer: false },
        hints: [
          `Hàng đơn vị: ${a3} + ${b3} = ${a3 + b3}, viết ${ans % 10} nhớ 1.`,
          `Hàng chục: ${a2} + ${b2} + 1 = ${a2 + b2 + 1}, viết ${Math.floor((ans % 100) / 10)} nhớ 1 sang hàng trăm.`,
          `Cộng hàng trăm ${a1} + ${b1} + 1 nhớ rồi ghép đủ 3 chữ số nhé!`,
        ],
        explanation: `${a} + ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 21. m1_b3_diff_from_4_digits
  {
    id: 'm1_b3_diff_from_4_digits',
    trackId: 'track-1',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const hasZero = Math.random() < 0.45;
      const dSet = new Set(hasZero ? [0] : []);
      while (dSet.size < 4) dSet.add(randInt(1, 9));
      const sorted = [...dSet].sort((a, b) => a - b); // [d0, d1, d2, d3]
      const maxNum = sorted[3] * 100 + sorted[2] * 10 + sorted[1];
      const minNum =
        sorted[0] === 0
          ? sorted[1] * 100 + 0 * 10 + sorted[2]
          : sorted[0] * 100 + sorted[1] * 10 + sorted[2];
      const diff = maxNum - minNum;
      const shown = shuffle(sorted);
      return {
        id: uid('m1b3d4'),
        templateId: 'm1_b3_diff_from_4_digits',
        signature: sig('m1_d4', sorted),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Hiệu số lớn nhất & bé nhất từ 4 thẻ số',
        level: 3,
        kind: 'numpad',
        prompt: `Từ bốn thẻ số [${shown.join('], [')}], lập số LỚN NHẤT và số BÉ NHẤT có 3 chữ số khác nhau. Tính hiệu của hai số đó:`,
        answer: String(diff),
        mathCheck: { a: maxNum, b: minNum, op: '-', expected: diff },
        hints: [
          `Chọn 3 chữ số lớn nhất xếp giảm dần được số lớn nhất: ${maxNum}.`,
          `Chọn 3 chữ số bé nhất (nhớ số 0 không đứng hàng trăm được!) được số bé nhất: ${minNum}.`,
          `Đặt tính trừ ${maxNum} - ${minNum} để tìm hiệu nhé!`,
        ],
        explanation: `Số lớn nhất là ${maxNum}, số bé nhất là ${minNum}. Hiệu là ${maxNum} - ${minNum} = ${diff}.`,
        source: 'generated',
      };
    },
  },

  // 22. m1_b4_even_odd_extreme_diff
  {
    id: 'm1_b4_even_odd_extreme_diff',
    trackId: 'track-1',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const variants = [
        {
          prompt: 'Tính hiệu của số CHẴN lớn nhất có 3 chữ số và số LẺ bé nhất có 3 chữ số khác nhau:',
          a: 998,
          b: 103,
          aDesc: 'Số chẵn lớn nhất có 3 chữ số là 998',
          bDesc: 'Số lẻ bé nhất có 3 chữ số khác nhau là 103 (vì 101 lặp chữ số 1)',
        },
        {
          prompt: 'Tính hiệu của số LẺ lớn nhất có 3 chữ số khác nhau và số CHẴN bé nhất có 3 chữ số khác nhau:',
          a: 987,
          b: 102,
          aDesc: 'Số lẻ lớn nhất có 3 chữ số khác nhau là 987',
          bDesc: 'Số chẵn bé nhất có 3 chữ số khác nhau là 102',
        },
        {
          prompt: 'Tính hiệu của số CHẴN lớn nhất có 3 chữ số khác nhau và số LẺ bé nhất có 3 chữ số:',
          a: 986,
          b: 101,
          aDesc: 'Số chẵn lớn nhất có 3 chữ số khác nhau là 986',
          bDesc: 'Số lẻ bé nhất có 3 chữ số là 101',
        },
        {
          prompt: 'Tính hiệu của số lớn nhất có 3 chữ số khác nhau và số chẵn bé nhất có 3 chữ số:',
          a: 987,
          b: 100,
          aDesc: 'Số lớn nhất có 3 chữ số khác nhau là 987',
          bDesc: 'Số chẵn bé nhất có 3 chữ số là 100',
        },
      ];
      const v = pick(variants);
      const ans = v.a - v.b;
      return {
        id: uid('m1b4ex'),
        templateId: 'm1_b4_even_odd_extreme_diff',
        signature: sig('m1_eod', [v.a, v.b]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Thám tử: Hiệu số chẵn / lẻ cực trị',
        level: 4,
        kind: 'numpad',
        prompt: v.prompt,
        answer: String(ans),
        mathCheck: { a: v.a, b: v.b, op: '-', expected: ans },
        hints: [
          `${v.aDesc}.`,
          `${v.bDesc}.`,
          `Đặt tính trừ ${v.a} - ${v.b} để chốt đáp án nhé!`,
        ],
        explanation: `${v.aDesc}; ${v.bDesc}. Hiệu = ${v.a} - ${v.b} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 23. m1_b4_max_min_digit_product
  {
    id: 'm1_b4_max_min_digit_product',
    trackId: 'track-1',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    smallPool: true,
    build() {
      // Kho P có DUY NHẤT 1 bộ 3 chữ số khác nhau từ 1..9 (đã kiểm chứng vòng lặp!)
      const uniquePs = [6, 8, 10, 14, 15, 21, 28, 35, 45];
      const p = pick(uniquePs);
      const wantMax = Math.random() < 0.6;
      const matches = [];
      for (let n = 100; n <= 999; n++) {
        const d1 = Math.floor(n / 100);
        const d2 = Math.floor((n % 100) / 10);
        const d3 = n % 10;
        if (d1 !== d2 && d2 !== d3 && d1 !== d3 && d1 * d2 * d3 === p) {
          matches.push(n);
        }
      }
      const ans = wantMax ? Math.max(...matches) : Math.min(...matches);
      const digitsSorted = [Math.floor(ans / 100), Math.floor((ans % 100) / 10), ans % 10].sort((a, b) => a - b);
      return {
        id: uid('m1b4mp'),
        templateId: 'm1_b4_max_min_digit_product',
        signature: sig('m1_mdp', [p, wantMax ? 1 : 0]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Thám tử: Số 3 chữ số theo tích chữ số',
        level: 4,
        kind: 'numpad',
        prompt: `Tìm ${wantMax ? 'SỐ LỚN NHẤT' : 'SỐ BÉ NHẤT'} có 3 chữ số KHÁC NHAU biết tích ba chữ số của số đó bằng ${p}:`,
        answer: String(ans),
        hints: [
          `Vì tích khác 0 nên không có chữ số 0; thử tách ${p} thành tích của 3 chữ số khác nhau (có thể có chữ số 1!).`,
          `Bộ 3 chữ số duy nhất có tích bằng ${p} là: ${digitsSorted.join(', ')} (${digitsSorted.join(' × ')} = ${p}).`,
          `Xếp 3 chữ số đó theo thứ tự ${wantMax ? 'giảm dần' : 'tăng dần'} để lập số cần tìm!`,
        ],
        explanation: `${digitsSorted.join(' × ')} = ${p} (bộ 3 chữ số khác nhau duy nhất). Xếp ${wantMax ? 'giảm dần' : 'tăng dần'} được ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 24. m2_b2_two_box_sum
  {
    id: 'm2_b2_two_box_sum',
    trackId: 'track-2',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const base = randInt(15, 55) * 10;
      const valA = randInt(2, 18) * 10;
      const valB = randInt(2, Math.min(18, Math.floor(base / 10) - 3)) * 10;
      const sumRight = base + valA;
      const diffRight = base - valB;
      const ans = valA + valB;
      return {
        id: uid('m2b2tb'),
        templateId: 'm2_b2_two_box_sum',
        signature: sig('m2_2box', [base, valA, valB]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tìm 2 số bí ẩn rồi tính tổng',
        level: 2,
        kind: 'numpad',
        prompt: `Biết ${base} + A = ${sumRight} và ${base} - B = ${diffRight}. Tính tổng A + B = ?`,
        answer: String(ans),
        mathCheck: { a: valA, b: valB, op: '+', expected: ans },
        hints: [
          `Bước 1: Tìm A từ ${base} + A = ${sumRight} → A = ${sumRight} - ${base} = ${valA}.`,
          `Bước 2: Tìm B từ ${base} - B = ${diffRight} → B = ${base} - ${diffRight} = ${valB}.`,
          `Bước 3: Cộng A với B (${valA} + ${valB}) nhé!`,
        ],
        explanation: `A = ${sumRight} - ${base} = ${valA}; B = ${base} - ${diffRight} = ${valB}. Vậy A + B = ${valA} + ${valB} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  // 25. m2_b3_number_pyramid_add
  {
    id: 'm2_b3_number_pyramid_add',
    trackId: 'track-2',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const b0 = randInt(12, 42);
      const b1 = randInt(15, 48);
      const b2 = randInt(18, 52);
      const b3 = randInt(14, 46);
      const r2_0 = b0 + b1;
      const r2_1 = b1 + b2;
      const r2_2 = b2 + b3;
      const r1_0 = r2_0 + r2_1;
      const r1_1 = r2_1 + r2_2;
      const top = r1_0 + r1_1;
      const askSumAB = Math.random() < 0.55;

      if (askSumAB) {
        const ans = r2_2 + top;
        return {
          id: uid('m2b3pa1'),
          templateId: 'm2_b3_number_pyramid_add',
          signature: sig('m2_pyr_a2', [b0, b1, b2, b3]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tháp số cộng 4 tầng',
          level: 3,
          kind: 'numpad',
          prompt: 'Quan sát tháp số cộng bên dưới (ô trên bằng tổng hai ô liền dưới). Tính tổng A + B = ?',
          answer: String(ans),
          mathCheck: { a: r2_2, b: top, op: '+', expected: ans },
          visual: {
            type: 'number-pyramid',
            mode: 'add-up',
            rows: [['B'], [r1_0, r1_1], [r2_0, r2_1, 'A'], [b0, b1, b2, b3]],
          },
          hints: [
            `Tính ô A trước: A là tổng của hai ô đáy ${b2} và ${b3} → A = ${r2_2}.`,
            `Tính đỉnh B: B là tổng của hai ô tầng trên ${r1_0} và ${r1_1} → B = ${top}.`,
            `Cộng A với B (${r2_2} + ${top}) để chốt kết quả!`,
          ],
          explanation: `A = ${b2} + ${b3} = ${r2_2}; B = ${r1_0} + ${r1_1} = ${top}. Vậy A + B = ${r2_2} + ${top} = ${ans}.`,
          source: 'generated',
        };
      }
      return {
        id: uid('m2b3pa2'),
        templateId: 'm2_b3_number_pyramid_add',
        signature: sig('m2_pyr_a1', [b0, b1, b2, b3]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tháp số cộng 4 tầng',
        level: 3,
        kind: 'numpad',
        prompt: 'Quan sát tháp số cộng bên dưới (mỗi ô trên bằng tổng hai ô liền dưới). Tìm số ở đỉnh ?:',
        answer: String(top),
        mathCheck: { a: r1_0, b: r1_1, op: '+', expected: top },
        visual: {
          type: 'number-pyramid',
          mode: 'add-up',
          rows: [['?'], [r1_0, r1_1], [r2_0, r2_1, r2_2], [b0, b1, b2, b3]],
        },
        hints: [
          `Quy luật: mỗi ô ở trên bằng tổng hai ô ngay dưới nó.`,
          `Ô đỉnh ? nằm ngay trên ${r1_0} và ${r1_1}.`,
          `Đặt tính cộng ${r1_0} + ${r1_1} nhé!`,
        ],
        explanation: `Đỉnh ? = ${r1_0} + ${r1_1} = ${top}.`,
        source: 'generated',
      };
    },
  },

  // 26. m2_b4_number_pyramid_sub
  {
    id: 'm2_b4_number_pyramid_sub',
    trackId: 'track-2',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      // Xây ngược từ đáy đảm bảo mọi cặp trái >= phải và mọi ô trong [5..950]
      const bot = randInt(8, 35);
      const r2_1 = randInt(12, 45);
      const r2_0 = r2_1 + bot; // r2_0 - r2_1 = bot >= 8
      const r1_2 = randInt(10, 40);
      const r1_1 = r1_2 + r2_1;
      const r1_0 = r1_1 + r2_0;
      const t3 = randInt(12, 48);
      const t2 = t3 + r1_2;
      const t1 = t2 + r1_1;
      const t0 = t1 + r1_0;

      return {
        id: uid('m2b4ps'),
        templateId: 'm2_b4_number_pyramid_sub',
        signature: sig('m2_pyr_sub', [t0, t1, t2, t3]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thám tử: Tháp số trừ úp ngược',
        level: 4,
        kind: 'numpad',
        prompt: 'Quan sát tháp số úp ngược (ô dưới bằng hiệu 2 ô liền trên: trái trừ phải). Tìm số ở ô đáy ?:',
        answer: String(bot),
        mathCheck: { a: r2_0, b: r2_1, op: '-', expected: bot },
        visual: {
          type: 'number-pyramid',
          mode: 'sub-down',
          rows: [[t0, t1, t2, t3], [r1_0, r1_1, r1_2], [r2_0, 'A'], ['?']],
        },
        hints: [
          `Tính ô A trước: A = ${r1_1} - ${r1_2}.`,
          `Tính được A = ${r2_1}.`,
          `Ô đáy ? bằng ${r2_0} trừ đi A (${r2_1}) nhé!`,
        ],
        explanation: `A = ${r1_1} - ${r1_2} = ${r2_1}. Ô đáy ? = ${r2_0} - ${r2_1} = ${bot}.`,
        source: 'generated',
      };
    },
  },

  // 27. m2_b4_sum_shift
  {
    id: 'm2_b4_sum_shift',
    trackId: 'track-2',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const addA = randInt(35, 135);
      const subB = randInt(6, Math.min(28, addA - 10));
      const origSum = randInt(240, 680);
      const newSum = origSum + addA - subB;
      const netInc = addA - subB;
      return {
        id: uid('m2b4ss'),
        templateId: 'm2_b4_sum_shift',
        signature: sig('m2_ssh', [origSum, addA, subB]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thám tử: Thay đổi tổng khi thêm – bớt',
        level: 4,
        kind: 'numpad',
        prompt: `Khi thêm vào số lớn ${addA} đơn vị và bớt ở số bé ${subB} đơn vị thì được tổng mới bằng ${newSum}. Tìm tổng của hai số ban đầu:`,
        answer: String(origSum),
        mathCheck: { a: newSum, b: netInc, op: '-', expected: origSum },
        hints: [
          `Thêm ${addA} làm tổng tăng ${addA}, bớt ${subB} làm tổng giảm ${subB}.`,
          `Chung quy lại tổng mới đã TĂNG thêm: ${addA} - ${subB} = ${netInc} đơn vị so với ban đầu.`,
          `Lấy tổng mới (${newSum}) trừ đi phần tăng (${netInc}) để tìm tổng ban đầu nhé!`,
        ],
        explanation: `Tổng đã tăng thêm ${addA} - ${subB} = ${netInc}. Tổng ban đầu là: ${newSum} - ${netInc} = ${origSum}.`,
        source: 'generated',
      };
    },
  },

  // 28. m3_b3_three_day_word_sum
  {
    id: 'm3_b3_three_day_word_sum',
    trackId: 'track-3',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const items = [
        { name: 'gạo', unit: 'kg', verb: 'bán được' },
        { name: 'vải thiều', unit: 'kg', verb: 'thu hoạch được' },
        { name: 'quyển sách', unit: 'quyển', verb: 'nhập về' },
      ];
      const it = pick(items);
      const d1 = randInt(120, 220);
      const k1 = randInt(18, 45);
      const d2 = d1 + k1;
      const k2 = randInt(25, 115);
      const d3 = d2 + k2;
      const total = d1 + d2 + d3;
      return {
        id: uid('m3b3td'),
        templateId: 'm3_b3_three_day_word_sum',
        signature: sig('m3_3day', [d1, k1, k2]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn 3 ngày nối tiếp (phạm vi 1000)',
        level: 3,
        kind: 'numpad',
        prompt: `Ngày thứ nhất cửa hàng ${it.verb} ${d1} ${it.unit} ${it.name}. Ngày thứ hai ${it.verb} nhiều hơn ngày thứ nhất ${k1} ${it.unit}. Ngày thứ ba ${it.verb} nhiều hơn ngày thứ hai ${k2} ${it.unit}. Hỏi cả ba ngày cửa hàng ${it.verb} tất cả bao nhiêu ${it.unit}?`,
        answer: String(total),
        unit: it.unit,
        mathCheck: { a: d1 + d2, b: d3, op: '+', expected: total },
        steps: [
          {
            label: `Bước 1 — Ngày thứ ba ${it.verb} số ${it.unit} là`,
            answer: String(d3),
            unit: it.unit,
            points: 1.0,
            mathCheck: { a: d2, b: k2, op: '+', expected: d3 },
          },
          {
            label: `Bước 2 — Cả ba ngày ${it.verb} tất cả`,
            answer: String(total),
            unit: it.unit,
            points: 1.0,
            mathCheck: { a: d1 + d2, b: d3, op: '+', expected: total },
          },
        ],
        hints: [
          `Tính lần lượt từng ngày: Ngày 2 = ${d1} + ${k1} = ${d2} (${it.unit}).`,
          `Ngày 3 = ${d2} + ${k2} = ${d3} (${it.unit}).`,
          `Cộng đủ cả 3 ngày: ${d1} + ${d2} + ${d3} nhé!`,
        ],
        explanation: `Ngày 2: ${d1} + ${k1} = ${d2}. Ngày 3: ${d2} + ${k2} = ${d3}. Cả 3 ngày: ${d1} + ${d2} + ${d3} = ${total} (${it.unit}).`,
        source: 'generated',
      };
    },
  },

  // 29. m3_b4_weight_cap_leftover
  {
    id: 'm3_b4_weight_cap_leftover',
    trackId: 'track-3',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      // Sinh 4 bao khác nhau và kiểm chứng bằng JS chỉ có ĐÚNG 1 tổ hợp 3 bao có tổng <= cap
      for (let attempt = 0; attempt < 50; attempt++) {
        const w0 = randInt(32, 54);
        const w1 = w0 + randInt(3, 8);
        const w2 = w1 + randInt(2, 7);
        const w3 = w2 + randInt(6, 14); // bao nặng nhất
        const sumLightest3 = w0 + w1 + w2;
        const secondLightest3 = w0 + w1 + w3;
        if (sumLightest3 >= secondLightest3) continue;
        // Chọn cap nằm chặt giữa [sumLightest3, secondLightest3 - 1], ưu tiên số tròn chục hoặc tròn 5
        const candidates = [];
        for (let c = sumLightest3; c < secondLightest3; c++) {
          if (c % 5 === 0) candidates.push(c);
        }
        const cap = candidates.length > 0 ? pick(candidates) : sumLightest3;
        const bags = [w0, w1, w2, w3];
        const validLeftovers = [];
        for (let i = 0; i < 4; i++) {
          const sum3 = bags.reduce((s, v, idx) => (idx === i ? s : s + v), 0);
          if (sum3 <= cap) validLeftovers.push(bags[i]);
        }
        if (validLeftovers.length === 1 && validLeftovers[0] === w3) {
          const shown = shuffle(bags);
          return {
            id: uid('m3b4wc'),
            templateId: 'm3_b4_weight_cap_leftover',
            signature: sig('m3_wcap', [w0, w1, w2, w3, cap]),
            termTag: 'ck2',
            subject: 'math',
            trackId: 'track-3',
            topic: 'Thám tử: Chọn tải trọng xe chở hàng',
            level: 4,
            kind: 'numpad',
            prompt: `Có 4 bao thóc cân nặng lần lượt là ${shown.map((w) => `${w} kg`).join(', ')}. Xe kéo chỉ chở được tối đa ${cap} kg nên bác nông dân chở 3 bao và để lại 1 bao. Hỏi bao thóc phải để lại nặng bao nhiêu ki-lô-gam?`,
            answer: String(w3),
            unit: 'kg',
            hints: [
              `Để tổng 3 bao không vượt quá ${cap} kg, thử cộng 3 bao nhẹ nhất trước.`,
              `Tổng 3 bao nhẹ nhất: ${w0} + ${w1} + ${w2} = ${sumLightest3} kg (vừa gọn ≤ ${cap} kg!).`,
              `Nếu thay bất kỳ bao nào bằng bao nặng nhất (${w3} kg) thì tổng sẽ lớn hơn ${cap} kg — vậy bao để lại là bao nào?`,
            ],
            explanation: `Chỉ có bộ 3 bao ${w0} + ${w1} + ${w2} = ${sumLightest3} kg ≤ ${cap} kg. Vậy phải để lại bao nặng ${w3} kg.`,
            source: 'generated',
          };
        }
      }
      // Fallback chuẩn xác 100%
      return {
        id: uid('m3b4wcf'),
        templateId: 'm3_b4_weight_cap_leftover',
        signature: sig('m3_wcap', [45, 51, 52, 60, 150]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Thám tử: Chọn tải trọng xe chở hàng',
        level: 4,
        kind: 'numpad',
        prompt: 'Có 4 bao thóc nặng 51 kg, 45 kg, 52 kg và 60 kg. Xe chỉ chở được tối đa 150 kg nên phải để lại 1 bao. Hỏi bao để lại nặng bao nhiêu kg?',
        answer: '60',
        unit: 'kg',
        hints: [
          'Cộng thử 3 bao nhẹ nhất: 45 + 51 + 52 = 148 kg.',
          '148 kg ≤ 150 kg nên xe chở vừa đúng 3 bao này!',
          'Bao còn thừa lại không lên xe được nặng bao nhiêu kg?',
        ],
        explanation: '45 + 51 + 52 = 148 kg ≤ 150 kg; mọi cách chọn 3 bao khác đều vượt 150 kg → để lại bao 60 kg.',
        source: 'generated',
      };
    },
  },

  // 30. m4_b2_polyline_mixed_3units
  {
    id: 'm4_b2_polyline_mixed_3units',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const mVal = randInt(1, 3); // m -> mVal * 100 cm
      const dmVal = randInt(12, 35); // dm -> dmVal * 10 cm
      const cmVal = randInt(20, 80);
      // Cũng có nhánh cộng 3 đoạn cm ra tròn mét!
      if (Math.random() < 0.5) {
        const totalM = randInt(3, 8);
        const totalCm = totalM * 100;
        const s1 = randInt(105, Math.floor(totalCm / 3));
        const s2 = randInt(115, Math.floor(totalCm / 2));
        const s3 = totalCm - s1 - s2;
        if (s3 >= 80) {
          return {
            id: uid('m4b2pm1'),
            templateId: 'm4_b2_polyline_mixed_3units',
            signature: sig('m4_pm_m', [s1, s2, s3]),
            termTag: 'ck2',
            subject: 'math',
            trackId: 'track-4',
            topic: 'Đường gấp khúc & đổi sang mét',
            level: 2,
            kind: 'numpad',
            prompt: `Con kiến bò theo đường gấp khúc gồm 3 đoạn dài lần lượt ${s1} cm, ${s2} cm và ${s3} cm. Hỏi con kiến đã bò được tất cả bao nhiêu MÉT?`,
            answer: String(totalM),
            unit: 'm',
            visual: {
              type: 'polyline',
              points: ['A', 'B', 'C', 'D'],
              lengths: [s1, s2, s3],
              unit: 'cm',
            },
            hints: [
              `Tính tổng độ dài theo xăng-ti-mét trước: ${s1} + ${s2} + ${s3}.`,
              `Tổng độ dài là ${totalCm} cm.`,
              `Đổi từ cm sang MÉT nhớ 100 cm = 1 m (bỏ hai chữ số 0 ở cuối)!`,
            ],
            explanation: `Tổng độ dài: ${s1} + ${s2} + ${s3} = ${totalCm} cm = ${totalM} m.`,
            source: 'generated',
          };
        }
      }
      const ansCm = mVal * 100 + dmVal * 10 + cmVal;
      return {
        id: uid('m4b2pm2'),
        templateId: 'm4_b2_polyline_mixed_3units',
        signature: sig('m4_pm_mix', [mVal, dmVal, cmVal]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đường gấp khúc trộn 3 đơn vị (m, dm, cm)',
        level: 2,
        kind: 'numpad',
        prompt: `Đường gấp khúc ABCD gồm đoạn AB = ${mVal} m, BC = ${dmVal} dm và CD = ${cmVal} cm. Tính độ dài đường gấp khúc ABCD theo đơn vị xăng-ti-mét:`,
        answer: String(ansCm),
        unit: 'cm',
        hints: [
          `Đổi tất cả về cùng đơn vị cm trước: ${mVal} m = ${mVal * 100} cm; ${dmVal} dm = ${dmVal * 10} cm.`,
          `Phép tính tổng là: ${mVal * 100} + ${dmVal * 10} + ${cmVal}.`,
          `Cộng lần lượt các số vừa đổi để tìm kết quả theo cm!`,
        ],
        explanation: `${mVal} m = ${mVal * 100} cm; ${dmVal} dm = ${dmVal * 10} cm. Tổng = ${mVal * 100} + ${dmVal * 10} + ${cmVal} = ${ansCm} (cm).`,
        source: 'generated',
      };
    },
  },

  // 31. m4_b2_compare_units_mul5
  {
    id: 'm4_b2_compare_units_mul5',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck2',
    kind: 'mcq',
    build() {
      const base = pick([2, 5]);
      const k = randInt(4, 9);
      const leftDm = base * k;
      const leftCm = leftDm * 10;
      const rel = pick(['<', '>', '=']);
      const delta = rel === '=' ? 0 : rel === '<' ? randInt(15, 110) : -randInt(15, Math.min(110, leftCm - 40));
      const rightCm = leftCm + delta;
      const subB = randInt(120, 280);
      const subA = rightCm + subB;
      const ans = leftCm < rightCm ? '<' : leftCm > rightCm ? '>' : '=';
      return {
        id: uid('m4b2cu'),
        templateId: 'm4_b2_compare_units_mul5',
        signature: sig('m4_cum5', [base, k, subA, subB]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'So sánh có đổi đơn vị & bảng nhân 2/5',
        level: 2,
        kind: 'mcq',
        prompt: `Chọn dấu thích hợp (<, >, =) điền vào chỗ chấm: ${base} dm × ${k}  ...  ${subA} cm - ${subB} cm`,
        options: ['<', '>', '='],
        answer: ans,
        hints: [
          `Tính vế trái trước rồi đổi sang cm: ${base} dm × ${k} = ${leftDm} dm = ${leftCm} cm.`,
          `Tính vế phải: ${subA} cm - ${subB} cm = ${rightCm} cm.`,
          `So sánh ${leftCm} cm với ${rightCm} cm để chọn dấu nhé!`,
        ],
        explanation: `Vế trái = ${leftDm} dm = ${leftCm} cm; vế phải = ${rightCm} cm → điền dấu "${ans}".`,
        source: 'generated',
      };
    },
  },

  // 32. m4_b2_probability_words
  {
    id: 'm4_b2_probability_words',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck2',
    kind: 'mcq',
    smallPool: true,
    build() {
      const bank = [
        {
          prompt: 'Trong hộp kín chỉ có 5 viên bi màu đỏ. Không nhìn vào hộp, Na lấy ra 1 viên bi. Khả năng Na lấy được viên bi màu xanh là:',
          options: ['Chắc chắn', 'Có thể', 'Không thể'],
          answer: 'Không thể',
          exp: 'Trong hộp chỉ toàn bi đỏ, không có viên bi xanh nào nên KHÔNG THỂ lấy ra bi xanh.',
        },
        {
          prompt: 'Trong hộp kín chỉ có 6 viên bi màu vàng. Không nhìn vào hộp, Minh lấy ra 1 viên bi. Khả năng Minh lấy được viên bi màu vàng là:',
          options: ['Chắc chắn', 'Có thể', 'Không thể'],
          answer: 'Chắc chắn',
          exp: 'Trong hộp 100% là bi vàng nên kiểu gì cũng CHẮC CHẮN lấy được bi vàng.',
        },
        {
          prompt: 'Trong giỏ có 4 quả táo và 3 quả lê. An nhắm mắt lấy ra 1 quả. Khả năng An lấy trúng quả lê là:',
          options: ['Chắc chắn', 'Có thể', 'Không thể'],
          answer: 'Có thể',
          exp: 'Trong giỏ có cả táo lẫn lê nên khi lấy 1 quả thì CÓ THỂ trúng lê (hoặc trúng táo).',
        },
        {
          prompt: 'Giỏ có 3 quả táo và 2 quả lê. Ba bạn mỗi người lấy 1 quả (không nhìn). Khẳng định nào dưới đây ĐÚNG?',
          options: [
            'Không thể còn 3 quả trong giỏ',
            'Chắc chắn còn 2 quả trong giỏ',
            'Có thể còn lại 2 quả lê',
            'Cả ba khẳng định trên đều đúng',
          ],
          answer: 'Cả ba khẳng định trên đều đúng',
          exp: 'Ban đầu có 5 quả, lấy đi 3 quả chắc chắn còn đúng 2 quả (không thể còn 3 quả), và nếu 3 bạn lấy hết 3 quả táo thì có thể còn lại 2 quả lê.',
        },
        {
          prompt: 'Hộp có 3 thẻ xanh và 2 thẻ đỏ. Không nhìn vào hộp, Hà rút ra 4 thẻ. Khẳng định nào dưới đây là CHẮC CHẮN ĐÚNG?',
          options: [
            'Chắc chắn có ít nhất 1 thẻ đỏ',
            'Chắc chắn cả 4 thẻ đều màu xanh',
            'Không thể có thẻ xanh nào',
            'Chắc chắn có 3 thẻ đỏ',
          ],
          answer: 'Chắc chắn có ít nhất 1 thẻ đỏ',
          exp: 'Chỉ có 3 thẻ xanh, nên khi rút 4 thẻ thì ít nhất 1 thẻ bắt buộc phải là thẻ đỏ.',
        },
      ];
      const item = pick(bank);
      return {
        id: uid('m4b2pr'),
        templateId: 'm4_b2_probability_words',
        signature: sig('m4_prob', [item.prompt.slice(0, 26)]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Khả năng xảy ra (Chắc chắn / Có thể / Không thể)',
        level: 2,
        kind: 'mcq',
        prompt: item.prompt,
        options: item.options,
        answer: item.answer,
        hints: [
          'Đọc thật kỹ xem trong giỏ/hộp có những loại nào và số lượng bao nhiêu.',
          'Phân biệt: "Chắc chắn" = luôn luôn xảy ra; "Có thể" = lúc trúng lúc không; "Không thể" = chẳng bao giờ xảy ra.',
          'Kiểm tra từng phương án với số lượng thực tế trong đề nhé!',
        ],
        explanation: item.exp,
        source: 'generated',
      };
    },
  },

  // 33. m4_b3_elapsed_time
  {
    id: 'm4_b3_elapsed_time',
    trackId: 'track-4',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      if (Math.random() < 0.35) {
        // Đến muộn m phút (hoặc cộng phút qua mốc giờ chẵn: vd 14 giờ 45 phút + 25 phút = 15 giờ 10 phút)
        const baseHour = randInt(13, 17);
        const startMin = pick([45, 50]);
        const addMin = pick([20, 25, 30]);
        const endMin = startMin + addMin - 60;
        const endHour = baseHour + 1;
        return {
          id: uid('m4b3et2'),
          templateId: 'm4_b3_elapsed_time',
          signature: sig('m4_et_late', [baseHour, startMin, addMin]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Tính giờ đến muộn / cộng phút qua giờ chẵn',
          level: 3,
          kind: 'numpad',
          prompt: `Xe buýt khởi hành lúc ${baseHour} giờ ${startMin} phút và đi hết ${addMin} phút thì tới trạm. Hỏi xe tới trạm lúc ${endHour} giờ bao nhiêu phút?`,
          answer: String(endMin),
          unit: 'phút',
          mathCheck: { a: startMin + addMin, b: 60, op: '-', expected: endMin },
          hints: [
            `Cộng số phút trước: ${startMin} + ${addMin} = ${startMin + addMin} phút.`,
            `Nhớ 1 giờ = 60 phút nên ${startMin + addMin} phút = 1 giờ và phần phút dư.`,
            `Lấy ${startMin + addMin} - 60 để tìm số phút sau ${endHour} giờ nhé!`,
          ],
          explanation: `${startMin} + ${addMin} = ${startMin + addMin} phút = 1 giờ ${endMin} phút → xe tới trạm lúc ${endHour} giờ ${endMin} phút.`,
          source: 'generated',
        };
      }
      const startAm = randInt(8, 11); // 8..11 giờ sáng
      const endPm = randInt(1, 6); // 1..6 giờ chiều (= 13..18 giờ)
      const end24 = endPm + 12;
      const ans = end24 - startAm;
      return {
        id: uid('m4b3et'),
        templateId: 'm4_b3_elapsed_time',
        signature: sig('m4_et', [startAm, endPm]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Tính thời gian vắt qua 12 giờ trưa',
        level: 3,
        kind: 'numpad',
        prompt: `Một chiếc ô tô xuất phát từ bến A lúc ${startAm} giờ sáng và đến bến B lúc ${endPm} giờ chiều cùng ngày. Hỏi ô tô đi hết bao nhiêu giờ?`,
        answer: String(ans),
        unit: 'giờ',
        mathCheck: { a: end24, b: startAm, op: '-', expected: ans },
        hints: [
          `Cẩn thận đừng lấy ${startAm} - ${endPm} nhé! Thời gian đi vắt qua mốc 12 giờ trưa.`,
          `Đổi ${endPm} giờ chiều sang giờ trong ngày (24 giờ): ${endPm} + 12 = ${end24} giờ (hoặc tách: từ ${startAm} giờ tới 12 giờ là ${12 - startAm} giờ, rồi cộng thêm ${endPm} giờ chiều).`,
          `Tính ${end24} - ${startAm} (hoặc ${12 - startAm} + ${endPm}) nhé!`,
        ],
        explanation: `${endPm} giờ chiều là ${end24} giờ. Thời gian đi là: ${end24} - ${startAm} = ${ans} (giờ).`,
        source: 'generated',
      };
    },
  },

  // 34. m4_b3_balance_both_sides
  {
    id: 'm4_b3_balance_both_sides',
    trackId: 'track-4',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const pairs = [
        { light: 'duck', lightName: 'con vịt', heavy: 'dog', heavyName: 'con chó' },
        { light: 'chicken', lightName: 'con gà', heavy: 'cat', heavyName: 'con mèo' },
        { light: 'rabbit', lightName: 'con thỏ', heavy: 'goose', heavyName: 'con ngỗng' },
        { light: 'cat', lightName: 'con mèo', heavy: 'dog', heavyName: 'con chó' },
      ];
      const p = pick(pairs);
      const wRight = randInt(2, 5);
      const diff = randInt(3, 9);
      const wLeft = wRight + diff;
      return {
        id: uid('m4b3bb'),
        templateId: 'm4_b3_balance_both_sides',
        signature: sig('m4_bb', [p.light, p.heavy, wLeft, wRight]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Cân 2 đĩa có vật ở cả hai bên',
        level: 3,
        kind: 'numpad',
        prompt: `Quan sát chiếc cân đang thăng bằng: Đĩa trái có ${p.lightName} và quả cân ${wLeft} kg; đĩa phải có ${p.heavyName} và quả cân ${wRight} kg. Hỏi ${p.heavyName} nặng hơn ${p.lightName} bao nhiêu ki-lô-gam?`,
        answer: String(diff),
        unit: 'kg',
        mathCheck: { a: wLeft, b: wRight, op: '-', expected: diff },
        visual: {
          type: 'balance-scale',
          mode: 'both-sides',
          leftAnimal: p.light,
          leftWeight: wLeft,
          rightAnimal: p.heavy,
          rightWeight: wRight,
        },
        hints: [
          `Cân đang thăng bằng nên tổng bên trái bằng tổng bên phải.`,
          `Cùng nhấc bớt ${wRight} kg ở cả hai đĩa cân đi thì cân vẫn thăng bằng!`,
          `Khi đó đĩa phải còn đúng ${p.heavyName}, đĩa trái còn ${p.lightName} và (${wLeft} - ${wRight}) kg — hãy tính phép trừ đó!`,
        ],
        explanation: `Bớt chung ${wRight} kg ở hai đĩa: ${p.heavyName} nặng bằng ${p.lightName} cộng thêm ${wLeft} - ${wRight} = ${diff} kg. Vậy ${p.heavyName} nặng hơn ${diff} kg.`,
        source: 'generated',
      };
    },
  },

  // 35. m4_b4_guaranteed_other_color
  {
    id: 'm4_b4_guaranteed_other_color',
    trackId: 'track-4',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const items = [
        { aName: 'bút đỏ', bName: 'bút xanh', unit: 'chiếc' },
        { aName: 'viên bi vàng', bName: 'viên bi xanh', unit: 'viên' },
        { aName: 'quả táo', bName: 'quả cam', unit: 'quả' },
        { aName: 'kẹo dâu', bName: 'kẹo chanh', unit: 'chiếc' },
      ];
      const it = pick(items);
      const a = randInt(4, 9);
      const b = randInt(5, 11);
      const minGuaranteed = randInt(2, Math.min(5, b));
      const m = a + minGuaranteed;
      return {
        id: uid('m4b4go'),
        templateId: 'm4_b4_guaranteed_other_color',
        signature: sig('m4_guar', [a, b, m]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Bốc không nhìn chắc chắn có ít nhất',
        level: 4,
        kind: 'numpad',
        prompt: `Trong túi kín có ${a} ${it.aName} và ${b} ${it.bName}. Không nhìn vào túi, bạn lấy ra ngẫu nhiên ${m} ${it.unit}. Hỏi trong số lấy ra CHẮC CHẮN có ít nhất bao nhiêu ${it.bName}?`,
        answer: String(minGuaranteed),
        unit: it.unit,
        mathCheck: { a: m, b: a, op: '-', expected: minGuaranteed },
        hints: [
          `Xét trường hợp ít ${it.bName} nhất: bạn lấy hết sạch toàn bộ ${a} ${it.aName} trước!`,
          `Vì tổng cộng lấy ${m} ${it.unit}, sau khi lấy hết ${a} ${it.aName} thì phần còn lại bắt buộc phải là ${it.bName}.`,
          `Tính ${m} - ${a} để tìm số ${it.bName} ít nhất chắc chắn có!`,
        ],
        explanation: `Trường hợp lấy nhiều ${it.aName} nhất cũng chỉ lấy được tối đa ${a} ${it.unit}. Vậy chắc chắn có ít nhất ${m} - ${a} = ${minGuaranteed} (${it.bName}).`,
        source: 'generated',
      };
    },
  },

  // 36. m4_b4_count_quad_variant
  {
    id: 'm4_b4_count_quad_variant',
    trackId: 'track-4',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const variants = [
        {
          variant: 'trapezoid-ah-bh',
          ans: QUAD_VARIANT_ANSWERS['trapezoid-ah-bh'],
          hints: [
            'Hình tứ giác có đúng 4 cạnh (cẩn thận không đếm nhầm các hình tam giác 3 cạnh!).',
            '3 hình đơn đều là hình tam giác, nên hãy ghép 2 hình cạnh nhau hoặc ghép cả 3 hình.',
            'Đếm các tứ giác ghép: ABHD, ABCH và hình lớn ABCD!',
          ],
          exp: 'Các hình tứ giác gồm: ABHD, ABCH và ABCD → có đúng 3 hình tứ giác.',
        },
        {
          variant: 'trapezoid-3-bands',
          ans: QUAD_VARIANT_ANSWERS['trapezoid-3-bands'],
          hints: [
            'Ở giữa có 1 hình tứ giác đơn (ABKH); hai bên là 2 hình tam giác.',
            'Ghép hình giữa với từng tam giác hai bên được thêm 2 hình tứ giác (ABKD và ABCH).',
            'Cộng thêm hình thang lớn ABCD bên ngoài nữa xem được tổng mấy hình nhé!',
          ],
          exp: 'Gồm 4 hình tứ giác: ABKH, ABKD, ABCH và ABCD.',
        },
        {
          variant: 'trapezoid-2-wings',
          ans: QUAD_VARIANT_ANSWERS['trapezoid-2-wings'],
          hints: [
            'Đếm theo cạnh trên: dùng nửa trái AM được 2 hình (AMNH, AMND); dùng nửa phải MB được 2 hình (MBKN, MBCN).',
            'Dùng cả cạnh trên AB được 4 hình: ABKH, ABKD, ABCH và hình lớn ABCD.',
            'Cộng 2 + 2 + 4 để tìm tổng số hình tứ giác nhé!',
          ],
          exp: 'Gồm đúng 8 hình tứ giác: AMNH, AMND, MBKN, MBCN, ABKH, ABKD, ABCH và ABCD.',
        },
      ];
      const v = pick(variants);
      return {
        id: uid('m4b4qd'),
        templateId: 'm4_b4_count_quad_variant',
        signature: sig('m4_quad', [v.variant]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Đếm hình tứ giác ghép',
        level: 4,
        kind: 'numpad',
        prompt: 'Quan sát kỹ hình vẽ bên dưới (nhớ tính cả các hình ghép và KHÔNG đếm hình tam giác). Có tất cả bao nhiêu hình tứ giác?',
        answer: String(v.ans),
        unit: 'hình',
        visual: {
          type: 'quad-count',
          variant: v.variant,
          showLabels: true,
        },
        hints: v.hints,
        explanation: v.exp,
        source: 'generated',
      };
    },
  },
];

export const HK2_TEMPLATES = [...GK2_TEMPLATES, ...CK2_TEMPLATES];
