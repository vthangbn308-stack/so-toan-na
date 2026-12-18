/**
 * Module lời nhận xét tự nhiên cho Phòng Thi Thử (Pha 3):
 * - Văn phong gần gũi, đời thường, ấm áp như người anh ngồi cạnh nói chuyện với bé (`childName`).
 * - CẤM TUYỆT ĐỐI văn phong AI sáo rỗng (không dùng "Tuyệt vời!", "Xuất sắc!",
 *   "Bạn đã hoàn thành xuất sắc bài thi!", "Hãy tiếp tục phát huy nhé!",
 *   "Đừng nản lòng, thất bại là mẹ thành công!").
 * - 5 dải điểm × 4 biến thể không lặp + phân tích ghép động từ bài làm thật.
 */

let lastIdxByBand = {};

function pickNonRepeating(bandKey, list) {
  if (!Array.isArray(list) || list.length === 0) return '';
  const prev = lastIdxByBand[bandKey];
  const indices = list.map((_, i) => i).filter((i) => i !== prev);
  const chosen = indices[Math.floor(Math.random() * indices.length)] ?? 0;
  lastIdxByBand[bandKey] = chosen;
  return list[chosen];
}

function getScoreBand(score) {
  if (score >= 10) return '10';
  if (score >= 9) return '9';
  if (score >= 8) return '8';
  if (score >= 6.5) return '6.5';
  return 'low';
}

function buildOpening(band, name) {
  const pools = {
    '10': [
      `Trọn vẹn 10 điểm luôn rồi ${name} ơi! Bài này ${name} làm chắc tay từ đầu đến cuối, không dính cái bẫy nào cả.`,
      `10 tròn trĩnh nhé ${name}! Nhìn tờ bài sạch bóng lỗi thế này là biết hôm nay ${name} đọc đề kỹ lắm đây.`,
      `${name} gom trọn 10 điểm đề này rồi! Từ câu tính nhẩm tới hai câu cuối đều điềm tĩnh xử lý gọn.`,
      `Đủ 10 trên 10 luôn ${name} ạ! Giữ nhịp đọc kỹ đề và kiểm tra lại thế này thì vào phòng thi thật nhẹ tênh.`,
    ],
    '9': [
      `Chạm mốc ${'SCORE'} điểm là rất chắc tay rồi ${name} ạ — chỉ còn xíu xiu nữa thôi là trọn 10 luôn.`,
      `Bài này ${name} làm gọn gàng quá, được ${'SCORE'} điểm rồi. Nhìn lại đúng chỗ vấp nhỏ để lần sau khỏi trượt nhé.`,
      `${'SCORE'} điểm là kết quả rất sáng của ${name} đấy! Hầu hết các câu đều chắc, chỉ hơi sẩy một nhịp nhỏ.`,
      `Gần chạm đỉnh 10 rồi ${name} ơi (${'SCORE'} điểm)! Coi lại đúng câu bị trừ điểm là lần sau ăn trọn ngay.`,
    ],
    '8': [
      `${'SCORE'} điểm là vững khung kiến thức rồi ${name} nhé. Mình soi nhanh vài chỗ hơi vội để lần sau bứt lên mốc 9–10 nha.`,
      `Đề này ${name} đạt ${'SCORE'} điểm, phần nền làm ổn lắm rồi. Chỉ cần cẩn thận thêm một chút ở mấy câu dễ bẫy thôi.`,
      `${name} lấy được ${'SCORE'} điểm bài này là khá chắc đó! Cùng nhìn lại một hai câu bị mất điểm để rút kinh nghiệm nhé.`,
      `Mức ${'SCORE'} điểm chứng tỏ ${name} nắm bài tốt rồi. Sửa nốt vài hạt sạn nhỏ bên dưới là điểm nhảy vọt liền.`,
    ],
    '6.5': [
      `Đề này hơi nhiều bẫy một chút nên ${name} dừng ở ${'SCORE'} điểm. Mình mở xem từng câu sai, nắm mẹo rồi làm lại sẽ thấy dễ hơn hẳn.`,
      `${name} đạt ${'SCORE'} điểm — mấy phần quen tay làm được rồi, chỉ bị hụt ở vài chỗ tính hơi nhanh. Xem lại lời giải cùng anh nhé.`,
      `Bài này có mấy câu đánh lừa nhẹ, ${name} được ${'SCORE'} điểm là có nền rồi. Sửa kỹ mấy câu Sổ lỗi vừa ghi lại là ổn ngay.`,
      `${'SCORE'} điểm cho một đề mức khá là khởi đầu được rồi ${name} ạ. Mình gỡ từng chỗ vấp ở bảng dưới là lần sau khác ngay.`,
    ],
    low: [
      `Đề này nhiều dạng lạ nên ${name} mới được ${'SCORE'} điểm, không sao hết nhé. Mình cứ xem chậm từng lời giải rồi luyện lại từng phần một.`,
      `Hôm nay đề hơi nặng đô với ${name} (${'SCORE'} điểm) một chút. Bấm vào các ô màu cam bên dưới xem cách làm từng bước, mai làm lại là quen tay ngay.`,
      `${name} mới gom được ${'SCORE'} điểm ở đề này — có lẽ lúc làm hơi gấp hoặc chưa quen dạng. Mình không vội, gỡ từng câu trong Sổ lỗi trước nha.`,
      `Bài này được ${'SCORE'} điểm cũng giúp mình biết rõ phần nào cần ôn thêm nhất. Mở từng câu ra đọc chậm lời giải rồi luyện lại nhé ${name}.`,
    ],
  };

  return pickNonRepeating(band, pools[band]);
}

/**
 * Tạo lời nhận xét tự nhiên, ấm áp và cụ thể từ kết quả chấm thật của bài thi.
 */
export function buildNaturalExamFeedback({
  childName = 'Na',
  gradeResult,
}) {
  const name = (childName || 'Na').trim();
  const score = Number(gradeResult?.score || 0);
  const details = Array.isArray(gradeResult?.details) ? gradeResult.details : [];
  const band = getScoreBand(score);
  const scoreStr = Number.isInteger(score) ? String(score) : String(score);

  const opening = buildOpening(band, name).replaceAll('SCORE', scoreStr);

  // 1. Phân tích phần làm tốt nhất
  const part1 = details.filter((d) => d.part === 1);
  const part1Ok = part1.filter((d) => d.status === 'correct').length;
  const q5 = details.find((d) => d.index === 4); // Câu 5 đặt tính dọc
  const q8 = details.find((d) => d.index === 7); // Câu 8 lời văn 2 bước
  const q9q10 = details.filter((d) => d.index >= 8);
  const q9q10Ok = q9q10.filter((d) => d.status === 'correct').length;

  const strengths = [];
  if (part1.length > 0 && part1Ok === part1.length) {
    strengths.push('Phần trắc nghiệm gọn gàng không trượt câu nào');
  }
  if (q5?.status === 'correct') {
    strengths.push('Câu đặt tính dọc làm rất chắc tay');
  }
  if (q8?.status === 'correct') {
    strengths.push('Bài lời văn 2 bước trình bày đủ cả hai bước rõ ràng');
  }
  if (q9q10Ok === 2) {
    strengths.push('Hai câu phân loại cuối đề đều phá gọn luôn');
  } else if (q9q10Ok === 1) {
    strengths.push('Ăn được 1 câu phân loại khó cuối đề là rất cừ rồi');
  }

  // 2. Phân tích đúng 1–2 chỗ vấp thật (tách rõ "Nhớ 1" cho phép cộng và "Mượn 1" cho phép trừ ở Câu 5)
  const tips = [];
  const q5Op = q5?.question?.columnProblem?.op || q5?.question?.mathCheck?.op || '+';
  const q5MarkLabel = q5Op === '-' ? 'Mượn 1' : 'Nhớ 1';

  if (q5?.status === 'correct' && q5?.missedCarryMark) {
    tips.push(
      `Câu 5 tính đúng số rồi nhưng nhớ bấm đánh dấu ${q5MarkLabel} kẻo ra giấy thi hay quên nhé.`
    );
  } else if (q5 && q5.status !== 'correct') {
    tips.push(
      q5Op === '-'
        ? `Câu 5 đặt tính trừ bị lệch một chút — khi trừ có mượn nhớ kiểm tra lại hàng chục sau khi mượn 1 nhé.`
        : `Câu 5 đặt tính cộng bị lệch một chút — khi cộng có nhớ nhớ kiểm tra lại hàng chục sau khi nhớ 1 nhé.`
    );
  }

  if (q8?.status === 'partial') {
    const s1Ok = q8.stepResults?.[0]?.correct;
    const s2Ok = q8.stepResults?.[1]?.correct;
    if (s1Ok && !s2Ok) {
      tips.push(
        `Bài lời văn Câu 8 làm chuẩn Bước 1 lấy được 1.0 điểm rồi, chỉ hơi vội một chút ở Bước 2 thôi.`
      );
    } else if (!s1Ok && s2Ok) {
      tips.push(
        `Bài lời văn Câu 8 chốt đúng Bước 2 nhưng nhầm số ở Bước 1 — soi lại phép tính đầu nhé.`
      );
    }
  } else if (q8 && q8.status !== 'correct' && tips.length < 2) {
    tips.push(
      `Câu 8 lời văn 2 bước bị mất điểm hơi tiếc — nhớ đọc kỹ xem đề hỏi riêng từng phần hay hỏi cả hai.`
    );
  }

  const blanks = details.filter((d) => d.isBlank).map((d) => `Câu ${d.index + 1}`);
  if (blanks.length > 0 && tips.length < 2) {
    tips.push(
      `Còn bỏ trống ${blanks.slice(0, 3).join(', ')}${blanks.length > 3 ? '...' : ''}, lần sau có thời gian cứ nháp thử ra giấy ô ly trước khi nộp nha.`
    );
  }

  if (q9q10Ok === 0 && score >= 7 && tips.length < 2) {
    tips.push(
      `Hai câu cuối (Câu 9–10) thuộc hàng hóc búa, làm được tới đây là cừ rồi — mở xem cách giải một lượt cho quen bẫy.`
    );
  }

  if (tips.length === 0 && score < 10) {
    const firstWrong = details.find((d) => d.status !== 'correct');
    if (firstWrong) {
      tips.push(
        `Chú ý xem lại Câu ${firstWrong.index + 1} (${firstWrong.topic || 'Toán lớp 2'}) để lần sau gặp lại là nhận ra ngay.`
      );
    }
  }

  // Ghép 2-3 câu ngắn gọn, tự nhiên
  const parts = [opening];
  if (strengths.length > 0 && score < 10) {
    parts.push(`${strengths[0]}.`);
  }
  if (tips.length > 0) {
    parts.push(tips.slice(0, 2).join(' '));
  }

  return parts.join(' ');
}
