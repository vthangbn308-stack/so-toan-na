/**
 * Kinh tế Sao công bằng & chống cày lặp (Pha 2 + Pha 3):
 * - Bậc 1 (Khởi động): +1 sao | Bậc 2: +2 sao | Bậc 3: +3 sao | Bậc 4: +5 sao.
 * - Sửa đúng câu ĐẾN HẠN trong Sổ lỗi sai (Ôn nhanh 3 phút): thưởng đậm +3 sao.
 * - Chống cày lặp:
 *   + Không cộng sao lần 2 trong CÙNG NGÀY cho cùng `signature` đã nhận thưởng.
 *   + Câu tĩnh đã từng làm đúng ở phiên trước: tối đa +1 sao với trần 5 sao/ngày.
 * - Phòng Thi Thử (Pha 3):
 *   + ≥ 8.0đ: +10 ⭐ | ≥ 9.0đ: +15 ⭐ | 10.0đ: +20 ⭐.
 *   + Tối đa 2 bài thi nhận sao / ngày; Đề Tuyển Chọn chỉ thưởng sao 1 lần duy nhất.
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
export const EXAM_DAILY_STAR_CAP = 2;

/**
 * Tính số sao thưởng cho 1 câu trả lời đúng và cập nhật các bộ đếm chống cày lặp.
 */
export function calculateStarAward({
  question,
  isErrorReview = false,
  solvedQuestionIds = [],
  repeatStarsToday = { date: '', earned: 0 },
  rewardedSignaturesToday = { date: '', list: [] },
  usedAllHints = false,
}) {
  const today = getLocalDateString();
  const currentRepeatEarned =
    repeatStarsToday?.date === today ? repeatStarsToday.earned || 0 : 0;
  const currentSigList =
    rewardedSignaturesToday?.date === today && Array.isArray(rewardedSignaturesToday.list)
      ? rewardedSignaturesToday.list
      : [];

  const sig = question?.signature ? String(question.signature) : '';
  const appendSig = (list) => {
    if (!sig || list.includes(sig)) return list;
    return [...list.slice(-149), sig];
  };

  // 1. Sửa đúng câu ĐẾN HẠN trong Sổ lỗi sai (Ôn nhanh 3 phút) được thưởng đậm +3 sao
  if (isErrorReview) {
    return {
      stars: usedAllHints ? 1 : ERROR_FIX_BONUS_STARS,
      isRepeat: false,
      nextRepeatStarsToday: { date: today, earned: currentRepeatEarned },
      nextRewardedSignaturesToday: { date: today, list: currentSigList },
      note: usedAllHints
        ? '+1 ⭐ (Ôn lại thêm 1 lần nữa không cần gợi ý cho thật chắc nhé!)'
        : `+${ERROR_FIX_BONUS_STARS} ⭐ Thưởng sửa lỗi đúng lịch!`,
    };
  }

  // 2. Chống cày sao bằng cùng signature trong cùng một ngày
  if (sig && currentSigList.includes(sig)) {
    return {
      stars: 0,
      isRepeat: true,
      nextRepeatStarsToday: { date: today, earned: currentRepeatEarned },
      nextRewardedSignaturesToday: { date: today, list: currentSigList },
      note: 'Dạng phép tính này hôm nay đã nhận sao rồi — làm câu mới để gom thêm sao nhé!',
    };
  }

  const alreadySolved = solvedQuestionIds.includes(question.id);
  const baseStars = STARS_BY_LEVEL[question.level] || 2;

  // 3. Câu mới chưa từng làm đúng
  if (!alreadySolved) {
    const awarded = usedAllHints ? 1 : baseStars;
    return {
      stars: awarded,
      isRepeat: false,
      nextRepeatStarsToday: { date: today, earned: currentRepeatEarned },
      nextRewardedSignaturesToday: { date: today, list: appendSig(currentSigList) },
      note: usedAllHints
        ? '+1 ⭐ (Đã ghi vào Sổ lỗi để tự giải lại thật vững nha!)'
        : `+${awarded} ⭐ (Bậc ${question.level})`,
    };
  }

  // 4. Câu đã từng làm đúng trước đây -> trần 5 sao/ngày
  if (currentRepeatEarned < REPEAT_DAILY_CAP) {
    return {
      stars: 1,
      isRepeat: true,
      nextRepeatStarsToday: { date: today, earned: currentRepeatEarned + 1 },
      nextRewardedSignaturesToday: { date: today, list: appendSig(currentSigList) },
      note: `+1 ⭐ Ôn lại (${currentRepeatEarned + 1}/${REPEAT_DAILY_CAP} ⭐ ôn lặp hôm nay)`,
    };
  }

  return {
    stars: 0,
    isRepeat: true,
    nextRepeatStarsToday: { date: today, earned: currentRepeatEarned },
    nextRewardedSignaturesToday: { date: today, list: currentSigList },
    note: 'Câu này đã thành thạo rồi! Làm bài mới hoặc lên bậc cao hơn để nhận thêm sao nhé.',
  };
}

/**
 * Tính thưởng sao cho Phòng Thi Thử (Pha 3):
 * - 10.0đ -> +20 ⭐ | ≥ 9.0đ -> +15 ⭐ | ≥ 8.0đ -> +10 ⭐ | < 8.0đ -> 0 ⭐.
 * - Giới hạn tối đa 2 bài thi nhận sao / ngày.
 * - Đề Tuyển Chọn đã từng nhận sao 1 lần sẽ không nhận sao lần 2.
 */
export function calculateExamStarAward({
  score = 0,
  examId = '',
  isCurated = false,
  rewardedExamIds = [],
  examStarsToday = { date: '', count: 0 },
  childName = 'Na',
}) {
  const today = getLocalDateString();
  const todayCount = examStarsToday?.date === today ? examStarsToday.count || 0 : 0;
  const safeRewarded = Array.isArray(rewardedExamIds)
    ? rewardedExamIds
    : rewardedExamIds instanceof Set
      ? [...rewardedExamIds]
      : [];

  let rawStars = 0;
  if (score >= 10) rawStars = 20;
  else if (score >= 9) rawStars = 15;
  else if (score >= 8) rawStars = 10;

  if (rawStars === 0) {
    return {
      stars: 0,
      note: 'Đạt từ 8.0 điểm trở lên sẽ có thưởng sao phòng thi (+10 đến +20 ⭐).',
      nextExamStarsToday: { date: today, count: todayCount },
      nextRewardedExamIds: safeRewarded,
    };
  }

  if (isCurated && examId && safeRewarded.includes(examId)) {
    return {
      stars: 0,
      note: `Đề này ${childName} đã nhận sao trước đó rồi, lần này tính điểm luyện tay nhé!`,
      nextExamStarsToday: { date: today, count: todayCount },
      nextRewardedExamIds: safeRewarded,
    };
  }

  if (todayCount >= EXAM_DAILY_STAR_CAP) {
    return {
      stars: 0,
      note: `Hôm nay ${childName} đã nhận đủ thưởng sao của ${EXAM_DAILY_STAR_CAP} đề thi rồi, lần này tính điểm rèn phản xạ nhé!`,
      nextExamStarsToday: { date: today, count: todayCount },
      nextRewardedExamIds: safeRewarded,
    };
  }

  const nextRewarded =
    isCurated && examId && !safeRewarded.includes(examId)
      ? [...safeRewarded, examId]
      : safeRewarded;

  return {
    stars: rawStars,
    note: `+${rawStars} ⭐ Thưởng phòng thi (${todayCount + 1}/${EXAM_DAILY_STAR_CAP} đề thưởng hôm nay)`,
    nextExamStarsToday: { date: today, count: todayCount + 1 },
    nextRewardedExamIds: nextRewarded,
  };
}
