/**
 * Kinh tế Sao công bằng & chống cày lặp bài dễ:
 * - Bậc 1 (Khởi động): +1 sao
 * - Bậc 2 (Thành thạo): +2 sao
 * - Bậc 3 (Chinh phục): +3 sao
 * - Bậc 4 (Thám tử ⭐): +5 sao
 * - Tự sửa đúng câu trong Sổ lỗi sai (Ôn nhanh 3 phút): thưởng đậm +3 sao!
 * - Câu đã từng làm đúng ở phiên trước: tối đa +1 sao và bị giới hạn trần 5 sao/ngày.
 */

import { getLocalDateString } from './spacedRepetition.js';

export const STARS_BY_LEVEL = {
  1: 1,
  2: 2,
  3: 3,
  4: 5,
};

export const ERROR_FIX_BONUS_STARS = 3;
export const REPEAT_DAILY_CAP = 5;

/**
 * Tính số sao thưởng cho 1 câu trả lời đúng và cập nhật bộ đếm chống cày bài lặp.
 */
export function calculateStarAward({
  question,
  isErrorReview = false,
  solvedQuestionIds = [],
  repeatStarsToday = { date: '', earned: 0 },
  usedAllHints = false,
}) {
  const today = getLocalDateString();
  const currentRepeatEarned =
    repeatStarsToday?.date === today ? repeatStarsToday.earned || 0 : 0;

  // 1. Sửa đúng câu trong Sổ lỗi sai (Ôn nhanh 3 phút) luôn được thưởng đậm +3 sao!
  if (isErrorReview) {
    return {
      stars: usedAllHints ? 1 : ERROR_FIX_BONUS_STARS,
      isRepeat: false,
      nextRepeatStarsToday: { date: today, earned: currentRepeatEarned },
      note: usedAllHints
        ? '+1 ⭐ (Đừng ngại ôn lại lần nữa để tự giải không cần gợi ý nhé!)'
        : `+${ERROR_FIX_BONUS_STARS} ⭐ Thưởng sửa lỗi thành công!`,
    };
  }

  const alreadySolved = solvedQuestionIds.includes(question.id);
  const baseStars = STARS_BY_LEVEL[question.level] || 2;

  // 2. Câu mới chưa từng làm đúng: thưởng đủ theo bậc (nếu dùng đủ 3 gợi ý giảm nhẹ còn 1 sao)
  if (!alreadySolved) {
    const awarded = usedAllHints ? 1 : baseStars;
    return {
      stars: awarded,
      isRepeat: false,
      nextRepeatStarsToday: { date: today, earned: currentRepeatEarned },
      note: usedAllHints
        ? '+1 ⭐ (Đã ghi vào Sổ lỗi để Na tự làm lại thật vững nha!)'
        : `+${awarded} ⭐ (Bậc ${question.level})`,
    };
  }

  // 3. Câu đã từng làm đúng trước đây -> áp dụng trần 5 sao/ngày chống cày lặp bài dễ
  if (currentRepeatEarned < REPEAT_DAILY_CAP) {
    return {
      stars: 1,
      isRepeat: true,
      nextRepeatStarsToday: { date: today, earned: currentRepeatEarned + 1 },
      note: `+1 ⭐ Ôn lại (${currentRepeatEarned + 1}/${REPEAT_DAILY_CAP} ⭐ ôn lặp hôm nay)`,
    };
  }

  return {
    stars: 0,
    isRepeat: true,
    nextRepeatStarsToday: { date: today, earned: currentRepeatEarned },
    note: 'Câu này Na đã rất thành thạo! Làm bài mới hoặc lên bậc cao hơn để nhận nhiều sao hơn nhé.',
  };
}
