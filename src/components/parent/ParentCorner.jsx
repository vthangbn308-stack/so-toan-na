import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  Lock,
  Palette,
  BarChart3,
  Ticket,
  Download,
  Upload,
  Plus,
  Trash2,
  Check,
  ShieldCheck,
  AlertTriangle,
  Volume2,
  Sparkles,
  Copy,
  FileJson,
  Eye,
  EyeOff,
  RefreshCw,
  Loader2,
  CheckCircle2,
  RotateCcw,
  ClipboardCheck,
  Printer,
} from 'lucide-react';
import MascotSVG, { MASCOTS } from '../visuals/MascotSVG.jsx';
import { LEVEL_META, validateMathPack } from '../../data/schema.js';
import {
  THEMES_CATALOG,
  createBackupPayload,
  getWeeklyStats,
  parseBackupPayload,
} from '../../store/appStore.js';
import { getErrorBookSummary, getTopWeakTopics, isEntryDueToday } from '../../engines/spacedRepetition.js';
import { getViVoiceAvailable } from '../../engines/speechEngine.js';
import { verifyMathQuestion } from '../../engines/problemGenerator.js';
import { EXAM_TERMS, EXAM_TERM_MAP, validateExamJSON } from '../../engines/examGenerator.js';
import {
  SAMPLE_IMPORT_JSON,
  TRACK_DESCRIPTIONS,
  buildCopyPastePrompt,
  buildExamCopyPastePrompt,
} from '../../engines/promptBuilder.js';
import {
  fetchGeminiModels,
  generateMathPackWithGemini,
  getDailyGeminiUsage,
  getStoredGeminiKey,
  saveStoredGeminiKey,
} from '../../engines/geminiClient.js';
import { playCelebration, playCorrect, playTap, playTryAgain } from '../../engines/soundEngine.js';

/**
 * Góc phụ huynh (khóa PIN mặc định 2026, đổi được):
 *  - Tab 1: Cá nhân hóa
 *  - Tab 2: Báo cáo 10 giây (7 ngày, streak, 2 dạng hay nhầm, Sổ lỗi sai)
 *  - Tab 3: Phiếu thưởng ngoài đời (thêm/sửa/xóa & duyệt trừ sao)
 *  - Tab 4: Quản lý đề, AI 0 đồng & Sao lưu JSON (Prompt Copy–Paste, Nhập JSON, Gemini BYOK, Export/Import)
 */
export default function ParentCorner({
  open,
  initialTab = null,
  settings,
  progress,
  allQuestions,
  customPacks = [],
  customExams = [],
  onClose,
  onUpdateSettings,
  onApproveCoupon,
  onRejectCoupon,
  onSaveCoupons,
  onAddCustomPack,
  onDeleteCustomPack,
  onAddCustomExam,
  onDeleteCustomExam,
  onPrintExam,
  onRestoreBackup,
  onResetPracticeProgress,
  onFactoryResetAll,
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [tab, setTab] = useState('personalize'); // 'personalize' | 'report' | 'coupons' | 'manage' | 'backup'

  // Tab 3: Phiếu quà
  const [newTitle, setNewTitle] = useState('');
  const [newCost, setNewCost] = useState('200');

  // Tab 2: Xem lại tờ bài làm thi thử
  const [inspectExamRecord, setInspectExamRecord] = useState(null);

  // Tab 4: Quản lý đề (Gói luyện tập vs Đề thi 10 câu JSON, Gemini BYOK)
  const [manageMode, setManageMode] = useState('pack'); // 'pack' | 'exam'
  const [examTermForPrompt, setExamTermForPrompt] = useState('ck1');
  const [genTrackId, setGenTrackId] = useState('track-2');
  const [genLevel, setGenLevel] = useState(3);
  const [genCount, setGenCount] = useState(10);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonStatus, setJsonStatus] = useState(null);

  const [apiKeyInput, setApiKeyInput] = useState(() => getStoredGeminiKey());
  const [showKey, setShowKey] = useState(false);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [aiGenLoading, setAiGenLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);

  const [backupMsg, setBackupMsg] = useState(null);
  const [confirmResetMode, setConfirmResetMode] = useState(null); // null | 'practice' | 'factory'
  const [resetBusy, setResetBusy] = useState(false);
  const jsonFileRef = useRef(null);
  const backupFileRef = useRef(null);

  React.useEffect(() => {
    if (open) {
      setUnlocked(false);
      setPinInput('');
      setPinError('');
      setBackupMsg(null);
      setConfirmResetMode(null);
      setResetBusy(false);
      setJsonStatus(null);
      setAiStatus(null);
      setCopiedPrompt(false);
      setApiKeyInput(getStoredGeminiKey());
      if (initialTab) {
        setTab(initialTab);
      } else {
        const hasPending = (progress.coupons || []).some((c) => c.status === 'pending');
        setTab(hasPending ? 'coupons' : 'personalize');
      }
    }
  }, [open, initialTab, progress.coupons]);

  const weekly = useMemo(() => getWeeklyStats(progress.weeklyLog), [progress.weeklyLog]);
  const weakTopics = useMemo(() => getTopWeakTopics(progress.topicStats, 2), [progress.topicStats]);
  const errorSummary = useMemo(
    () => getErrorBookSummary(progress.errorBook, allQuestions),
    [progress.errorBook, allQuestions]
  );
  const hasViVoice = useMemo(() => getViVoiceAvailable(), [open]);

  const generatedPrompt = useMemo(
    () =>
      manageMode === 'exam'
        ? buildExamCopyPastePrompt({
            term: examTermForPrompt,
            childName: settings.childName,
          })
        : buildCopyPastePrompt({
            trackId: genTrackId,
            level: genLevel,
            count: genCount,
            childName: settings.childName,
          }),
    [manageMode, examTermForPrompt, genTrackId, genLevel, genCount, settings.childName]
  );

  if (!open) return null;

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === String(settings.parentPin || '2026')) {
      playCorrect();
      setUnlocked(true);
      setPinError('');
    } else {
      playTryAgain();
      setPinError('Mã PIN chưa đúng (mặc định: 2026).');
    }
  };

  /* ---- Phiếu quà ---- */
  const handleAddCoupon = (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    const cost = Math.max(10, Number(newCost) || 150);
    if (!title) return;
    playTap();
    onSaveCoupons([
      ...(progress.coupons || []),
      { id: `coupon-${Date.now()}`, title, cost, status: 'available', redeemedCount: 0 },
    ]);
    setNewTitle('');
    setNewCost('200');
  };

  const handleUpdateCouponField = (id, patch) => {
    onSaveCoupons((progress.coupons || []).map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  /* ---- Bộ tạo Prompt & Nhập gói đề JSON ---- */
  const handleCopyPrompt = async () => {
    playTap();
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const handleDownloadSample = () => {
    playTap();
    const blob = new Blob([JSON.stringify(SAMPLE_IMPORT_JSON, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'so-toan-goi-de-mau.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJsonString = (raw) => {
    try {
      let cleaned = String(raw || '').trim();
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(cleaned);

      if (manageMode === 'exam') {
        const res = validateExamJSON(parsed);
        if (!res.valid) {
          setJsonStatus({ type: 'error', text: res.errors.join(' ') });
          return;
        }
        onAddCustomExam?.(res.exam);
        playCorrect();
        setJsonInput('');
        setJsonStatus({
          type: 'ok',
          text: `Đã kiểm duyệt đủ 10 câu (đúng 10.0đ) & lưu Đề thi "${res.exam.title}" vào Phòng Thi Thử!`,
          warnings: res.warnings,
        });
        return;
      }

      const res = validateMathPack(
        {
          ...(Array.isArray(parsed) ? { questions: parsed } : parsed),
          id: `imp-${Date.now()}`,
          subject: 'math',
          source: 'imported',
          createdAt: new Date().toISOString(),
        },
        verifyMathQuestion
      );
      if (!res.valid) {
        setJsonStatus({ type: 'error', text: res.errors.join(' ') });
        return;
      }
      onAddCustomPack(res.pack);
      playCorrect();
      setJsonInput('');
      setJsonStatus({
        type: 'ok',
        text: `Đã kiểm duyệt, xác minh phép tính & lưu "${res.pack.title || 'Gói đề mới'}" (${res.pack.questions.length} câu)!`,
        warnings: res.warnings,
      });
    } catch {
      setJsonStatus({
        type: 'error',
        text: 'JSON chưa đúng cú pháp. Kiểm tra lại xem đã copy đủ từ dấu { đến dấu } chưa nhé.',
      });
    }
  };

  /* ---- Gemini BYOK ---- */
  const handleTestModels = async () => {
    playTap();
    const cleanKey = apiKeyInput.trim();
    saveStoredGeminiKey(cleanKey);
    setModelsLoading(true);
    setAiStatus(null);
    const res = await fetchGeminiModels(cleanKey);
    setModelsLoading(false);

    if (res.ok && res.models.length > 0) {
      playCorrect();
      const keep = res.models.some((m) => m.id === settings.selectedModel);
      onUpdateSettings({
        availableModels: res.models,
        selectedModel: keep ? settings.selectedModel : res.models[0].id,
      });
      setAiStatus({
        type: 'ok',
        text: `Kết nối thành công! Đã tải ${res.models.length} model khả dụng (ưu tiên nhóm Flash/Hydrogen).`,
      });
    } else {
      playTryAgain();
      setAiStatus({ type: 'error', text: res.error || 'Chưa kết nối được tới Gemini.' });
    }
  };

  const handleGenerateAIPack = async () => {
    playTap();
    setAiGenLoading(true);
    setAiStatus(null);
    const res = await generateMathPackWithGemini({
      model: settings.selectedModel,
      trackId: genTrackId,
      level: genLevel,
      count: genCount,
      childName: settings.childName,
      dailyLimit: settings.dailyApiLimit || 20,
    });
    setAiGenLoading(false);

    if (res.ok && res.pack) {
      onAddCustomPack(res.pack);
      playCelebration();
      setAiStatus({
        type: 'ok',
        text: `Đã tạo & kiểm chứng xong ${res.pack.questions.length} câu mới lưu offline vào máy!`,
        warnings: res.warnings,
      });
    } else {
      setAiStatus({ type: 'error', text: res.error || 'Không tạo được gói đề AI lúc này.' });
    }
  };

  /* ---- Sao lưu & Khôi phục JSON ---- */
  const handleExportBackup = () => {
    playTap();
    const payload = createBackupPayload(settings, progress, customPacks, customExams);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `so-toan-na-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg({
      type: 'ok',
      text: `Đã xuất file sao lưu (${progress.stars} ⭐, ${(progress.examHistory || []).length} bài thi, ${customPacks.length} gói đề & ${customExams.length} đề thi tự nhập; không kèm API Key).`,
    });
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const res = parseBackupPayload(parsed);
        if (!res.valid) {
          setBackupMsg({ type: 'error', text: res.error });
          return;
        }
        onRestoreBackup(res);
        playCorrect();
        setBackupMsg({
          type: 'ok',
          text: `Khôi phục thành công (${res.progress.stars} ⭐, ${res.customPacks.length} gói đề)!`,
        });
      } catch {
        setBackupMsg({ type: 'error', text: 'Không đọc được tệp sao lưu JSON.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // MÀN HÌNH KHÓA PIN
  if (!unlocked) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] shadow-2xl p-6 space-y-4 animate-gentle-pop"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-[var(--text-main)]">Góc Phụ Huynh</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Nhập mã PIN để mở (mặc định: 2026)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="touch-target rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              autoFocus
              className="w-full h-12 px-4 rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-strong)] text-center text-xl font-extrabold tracking-widest text-[var(--text-main)] focus:outline-none focus:border-[var(--primary)]"
            />
            {pinError && <p className="text-xs font-bold text-[var(--danger)] text-center">{pinError}</p>}
            <button
              type="submit"
              className="touch-target w-full rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold text-sm"
            >
              Mở khóa
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingCoupons = (progress.coupons || []).filter((c) => c.status === 'pending');
  const qMap = new Map(allQuestions.map((q) => [q.id, q]));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[var(--bg-paper)] border border-[var(--border-soft)] shadow-2xl flex flex-col overflow-hidden animate-gentle-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Đầu modal + 4 Tab gọn gàng */}
        <div className="px-5 pt-4 pb-3 bg-[var(--bg-surface)] border-b border-[var(--border-soft)] space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-[var(--text-main)]">Góc Phụ Huynh</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Cá nhân hóa, báo cáo 10 giây, phiếu quà &amp; quản trị đề / AI 0 đồng
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="touch-target rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              aria-label="Đóng Góc phụ huynh"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-[var(--bg-paper)] p-1 rounded-2xl border border-[var(--border-soft)]">
            {[
              { id: 'personalize', label: 'Cá nhân hóa', icon: Palette },
              { id: 'report', label: 'Báo cáo 10s', icon: BarChart3 },
              {
                id: 'coupons',
                label: pendingCoupons.length > 0 ? `Phiếu quà (${pendingCoupons.length})` : 'Phiếu quà',
                icon: Ticket,
              },
              { id: 'manage', label: 'Đề & AI', icon: Sparkles },
              { id: 'backup', label: 'Sao lưu', icon: Download },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setTab(t.id);
                  }}
                  className={`min-h-[42px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    tab === t.id
                      ? 'bg-[var(--primary)] text-white shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 soft-scroll p-5 space-y-5">
          {/* TAB 1: CÁ NHÂN HÓA */}
          {tab === 'personalize' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[var(--bg-surface)] border border-[var(--border-soft)] rounded-2xl p-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Tên gọi của bé
                  </label>
                  <input
                    type="text"
                    value={settings.childName}
                    onChange={(e) => onUpdateSettings({ childName: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm font-bold text-[var(--text-main)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Tên ứng dụng
                  </label>
                  <input
                    type="text"
                    value={settings.appName}
                    onChange={(e) => onUpdateSettings({ appName: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm font-bold text-[var(--text-main)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Mã PIN phụ huynh
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={settings.parentPin}
                    onChange={(e) =>
                      onUpdateSettings({ parentPin: e.target.value.replace(/\D/g, '') })
                    }
                    className="w-full h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm font-bold tabular-nums text-[var(--text-main)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[var(--bg-surface)] border border-[var(--border-soft)] rounded-2xl p-4">
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-[var(--text-main)]">
                    Mức độ mở mặc định cho bé
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[1, 2, 3, 4].map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => {
                          playTap();
                          onUpdateSettings({ defaultLevel: lv });
                        }}
                        className={`min-h-[42px] px-2.5 rounded-xl text-xs font-bold border transition ${
                          settings.defaultLevel === lv
                            ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                            : 'bg-[var(--bg-paper)] text-[var(--text-secondary)] border-[var(--border-soft)]'
                        }`}
                      >
                        {LEVEL_META[lv].shortName}: {LEVEL_META[lv].name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-[var(--text-main)]">
                    Nhắc nghỉ mắt nhẹ nhàng
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { v: 15, l: '15 phút' },
                      { v: 20, l: '20 phút' },
                      { v: 25, l: '25 phút' },
                      { v: 30, l: '30 phút' },
                      { v: 0, l: 'Tắt nhắc' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => {
                          playTap();
                          onUpdateSettings({ eyeRestMinutes: opt.v });
                        }}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border transition ${
                          settings.eyeRestMinutes === opt.v
                            ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                            : 'bg-[var(--bg-paper)] text-[var(--text-secondary)] border-[var(--border-soft)]'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[var(--bg-surface)] border border-[var(--border-soft)] rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  Bảng màu giao diện
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {THEMES_CATALOG.map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        onUpdateSettings({ theme: th.id, warmSepia: false });
                      }}
                      className={`p-3 rounded-2xl border-2 text-left transition ${
                        settings.theme === th.id && !settings.warmSepia
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)]/50'
                          : 'border-[var(--border-soft)] bg-[var(--bg-paper)]'
                      }`}
                    >
                      <div className="flex gap-1.5 mb-1.5">
                        {th.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-5 h-5 rounded-full border border-black/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="text-xs font-extrabold text-[var(--text-main)]">{th.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[var(--bg-surface)] border border-[var(--border-soft)] rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  Nhân vật đồng hành
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MASCOTS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        onUpdateSettings({ mascot: m.id });
                      }}
                      className={`p-3 rounded-2xl border-2 flex items-center gap-2.5 text-left transition ${
                        settings.mascot === m.id
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)]/50'
                          : 'border-[var(--border-soft)] bg-[var(--bg-paper)]'
                      }`}
                    >
                      <MascotSVG type={m.id} accessory={progress.equippedAccessory} size={50} />
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[var(--text-main)]">{m.name}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] leading-snug">
                          {m.desc}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 text-xs text-[var(--text-secondary)] flex items-start gap-2">
                  <Volume2 className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                  <span>
                    Giọng đọc Tiếng Việt (chỉ đọc khi bé bấm loa):{' '}
                    <strong className="text-[var(--text-main)]">
                      {hasViVoice
                        ? 'Đã sẵn sàng trên máy'
                        : 'Chưa cài (trên iPad vào Cài đặt → Trợ năng → Nội dung được đọc → Tiếng Việt → Linh để tải miễn phí)'}
                    </strong>
                    .
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BÁO CÁO 10 GIÂY */}
          {tab === 'report' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Số câu 7 ngày qua', value: weekly.count },
                  { label: 'Tỉ lệ đúng tuần này', value: `${weekly.accuracy}%` },
                  { label: 'Chuỗi ngày (Streak)', value: `${progress.streak} ngày` },
                  { label: 'Sổ lỗi (hôm nay / tổng)', value: `${errorSummary.dueCount}/${errorSummary.totalCount}` },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 text-center"
                  >
                    <div className="text-2xl font-extrabold text-[var(--primary-ink)] tabular-nums">
                      {c.value}
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-secondary)] mt-1">
                      {c.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-2.5">
                <h3 className="text-sm font-extrabold text-[var(--text-main)] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
                  2 dạng bài hay nhầm nhất
                </h3>
                {weakTopics.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Chưa ghi nhận dạng bài hay nhầm nào — {settings.childName} đang giải rất chắc!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {weakTopics.map((item) => (
                      <div
                        key={item.topic}
                        className="rounded-xl bg-[var(--warning-soft)] border border-[var(--warning)]/35 p-3"
                      >
                        <div className="text-sm font-extrabold text-[var(--text-main)]">
                          {item.topic}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          Nhầm {item.wrong} lần · Đúng {item.correct}/{item.total} ({item.accuracy}%)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-2.5">
                <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                  Danh sách Sổ lỗi sai (Chu kỳ 1 → 3 → 7 ngày)
                </h3>
                {errorSummary.entries.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">Sổ lỗi sai đang sạch bong!</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {errorSummary.entries.map((entry) => {
                      const q = qMap.get(entry.questionId);
                      const displayPrompt =
                        entry.questionSnapshot?.prompt || q?.prompt || `Câu thuộc dạng ${entry.topic}`;
                      const dueNow = isEntryDueToday(entry);
                      return (
                        <div
                          key={entry.questionId}
                          className="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[var(--primary-ink)]">
                              {entry.topic} · Bậc {entry.level}
                            </div>
                            <div className="text-xs text-[var(--text-main)] line-clamp-1 mt-0.5">
                              {displayPrompt}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full tabular-nums ${
                              dueNow
                                ? 'bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)]'
                                : 'bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                            }`}
                          >
                            Hộp {entry.box}/3 · {dueNow ? 'Đến hạn hôm nay' : `Hẹn ${entry.dueDate}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Lịch sử 30 bài thi thử gần nhất */}
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-2.5">
                <h3 className="text-sm font-extrabold text-[var(--text-main)] flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[var(--primary)]" />
                  Lịch sử Phòng Thi Thử ({(progress.examHistory || []).length}/30 bài gần nhất)
                </h3>
                {(progress.examHistory || []).length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Chưa có bài thi thử nào. Vào Thẻ 3 &ldquo;Thử thách &amp; Thi thử&rdquo; trên Trang chủ để làm đề 10 câu theo kỳ nhé!
                  </p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {(progress.examHistory || []).map((rec) => {
                      const dStr = rec.submittedAt
                        ? new Date(rec.submittedAt).toLocaleString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '';
                      const mm = String(Math.floor((rec.elapsedSec || 0) / 60)).padStart(2, '0');
                      const ss = String((rec.elapsedSec || 0) % 60).padStart(2, '0');
                      return (
                        <div
                          key={rec.id}
                          className="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 flex flex-wrap items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                                {EXAM_TERM_MAP[rec.term]?.shortName || rec.term}
                              </span>
                              <span className="text-xs font-extrabold text-[var(--text-main)] truncate">
                                {rec.title}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)]">
                              {dStr} · Thời gian {mm}:{ss}
                              {rec.weakTopics?.length > 0 && (
                                <> · Mất điểm ở: {rec.weakTopics.join(', ')}</>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm font-extrabold px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-soft)] text-[var(--primary-ink)] tabular-nums">
                              {rec.score}/10
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                playTap();
                                setInspectExamRecord(rec);
                              }}
                              className="min-h-[38px] px-3 rounded-xl bg-[var(--primary)] text-white text-xs font-bold"
                            >
                              Xem lại tờ bài làm của {settings.childName}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PHIẾU QUÀ NGOÀI ĐỜI */}
          {tab === 'coupons' && (
            <div className="space-y-4">
              {pendingCoupons.length > 0 && (
                <div className="rounded-2xl bg-[var(--warning-bg)] border border-[var(--warning-border)] p-4 space-y-3">
                  <h3 className="text-sm font-extrabold text-[var(--warning-ink)]">
                    Phiếu {settings.childName} đang chờ duyệt ({pendingCoupons.length})
                  </h3>
                  <div className="space-y-2">
                    {pendingCoupons.map((c) => {
                      const canAfford = progress.stars >= c.cost;
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl bg-[var(--bg-surface)] p-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-sm font-extrabold text-[var(--text-main)]">{c.title}</div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              Giá: <strong>{c.cost} ⭐</strong> (Hiện có: {progress.stars} ⭐)
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => {
                                playCelebration();
                                onApproveCoupon(c.id);
                              }}
                              className="touch-target px-3.5 rounded-xl bg-[var(--primary)] disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1"
                            >
                              <Check className="w-4 h-4" />
                              Duyệt &amp; trừ {c.cost} ⭐
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playTap();
                                onRejectCoupon(c.id);
                              }}
                              className="touch-target px-3 rounded-xl border border-[var(--border-soft)] text-xs font-bold text-[var(--text-secondary)]"
                            >
                              Để sau
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleAddCoupon}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-3"
              >
                <h3 className="text-sm font-extrabold text-[var(--text-main)]">Thêm phiếu quà mới</h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Tên phần thưởng..."
                    className="flex-1 min-w-[200px] h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm text-[var(--text-main)]"
                  />
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    className="w-28 h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm font-bold text-center tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={!newTitle.trim()}
                    className="touch-target px-4 rounded-xl bg-[var(--primary)] disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Thêm phiếu
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {(progress.coupons || []).map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-3 flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={c.title}
                      onChange={(e) => handleUpdateCouponField(c.id, { title: e.target.value })}
                      className="flex-1 min-w-[180px] h-10 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm font-bold text-[var(--text-main)]"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={10}
                        max={2000}
                        value={c.cost}
                        onChange={(e) =>
                          handleUpdateCouponField(c.id, {
                            cost: Math.max(10, Number(e.target.value) || 100),
                          })
                        }
                        className="w-24 h-10 px-2 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm font-bold text-center tabular-nums"
                      />
                      <span className="text-xs font-bold text-[var(--text-muted)]">⭐</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onSaveCoupons((progress.coupons || []).filter((x) => x.id !== c.id));
                      }}
                      className="touch-target rounded-xl text-[var(--danger)] hover:bg-[var(--danger-soft)] flex items-center justify-center"
                      aria-label="Xóa phiếu"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: QUẢN LÝ ĐỀ, AI 0 ĐỒNG & SAO LƯU JSON (MỐC 2) */}
          {tab === 'manage' && (
            <div className="space-y-5">
              {/* 1. Bộ tạo Prompt Copy–Paste JSON 0 đồng (Gói bài luyện tập HOẶC Đề Thi 10 câu) */}
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text-main)] flex items-center gap-2">
                      <FileJson className="w-4 h-4 text-[var(--primary)]" />
                      1. Bộ tạo Prompt Copy–Paste JSON (0 đồng, không cần API Key)
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {manageMode === 'exam'
                        ? 'Tạo Prompt chuẩn cho Đề Thi Thử 10 câu (đúng 10.0 điểm) theo từng kỳ, dán sang Gemini Web rồi nhập lại vào Phòng Thi.'
                        : 'Chọn Mạch kiến thức, Bậc độ khó & Số câu → sao chép Prompt dán sang Gemini Web miễn phí → dán JSON kết quả bên dưới.'}
                    </p>
                  </div>
                  <div className="inline-flex bg-[var(--bg-paper)] p-1 rounded-xl border border-[var(--border-soft)] shrink-0">
                    {[
                      { id: 'pack', label: 'Gói luyện tập' },
                      { id: 'exam', label: 'Đề Thi 10 câu' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playTap();
                          setManageMode(m.id);
                          setJsonStatus(null);
                        }}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-extrabold transition ${
                          manageMode === m.id
                            ? 'bg-[var(--primary)] text-white'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {manageMode === 'exam' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {EXAM_TERMS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setExamTermForPrompt(t.id)}
                        className={`h-11 px-2.5 rounded-xl text-xs font-extrabold border transition ${
                          examTermForPrompt === t.id
                            ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                            : 'bg-[var(--bg-paper)] text-[var(--text-secondary)] border-[var(--border-soft)]'
                        }`}
                      >
                        {t.shortName}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={genTrackId}
                      onChange={(e) => setGenTrackId(e.target.value)}
                      className="h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-bold text-[var(--text-main)]"
                    >
                      {Object.entries(TRACK_DESCRIPTIONS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label.split(':')[0]}
                        </option>
                      ))}
                    </select>

                    <select
                      value={genLevel}
                      onChange={(e) => setGenLevel(Number(e.target.value))}
                      className="h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-bold text-[var(--text-main)]"
                    >
                      {[1, 2, 3, 4].map((lv) => (
                        <option key={lv} value={lv}>
                          {LEVEL_META[lv].shortName} — {LEVEL_META[lv].name}
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-2 gap-1.5">
                      {[10, 15].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setGenCount(cnt)}
                          className={`h-11 rounded-xl text-xs font-bold border ${
                            genCount === cnt
                              ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                              : 'bg-[var(--bg-paper)] text-[var(--text-secondary)] border-[var(--border-soft)]'
                          }`}
                        >
                          {cnt} câu
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <textarea
                  readOnly
                  rows={4}
                  value={generatedPrompt}
                  className="w-full p-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[11px] font-mono text-[var(--text-secondary)]"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="touch-target px-4 rounded-xl bg-[var(--primary)] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    {copiedPrompt ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedPrompt ? 'Đã sao chép Prompt!' : 'Sao chép Prompt dán sang Gemini Web'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSample}
                    className="touch-target px-3.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-xs font-bold text-[var(--text-main)] flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4 text-[var(--primary)]" />
                    Tải file JSON mẫu
                  </button>
                </div>
              </div>

              {/* 2. Nhập gói đề JSON + Danh sách gói đề đang lưu */}
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                      {manageMode === 'exam'
                        ? '2. Nhập Đề Thi Thử 10 câu JSON (tự kiểm tra đủ 10 câu, đúng 10.0đ & verifyMath)'
                        : '2. Nhập gói đề JSON (tự kiểm duyệt & xác minh đáp án Toán bằng JS)'}
                    </h3>
                  </div>
                  <div>
                    <input
                      ref={jsonFileRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => importJsonString(String(r.result || ''));
                        r.readAsText(f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => jsonFileRef.current?.click()}
                      className="touch-target px-3 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)] text-xs font-bold flex items-center gap-1.5"
                    >
                      <Upload className="w-4 h-4" /> Chọn file .json
                    </button>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder='Dán khối JSON lấy từ Gemini Web vào đây...'
                  className="w-full p-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-mono text-[var(--text-main)]"
                />
                <button
                  type="button"
                  disabled={!jsonInput.trim()}
                  onClick={() => importJsonString(jsonInput)}
                  className="touch-target px-4 rounded-xl bg-[var(--primary)] disabled:opacity-45 text-white text-xs font-bold"
                >
                  Kiểm chứng &amp; Lưu gói đề vào máy
                </button>

                {jsonStatus && (
                  <div
                    className={`rounded-xl p-3 text-xs font-semibold ${
                      jsonStatus.type === 'ok'
                        ? 'bg-[var(--success-soft)] text-[var(--text-main)]'
                        : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                    }`}
                  >
                    <p>{jsonStatus.text}</p>
                    {jsonStatus.warnings?.length > 0 && (
                      <p className="text-[11px] opacity-80 mt-1">{jsonStatus.warnings.join(' ')}</p>
                    )}
                  </div>
                )}

                {customPacks.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-soft)] space-y-2">
                    <div className="text-xs font-extrabold text-[var(--text-muted)]">
                      Các gói đề mở rộng đang lưu offline ({customPacks.length})
                    </div>
                    {customPacks.map((pk) => (
                      <div
                        key={pk.id}
                        className="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-main)] truncate">
                            {pk.title || 'Gói đề Toán mở rộng'}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {pk.questions?.length || 0} câu · Nguồn:{' '}
                            {pk.source === 'ai' ? 'Gemini BYOK' : 'Nhập JSON'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playTap();
                            onDeleteCustomPack(pk.id);
                          }}
                          className="touch-target rounded-xl text-[var(--danger)] hover:bg-[var(--danger-soft)] flex items-center justify-center"
                          aria-label="Xóa gói đề"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {customExams.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-soft)] space-y-2">
                    <div className="text-xs font-extrabold text-[var(--text-muted)]">
                      Đề Thi Thử 10 câu tự nhập đang lưu ({customExams.length})
                    </div>
                    {customExams.map((ex) => (
                      <div
                        key={ex.id}
                        className="rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-main)] truncate">
                            {ex.title}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {EXAM_TERM_MAP[ex.term]?.shortName || ex.term} · 10 câu · 10.0 điểm
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playTap();
                            onDeleteCustomExam?.(ex.id);
                          }}
                          className="touch-target rounded-xl text-[var(--danger)] hover:bg-[var(--danger-soft)] flex items-center justify-center"
                          aria-label="Xóa đề thi tự nhập"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Tùy chọn Gemini BYOK an toàn 0 đồng */}
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-[var(--text-main)] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                  3. Tùy chọn Gemini BYOK (Chỉ lưu cục bộ localStorage)
                </h3>

                <div className="rounded-xl bg-[var(--primary-soft)] border border-[var(--primary)]/30 p-3 text-xs text-[var(--primary-ink)] leading-relaxed">
                  <strong>Cảnh báo an toàn 0 đồng:</strong> Chỉ dùng{' '}
                  <strong>key miễn phí chưa gắn thẻ thanh toán trên Google AI Studio</strong> để đảm bảo 0 đồng tuyệt đối. Key không bao giờ lưu trong code hay gửi đi nơi khác ngoài <code>generativelanguage.googleapis.com</code>.
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder="Dán Gemini API Key miễn phí..."
                      className="w-full h-11 pl-3 pr-10 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-mono text-[var(--text-main)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      className="absolute right-2 top-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)]"
                      aria-label="Hiện/ẩn key"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={modelsLoading || !apiKeyInput.trim()}
                    onClick={handleTestModels}
                    className="touch-target px-3.5 rounded-xl bg-[var(--primary)] disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-4 h-4 ${modelsLoading ? 'animate-spin' : ''}`} />
                    Tải danh sách model
                  </button>
                  {apiKeyInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setApiKeyInput('');
                        saveStoredGeminiKey('');
                        onUpdateSettings({ availableModels: [], selectedModel: '' });
                        setAiStatus({ type: 'ok', text: 'Đã xóa API Key khỏi máy.' });
                      }}
                      className="touch-target px-3 rounded-xl text-xs font-bold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      Xóa Key
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <select
                    value={settings.selectedModel || ''}
                    onChange={(e) => onUpdateSettings({ selectedModel: e.target.value })}
                    disabled={(settings.availableModels || []).length === 0}
                    className="h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-bold text-[var(--text-main)] disabled:opacity-60"
                  >
                    {(settings.availableModels || []).length === 0 ? (
                      <option value="">— Bấm &ldquo;Tải danh sách model&rdquo; ở trên —</option>
                    ) : (
                      settings.availableModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.id}
                        </option>
                      ))
                    )}
                  </select>

                  <button
                    type="button"
                    disabled={aiGenLoading || !apiKeyInput.trim() || !settings.selectedModel}
                    onClick={handleGenerateAIPack}
                    className="touch-target px-4 rounded-xl bg-[var(--accent)] disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {aiGenLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Đang tạo {genCount} câu...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> Tạo ngay gói {genCount} câu AI (Bậc {genLevel})
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    Đã gọi hôm nay:{' '}
                    <strong className="text-[var(--primary-ink)] tabular-nums">
                      {getDailyGeminiUsage()}/{settings.dailyApiLimit || 20} lượt
                    </strong>
                  </span>
                  <label className="flex items-center gap-2 font-bold text-[var(--text-main)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.enablePhotoHomework !== false}
                      onChange={(e) => onUpdateSettings({ enablePhotoHomework: e.target.checked })}
                      className="w-4 h-4 accent-[var(--primary)]"
                    />
                    Bật chụp ảnh vở giấy trong Trợ giảng
                  </label>
                </div>

                {aiStatus && (
                  <div
                    className={`rounded-xl p-3 text-xs font-semibold flex items-start gap-2 ${
                      aiStatus.type === 'ok'
                        ? 'bg-[var(--success-soft)] text-[var(--text-main)]'
                        : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                    }`}
                  >
                    {aiStatus.type === 'ok' && (
                      <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p>{aiStatus.text}</p>
                      {aiStatus.warnings?.length > 0 && (
                        <p className="text-[11px] opacity-80 mt-0.5">{aiStatus.warnings.join(' ')}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: SAO LƯU, KHÔI PHỤC JSON & ĐẶT LẠI DỮ LIỆU */}
          {tab === 'backup' && (
            <div className="space-y-5">
              {/* Mục 1: Sao lưu & Khôi phục JSON */}
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-5 space-y-3.5">
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                    Sao lưu &amp; Khôi phục toàn bộ tiến độ (.json)
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    Lưu an toàn số sao, chuỗi ngày, Sổ lỗi sai, phòng đọc, phụ kiện, phiếu quà, cài đặt và các gói đề mở rộng ra tệp <code>.json</code> (không xuất kèm Gemini API Key để bảo mật).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="touch-target px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-4 h-4" /> Xuất file sao lưu (.json)
                  </button>
                  <input
                    ref={backupFileRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleImportBackup}
                  />
                  <button
                    type="button"
                    onClick={() => backupFileRef.current?.click()}
                    className="touch-target px-4 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] hover:border-[var(--primary)] text-xs sm:text-sm font-bold text-[var(--text-main)] flex items-center gap-1.5 transition"
                  >
                    <Upload className="w-4 h-4 text-[var(--accent)]" /> Khôi phục từ file (.json)
                  </button>
                </div>
                {backupMsg && (
                  <p
                    className={`text-xs font-bold ${
                      backupMsg.type === 'ok' ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {backupMsg.text}
                  </p>
                )}
              </div>

              {/* Mục 2: Đặt lại dữ liệu (chỉ truy cập được sau khi mở khóa PIN phụ huynh) */}
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--danger)]/35 p-5 space-y-4">
                <div className="flex items-start gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                      Đặt lại dữ liệu
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                      Dùng khi phụ huynh vừa thử nghiệm xong muốn bàn giao máy sạch cho bé, hoặc muốn xóa trắng về mặc định. <strong>Gợi ý: nên xuất file sao lưu JSON ở mục trên trước khi xóa.</strong>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Tùy chọn 1: Đặt lại tiến độ làm thử (khuyên dùng) */}
                  <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[var(--text-main)]">
                          Đặt lại tiến độ làm thử
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                          Khuyên dùng
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Xóa sao, chuỗi ngày, lịch sử câu đã làm, Sổ lỗi sai, tem, đồ phòng đọc/phụ kiện đã mở, bộ đếm nghỉ mắt &amp; phiếu đang chờ duyệt.
                      </p>
                      <p className="text-[11px] font-semibold text-[var(--primary-ink)] leading-relaxed">
                        Giữ nguyên: tên bé, bảng màu, nhân vật, PIN, mẫu phiếu thưởng, gói đề JSON tự nhập và Gemini API key.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        setConfirmResetMode('practice');
                      }}
                      className="touch-target w-full px-4 rounded-xl bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[var(--warning-ink)] hover:brightness-95 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Đặt lại tiến độ làm thử
                    </button>
                  </div>

                  {/* Tùy chọn 2: Khôi phục mặc định toàn bộ */}
                  <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--danger)]/30 p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <span className="text-sm font-extrabold text-[var(--danger)]">
                        Khôi phục mặc định toàn bộ
                      </span>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Xóa sạch toàn bộ dữ liệu ứng dụng trong <code>localStorage</code> và <code>IndexedDB</code> (bao gồm cả cài đặt, PIN, phiếu thưởng tùy chỉnh, gói đề tự nhập và Gemini API key) rồi tải lại trang.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        setConfirmResetMode('factory');
                      }}
                      className="touch-target w-full px-4 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/50 text-[var(--danger)] hover:brightness-95 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                      Khôi phục mặc định toàn bộ
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL XEM LẠI TỜ BÀI LÀM THI THỬ CỦA BÉ */}
      {inspectExamRecord && (
        <div
          className="fixed inset-0 z-60 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          onClick={() => setInspectExamRecord(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[88dvh] rounded-3xl bg-[var(--bg-paper)] border border-[var(--border-soft)] shadow-2xl flex flex-col overflow-hidden animate-gentle-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[var(--bg-surface)] border-b border-[var(--border-soft)] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-[var(--text-main)] truncate">
                  Tờ bài làm của {settings.childName} · {inspectExamRecord.score}/10 điểm
                </h3>
                <p className="text-xs text-[var(--text-secondary)] truncate">
                  {EXAM_TERM_MAP[inspectExamRecord.term]?.name || inspectExamRecord.term} — {inspectExamRecord.title}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {inspectExamRecord.exam && onPrintExam && (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onPrintExam(inspectExamRecord.exam);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-xs font-bold flex items-center gap-1"
                  >
                    <Printer className="w-4 h-4 text-[var(--primary)]" /> In đề PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectExamRecord(null)}
                  className="touch-target rounded-xl flex items-center justify-center text-[var(--text-secondary)]"
                  aria-label="Đóng tờ bài làm"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 soft-scroll p-4 sm:p-5 space-y-3">
              {inspectExamRecord.feedbackText && (
                <div className="rounded-2xl bg-[var(--primary-soft)] border border-[var(--primary)]/30 p-3.5 text-xs sm:text-sm font-semibold text-[var(--text-main)] leading-relaxed">
                  {inspectExamRecord.feedbackText}
                </div>
              )}

              {(inspectExamRecord.details || []).map((d, idx) => (
                <div
                  key={d.questionId || idx}
                  className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-soft)] p-3.5 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[var(--text-main)]">
                      Câu {idx + 1} · {d.topic}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-extrabold tabular-nums ${
                        d.status === 'correct'
                          ? 'bg-[var(--success-soft)] text-[var(--success)]'
                          : d.status === 'partial'
                            ? 'bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)]'
                            : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                      }`}
                    >
                      {d.earned}/{d.maxPoints}đ
                    </span>
                  </div>
                  <p className="text-[var(--text-main)] font-semibold">{d.question?.prompt}</p>
                  <div className="text-[var(--text-secondary)]">
                    Bé làm: <strong className="text-[var(--text-main)]">{d.userDisplay}</strong> · Đáp án đúng:{' '}
                    <strong className="text-[var(--primary-ink)]">{d.correctDisplay}</strong>
                  </div>
                  {d.missedCarryMark && (
                    <div className="text-[var(--warning-ink)] font-bold">
                      (Lưu ý: tính đúng số nhưng quên bấm đánh dấu{' '}
                      {(d.question?.columnProblem?.op || d.question?.mathCheck?.op) === '-'
                        ? 'Mượn 1'
                        : 'Nhớ 1'}
                      )
                    </div>
                  )}
                  {d.question?.explanation && (
                    <div className="text-[var(--text-secondary)]">
                      <em>Lời giải:</em> {d.question.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* HỘP THOẠI XÁC NHẬN RÕ RÀNG TRƯỚC KHI ĐẶT LẠI DỮ LIỆU */}
      {confirmResetMode && (
        <div
          className="fixed inset-0 z-60 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => !resetBusy && setConfirmResetMode(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-soft)] shadow-2xl p-6 space-y-4 animate-gentle-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmResetMode === 'factory'
                    ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                    : 'bg-[var(--warning-soft)] text-[var(--warning)]'
                }`}
              >
                <AlertTriangle className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-main)]">
                  {confirmResetMode === 'practice'
                    ? 'Xác nhận đặt lại tiến độ làm thử?'
                    : 'Xác nhận khôi phục mặc định toàn bộ?'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {confirmResetMode === 'practice'
                    ? 'Toàn bộ sao, chuỗi ngày, lịch sử làm bài, Sổ lỗi sai, tem thành tựu, phụ kiện/đồ phòng đọc đã mở, bộ đếm nghỉ mắt và yêu cầu đổi phiếu đang chờ sẽ về trạng thái mới tinh. Tên bé, bảng màu, nhân vật, PIN, mẫu phiếu thưởng, gói đề JSON và API key vẫn được giữ nguyên.'
                    : 'Cảnh báo: Thao tác này sẽ xóa vĩnh viễn toàn bộ dữ liệu ứng dụng trong localStorage và IndexedDB (kể cả cài đặt cá nhân, gói đề tự nhập và Gemini API key) rồi tải lại trang về mặc định ban đầu.'}
                </p>
              </div>
            </div>

            {/* Gợi ý xuất file sao lưu JSON ngay trước khi xóa */}
            <div className="rounded-2xl bg-[var(--primary-soft)] border border-[var(--primary)]/30 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--primary-ink)]">
                Gợi ý: Xuất 1 bản sao lưu JSON trước khi xóa để phòng khi cần khôi phục.
              </span>
              <button
                type="button"
                onClick={handleExportBackup}
                className="shrink-0 min-h-[38px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--primary)]/40 text-xs font-extrabold text-[var(--primary-ink)] flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Sao lưu
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={resetBusy}
                onClick={() => {
                  playTap();
                  setConfirmResetMode(null);
                }}
                className="touch-target rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-sm font-bold text-[var(--text-main)]"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                disabled={resetBusy}
                onClick={async () => {
                  setResetBusy(true);
                  if (confirmResetMode === 'practice') {
                    onResetPracticeProgress?.();
                    playCorrect();
                    setResetBusy(false);
                    setConfirmResetMode(null);
                    setBackupMsg({
                      type: 'ok',
                      text: 'Đã đặt lại toàn bộ tiến độ làm thử! Cài đặt, mẫu phiếu thưởng, gói đề JSON và API key vẫn được giữ nguyên.',
                    });
                  } else {
                    await onFactoryResetAll?.();
                  }
                }}
                className={`touch-target rounded-2xl text-white text-sm font-extrabold flex items-center justify-center gap-1.5 ${
                  confirmResetMode === 'factory'
                    ? 'bg-[var(--danger)] hover:brightness-95'
                    : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)]'
                }`}
              >
                {resetBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : confirmResetMode === 'practice' ? (
                  'Xác nhận đặt lại'
                ) : (
                  'Xóa sạch & tải lại'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
