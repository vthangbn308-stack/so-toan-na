import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import mathPack from './data/math_g2_kntt_pack.json';

import HomeHub from './components/layout/HomeHub.jsx';
import StudyWorkspace from './components/layout/StudyWorkspace.jsx';
import TocDrawer from './components/layout/TocDrawer.jsx';
import HelperDrawer from './components/layout/HelperDrawer.jsx';
import EyeRestModal from './components/layout/EyeRestModal.jsx';
import ScratchpadDrawer from './components/games/ScratchpadDrawer.jsx';
import RewardsCenter from './components/rewards/RewardsCenter.jsx';
import ParentCorner from './components/parent/ParentCorner.jsx';

import {
  appendWeeklyLog,
  evaluatePassportStamps,
  factoryResetAllData,
  loadCustomPacks,
  loadInitialProgress,
  loadInitialSettings,
  requestPersistentStorage,
  resetPracticeProgress,
  saveCustomPacks,
  saveProgress,
  saveSettings,
  updateStudyStreak,
} from './store/appStore.js';
import { addOrResetErrorEntry, advanceErrorEntry } from './engines/spacedRepetition.js';
import { calculateStarAward } from './engines/starEconomy.js';
import { generateMathProblem } from './engines/problemGenerator.js';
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

  // 2 màn hình chính cực gọn: 'home' | 'workspace'
  const [screen, setScreen] = useState('home');
  const [workspaceMode, setWorkspaceMode] = useState('study'); // 'study' | 'quick-review' | 'advanced'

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

  // Khởi tạo lưu trữ bền vững & tải gói đề tùy chỉnh / AI từ IndexedDB
  useEffect(() => {
    requestPersistentStorage();
    loadCustomPacks().then((packs) => {
      if (Array.isArray(packs)) setCustomPacks(packs);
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
      if (document.hidden || screen !== 'workspace' || eyeRestOpen || parentModal.open) return;
      activeStudySecondsRef.current += 10;
      if (activeStudySecondsRef.current >= thresholdSec) {
        setEyeRestOpen(true);
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [settings.eyeRestMinutes, screen, eyeRestOpen, parentModal.open]);

  // Gộp kho đề khởi tạo + các gói đề phụ huynh nhập JSON / tạo AI từ IndexedDB
  const tracks = mathPack.tracks || [];
  const allQuestions = useMemo(() => {
    const builtin = tracks.flatMap((tr) => tr.questions || []);
    const custom = customPacks.flatMap((pk) => pk.questions || []);
    return [...custom, ...builtin];
  }, [tracks, customPacks]);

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

  const handleGenerateSimilar = useCallback(() => {
    const fresh = generateMathProblem({
      trackId: currentTrack?.id || 'track-1',
      level: selectedLevel,
      excludePrompt: activeQuestion?.prompt || '',
    });
    if (fresh) {
      setInjectedQuestion(fresh);
      setHintLevel(0);
    }
  }, [currentTrack?.id, selectedLevel, activeQuestion?.prompt]);

  const handleAnswerEvaluated = useCallback(
    (question, isCorrect, { isErrorReview = false, usedAllHints = false } = {}) => {
      if (!question) return { stars: 0, note: '' };

      const snapshot = progressRef.current;
      const computedAward = isCorrect
        ? calculateStarAward({
            question,
            isErrorReview,
            solvedQuestionIds: snapshot.solvedQuestionIds || [],
            repeatStarsToday: snapshot.repeatStarsToday,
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

        if (!isCorrect) {
          return {
            ...base,
            topicStats: nextTopicStats,
            weeklyLog: nextWeeklyLog,
            errorBook: addOrResetErrorEntry(base.errorBook, question),
          };
        }

        const award = calculateStarAward({
          question,
          isErrorReview,
          solvedQuestionIds: base.solvedQuestionIds || [],
          repeatStarsToday: base.repeatStarsToday,
          usedAllHints,
        });

        let nextErrorBook = base.errorBook || {};
        let nextErrorCleared = base.errorBookClearedCount || 0;

        if (usedAllHints) {
          nextErrorBook = addOrResetErrorEntry(nextErrorBook, question);
        } else if (isErrorReview) {
          const hadEntries = Object.keys(nextErrorBook).length > 0;
          const adv = advanceErrorEntry(nextErrorBook, question.id);
          nextErrorBook = adv.nextErrorBook;
          if (hadEntries && Object.keys(nextErrorBook).length === 0) {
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
          repeatStarsToday: award.nextRepeatStarsToday,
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
      {screen === 'home' ? (
        <HomeHub
          settings={settings}
          progress={progress}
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
            setWorkspaceMode('advanced');
            setScreen('workspace');
          }}
          onOpenRewards={() => setRewardsOpen(true)}
          onOpenParent={() => setParentModal({ open: true, tab: null })}
          onToggleWarmSepia={() => handleUpdateSettings({ warmSepia: !settings.warmSepia })}
        />
      ) : (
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

      {/* 3 Ngăn kéo ẩn mặc định của Màn hình Học */}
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

      <HelperDrawer
        open={helperOpen}
        settings={settings}
        equippedAccessory={progress.equippedAccessory}
        question={activeQuestion}
        hintLevel={hintLevel}
        selectedLevel={selectedLevel}
        showLevelSwitcher={workspaceMode === 'study'}
        onClose={() => setHelperOpen(false)}
        onRevealNextHint={() => setHintLevel((lv) => Math.min(3, lv + 1))}
        onSelectLevel={setSelectedLevel}
        onGenerateSimilar={workspaceMode !== 'quick-review' ? handleGenerateSimilar : null}
        onOpenParentAI={() => setParentModal({ open: true, tab: 'manage' })}
      />

      {/* Bảng nháp ô ly Canvas 2D — luôn giữ nét nháp khi đang ở màn hình học */}
      {screen === 'workspace' && (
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
        onClose={() => setParentModal({ open: false, tab: null })}
        onUpdateSettings={handleUpdateSettings}
        onApproveCoupon={handleApproveCoupon}
        onRejectCoupon={handleCancelCouponRequest}
        onSaveCoupons={(coupons) => setProgress((prev) => ({ ...prev, coupons }))}
        onAddCustomPack={handleAddCustomPack}
        onDeleteCustomPack={handleDeleteCustomPack}
        onRestoreBackup={({ settings: nextS, progress: nextP, customPacks: nextPacks }) => {
          setSettings(nextS);
          setProgress(nextP);
          setCustomPacks(nextPacks || []);
          saveCustomPacks(nextPacks || []);
          setSelectedLevel(nextS.defaultLevel || 2);
          setSpreadIndex(nextP.lastSpreadIndex || 0);
        }}
        onResetPracticeProgress={() => {
          const clean = resetPracticeProgress(progress, settings);
          activeStudySecondsRef.current = 0;
          setProgress(clean);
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
    </>
  );
}
