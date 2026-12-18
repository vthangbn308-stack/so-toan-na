/**
 * Lưu trữ trạng thái bền vững (IndexedDB + localStorage + navigator.storage.persist)
 * cùng toàn bộ danh mục Phần thưởng 4 tầng, Hũ Sao Mục Tiêu, Phiếu quà PIN & Sao lưu JSON.
 */

import { getLocalDateString } from '../engines/spacedRepetition.js';

const DB_NAME = 'so_toan_na_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const LS_SETTINGS = 'sotoan_settings_v1';
const LS_PROGRESS = 'sotoan_progress_v1';
const LS_PACKS = 'sotoan_custom_packs_v1';
const LS_CUSTOM_EXAMS = 'sotoan_custom_exams_v1';
const LS_ACTIVE_EXAM = 'sotoan_active_exam_v1';

/* ============================================================
   DANH MỤC 4 TẦNG PHẦN THƯỞNG
   ============================================================ */

// Tầng 1a: Phụ kiện SVG gắn lên nhân vật (20–50 ⭐)
export const ACCESSORIES_CATALOG = [
  { id: 'none', name: 'Tự nhiên', cost: 0, note: 'Mặc định gọn gàng' },
  { id: 'glasses', name: 'Kính tròn thông thái', cost: 20, note: 'Đeo thêm cặp kính xinh' },
  { id: 'bow', name: 'Nơ dịu bên tai', cost: 25, note: 'Chiếc nơ màu đất ấm' },
  { id: 'scarf', name: 'Khăn quàng ấm áp', cost: 35, note: 'Khăn len xanh xô thơm' },
  { id: 'beret', name: 'Mũ nồi họa sĩ', cost: 45, note: 'Đội mũ nồi thật cá tính' },
  { id: 'star-pin', name: 'Huy hiệu ngôi sao', cost: 50, note: 'Ngôi sao thám tử nhí' },
];

// Tầng 1b: Đồ trang trí Góc phòng đọc SVG (20–50 ⭐)
export const ROOM_ITEMS_CATALOG = [
  { id: 'rug', name: 'Thảm dệt ấm áp', cost: 0, note: 'Quà khởi đầu' },
  { id: 'plant', name: 'Chậu cây xanh', cost: 20, note: 'Góc lá dịu mắt' },
  { id: 'lamp', name: 'Đèn bàn ánh vàng', cost: 25, note: 'Sáng dịu góc học' },
  { id: 'cushion', name: 'Đệm ngồi êm ái', cost: 30, note: 'Ngồi giải toán thích mê' },
  { id: 'tea', name: 'Tách trà nóng', cost: 35, note: 'Thư giãn giờ nghỉ mắt' },
  { id: 'frame', name: 'Khung tranh nhỏ', cost: 40, note: 'Treo trên tường phòng' },
  { id: 'bookshelf', name: 'Kệ sách gỗ', cost: 50, note: 'Xếp gọn tủ sách Toán' },
];

// Tầng 2a: Cảnh khung cửa sổ Phòng đọc (60–120 ⭐)
export const WEATHER_CATALOG = [
  { id: 'morning', name: 'Nắng sáng trong trẻo', cost: 0, note: 'Mặc định' },
  { id: 'autumn', name: 'Chiều thu dịu vàng', cost: 60, note: 'Ánh hoàng hôn ấm áp' },
  { id: 'rain', name: 'Mưa nhẹ ngoài hiên', cost: 80, note: 'Tiếng mưa êm bên cửa sổ' },
  { id: 'night-lamp', name: 'Đêm đèn vàng lấp lánh', cost: 100, note: 'Trăng sao yên bình' },
];

// Tầng 2b: Bảng màu giao diện mở khóa được (60–120 ⭐)
export const THEMES_CATALOG = [
  {
    id: 'cream-sage',
    name: 'Giấy Kem & Xanh Xô Thơm',
    cost: 0,
    swatches: ['#FAF8F4', '#6B9A84', '#E07A5F'],
    note: 'Mặc định',
  },
  {
    id: 'milk-sky',
    name: 'Sữa Nhạt & Xanh Trời',
    cost: 90,
    swatches: ['#F6F9FC', '#5B8FB9', '#E8985E'],
    note: 'Tầng 2 — Mở khóa trải nghiệm',
  },
  {
    id: 'paper-rose',
    name: 'Vân Giấy & Hồng Đất Dịu',
    cost: 120,
    swatches: ['#FBF7F5', '#C97B73', '#7A9E9F'],
    note: 'Tầng 2 — Mở khóa trải nghiệm',
  },
];

// Tầng 3: 4 Phiếu thưởng đổi quà ngoài đời mặc định (có duyệt PIN phụ huynh)
export const DEFAULT_COUPONS = [
  {
    id: 'coupon-dinner',
    title: 'Chọn món ăn tối cuối tuần',
    cost: 120,
    status: 'available', // 'available' | 'pending' | 'approved'
    redeemedCount: 0,
  },
  {
    id: 'coupon-treat',
    title: '1 phần kem / trà sữa',
    cost: 180,
    status: 'available',
    redeemedCount: 0,
  },
  {
    id: 'coupon-stationery',
    title: '1 bộ sticker giấy hoặc bút màu',
    cost: 250,
    status: 'available',
    redeemedCount: 0,
  },
  {
    id: 'coupon-comic',
    title: '1 quyển truyện tranh yêu thích',
    cost: 350,
    status: 'available',
    redeemedCount: 0,
  },
];

// Tầng 4: Hộ chiếu Tem thành tựu (CHỈ mở bằng nỗ lực, không mua bằng sao)
export const PASSPORT_STAMPS_CATALOG = [
  {
    id: 'clean-error-book',
    title: 'Dọn sạch Sổ lỗi',
    desc: 'Hoàn thành ít nhất 1 phiên Ôn nhanh và làm sạch Sổ lỗi sai',
    icon: 'sparkles',
    color: '#6B9A84',
  },
  {
    id: 'conquer-10',
    title: 'Chinh phục 10 câu khó',
    desc: 'Làm đúng 10 câu ở Bậc 3 (Chinh phục) trở lên',
    icon: 'mountain',
    color: '#E07A5F',
  },
  {
    id: 'detective-5',
    title: 'Thám tử số học',
    desc: 'Phá án thành công 5 câu Bậc 4 (Thám tử ⭐)',
    icon: 'search',
    color: '#D69635',
  },
  {
    id: 'streak-7',
    title: 'Chuỗi 7 ngày bền bỉ',
    desc: 'Duy trì thói quen học Toán 7 ngày liên tiếp',
    icon: 'flame',
    color: '#C97B73',
  },
  {
    id: 'healthy-eyes',
    title: 'Đôi mắt khỏe',
    desc: 'Nghỉ mắt đúng hẹn 5 lần cùng bạn đồng hành',
    icon: 'eye',
    color: '#5B8FB9',
  },
];

export const DEFAULT_SETTINGS = {
  childName: 'Na',
  appName: 'Sổ Toán của Na',
  defaultLevel: 2, // Mặc định Bậc 2 — Thành thạo cho Na
  theme: 'cream-sage',
  warmSepia: false,
  mascot: 'cat', // 'cat' | 'owl' | 'rabbit'
  soundEnabled: true,
  speechEnabled: true, // Chỉ đọc khi bấm loa, không tự động đọc
  eyeRestMinutes: 20, // 0 = Tắt; 15 / 20 / 25 / 30 phút
  parentPin: '2026',
  dailyApiLimit: 20,
  enablePhotoHomework: true,
  selectedModel: '',
  availableModels: [],
};

export const DEFAULT_PROGRESS = {
  stars: 30, // Quà khởi đầu nhỏ để Na thử mở món Tầng 1 hoặc gom Hũ Sao
  totalStarsEarned: 30,
  streak: 1,
  lastStudyDate: '',
  lastTrackId: 'track-1',
  lastSpreadIndex: 0,
  completedPages: [],
  solvedQuestionIds: [],
  seenQuestionIds: [],
  recentSignatures: [],
  shuffleBags: {},
  rewardedSignaturesToday: { date: '', list: [] },
  repeatStarsToday: { date: '', earned: 0 },
  examHistory: [], // Tối đa 30 bài thi gần nhất
  rewardedExamIds: [], // Các mã Đề Tuyển Chọn đã nhận sao (không thưởng lần 2)
  examStarsToday: { date: '', count: 0 }, // Tối đa 2 bài thi nhận sao / ngày
  weeklyLog: [], // [{ date: 'YYYY-MM-DD', count: number, correct: number }]
  topicStats: {}, // { [topic]: { correct, wrong } }
  errorBook: {}, // { [questionId]: { questionId, trackId, topic, level, box, dueDate, addedAt, mistakes } }
  totalHardSolved: 0, // Bậc 3 & 4
  totalLevel4Solved: 0, // Bậc 4
  errorBookClearedCount: 0,
  eyeRestCount: 0,
  equippedAccessory: 'none',
  unlockedAccessories: ['none'],
  unlockedRoomItems: ['rug'],
  placedRoomItems: ['rug'],
  roomWeather: 'morning',
  unlockedWeathers: ['morning'],
  unlockedThemes: ['cream-sage'],
  goalTarget: { type: 'coupon', id: 'coupon-comic' },
  coupons: DEFAULT_COUPONS,
  unlockedStamps: [],
};

/* ============================================================
   INDEXEDDB + NAVIGATOR.STORAGE.PERSIST()
   ============================================================ */

export function requestPersistentStorage() {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Bỏ qua nếu trình duyệt không hỗ trợ
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet(key, value) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Đã có localStorage dự phòng
  }
}

/* ============================================================
   STREAK, WEEKLY LOG, PASSPORT STAMPS & GOAL JAR
   ============================================================ */

export function updateStudyStreak(progress) {
  const today = getLocalDateString();
  if (progress.lastStudyDate === today) return progress;

  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yestStr = getLocalDateString(yest);

  const nextStreak = progress.lastStudyDate === yestStr ? (progress.streak || 0) + 1 : 1;
  return {
    ...progress,
    streak: nextStreak,
    lastStudyDate: today,
  };
}

export function appendWeeklyLog(weeklyLog = [], isCorrect) {
  const today = getLocalDateString();
  const list = Array.isArray(weeklyLog) ? [...weeklyLog] : [];
  const idx = list.findIndex((item) => item.date === today);
  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      count: (list[idx].count || 0) + 1,
      correct: (list[idx].correct || 0) + (isCorrect ? 1 : 0),
    };
  } else {
    list.push({ date: today, count: 1, correct: isCorrect ? 1 : 0 });
  }
  // Giữ gọn tối đa 30 ngày gần nhất
  return list.slice(-30);
}

export function getWeeklyStats(weeklyLog = []) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 6);
  const cutoffStr = getLocalDateString(cutoff);
  let count = 0;
  let correct = 0;
  (weeklyLog || []).forEach((item) => {
    if (item.date >= cutoffStr) {
      count += item.count || 0;
      correct += item.correct || 0;
    }
  });
  return {
    count,
    correct,
    accuracy: count > 0 ? Math.round((correct / count) * 100) : 0,
  };
}

export function evaluatePassportStamps(progress) {
  const unlocked = new Set(progress.unlockedStamps || []);
  if ((progress.errorBookClearedCount || 0) >= 1) unlocked.add('clean-error-book');
  if ((progress.totalHardSolved || 0) >= 10) unlocked.add('conquer-10');
  if ((progress.totalLevel4Solved || 0) >= 5) unlocked.add('detective-5');
  if ((progress.streak || 0) >= 7) unlocked.add('streak-7');
  if ((progress.eyeRestCount || 0) >= 5) unlocked.add('healthy-eyes');
  return [...unlocked];
}

/**
 * Tìm thông tin món mục tiêu đang gắn trong Hũ Sao Mục Tiêu.
 */
export function resolveGoalTarget(progress) {
  const target = progress.goalTarget || { type: 'coupon', id: 'coupon-comic' };
  const coupons = progress.coupons || DEFAULT_COUPONS;

  if (target.type === 'coupon') {
    const c = coupons.find((x) => x.id === target.id) || coupons[0];
    if (c) return { type: 'coupon', id: c.id, title: c.title, cost: c.cost };
  }
  if (target.type === 'room') {
    const r = ROOM_ITEMS_CATALOG.find((x) => x.id === target.id);
    if (r) return { type: 'room', id: r.id, title: r.name, cost: r.cost };
  }
  if (target.type === 'accessory') {
    const a = ACCESSORIES_CATALOG.find((x) => x.id === target.id);
    if (a) return { type: 'accessory', id: a.id, title: a.name, cost: a.cost };
  }
  if (target.type === 'weather') {
    const w = WEATHER_CATALOG.find((x) => x.id === target.id);
    if (w) return { type: 'weather', id: w.id, title: `Cửa sổ: ${w.name}`, cost: w.cost };
  }
  if (target.type === 'theme') {
    const t = THEMES_CATALOG.find((x) => x.id === target.id);
    if (t) return { type: 'theme', id: t.id, title: `Giao diện: ${t.name}`, cost: t.cost };
  }

  const fallback = coupons[0] || DEFAULT_COUPONS[0];
  return { type: 'coupon', id: fallback.id, title: fallback.title, cost: fallback.cost };
}

/* ============================================================
   LOAD / SAVE / BACKUP JSON
   ============================================================ */

export function loadInitialSettings() {
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
  } catch {
    // Bỏ qua
  }
  idbSet('settings', settings);
}

export function loadInitialProgress() {
  try {
    const raw = localStorage.getItem(LS_PROGRESS);
    const parsed = raw ? { ...DEFAULT_PROGRESS, ...JSON.parse(raw) } : { ...DEFAULT_PROGRESS };
    if (!Array.isArray(parsed.coupons) || parsed.coupons.length === 0) {
      parsed.coupons = DEFAULT_COUPONS;
    }
    parsed.rewardedExamIds = Array.isArray(parsed.rewardedExamIds)
      ? [...new Set(parsed.rewardedExamIds)]
      : [];
    parsed.examHistory = Array.isArray(parsed.examHistory) ? parsed.examHistory : [];
    const withStreak = updateStudyStreak(parsed);
    return {
      ...withStreak,
      unlockedStamps: evaluatePassportStamps(withStreak),
    };
  } catch {
    return updateStudyStreak({ ...DEFAULT_PROGRESS });
  }
}

export function saveProgress(progress) {
  const normalized =
    progress && typeof progress === 'object'
      ? {
          ...progress,
          rewardedExamIds: Array.isArray(progress.rewardedExamIds)
            ? [...new Set(progress.rewardedExamIds)]
            : progress.rewardedExamIds instanceof Set
              ? [...progress.rewardedExamIds]
              : [],
        }
      : progress;
  try {
    localStorage.setItem(LS_PROGRESS, JSON.stringify(normalized));
  } catch {
    // Bỏ qua
  }
  idbSet('progress', normalized);
}

export async function loadCustomPacks() {
  const fromIdb = await idbGet('customPacks');
  if (Array.isArray(fromIdb)) return fromIdb;
  try {
    const raw = localStorage.getItem(LS_PACKS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveCustomPacks(packs) {
  await idbSet('customPacks', packs);
  try {
    localStorage.setItem(LS_PACKS, JSON.stringify(packs));
  } catch {
    // Nếu lớn hơn quota localStorage thì IndexedDB vẫn giữ an toàn
  }
}

export async function loadCustomExams() {
  const fromIdb = await idbGet('customExams');
  if (Array.isArray(fromIdb)) return fromIdb;
  try {
    const raw = localStorage.getItem(LS_CUSTOM_EXAMS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveCustomExams(exams) {
  await idbSet('customExams', exams);
  try {
    localStorage.setItem(LS_CUSTOM_EXAMS, JSON.stringify(exams));
  } catch {
    // IndexedDB đã lưu dự phòng
  }
}

export function loadActiveExamSession() {
  try {
    const raw = localStorage.getItem(LS_ACTIVE_EXAM);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.exam || !Array.isArray(parsed.exam.questions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveExamSession(session) {
  try {
    if (!session) {
      localStorage.removeItem(LS_ACTIVE_EXAM);
    } else {
      localStorage.setItem(LS_ACTIVE_EXAM, JSON.stringify(session));
    }
  } catch {
    // Bỏ qua
  }
}

export function clearActiveExamSession() {
  try {
    localStorage.removeItem(LS_ACTIVE_EXAM);
  } catch {
    // Bỏ qua
  }
}

export function createBackupPayload(settings, progress, customPacks = [], customExams = []) {
  return {
    app: 'so-toan-na',
    version: 3,
    exportedAt: new Date().toISOString(),
    settings: { ...settings },
    progress: { ...progress },
    customPacks: Array.isArray(customPacks) ? customPacks : [],
    customExams: Array.isArray(customExams) ? customExams : [],
  };
}

export function parseBackupPayload(data) {
  if (!data || typeof data !== 'object' || data.app !== 'so-toan-na') {
    return { valid: false, error: 'Tệp JSON không phải bản sao lưu hợp lệ của Sổ Toán của Na.' };
  }
  const restoredProgress = { ...DEFAULT_PROGRESS, ...(data.progress || {}) };
  restoredProgress.rewardedExamIds = Array.isArray(restoredProgress.rewardedExamIds)
    ? [...new Set(restoredProgress.rewardedExamIds)]
    : [];
  return {
    valid: true,
    settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
    progress: restoredProgress,
    customPacks: Array.isArray(data.customPacks) ? data.customPacks : [],
    customExams: Array.isArray(data.customExams) ? data.customExams : [],
  };
}

/* ============================================================
   ĐẶT LẠI DỮ LIỆU (CHỈ DÙNG SAU KHI MỞ KHÓA PIN PHỤ HUYNH)
   ============================================================ */

/**
 * 1. Đặt lại tiến độ làm thử (khuyên dùng):
 * - Xóa: sao, chuỗi ngày, lịch sử câu đã làm/độ thành thạo, Sổ lỗi sai, tem thành tựu,
 *   phụ kiện/đồ phòng đọc/cảnh cửa sổ đã mở, bộ đếm nghỉ mắt và các yêu cầu đổi phiếu đang chờ duyệt.
 * - GIỮ NGUYÊN: cài đặt (tên bé, bảng màu, nhân vật, PIN...), danh sách mẫu phiếu thưởng phụ huynh tạo,
 *   gói bài JSON tự nhập (IndexedDB) và Gemini API key.
 */
export function resetPracticeProgress(currentProgress = {}, currentSettings = DEFAULT_SETTINGS) {
  const preservedCoupons = (
    Array.isArray(currentProgress.coupons) && currentProgress.coupons.length > 0
      ? currentProgress.coupons
      : DEFAULT_COUPONS
  ).map((c) => ({
    ...c,
    status: 'available',
    redeemedCount: 0,
  }));

  const activeTheme = currentSettings?.theme || 'cream-sage';
  const keptThemes = [...new Set(['cream-sage', activeTheme])];

  const prevGoal = currentProgress.goalTarget;
  const keepGoal =
    prevGoal?.type === 'coupon' && preservedCoupons.some((c) => c.id === prevGoal.id)
      ? prevGoal
      : { type: 'coupon', id: preservedCoupons[0]?.id || 'coupon-comic' };

  const cleanProgress = {
    ...DEFAULT_PROGRESS,
    stars: 0,
    totalStarsEarned: 0,
    streak: 0,
    lastStudyDate: '',
    lastTrackId: 'track-1',
    lastSpreadIndex: 0,
    completedPages: [],
    solvedQuestionIds: [],
    seenQuestionIds: [],
    recentSignatures: [],
    shuffleBags: {},
    rewardedSignaturesToday: { date: '', list: [] },
    repeatStarsToday: { date: '', earned: 0 },
    examHistory: [],
    rewardedExamIds: [],
    examStarsToday: { date: '', count: 0 },
    weeklyLog: [],
    topicStats: {},
    errorBook: {},
    totalHardSolved: 0,
    totalLevel4Solved: 0,
    errorBookClearedCount: 0,
    eyeRestCount: 0,
    equippedAccessory: 'none',
    unlockedAccessories: ['none'],
    unlockedRoomItems: ['rug'],
    placedRoomItems: ['rug'],
    roomWeather: 'morning',
    unlockedWeathers: ['morning'],
    unlockedThemes: keptThemes,
    goalTarget: keepGoal,
    coupons: preservedCoupons,
    unlockedStamps: [],
  };

  saveProgress(cleanProgress);
  clearActiveExamSession();
  return cleanProgress;
}

/**
 * 2. Khôi phục mặc định toàn bộ:
 * - Xóa sạch toàn bộ dữ liệu ứng dụng trong localStorage và IndexedDB (kể cả cài đặt, gói đề và API Key).
 */
export async function factoryResetAllData() {
  try {
    if (typeof localStorage !== 'undefined') {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('sotoan_') || k === LS_SETTINGS || k === LS_PROGRESS || k === LS_PACKS)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    // Bỏ qua lỗi storage
  }

  // Xóa sạch object store trong IndexedDB và yêu cầu xóa database
  try {
    const db = await openDB();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Bỏ qua nếu IndexedDB không khả dụng
  }

  try {
    if (typeof indexedDB !== 'undefined') {
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase(DB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
        setTimeout(resolve, 600);
      });
    }
  } catch {
    // Bỏ qua
  }
}
