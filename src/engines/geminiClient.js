/**
 * Adapter Gemini API BYOK an toàn 0 đồng + Fallback Offline tự động (Mốc 2).
 * - API Key CHỈ lưu trong localStorage trên máy này, KHÔNG nhúng cứng vào mã nguồn.
 * - Chỉ gọi thẳng tới https://generativelanguage.googleapis.com/v1beta.
 */

import { validateMathPack } from '../data/schema.js';
import { verifyMathQuestion } from './problemGenerator.js';
import { buildCopyPastePrompt } from './promptBuilder.js';
import { getLocalDateString } from './spacedRepetition.js';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const KEY_STORAGE = 'sotoan_gemini_api_key';
const USAGE_PREFIX = 'sotoan_gemini_usage_';

export function getStoredGeminiKey() {
  try {
    return (localStorage.getItem(KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function saveStoredGeminiKey(key) {
  try {
    const clean = String(key || '').trim();
    if (!clean) localStorage.removeItem(KEY_STORAGE);
    else localStorage.setItem(KEY_STORAGE, clean);
  } catch {
    // Bỏ qua
  }
}

export function getDailyGeminiUsage() {
  try {
    return Number(localStorage.getItem(`${USAGE_PREFIX}${getLocalDateString()}`) || '0');
  } catch {
    return 0;
  }
}

function incrementUsage() {
  try {
    const next = getDailyGeminiUsage() + 1;
    localStorage.setItem(`${USAGE_PREFIX}${getLocalDateString()}`, String(next));
    return next;
  } catch {
    return 0;
  }
}

function friendlyError(status, fallback) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'iPad đang ngoại tuyến (Offline). Ứng dụng tự chuyển sang chế độ Offline mượt mà!';
  }
  if (status === 429) {
    return 'Hôm nay đã hết hạn mức miễn phí từ Google (lỗi 429). Ứng dụng đã tự động chuyển về chế độ Offline 0 đồng!';
  }
  if (status === 400 || status === 401 || status === 403) {
    return 'API Key chưa hợp lệ hoặc không có quyền dùng model này. Kiểm tra lại Key trong Góc phụ huynh nhé.';
  }
  return fallback || 'Không kết nối được máy chủ Gemini lúc này. Đang chuyển về chế độ Offline.';
}

/**
 * Tải danh sách model thực tế từ Google AI Studio (GET /v1beta/models?key=...).
 * Lọc các model hỗ trợ generateContent, ưu tiên nhóm flash / hydrogen / lite lên đầu.
 */
export async function fetchGeminiModels(apiKey) {
  const key = (apiKey || getStoredGeminiKey()).trim();
  if (!key) {
    return { ok: false, models: [], error: 'Vui lòng nhập API Key trước khi kiểm tra.' };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, models: [], error: friendlyError(0) };
  }

  try {
    const res = await fetch(`${GEMINI_BASE}/models?key=${encodeURIComponent(key)}`);
    if (!res.ok) {
      return { ok: false, models: [], error: friendlyError(res.status) };
    }
    const data = await res.json();
    const list = (data.models || [])
      .filter((m) => {
        if (!(m.supportedGenerationMethods || []).includes('generateContent')) return false;
        const name = (m.name || '').toLowerCase();
        if (
          /embedding|aqa|imagen|lyria|veo|tts|transcribe|decision|genie|gemini-1\.0|pro-vision/.test(
            name
          )
        ) {
          return false;
        }
        return name.includes('gemini') || name.includes('gemma');
      })
      .map((m) => ({
        id: String(m.name || '').replace(/^models\//, ''),
        displayName: m.displayName || String(m.name || '').replace(/^models\//, ''),
      }))
      .sort((a, b) => {
        const rank = (id) => {
          const s = id.toLowerCase();
          let score = 0;
          if (s.includes('flash')) score += 50;
          if (s.includes('hydrogen')) score += 45;
          if (s.includes('lite')) score += 12;
          if (s.includes('4-')) score += 30;
          if (s.includes('3.8') || s.includes('3.5') || s.includes('3.1')) score += 20;
          if (s.includes('preview') || s.includes('exp')) score -= 4;
          return score;
        };
        return rank(b.id) - rank(a.id);
      });

    if (list.length === 0) {
      return { ok: false, models: [], error: 'Không tìm thấy model hỗ trợ generateContent.' };
    }
    return { ok: true, models: list, error: null };
  } catch {
    return { ok: false, models: [], error: friendlyError(0) };
  }
}

/**
 * Thu nhỏ & nén ảnh bài tập vở giấy trên Canvas (cạnh dài ≤ 1024px, JPEG 0.75).
 */
export function compressHomeworkPhoto(file, maxEdge = 1024, quality = 0.75) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Không có ảnh được chọn.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Ảnh không đúng định dạng.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxEdge || height > maxEdge) {
          if (width >= height) {
            height = Math.round((height * maxEdge) / width);
            width = maxEdge;
          } else {
            width = Math.round((width * maxEdge) / height);
            height = maxEdge;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ base64: dataUrl.split(',')[1] || '', dataUrl });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function parseJsonResponse(raw) {
  let text = String(raw || '').trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) return JSON.parse(text.slice(start, end + 1));
    throw new Error('Phản hồi AI không phải JSON hợp lệ.');
  }
}

/**
 * Sinh gói 10–15 câu Toán bằng Gemini BYOK, tự validate + tự verifyMathQuestion() trước khi lưu offline.
 */
export async function generateMathPackWithGemini({
  model,
  trackId,
  level = 2,
  count = 10,
  childName = 'Na',
  dailyLimit = 20,
}) {
  const key = getStoredGeminiKey();
  if (!key) {
    return {
      ok: false,
      offlineFallback: true,
      error: 'Chưa nhập Gemini API Key. Bạn có thể dùng mục "Tạo Prompt Copy–Paste 0 đồng" ngay bên cạnh hoặc nhập Key miễn phí.',
    };
  }
  if (!model) {
    return {
      ok: false,
      offlineFallback: true,
      error: 'Chưa chọn model. Bấm "Kiểm tra kết nối & Tải danh sách model" trước nhé.',
    };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, offlineFallback: true, error: friendlyError(0) };
  }
  const used = getDailyGeminiUsage();
  if (used >= dailyLimit) {
    return {
      ok: false,
      offlineFallback: true,
      error: `Đã đạt giới hạn gọi tự đặt hôm nay (${used}/${dailyLimit} lượt). Ứng dụng tiếp tục chạy 100% Offline!`,
    };
  }

  const prompt = buildCopyPastePrompt({ trackId, level, count, childName });
  const cleanModel = String(model).replace(/^models\//, '');

  try {
    const res = await fetch(
      `${GEMINI_BASE}/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.65,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) {
      return { ok: false, offlineFallback: true, error: friendlyError(res.status) };
    }

    incrementUsage();
    const json = await res.json();
    const text = (json?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n');
    const parsed = parseJsonResponse(text);
    const validated = validateMathPack(
      {
        ...parsed,
        id: `ai-${Date.now()}`,
        subject: 'math',
        trackId,
        source: 'ai',
        createdAt: new Date().toISOString(),
      },
      verifyMathQuestion
    );

    if (!validated.valid) {
      return {
        ok: false,
        offlineFallback: true,
        error: `Dữ liệu AI trả về chưa đạt chuẩn (${validated.errors.join(' ')}). Thử lại hoặc dùng chế độ Offline nhé.`,
      };
    }

    return {
      ok: true,
      pack: validated.pack,
      warnings: validated.warnings,
      usageToday: getDailyGeminiUsage(),
    };
  } catch (err) {
    return { ok: false, offlineFallback: true, error: friendlyError(0, err?.message) };
  }
}

/**
 * Trợ giảng chụp ảnh bài tập vở giấy & hỏi đáp gợi mở (không đọc thẳng đáp án ngay).
 */
export async function askGeminiMathTutor({
  model,
  childName = 'Na',
  mascotName = 'Mèo đeo kính',
  currentQuestion = null,
  message = '',
  imageBase64 = null,
  dailyLimit = 20,
}) {
  const key = getStoredGeminiKey();
  if (!key || !model) {
    return {
      ok: false,
      offlineFallback: true,
      reply: `Hiện chưa bật Gemini BYOK nên ${childName} dùng nút "Gợi ý bước tiếp" hoặc "Đổi bài tương tự" offline hoàn toàn miễn phí nhé!`,
    };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, offlineFallback: true, reply: friendlyError(0) };
  }
  if (getDailyGeminiUsage() >= dailyLimit) {
    return {
      ok: false,
      offlineFallback: true,
      reply: `Hôm nay đã hết ${dailyLimit} lượt gọi AI tự đặt. Mình dùng gợi ý từng bước offline nhé ${childName}!`,
    };
  }

  const systemText = `Bạn là ${mascotName} — người bạn đồng hành dịu dàng học Toán Lớp 2 (Kết nối tri thức) cùng bé ${childName}.
Quy tắc bắt buộc:
1. Trả lời cực ngắn gọn, ấm áp, dễ đọc cho học sinh 7-8 tuổi (tối đa 4 câu ngắn).
2. TUYỆT ĐỐI KHÔNG đọc thẳng đáp án cuối cùng ngay lập tức. Hãy khen điểm đúng trước, chỉ ra bước cần kiểm tra lại và đặt 1 câu hỏi gợi mở nhỏ để ${childName} tự tính ra.
3. Nếu bé gửi ảnh vở viết tay: nhìn kỹ hàng đơn vị, hàng chục, dấu cộng/trừ hoặc lời giải, chỉ nhẹ chỗ nhầm nếu có.`;

  const userText = [
    currentQuestion ? `Câu đang học: ${currentQuestion.prompt}` : '',
    message || `Bé ${childName} gửi ảnh bài tập vở giấy nhờ bạn xem giúp và gợi ý từng bước.`,
  ]
    .filter(Boolean)
    .join('\n');

  const parts = [{ text: userText }];
  if (imageBase64) {
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: imageBase64 } });
  }

  const cleanModel = String(model).replace(/^models\//, '');
  try {
    const res = await fetch(
      `${GEMINI_BASE}/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemText }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.55, maxOutputTokens: 400 },
        }),
      }
    );

    if (!res.ok) {
      return { ok: false, offlineFallback: true, reply: friendlyError(res.status) };
    }

    incrementUsage();
    const json = await res.json();
    const reply =
      (json?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n').trim() ||
      `${childName} thử kiểm tra lại từng bước nhỏ nhé!`;
    return { ok: true, offlineFallback: false, reply, usageToday: getDailyGeminiUsage() };
  } catch {
    return { ok: false, offlineFallback: true, reply: friendlyError(0) };
  }
}
