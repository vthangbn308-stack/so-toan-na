import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Star,
  MoreHorizontal,
  Volume2,
  VolumeX,
  Headphones,
  Moon,
  Sun,
  Lock,
  BookOpen,
  Lightbulb,
  Check,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Footprints,
  PenLine,
  Sparkles,
  CheckCircle2,
  Target,
  Columns2,
  FileText,
  PencilLine,
  Gamepad2,
  Calculator,
  Clock,
  Blocks,
  ShoppingBag,
} from 'lucide-react';
import MathVisual from '../visuals/MathVisual.jsx';
import MascotSVG from '../visuals/MascotSVG.jsx';
import NumPad from './NumPad.jsx';
import PathQuestGame from '../games/PathQuestGame.jsx';
import SpotMistakeGame from '../games/SpotMistakeGame.jsx';
import ColumnMathGame from '../games/ColumnMathGame.jsx';
import InteractiveClockGame from '../games/InteractiveClockGame.jsx';
import VisualModelGame from '../games/VisualModelGame.jsx';
import ShopAndMatchGame from '../games/ShopAndMatchGame.jsx';
import { LEVEL_META } from '../../data/schema.js';
import { resolveGoalTarget } from '../../store/appStore.js';
import { getErrorBookSummary, getQuickReviewQuestions } from '../../engines/spacedRepetition.js';
import { selectQuestionsForMode, shuffleArray } from '../../engines/problemGenerator.js';
import { speakVietnamese } from '../../engines/speechEngine.js';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

const SIX_GAMES_META = [
  {
    id: 'path-quest',
    name: 'Vượt đá qua sông',
    desc: 'Nhập số qua NumPad để nhảy từng phiến đá qua suối.',
    icon: Footprints,
    badge: 'Tự nhập số',
  },
  {
    id: 'spot-mistake',
    name: 'Cô giáo nhí tìm lỗi',
    desc: 'Soi bài làm mẫu có lỗi và chạm chọn cách sửa chuẩn.',
    icon: PenLine,
    badge: 'Chấm bài',
  },
  {
    id: 'column-math',
    name: 'Đặt tính dọc có nhớ',
    desc: 'Điền từng hàng đơn vị → bật "Nhớ 1 / Mượn 1" → hàng chục.',
    icon: Calculator,
    badge: 'Đặt tính',
  },
  {
    id: 'interactive-clock',
    name: 'Xoay kim đồng hồ',
    desc: 'Kéo kim giờ & kim phút bằng ngón tay đến đúng giờ.',
    icon: Clock,
    badge: 'Xem giờ',
  },
  {
    id: 'visual-model',
    name: 'Ten-Frame & Đoạn thẳng',
    desc: 'Đặt chấm khung 10 ô & điền số vào sơ đồ lời văn 2 bước.',
    icon: Blocks,
    badge: 'Trực quan',
  },
  {
    id: 'shop-match',
    name: 'Cửa hàng & Ghép cặp',
    desc: 'Tính tiền mua bán thừa thiếu và kéo thả ghép biểu thức.',
    icon: ShoppingBag,
    badge: 'Ứng dụng',
  },
];

/**
 * Màn hình Học tập trung ("Một màn hình — Một việc chính"):
 * - Thanh trên cùng ĐÚNG 4 thành phần: ← Trang chủ | Tên chương + Thanh tiến độ mảnh | ⭐ Sao | ⋯
 * - KHÔNG ghim 3 cột cố định (~85% diện tích cho trang sách / trò chơi trung tâm).
 * - Tích hợp trọn bộ 6 dạng tương tác Toán + Bảng nháp ô ly Canvas 2D.
 */
const PAGE_TEMPLATE_MAP = {
  't1-p1': ['t1_l1_add_over10', 't1_l1_sub_over10', 'm1_b1_col_2d_no_carry', 'm1_b2_read_2d_lam_mot', 'm1_b2_round_tens_list', 'm1_b2_pair_equals_sum'],
  't1-p2': [
    't1_l2_add_carry_100',
    't1_l2_sub_borrow_100',
    't1_l3_chain_sub',
    't1_l3_count_digit_sum',
    't1_l3_spot_carry_trap',
    't1_l4_masked_digit',
    't1_l4_wrong_sign_reverse',
    'm1_b2_col_100_minus_2d',
    'm1_b2_compare_4_expr_100',
    'm1_b3_diff_2d_from_3_digits_zero',
    'm1_b4_round_tens_range',
  ],
  't1-p3': [
    't1_l2_round_tens_1000',
    't1_l2_place_value_3digit',
    't1_l2_build_minmax_3digit',
    't1_l3_add_sub_3digit',
    't1_l4_diff_minmax_with_zero',
    'm1_b2_read_number_rules',
    'm1_b2_sort_compare_table_ds',
    'm1_b3_even_odd_prev_3d',
    'm1_b4_odd_even_from_3_cards',
    'm1_b2_place_value_shuffled',
    'm1_b2_prev_next_twist',
    'm1_b3_col_3d_carry_borrow',
    'm1_b3_diff_from_4_digits',
    'm1_b4_even_odd_extreme_diff',
    'm1_b4_max_min_digit_product',
  ],
  't2-p1': [
    't2_l1_missing_20',
    't2_l2_missing_100',
    't2_l2_compare_expr',
    't2_l2_spot_missing_trap',
    't2_l3_missing_in_3sum',
    't2_l4_balance_equation',
    'm2_b1_mul_to_div_match',
    'm2_b2_sum_to_mul_order',
    'm2_b2_find_dividend_divisor',
    'm2_b3_component_word_twist',
    'm2_b4_two_digit_prod_diff',
    'm2_b2_two_box_sum',
    'm2_b2_arrow_chain_gk1',
    'm2_b2_arrow_chain_ck1',
    'm2_b2_chain_equal_two_sides',
    'm2_b3_reverse_two_ops_100',
  ],
  't2-p2': [
    't2_l2_quick_3_round10',
    't2_l3_quick_4_pairs',
    't2_l3_same_tail_swap',
    't2_l3_group_subtract',
    't2_l3_preserve_diff',
    't2_l4_paired_series_sum',
    't2_l4_alternating_diff',
    'm2_b3_number_pyramid_add',
    'm2_b4_number_pyramid_sub',
    'm2_b4_sum_shift',
    'm2_b2_seq_const_step_gk1',
    'm2_b3_sum_change_gk1',
    'm2_b4_diff_change_trap',
  ],
  't3-p1': [
    't3_l1_mul_2_5',
    't3_l1_div_2_5',
    't3_l2_sum_to_mul',
    't3_l2_missing_factor',
    't3_l2_word_mul_plus',
    't3_l3_mixed_mul_addsub',
    't3_l3_div_then_sub',
    't3_l4_bag_remainder_ceil',
    'm3_b2_school_days_weeks',
    'm3_b2_pairs_and_bundles',
    'm3_b3_two_step_div_pairs',
  ],
  't3-p2': [
    't3_l2_shop_change',
    't3_l3_word_2step_moreless',
    't3_l3_transfer_new_diff',
    't3_l3_spot_2step_trap',
    't3_l4_reverse_half_eat',
    't3_l4_transfer_equalize',
    't3_l4_age_diff_constant',
    'm3_b3_three_day_word_sum',
    'm3_b4_weight_cap_leftover',
    'm3_b1_unit_lit_kg_chain',
    'm3_b2_word_no_carry_2step',
    'm3_b2_tens_word_sub',
    'm3_b4_give_to_equal_diff',
    'm3_b4_saw_wood_time_add',
  ],
  't4-p1': [
    't4_l1_dm_cm',
    't4_l1_m_dm',
    't4_l1_clock_basic',
    't4_l2_dm_cm_compound',
    't4_l2_m_minus_cm',
    't4_l2_clock_add_15_30',
    't4_l2_calendar_same_month',
    't4_l2_ruler_offset',
    't4_l2_spot_ruler_trap',
    't4_l3_polyline_fwd_rev',
    't4_l3_calendar_cross_month',
    't4_l3_water_cans',
    't4_l3_day_after_k',
    'm4_b2_estimate_real_unit',
    'm4_b2_unit_km_zero_trap',
    'm4_b2_polyline_mixed_3units',
    'm4_b2_compare_units_mul5',
    'm4_b3_elapsed_time',
    'm4_b1_time_24h_and_facts',
    'm4_b2_clock_plus_1h',
    'm4_b2_calendar_prev_2weeks',
    'm4_b2_polyline_4_segments',
  ],
  't4-p2': [
    't4_l4_sequence_pattern',
    't4_l4_trees_both_ends',
    't4_l4_saw_wood',
    't4_l4_queue_two_ways',
    'm4_b2_probability_words',
    'm4_b4_guaranteed_other_color',
    'm4_b4_lineup_both_ranks',
  ],
  't4-p3': [
    't4_l3_counterweight_scale',
    't4_l4_triangle_count',
    't4_l4_balance_substitution',
    't4_l4_pigeonhole_marbles',
    'm4_b1_solid_count',
    'm4_b2_solid_labeled_compare',
    'm4_b2_solid_pattern',
    'm4_b3_balance_both_sides',
    'm4_b4_count_quad_variant',
    'm4_b2_count_quad_strip_grid',
    'm4_b3_count_tri_interior',
    'm4_b2_collinear_and_line_types',
    'm4_b3_count_quad_left_diag',
  ],
};

export default function StudyWorkspace({
  mode, // 'study' | 'quick-review' | 'advanced'
  tracks,
  allQuestions,
  currentSpreadIndex,
  settings,
  progress,
  selectedLevel,
  hintLevel,
  injectedQuestion = null, // Khi bé bấm "Đổi bài tương tự (Sinh đề mới)" trong Trợ giảng
  onClearInjectedQuestion,
  onGenerateNextQuestion,
  onBackHome,
  onOpenToc,
  onOpenHelper,
  onOpenScratchpad,
  onOpenParent,
  onOpenRewards,
  onToggleSound,
  onToggleSpeech,
  onToggleWarmSepia,
  onChangeSpread,
  onSelectLevel,
  onActiveQuestionChange,
  onAnswerEvaluated,
  onMarkPageComplete,
}) {
  // Tab gọn tối đa 3 mục: 'theory' | 'practice' | 'games'
  const [studyView, setStudyView] = useState('practice');
  const [activeGameId, setActiveGameId] = useState(null);
  const [twoPageTheory, setTwoPageTheory] = useState(false);

  const [goalPopoverOpen, setGoalPopoverOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const goalRef = useRef(null);

  // State câu hỏi tập trung
  const [qIndex, setQIndex] = useState(0);
  const [numInput, setNumInput] = useState('');
  const [mcqInput, setMcqInput] = useState('');
  const [spotStage, setSpotStage] = useState('spot');
  const [spotWrongSeg, setSpotWrongSeg] = useState(null);
  const [answerStatus, setAnswerStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const [starNote, setStarNote] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [cleanStreakNoHint, setCleanStreakNoHint] = useState(0);
  const [levelUpOffer, setLevelUpOffer] = useState(null);
  const [advancedFilter, setAdvancedFilter] = useState('both');
  const [reviewCompleted, setReviewCompleted] = useState(false);
  const [sessionSeed, setSessionSeed] = useState(0);
  const [autoGeneratedQuestion, setAutoGeneratedQuestion] = useState(null);

  useEffect(() => {
    const closeOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (goalRef.current && !goalRef.current.contains(e.target)) setGoalPopoverOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  const allSpreads = useMemo(() => {
    const out = [];
    (tracks || []).forEach((tr) => {
      (tr.pages || []).forEach((p) => out.push({ track: tr, page: p }));
    });
    return out;
  }, [tracks]);

  const safeIdx = Math.max(0, Math.min(currentSpreadIndex, allSpreads.length - 1));
  const currentEntry = allSpreads[safeIdx] || allSpreads[0];
  const currentTrack = currentEntry?.track;
  const currentPage = currentEntry?.page;

  const { activeDeck, pageFallbackNote } = useMemo(() => {
    if (mode === 'quick-review') {
      return {
        activeDeck: getQuickReviewQuestions(progress.errorBook, allQuestions, 5),
        pageFallbackNote: '',
      };
    }

    const seenSet = new Set([
      ...(progress.seenQuestionIds || []),
      ...(progress.solvedQuestionIds || []),
    ]);

    if (mode === 'advanced') {
      const levels = advancedFilter === '3' ? [3] : advancedFilter === '4' ? [4] : [3, 4];
      const unseen = shuffleArray(
        allQuestions.filter((q) => levels.includes(q.level) && !seenSet.has(q.id))
      );
      return {
        activeDeck: unseen,
        pageFallbackNote: '',
      };
    }

    const pageId = currentPage?.id;
    const byPageLevel = pageId
      ? allQuestions.filter(
          (q) =>
            q.trackId === currentTrack?.id &&
            q.level === selectedLevel &&
            Array.isArray(q.pageIds) &&
            q.pageIds.includes(pageId)
        )
      : [];
    const unseenByPageLevel = byPageLevel.filter((q) => !seenSet.has(q.id));
    if (unseenByPageLevel.length > 0) {
      return { activeDeck: unseenByPageLevel, pageFallbackNote: '' };
    }

    // Hết câu tĩnh chưa làm ở trang này -> ưu tiên tự sinh câu mới đúng chủ đề trang & bậc
    const note =
      pageId && byPageLevel.length === 0
        ? `Trang ${currentPage.pageLeft}–${currentPage.pageRight} không có câu tĩnh Bậc ${selectedLevel} — hệ thống tự sinh bài Bậc ${selectedLevel} sát chủ đề trang này.`
        : '';

    return {
      activeDeck: [],
      pageFallbackNote: note,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, currentTrack?.id, currentPage?.id, selectedLevel, advancedFilter, sessionSeed, allQuestions.length]);

  const errorSummary = useMemo(
    () => getErrorBookSummary(progress.errorBook, allQuestions),
    [progress.errorBook, allQuestions]
  );

  const requestFreshAutoQuestion = (excludePrompt = '') => {
    if (!onGenerateNextQuestion) return null;
    if (mode === 'advanced') {
      const levels = advancedFilter === '3' ? [3] : advancedFilter === '4' ? [4] : [3, 4];
      return onGenerateNextQuestion({
        trackId: null,
        level: levels,
        bagKey: `advanced:${advancedFilter}`,
        excludePrompt,
      });
    }
    const pageId = currentPage?.id;
    const pageTpls = pageId ? PAGE_TEMPLATE_MAP[pageId] || null : null;
    return onGenerateNextQuestion({
      trackId: currentTrack?.id || 'track-1',
      level: selectedLevel,
      templateIds: pageTpls,
      bagKey: `${pageId || currentTrack?.id || 'track-1'}:lv${selectedLevel}`,
      excludePrompt,
    });
  };

  const pathQuestDeck = useMemo(() => {
    const base = selectQuestionsForMode(allQuestions, {
      trackId: currentTrack?.id,
      kindFilter: ['numpad', 'mcq'],
      level: [selectedLevel, Math.min(4, selectedLevel + 1)],
    });
    const extra = allQuestions.filter((q) => q.kind !== 'spot-mistake' && !base.includes(q));
    return shuffleArray([...base, ...extra]).slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.id, selectedLevel, sessionSeed, allQuestions.length]);

  const spotMistakeDeck = useMemo(() => {
    const inTrack = allQuestions.filter(
      (q) => q.kind === 'spot-mistake' && q.trackId === currentTrack?.id
    );
    const others = allQuestions.filter(
      (q) => q.kind === 'spot-mistake' && q.trackId !== currentTrack?.id
    );
    return [...inTrack, ...shuffleArray(others)].slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.id, sessionSeed, allQuestions.length]);

  useEffect(() => {
    setQIndex(0);
    setReviewCompleted(false);
    setStudyView('practice');
    setActiveGameId(null);
    setLevelUpOffer(null);
    setCleanStreakNoHint(0);
    onClearInjectedQuestion?.();
    if (mode !== 'quick-review' && activeDeck.length === 0) {
      const fresh = requestFreshAutoQuestion('');
      setAutoGeneratedQuestion(fresh);
    } else {
      setAutoGeneratedQuestion(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, currentTrack?.id, currentPage?.id, selectedLevel, advancedFilter]);

  // Nếu có câu sinh mới từ Trợ giảng, tự chuyển về Luyện tập để hiển thị ngay
  useEffect(() => {
    if (injectedQuestion) {
      setStudyView('practice');
      setActiveGameId(null);
    }
  }, [injectedQuestion]);

  const deckQuestion =
    autoGeneratedQuestion || activeDeck[qIndex] || null;
  const currentQuestion = injectedQuestion || deckQuestion;

  useEffect(() => {
    setNumInput('');
    setMcqInput('');
    setSpotStage('spot');
    setSpotWrongSeg(null);
    setAnswerStatus('idle');
    setFeedback('');
    setStarNote('');
    if (!activeGameId) {
      onActiveQuestionChange?.(currentQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.id, qIndex, activeGameId]);

  const goal = resolveGoalTarget(progress);
  const goalPct = Math.min(100, Math.round((progress.stars / Math.max(1, goal.cost)) * 100));

  const headerTitle =
    mode === 'quick-review'
      ? 'Ôn nhanh 3 phút (Sổ lỗi sai)'
      : mode === 'advanced'
        ? 'Thử thách nâng cao (Bậc 3 & 4)'
        : `${currentTrack?.shortTitle || 'Toán 2'} · Tr.${currentPage?.pageLeft}–${currentPage?.pageRight}`;

  const headerProgressPct =
    mode === 'quick-review'
      ? activeDeck.length > 0
        ? Math.round(((qIndex + (answerStatus === 'correct' ? 1 : 0)) / activeDeck.length) * 100)
        : 100
      : Math.round(((safeIdx + 1) / Math.max(1, allSpreads.length)) * 100);

  const finishCorrectAnswer = (q) => {
    playCorrect();
    setAnswerStatus('correct');
    const award = onAnswerEvaluated(q, true, {
      isErrorReview: mode === 'quick-review',
      usedAllHints: hintLevel >= 3,
    });
    setStarNote(award?.note || '');
    setFeedback(q.explanation);

    if (mode === 'study' && currentPage) {
      onMarkPageComplete(currentPage.id);
    }

    if (hintLevel === 0 && mode === 'study' && selectedLevel < 4) {
      const nextStreak = cleanStreakNoHint + 1;
      setCleanStreakNoHint(nextStreak);
      if (nextStreak >= 3) setLevelUpOffer(selectedLevel + 1);
    } else if (hintLevel > 0) {
      setCleanStreakNoHint(0);
    }
  };

  const handleCheckAnswer = () => {
    if (!currentQuestion || answerStatus === 'correct') return;

    if (currentQuestion.kind === 'numpad') {
      if (!numInput.trim()) return;
      if (numInput.trim() === String(currentQuestion.answer).trim()) {
        finishCorrectAnswer(currentQuestion);
      } else {
        playTryAgain();
        setAnswerStatus('wrong');
        setShakeKey((k) => k + 1);
        setCleanStreakNoHint(0);
        onAnswerEvaluated(currentQuestion, false, { isErrorReview: mode === 'quick-review' });
        setFeedback(`Chưa chuẩn một xíu thôi! ${settings.childName} thử lại hoặc bấm Gợi ý nhé.`);
      }
      return;
    }

    if (currentQuestion.kind === 'mcq') {
      if (!mcqInput.trim()) return;
      if (mcqInput.trim() === String(currentQuestion.answer).trim()) {
        finishCorrectAnswer(currentQuestion);
      } else {
        playTryAgain();
        setAnswerStatus('wrong');
        setShakeKey((k) => k + 1);
        setCleanStreakNoHint(0);
        onAnswerEvaluated(currentQuestion, false, { isErrorReview: mode === 'quick-review' });
        setFeedback(`Gần đúng rồi! ${settings.childName} nhìn kỹ lại rồi chọn nhé.`);
      }
    }
  };

  const handleNextQuestion = () => {
    playTap();
    const prevPrompt = currentQuestion?.prompt || '';
    if (injectedQuestion) {
      onClearInjectedQuestion?.();
      if (autoGeneratedQuestion || qIndex >= activeDeck.length) {
        const fresh = requestFreshAutoQuestion(prevPrompt);
        setAutoGeneratedQuestion(fresh);
      }
      return;
    }
    if (mode === 'quick-review') {
      if (qIndex + 1 >= activeDeck.length) {
        playCelebration();
        setReviewCompleted(true);
      } else {
        setQIndex((i) => i + 1);
      }
      return;
    }
    if (!autoGeneratedQuestion && qIndex + 1 < activeDeck.length) {
      setQIndex((i) => i + 1);
    } else {
      // Hết câu tĩnh chưa làm -> tự nối sang đề tự sinh từ Shuffle Bag
      const fresh = requestFreshAutoQuestion(prevPrompt);
      setAutoGeneratedQuestion(fresh);
    }
  };

  const renderTheoryCard = () => (
    <article className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 sm:p-6 space-y-4 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            Trang {currentPage?.pageLeft} · Tóm tắt kiến thức
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-main)] mt-1.5 leading-snug">
            {currentPage?.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            speakVietnamese(`${currentPage?.title}. ${currentPage?.summary}`);
          }}
          className="touch-target rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--primary-ink)] flex items-center justify-center shrink-0"
          title="Đọc phần kiến thức"
          aria-label="Đọc phần kiến thức"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </div>

      <p className="text-sm sm:text-[15px] text-[var(--text-main)] leading-relaxed bg-[var(--bg-paper)] rounded-2xl p-3.5 border border-[var(--border-soft)]">
        {currentPage?.summary}
      </p>

      {currentPage?.visual && (
        <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 flex justify-center">
          <MathVisual visual={currentPage.visual} />
        </div>
      )}

      <ul className="space-y-2">
        {(currentPage?.keyPoints || []).map((pt, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-[var(--text-main)] leading-relaxed">
            <span className="w-5 h-5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
              {i + 1}
            </span>
            <span>{pt}</span>
          </li>
        ))}
      </ul>

      {currentPage?.memoryTip && (
        <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 p-3.5 text-xs sm:text-sm text-[var(--accent-ink)] leading-relaxed">
          <strong>Mẹo nhớ nhanh:</strong> {currentPage.memoryTip}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-2 mt-auto">
        <button
          type="button"
          disabled={safeIdx <= 0}
          onClick={() => {
            playTap();
            onChangeSpread(safeIdx - 1);
          }}
          className="touch-target px-3.5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] disabled:opacity-35 text-xs sm:text-sm font-bold flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" /> Trang trước
        </button>
        <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
          Trang {currentPage?.pageLeft}–{currentPage?.pageRight} / {allSpreads.length * 2}
        </span>
        <button
          type="button"
          disabled={safeIdx >= allSpreads.length - 1}
          onClick={() => {
            playTap();
            onChangeSpread(safeIdx + 1);
          }}
          className="touch-target px-3.5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] disabled:opacity-35 text-xs sm:text-sm font-bold flex items-center gap-1"
        >
          Trang sau <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );

  const renderPracticeCard = (inTwoPage = false) => {
    if (mode === 'quick-review' && (activeDeck.length === 0 || reviewCompleted)) {
      const hasUpcoming = errorSummary.dueCount === 0 && errorSummary.totalCount > 0;
      return (
        <div className="max-w-lg mx-auto my-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-6 sm:p-7 text-center space-y-4 animate-gentle-pop">
          <div className="flex justify-center">
            <MascotSVG
              type={settings.mascot}
              mood="happy"
              accessory={progress.equippedAccessory}
              size={96}
            />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--success-soft)] text-[var(--success)] text-xs font-extrabold">
            <CheckCircle2 className="w-4 h-4" />
            {hasUpcoming
              ? `Chưa đến lịch ôn · ${errorSummary.totalCount} câu chờ ngày ôn tiếp`
              : 'Sổ lỗi sạch bong!'}
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
            {reviewCompleted
              ? `Hoàn thành phiên Ôn nhanh 3 phút rồi ${settings.childName} ơi!`
              : hasUpcoming
                ? `Hôm nay chưa có câu nào đến lịch ôn lại!`
                : 'Chưa có lỗi sai nào cần sửa cả!'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {reviewCompleted
              ? 'Những câu vừa sửa đã được đẩy lên lịch nhắc 1 → 3 → 7 ngày (hoặc tốt nghiệp khỏi sổ lỗi) để nhớ thật chắc!'
              : hasUpcoming
                ? `Sổ lỗi đang giữ ${errorSummary.totalCount} câu theo chu kỳ 1 → 3 → 7 ngày. Lịch ôn kế tiếp vào ngày ${errorSummary.nextDueDate}.`
                : `${settings.childName} đang làm bài rất chắc chắn. Thử sức ở mục Thử thách & Thi thử nhé!`}
          </p>

          {hasUpcoming && errorSummary.upcomingEntries.length > 0 && (
            <div className="text-left rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 space-y-1.5 max-h-40 overflow-y-auto">
              <div className="text-[11px] font-extrabold text-[var(--text-muted)] uppercase">
                Lịch ôn sắp tới
              </div>
              {errorSummary.upcomingEntries.slice(0, 5).map((entry) => (
                <div
                  key={entry.questionId}
                  className="flex items-center justify-between gap-2 text-xs text-[var(--text-main)]"
                >
                  <span className="truncate font-semibold">
                    {entry.questionSnapshot?.prompt || entry.topic}
                  </span>
                  <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)] tabular-nums">
                    Hộp {entry.box}/3 · {entry.dueDate}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              playTap();
              onBackHome();
            }}
            className="touch-target px-6 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm"
          >
            Về Trang chủ
          </button>
        </div>
      );
    }

    if (!currentQuestion) return null;
    const lvMeta = LEVEL_META[currentQuestion.level] || LEVEL_META[2];
    const canCheck =
      currentQuestion.kind === 'numpad'
        ? numInput.trim().length > 0
        : currentQuestion.kind === 'mcq'
          ? mcqInput.trim().length > 0
          : answerStatus === 'correct';
    const useTwoColLandscape = !inTwoPage && currentQuestion.kind === 'numpad';

    const actionButtons = (
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            playTap();
            onOpenHelper();
          }}
          className="touch-target rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] hover:border-[var(--primary)] text-[var(--text-main)] font-bold text-sm flex items-center justify-center gap-1.5 transition"
        >
          <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
          Gợi ý
        </button>

        {answerStatus === 'correct' ? (
          <button
            type="button"
            onClick={handleNextQuestion}
            className="touch-target rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold text-sm flex items-center justify-center gap-1.5 transition"
          >
            <span>Tiếp tục</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : currentQuestion.kind === 'spot-mistake' ? (
          <button
            type="button"
            disabled
            className="touch-target rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-muted)] font-bold text-sm"
          >
            Chạm ô sai ở trên
          </button>
        ) : (
          <button
            type="button"
            disabled={!canCheck}
            onClick={handleCheckAnswer}
            className="touch-target rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-45 text-white font-bold text-sm flex items-center justify-center gap-1.5 transition"
          >
            <Check className="w-4 h-4" />
            Kiểm tra
          </button>
        )}
      </div>
    );

    return (
      <div className={`w-full mx-auto space-y-3 ${useTwoColLandscape ? 'max-w-4xl' : 'max-w-2xl'}`}>
        {pageFallbackNote && !injectedQuestion && mode === 'study' && (
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)]">
            {pageFallbackNote}
          </div>
        )}

        {levelUpOffer && (
          <div className="rounded-2xl bg-[var(--warning-bg)] border border-[var(--warning-border)] p-3 flex flex-wrap items-center justify-between gap-2 animate-gentle-pop">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--warning-ink)]">
              <Sparkles className="w-4 h-4 text-[var(--warning)] shrink-0" />
              <span>
                {settings.childName} đúng 3 câu liên tiếp không cần gợi ý! Lên{' '}
                <strong>{LEVEL_META[levelUpOffer].shortName}</strong> để nhận{' '}
                <strong>+{LEVEL_META[levelUpOffer].stars} ⭐</strong> mỗi câu nhé!
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playTap();
                onSelectLevel(levelUpOffer);
                setLevelUpOffer(null);
                setCleanStreakNoHint(0);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-[var(--primary)] text-white text-xs font-extrabold shrink-0"
            >
              Lên {LEVEL_META[levelUpOffer].shortName} ngay
            </button>
          </div>
        )}

        <div
          key={`${currentQuestion.id}-${shakeKey}`}
          className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 sm:p-5 ${
            useTwoColLandscape
              ? 'grid grid-cols-1 min-[960px]:grid-cols-[1.12fr_0.88fr] gap-4 items-start'
              : 'space-y-4'
          } ${answerStatus === 'wrong' ? 'animate-gentle-shake' : ''}`}
          style={{ boxShadow: 'var(--book-shadow)' }}
        >
          {/* Cột đề bài + Hình SVG + Phản hồi */}
          <div className="space-y-3.5 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                    {lvMeta.shortName} · {lvMeta.name} (+{mode === 'quick-review' ? 3 : lvMeta.stars} ⭐)
                  </span>
                  {currentQuestion.source === 'generated' && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                      Đề sinh mới
                    </span>
                  )}
                  {currentQuestion.source === 'ai' && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                      Gói AI
                    </span>
                  )}
                  {currentQuestion.source === 'imported' && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                      Đề tự nhập
                    </span>
                  )}
                  {mode === 'quick-review' && currentQuestion._errorMeta && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                      Hộp ôn {currentQuestion._errorMeta.box}/3
                    </span>
                  )}
                </div>
                <h2 className="text-base sm:text-xl font-extrabold text-[var(--text-main)] leading-snug">
                  {currentQuestion.prompt}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  playTap();
                  speakVietnamese(currentQuestion.speechText || currentQuestion.prompt);
                }}
                className="touch-target rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--primary-ink)] hover:border-[var(--primary)] flex items-center justify-center shrink-0"
                title="Bấm để nghe đọc đề"
                aria-label="Đọc đề bài"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {currentQuestion.visual && (
              <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 flex justify-center">
                <MathVisual visual={currentQuestion.visual} compact />
              </div>
            )}

            {currentQuestion.kind === 'mcq' && (
              <div className="grid grid-cols-2 gap-3">
                {(currentQuestion.options || []).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={answerStatus === 'correct'}
                    onClick={() => {
                      playTap();
                      setMcqInput(opt);
                      if (answerStatus === 'wrong') setAnswerStatus('idle');
                    }}
                    className={`touch-target px-4 py-3.5 rounded-2xl border-2 text-base font-extrabold transition ${
                      answerStatus === 'correct' && opt === currentQuestion.answer
                        ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--text-main)]'
                        : mcqInput === opt
                          ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)]'
                          : 'bg-[var(--bg-paper)] border-[var(--border-soft)] hover:border-[var(--primary)] text-[var(--text-main)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {currentQuestion.kind === 'spot-mistake' && currentQuestion.mistake && (
              <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 space-y-3 paper-grid">
                <p className="text-xs font-bold text-[var(--text-muted)] uppercase">
                  {currentQuestion.mistake.context} —{' '}
                  {spotStage === 'spot' ? 'Chạm vào ô bị sai' : 'Chọn cách sửa chuẩn'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {currentQuestion.mistake.segments.map((seg, sIdx) => {
                    const isErr = sIdx === currentQuestion.mistake.errorIndex;
                    const fixed = answerStatus === 'correct' && isErr;
                    const spotted = spotStage === 'fix' && isErr;
                    return (
                      <button
                        key={sIdx}
                        type="button"
                        disabled={spotStage !== 'spot'}
                        onClick={() => {
                          if (isErr) {
                            playCorrect();
                            setSpotStage('fix');
                            setSpotWrongSeg(null);
                            setFeedback('Tìm đúng chỗ sai rồi! Chọn đáp án sửa bên dưới nhé.');
                          } else {
                            playTryAgain();
                            setSpotWrongSeg(sIdx);
                            setFeedback(`Chỗ "${seg}" đúng rồi, soi lại chỗ khác nhé!`);
                          }
                        }}
                        className={`touch-target px-3.5 py-2 rounded-xl border-2 text-base font-extrabold transition ${
                          fixed
                            ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success)]'
                            : spotted
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-ink)] line-through'
                              : spotWrongSeg === sIdx
                                ? 'bg-[var(--warning-bg)] border-[var(--warning-border)] animate-gentle-shake'
                                : 'bg-[var(--bg-surface)] border-[var(--border-soft)] hover:border-[var(--primary)] text-[var(--text-main)]'
                        }`}
                      >
                        {fixed ? currentQuestion.mistake.correctFix : seg}
                      </button>
                    );
                  })}
                </div>
                {spotStage === 'fix' && answerStatus !== 'correct' && (
                  <div className="grid grid-cols-3 gap-2 pt-1 animate-gentle-pop">
                    {currentQuestion.mistake.correctionOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          if (opt === currentQuestion.mistake.correctFix) {
                            finishCorrectAnswer(currentQuestion);
                          } else {
                            playTryAgain();
                            setAnswerStatus('wrong');
                            setShakeKey((k) => k + 1);
                            onAnswerEvaluated(currentQuestion, false, {
                              isErrorReview: mode === 'quick-review',
                            });
                            setFeedback('Cách sửa này chưa khớp, thử chọn lại nhé!');
                          }
                        }}
                        className="touch-target px-3 py-2.5 rounded-xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)] hover:border-[var(--primary)] font-extrabold text-sm text-[var(--text-main)]"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-2xl p-3 text-sm border animate-gentle-pop ${
                  answerStatus === 'correct'
                    ? 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--text-main)]'
                    : 'bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--text-main)]'
                }`}
              >
                {starNote && (
                  <div className="font-extrabold text-[var(--primary-ink)] mb-0.5">{starNote}</div>
                )}
                <p className="leading-relaxed">{feedback}</p>
              </div>
            )}

            {!useTwoColLandscape && actionButtons}
          </div>

          {/* Cột nhập số NumPad + 2 nút hành động (nằm ngang trên iPad >= 960px) */}
          {useTwoColLandscape && (
            <div className="space-y-3">
              <NumPad
                compact
                value={numInput}
                unit={currentQuestion.unit}
                disabled={answerStatus === 'correct'}
                status={answerStatus}
                onChange={(v) => {
                  setNumInput(v);
                  if (answerStatus === 'wrong') setAnswerStatus('idle');
                }}
                onSubmit={handleCheckAnswer}
              />
              {actionButtons}
            </div>
          )}

          {!useTwoColLandscape && currentQuestion.kind === 'numpad' && (
            <NumPad
              compact={inTwoPage}
              value={numInput}
              unit={currentQuestion.unit}
              disabled={answerStatus === 'correct'}
              status={answerStatus}
              onChange={(v) => {
                setNumInput(v);
                if (answerStatus === 'wrong') setAnswerStatus('idle');
              }}
              onSubmit={handleCheckAnswer}
            />
          )}
        </div>
      </div>
    );
  };

  const renderGamesArea = () => {
    if (!activeGameId) {
      return (
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-slide">
          {SIX_GAMES_META.map((g) => {
            const Icon = g.icon;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  playTap();
                  setActiveGameId(g.id);
                }}
                className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] hover:border-[var(--primary)] p-5 text-left flex flex-col justify-between gap-4 transition active:scale-[0.98]"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-ink)] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-paper)] text-[var(--text-secondary)] border border-[var(--border-soft)]">
                      {g.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[var(--text-main)]">{g.name}</h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {g.desc}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[var(--primary-ink)]">Chơi ngay →</span>
              </button>
            );
          })}
        </div>
      );
    }

    const commonGameProps = {
      settings,
      equippedAccessory: progress.equippedAccessory,
      onQuestionChange: onActiveQuestionChange,
      onOpenHint: onOpenHelper,
      onAnswerEvaluated: (q, ok) =>
        onAnswerEvaluated(q, ok, { isErrorReview: false, usedAllHints: hintLevel >= 3 }),
      onFinishSession: () => setActiveGameId(null),
    };

    return (
      <div className="space-y-3">
        <div className="max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => {
              playTap();
              setActiveGameId(null);
            }}
            className="text-xs font-extrabold text-[var(--primary-ink)] hover:underline inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Đổi sang trò chơi Toán khác (6 trò)
          </button>
        </div>

        {activeGameId === 'path-quest' && (
          <PathQuestGame key={`pq-${sessionSeed}`} questions={pathQuestDeck} {...commonGameProps} />
        )}
        {activeGameId === 'spot-mistake' && (
          <SpotMistakeGame key={`sm-${sessionSeed}`} questions={spotMistakeDeck} {...commonGameProps} />
        )}
        {activeGameId === 'column-math' && (
          <ColumnMathGame key={`cm-${selectedLevel}-${sessionSeed}`} selectedLevel={selectedLevel} {...commonGameProps} />
        )}
        {activeGameId === 'interactive-clock' && (
          <InteractiveClockGame key={`ic-${sessionSeed}`} {...commonGameProps} />
        )}
        {activeGameId === 'visual-model' && (
          <VisualModelGame key={`vm-${sessionSeed}`} {...commonGameProps} />
        )}
        {activeGameId === 'shop-match' && (
          <ShopAndMatchGame key={`sh-${sessionSeed}`} {...commonGameProps} />
        )}
      </div>
    );
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-paper)] text-[var(--text-main)] overflow-hidden">
      {/* THANH TRÊN CÙNG RÚT GỌN ĐÚNG 4 THÀNH PHẦN */}
      <header className="safe-top safe-x shrink-0 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/95 backdrop-blur-xs z-30">
        <div className="max-w-6xl mx-auto h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              playTap();
              onBackHome();
            }}
            className="touch-target px-3 rounded-xl hover:bg-[var(--bg-paper)] text-sm font-extrabold text-[var(--text-main)] flex items-center gap-1.5 shrink-0 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </button>

          <div className="flex-1 max-w-md min-w-0 flex flex-col gap-1">
            <div className="text-xs sm:text-sm font-extrabold text-[var(--text-main)] truncate text-center">
              {headerTitle}
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                style={{ width: `${headerProgressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div ref={goalRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setGoalPopoverOpen((v) => !v);
                  setMenuOpen(false);
                }}
                className="touch-target px-3 rounded-xl bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[var(--warning-ink)] font-extrabold text-sm flex items-center gap-1.5 tabular-nums"
                title="Chạm xem nhanh Hũ Sao Mục Tiêu"
              >
                <Star className="w-4 h-4 text-[var(--warning)] fill-[var(--warning)]" />
                <span>{progress.stars}</span>
              </button>

              {goalPopoverOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-64 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] shadow-xl p-4 space-y-2.5 z-50 animate-gentle-pop">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--primary-ink)]">
                    <Target className="w-4 h-4" />
                    Hũ Sao Mục Tiêu
                  </div>
                  <div className="text-sm font-bold text-[var(--text-main)]">{goal.title}</div>
                  <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${goalPct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>
                      {progress.stars} / {goal.cost} ⭐
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setGoalPopoverOpen(false);
                        onOpenRewards();
                      }}
                      className="font-bold text-[var(--primary-ink)] underline"
                    >
                      Mở cửa hàng
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setMenuOpen((v) => !v);
                  setGoalPopoverOpen(false);
                }}
                className="touch-target rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--text-main)] flex items-center justify-center"
                aria-label="Mở menu tùy chọn"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-64 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] shadow-xl p-2 space-y-1 z-50 animate-gentle-pop">
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className="w-full min-h-[44px] px-3 rounded-xl hover:bg-[var(--bg-paper)] flex items-center justify-between text-sm font-bold text-[var(--text-main)]"
                  >
                    <span className="flex items-center gap-2.5">
                      {settings.soundEnabled ? (
                        <Volume2 className="w-4 h-4 text-[var(--primary)]" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-[var(--text-muted)]" />
                      )}
                      Âm thanh
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {settings.soundEnabled ? 'Bật' : 'Tắt'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSpeech}
                    className="w-full min-h-[44px] px-3 rounded-xl hover:bg-[var(--bg-paper)] flex items-center justify-between text-sm font-bold text-[var(--text-main)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Headphones className="w-4 h-4 text-[var(--primary)]" />
                      Đọc đề khi bấm loa
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {settings.speechEnabled ? 'Bật' : 'Tắt'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onToggleWarmSepia();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl hover:bg-[var(--bg-paper)] flex items-center justify-between text-sm font-bold text-[var(--text-main)]"
                  >
                    <span className="flex items-center gap-2.5">
                      {settings.warmSepia ? (
                        <Sun className="w-4 h-4 text-[var(--warning)]" />
                      ) : (
                        <Moon className="w-4 h-4 text-[var(--primary)]" />
                      )}
                      Đêm Sepia
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {settings.warmSepia ? 'Đang bật' : 'Tắt'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setMenuOpen(false);
                      onOpenScratchpad();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl hover:bg-[var(--bg-paper)] flex items-center justify-between text-sm font-bold text-[var(--text-main)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <PencilLine className="w-4 h-4 text-[var(--accent)]" />
                      Bảng nháp ô ly
                    </span>
                    <span className="text-xs font-bold text-[var(--primary-ink)]">Mở</span>
                  </button>

                  <div className="border-t border-[var(--border-soft)] my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setMenuOpen(false);
                      onOpenParent();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl hover:bg-[var(--bg-paper)] flex items-center gap-2.5 text-sm font-bold text-[var(--text-main)]"
                  >
                    <Lock className="w-4 h-4 text-[var(--accent)]" />
                    Góc phụ huynh
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* VÙNG TRUNG TÂM TẬP TRUNG (~85% KHÔNG GIAN MÀN HÌNH) */}
      <main className="flex-1 soft-scroll safe-x py-3 sm:py-4">
        <div className="max-w-5xl mx-auto space-y-3">
          {mode === 'study' && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex bg-[var(--bg-surface)] p-1 rounded-2xl border border-[var(--border-soft)]">
                {[
                  { id: 'theory', label: 'Lý thuyết', icon: BookOpen },
                  { id: 'practice', label: 'Luyện tập', icon: FileText },
                  { id: 'games', label: '6 Trò chơi Toán', icon: Gamepad2 },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = studyView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setStudyView(tab.id);
                        if (tab.id !== 'games') setActiveGameId(null);
                      }}
                      className={`min-h-[40px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition ${
                        active
                          ? 'bg-[var(--primary)] text-white shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-paper)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {studyView === 'theory' && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setTwoPageTheory((v) => !v);
                  }}
                  className="hidden lg:inline-flex min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] text-xs font-bold text-[var(--text-secondary)] items-center gap-1.5"
                >
                  <Columns2 className="w-4 h-4" />
                  {twoPageTheory ? 'Về 1 trang rộng' : 'Xem 2 trang song song'}
                </button>
              )}
            </div>
          )}

          {mode === 'advanced' && (
            <div className="flex justify-center">
              <div className="inline-flex bg-[var(--bg-surface)] p-1 rounded-2xl border border-[var(--border-soft)]">
                {[
                  { id: 'both', label: 'Bậc 3 & Bậc 4' },
                  { id: '3', label: 'Bậc 3 · Chinh phục (+3 ⭐)' },
                  { id: '4', label: 'Bậc 4 · Thám tử (+5 ⭐)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setAdvancedFilter(opt.id);
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold transition ${
                      advancedFilter === opt.id
                        ? 'bg-[var(--primary)] text-white'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'study' && studyView === 'theory' ? (
            twoPageTheory ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {renderTheoryCard()}
                {renderPracticeCard(true)}
              </div>
            ) : (
              <div className="max-w-2xl mx-auto">{renderTheoryCard()}</div>
            )
          ) : mode === 'study' && studyView === 'games' ? (
            renderGamesArea()
          ) : (
            renderPracticeCard(false)
          )}
        </div>
      </main>

      {/* MÉP DƯỚI MẢNH: Mục lục (trái) · Nháp ô ly (giữa) · Trợ giảng (phải) */}
      <footer className="safe-bottom safe-x shrink-0 border-t border-[var(--border-soft)] bg-[var(--bg-surface)]/90">
        <div className="max-w-5xl mx-auto h-13 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              onOpenToc();
            }}
            className="touch-target px-3.5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] hover:border-[var(--primary)] text-xs sm:text-sm font-bold text-[var(--text-main)] flex items-center gap-1.5 transition"
          >
            <BookOpen className="w-4 h-4 text-[var(--primary)]" />
            <span>Mục lục &amp; Tìm trang</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap();
              onOpenScratchpad();
            }}
            className="touch-target px-3.5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] hover:border-[var(--accent)] text-xs sm:text-sm font-bold text-[var(--text-main)] flex items-center gap-1.5 transition"
          >
            <PencilLine className="w-4 h-4 text-[var(--accent)]" />
            <span>Nháp ô ly</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap();
              onOpenHelper();
            }}
            className="touch-target px-3.5 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)] hover:brightness-95 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
          >
            <Lightbulb className="w-4 h-4" />
            <span>Trợ giảng</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
