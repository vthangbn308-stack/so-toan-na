import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import mathPack from './data/math_g2_kntt_pack.json';
import examsPack from './data/exams_g2_kntt.json';

import HomeHub from './components/layout/HomeHub.jsx';
import StudyWorkspace from './components/layout/StudyWorkspace.jsx';
import TocDrawer from './components/layout/TocDrawer.jsx';
import HelperDrawer from './components/layout/HelperDrawer.jsx';
import EyeRestModal from './components/layout/EyeRestModal.jsx';
import ScratchpadDrawer from './components/games/ScratchpadDrawer.jsx';
import RewardsCenter from './components/rewards/RewardsCenter.jsx';
import ParentCorner from './components/parent/ParentCorner.jsx';
import ChallengeHub from './components/exam/ChallengeHub.jsx';
import ExamRoom from './components/exam/ExamRoom.jsx';
import ExamPrintView from './components/exam/ExamPrintView.jsx';

import {
  appendWeeklyLog,
  clearActiveExamSession,
  evaluatePassportStamps,
  factoryResetAllData,
  loadActiveExamSession,
  loadCustomExams,
  loadCustomPacks,
  loadInitialProgress,
  loadInitialSettings,
  requestPersistentStorage,
  resetPracticeProgress,
  saveActiveExamSession,
  saveCustomExams,
  saveCustomPacks,
  saveProgress,
  saveSettings,
  updateStudyStreak,
} from './store/appStore.js';
import {
  addOrResetErrorEntry,
  advanceErrorEntry,
  isEntryDueToday,
  sanitizeErrorBook,
} from './engines/spacedRepetition.js';
import { calculateExamStarAward, calculateStarAward } from './engines/starEconomy.js';
import { generateMathProblem } from './engines/problemGenerator.js';
import { generateDynamicExam } from './engines/examGenerator.js';
import { playTap, setSoundEnabled } from './engines/soundEngine.js';
import { setSpeechEnabled } from './engines/speechEngine.js';

const THEME_BAR_COLOR = {
  'cream-sage': '#6B9A84',
  'milk-sky': '#5B8FB9',
  'paper-rose': '#C97B73',
  'warm-sepia': '#2A2520',
};

export default function App() {
  const [settings, setSettings] = useState(() => loadInitialSettings());
  const [progress, setProgress] = useState(() => loadInitialProgress());
  const [customPacks, setCustomPacks] = useState([]);
  const [customExams, setCustomExams] = useState([]);

  // 4 màn hình gọn: 'home' | 'workspace' | 'challenge' | 'exam'
  const [screen, setScreen] = useState('home');
  const [workspaceMode, setWorkspaceMode] = useState('study'); // 'study' | 'quick-review' | 'advanced'

  // Phòng Thi Thử (Pha 3)
  const [activeExamSession, setActiveExamSession] = useState(() => loadActiveExamSession());
  const [currentExam, setCurrentExam] = useState(null);
  const [resumingExamSession, setResumingExamSession] = useState(null);
  const [printExam, setPrintExam] = useState(null);

  // Điều hướng trang & bậc độ khó hiện hành
  const [spreadIndex, setSpreadIndex] = useState(() => progress.lastSpreadIndex || 0);
  const [selectedLevel, setSelectedLevel] = useState(() => settings.defaultLevel || 2);

  // Các ngăn kéo ẩn mặc định: Mục lục (trái), Trợ giảng (phải), Bảng nháp ô ly (phải)
  const [tocOpen, setTocOpen] = useState(false);
  const [helperOpen, setHelperOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [injectedQuestion, setInjectedQuestion] = useState(null);
  const [hintLevel, setHintLevel] = useState(0);

  // Các modal hệ thống
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [parentModal, setParentModal] = useState({ open: false, tab: null });
  const [eyeRestOpen, setEyeRestOpen] = useState(false);

  const activeStudySecondsRef = useRef(0);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Khởi tạo lưu trữ bền vững & tải gói đề / đề thi tùy chỉnh từ IndexedDB
  useEffect(() => {
    requestPersistentStorage();
    loadCustomPacks().then((packs) => {
      if (Array.isArray(packs)) setCustomPacks(packs);
    });
    loadCustomExams().then((exams) => {
      if (Array.isArray(exams)) setCustomExams(exams);
    });
  }, []);

  useEffect(() => {
    const effectiveTheme = settings.warmSepia ? 'warm-sepia' : settings.theme || 'cream-sage';
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    document.title = settings.appName || 'Sổ Toán của Na';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_BAR_COLOR[effectiveTheme] || '#6B9A84');
    setSoundEnabled(settings.soundEnabled);
    setSpeechEnabled(settings.speechEnabled);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Đồng hồ nền nhắc nghỉ mắt nhẹ nhàng
  useEffect(() => {
    if (!settings.eyeRestMinutes || settings.eyeRestMinutes <= 0) return;
    const thresholdSec = settings.eyeRestMinutes * 60;
    const timer = setInterval(() => {
      if (
        document.hidden ||
        (screen !== 'workspace' && screen !== 'exam') ||
        eyeRestOpen ||
        parentModal.open
      ) {
        return;
      }
      activeStudySecondsRef.current += 10;
      if (activeStudySecondsRef.current >= thresholdSec) {
        setEyeRestOpen(true);
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [settings.eyeRestMinutes, screen, eyeRestOpen, parentModal.open]);

  // Gộp kho đề khởi tạo + các gói đề phụ huynh nhập JSON / tạo AI từ IndexedDB
  const tracks = mathPack.tracks || [];
  const curatedExams = examsPack.exams || [];

  const allQuestions = useMemo(() => {
    const builtin = tracks.flatMap((tr) => tr.questions || []);
    const custom = customPacks.flatMap((pk) => pk.questions || []);
    return [...custom, ...builtin];
  }, [tracks, customPacks]);

  // Tự dọn các ID mồ côi cũ trong localStorage không có questionSnapshot & điền bù snapshot
  useEffect(() => {
    setProgress((prev) => {
      const { nextErrorBook, changed } = sanitizeErrorBook(prev.errorBook, allQuestions);
      if (!changed) return prev;
      return { ...prev, errorBook: nextErrorBook };
    });
  }, [allQuestions]);

  const flatSpreads = useMemo(() => {
    const list = [];
    tracks.forEach((tr) => {
      (tr.pages || []).forEach((p) => list.push({ track: tr, page: p }));
    });
    return list;
  }, [tracks]);

  const safeSpread = Math.max(0, Math.min(spreadIndex, flatSpreads.length - 1));
  const currentTrack = flatSpreads[safeSpread]?.track || tracks[0];
  const currentPage = flatSpreads[safeSpread]?.page || tracks[0]?.pages?.[0];

  const handleUpdateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.defaultLevel) setSelectedLevel(patch.defaultLevel);
      return next;
    });
    if (patch.theme) {
      setProgress((prev) => {
        const list = prev.unlockedThemes || ['cream-sage'];
        if (list.includes(patch.theme)) return prev;
        return { ...prev, unlockedThemes: [...list, patch.theme] };
      });
    }
  }, []);

  const handleChangeSpread = useCallback(
    (nextIdx) => {
      const clamped = Math.max(0, Math.min(nextIdx, flatSpreads.length - 1));
      setSpreadIndex(clamped);
      const tr = flatSpreads[clamped]?.track;
      setProgress((prev) => ({
        ...prev,
        lastSpreadIndex: clamped,
        lastTrackId: tr?.id || prev.lastTrackId,
      }));
    },
    [flatSpreads]
  );

  const handleActiveQuestionChange = useCallback((q) => {
    setActiveQuestion(q);
    setHintLevel(0);
  }, []);

  const generateAndPersist = useCallback(
    ({ trackId = null, level = 2, templateIds = null, bagKey = null, excludePrompt = '' } = {}) => {
      const snap = progressRef.current;
      const fresh = generateMathProblem({
        trackId,
        level,
        templateIds,
        bagKey,
        excludePrompt,
        recentSignatures: snap.recentSignatures || [],
        shuffleBags: snap.shuffleBags || {},
      });
      if (fresh?._generatorMeta) {
        const { nextShuffleBags, nextRecentSignatures } = fresh._generatorMeta;
        setProgress((prev) => ({
          ...prev,
          shuffleBags: nextShuffleBags,
          recentSignatures: nextRecentSignatures,
        }));
      }
      return fresh;
    },
    []
  );

  const handleGenerateSimilar = useCallback(() => {
    const fresh = generateAndPersist({
      trackId: workspaceMode === 'advanced' ? null : currentTrack?.id || 'track-1',
      level: workspaceMode === 'advanced' ? [3, 4] : selectedLevel,
      bagKey:
        workspaceMode === 'advanced'
          ? 'advanced:both'
          : `${currentTrack?.id || 'track-1'}:lv${selectedLevel}`,
      excludePrompt: activeQuestion?.prompt || '',
    });
    if (fresh) {
      setInjectedQuestion(fresh);
      setHintLevel(0);
    }
  }, [generateAndPersist, workspaceMode, currentTrack?.id, selectedLevel, activeQuestion?.prompt]);

  const handleAnswerEvaluated = useCallback(
    (question, isCorrect, { isErrorReview = false, usedAllHints = false } = {}) => {
      if (!question) return { stars: 0, note: '' };

      const snapshot = progressRef.current;
      const isDueForReview = isErrorReview && isEntryDueToday(snapshot.errorBook?.[question.id]);
      const computedAward = isCorrect
        ? calculateStarAward({
            question,
            isErrorReview: isDueForReview,
            solvedQuestionIds: snapshot.solvedQuestionIds || [],
            repeatStarsToday: snapshot.repeatStarsToday,
            rewardedSignaturesToday: snapshot.rewardedSignaturesToday,
            usedAllHints,
          })
        : { stars: 0, note: '' };

      setProgress((prev) => {
        const base = updateStudyStreak(prev);
        const topic = question.topic || 'Toán Lớp 2';
        const prevTopic = base.topicStats?.[topic] || { correct: 0, wrong: 0 };
        const nextTopicStats = {
          ...base.topicStats,
          [topic]: {
            correct: prevTopic.correct + (isCorrect ? 1 : 0),
            wrong: prevTopic.wrong + (isCorrect ? 0 : 1),
          },
        };
        const nextWeeklyLog = appendWeeklyLog(base.weeklyLog, isCorrect);

        const isStaticQ = question.source !== 'generated' && question.id;
        const nextSeenIds =
          isStaticQ && !(base.seenQuestionIds || []).includes(question.id)
            ? [...(base.seenQuestionIds || []), question.id]
            : base.seenQuestionIds || [];

        if (!isCorrect) {
          return {
            ...base,
            seenQuestionIds: nextSeenIds,
            topicStats: nextTopicStats,
            weeklyLog: nextWeeklyLog,
            errorBook: addOrResetErrorEntry(base.errorBook, question),
          };
        }

        const dueNow = isErrorReview && isEntryDueToday(base.errorBook?.[question.id]);
        const award = calculateStarAward({
          question,
          isErrorReview: dueNow,
          solvedQuestionIds: base.solvedQuestionIds || [],
          repeatStarsToday: base.repeatStarsToday,
          rewardedSignaturesToday: base.rewardedSignaturesToday,
          usedAllHints,
        });

        let nextErrorBook = base.errorBook || {};
        let nextErrorCleared = base.errorBookClearedCount || 0;

        if (usedAllHints) {
          nextErrorBook = addOrResetErrorEntry(nextErrorBook, question);
        } else if (dueNow) {
          const adv = advanceErrorEntry(nextErrorBook, question.id);
          nextErrorBook = adv.nextErrorBook;
          const remainingDue = Object.values(nextErrorBook).filter((e) => isEntryDueToday(e)).length;
          if (adv.advanced && remainingDue === 0) {
            nextErrorCleared += 1;
          }
        }

        const isNewSolve = !(base.solvedQuestionIds || []).includes(question.id);
        const nextSolvedIds = isNewSolve
          ? [...(base.solvedQuestionIds || []), question.id]
          : base.solvedQuestionIds || [];

        const nextHard =
          (base.totalHardSolved || 0) + (isNewSolve && question.level >= 3 ? 1 : 0);
        const nextLv4 =
          (base.totalLevel4Solved || 0) + (isNewSolve && question.level === 4 ? 1 : 0);

        const next = {
          ...base,
          stars: base.stars + award.stars,
          totalStarsEarned: base.totalStarsEarned + award.stars,
          solvedQuestionIds: nextSolvedIds,
          seenQuestionIds: nextSeenIds,
          repeatStarsToday: award.nextRepeatStarsToday,
          rewardedSignaturesToday: award.nextRewardedSignaturesToday,
          topicStats: nextTopicStats,
          weeklyLog: nextWeeklyLog,
          errorBook: nextErrorBook,
          errorBookClearedCount: nextErrorCleared,
          totalHardSolved: nextHard,
          totalLevel4Solved: nextLv4,
        };

        return { ...next, unlockedStamps: evaluatePassportStamps(next) };
      });

      return computedAward;
    },
    []
  );

  /* ---- Xử lý Phòng Thi Thử (Pha 3) ---- */
  const handleSaveExamSession = useCallback((session) => {
    setActiveExamSession(session);
    saveActiveExamSession(session);
  }, []);

  const handleClearExamSession = useCallback(() => {
    setActiveExamSession(null);
    clearActiveExamSession();
  }, []);

  const handleCompleteExam = useCallback(
    ({ exam, elapsedSec, gradeResult, feedbackText }) => {
      const snap = progressRef.current;
      const computedAward = calculateExamStarAward({
        score: gradeResult.score,
        examId: exam.id,
        isCurated: Boolean(exam.isCurated),
        rewardedExamIds: snap.rewardedExamIds || [],
        examStarsToday: snap.examStarsToday,
        childName: settings.childName,
      });

      setProgress((prev) => {
        const base = updateStudyStreak(prev);
        const award = calculateExamStarAward({
          score: gradeResult.score,
          examId: exam.id,
          isCurated: Boolean(exam.isCurated),
          rewardedExamIds: base.rewardedExamIds || [],
          examStarsToday: base.examStarsToday,
          childName: settings.childName,
        });

        let nextErrorBook = base.errorBook || {};
        let nextTopicStats = { ...(base.topicStats || {}) };
        let nextWeeklyLog = base.weeklyLog || [];
        let nextRecentSigs = [...(base.recentSignatures || [])];

        (gradeResult.details || []).forEach((d) => {
          const isOk = d.status === 'correct';
          nextWeeklyLog = appendWeeklyLog(nextWeeklyLog, isOk);
          const topic = d.topic || 'Toán Lớp 2';
          const prevT = nextTopicStats[topic] || { correct: 0, wrong: 0 };
          nextTopicStats[topic] = {
            correct: prevT.correct + (isOk ? 1 : 0),
            wrong: prevT.wrong + (isOk ? 0 : 1),
          };
          if (!isOk && d.question) {
            nextErrorBook = addOrResetErrorEntry(nextErrorBook, d.question);
          }
          if (d.question?.signature && !nextRecentSigs.includes(d.question.signature)) {
            nextRecentSigs.push(d.question.signature);
          }
        });

        const record = {
          id: `exrec-${Date.now().toString(36)}`,
          examId: exam.id,
          term: exam.term,
          title: exam.title,
          isCurated: Boolean(exam.isCurated),
          submittedAt: new Date().toISOString(),
          elapsedSec,
          score: gradeResult.score,
          maxScore: 10,
          starsAwarded: award.stars,
          starNote: award.note,
          feedbackText,
          weakTopics: gradeResult.weakTopics || [],
          correctCount: gradeResult.correctCount,
          partialCount: gradeResult.partialCount,
          wrongCount: gradeResult.wrongCount,
          blankCount: gradeResult.blankCount,
          missedCarryOnQ5: gradeResult.missedCarryOnQ5,
          exam,
          details: gradeResult.details,
        };

        const nextHistory = [record, ...(base.examHistory || [])].slice(0, 30);

        const next = {
          ...base,
          stars: base.stars + award.stars,
          totalStarsEarned: base.totalStarsEarned + award.stars,
          errorBook: nextErrorBook,
          topicStats: nextTopicStats,
          weeklyLog: nextWeeklyLog,
          recentSignatures: nextRecentSigs.slice(-100),
          examHistory: nextHistory,
          rewardedExamIds: award.nextRewardedExamIds,
          examStarsToday: award.nextExamStarsToday,
        };

        return { ...next, unlockedStamps: evaluatePassportStamps(next) };
      });

      return computedAward;
    },
    [settings.childName]
  );

  const handleMarkPageComplete = useCallback((pageId) => {
    setProgress((prev) => {
      if ((prev.completedPages || []).includes(pageId)) return prev;
      return { ...prev, completedPages: [...(prev.completedPages || []), pageId] };
    });
  }, []);

  const handleAddCustomPack = useCallback((pack) => {
    setCustomPacks((prev) => {
      const next = [pack, ...prev];
      saveCustomPacks(next);
      return next;
    });
  }, []);

  const handleDeleteCustomPack = useCallback((packId) => {
    setCustomPacks((prev) => {
      const next = prev.filter((p) => p.id !== packId);
      saveCustomPacks(next);
      return next;
    });
  }, []);

  const handleAddCustomExam = useCallback((exam) => {
    setCustomExams((prev) => {
      const next = [exam, ...prev];
      saveCustomExams(next);
      return next;
    });
  }, []);

  const handleDeleteCustomExam = useCallback((examId) => {
    setCustomExams((prev) => {
      const next = prev.filter((e) => e.id !== examId);
      saveCustomExams(next);
      return next;
    });
  }, []);

  const handleCompleteEyeRest = () => {
    activeStudySecondsRef.current = 0;
    setEyeRestOpen(false);
    setProgress((prev) => {
      const next = {
        ...prev,
        stars: prev.stars + 2,
        totalStarsEarned: prev.totalStarsEarned + 2,
        eyeRestCount: (prev.eyeRestCount || 0) + 1,
      };
      return { ...next, unlockedStamps: evaluatePassportStamps(next) };
    });
  };

  const handleSnoozeEyeRest = () => {
    const threshold = (settings.eyeRestMinutes || 20) * 60;
    activeStudySecondsRef.current = Math.max(0, threshold - 300);
    setEyeRestOpen(false);
  };

  const handleBuyAccessory = (id, cost) => {
    setProgress((prev) => {
      if (prev.stars < cost || (prev.unlockedAccessories || []).includes(id)) return prev;
      return {
        ...prev,
        stars: prev.stars - cost,
        unlockedAccessories: [...(prev.unlockedAccessories || ['none']), id],
        equippedAccessory: id,
      };
    });
  };

  const handleBuyRoomItem = (id, cost) => {
    setProgress((prev) => {
      if (prev.stars < cost || (prev.unlockedRoomItems || []).includes(id)) return prev;
      return {
        ...prev,
        stars: prev.stars - cost,
        unlockedRoomItems: [...(prev.unlockedRoomItems || ['rug']), id],
        placedRoomItems: [...(prev.placedRoomItems || ['rug']), id],
      };
    });
  };

  const handleToggleRoomItem = (id) => {
    setProgress((prev) => {
      const placed = prev.placedRoomItems || ['rug'];
      return {
        ...prev,
        placedRoomItems: placed.includes(id) ? placed.filter((x) => x !== id) : [...placed, id],
      };
    });
  };

  const handleBuyWeather = (id, cost) => {
    setProgress((prev) => {
      if (prev.stars < cost || (prev.unlockedWeathers || []).includes(id)) return prev;
      return {
        ...prev,
        stars: prev.stars - cost,
        unlockedWeathers: [...(prev.unlockedWeathers || ['morning']), id],
        roomWeather: id,
      };
    });
  };

  const handleBuyTheme = (id, cost) => {
    setProgress((prev) => {
      if (prev.stars < cost || (prev.unlockedThemes || []).includes(id)) return prev;
      return {
        ...prev,
        stars: prev.stars - cost,
        unlockedThemes: [...(prev.unlockedThemes || ['cream-sage']), id],
      };
    });
    handleUpdateSettings({ theme: id, warmSepia: false });
  };

  const handleRequestCoupon = (couponId) => {
    setProgress((prev) => ({
      ...prev,
      coupons: (prev.coupons || []).map((c) => (c.id === couponId ? { ...c, status: 'pending' } : c)),
    }));
  };

  const handleCancelCouponRequest = (couponId) => {
    setProgress((prev) => ({
      ...prev,
      coupons: (prev.coupons || []).map((c) => (c.id === couponId ? { ...c, status: 'available' } : c)),
    }));
  };

  const handleApproveCoupon = (couponId) => {
    setProgress((prev) => {
      const target = (prev.coupons || []).find((c) => c.id === couponId);
      if (!target || prev.stars < target.cost) return prev;
      return {
        ...prev,
        stars: prev.stars - target.cost,
        coupons: (prev.coupons || []).map((c) =>
          c.id === couponId
            ? { ...c, status: 'available', redeemedCount: (c.redeemedCount || 0) + 1 }
            : c
        ),
      };
    });
  };

  return (
    <>
      <div className={printExam ? 'no-print' : ''}>
        {screen === 'home' && (
          <HomeHub
            settings={settings}
            progress={progress}
            allQuestions={allQuestions}
            currentTrack={currentTrack}
            currentPage={currentPage}
            onStartStudy={() => {
              setWorkspaceMode('study');
              setScreen('workspace');
            }}
            onStartQuickReview={() => {
              setWorkspaceMode('quick-review');
              setScreen('workspace');
            }}
            onStartAdvanced={() => {
              setScreen('challenge');
            }}
            onOpenRewards={() => setRewardsOpen(true)}
            onOpenParent={() => setParentModal({ open: true, tab: null })}
            onToggleWarmSepia={() => handleUpdateSettings({ warmSepia: !settings.warmSepia })}
          />
        )}

        {screen === 'challenge' && (
          <ChallengeHub
            settings={settings}
            progress={progress}
            curatedExams={curatedExams}
            customExams={customExams}
            activeExamSession={activeExamSession}
            onBackHome={() => setScreen('home')}
            onEnterDetectiveRoom={() => {
              setWorkspaceMode('advanced');
              setScreen('workspace');
            }}
            onSelectExam={(ex) => {
              setResumingExamSession(null);
              setCurrentExam(ex);
              setScreen('exam');
            }}
            onResumeExam={() => {
              if (!activeExamSession?.exam) return;
              setResumingExamSession(activeExamSession);
              setCurrentExam(activeExamSession.exam);
              setScreen('exam');
            }}
            onDiscardActiveExam={handleClearExamSession}
            onGenerateNewExam={(term) => {
              const dyn = generateDynamicExam({
                term,
                recentSignatures: progress.recentSignatures || [],
              });
              setResumingExamSession(null);
              setCurrentExam(dyn);
              setScreen('exam');
            }}
            onPrintExam={(ex) => setPrintExam(ex)}
          />
        )}

        {screen === 'exam' && currentExam && (
          <ExamRoom
            key={`${currentExam.id}-${resumingExamSession ? 'resume' : 'new'}`}
            exam={currentExam}
            initialSession={resumingExamSession}
            settings={settings}
            progress={progress}
            onSaveSession={handleSaveExamSession}
            onClearSession={handleClearExamSession}
            onCompleteExam={handleCompleteExam}
            onOpenScratchpad={() => setScratchpadOpen(true)}
            onPrintExam={(ex) => setPrintExam(ex)}
            onBackToHub={() => {
              setScratchpadOpen(false);
              setScreen('challenge');
            }}
            onBackHome={() => {
              setScratchpadOpen(false);
              setScreen('home');
            }}
          />
        )}

        {screen === 'workspace' && (
          <StudyWorkspace
            mode={workspaceMode}
            tracks={tracks}
            allQuestions={allQuestions}
            currentSpreadIndex={safeSpread}
            settings={settings}
            progress={progress}
            selectedLevel={selectedLevel}
            hintLevel={hintLevel}
            injectedQuestion={injectedQuestion}
            onClearInjectedQuestion={() => setInjectedQuestion(null)}
            onGenerateNextQuestion={generateAndPersist}
            onBackHome={() => {
              setTocOpen(false);
              setHelperOpen(false);
              setScratchpadOpen(false);
              setScreen('home');
            }}
            onOpenToc={() => setTocOpen(true)}
            onOpenHelper={() => setHelperOpen(true)}
            onOpenScratchpad={() => setScratchpadOpen(true)}
            onOpenParent={() => setParentModal({ open: true, tab: null })}
            onOpenRewards={() => setRewardsOpen(true)}
            onToggleSound={() => {
              const next = !settings.soundEnabled;
              handleUpdateSettings({ soundEnabled: next });
              if (next) playTap();
            }}
            onToggleSpeech={() => {
              playTap();
              handleUpdateSettings({ speechEnabled: !settings.speechEnabled });
            }}
            onToggleWarmSepia={() => handleUpdateSettings({ warmSepia: !settings.warmSepia })}
            onChangeSpread={handleChangeSpread}
            onSelectLevel={setSelectedLevel}
            onActiveQuestionChange={handleActiveQuestionChange}
            onAnswerEvaluated={handleAnswerEvaluated}
            onMarkPageComplete={handleMarkPageComplete}
          />
        )}

        {/* 3 Ngăn kéo ẩn mặc định của Màn hình Học (Ẩn Trợ giảng trong giờ thi) */}
        <TocDrawer
          open={tocOpen}
          tracks={tracks}
          currentSpreadIndex={safeSpread}
          completedPages={progress.completedPages || []}
          onClose={() => setTocOpen(false)}
          onJumpToSpread={(idx) => {
            handleChangeSpread(idx);
            setWorkspaceMode('study');
          }}
        />

        {screen === 'workspace' && (
          <HelperDrawer
            open={helperOpen}
            settings={settings}
            equippedAccessory={progress.equippedAccessory}
            question={activeQuestion}
            hintLevel={hintLevel}
            selectedLevel={selectedLevel}
            showLevelSwitcher={workspaceMode === 'study'}
            onClose={() => setHelperOpen(false)}
            onRevealNextHint={() => {
              setHintLevel((lv) => {
                const nextLv = Math.min(3, lv + 1);
                if (nextLv === 3 && activeQuestion) {
                  setProgress((prev) => ({
                    ...prev,
                    errorBook: addOrResetErrorEntry(prev.errorBook, activeQuestion),
                  }));
                }
                return nextLv;
              });
            }}
            onSelectLevel={setSelectedLevel}
            onGenerateSimilar={workspaceMode !== 'quick-review' ? handleGenerateSimilar : null}
            onOpenParentAI={() => setParentModal({ open: true, tab: 'manage' })}
          />
        )}

        {/* Bảng nháp ô ly Canvas 2D — dùng được cả khi học lẫn trong Phòng Thi */}
        {(screen === 'workspace' || screen === 'exam') && (
          <ScratchpadDrawer
            open={scratchpadOpen}
            warmSepia={settings.warmSepia}
            onClose={() => setScratchpadOpen(false)}
          />
        )}

        <EyeRestModal
          open={eyeRestOpen}
          settings={settings}
          equippedAccessory={progress.equippedAccessory}
          onCompleteRest={handleCompleteEyeRest}
          onSnooze5Min={handleSnoozeEyeRest}
        />

        <RewardsCenter
          open={rewardsOpen}
          settings={settings}
          progress={progress}
          onClose={() => setRewardsOpen(false)}
          onBuyAccessory={handleBuyAccessory}
          onEquipAccessory={(id) => setProgress((prev) => ({ ...prev, equippedAccessory: id }))}
          onBuyRoomItem={handleBuyRoomItem}
          onToggleRoomItem={handleToggleRoomItem}
          onBuyWeather={handleBuyWeather}
          onSelectWeather={(id) => setProgress((prev) => ({ ...prev, roomWeather: id }))}
          onBuyTheme={handleBuyTheme}
          onSelectTheme={(id) => handleUpdateSettings({ theme: id, warmSepia: false })}
          onRequestCoupon={handleRequestCoupon}
          onCancelCouponRequest={handleCancelCouponRequest}
          onApproveCouponWithPin={handleApproveCoupon}
          onSetGoalTarget={(target) => setProgress((prev) => ({ ...prev, goalTarget: target }))}
        />

        <ParentCorner
          open={parentModal.open}
          initialTab={parentModal.tab}
          settings={settings}
          progress={progress}
          allQuestions={allQuestions}
          customPacks={customPacks}
          customExams={customExams}
          onClose={() => setParentModal({ open: false, tab: null })}
          onUpdateSettings={handleUpdateSettings}
          onApproveCoupon={handleApproveCoupon}
          onRejectCoupon={handleCancelCouponRequest}
          onSaveCoupons={(coupons) => setProgress((prev) => ({ ...prev, coupons }))}
          onAddCustomPack={handleAddCustomPack}
          onDeleteCustomPack={handleDeleteCustomPack}
          onAddCustomExam={handleAddCustomExam}
          onDeleteCustomExam={handleDeleteCustomExam}
          onPrintExam={(ex) => setPrintExam(ex)}
          onRestoreBackup={({
            settings: nextS,
            progress: nextP,
            customPacks: nextPacks,
            customExams: nextExams,
          }) => {
            setSettings(nextS);
            setProgress(nextP);
            setCustomPacks(nextPacks || []);
            saveCustomPacks(nextPacks || []);
            setCustomExams(nextExams || []);
            saveCustomExams(nextExams || []);
            setSelectedLevel(nextS.defaultLevel || 2);
            setSpreadIndex(nextP.lastSpreadIndex || 0);
          }}
          onResetPracticeProgress={() => {
            const clean = resetPracticeProgress(progress, settings);
            activeStudySecondsRef.current = 0;
            setProgress(clean);
            setActiveExamSession(null);
            setSpreadIndex(0);
            setSelectedLevel(settings.defaultLevel || 2);
            setInjectedQuestion(null);
            setHintLevel(0);
          }}
          onFactoryResetAll={async () => {
            await factoryResetAllData();
            window.location.reload();
          }}
        />
      </div>

      {/* Modal In đề sạch A4 / PDF */}
      {printExam && <ExamPrintView exam={printExam} onClose={() => setPrintExam(null)} />}
    </>
  );
}
