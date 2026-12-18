import React, { useState, useRef } from 'react';
import {
  X,
  Lightbulb,
  Eye,
  RefreshCw,
  Camera,
  Send,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import MascotSVG, { getMascotInfo } from '../visuals/MascotSVG.jsx';
import { getFullExplanation, getProgressiveHint } from '../../engines/hintEngine.js';
import {
  askGeminiMathTutor,
  compressHomeworkPhoto,
  getStoredGeminiKey,
} from '../../engines/geminiClient.js';
import { LEVEL_META } from '../../data/schema.js';
import { playTap } from '../../engines/soundEngine.js';

/**
 * Ngăn kéo Trợ giảng (ẩn mặc định, trượt từ phải):
 * - Gợi ý 3 bước offline (không lộ đáp án sớm)
 * - Sinh đề tương tự 4 bậc offline (verifyMathQuestion 100%)
 * - Đổi nhanh Bậc độ khó 1–4
 * - Tùy chọn Chụp ảnh vở giấy / Hỏi thêm gợi mở qua Gemini BYOK (tự fallback Offline).
 */
export default function HelperDrawer({
  open,
  settings,
  equippedAccessory,
  question,
  hintLevel,
  selectedLevel,
  showLevelSwitcher = true,
  onClose,
  onRevealNextHint,
  onSelectLevel,
  onGenerateSimilar,
  onOpenParentAI,
}) {
  const [subTab, setSubTab] = useState('hint'); // 'hint' | 'ask'
  const [showSolution, setShowSolution] = useState(false);

  // State hỏi đáp / chụp ảnh vở giấy (Gemini BYOK tùy chọn)
  const [chatInput, setChatInput] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const photoRef = useRef(null);

  React.useEffect(() => {
    setShowSolution(false);
  }, [question?.id]);

  if (!open) return null;

  const childName = settings.childName || 'Na';
  const mascotInfo = getMascotInfo(settings.mascot);
  const hasKey = Boolean(getStoredGeminiKey());
  const revealed = [];
  for (let lv = 1; lv <= hintLevel; lv++) {
    revealed.push(getProgressiveHint(question, lv, childName));
  }

  const handlePhotoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressHomeworkPhoto(file, 1024, 0.75);
      setPendingPhoto(compressed);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err?.message || 'Không đọc được ảnh. Thử chụp lại nhé!' },
      ]);
    } finally {
      if (photoRef.current) photoRef.current.value = '';
    }
  };

  const handleSendAsk = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() && !pendingPhoto) return;
    playTap();

    const text = chatInput.trim() || 'Xem giúp bài trong vở của con nhé!';
    const photo = pendingPhoto;
    setMessages((prev) => [...prev, { role: 'user', text, preview: photo?.dataUrl || null }]);
    setChatInput('');
    setPendingPhoto(null);
    setChatLoading(true);

    const res = await askGeminiMathTutor({
      model: settings.selectedModel,
      childName,
      mascotName: mascotInfo.name,
      currentQuestion: question,
      message: text,
      imageBase64: photo?.base64 || null,
      dailyLimit: settings.dailyApiLimit || 20,
    });

    setChatLoading(false);
    setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[1px] flex justify-end"
      onClick={onClose}
    >
      <aside
        className="w-[350px] max-w-[92vw] h-full bg-[var(--bg-surface)] border-l border-[var(--border-soft)] shadow-2xl flex flex-col animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Đầu ngăn kéo */}
        <div className="safe-top p-4 border-b border-[var(--border-soft)] bg-[var(--bg-paper)]/70 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <MascotSVG
                type={settings.mascot}
                mood={hintLevel > 0 ? 'thinking' : 'normal'}
                accessory={equippedAccessory}
                size={54}
                className="shrink-0"
              />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-[var(--text-main)] truncate">
                  Trợ giảng {mascotInfo.shortName}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Gợi ý từng bước cho {childName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="touch-target rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              aria-label="Đóng trợ giảng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--border-soft)]">
            <button
              type="button"
              onClick={() => {
                playTap();
                setSubTab('hint');
              }}
              className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                subTab === 'hint' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              Gợi ý &amp; Đổi đề
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setSubTab('ask');
              }}
              className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                subTab === 'ask' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Chụp vở / Hỏi
            </button>
          </div>
        </div>

        <div className="flex-1 soft-scroll p-4 space-y-5 safe-bottom">
          {/* TAB 1: GỢI Ý 3 BƯỚC + SINH ĐỀ MỚI + CHỌN BẬC */}
          {subTab === 'hint' && (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Gợi ý từng bước (Offline)
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                    Bước {hintLevel}/3
                  </span>
                </div>

                {hintLevel === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-paper)] p-4 text-center space-y-3">
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      Mở từng bước gợi ý nhỏ để {childName} tự suy luận mà chưa lộ đáp án ngay nhé!
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onRevealNextHint();
                      }}
                      className="touch-target px-4 rounded-xl bg-[var(--primary)] text-white text-sm font-bold inline-flex items-center gap-1.5"
                    >
                      <Lightbulb className="w-4 h-4" />
                      Mở gợi ý bước 1
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {revealed.map((h) => (
                      <div
                        key={h.level}
                        className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3.5 animate-gentle-pop"
                      >
                        <div className="text-[11px] font-extrabold text-[var(--primary-ink)] mb-1">
                          {h.label}
                        </div>
                        <p className="text-sm text-[var(--text-main)] leading-relaxed">{h.text}</p>
                      </div>
                    ))}

                    {hintLevel < 3 ? (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onRevealNextHint();
                        }}
                        className="touch-target w-full rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)] font-bold text-sm"
                      >
                        Mở thêm gợi ý bước {hintLevel + 1}
                      </button>
                    ) : !showSolution ? (
                      <div className="space-y-2">
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Câu mở hết 3 bước gợi ý sẽ tự ghi vào Sổ lỗi để {childName} ôn lại thật vững!
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            playTap();
                            setShowSolution(true);
                          }}
                          className="touch-target w-full rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-[var(--accent-ink)] font-bold text-sm flex items-center justify-center gap-1.5"
                        >
                          <Eye className="w-4 h-4" />
                          Xem cách giải chi tiết
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 p-3.5 text-sm text-[var(--text-main)] whitespace-pre-line leading-relaxed animate-gentle-pop">
                        {getFullExplanation(question, childName)}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Nút sinh đề Toán tương tự Offline (4 bậc, 100% kiểm chứng bằng JS) */}
              {onGenerateSimilar && (
                <div className="pt-3 border-t border-[var(--border-soft)] space-y-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Luyện thêm vô hạn (Offline)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onGenerateSimilar();
                      onClose();
                    }}
                    className="touch-target w-full rounded-2xl bg-[var(--bg-paper)] border-2 border-[var(--primary)]/40 hover:border-[var(--primary)] text-[var(--primary-ink)] font-extrabold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Sinh bài tương tự mới (Bậc {selectedLevel})
                  </button>
                </div>
              )}

              {showLevelSwitcher && onSelectLevel && (
                <div className="space-y-2.5 pt-3 border-t border-[var(--border-soft)]">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Đổi bậc độ khó
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {[1, 2, 3, 4].map((lv) => {
                      const meta = LEVEL_META[lv];
                      const active = selectedLevel === lv;
                      return (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => {
                            playTap();
                            onSelectLevel(lv);
                            onClose();
                          }}
                          className={`min-h-[46px] px-3.5 py-2 rounded-2xl border text-left flex items-center justify-between gap-2 transition ${
                            active
                              ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary-ink)]'
                              : 'bg-[var(--bg-paper)] border-[var(--border-soft)] text-[var(--text-main)]'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-extrabold">
                              {meta.shortName} — {meta.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)]">{meta.desc}</div>
                          </div>
                          <span className="shrink-0 text-xs font-extrabold px-2 py-0.5 rounded-full bg-[var(--warning-bg)] text-[var(--warning-ink)] border border-[var(--warning-border)] tabular-nums">
                            +{meta.stars} ⭐
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: CHỤP ẢNH VỞ GIẤY & HỎI THÊM (GEMINI BYOK TÙY CHỌN) */}
          {subTab === 'ask' && (
            <div className="flex flex-col gap-3 h-full">
              {!hasKey && (
                <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3.5 text-xs text-[var(--text-secondary)] space-y-2 leading-relaxed">
                  <p>
                    Tính năng chụp ảnh vở giấy cần Gemini API Key miễn phí 0 đồng (chưa gắn thẻ thanh toán). Không nhập Key vẫn dùng 100% chế độ Offline thoải mái!
                  </p>
                  {onOpenParentAI && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenParentAI();
                      }}
                      className="text-xs font-extrabold text-[var(--primary-ink)] underline"
                    >
                      Mở Góc phụ huynh → Quản lý đề &amp; AI
                    </button>
                  )}
                </div>
              )}

              <div className="flex-1 space-y-2.5">
                {messages.length === 0 ? (
                  <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    Bấm biểu tượng <strong>Máy ảnh</strong> để chụp bài làm trên vở ô ly (ảnh tự thu nhỏ gọn trước khi gửi). {mascotInfo.shortName} sẽ gợi ý dịu dàng để {childName} tự tìm ra chỗ sai!
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl p-3 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-[var(--primary-soft)] text-[var(--text-main)] ml-4'
                          : 'bg-[var(--bg-paper)] border border-[var(--border-soft)] text-[var(--text-main)] mr-2'
                      }`}
                    >
                      {m.preview && (
                        <img
                          src={m.preview}
                          alt="Ảnh vở bài tập"
                          className="w-full max-h-36 object-cover rounded-xl mb-2 border border-[var(--border-soft)]"
                        />
                      )}
                      <p className="whitespace-pre-line">{m.text}</p>
                    </div>
                  ))
                )}
                {chatLoading && (
                  <div className="rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-soft)] p-3 text-xs text-[var(--text-secondary)] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />
                    Đang xem bài giúp {childName}...
                  </div>
                )}
              </div>

              {pendingPhoto && (
                <div className="relative self-start">
                  <img
                    src={pendingPhoto.dataUrl}
                    alt="Ảnh đã nén"
                    className="h-16 w-20 object-cover rounded-xl border border-[var(--primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setPendingPhoto(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[var(--text-main)] text-[var(--bg-surface)] flex items-center justify-center"
                    aria-label="Bỏ ảnh"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSendAsk} className="flex items-center gap-1.5 pt-1">
                {settings.enablePhotoHomework !== false && (
                  <>
                    <input
                      ref={photoRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoPick}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        photoRef.current?.click();
                      }}
                      className="touch-target rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--primary-ink)] flex items-center justify-center shrink-0"
                      title="Chụp hoặc chọn ảnh bài tập vở giấy"
                      aria-label="Chụp ảnh bài tập"
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                  </>
                )}
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Hỏi bạn đồng hành..."
                  className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm text-[var(--text-main)] focus:outline-none focus:border-[var(--primary)]"
                />
                <button
                  type="submit"
                  disabled={chatLoading || (!chatInput.trim() && !pendingPhoto)}
                  className="touch-target rounded-xl bg-[var(--primary)] disabled:opacity-45 text-white flex items-center justify-center shrink-0"
                  aria-label="Gửi"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
