/**
 * Bộ sinh đề Toán Lớp 2 nâng cao & tư duy (Pha 2):
 * - Hơn 45 templateId phủ đủ 4 Mạch × 4 Bậc độ khó + gắn nhãn học kỳ `termTag` (`gk1`|`ck1`|`gk2`|`ck2`).
 * - 3 cơ chế chống lặp: Shuffle Bag (xào không hoàn lại), canonicalSignature (chuẩn hóa giao hoán),
 *   và cửa sổ `recentSignatures` (100 câu; tự nới 15 câu với tập nhỏ để không kẹt vòng lặp).
 * - Sinh ngược + tự tạo bẫy `spot-mistake` ở cả 4 mạch + Gợi ý 3 cấp KHÔNG lộ đáp số.
 * - Hàm `verifyMathQuestion()` kiểm chứng đáp án bằng JS 100%.
 */

import {
  GROUP_CONTAINERS,
  QUEUE_ACTIVITIES,
  RULER_OBJECTS,
  SHOP_ITEMS,
  TRANSFER_ITEMS,
  TWO_STEP_CONTEXTS,
  buildMulPlusPrompt,
  buildQueuePrompt,
  buildShopChangePrompt,
  buildTransferEqualizePrompt,
  buildTwoStepPrompt,
  pickItem,
  pickTwoDistinctNames,
} from './storyPools.js';
import { HK1_TEMPLATES } from './hk1Templates.js';
import { HK2_TEMPLATES } from './hk2Templates.js';

export const TERM_ORDER = ['gk1', 'ck1', 'gk2', 'ck2'];
export const ALLOWED_TERMS_BY_EXAM = {
  gk1: ['gk1'],
  ck1: ['gk1', 'ck1'],
  gk2: ['gk1', 'ck1', 'gk2'],
  ck2: ['gk1', 'ck1', 'gk2', 'ck2'],
};

const MAX_RECENT_SIGNATURES = 100;
const SMALL_POOL_RECENT_WINDOW = 15;

let _uidSeq = 1;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uid(prefix) {
  _uidSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${_uidSeq}-${randInt(10, 99)}`;
}

/**
 * Chuẩn hóa chữ ký phép tính giao hoán để chống trùng (vd: 48+37 và 37+48 cùng 1 chữ ký).
 */
export function canonicalSignature(tag, parts = [], commutative = false) {
  const normalized = commutative
    ? [...parts].map((x) => Number(x)).sort((a, b) => a - b)
    : parts;
  return `${tag}:${normalized.join('_')}`;
}

function computeOp(a, b, op) {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
    case '×':
    case 'x':
      return a * b;
    case '/':
    case ':':
      return b !== 0 && a % b === 0 ? a / b : null;
    default:
      return null;
  }
}

/**
 * Kiểm chứng phép tính Toán học bằng JS để đảm bảo đáp án chính xác 100%.
 * Hỗ trợ: mathCheck, biểu thức cộng/trừ nhiều số, câu tìm lỗi sai và câu tự luận 2 bước.
 */
export function verifyMathQuestion(question) {
  if (!question || question.subject !== 'math') {
    return { checked: false, isCorrect: true };
  }

  // Kiểm tra câu tự luận 2 bước trong Phòng Thi
  if (question.kind === 'two-step' && Array.isArray(question.steps) && question.steps.length === 2) {
    for (const st of question.steps) {
      if (st.mathCheck) {
        const expected = computeOp(st.mathCheck.a, st.mathCheck.b, st.mathCheck.op);
        if (expected === null || Number(st.answer) !== expected) {
          return { checked: true, isCorrect: false };
        }
      }
    }
    return { checked: true, isCorrect: true };
  }

  let expr = null;
  let computed = null;

  if (
    question.mathCheck &&
    typeof question.mathCheck.a === 'number' &&
    typeof question.mathCheck.b === 'number' &&
    question.mathCheck.op
  ) {
    expr = {
      a: question.mathCheck.a,
      b: question.mathCheck.b,
      op: question.mathCheck.op,
    };
    computed = computeOp(expr.a, expr.b, expr.op);
  } else if (
    (question.kind === 'numpad' || question.kind === 'mcq') &&
    typeof question.prompt === 'string'
  ) {
    const chainMatch = question.prompt.match(
      /(?:^|[^\d])(\d+(?:\s*[+\-×x*:/]\s*\d+)+)\s*=\s*\?/
    );
    if (chainMatch) {
      const tokens = chainMatch[1].match(/\d+|[+\-×x*:/]/g) || [];
      if (tokens.length === 3) {
        expr = { a: Number(tokens[0]), op: tokens[1], b: Number(tokens[2]) };
        computed = computeOp(expr.a, expr.b, expr.op);
      } else if (
        tokens.length >= 5 &&
        tokens.every((t, i) => (i % 2 === 0 ? /^\d+$/.test(t) : t === '+' || t === '-'))
      ) {
        let acc = Number(tokens[0]);
        for (let i = 1; i < tokens.length; i += 2) {
          const op = tokens[i];
          const val = Number(tokens[i + 1]);
          acc = op === '+' ? acc + val : acc - val;
        }
        computed = acc;
      }
    }
  } else if (
    question.kind === 'spot-mistake' &&
    Array.isArray(question.mistake?.segments) &&
    question.mistake.segments.length === 5 &&
    question.mistake.segments[3] === '=' &&
    question.mistake.errorIndex === 4
  ) {
    const a = Number(question.mistake.segments[0]);
    const op = question.mistake.segments[1];
    const b = Number(question.mistake.segments[2]);
    if (!Number.isNaN(a) && !Number.isNaN(b)) {
      expr = { a, b, op };
      computed = computeOp(expr.a, expr.b, expr.op);
    }
  }

  if (computed === null || Number.isNaN(computed)) {
    return { checked: false, isCorrect: true };
  }

  if (question.kind === 'numpad' || question.kind === 'column-math') {
    if (Number(question.answer) === computed) {
      return { checked: true, isCorrect: true };
    }
    return {
      checked: true,
      isCorrect: false,
      fixedQuestion: {
        ...question,
        answer: String(computed),
        mathCheck: expr ? { ...expr, expected: computed } : question.mathCheck,
      },
    };
  }

  if (question.kind === 'mcq') {
    const ansStr = String(question.answer || '').trim();
    const numMatch = ansStr.match(/^-?\d+/);
    if (!numMatch) return { checked: false, isCorrect: true };
    if (Number(numMatch[0]) === computed) {
      return { checked: true, isCorrect: true };
    }
    const suffix = ansStr.slice(numMatch[0].length).trim();
    const fixedStr = suffix ? `${computed} ${suffix}` : String(computed);
    const opts = new Set([fixedStr]);
    for (const d of [-2, -1, 1, 2, 10]) {
      if (opts.size >= 4) break;
      if (computed + d >= 0) opts.add(suffix ? `${computed + d} ${suffix}` : String(computed + d));
    }
    return {
      checked: true,
      isCorrect: false,
      fixedQuestion: {
        ...question,
        answer: fixedStr,
        options: shuffleArray([...opts]),
        mathCheck: expr ? { ...expr, expected: computed } : question.mathCheck,
      },
    };
  }

  if (question.kind === 'spot-mistake' && question.mistake) {
    const numMatch = String(question.mistake.correctFix || '').match(/^-?\d+/);
    if (!numMatch) return { checked: false, isCorrect: true };
    if (Number(numMatch[0]) === computed) {
      return { checked: true, isCorrect: true };
    }
    const suffix = String(question.mistake.correctFix).slice(numMatch[0].length).trim();
    const fixedStr = suffix ? `${computed} ${suffix}` : String(computed);
    const opts = [...new Set([fixedStr, ...(question.mistake.correctionOptions || [])])].slice(0, 3);
    return {
      checked: true,
      isCorrect: false,
      fixedQuestion: {
        ...question,
        answer: fixedStr,
        mistake: {
          ...question.mistake,
          correctFix: fixedStr,
          correctionOptions: shuffleArray(opts),
        },
        mathCheck: expr ? { ...expr, expected: computed } : question.mathCheck,
      },
    };
  }

  return { checked: true, isCorrect: true };
}

/**
 * Lọc danh sách câu hỏi cho các chế độ học & mini-game.
 */
export function selectQuestionsForMode(
  allQuestions,
  { trackId = null, level = null, kindFilter = null } = {}
) {
  let pool = allQuestions;
  if (trackId) {
    const byTrack = pool.filter((q) => q.trackId === trackId);
    if (byTrack.length > 0) pool = byTrack;
  }
  if (kindFilter) {
    const allowed = Array.isArray(kindFilter) ? kindFilter : [kindFilter];
    const byKind = pool.filter((q) => allowed.includes(q.kind));
    if (byKind.length > 0) pool = byKind;
  }
  if (level) {
    const levels = Array.isArray(level) ? level : [level];
    const byLevel = pool.filter((q) => levels.includes(q.level));
    if (byLevel.length > 0) pool = byLevel;
  }
  return pool;
}

/* ============================================================
   KHO ~46 TEMPLATE SINH ĐỀ CHÍNH XÁC (4 MẠCH × 4 BẬC)
   ============================================================ */

function makeUniqueOptions(correct, candidates, suffix = '') {
  const fmt = (v) => (suffix ? `${v} ${suffix}` : String(v));
  const correctStr = fmt(correct);
  const set = new Set([correctStr]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (typeof c === 'number' && c < 0) continue;
    const s = fmt(c);
    if (s !== correctStr) set.add(s);
  }
  let bump = 1;
  while (set.size < 4 && typeof correct === 'number') {
    set.add(fmt(correct + bump));
    bump += 1;
  }
  return shuffleArray([...set]);
}

function makeSpotOptions(correct, distractors, suffix = '') {
  const fmt = (v) => (suffix ? `${v} ${suffix}` : String(v));
  const correctStr = fmt(correct);
  const set = new Set([correctStr]);
  for (const d of distractors) {
    if (set.size >= 3) break;
    if (typeof d === 'number' && d < 0) continue;
    const s = fmt(d);
    if (s !== correctStr) set.add(s);
  }
  let bump = 1;
  while (set.size < 3 && typeof correct === 'number') {
    set.add(fmt(correct + bump));
    bump += 1;
  }
  return shuffleArray([...set]);
}

export const TEMPLATE_REGISTRY = [
  /* ===================== MẠCH 1: CỘNG TRỪ QUA 10, CÓ NHỚ 100 & PHẠM VI 1000 ===================== */
  {
    id: 't1_l1_add_over10',
    trackId: 'track-1',
    level: 1,
    termTag: 'gk1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const a = randInt(6, 9);
      const b = randInt(11 - a, 9);
      const ans = a + b;
      const need = 10 - a;
      return {
        id: uid('t1l1a'),
        templateId: 't1_l1_add_over10',
        signature: canonicalSignature('add10', [a, b], true),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Cộng qua 10',
        level: 1,
        kind: 'numpad',
        prompt: `Tính nhẩm nhanh bằng cách làm tròn 10: ${a} + ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '+', expected: ans },
        visual: { type: 'ten-frame', a, b, op: '+' },
        hints: [
          `Số ${a} cần thêm mấy để tròn 10 nhỉ?`,
          `Tách ${b} thành ${need} và ${b - need}, ghép ${a} + ${need} = 10.`,
          `Cộng tiếp 10 với ${b - need} để tìm đáp số cuối cùng nhé!`,
        ],
        explanation: `${a} + ${b} = (${a} + ${need}) + ${b - need} = 10 + ${b - need} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l1_sub_over10',
    trackId: 'track-1',
    level: 1,
    termTag: 'gk1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const a = randInt(11, 18);
      const b = randInt(a - 9, 9);
      const ans = a - b;
      const to10 = a - 10;
      const rem = b - to10;
      return {
        id: uid('t1l1s'),
        templateId: 't1_l1_sub_over10',
        signature: canonicalSignature('sub10', [a, b]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Trừ qua 10',
        level: 1,
        kind: 'numpad',
        prompt: `Tính nhẩm lùi về 10: ${a} - ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '-', expected: ans },
        visual: { type: 'ten-frame', a, b, op: '-' },
        hints: [
          `Tách ${b} để lùi từ ${a} về đúng 10 trước.`,
          `Lấy ${a} - ${to10} = 10, còn phải trừ tiếp ${rem} nữa.`,
          `Tính nhẩm 10 - ${rem} là ra ngay kết quả!`,
        ],
        explanation: `${a} - ${b} = (${a} - ${to10}) - ${rem} = 10 - ${rem} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l2_add_carry_100',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const onesA = randInt(3, 9);
      const onesB = randInt(10 - onesA, 9);
      const tensA = randInt(1, 5);
      const tensB = randInt(1, 8 - tensA);
      const a = tensA * 10 + onesA;
      const b = tensB * 10 + onesB;
      const ans = a + b;
      return {
        id: uid('t1l2a'),
        templateId: 't1_l2_add_carry_100',
        signature: canonicalSignature('add100', [a, b], true),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Cộng có nhớ phạm vi 100',
        level: 2,
        kind: 'numpad',
        prompt: `Đặt tính rồi tính phép cộng có nhớ: ${a} + ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '+', expected: ans },
        columnMeta: { a, b, op: '+', carry: true },
        visual: { type: 'column-card', a, b, op: '+', showAnswer: false },
        hints: [
          `Cộng hàng đơn vị trước: ${onesA} + ${onesB} có lớn hơn hoặc bằng 10 không?`,
          `${onesA} + ${onesB} = ${onesA + onesB}, viết ${ans % 10} nhớ 1 sang hàng chục.`,
          `Tính hàng chục: ${tensA} + ${tensB} rồi cộng thêm 1 nhớ, ghép với hàng đơn vị nhé!`,
        ],
        explanation: `${onesA} + ${onesB} = ${onesA + onesB} viết ${ans % 10} nhớ 1; ${tensA} + ${tensB} + 1 = ${Math.floor(ans / 10)} → ${a} + ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l2_sub_borrow_100',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const onesA = randInt(0, 7);
      const onesB = randInt(onesA + 1, 9);
      const tensB = randInt(1, 5);
      const tensA = randInt(tensB + 2, 9);
      const a = tensA * 10 + onesA;
      const b = tensB * 10 + onesB;
      const ans = a - b;
      return {
        id: uid('t1l2s'),
        templateId: 't1_l2_sub_borrow_100',
        signature: canonicalSignature('sub100', [a, b]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Trừ có nhớ phạm vi 100',
        level: 2,
        kind: 'numpad',
        prompt: `Đặt tính rồi tính phép trừ có nhớ: ${a} - ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '-', expected: ans },
        columnMeta: { a, b, op: '-', carry: true },
        visual: { type: 'column-card', a, b, op: '-', showAnswer: false },
        hints: [
          `Hàng đơn vị: ${onesA} không trừ được ${onesB}, cần mượn 1 chục thành ${onesA + 10}.`,
          `Tính ${onesA + 10} - ${onesB} = ${ans % 10}, viết ${ans % 10} và nhớ trả 1 sang hàng chục.`,
          `Hàng chục: lấy ${tensA} trừ đi (${tensB} + 1) để ghép ra kết quả cuối!`,
        ],
        explanation: `${onesA + 10} - ${onesB} = ${ans % 10} nhớ 1; ${tensA} - ${tensB + 1} = ${Math.floor(ans / 10)} → ${a} - ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l2_round_tens_1000',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const isAdd = Math.random() < 0.5;
      if (isAdd) {
        const h1 = randInt(1, 5);
        const t1 = randInt(1, 6);
        const h2 = randInt(1, 9 - h1);
        const t2 = randInt(0, 9 - t1);
        const a = h1 * 100 + t1 * 10;
        const b = h2 * 100 + t2 * 10;
        const ans = a + b;
        return {
          id: uid('t1l2r'),
          templateId: 't1_l2_round_tens_1000',
          signature: canonicalSignature('r1000_add', [a, b], true),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Cộng nhẩm tròn chục (phạm vi 1000)',
          level: 2,
          kind: 'numpad',
          prompt: `Tính nhẩm các số tròn chục phạm vi 1000: ${a} + ${b} = ?`,
          answer: String(ans),
          mathCheck: { a, b, op: '+', expected: ans },
          hints: [
            `Cả hai số đều tận cùng là chữ số 0 nên hàng đơn vị vẫn là 0.`,
            `Cộng riêng hàng chục (${t1} + ${t2}) và hàng trăm (${h1} + ${h2}).`,
            `Ghép hàng trăm, hàng chục và thêm chữ số 0 ở cuối để chốt đáp án!`,
          ],
          explanation: `${a} + ${b} = ${ans}.`,
          source: 'generated',
        };
      }
      const h1 = randInt(4, 9);
      const t1 = randInt(3, 9);
      const h2 = randInt(1, h1 - 1);
      const t2 = randInt(0, t1);
      const a = h1 * 100 + t1 * 10;
      const b = h2 * 100 + t2 * 10;
      const ans = a - b;
      return {
        id: uid('t1l2rs'),
        templateId: 't1_l2_round_tens_1000',
        signature: canonicalSignature('r1000_sub', [a, b]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Trừ nhẩm tròn chục (phạm vi 1000)',
        level: 2,
        kind: 'numpad',
        prompt: `Tính nhẩm các số tròn chục phạm vi 1000: ${a} - ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '-', expected: ans },
        hints: [
          `Cả hai số đều là số tròn chục nên chữ số hàng đơn vị kết quả là 0.`,
          `Trừ hàng chục: ${t1} - ${t2}, rồi trừ hàng trăm: ${h1} - ${h2}.`,
          `Ghép ba hàng trăm – chục – đơn vị lại với nhau nhé!`,
        ],
        explanation: `${a} - ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l2_place_value_3digit',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const mode = pickRandom(['zero-tens', 'zero-ones', 'full']);
      const h = randInt(1, 9);
      const t = mode === 'zero-tens' ? 0 : randInt(1, 9);
      const o = mode === 'zero-ones' ? 0 : randInt(1, 9);
      const ans = h * 100 + t * 10 + o;
      const desc =
        mode === 'zero-tens'
          ? `${h} trăm và ${o} đơn vị (không có chục nào)`
          : mode === 'zero-ones'
            ? `${h} trăm và ${t} chục`
            : `${h} trăm, ${t} chục và ${o} đơn vị`;
      return {
        id: uid('t1l2pv'),
        templateId: 't1_l2_place_value_3digit',
        signature: canonicalSignature('pv3', [h, t, o]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Cấu tạo số có 3 chữ số',
        level: 2,
        kind: 'numpad',
        prompt: `Viết số có 3 chữ số gồm ${desc}:`,
        answer: String(ans),
        hints: [
          `Số có 3 chữ số gồm đủ 3 hàng: Trăm – Chục – Đơn vị.`,
          `Hàng nào không có thì phải ghi chữ số 0 giữ chỗ, không được bỏ trống.`,
          `Đặt chữ số ${h} ở hàng trăm, ${t} ở hàng chục và ${o} ở hàng đơn vị!`,
        ],
        explanation: `${h} trăm, ${t} chục, ${o} đơn vị viết thành số ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l2_build_minmax_3digit',
    trackId: 'track-1',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const includeZero = Math.random() < 0.6;
      const d1 = randInt(1, 5);
      const d2 = randInt(d1 + 1, 9);
      const d0 = includeZero ? 0 : randInt(1, 9);
      let digits = [d0, d1, d2];
      while (new Set(digits).size < 3) {
        digits = [includeZero ? 0 : randInt(1, 4), randInt(5, 7), randInt(8, 9)];
      }
      const sortedAsc = [...digits].sort((a, b) => a - b);
      const wantMin = Math.random() < 0.55;
      let ans;
      if (wantMin) {
        if (sortedAsc[0] === 0) {
          ans = sortedAsc[1] * 100 + 0 * 10 + sortedAsc[2];
        } else {
          ans = sortedAsc[0] * 100 + sortedAsc[1] * 10 + sortedAsc[2];
        }
      } else {
        ans = sortedAsc[2] * 100 + sortedAsc[1] * 10 + sortedAsc[0];
      }
      const shown = shuffleArray(digits);
      return {
        id: uid('t1l2mm'),
        templateId: 't1_l2_build_minmax_3digit',
        signature: canonicalSignature('mm3', [wantMin ? 0 : 1, ...sortedAsc]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Lập số 3 chữ số',
        level: 2,
        kind: 'numpad',
        prompt: `Từ ba thẻ số [${shown.join('], [')}], hãy lập số ${wantMin ? 'BÉ NHẤT' : 'LỚN NHẤT'} có 3 chữ số khác nhau:`,
        answer: String(ans),
        hints: [
          wantMin
            ? `Muốn số bé nhất, chọn chữ số bé nhất KHÁC 0 đặt ở hàng trăm.`
            : `Muốn số lớn nhất, đặt chữ số lớn nhất ở hàng trăm.`,
          wantMin && sortedAsc[0] === 0
            ? `Chú ý thẻ 0 không thể đứng ở hàng trăm, hãy đặt ${sortedAsc[1]} ở hàng trăm rồi mới tới 0!`
            : `Xếp lần lượt các thẻ còn lại theo thứ tự ${wantMin ? 'tăng dần' : 'giảm dần'}.`,
          `Ghép đúng thứ tự 3 hàng trăm – chục – đơn vị là ra đáp án!`,
        ],
        explanation: `Số ${wantMin ? 'bé nhất' : 'lớn nhất'} có 3 chữ số khác nhau từ [${shown.join(', ')}] là ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l3_add_sub_3digit',
    trackId: 'track-1',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const isAdd = Math.random() < 0.5;
      if (isAdd) {
        // Cộng 3 chữ số (có thể nhớ 1 lần ở hàng đơn vị)
        const carryOnes = Math.random() < 0.55;
        const a3 = carryOnes ? randInt(4, 9) : randInt(1, 5);
        const b3 = carryOnes ? randInt(10 - a3, 9) : randInt(1, 8 - a3);
        const c1 = carryOnes ? 1 : 0;
        const a2 = randInt(1, 4);
        const b2 = randInt(1, 8 - a2 - c1);
        const a1 = randInt(1, 5);
        const b1 = randInt(1, 8 - a1);
        const a = a1 * 100 + a2 * 10 + a3;
        const b = b1 * 100 + b2 * 10 + b3;
        const ans = a + b;
        return {
          id: uid('t1l3a3'),
          templateId: 't1_l3_add_sub_3digit',
          signature: canonicalSignature('add3d', [a, b], true),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Cộng số có 3 chữ số',
          level: 3,
          kind: 'numpad',
          prompt: `Đặt tính rồi tính phép cộng số 3 chữ số: ${a} + ${b} = ?`,
          answer: String(ans),
          mathCheck: { a, b, op: '+', expected: ans },
          columnMeta: { a, b, op: '+', carry: carryOnes },
          visual: { type: 'column-card', a, b, op: '+', showAnswer: false },
          hints: [
            `Cộng hàng đơn vị: ${a3} + ${b3} = ${a3 + b3}${carryOnes ? ' (nhớ 1 sang hàng chục)' : ''}.`,
            `Cộng hàng chục: ${a2} + ${b2}${carryOnes ? ' + 1 nhớ' : ''}.`,
            `Cộng tiếp hàng trăm ${a1} + ${b1} rồi ghép đủ 3 chữ số nhé!`,
          ],
          explanation: `${a} + ${b} = ${ans}.`,
          source: 'generated',
        };
      }
      // Trừ 3 chữ số (có thể nhớ 1 lần ở hàng đơn vị)
      const borrowOnes = Math.random() < 0.55;
      const a3 = borrowOnes ? randInt(0, 6) : randInt(4, 9);
      const b3 = borrowOnes ? randInt(a3 + 1, 9) : randInt(1, a3);
      const borrow = borrowOnes ? 1 : 0;
      const b2 = randInt(1, 4);
      const a2 = randInt(b2 + borrow + 1, 9);
      const b1 = randInt(1, 4);
      const a1 = randInt(b1 + 1, 9);
      const a = a1 * 100 + a2 * 10 + a3;
      const b = b1 * 100 + b2 * 10 + b3;
      const ans = a - b;
      return {
        id: uid('t1l3s3'),
        templateId: 't1_l3_add_sub_3digit',
        signature: canonicalSignature('sub3d', [a, b]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Trừ số có 3 chữ số',
        level: 3,
        kind: 'numpad',
        prompt: `Đặt tính rồi tính phép trừ số 3 chữ số: ${a} - ${b} = ?`,
        answer: String(ans),
        mathCheck: { a, b, op: '-', expected: ans },
        columnMeta: { a, b, op: '-', carry: borrowOnes },
        visual: { type: 'column-card', a, b, op: '-', showAnswer: false },
        hints: [
          borrowOnes
            ? `Hàng đơn vị: ${a3} < ${b3}, lấy ${a3 + 10} - ${b3}, nhớ trả 1 sang hàng chục.`
            : `Hàng đơn vị: tính ${a3} - ${b3}.`,
          `Hàng chục: lấy ${a2} trừ đi ${b2 + borrow}.`,
          `Hàng trăm: tính ${a1} - ${b1} rồi ghép 3 hàng lại nhé!`,
        ],
        explanation: `${a} - ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l3_chain_sub',
    trackId: 'track-1',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const a = randInt(68, 96);
      const b = randInt(16, 34);
      const c = randInt(12, Math.min(28, a - b - 9));
      const mid = a - b;
      const ans = mid - c;
      return {
        id: uid('t1l3cs'),
        templateId: 't1_l3_chain_sub',
        signature: canonicalSignature('chsub', [a, b, c]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Tính liên tiếp hai phép trừ',
        level: 3,
        kind: 'numpad',
        prompt: `Tính giá trị biểu thức từ trái sang phải: ${a} - ${b} - ${c} = ?`,
        answer: String(ans),
        hints: [
          `Với phép trừ liên tiếp, thực hiện lần lượt từ trái sang phải.`,
          `Bước 1: đặt tính ${a} - ${b} = ${mid}.`,
          `Bước 2: lấy ${mid} trừ tiếp ${c} để tìm đáp án cuối cùng!`,
        ],
        explanation: `${a} - ${b} - ${c} = ${mid} - ${c} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l3_count_digit_sum',
    trackId: 'track-1',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const s = randInt(4, 15);
      const matches = [];
      for (let n = 10; n <= 99; n++) {
        if (Math.floor(n / 10) + (n % 10) === s) matches.push(n);
      }
      const ans = matches.length;
      return {
        id: uid('t1l3ds'),
        templateId: 't1_l3_count_digit_sum',
        signature: canonicalSignature('dsum', [s]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Đếm số theo tổng chữ số',
        level: 3,
        kind: 'numpad',
        prompt: `Có tất cả bao nhiêu số có 2 chữ số mà tổng hai chữ số của nó bằng ${s}?`,
        answer: String(ans),
        unit: 'số',
        hints: [
          `Thử liệt kê có thứ tự theo chữ số hàng chục tăng dần (bắt đầu từ ${Math.floor(matches[0] / 10)}).`,
          `Các số nhỏ nhất thỏa mãn là: ${matches.slice(0, 3).join(', ')}...`,
          `Liệt kê đủ tới số lớn nhất (${matches[matches.length - 1]}) rồi đếm xem có mấy số nhé!`,
        ],
        explanation: `Các số thỏa mãn là: ${matches.join(', ')}. Có tất cả ${ans} số.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l3_spot_carry_trap',
    trackId: 'track-1',
    level: 3,
    termTag: 'ck1',
    kind: 'spot-mistake',
    build() {
      const [friend] = pickTwoDistinctNames();
      const isAdd = Math.random() < 0.5;
      if (isAdd) {
        const o1 = randInt(4, 9);
        const o2 = randInt(10 - o1, 9);
        const t1 = randInt(2, 5);
        const t2 = randInt(1, 8 - t1);
        const a = t1 * 10 + o1;
        const b = t2 * 10 + o2;
        const correct = a + b;
        const forgotCarry = correct - 10;
        const opts = makeSpotOptions(correct, [forgotCarry + 2, correct + 10, correct - 1]);
        return {
          id: uid('t1l3sp'),
          templateId: 't1_l3_spot_carry_trap',
          signature: canonicalSignature('spot_t1_add', [a, b], true),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Tìm lỗi quên nhớ 1',
          level: 3,
          kind: 'spot-mistake',
          prompt: `Bạn ${friend} làm phép cộng có nhớ nhưng bị sai một chỗ! Chạm vào chỗ sai rồi chọn cách sửa chuẩn nhé.`,
          answer: String(correct),
          mathCheck: { a, b, op: '+', expected: correct },
          mistake: {
            context: `Bài làm của bạn ${friend}:`,
            segments: [String(a), '+', String(b), '=', String(forgotCarry)],
            errorIndex: 4,
            correctionOptions: opts,
            correctFix: String(correct),
          },
          hints: [
            `Kiểm tra hàng đơn vị trước: ${o1} + ${o2} = ${o1 + o2}, viết ${correct % 10} nhớ 1.`,
            `Bạn ${friend} tính hàng chục ${t1} + ${t2} = ${t1 + t2} nhưng quên cộng thêm 1 nhớ!`,
            `Thêm 1 chục vào ${forgotCarry} để chọn đáp án sửa chuẩn nhé!`,
          ],
          explanation: `${a} + ${b} = ${correct} (nhớ cộng thêm 1 nhớ vào hàng chục).`,
          source: 'generated',
        };
      }
      const o1 = randInt(0, 6);
      const o2 = randInt(o1 + 2, 9);
      const t2 = randInt(1, 4);
      const t1 = randInt(t2 + 2, 8);
      const a = t1 * 10 + o1;
      const b = t2 * 10 + o2;
      const correct = a - b;
      const forgotReturn = correct + 10;
      const opts = makeSpotOptions(correct, [correct - 10, correct + 1, forgotReturn - 1]);
      return {
        id: uid('t1l3sps'),
        templateId: 't1_l3_spot_carry_trap',
        signature: canonicalSignature('spot_t1_sub', [a, b]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Tìm lỗi quên trả 1',
        level: 3,
        kind: 'spot-mistake',
        prompt: `Bạn ${friend} đặt tính trừ bị nhầm mất rồi! Chạm chỗ sai và chấm sửa giúp bạn nhé.`,
        answer: String(correct),
        mathCheck: { a, b, op: '-', expected: correct },
        mistake: {
          context: `Bài làm của bạn ${friend}:`,
          segments: [String(a), '-', String(b), '=', String(forgotReturn)],
          errorIndex: 4,
          correctionOptions: opts,
          correctFix: String(correct),
        },
        hints: [
          `Hàng đơn vị: ${o1} không trừ được ${o2} nên phải mượn 1 chục thành ${o1 + 10}.`,
          `Bạn ${friend} quên trả 1 vào hàng chục khi lấy ${t1} - ${t2}.`,
          `Bớt đi 1 chục từ ${forgotReturn} để chọn đáp án đúng nhé!`,
        ],
        explanation: `${a} - ${b} = ${correct} (nhớ trả 1 sang hàng chục của số trừ).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l4_masked_digit',
    trackId: 'track-1',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      // Sinh chữ số bị che ⭐ có ĐÚNG 1 nghiệm duy nhất d trong 0..9 (kiểm chứng bằng vòng lặp)
      const isAdd = Math.random() < 0.55;
      for (let attempt = 0; attempt < 40; attempt++) {
        if (isAdd) {
          const d = randInt(1, 8);
          const tA = randInt(1, 5);
          const oB = randInt(1, 9);
          // Dạng: (tA*10 + ⭐) + (⭐*10 + oB) = target  (với ⭐ xuất hiện 2 lần, hoặc 1 lần)
          const twoStars = Math.random() < 0.5;
          if (twoStars) {
            const target = tA * 10 + d + (d * 10 + oB);
            if (target >= 100) continue;
            const solutions = [];
            for (let x = 1; x <= 9; x++) {
              if (tA * 10 + x + (x * 10 + oB) === target) solutions.push(x);
            }
            if (solutions.length === 1 && solutions[0] === d) {
              return {
                id: uid('t1l4m'),
                templateId: 't1_l4_masked_digit',
                signature: canonicalSignature('mask_add2', [tA, oB, target]),
                termTag: 'ck1',
                subject: 'math',
                trackId: 'track-1',
                topic: 'Thám tử: Chữ số bị che ⭐',
                level: 4,
                kind: 'numpad',
                prompt: `Hai dấu ⭐ đại diện cho CÙNG MỘT chữ số (từ 1 đến 9). Tìm chữ số ⭐ biết: ${tA}⭐ + ⭐${oB} = ${target}`,
                answer: String(d),
                hints: [
                  `Nhìn hàng đơn vị trước: ⭐ + ${oB} có tận cùng là ${target % 10}.`,
                  `Thử chọn chữ số phù hợp cho hàng đơn vị rồi kiểm tra lại hàng chục: ${tA} + ⭐ (cộng thêm nhớ nếu có) = ${Math.floor(target / 10)}.`,
                  `Kiểm tra lại phép cộng ${tA}⭐ + ⭐${oB} xem đã ra đúng ${target} chưa nhé!`,
                ],
                explanation: `Với ⭐ = ${d}: ${tA}${d} + ${d}${oB} = ${target} (nghiệm duy nhất).`,
                source: 'generated',
              };
            }
          } else {
            const tB = randInt(1, 7 - tA);
            const target = tA * 10 + d + (tB * 10 + oB);
            if (target >= 100) continue;
            const solutions = [];
            for (let x = 0; x <= 9; x++) {
              if (tA * 10 + x + (tB * 10 + oB) === target) solutions.push(x);
            }
            if (solutions.length === 1 && solutions[0] === d) {
              return {
                id: uid('t1l4m1'),
                templateId: 't1_l4_masked_digit',
                signature: canonicalSignature('mask_add1', [tA, tB, oB, target]),
                termTag: 'ck1',
                subject: 'math',
                trackId: 'track-1',
                topic: 'Thám tử: Chữ số bị che ⭐',
                level: 4,
                kind: 'numpad',
                prompt: `Tìm chữ số bị mực che mất (⭐) trong phép tính: ${tA}⭐ + ${tB}${oB} = ${target}`,
                answer: String(d),
                hints: [
                  `Xét hàng đơn vị: ⭐ + ${oB} có chữ số tận cùng là ${target % 10}.`,
                  `Hoặc tìm cả số ${tA}⭐ bằng phép trừ: ${target} - ${tB}${oB}.`,
                  `Chữ số hàng đơn vị của kết quả ${target} - ${tB}${oB} chính là ⭐!`,
                ],
                explanation: `${target} - ${tB}${oB} = ${tA}${d}, suy ra chữ số ⭐ = ${d}.`,
                source: 'generated',
              };
            }
          }
        } else {
          // Phép trừ: (tA*10 + ⭐) - (⭐*10 + oB) = target
          const d = randInt(1, 6);
          const tA = randInt(d + 2, 9);
          const oB = randInt(1, 9);
          const target = tA * 10 + d - (d * 10 + oB);
          if (target < 12) continue;
          const solutions = [];
          for (let x = 1; x <= 9; x++) {
            if (tA * 10 + x - (x * 10 + oB) === target) solutions.push(x);
          }
          if (solutions.length === 1 && solutions[0] === d) {
            return {
              id: uid('t1l4ms'),
              templateId: 't1_l4_masked_digit',
              signature: canonicalSignature('mask_sub2', [tA, oB, target]),
              termTag: 'ck1',
              subject: 'math',
              trackId: 'track-1',
              topic: 'Thám tử: Chữ số bị che ⭐',
              level: 4,
              kind: 'numpad',
              prompt: `Hai dấu ⭐ là CÙNG MỘT chữ số. Tìm chữ số ⭐ biết: ${tA}⭐ - ⭐${oB} = ${target}`,
              answer: String(d),
              hints: [
                `Xét hàng đơn vị: ⭐ trừ ${oB} (có thể phải mượn 1 chục) được chữ số tận cùng là ${target % 10}.`,
                `Từ hàng đơn vị, thử chữ số ⭐ sao cho (${oB} + ${target % 10}) có hàng đơn vị là ⭐.`,
                `Thay thử chữ số vừa tìm vào cả hai vị trí của ${tA}⭐ - ⭐${oB} để kiểm tra có ra ${target} không nhé!`,
              ],
              explanation: `Với ⭐ = ${d}: ${tA}${d} - ${d}${oB} = ${target} (nghiệm duy nhất).`,
              source: 'generated',
            };
          }
        }
      }
      // Fallback xác định 100% duy nhất
      return {
        id: uid('t1l4mf'),
        templateId: 't1_l4_masked_digit',
        signature: canonicalSignature('mask_add2', [4, 3, 98]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Thám tử: Chữ số bị che ⭐',
        level: 4,
        kind: 'numpad',
        prompt: 'Hai dấu ⭐ đại diện cho CÙNG MỘT chữ số. Tìm chữ số ⭐ biết: 4⭐ + ⭐3 = 98',
        answer: '5',
        hints: [
          'Nhìn hàng đơn vị: ⭐ + 3 = 8.',
          'Thử thay chữ số tìm được sang hàng chục: 4 + ⭐ có bằng 9 không?',
          'Lấy 8 - 3 để tìm ra chữ số ⭐ nhé!',
        ],
        explanation: '45 + 53 = 98, suy ra ⭐ = 5.',
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l4_wrong_sign_reverse',
    trackId: 'track-1',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const shouldAdd = Math.random() < 0.5;
      const b = randInt(12, 29);
      if (shouldAdd) {
        const x = randInt(b + 10, 68);
        const wrongRes = x - b;
        const correctRes = x + b;
        return {
          id: uid('t1l4ws'),
          templateId: 't1_l4_wrong_sign_reverse',
          signature: canonicalSignature('wsign_add', [x, b]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-1',
          topic: 'Thám tử: Làm ngược nhìn nhầm dấu',
          level: 4,
          kind: 'numpad',
          prompt: `Lẽ ra lấy một số CỘNG thêm ${b}, nhưng bạn ${name} nhìn nhầm dấu nên lại TRỪ đi ${b} và ra kết quả là ${wrongRes}. Hỏi kết quả ĐÚNG phải là bao nhiêu?`,
          answer: String(correctRes),
          mathCheck: { a: x, b, op: '+', expected: correctRes },
          hints: [
            `Bước 1: Tìm lại số ban đầu trước khi bạn ${name} trừ đi ${b}.`,
            `Số ban đầu = ${wrongRes} + ${b} = ${x}.`,
            `Bước 2: Lấy số ban đầu (${x}) cộng thêm ${b} như đề bài yêu cầu nhé!`,
          ],
          explanation: `Số ban đầu là ${wrongRes} + ${b} = ${x}. Kết quả đúng là ${x} + ${b} = ${correctRes}.`,
          source: 'generated',
        };
      }
      const x = randInt(b + 14, 65);
      const wrongRes = x + b;
      const correctRes = x - b;
      return {
        id: uid('t1l4wss'),
        templateId: 't1_l4_wrong_sign_reverse',
        signature: canonicalSignature('wsign_sub', [x, b]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Thám tử: Làm ngược nhìn nhầm dấu',
        level: 4,
        kind: 'numpad',
        prompt: `Đề bài yêu cầu lấy một số TRỪ đi ${b}, nhưng ${name} lại nhầm thành CỘNG thêm ${b} nên được ${wrongRes}. Hỏi kết quả đúng của phép tính là bao nhiêu?`,
        answer: String(correctRes),
        mathCheck: { a: x, b, op: '-', expected: correctRes },
        hints: [
          `Bước 1: Tìm số ban đầu bằng cách làm ngược lại phép cộng nhầm.`,
          `Số ban đầu = ${wrongRes} - ${b} = ${x}.`,
          `Bước 2: Lấy ${x} trừ đi ${b} để tìm kết quả đúng!`,
        ],
        explanation: `Số ban đầu là ${wrongRes} - ${b} = ${x}. Kết quả đúng là ${x} - ${b} = ${correctRes}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't1_l4_diff_minmax_with_zero',
    trackId: 'track-1',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const d1 = randInt(1, 5);
      const d2 = randInt(d1 + 2, 9);
      const maxNum = d2 * 100 + d1 * 10 + 0;
      const minNum = d1 * 100 + 0 * 10 + d2;
      const diff = maxNum - minNum;
      const cards = shuffleArray([0, d1, d2]);
      return {
        id: uid('t1l4dm'),
        templateId: 't1_l4_diff_minmax_with_zero',
        signature: canonicalSignature('diff0', [d1, d2]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-1',
        topic: 'Thám tử: Hiệu số lớn nhất & bé nhất',
        level: 4,
        kind: 'numpad',
        prompt: `Từ ba thẻ số [${cards.join('], [')}], lập số LỚN NHẤT và số BÉ NHẤT có 3 chữ số khác nhau. Tính hiệu của hai số đó.`,
        answer: String(diff),
        mathCheck: { a: maxNum, b: minNum, op: '-', expected: diff },
        hints: [
          `Số lớn nhất lập được là ${maxNum}.`,
          `Cẩn thận thẻ 0 không đứng đầu được! Số bé nhất có 3 chữ số là ${minNum}.`,
          `Đặt tính trừ ${maxNum} - ${minNum} (nhớ mượn ở hàng đơn vị) để tìm hiệu nhé!`,
        ],
        explanation: `Số lớn nhất là ${maxNum}, số bé nhất là ${minNum}. Hiệu là ${maxNum} - ${minNum} = ${diff}.`,
        source: 'generated',
      };
    },
  },

  /* ===================== MẠCH 2: TÌM ?, SO SÁNH & TÍNH NHANH ===================== */
  {
    id: 't2_l1_missing_20',
    trackId: 'track-2',
    level: 1,
    termTag: 'gk1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const mode = pickRandom(['add-right', 'add-left', 'sub-left']);
      if (mode === 'sub-left') {
        const b = randInt(4, 9);
        const res = randInt(5, 10);
        const ans = b + res;
        return {
          id: uid('t2l1s'),
          templateId: 't2_l1_missing_20',
          signature: canonicalSignature('m20_subl', [b, res]),
          termTag: 'gk1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tìm số bí ẩn phạm vi 20',
          level: 1,
          kind: 'numpad',
          prompt: `Điền số thích hợp vào dấu hỏi chấm: ? - ${b} = ${res}`,
          answer: String(ans),
          mathCheck: { a: res, b, op: '+', expected: ans },
          hints: [
            `Số đứng đầu phép trừ là số lớn nhất.`,
            `Muốn tìm số bị trừ, ta lấy hiệu cộng với số trừ.`,
            `Tính nhẩm ${res} + ${b} để tìm số cần điền!`,
          ],
          explanation: `? = ${res} + ${b} = ${ans}.`,
          source: 'generated',
        };
      }
      const a = randInt(6, 9);
      const b = randInt(11 - a, 9);
      const sum = a + b;
      const isLeft = mode === 'add-left';
      return {
        id: uid('t2l1a'),
        templateId: 't2_l1_missing_20',
        signature: canonicalSignature(isLeft ? 'm20_addl' : 'm20_addr', [a, sum]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tìm số bí ẩn phạm vi 20',
        level: 1,
        kind: 'numpad',
        prompt: isLeft ? `Tìm số bí ẩn: ? + ${a} = ${sum}` : `Tìm số bí ẩn: ${a} + ? = ${sum}`,
        answer: String(b),
        mathCheck: { a: sum, b: a, op: '-', expected: b },
        visual: {
          type: 'ten-frame',
          a,
          b,
          op: '+',
          mode: 'missing',
          hideSecondGroup: true,
          targetTotal: sum,
        },
        hints: [
          `Khung 10 ô đã có ${a} chấm, cần thêm mấy chấm nữa để đủ ${sum}?`,
          `Muốn tìm số hạng chưa biết, lấy tổng trừ đi số đã biết.`,
          `Tính nhẩm ${sum} - ${a} để tìm dấu ? nhé!`,
        ],
        explanation: `? = ${sum} - ${a} = ${b}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l2_missing_100',
    trackId: 'track-2',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const pos = pickRandom(['add-left', 'sub-mid', 'sub-left']);
      const o1 = randInt(3, 9);
      const o2 = randInt(10 - o1, 9);
      const a = randInt(1, 4) * 10 + o1;
      const b = randInt(1, 3) * 10 + o2;
      const sum = a + b;
      if (pos === 'add-left') {
        return {
          id: uid('t2l2al'),
          templateId: 't2_l2_missing_100',
          signature: canonicalSignature('m100_al', [b, sum]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tìm số hạng chưa biết',
          level: 2,
          kind: 'numpad',
          prompt: `Tìm số bí ẩn: ? + ${b} = ${sum}`,
          answer: String(a),
          mathCheck: { a: sum, b, op: '-', expected: a },
          visual: {
            type: 'bar-model',
            mode: 'part-whole',
            wholeLabel: String(sum),
            parts: [
              { label: '?', value: a, highlight: true },
              { label: String(b), value: b },
            ],
          },
          hints: [
            `Muốn tìm số hạng chưa biết, lấy tổng trừ đi số hạng đã biết.`,
            `Đặt tính trừ có nhớ: ${sum} - ${b}.`,
            `Tính xong nhớ thử cộng lại với ${b} xem có đúng bằng ${sum} không nhé!`,
          ],
          explanation: `? = ${sum} - ${b} = ${a}.`,
          source: 'generated',
        };
      }
      if (pos === 'sub-mid') {
        return {
          id: uid('t2l2sm'),
          templateId: 't2_l2_missing_100',
          signature: canonicalSignature('m100_sm', [sum, a]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Tìm số trừ chưa biết',
          level: 2,
          kind: 'numpad',
          prompt: `Tìm số trừ: ${sum} - ? = ${a}`,
          answer: String(b),
          mathCheck: { a: sum, b: a, op: '-', expected: b },
          hints: [
            `Cẩn thận nhé: số trừ đứng sau dấu trừ nên nhỏ hơn ${sum}.`,
            `Muốn tìm số trừ, lấy số bị trừ (${sum}) trừ đi hiệu (${a}).`,
            `Đặt tính ${sum} - ${a} để tìm đáp án!`,
          ],
          explanation: `? = ${sum} - ${a} = ${b}.`,
          source: 'generated',
        };
      }
      return {
        id: uid('t2l2sl'),
        templateId: 't2_l2_missing_100',
        signature: canonicalSignature('m100_sl', [b, a]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tìm số bị trừ',
        level: 2,
        kind: 'numpad',
        prompt: `Tìm số bị trừ: ? - ${b} = ${a}`,
        answer: String(sum),
        mathCheck: { a, b, op: '+', expected: sum },
        hints: [
          `Số bị trừ đứng đầu phép trừ là số LỚN NHẤT.`,
          `Muốn tìm số bị trừ, lấy hiệu cộng với số trừ.`,
          `Đặt tính cộng có nhớ ${a} + ${b} nhé!`,
        ],
        explanation: `? = ${a} + ${b} = ${sum}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l2_compare_expr',
    trackId: 'track-2',
    level: 2,
    termTag: 'ck1',
    kind: 'mcq',
    build() {
      const a = randInt(24, 58);
      const b = randInt(15, 39);
      const leftVal = a + b;
      const relation = pickRandom(['>', '<', '=']);
      const delta = relation === '=' ? 0 : relation === '>' ? -randInt(1, 5) : randInt(1, 5);
      const rightVal = leftVal + delta;
      const d = randInt(14, 34);
      const c = rightVal + d;
      // Giữ phạm vi <= 100
      const useSubRight = c <= 100;
      const rightExpr = useSubRight ? `${c} - ${d}` : `${Math.floor(rightVal / 2)} + ${rightVal - Math.floor(rightVal / 2)}`;
      const ans = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
      return {
        id: uid('t2l2cmp'),
        templateId: 't2_l2_compare_expr',
        signature: canonicalSignature('cmp', [a, b, rightVal, useSubRight ? d : 0]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'So sánh hai biểu thức',
        level: 2,
        kind: 'mcq',
        prompt: `Chọn dấu thích hợp (>, <, =) điền vào chỗ chấm: ${a} + ${b}  ...  ${rightExpr}`,
        options: ['>', '<', '='],
        answer: ans,
        hints: [
          `Tính giá trị từng vế trước rồi mới so sánh nhé.`,
          `Vế trái: ${a} + ${b} = ${leftVal}.`,
          `Tính tiếp vế phải (${rightExpr}) rồi so sánh với ${leftVal} để chọn dấu!`,
        ],
        explanation: `Vế trái = ${leftVal}, vế phải = ${rightVal} nên điền dấu "${ans}".`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l2_quick_3_round10',
    trackId: 'track-2',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const onesA = randInt(1, 9);
      const onesC = 10 - onesA;
      const a = randInt(1, 3) * 10 + onesA;
      const c = randInt(1, 3) * 10 + onesC;
      const mid = randInt(12, 34);
      const pairSum = a + c;
      const ans = pairSum + mid;
      return {
        id: uid('t2l2q3'),
        templateId: 't2_l2_quick_3_round10',
        signature: canonicalSignature('q3', [Math.min(a, c), Math.max(a, c), mid]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tính nhanh nhóm tròn chục',
        level: 2,
        kind: 'numpad',
        prompt: `Tính nhanh bằng cách ghép cặp tròn chục: ${a} + ${mid} + ${c} = ?`,
        answer: String(ans),
        hints: [
          `Nhìn chữ số tận cùng: ${onesA} + ${onesC} = 10!`,
          `Ghép (${a} + ${c}) = ${pairSum} trước cho tròn chục.`,
          `Lấy ${pairSum} cộng tiếp với ${mid} là xong ngay!`,
        ],
        explanation: `(${a} + ${c}) + ${mid} = ${pairSum} + ${mid} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l2_spot_missing_trap',
    trackId: 'track-2',
    level: 2,
    termTag: 'ck1',
    kind: 'spot-mistake',
    build() {
      const [friend] = pickTwoDistinctNames();
      const b = randInt(14, 28);
      const res = randInt(29, 54);
      const correct = res + b;
      const wrongAns = res - b;
      const opts = makeSpotOptions(correct, [wrongAns, correct - 10, correct + 10]);
      return {
        id: uid('t2l2sp'),
        templateId: 't2_l2_spot_missing_trap',
        signature: canonicalSignature('spot_t2', [b, res]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tìm lỗi sai khi tìm ?',
        level: 2,
        kind: 'spot-mistake',
        prompt: `Đề bài: Tìm ? biết ? - ${b} = ${res}. Bạn ${friend} làm sai mất rồi! Chạm chỗ sai và sửa giúp bạn nhé.`,
        answer: String(correct),
        mathCheck: { a: res, b, op: '+', expected: correct },
        mistake: {
          context: `Cách làm của bạn ${friend}:`,
          segments: ['?', '=', `${res}`, '-', `${b}`, '=', `${wrongAns}`],
          errorIndex: 6,
          correctionOptions: opts,
          correctFix: String(correct),
        },
        hints: [
          `Muốn tìm số bị trừ (? đứng đầu phép trừ), phải dùng phép cộng hay phép trừ?`,
          `Bạn ${friend} nhầm thành lấy ${res} - ${b} thay vì ${res} + ${b}!`,
          `Tính đúng phép cộng ${res} + ${b} rồi chọn đáp án sửa nhé!`,
        ],
        explanation: `? = ${res} + ${b} = ${correct} (muốn tìm số bị trừ ta lấy hiệu cộng số trừ).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l3_quick_4_pairs',
    trackId: 'track-2',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const o1 = randInt(1, 9);
      const o2 = randInt(1, 9);
      const a = randInt(1, 4) * 10 + o1;
      const c = randInt(1, 4) * 10 + (10 - o1);
      const b = randInt(1, 4) * 10 + o2;
      const d = randInt(1, 4) * 10 + (10 - o2);
      const s1 = a + c;
      const s2 = b + d;
      const ans = s1 + s2;
      return {
        id: uid('t2l3q4'),
        templateId: 't2_l3_quick_4_pairs',
        signature: canonicalSignature('q4', [a, b, c, d], true),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tính nhanh 4 số ghép đôi',
        level: 3,
        kind: 'numpad',
        prompt: `Tính nhanh bằng cách ghép hai cặp tròn chục: ${a} + ${b} + ${c} + ${d} = ?`,
        answer: String(ans),
        hints: [
          `Ghép hai số có đuôi cộng lại bằng 10 thành một cặp.`,
          `Cặp 1: ${a} + ${c} = ${s1}; Cặp 2: ${b} + ${d} = ${s2}.`,
          `Cộng hai số tròn chục ${s1} + ${s2} là có ngay kết quả!`,
        ],
        explanation: `(${a} + ${c}) + (${b} + ${d}) = ${s1} + ${s2} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l3_same_tail_swap',
    trackId: 'track-2',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const tail = randInt(1, 9);
      const tC = randInt(1, 4);
      const tA = randInt(tC + 2, 9);
      const a = tA * 10 + tail;
      const c = tC * 10 + tail;
      const b = randInt(14, 38);
      const diffAC = a - c;
      const ans = diffAC + b;
      return {
        id: uid('t2l3st'),
        templateId: 't2_l3_same_tail_swap',
        signature: canonicalSignature('tail', [a, b, c]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tính nhanh cùng đuôi đổi chỗ',
        level: 3,
        kind: 'numpad',
        prompt: `Tính nhanh thật khéo: ${a} + ${b} - ${c} = ?`,
        answer: String(ans),
        hints: [
          `Để ý ${a} và ${c} có cùng chữ số tận cùng là ${tail}!`,
          `Đổi chỗ lấy ${a} - ${c} = ${diffAC} trước (tròn chục ngay!).`,
          `Cộng ${diffAC} với ${b} để tìm đáp án cuối cùng!`,
        ],
        explanation: `${a} + ${b} - ${c} = (${a} - ${c}) + ${b} = ${diffAC} + ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l3_group_subtract',
    trackId: 'track-2',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const o1 = randInt(2, 8);
      const b = randInt(1, 3) * 10 + o1;
      const c = randInt(1, 3) * 10 + (10 - o1);
      const subSum = b + c;
      const a = randInt(subSum + 32, 240);
      const ans = a - subSum;
      return {
        id: uid('t2l3gs'),
        templateId: 't2_l3_group_subtract',
        signature: canonicalSignature('gsub', [a, Math.min(b, c), Math.max(b, c)]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tính nhanh gộp số trừ',
        level: 3,
        kind: 'numpad',
        prompt: `Tính nhanh bằng cách gộp hai số trừ: ${a} - ${b} - ${c} = ?`,
        answer: String(ans),
        hints: [
          `Trừ liên tiếp ${b} rồi trừ tiếp ${c} chính là trừ đi tổng (${b} + ${c}).`,
          `Tính tổng tròn chục: ${b} + ${c} = ${subSum}.`,
          `Lấy ${a} trừ đi ${subSum} là ra ngay kết quả!`,
        ],
        explanation: `${a} - ${b} - ${c} = ${a} - (${b} + ${c}) = ${a} - ${subSum} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l3_missing_in_3sum',
    trackId: 'track-2',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const o1 = randInt(1, 9);
      const a = randInt(1, 3) * 10 + o1;
      const c = randInt(1, 3) * 10 + (10 - o1);
      const ans = randInt(12, 35);
      const pair = a + c;
      const total = pair + ans;
      return {
        id: uid('t2l3m3'),
        templateId: 't2_l3_missing_in_3sum',
        signature: canonicalSignature('m3sum', [Math.min(a, c), Math.max(a, c), ans]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Tìm ? trong tổng 3 số',
        level: 3,
        kind: 'numpad',
        prompt: `Tìm số thích hợp điền vào dấu hỏi chấm: ${a} + ? + ${c} = ${total}`,
        answer: String(ans),
        mathCheck: { a: total, b: pair, op: '-', expected: ans },
        hints: [
          `Gộp hai số đã biết ${a} và ${c} lại trước cho gọn!`,
          `${a} + ${c} = ${pair}, vậy ${pair} + ? = ${total}.`,
          `Lấy ${total} trừ đi ${pair} để tìm số bí ẩn nhé!`,
        ],
        explanation: `(${a} + ${c}) + ? = ${total} → ${pair} + ? = ${total} → ? = ${total} - ${pair} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l3_preserve_diff',
    trackId: 'track-2',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const b = randInt(24, 65);
      const diff = randInt(2, 6) * 10;
      const a = b + diff;
      const k = randInt(13, 39);
      return {
        id: uid('t2l3pd'),
        templateId: 't2_l3_preserve_diff',
        signature: canonicalSignature('pdiff', [a, b, k]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Bảo toàn hiệu khi tính nhanh',
        level: 3,
        kind: 'numpad',
        prompt: `Tính nhanh không cần đặt tính cộng: (${a} + ${k}) - (${b} + ${k}) = ?`,
        answer: String(diff),
        mathCheck: { a, b, op: '-', expected: diff },
        hints: [
          `Cả số bị trừ và số trừ đều được CỘNG THÊM cùng một số là ${k}!`,
          `Khi cùng thêm ${k} vào cả hai số thì hiệu của chúng KHÔNG ĐỔI.`,
          `Chỉ cần tính nhẩm ${a} - ${b} là có ngay kết quả!`,
        ],
        explanation: `Cùng bớt ${k} ở cả hai ngoặc: (${a} + ${k}) - (${b} + ${k}) = ${a} - ${b} = ${diff}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l4_balance_equation',
    trackId: 'track-2',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const a = randInt(18, 42);
      const b = randInt(15, 34);
      const leftVal = a + b;
      const ans = randInt(9, 25);
      const c = leftVal + ans;
      if (c > 100) {
        const a2 = randInt(16, 32);
        const b2 = randInt(14, 28);
        const lv = a2 + b2;
        const x = randInt(8, 20);
        const c2 = lv + x;
        return {
          id: uid('t2l4be'),
          templateId: 't2_l4_balance_equation',
          signature: canonicalSignature('beq', [Math.min(a2, b2), Math.max(a2, b2), c2]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-2',
          topic: 'Thám tử: Hai vế cân bằng',
          level: 4,
          kind: 'numpad',
          prompt: `Tìm số điền vào dấu ? để hai vế bằng nhau: ${a2} + ${b2} = ${c2} - ?`,
          answer: String(x),
          mathCheck: { a: c2, b: lv, op: '-', expected: x },
          hints: [
            `Bước 1: Tính gọn vế trái ${a2} + ${b2} trước.`,
            `Vế trái bằng ${lv}, nên ta có ${c2} - ? = ${lv}.`,
            `Muốn tìm số trừ ?, lấy ${c2} trừ đi ${lv} nhé!`,
          ],
          explanation: `${a2} + ${b2} = ${lv}, nên ${c2} - ? = ${lv} → ? = ${c2} - ${lv} = ${x}.`,
          source: 'generated',
        };
      }
      return {
        id: uid('t2l4be'),
        templateId: 't2_l4_balance_equation',
        signature: canonicalSignature('beq', [Math.min(a, b), Math.max(a, b), c]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thám tử: Hai vế cân bằng',
        level: 4,
        kind: 'numpad',
        prompt: `Tìm số điền vào dấu ? để hai vế bằng nhau: ${a} + ${b} = ${c} - ?`,
        answer: String(ans),
        mathCheck: { a: c, b: leftVal, op: '-', expected: ans },
        hints: [
          `Bước 1: Tính vế trái ${a} + ${b} trước cho gọn.`,
          `Vế trái bằng ${leftVal}, vậy bài toán trở thành ${c} - ? = ${leftVal}.`,
          `Tìm số trừ ? bằng phép tính ${c} - ${leftVal} nhé!`,
        ],
        explanation: `${a} + ${b} = ${leftVal}, nên ${c} - ? = ${leftVal} → ? = ${c} - ${leftVal} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l4_paired_series_sum',
    trackId: 'track-2',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      // 3 cặp số ghép tròn chục/trăm (6 số hạng): vd 11 + 12 + 13 + 17 + 18 + 19 = 3 * 30 = 90
      const base = randInt(1, 4) * 10; // 10, 20, 30, 40
      const oStart = randInt(1, 3);
      const left = [base + oStart, base + oStart + 1, base + oStart + 2];
      const pairTarget = base * 2 + 10; // 30, 50, 70, 90
      const right = left.map((v) => pairTarget - v).reverse();
      const seq = [...left, ...right];
      const ans = pairTarget * 3;
      return {
        id: uid('t2l4ps'),
        templateId: 't2_l4_paired_series_sum',
        signature: canonicalSignature('psum', [base, oStart]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thám tử: Tổng dãy số ghép cặp',
        level: 4,
        kind: 'numpad',
        prompt: `Tính nhanh tổng dãy số sau bằng cách ghép đầu với cuối: ${seq.join(' + ')} = ?`,
        answer: String(ans),
        mathCheck: { a: pairTarget, b: 3, op: '*', expected: ans },
        hints: [
          `Thử ghép số đầu với số cuối: ${seq[0]} + ${seq[5]} = ${pairTarget}!`,
          `Các cặp tiếp theo (${seq[1]} + ${seq[4]}) và (${seq[2]} + ${seq[3]}) cũng đều bằng ${pairTarget}.`,
          `Có đúng 3 cặp như vậy: tính ${pairTarget} + ${pairTarget} + ${pairTarget} nhé!`,
        ],
        explanation: `Ghép 3 cặp đều bằng ${pairTarget}: ${pairTarget} + ${pairTarget} + ${pairTarget} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't2_l4_alternating_diff',
    trackId: 'track-2',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const pairs = randInt(4, 7);
      const step = pickRandom([1, 2]);
      const start = randInt(pairs * 2 + 10, 46);
      const terms = [];
      let cur = start;
      for (let i = 0; i < pairs; i++) {
        terms.push(`${i === 0 ? '' : '+ '}${cur} - ${cur - step}`);
        cur -= 2;
      }
      const ans = pairs * step;
      return {
        id: uid('t2l4ad'),
        templateId: 't2_l4_alternating_diff',
        signature: canonicalSignature('alt', [start, pairs, step]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-2',
        topic: 'Thám tử: Chuỗi hiệu xen kẽ',
        level: 4,
        kind: 'numpad',
        prompt: `Tính nhanh giá trị dãy phép tính sau: ${terms.join(' ')} = ?`,
        answer: String(ans),
        mathCheck: { a: pairs, b: step, op: '*', expected: ans },
        hints: [
          `Đóng ngoặc từng cặp 2 số kề nhau: (${start} - ${start - step}) + (${start - 2} - ${start - 2 - step}) + ...`,
          `Mỗi cặp trong ngoặc đều có kết quả bằng đúng ${step}!`,
          `Đếm xem có tất cả ${pairs} cặp như vậy, cộng ${pairs} số ${step} lại nhé!`,
        ],
        explanation: `Có ${pairs} cặp, mỗi cặp có hiệu bằng ${step}. Tổng = ${pairs} × ${step} = ${ans}.`,
        source: 'generated',
      };
    },
  },

  /* ===================== MẠCH 3: NHÂN CHIA 2 & 5, LỜI VĂN 2 BƯỚC & SUY LUẬN ===================== */
  {
    id: 't3_l1_mul_2_5',
    trackId: 'track-3',
    level: 1,
    termTag: 'gk2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const base = pickRandom([2, 5]);
      const k = randInt(2, 10);
      const prod = base * k;
      return {
        id: uid('t3l1m'),
        templateId: 't3_l1_mul_2_5',
        signature: canonicalSignature('mul', [base, k], true),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: `Bảng nhân ${base}`,
        level: 1,
        kind: 'numpad',
        prompt: `Tính nhẩm theo bảng nhân ${base}: ${base} × ${k} = ?`,
        answer: String(prod),
        mathCheck: { a: base, b: k, op: '*', expected: prod },
        hints: [
          `${base} × ${k} nghĩa là lấy ${base} cộng lại ${k} lần.`,
          `Đếm nhảy cách ${base} đúng ${k} bước nhé.`,
          `Chốt kết quả của bước nhảy thứ ${k} theo bảng nhân ${base}!`,
        ],
        explanation: `${base} × ${k} = ${prod}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l1_div_2_5',
    trackId: 'track-3',
    level: 1,
    termTag: 'gk2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const base = pickRandom([2, 5]);
      const k = randInt(2, 10);
      const prod = base * k;
      return {
        id: uid('t3l1d'),
        templateId: 't3_l1_div_2_5',
        signature: canonicalSignature('div', [prod, base]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: `Bảng chia ${base}`,
        level: 1,
        kind: 'numpad',
        prompt: `Tính nhẩm theo bảng chia ${base}: ${prod} : ${base} = ?`,
        answer: String(k),
        mathCheck: { a: prod, b: base, op: '/', expected: k },
        hints: [
          `Nhẩm ngược bảng nhân ${base}: ${base} nhân với mấy thì bằng ${prod}?`,
          `Đếm nhảy cách ${base} cho đến khi chạm đúng số ${prod}.`,
          `Số bước nhảy vừa đếm được chính là thương cần tìm!`,
        ],
        explanation: `Vì ${base} × ${k} = ${prod} nên ${prod} : ${base} = ${k}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l2_sum_to_mul',
    trackId: 'track-3',
    level: 2,
    termTag: 'gk2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const base = pickRandom([2, 5]);
      const k = randInt(4, 9);
      const sumExpr = Array.from({ length: k }, () => String(base)).join(' + ');
      return {
        id: uid('t3l2sm'),
        templateId: 't3_l2_sum_to_mul',
        signature: canonicalSignature('s2m', [base, k]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Đổi tổng thành phép nhân',
        level: 2,
        kind: 'numpad',
        prompt: `Điền số thích hợp vào dấu ?: ${sumExpr} = ${base} × ?`,
        answer: String(k),
        hints: [
          `Tất cả các số hạng ở vế trái đều bằng ${base}.`,
          `Chỉ cần đếm thật cẩn thận xem có bao nhiêu số ${base} được cộng lại.`,
          `Số lượng số ${base} đếm được chính là thừa số cần điền!`,
        ],
        explanation: `Có ${k} số ${base} cộng với nhau nên ${sumExpr} = ${base} × ${k}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l2_missing_factor',
    trackId: 'track-3',
    level: 2,
    termTag: 'gk2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const base = pickRandom([2, 5]);
      const k = randInt(3, 9);
      const prod = base * k;
      const askDividend = Math.random() < 0.45;
      if (askDividend) {
        return {
          id: uid('t3l2mf'),
          templateId: 't3_l2_missing_factor',
          signature: canonicalSignature('mfac_div', [base, k]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-3',
          topic: 'Tìm số bị chia',
          level: 2,
          kind: 'numpad',
          prompt: `Tìm số bí ẩn điền vào dấu hỏi chấm: ? : ${base} = ${k}`,
          answer: String(prod),
          mathCheck: { a: base, b: k, op: '*', expected: prod },
          hints: [
            `Số đứng đầu phép chia là số lớn nhất.`,
            `Muốn tìm số bị chia, lấy thương nhân với số chia.`,
            `Nhẩm bảng nhân: ${base} × ${k} để tìm kết quả!`,
          ],
          explanation: `? = ${k} × ${base} = ${prod}.`,
          source: 'generated',
        };
      }
      return {
        id: uid('t3l2mff'),
        templateId: 't3_l2_missing_factor',
        signature: canonicalSignature('mfac_mul', [base, k]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Tìm thừa số chưa biết',
        level: 2,
        kind: 'numpad',
        prompt: `Tìm thừa số chưa biết: ${base} × ? = ${prod}`,
        answer: String(k),
        mathCheck: { a: prod, b: base, op: '/', expected: k },
        hints: [
          `Muốn tìm thừa số chưa biết, lấy tích chia cho thừa số đã biết.`,
          `Nhẩm bảng chia ${base}: ${prod} : ${base}.`,
          `Kiểm tra lại bằng bảng nhân ${base} để chốt đáp án nhé!`,
        ],
        explanation: `? = ${prod} : ${base} = ${k}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l2_word_mul_plus',
    trackId: 'track-3',
    level: 2,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const ctx = pickItem(GROUP_CONTAINERS);
      const base = pickRandom([2, 5]);
      const groups = randInt(3, 9);
      const extra = randInt(2, 9);
      const prod = base * groups;
      const ans = prod + extra;
      return {
        id: uid('t3l2wmp'),
        templateId: 't3_l2_word_mul_plus',
        signature: canonicalSignature('wmp', [base, groups, extra]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn nhân rồi cộng lẻ',
        level: 2,
        kind: 'numpad',
        prompt: buildMulPlusPrompt({ name, ...ctx, base, groups, extra }),
        answer: String(ans),
        unit: ctx.unit,
        mathCheck: { a: prod, b: extra, op: '+', expected: ans },
        hints: [
          `Bước 1: Tính số ${ctx.item} trong ${groups} ${ctx.container} bằng phép nhân ${base} × ${groups}.`,
          `${groups} ${ctx.container} có ${prod} ${ctx.unit}, bên ngoài còn lẻ ${extra} ${ctx.unit}.`,
          `Bước 2: Cộng ${prod} với ${extra} để ra tổng số ${ctx.item}!`,
        ],
        explanation: `${groups} ${ctx.container} có ${base} × ${groups} = ${prod} (${ctx.unit}). Tổng là ${prod} + ${extra} = ${ans} (${ctx.unit}).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l2_shop_change',
    trackId: 'track-3',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const [buyer] = pickTwoDistinctNames();
      const [item1, item2] = shuffleArray(SHOP_ITEMS).slice(0, 2);
      const totalSpent = item1.price + item2.price;
      const paidOptions = [50, 60, 70, 80, 100].filter((p) => p > totalSpent + 4);
      const paid = pickRandom(paidOptions.length ? paidOptions : [100]);
      const change = paid - totalSpent;
      return {
        id: uid('t3l2sh'),
        templateId: 't3_l2_shop_change',
        signature: canonicalSignature('shop', [Math.min(item1.price, item2.price), Math.max(item1.price, item2.price), paid]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Mua bán tính tiền thừa',
        level: 2,
        kind: 'numpad',
        prompt: buildShopChangePrompt({ buyer, item1, item2, paid }),
        answer: String(change),
        unit: 'nghìn đồng',
        mathCheck: { a: paid, b: totalSpent, op: '-', expected: change },
        hints: [
          `Bước 1: Tính tổng số tiền ${buyer} mua cả 2 món: ${item1.price} + ${item2.price}.`,
          `Tổng tiền mua 2 món là ${totalSpent} nghìn đồng.`,
          `Bước 2: Lấy số tiền đưa (${paid}) trừ đi ${totalSpent} để biết tiền thừa nhé!`,
        ],
        explanation: `Tổng tiền 2 món: ${item1.price} + ${item2.price} = ${totalSpent} (nghìn đồng). Tiền thừa: ${paid} - ${totalSpent} = ${change} (nghìn đồng).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l3_mixed_mul_addsub',
    trackId: 'track-3',
    level: 3,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const base = pickRandom([2, 5]);
      const a = randInt(4, 9);
      const prod = base * a;
      const isAdd = Math.random() < 0.5;
      const b = isAdd ? randInt(12, 38) : randInt(6, Math.max(7, prod - 5));
      const ans = isAdd ? prod + b : prod - b;
      const opSign = isAdd ? '+' : '-';
      return {
        id: uid('t3l3mx'),
        templateId: 't3_l3_mixed_mul_addsub',
        signature: canonicalSignature('mix', [base, a, isAdd ? 1 : 0, b]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Biểu thức nhân và cộng/trừ',
        level: 3,
        kind: 'numpad',
        prompt: `Tính giá trị biểu thức (nhớ thứ tự phép tính): ${base} × ${a} ${opSign} ${b} = ?`,
        answer: String(ans),
        mathCheck: { a: prod, b, op: opSign, expected: ans },
        hints: [
          `Quy tắc vàng: Tính phép NHÂN trước, rồi mới ${isAdd ? 'cộng' : 'trừ'}!`,
          `Bước 1: ${base} × ${a} = ${prod}.`,
          `Bước 2: Tính ${prod} ${opSign} ${b} để chốt đáp số nhé!`,
        ],
        explanation: `${base} × ${a} ${opSign} ${b} = ${prod} ${opSign} ${b} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l3_word_2step_moreless',
    trackId: 'track-3',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const ctx = pickItem(TWO_STEP_CONTEXTS);
      const more = Math.random() < 0.5;
      const v1 = more ? randInt(16, 36) : randInt(24, 46);
      const diff = randInt(6, 15);
      const v2 = more ? v1 + diff : v1 - diff;
      const total = v1 + v2;
      const op1 = more ? '+' : '-';
      return {
        id: uid('t3l3w2'),
        templateId: 't3_l3_word_2step_moreless',
        signature: canonicalSignature('w2s', [more ? 1 : 0, v1, diff]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Lời văn 2 bước',
        level: 3,
        kind: 'numpad',
        prompt: buildTwoStepPrompt({ ...ctx, v1, diff, more }),
        answer: String(total),
        unit: ctx.unit,
        mathCheck: { a: v1, b: v2, op: '+', expected: total },
        steps: [
          {
            label: `Số ${ctx.item} ở ${ctx.l2.toLowerCase()} là`,
            answer: String(v2),
            unit: ctx.unit,
            mathCheck: { a: v1, b: diff, op: op1, expected: v2 },
          },
          {
            label: `Cả hai có tất cả`,
            answer: String(total),
            unit: ctx.unit,
            mathCheck: { a: v1, b: v2, op: '+', expected: total },
          },
        ],
        visual: {
          type: 'bar-model',
          mode: 'compare-total',
          row1: { label: ctx.l1, value: v1 },
          row2: { label: ctx.l2, value: v2, diffText: `${op1}${diff}` },
          totalQuestion: `Cả hai = ? ${ctx.unit}`,
        },
        hints: [
          `Bài toán gồm 2 bước: phải tìm số ${ctx.item} ở ${ctx.l2.toLowerCase()} trước.`,
          `Bước 1: ${ctx.l2} có ${v1} ${op1} ${diff} = ${v2} (${ctx.unit}).`,
          `Bước 2: Đề hỏi CẢ HAI, hãy cộng ${v1} với ${v2} để tìm đáp án cuối cùng!`,
        ],
        explanation: `Bước 1: ${ctx.l2} có ${v1} ${op1} ${diff} = ${v2} (${ctx.unit}). Bước 2: Cả hai có ${v1} + ${v2} = ${total} (${ctx.unit}).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l3_div_then_sub',
    trackId: 'track-3',
    level: 3,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const ctx = pickItem(GROUP_CONTAINERS);
      const base = pickRandom([2, 5]);
      const each = randInt(5, 10);
      const total = base * each;
      const take = randInt(1, each - 2);
      const ans = each - take;
      return {
        id: uid('t3l3ds'),
        templateId: 't3_l3_div_then_sub',
        signature: canonicalSignature('dts', [total, base, take]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Chia đều rồi bớt',
        level: 3,
        kind: 'numpad',
        prompt: `${name} chia đều ${total} ${ctx.item} vào ${base} ${ctx.container}. Sau đó ${name} lấy bớt ${take} ${ctx.unit} ở một ${ctx.container}. Hỏi ${ctx.container} đó còn lại bao nhiêu ${ctx.item}?`,
        answer: String(ans),
        unit: ctx.unit,
        mathCheck: { a: each, b: take, op: '-', expected: ans },
        hints: [
          `Bước 1: Tìm xem lúc đầu mỗi ${ctx.container} có mấy ${ctx.unit} bằng phép chia ${total} : ${base}.`,
          `Mỗi ${ctx.container} ban đầu có ${each} ${ctx.unit}.`,
          `Bước 2: Lấy ${each} trừ đi ${take} ${ctx.unit} vừa lấy bớt nhé!`,
        ],
        explanation: `Mỗi ${ctx.container} có: ${total} : ${base} = ${each} (${ctx.unit}). Còn lại: ${each} - ${take} = ${ans} (${ctx.unit}).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l3_transfer_new_diff',
    trackId: 'track-3',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const [n1, n2] = pickTwoDistinctNames();
      const ctx = pickItem(TRANSFER_ITEMS);
      const equalStart = Math.random() < 0.55;
      if (equalStart) {
        const t = randInt(4, 15);
        const ans = t * 2;
        return {
          id: uid('t3l3tr'),
          templateId: 't3_l3_transfer_new_diff',
          signature: canonicalSignature('trd_eq', [t]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-3',
          topic: 'Chuyển đồ tính hiệu mới',
          level: 3,
          kind: 'numpad',
          prompt: `Lúc đầu ${n1} và ${n2} có số ${ctx.item} bằng nhau. Sau đó ${n1} tặng cho ${n2} ${t} ${ctx.unit}. Hỏi lúc này ${n2} có nhiều hơn ${n1} bao nhiêu ${ctx.item}?`,
          answer: String(ans),
          unit: ctx.unit,
          mathCheck: { a: t, b: t, op: '+', expected: ans },
          hints: [
            `Cẩn thận kẻo nhầm là ${t} nhé! ${n1} bị BỚT đi ${t}, còn ${n2} lại được THÊM ${t}.`,
            `Khoảng cách giữa hai bạn giãn ra ở CẢ HAI PHÍA: ${t} + ${t}.`,
            `Cộng ${t} với ${t} để tìm hiệu mới giữa hai bạn!`,
          ],
          explanation: `${n1} giảm ${t} và ${n2} tăng ${t}, nên ${n2} nhiều hơn ${n1} là: ${t} + ${t} = ${ans} (${ctx.unit}).`,
          source: 'generated',
        };
      }
      const v1 = randInt(24, 48);
      const diff0 = randInt(4, 12);
      const v2 = v1 - diff0;
      const t = randInt(3, 8);
      // n2 chuyển t cho n1 -> n1 càng nhiều hơn: diff0 + 2*t
      const ans = diff0 + 2 * t;
      return {
        id: uid('t3l3tr2'),
        templateId: 't3_l3_transfer_new_diff',
        signature: canonicalSignature('trd_un', [v1, v2, t]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Chuyển đồ tính hiệu mới',
        level: 3,
        kind: 'numpad',
        prompt: `${n1} có ${v1} ${ctx.item}, ${n2} có ${v2} ${ctx.item}. Nếu ${n2} đưa thêm cho ${n1} ${t} ${ctx.unit} thì lúc đó ${n1} nhiều hơn ${n2} bao nhiêu ${ctx.item}?`,
        answer: String(ans),
        unit: ctx.unit,
        mathCheck: { a: v1 + t, b: v2 - t, op: '-', expected: ans },
        hints: [
          `Bước 1: Tính số ${ctx.item} mới của mỗi bạn sau khi chuyển ${t} ${ctx.unit}.`,
          `${n1} có ${v1} + ${t} = ${v1 + t}; ${n2} còn ${v2} - ${t} = ${v2 - t}.`,
          `Bước 2: Lấy ${v1 + t} trừ đi ${v2 - t} để ra phần nhiều hơn!`,
        ],
        explanation: `${n1} có ${v1 + t}, ${n2} còn ${v2 - t}. Hiệu mới là ${v1 + t} - ${v2 - t} = ${ans} (${ctx.unit}).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l3_spot_2step_trap',
    trackId: 'track-3',
    level: 3,
    termTag: 'ck1',
    kind: 'spot-mistake',
    build() {
      const [friend] = pickTwoDistinctNames();
      const ctx = pickItem(TWO_STEP_CONTEXTS);
      const v1 = randInt(16, 32);
      const diff = randInt(6, 12);
      const v2 = v1 + diff;
      const total = v1 + v2;
      const opts = makeSpotOptions(total, [v2, total - 10, total + 2], ctx.unit);
      return {
        id: uid('t3l3sp'),
        templateId: 't3_l3_spot_2step_trap',
        signature: canonicalSignature('spot_t3', [v1, diff]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Tìm lỗi quên bước 2 lời văn',
        level: 3,
        kind: 'spot-mistake',
        prompt: `${ctx.l1} có ${v1} ${ctx.item}, ${ctx.l2} nhiều hơn ${ctx.l1} ${diff} ${ctx.unit}. Hỏi CẢ HAI có bao nhiêu ${ctx.item}? Chạm vào đáp số bị thiếu bước của bạn ${friend} và sửa nhé!`,
        answer: `${total} ${ctx.unit}`,
        mathCheck: { a: v1, b: v2, op: '+', expected: total },
        mistake: {
          context: `Bài giải của bạn ${friend}:`,
          segments: [`${ctx.l2}:`, `${v1} + ${diff} = ${v2} ${ctx.unit}`, '→', 'Đáp số:', `${v2} ${ctx.unit}`],
          errorIndex: 4,
          correctionOptions: opts,
          correctFix: `${total} ${ctx.unit}`,
        },
        hints: [
          `Đề bài hỏi CẢ HAI có bao nhiêu ${ctx.item}, không phải chỉ hỏi riêng ${ctx.l2.toLowerCase()}!`,
          `Bạn ${friend} mới tính xong bước 1 (${v2} ${ctx.unit}) rồi dừng luôn.`,
          `Cộng tiếp ${v1} với ${v2} để chọn đáp số sửa chuẩn nhé!`,
        ],
        explanation: `${ctx.l2} có ${v2}, nhưng đề hỏi cả hai nên đáp số đúng là ${v1} + ${v2} = ${total} (${ctx.unit}).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l4_bag_remainder_ceil',
    trackId: 'track-3',
    level: 4,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const base = pickRandom([2, 5]);
      const q = randInt(3, 8);
      const r = base === 2 ? 1 : randInt(1, 4);
      const total = base * q + r;
      const ans = q + 1;
      return {
        id: uid('t3l4bg'),
        templateId: 't3_l4_bag_remainder_ceil',
        signature: canonicalSignature('ceil', [base, q, r]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Thám tử: Chia túi có dư',
        level: 4,
        kind: 'numpad',
        prompt: `${name} có ${total} quả cam cần xếp hết vào túi, mỗi túi đựng được nhiều nhất ${base} quả. Hỏi ${name} cần ít nhất bao nhiêu túi để đựng hết số cam đó?`,
        answer: String(ans),
        unit: 'túi',
        mathCheck: { a: q, b: 1, op: '+', expected: ans },
        hints: [
          `Thử xếp đầy từng túi ${base} quả: ${q} túi đựng được ${base} × ${q} = ${base * q} quả.`,
          `Vẫn còn dư ra ${r} quả cam chưa có túi đựng!`,
          `Để đựng nốt ${r} quả cam dư đó, ta phải lấy thêm 1 túi nữa từ ${q} túi nhé!`,
        ],
        explanation: `${q} túi đựng ${base * q} quả, còn dư ${r} quả cần thêm 1 túi nữa. Vậy cần ít nhất ${q} + 1 = ${ans} túi.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l4_reverse_half_eat',
    trackId: 'track-3',
    level: 4,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const [n1, n2] = pickTwoDistinctNames();
      const eat = randInt(2, 6);
      const rem = randInt(3, 9);
      const half = eat + rem;
      const ans = half * 2;
      return {
        id: uid('t3l4rh'),
        templateId: 't3_l4_reverse_half_eat',
        signature: canonicalSignature('rhalf', [eat, rem]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Thám tử: Tính ngược từ cuối',
        level: 4,
        kind: 'numpad',
        prompt: `${n1} có một túi kẹo. ${n1} chia cho ${n2} một nửa số kẹo, sau đó ${n1} ăn thêm ${eat} chiếc nữa thì trong túi còn lại đúng ${rem} chiếc. Hỏi lúc đầu ${n1} có bao nhiêu chiếc kẹo?`,
        answer: String(ans),
        unit: 'chiếc',
        mathCheck: { a: half, b: 2, op: '*', expected: ans },
        hints: [
          `Giải ngược từ cuối lên: trước khi ăn ${eat} chiếc, ${n1} có mấy chiếc kẹo?`,
          `Nửa túi kẹo còn lại sau khi chia là: ${rem} + ${eat} = ${half} chiếc.`,
          `Một nửa là ${half} chiếc, vậy cả túi lúc đầu gấp đôi lên (${half} + ${half}) nhé!`,
        ],
        explanation: `Một nửa túi kẹo có ${rem} + ${eat} = ${half} chiếc. Lúc đầu có ${half} × 2 = ${ans} chiếc.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l4_transfer_equalize',
    trackId: 'track-3',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const [n1, n2] = pickTwoDistinctNames();
      const ctx = pickItem(TRANSFER_ITEMS);
      const ans = randInt(3, 12);
      const v2 = randInt(12, 34);
      const v1 = v2 + ans * 2;
      const diff = v1 - v2;
      return {
        id: uid('t3l4te'),
        templateId: 't3_l4_transfer_equalize',
        signature: canonicalSignature('teq', [v1, v2]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Thám tử: Chuyển đồ cho bằng nhau',
        level: 4,
        kind: 'numpad',
        prompt: buildTransferEqualizePrompt({ n1, n2, ...ctx, v1, v2 }),
        answer: String(ans),
        unit: ctx.unit,
        mathCheck: { a: diff, b: 2, op: '/', expected: ans },
        hints: [
          `Bước 1: Tìm xem ${n1} đang có nhiều hơn ${n2} bao nhiêu ${ctx.unit}: ${v1} - ${v2} = ${diff}.`,
          `Nếu cho hết ${diff} ${ctx.unit} thì lại bị đảo ngược bên nhiều bên ít!`,
          `Chỉ cần chia ĐÔI phần hơn (${diff}) để mỗi bạn nhận một nửa nhé!`,
        ],
        explanation: `${n1} nhiều hơn ${n2} là ${v1} - ${v2} = ${diff} (${ctx.unit}). Chuyển một nửa là ${diff} : 2 = ${ans} (${ctx.unit}) thì hai bạn đều có ${v2 + ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't3_l4_age_diff_constant',
    trackId: 'track-3',
    level: 4,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const [child] = pickTwoDistinctNames();
      const childAge = randInt(7, 9);
      const elderDiff = randInt(4, 28);
      const elderAge = childAge + elderDiff;
      const elderRole = elderDiff >= 20 ? 'mẹ' : 'chị';
      const yearsLater = randInt(3, 9);
      return {
        id: uid('t3l4ag'),
        templateId: 't3_l4_age_diff_constant',
        signature: canonicalSignature('age', [elderAge, childAge, yearsLater]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-3',
        topic: 'Thám tử: Hiệu tuổi không đổi',
        level: 4,
        kind: 'numpad',
        prompt: `Năm nay ${elderRole} ${elderAge} tuổi, còn ${child} ${childAge} tuổi. Hỏi ${yearsLater} năm nữa ${elderRole} vẫn hơn ${child} bao nhiêu tuổi?`,
        answer: String(elderDiff),
        unit: 'tuổi',
        mathCheck: { a: elderAge, b: childAge, op: '-', expected: elderDiff },
        hints: [
          `Mỗi năm trôi qua, cả ${elderRole} và ${child} đều tăng thêm đúng 1 tuổi.`,
          `Vì thế hiệu số tuổi của hai người LUÔN KHÔNG ĐỔI theo thời gian!`,
          `Chỉ cần tính tuổi hiện nay ${elderAge} - ${childAge} là tìm ra đáp số!`,
        ],
        explanation: `Hiệu số tuổi không đổi qua các năm: ${elderAge} - ${childAge} = ${elderDiff} (tuổi).`,
        source: 'generated',
      };
    },
  },

  /* ===================== MẠCH 4: ĐO LƯỜNG, ĐỒNG HỒ, LỊCH & TƯ DUY THÁM TỬ ===================== */
  {
    id: 't4_l1_dm_cm',
    trackId: 'track-4',
    level: 1,
    termTag: 'gk1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const toCm = Math.random() < 0.55;
      const dm = randInt(2, 9);
      if (toCm) {
        return {
          id: uid('t4l1dc'),
          templateId: 't4_l1_dm_cm',
          signature: canonicalSignature('dmcm_1', [dm]),
          termTag: 'gk1',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đổi đơn vị dm và cm',
          level: 1,
          kind: 'numpad',
          prompt: `Đổi đơn vị đo độ dài: ${dm} dm = ? cm`,
          answer: String(dm * 10),
          unit: 'cm',
          mathCheck: { a: dm, b: 10, op: '*', expected: dm * 10 },
          hints: [
            `Ghi nhớ mốc chuẩn: 1 dm = 10 cm.`,
            `Đổi từ dm sang cm, ta thêm một chữ số 0 vào sau số đó.`,
            `Áp dụng quy tắc với ${dm} dm để điền số cm nhé!`,
          ],
          explanation: `Vì 1 dm = 10 cm nên ${dm} dm = ${dm * 10} cm.`,
          source: 'generated',
        };
      }
      return {
        id: uid('t4l1cd'),
        templateId: 't4_l1_dm_cm',
        signature: canonicalSignature('dmcm_2', [dm]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đổi đơn vị cm và dm',
        level: 1,
        kind: 'numpad',
        prompt: `Đổi đơn vị đo độ dài: ${dm * 10} cm = ? dm`,
        answer: String(dm),
        unit: 'dm',
        mathCheck: { a: dm * 10, b: 10, op: '/', expected: dm },
        hints: [
          `Ghi nhớ: 10 cm = 1 dm.`,
          `Đổi số tròn chục từ cm về dm, ta bớt đi một chữ số 0 ở cuối.`,
          `Bớt số 0 ở ${dm * 10} để tìm số dm nhé!`,
        ],
        explanation: `Vì 10 cm = 1 dm nên ${dm * 10} cm = ${dm} dm.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l1_m_dm',
    trackId: 'track-4',
    level: 1,
    termTag: 'ck2',
    kind: 'numpad',
    smallPool: true,
    build() {
      const toDm = Math.random() < 0.55;
      const m = randInt(2, 9);
      if (toDm) {
        return {
          id: uid('t4l1md'),
          templateId: 't4_l1_m_dm',
          signature: canonicalSignature('mdm_1', [m]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đổi đơn vị m và dm',
          level: 1,
          kind: 'numpad',
          prompt: `Đổi đơn vị đo độ dài: ${m} m = ? dm`,
          answer: String(m * 10),
          unit: 'dm',
          mathCheck: { a: m, b: 10, op: '*', expected: m * 10 },
          hints: [
            `Ghi nhớ: 1 m = 10 dm.`,
            `Đổi từ m sang dm, viết thêm một chữ số 0 vào bên phải.`,
            `Áp dụng với ${m} m để chốt số dm nhé!`,
          ],
          explanation: `Vì 1 m = 10 dm nên ${m} m = ${m * 10} dm.`,
          source: 'generated',
        };
      }
      return {
        id: uid('t4l1dm2'),
        templateId: 't4_l1_m_dm',
        signature: canonicalSignature('mdm_2', [m]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đổi đơn vị dm và m',
        level: 1,
        kind: 'numpad',
        prompt: `Đổi đơn vị đo độ dài: ${m * 10} dm = ? m`,
        answer: String(m),
        unit: 'm',
        mathCheck: { a: m * 10, b: 10, op: '/', expected: m },
        hints: [
          `Ghi nhớ: 10 dm = 1 m.`,
          `Đổi từ dm về m với số tròn chục, bớt một chữ số 0 ở cuối.`,
          `Bớt số 0 ở ${m * 10} để ra số mét!`,
        ],
        explanation: `Vì 10 dm = 1 m nên ${m * 10} dm = ${m} m.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l1_clock_basic',
    trackId: 'track-4',
    level: 1,
    termTag: 'ck1',
    kind: 'mcq',
    smallPool: true,
    build() {
      const hour = randInt(1, 11);
      const minute = pickRandom([0, 30]);
      const ans = minute === 0 ? `${hour} giờ đúng` : `${hour} giờ 30 phút`;
      const nextH = hour === 12 ? 1 : hour + 1;
      const wrongs =
        minute === 0
          ? [`${hour} giờ 30 phút`, `${nextH} giờ đúng`, `${hour} giờ 15 phút`]
          : [`${hour} giờ đúng`, `${nextH} giờ 30 phút`, `${hour} giờ 15 phút`];
      return {
        id: uid('t4l1cl'),
        templateId: 't4_l1_clock_basic',
        signature: canonicalSignature('clk1', [hour, minute]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Xem đồng hồ cơ bản',
        level: 1,
        kind: 'mcq',
        prompt: 'Quan sát kỹ hai kim đồng hồ và chọn giờ chính xác:',
        options: shuffleArray([ans, ...wrongs]),
        answer: ans,
        visual: { type: 'clock', hour, minute },
        hints: [
          `Kim dài chỉ số 12 là giờ đúng, chỉ số 6 là 30 phút (giờ rưỡi).`,
          `Kim ngắn đang chỉ ${minute === 0 ? `thẳng vào số ${hour}` : `giữa số ${hour} và số ${nextH}`}.`,
          `Ghép số giờ của kim ngắn với số phút của kim dài để chọn nhé!`,
        ],
        explanation: `Đồng hồ chỉ ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l2_dm_cm_compound',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const dm = randInt(2, 8);
      const cm = randInt(1, 9);
      const ans = dm * 10 + cm;
      return {
        id: uid('t4l2dc'),
        templateId: 't4_l2_dm_cm_compound',
        signature: canonicalSignature('dmcmb', [dm, cm]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đổi đơn vị hỗn hợp dm, cm',
        level: 2,
        kind: 'numpad',
        prompt: `Đổi ra xăng-ti-mét: ${dm} dm ${cm} cm = ? cm`,
        answer: String(ans),
        unit: 'cm',
        mathCheck: { a: dm * 10, b: cm, op: '+', expected: ans },
        hints: [
          `Đổi phần dm ra cm trước: ${dm} dm = ${dm * 10} cm.`,
          `Cộng thêm phần lẻ ${cm} cm nữa.`,
          `Tính nhẩm ${dm * 10} + ${cm} là có ngay kết quả!`,
        ],
        explanation: `${dm} dm ${cm} cm = ${dm * 10} cm + ${cm} cm = ${ans} cm.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l2_m_minus_cm',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const a = randInt(15, 78);
      const ans = 100 - a;
      return {
        id: uid('t4l2mc'),
        templateId: 't4_l2_m_minus_cm',
        signature: canonicalSignature('1mcm', [a]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Tính độ dài (1 m = 100 cm)',
        level: 2,
        kind: 'numpad',
        prompt: `Tính theo đơn vị xăng-ti-mét: 1 m - ${a} cm = ? cm`,
        answer: String(ans),
        unit: 'cm',
        mathCheck: { a: 100, b: a, op: '-', expected: ans },
        hints: [
          `Đổi về cùng đơn vị cm trước khi trừ: 1 m = 100 cm.`,
          `Phép tính trở thành: 100 - ${a}.`,
          `Đặt tính trừ 100 - ${a} (cẩn thận nhớ mượn) để chốt đáp án!`,
        ],
        explanation: `1 m - ${a} cm = 100 cm - ${a} cm = ${ans} cm.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l2_clock_add_15_30',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk2',
    kind: 'mcq',
    build() {
      const hour = randInt(1, 10);
      const startMin = pickRandom([0, 15, 30]);
      const addMin = pickRandom([15, 30]);
      let endMin = startMin + addMin;
      let endHour = hour;
      if (endMin >= 60) {
        endMin -= 60;
        endHour = hour === 12 ? 1 : hour + 1;
      }
      const fmtTime = (h, m) => (m === 0 ? `${h} giờ đúng` : `${h} giờ ${m} phút`);
      const ans = fmtTime(endHour, endMin);
      const distractors = [
        fmtTime(endHour, endMin === 30 ? 15 : 30),
        fmtTime(endHour === 12 ? 1 : endHour + 1, endMin),
        fmtTime(hour, startMin === 0 ? 45 : 0),
      ].filter((x) => x !== ans);
      const opts = shuffleArray([...new Set([ans, ...distractors, fmtTime(hour, 45), fmtTime(hour + 1, 15)])].slice(0, 4));
      return {
        id: uid('t4l2cl'),
        templateId: 't4_l2_clock_add_15_30',
        signature: canonicalSignature('clk2', [hour, startMin, addMin]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Xem đồng hồ & Cộng thêm phút',
        level: 2,
        kind: 'mcq',
        prompt: `Đồng hồ hiện đang chỉ giờ như hình vẽ. Hỏi ${addMin} phút nữa đồng hồ chỉ mấy giờ?`,
        options: opts,
        answer: ans,
        visual: { type: 'clock', hour, minute: startMin },
        hints: [
          `Bước 1: Đọc giờ hiện tại trên mặt đồng hồ (${fmtTime(hour, startMin)}).`,
          `Bước 2: Cộng thêm ${addMin} phút vào số phút hiện tại (${startMin} + ${addMin} = ${startMin + addMin} phút).`,
          startMin + addMin >= 60
            ? `Nhớ 60 phút = 1 giờ, tăng thêm 1 giờ nhé!`
            : `Ghép giờ với số phút mới vừa tính để chọn đáp án!`,
        ],
        explanation: `Hiện tại là ${fmtTime(hour, startMin)}, cộng thêm ${addMin} phút thành ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l2_calendar_same_month',
    trackId: 'track-4',
    level: 2,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const daysOfWeek = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
      const dow = pickRandom(daysOfWeek);
      const forward = Math.random() < 0.55;
      if (forward) {
        const d = randInt(4, 21);
        const ans = d + 7;
        return {
          id: uid('t4l2cf'),
          templateId: 't4_l2_calendar_same_month',
          signature: canonicalSignature('cal1_f', [d]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Xem lịch cùng tháng (±7 ngày)',
          level: 2,
          kind: 'numpad',
          prompt: `Tháng này, ${dow} tuần này là ngày ${d}. Hỏi ${dow} tuần sau là ngày mấy?`,
          answer: String(ans),
          mathCheck: { a: d, b: 7, op: '+', expected: ans },
          hints: [
            `Một tuần lễ có đúng 7 ngày.`,
            `Muốn tìm ngày của cùng thứ ở tuần sau, ta cộng thêm 7.`,
            `Tính nhẩm ${d} + 7 là ra ngay!`,
          ],
          explanation: `Một tuần có 7 ngày nên ${dow} tuần sau là ngày ${d} + 7 = ${ans}.`,
          source: 'generated',
        };
      }
      const d = randInt(11, 28);
      const ans = d - 7;
      return {
        id: uid('t4l2cb'),
        templateId: 't4_l2_calendar_same_month',
        signature: canonicalSignature('cal1_b', [d]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Xem lịch cùng tháng (±7 ngày)',
        level: 2,
        kind: 'numpad',
        prompt: `Trong cùng một tháng, ${dow} tuần này là ngày ${d}. Hỏi ${dow} tuần trước là ngày mấy?`,
        answer: String(ans),
        mathCheck: { a: d, b: 7, op: '-', expected: ans },
        hints: [
          `Một tuần lễ có 7 ngày.`,
          `Tìm ngày cùng thứ ở tuần TRƯỚC thì phải lùi lại (trừ đi) 7 ngày.`,
          `Tính ${d} - 7 để chốt đáp án nhé!`,
        ],
        explanation: `${dow} tuần trước là ngày ${d} - 7 = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l2_ruler_offset',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const obj = pickItem(RULER_OBJECTS);
      const startCm = randInt(2, 7);
      const len = randInt(4, 11);
      const endCm = startCm + len;
      return {
        id: uid('t4l2rl'),
        templateId: 't4_l2_ruler_offset',
        signature: canonicalSignature('ruler', [startCm, endCm]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đo thước kẻ lệch vạch 0',
        level: 2,
        kind: 'numpad',
        prompt: `Quan sát thước kẻ: ${obj.label} được đặt lệch khỏi vạch 0 (từ vạch ${startCm} cm đến vạch ${endCm} cm). Hỏi ${obj.label.toLowerCase()} dài bao nhiêu xăng-ti-mét?`,
        answer: String(len),
        unit: 'cm',
        mathCheck: { a: endCm, b: startCm, op: '-', expected: len },
        visual: {
          type: 'ruler',
          startCm,
          endCm,
          maxCm: Math.max(15, endCm + 2),
          objectLabel: obj.label,
          objectKind: obj.kind,
        },
        hints: [
          `Đừng đọc vội số ${endCm} nhé! Đầu trái của vật KHÔNG đặt ở vạch 0.`,
          `Đầu trái ở vạch ${startCm} cm, đầu phải ở vạch ${endCm} cm.`,
          `Lấy vạch cuối trừ vạch đầu: ${endCm} - ${startCm} để tìm độ dài thật!`,
        ],
        explanation: `Độ dài ${obj.label.toLowerCase()} là: ${endCm} - ${startCm} = ${len} (cm).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l2_spot_ruler_trap',
    trackId: 'track-4',
    level: 2,
    termTag: 'gk1',
    kind: 'spot-mistake',
    build() {
      const [friend] = pickTwoDistinctNames();
      const obj = pickItem(RULER_OBJECTS);
      const startCm = randInt(2, 6);
      const len = randInt(4, 9);
      const endCm = startCm + len;
      const opts = makeSpotOptions(len, [len + 1, Math.max(1, len - 1), endCm + 1], 'cm');
      return {
        id: uid('t4l2spr'),
        templateId: 't4_l2_spot_ruler_trap',
        signature: canonicalSignature('spot_ruler', [startCm, endCm]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Tìm lỗi đọc thước lệch vạch 0',
        level: 2,
        kind: 'spot-mistake',
        prompt: `Bạn ${friend} đo ${obj.label.toLowerCase()} trên thước nhưng đọc sai mất rồi! Chạm chỗ sai và sửa giúp bạn nhé.`,
        answer: `${len} cm`,
        mathCheck: { a: endCm, b: startCm, op: '-', expected: len },
        visual: {
          type: 'ruler',
          startCm,
          endCm,
          maxCm: Math.max(15, endCm + 2),
          objectLabel: obj.label,
          objectKind: obj.kind,
        },
        mistake: {
          context: `Kết quả đo của bạn ${friend}:`,
          segments: [`${obj.label}`, 'dài', 'là', `${endCm} cm`],
          errorIndex: 3,
          correctionOptions: opts,
          correctFix: `${len} cm`,
        },
        hints: [
          `Nhìn đầu bên trái của ${obj.label.toLowerCase()}: nó bắt đầu từ vạch ${startCm} cm chứ không phải vạch 0!`,
          `Bạn ${friend} chỉ nhìn mỗi vạch cuối ${endCm} cm mà quên trừ đi ${startCm} cm.`,
          `Tính ${endCm} - ${startCm} để chọn đáp án sửa đúng nhé!`,
        ],
        explanation: `Đặt từ vạch ${startCm} cm đến ${endCm} cm nên độ dài đúng là ${endCm} - ${startCm} = ${len} cm.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l3_polyline_fwd_rev',
    trackId: 'track-4',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const ones1 = randInt(2, 8);
      const ab = randInt(1, 2) * 10 + ones1;
      const cd = randInt(1, 2) * 10 + (10 - ones1);
      const bc = randInt(12, 32);
      const total = ab + bc + cd;
      const reverse = Math.random() < 0.45;
      if (reverse) {
        return {
          id: uid('t4l3plr'),
          templateId: 't4_l3_polyline_fwd_rev',
          signature: canonicalSignature('poly_rev', [ab, bc, cd]),
          termTag: 'ck1',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Đường gấp khúc (tìm đoạn thiếu)',
          level: 3,
          kind: 'numpad',
          prompt: `Đường gấp khúc ABCD có tổng độ dài bằng ${total} cm. Biết AB = ${ab} cm và CD = ${cd} cm. Hỏi đoạn thẳng BC dài bao nhiêu xăng-ti-mét?`,
          answer: String(bc),
          unit: 'cm',
          mathCheck: { a: total, b: ab + cd, op: '-', expected: bc },
          visual: {
            type: 'polyline',
            points: ['A', 'B', 'C', 'D'],
            lengths: [ab, '?', cd],
            unit: 'cm',
          },
          hints: [
            `Tổng độ dài bằng AB + BC + CD = ${total} cm.`,
            `Cộng hai đoạn đã biết trước: AB + CD = ${ab} + ${cd} = ${ab + cd} cm (tròn chục!).`,
            `Lấy tổng ${total} trừ đi ${ab + cd} là tìm ra đoạn BC!`,
          ],
          explanation: `AB + CD = ${ab} + ${cd} = ${ab + cd} (cm). Đoạn BC = ${total} - ${ab + cd} = ${bc} (cm).`,
          source: 'generated',
        };
      }
      return {
        id: uid('t4l3plf'),
        templateId: 't4_l3_polyline_fwd_rev',
        signature: canonicalSignature('poly_fwd', [Math.min(ab, cd), bc, Math.max(ab, cd)]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Độ dài đường gấp khúc',
        level: 3,
        kind: 'numpad',
        prompt: `Tính độ dài đường gấp khúc ABCD biết AB = ${ab} cm, BC = ${bc} cm và CD = ${cd} cm.`,
        answer: String(total),
        unit: 'cm',
        visual: {
          type: 'polyline',
          points: ['A', 'B', 'C', 'D'],
          lengths: [ab, bc, cd],
          unit: 'cm',
        },
        hints: [
          `Độ dài đường gấp khúc bằng tổng độ dài 3 đoạn thẳng: ${ab} + ${bc} + ${cd}.`,
          `Mẹo nhanh: ghép (${ab} + ${cd}) = ${ab + cd} tròn chục trước!`,
          `Cộng ${ab + cd} với ${bc} để tìm kết quả cuối cùng!`,
        ],
        explanation: `Độ dài đường gấp khúc ABCD là: (${ab} + ${cd}) + ${bc} = ${ab + cd} + ${bc} = ${total} (cm).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l3_calendar_cross_month',
    trackId: 'track-4',
    level: 3,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const months = [
        { cur: 4, next: 5, days: 30 },
        { cur: 6, next: 7, days: 30 },
        { cur: 9, next: 10, days: 30 },
        { cur: 3, next: 4, days: 31 },
        { cur: 5, next: 6, days: 31 },
        { cur: 7, next: 8, days: 31 },
        { cur: 10, next: 11, days: 31 },
      ];
      const m = pickItem(months);
      const dow = pickItem(['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']);
      const startDay = randInt(m.days - 6, m.days - 1);
      const ans = startDay + 7 - m.days;
      return {
        id: uid('t4l3cm'),
        templateId: 't4_l3_calendar_cross_month',
        signature: canonicalSignature('cal2', [m.days, startDay]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Xem lịch vắt cuối tháng',
        level: 3,
        kind: 'numpad',
        prompt: `Tháng ${m.cur} có đúng ${m.days} ngày. Biết ${dow} tuần này là ngày ${startDay} tháng ${m.cur}. Hỏi ${dow} tuần sau là ngày mấy tháng ${m.next}?`,
        answer: String(ans),
        mathCheck: { a: startDay + 7, b: m.days, op: '-', expected: ans },
        hints: [
          `Một tuần sau là cộng thêm 7 ngày: ${startDay} + 7 = ${startDay + 7}.`,
          `Vì tháng ${m.cur} chỉ có tối đa ${m.days} ngày nên các ngày vượt quá sẽ chuyển sang tháng ${m.next}.`,
          `Lấy ${startDay + 7} trừ đi ${m.days} để tìm ngày của tháng ${m.next} nhé!`,
        ],
        explanation: `${startDay} + 7 = ${startDay + 7}. Trừ đi ${m.days} ngày của tháng ${m.cur} được ngày ${ans} tháng ${m.next}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l3_water_cans',
    trackId: 'track-4',
    level: 3,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const cap = pickRandom([2, 5]);
      const cans = randInt(3, 8);
      const isPourOut = Math.random() < 0.5;
      const poured = cap * cans;
      const extra = isPourOut ? randInt(2, Math.max(3, poured - 3)) : randInt(3, 12);
      const ans = isPourOut ? poured - extra : poured + extra;
      return {
        id: uid('t4l3wc'),
        templateId: 't4_l3_water_cans',
        signature: canonicalSignature('can', [cap, cans, isPourOut ? 0 : 1, extra]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Đo dung tích (lít)',
        level: 3,
        kind: 'numpad',
        prompt: isPourOut
          ? `${name} dùng can loại ${cap} lít múc ${cans} can đầy nước đổ vào thùng. Sau đó ${name} múc ra ${extra} lít để tưới cây. Hỏi trong thùng còn lại bao nhiêu lít nước?`
          : `Trong bể sẵn có ${extra} lít nước. ${name} dùng can loại ${cap} lít múc thêm ${cans} can đầy đổ vào bể. Hỏi lúc này trong bể có tất cả bao nhiêu lít nước?`,
        answer: String(ans),
        unit: 'lít',
        mathCheck: { a: poured, b: extra, op: isPourOut ? '-' : '+', expected: ans },
        hints: [
          `Bước 1: Tính lượng nước của ${cans} can loại ${cap} lít bằng phép nhân ${cap} × ${cans}.`,
          `${cans} can chứa được ${poured} lít nước.`,
          `Bước 2: ${isPourOut ? `Lấy ${poured} trừ đi ${extra}` : `Lấy ${extra} cộng với ${poured}`} để ra kết quả nhé!`,
        ],
        explanation: `${cans} can chứa ${cap} × ${cans} = ${poured} (lít). Kết quả: ${poured} ${isPourOut ? '-' : '+'} ${extra} = ${ans} (lít).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l3_counterweight_scale',
    trackId: 'track-4',
    level: 3,
    termTag: 'ck1',
    kind: 'numpad',
    build() {
      const bagLabel = pickRandom(['Túi gạo', 'Túi đường', 'Quả bí', 'Giỏ cam']);
      const w1 = pickRandom([1, 2, 3]);
      const w2 = pickRandom([5, 5, 10]);
      const w3 = pickRandom([2, 3, 5]);
      const rightSum = w2 + w3;
      const ans = rightSum - w1;
      return {
        id: uid('t4l3cw'),
        templateId: 't4_l3_counterweight_scale',
        signature: canonicalSignature('cw', [w1, Math.min(w2, w3), Math.max(w2, w3)]),
        termTag: 'ck1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Cân đối trọng (kg)',
        level: 3,
        kind: 'numpad',
        prompt: `Quan sát chiếc cân đang thăng bằng: Đĩa trái có ${bagLabel.toLowerCase()} và quả cân ${w1} kg; đĩa phải có quả cân ${w2} kg và quả cân ${w3} kg. Hỏi ${bagLabel.toLowerCase()} nặng bao nhiêu ki-lô-gam?`,
        answer: String(ans),
        unit: 'kg',
        mathCheck: { a: rightSum, b: w1, op: '-', expected: ans },
        visual: {
          type: 'balance-scale',
          mode: 'counterweight',
          leftItems: [
            { kind: 'bag', label: `${bagLabel} ?` },
            { kind: 'weight', label: `${w1} kg` },
          ],
          rightItems: [
            { kind: 'weight', label: `${w2} kg` },
            { kind: 'weight', label: `${w3} kg` },
          ],
        },
        hints: [
          `Hai đĩa cân bằng nhau nên tổng cân nặng bên trái bằng tổng bên phải.`,
          `Đĩa phải nặng tất cả: ${w2} + ${w3} = ${rightSum} kg.`,
          `Trừ đi quả cân ${w1} kg nằm chung đĩa trái: ${rightSum} - ${w1} nhé!`,
        ],
        explanation: `Đĩa phải nặng ${w2} + ${w3} = ${rightSum} (kg). Vậy ${bagLabel.toLowerCase()} nặng ${rightSum} - ${w1} = ${ans} (kg).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l3_day_after_k',
    trackId: 'track-4',
    level: 3,
    termTag: 'ck2',
    kind: 'mcq',
    build() {
      const days = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
      const startIdx = randInt(0, 6);
      const k = pickRandom([8, 9, 10, 11, 12, 13, 15, 16, 17, 18]);
      const endIdx = (startIdx + k) % 7;
      const ans = days[endIdx];
      const rem = k % 7;
      const distractors = [
        days[(endIdx + 1) % 7],
        days[(endIdx + 6) % 7],
        days[(endIdx + 2) % 7],
      ];
      return {
        id: uid('t4l3dk'),
        templateId: 't4_l3_day_after_k',
        signature: canonicalSignature('dayk', [startIdx, k]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Tính thứ sau nhiều ngày',
        level: 3,
        kind: 'mcq',
        prompt: `Hôm nay là ${days[startIdx]}. Hỏi đúng ${k} ngày nữa sẽ là thứ mấy?`,
        options: shuffleArray([ans, ...distractors]),
        answer: ans,
        hints: [
          `Cứ sau mỗi 7 ngày (hoặc 14 ngày) thì thứ trong tuần lại quay về đúng ${days[startIdx]}.`,
          `Tách ${k} ngày = ${k >= 14 ? '14 ngày (2 tuần)' : '7 ngày (1 tuần)'} + ${rem} ngày lẻ.`,
          `Đếm tiến thêm đúng ${rem} ngày từ ${days[startIdx]} để chọn thứ nhé!`,
        ],
        explanation: `${k} ngày gồm ${Math.floor(k / 7)} tuần chẵn và dư ${rem} ngày. Đếm tiến ${rem} ngày sau ${days[startIdx]} là ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l4_sequence_pattern',
    trackId: 'track-4',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const isInterleaved = Math.random() < 0.45;
      if (isInterleaved) {
        // 2 dãy xen kẽ: (a, a+d1, a+2d1, a+3d1) và (b, b+d2, b+2d2, ?)
        const a0 = randInt(2, 7);
        const d1 = randInt(2, 4);
        const b0 = randInt(12, 24);
        const d2 = pickRandom([-2, -3, 2, 3, 4]);
        const seq = [a0, b0, a0 + d1, b0 + d2, a0 + 2 * d1, b0 + 2 * d2, a0 + 3 * d1];
        const ans = b0 + 3 * d2;
        return {
          id: uid('t4l4sqi'),
          templateId: 't4_l4_sequence_pattern',
          signature: canonicalSignature('seq_int', [a0, d1, b0, d2]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Thám tử: Dãy số xen kẽ',
          level: 4,
          kind: 'numpad',
          prompt: `Quan sát kỹ quy luật của dãy số và điền số thích hợp vào dấu ?: ${seq.join(', ')}, ?`,
          answer: String(ans),
          hints: [
            `Mẹo thám tử: Tách dãy thành 2 dãy xen kẽ ở vị trí lẻ và vị trí chẵn!`,
            `Các số ở vị trí chẵn là: ${b0}, ${b0 + d2}, ${b0 + 2 * d2}, ?`,
            `Mỗi bước ở vị trí chẵn ${d2 > 0 ? `tăng thêm ${d2}` : `giảm đi ${Math.abs(d2)}`} — hãy tính số tiếp theo sau ${b0 + 2 * d2}!`,
          ],
          explanation: `Dãy ở vị trí chẵn là ${b0}, ${b0 + d2}, ${b0 + 2 * d2} (mỗi bước ${d2 > 0 ? `+${d2}` : d2}). Số tiếp theo là ${b0 + 2 * d2} ${d2 > 0 ? `+ ${d2}` : `- ${Math.abs(d2)}`} = ${ans}.`,
          source: 'generated',
        };
      }
      const start = randInt(1, 7);
      const step0 = randInt(2, 4);
      const seq = [start];
      for (let i = 0; i < 4; i++) seq.push(seq[seq.length - 1] + step0 + i);
      const nextDiff = step0 + 4;
      const ans = seq[seq.length - 1] + nextDiff;
      return {
        id: uid('t4l4sq'),
        templateId: 't4_l4_sequence_pattern',
        signature: canonicalSignature('seq_inc', [start, step0]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Dãy số hiệu tăng dần',
        level: 4,
        kind: 'numpad',
        prompt: `Tìm số tiếp theo của dãy số có quy luật: ${seq.join(', ')}, ?`,
        answer: String(ans),
        mathCheck: { a: seq[seq.length - 1], b: nextDiff, op: '+', expected: ans },
        hints: [
          `Tính khoảng cách giữa hai số đứng liền nhau: +${step0}, +${step0 + 1}, +${step0 + 2}, +${step0 + 3}.`,
          `Mỗi bước khoảng cách lại tăng thêm 1 đơn vị, nên bước tiếp theo là +${nextDiff}.`,
          `Cộng ${seq[seq.length - 1]} với ${nextDiff} để tìm số ở dấu ? nhé!`,
        ],
        explanation: `Khoảng cách tăng dần +${step0}, +${step0 + 1}, +${step0 + 2}, +${step0 + 3}, +${nextDiff}. Số tiếp theo = ${seq[seq.length - 1]} + ${nextDiff} = ${ans}.`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l4_trees_both_ends',
    trackId: 'track-4',
    level: 4,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const gap = pickRandom([2, 5]);
      const intervals = randInt(4, 9);
      const trees = intervals + 1;
      const totalLen = intervals * gap;
      const askTrees = Math.random() < 0.5;
      if (askTrees) {
        return {
          id: uid('t4l4trc'),
          templateId: 't4_l4_trees_both_ends',
          signature: canonicalSignature('tree_cnt', [totalLen, gap]),
          termTag: 'gk2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Thám tử: Trồng cây cả hai đầu',
          level: 4,
          kind: 'numpad',
          prompt: `Dọc một lối đi dài ${totalLen} m, người ta trồng cây cách đều nhau ${gap} m và CẢ HAI ĐẦU lối đi đều có cây. Hỏi trồng được tất cả bao nhiêu cây?`,
          answer: String(trees),
          unit: 'cây',
          mathCheck: { a: intervals, b: 1, op: '+', expected: trees },
          hints: [
            `Bước 1: Tìm số khoảng cách bằng phép chia ${totalLen} : ${gap} = ${intervals} khoảng.`,
            `Vì CẢ HAI ĐẦU đều trồng cây nên số cây nhiều hơn số khoảng cách 1 đơn vị!`,
            `Lấy ${intervals} cộng thêm 1 để tìm tổng số cây nhé!`,
          ],
          explanation: `Có ${totalLen} : ${gap} = ${intervals} khoảng. Trồng cả hai đầu nên có ${intervals} + 1 = ${trees} cây.`,
          source: 'generated',
        };
      }
      return {
        id: uid('t4l4trl'),
        templateId: 't4_l4_trees_both_ends',
        signature: canonicalSignature('tree_len', [trees, gap]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Trồng cây & Khoảng cách',
        level: 4,
        kind: 'numpad',
        prompt: `Dọc lối đi sân trường trồng ${trees} cây thẳng hàng cách đều nhau. Hai cây đứng cạnh nhau cách nhau ${gap} m. Hỏi cây đầu tiên cách cây cuối cùng bao nhiêu mét?`,
        answer: String(totalLen),
        unit: 'm',
        mathCheck: { a: intervals, b: gap, op: '*', expected: totalLen },
        hints: [
          `Cẩn thận nhé: giữa ${trees} cái cây có mấy khoảng cách ở giữa?`,
          `Số khoảng cách luôn ít hơn số cây 1 đơn vị: ${trees} - 1 = ${intervals} khoảng.`,
          `Nhân ${gap} với ${intervals} khoảng để tính tổng chiều dài!`,
        ],
        explanation: `Giữa ${trees} cây có ${trees} - 1 = ${intervals} khoảng. Độ dài = ${gap} × ${intervals} = ${totalLen} (m).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l4_saw_wood',
    trackId: 'track-4',
    level: 4,
    termTag: 'gk2',
    kind: 'numpad',
    build() {
      const pieces = randInt(4, 8);
      const mins = pickRandom([2, 5]);
      const cuts = pieces - 1;
      const ans = cuts * mins;
      return {
        id: uid('t4l4sw'),
        templateId: 't4_l4_saw_wood',
        signature: canonicalSignature('saw', [pieces, mins]),
        termTag: 'gk2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Bài toán cưa gỗ',
        level: 4,
        kind: 'numpad',
        prompt: `Bác thợ mộc muốn cưa một khúc gỗ dài thành ${pieces} đoạn bằng nhau. Mỗi nhát cưa hết ${mins} phút. Hỏi bác cần bao nhiêu phút để cưa xong khúc gỗ đó?`,
        answer: String(ans),
        unit: 'phút',
        mathCheck: { a: cuts, b: mins, op: '*', expected: ans },
        hints: [
          `Thử tưởng tượng cắt tờ giấy thành 2 mảnh chỉ cần 1 nhát cắt — vậy cắt thành ${pieces} đoạn cần mấy nhát?`,
          `Số nhát cưa ít hơn số đoạn 1 đơn vị: ${pieces} - 1 = ${cuts} nhát.`,
          `Nhân ${mins} phút với ${cuts} nhát cưa nhé!`,
        ],
        explanation: `Cưa thành ${pieces} đoạn cần ${pieces} - 1 = ${cuts} nhát. Thời gian: ${mins} × ${cuts} = ${ans} (phút).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l4_triangle_count',
    trackId: 'track-4',
    level: 4,
    termTag: 'gk1',
    kind: 'numpad',
    smallPool: true,
    build() {
      const parts = randInt(2, 5);
      const ans = (parts * (parts + 1)) / 2;
      const sumDesc = Array.from({ length: parts }, (_, i) => parts - i).join(' + ');
      return {
        id: uid('t4l4tc'),
        templateId: 't4_l4_triangle_count',
        signature: canonicalSignature('tri', [parts]),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Đếm hình tam giác ghép',
        level: 4,
        kind: 'numpad',
        prompt: `Quan sát kỹ hình vẽ bên dưới (đừng quên các hình tam giác ghép đôi, ghép ba...). Hỏi có tất cả bao nhiêu hình tam giác?`,
        answer: String(ans),
        unit: 'hình',
        visual: {
          type: 'triangle-count',
          parts,
          showNumbers: true,
        },
        hints: [
          `Đếm có thứ tự từ nhỏ đến lớn: có ${parts} tam giác đơn (1 phần).`,
          `Tiếp theo đếm các tam giác ghép 2 phần liền nhau (${parts - 1} hình), ghép 3 phần... cho đến hình lớn nhất (1 hình).`,
          `Cộng dãy số ${sumDesc} để tìm tổng số hình tam giác nhé!`,
        ],
        explanation: `Tổng số tam giác là: ${sumDesc} = ${ans} (hình).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l4_queue_two_ways',
    trackId: 'track-4',
    level: 4,
    termTag: 'gk1',
    kind: 'numpad',
    build() {
      const [name] = pickTwoDistinctNames();
      const activity = pickItem(QUEUE_ACTIVITIES);
      const mode = Math.random() < 0.5 ? 'before-after' : 'ordinal';
      if (mode === 'before-after') {
        const a = randInt(3, 9);
        const b = randInt(4, 10);
        const total = a + 1 + b;
        return {
          id: uid('t4l4q1'),
          templateId: 't4_l4_queue_two_ways',
          signature: canonicalSignature('q_ba', [a, b], true),
          termTag: 'gk1',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Thám tử: Xếp hàng',
          level: 4,
          kind: 'numpad',
          prompt: buildQueuePrompt({ name, activity, mode, a, b }),
          answer: String(total),
          unit: 'bạn',
          visual: {
            type: 'bar-model',
            mode: 'part-whole',
            wholeLabel: 'Cả hàng = ? bạn',
            parts: [
              { label: `Trước: ${a}`, value: a },
              { label: `${name} (1)`, value: 2, highlight: true },
              { label: `Sau: ${b}`, value: b },
            ],
          },
          hints: [
            `Cẩn thận đừng chỉ cộng ${a} + ${b} nhé — còn thiếu ai đang đứng giữa nhỉ?`,
            `Phải cộng thêm 1 cho chính bạn ${name}!`,
            `Tính tổng ${a} + 1 + ${b} để tìm số bạn của cả hàng!`,
          ],
          explanation: `Cả hàng có: ${a} + 1 (${name}) + ${b} = ${total} (bạn).`,
          source: 'generated',
        };
      }
      const a = randInt(4, 10);
      const b = randInt(4, 10);
      const total = a + b - 1;
      return {
        id: uid('t4l4q2'),
        templateId: 't4_l4_queue_two_ways',
        signature: canonicalSignature('q_ord', [a, b], true),
        termTag: 'gk1',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Xếp hàng hai chiều',
        level: 4,
        kind: 'numpad',
        prompt: buildQueuePrompt({ name, activity, mode, a, b }),
        answer: String(total),
        unit: 'bạn',
        mathCheck: { a: a + b, b: 1, op: '-', expected: total },
        hints: [
          `Khi đếm từ đầu tới ${name} là ${a} bạn, đếm từ cuối lên ${name} là ${b} bạn — bạn ${name} bị đếm MẤY lần?`,
          `Bạn ${name} bị đếm trùng 2 lần nên sau khi cộng ${a} + ${b} phải trừ bớt 1!`,
          `Tính (${a} + ${b}) - 1 để tìm đúng số bạn trong hàng!`,
        ],
        explanation: `Do bạn ${name} được đếm 2 lần nên cả hàng có: ${a} + ${b} - 1 = ${total} (bạn).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l4_balance_substitution',
    trackId: 'track-4',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const bridgeMode = Math.random() < 0.45;
      if (bridgeMode) {
        // Bắc cầu: 1 quả dưa = 2 quả cam; 1 quả cam = k quả táo → 1 quả dưa = 2*k quả táo
        const k = randInt(2, 5);
        const melonCount = pickRandom([1, 2]);
        const perMelonCams = pickRandom([2, 3]);
        const ans = melonCount * perMelonCams * k;
        const left1 = Array.from({ length: 1 }, () => 'melon');
        const right1 = Array.from({ length: perMelonCams }, () => 'orange');
        const left2 = ['orange'];
        const right2 = [{ kind: 'weight', label: `${k} táo` }];
        return {
          id: uid('t4l4bb'),
          templateId: 't4_l4_balance_substitution',
          signature: canonicalSignature('bsub_br', [melonCount, perMelonCams, k]),
          termTag: 'ck2',
          subject: 'math',
          trackId: 'track-4',
          topic: 'Thám tử: Cân bắc cầu',
          level: 4,
          kind: 'numpad',
          prompt: `Quan sát 2 chiếc cân thăng bằng: 1 quả dưa nặng bằng ${perMelonCams} quả cam; 1 quả cam nặng bằng ${k} quả táo. Hỏi ${melonCount} quả dưa nặng bằng mấy quả táo?`,
          answer: String(ans),
          unit: 'quả',
          mathCheck: { a: melonCount * perMelonCams, b: k, op: '*', expected: ans },
          visual: {
            type: 'balance-scale',
            mode: 'substitution',
            leftItems: left1,
            rightItems: right1,
            secondLeftItems: left2,
            secondRightItems: right2,
          },
          hints: [
            `Thay mỗi quả cam ở Cân 1 bằng ${k} quả táo từ Cân 2.`,
            `1 quả dưa = ${perMelonCams} quả cam = ${Array.from({ length: perMelonCams }, () => k).join(' + ')} = ${perMelonCams * k} quả táo.`,
            melonCount > 1
              ? `Đề hỏi ${melonCount} quả dưa nên cộng gấp ${melonCount} lần (${perMelonCams * k} + ${perMelonCams * k}) nhé!`
              : `Chốt lại số quả táo bằng 1 quả dưa vừa tính được!`,
          ],
          explanation: `1 quả dưa nặng bằng ${perMelonCams} × ${k} = ${perMelonCams * k} quả táo${melonCount > 1 ? `, nên ${melonCount} quả dưa nặng bằng ${ans} quả táo` : ''}.`,
          source: 'generated',
        };
      }
      const apple = randInt(3, 9);
      const orange = randInt(4, 14);
      const scale1 = apple * 2;
      const scale2 = apple + orange;
      return {
        id: uid('t4l4bs'),
        templateId: 't4_l4_balance_substitution',
        signature: canonicalSignature('bsub_num', [apple, orange]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Cân thăng bằng',
        level: 4,
        kind: 'numpad',
        prompt: `Quan sát 2 chiếc cân thăng bằng: 2 quả táo nặng bằng ${scale1} kg; 1 quả táo và 1 quả cam nặng bằng ${scale2} kg. Hỏi 1 quả cam nặng mấy ki-lô-gam?`,
        answer: String(orange),
        unit: 'kg',
        mathCheck: { a: scale2, b: apple, op: '-', expected: orange },
        visual: {
          type: 'balance-scale',
          mode: 'substitution',
          leftItems: ['apple', 'apple'],
          rightItems: [{ kind: 'weight', label: `${scale1} kg` }],
          secondLeftItems: ['apple', 'orange'],
          secondRightItems: [{ kind: 'weight', label: `${scale2} kg` }],
        },
        hints: [
          `Từ Cân 1: 2 quả táo = ${scale1} kg → tính 1 quả táo = ${scale1} : 2.`,
          `1 quả táo nặng ${apple} kg. Thay vào Cân 2: ${apple} kg + 1 quả cam = ${scale2} kg.`,
          `Tính ${scale2} - ${apple} để tìm cân nặng quả cam nhé!`,
        ],
        explanation: `1 quả táo = ${scale1} : 2 = ${apple} (kg). 1 quả cam = ${scale2} - ${apple} = ${orange} (kg).`,
        source: 'generated',
      };
    },
  },
  {
    id: 't4_l4_pigeonhole_marbles',
    trackId: 'track-4',
    level: 4,
    termTag: 'ck2',
    kind: 'numpad',
    build() {
      const red = randInt(4, 9);
      const blue = randInt(5, 11);
      const askRed = Math.random() < 0.55;
      const targetColor = askRed ? 'bi đỏ' : 'bi xanh';
      const otherColor = askRed ? 'bi xanh' : 'bi đỏ';
      const otherCount = askRed ? blue : red;
      const ans = otherCount + 1;
      return {
        id: uid('t4l4pg'),
        templateId: 't4_l4_pigeonhole_marbles',
        signature: canonicalSignature('marb', [askRed ? 1 : 0, red, blue]),
        termTag: 'ck2',
        subject: 'math',
        trackId: 'track-4',
        topic: 'Thám tử: Hộp bi chắc chắn trúng',
        level: 4,
        kind: 'numpad',
        prompt: `Trong hộp kín có ${red} viên bi đỏ và ${blue} viên bi xanh. Không nhìn vào hộp, phải lấy ra ít nhất bao nhiêu viên bi để CHẮC CHẮN có ít nhất 1 viên ${targetColor}?`,
        answer: String(ans),
        unit: 'viên',
        mathCheck: { a: otherCount, b: 1, op: '+', expected: ans },
        hints: [
          `Nghĩ tới trường hợp "xui nhất": bốc mãi toàn trúng màu ${otherColor}!`,
          `Trong hộp có tối đa ${otherCount} viên ${otherColor}. Nếu bốc hết sạch ${otherCount} viên này vẫn chưa thấy ${targetColor}.`,
          `Chỉ cần bốc thêm 1 viên nữa từ ${otherCount} viên thì viên tiếp theo CHẮC CHẮN là ${targetColor}!`,
        ],
        explanation: `Trường hợp kém may nhất là lấy hết cả ${otherCount} viên ${otherColor}. Lấy thêm 1 viên nữa (${otherCount} + 1 = ${ans} viên) chắc chắn có 1 viên ${targetColor}.`,
        source: 'generated',
      };
    },
  },
  ...HK1_TEMPLATES,
  ...HK2_TEMPLATES,
];

const TEMPLATE_BY_ID = new Map(TEMPLATE_REGISTRY.map((t) => [t.id, t]));

/* ============================================================
   SHUFFLE BAG & CHỐNG LẶP RECENT SIGNATURES (100 CÂU)
   ============================================================ */

function drawTemplateFromBag(templates, bagState = null) {
  const validIds = new Set(templates.map((t) => t.id));
  let queue = Array.isArray(bagState?.queue) ? bagState.queue.filter((id) => validIds.has(id)) : [];
  const lastId = bagState?.lastId || '';
  const lastKinds = Array.isArray(bagState?.lastKinds) ? bagState.lastKinds.slice(-2) : [];

  if (queue.length === 0) {
    queue = shuffleArray(templates.map((t) => t.id));
    if (queue.length >= 2 && queue[0] === lastId) {
      const swapIdx = randInt(1, queue.length - 1);
      [queue[0], queue[swapIdx]] = [queue[swapIdx], queue[0]];
    }
  }

  // Tránh lặp quá 2 lần liên tiếp cùng 1 kiểu tương tác nếu trong túi có kiểu khác
  let chosenIdx = 0;
  if (lastKinds.length === 2 && lastKinds[0] === lastKinds[1]) {
    const blockedKind = lastKinds[1];
    const altIdx = queue.findIndex((id) => TEMPLATE_BY_ID.get(id)?.kind !== blockedKind);
    if (altIdx >= 0) chosenIdx = altIdx;
  }

  const chosenId = queue[chosenIdx];
  const nextQueue = [...queue.slice(0, chosenIdx), ...queue.slice(chosenIdx + 1)];
  const tpl = TEMPLATE_BY_ID.get(chosenId) || templates[0];
  return {
    template: tpl,
    nextBagState: {
      queue: nextQueue,
      lastId: tpl.id,
      lastKinds: [...lastKinds.slice(-1), tpl.kind],
    },
  };
}

function appendRecentSignature(recentList = [], sig = '') {
  if (!sig) return recentList;
  const filtered = recentList.filter((s) => s !== sig);
  filtered.push(sig);
  return filtered.slice(-MAX_RECENT_SIGNATURES);
}

/**
 * Sinh đúng 1 câu theo `templateId` cụ thể (dùng cho Phòng Thi Thử & kiểm thử).
 */
export function generateByTemplateId(
  templateId,
  { recentSignatures = [], excludePrompt = '' } = {}
) {
  const tpl = TEMPLATE_BY_ID.get(templateId);
  if (!tpl) return null;

  const recentSet = new Set(
    tpl.smallPool ? recentSignatures.slice(-SMALL_POOL_RECENT_WINDOW) : recentSignatures.slice(-MAX_RECENT_SIGNATURES)
  );

  let q = null;
  for (let i = 0; i < 25; i++) {
    const candidate = tpl.build();
    if (!candidate) continue;
    const dupSig = candidate.signature && recentSet.has(candidate.signature);
    const dupPrompt = excludePrompt && candidate.prompt === excludePrompt;
    q = candidate;
    if (!dupSig && !dupPrompt) break;
  }

  if (!q) return null;
  const check = verifyMathQuestion(q);
  if (check.checked && !check.isCorrect && check.fixedQuestion) {
    q = check.fixedQuestion;
  }
  return q;
}

/**
 * Sinh 1 câu hỏi Toán mới đúng mạch, bậc độ khó (1–4) và phạm vi học kỳ tùy chọn,
 * dùng Shuffle Bag không hoàn lại + cửa sổ recentSignatures 100 câu + verifyMathQuestion().
 */
export function generateMathProblem({
  trackId = 'track-1',
  level = 2,
  termFilter = null, // vd: ['gk1'] hoặc ['gk1', 'ck1']
  excludePrompt = '',
  recentSignatures = [],
  shuffleBags = {},
  bagKey = null,
  preferredKinds = null,
  templateIds = null,
} = {}) {
  let pool = TEMPLATE_REGISTRY;
  const levels = level ? (Array.isArray(level) ? level : [level]) : null;

  if (Array.isArray(templateIds) && templateIds.length > 0) {
    const idSet = new Set(templateIds);
    let byPage = pool.filter((t) => idSet.has(t.id));
    if (levels) {
      const byPageAndLv = byPage.filter((t) => levels.includes(t.level));
      if (byPageAndLv.length > 0) {
        pool = byPageAndLv;
      } else {
        // Trang này không có template ở bậc đang chọn -> lấy theo mạch & bậc
        const byTrackLv = pool.filter(
          (t) => (!trackId || t.trackId === trackId) && levels.includes(t.level)
        );
        pool = byTrackLv.length > 0 ? byTrackLv : byPage;
      }
    } else {
      pool = byPage;
    }
  } else {
    if (trackId) {
      const byTrack = pool.filter((t) => t.trackId === trackId);
      if (byTrack.length > 0) pool = byTrack;
    }
    if (levels) {
      const byLevel = pool.filter((t) => levels.includes(t.level));
      if (byLevel.length > 0) pool = byLevel;
    }
  }

  if (Array.isArray(termFilter) && termFilter.length > 0) {
    const byTerm = pool.filter((t) => termFilter.includes(t.termTag));
    if (byTerm.length > 0) pool = byTerm;
  }

  if (Array.isArray(preferredKinds) && preferredKinds.length > 0) {
    const byKind = pool.filter((t) => preferredKinds.includes(t.kind));
    if (byKind.length > 0) pool = byKind;
  }

  if (pool.length === 0) {
    pool = TEMPLATE_REGISTRY.filter((t) => t.level === (Number(level) || 2));
  }

  const resolvedKey =
    bagKey || `${trackId || 'all'}:lv${Array.isArray(level) ? level.join('-') : level}`;
  const { template, nextBagState } = drawTemplateFromBag(pool, shuffleBags?.[resolvedKey]);

  const recentSet = new Set(
    template.smallPool
      ? recentSignatures.slice(-SMALL_POOL_RECENT_WINDOW)
      : recentSignatures.slice(-MAX_RECENT_SIGNATURES)
  );

  let q = null;
  for (let i = 0; i < 25; i++) {
    const candidate = template.build();
    if (!candidate) continue;
    const dupSig = candidate.signature && recentSet.has(candidate.signature);
    const dupPrompt = excludePrompt && candidate.prompt === excludePrompt;
    q = candidate;
    if (!dupSig && !dupPrompt) break;
  }

  if (!q) return null;
  const check = verifyMathQuestion(q);
  if (check.checked && !check.isCorrect && check.fixedQuestion) {
    q = check.fixedQuestion;
  }

  const nextShuffleBags = {
    ...(shuffleBags || {}),
    [resolvedKey]: nextBagState,
  };
  const nextRecentSignatures = appendRecentSignature(recentSignatures, q.signature);

  return {
    ...q,
    _generatorMeta: {
      bagKey: resolvedKey,
      nextShuffleBags,
      nextRecentSignatures,
    },
  };
}
