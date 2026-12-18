import React, { useState, useMemo } from 'react';
import { X, Search, CheckCircle2, BookOpen } from 'lucide-react';
import { playTap } from '../../engines/soundEngine.js';

/**
 * Ngăn kéo Mục lục & Tìm nhanh chương / số trang (ẩn mặc định, trượt từ trái).
 * Chạm vùng ngoài để đóng lại ngay.
 */
export default function TocDrawer({
  open,
  tracks,
  currentSpreadIndex,
  completedPages,
  onClose,
  onJumpToSpread,
}) {
  const [query, setQuery] = useState('');

  const flatPages = useMemo(() => {
    const out = [];
    let idx = 0;
    (tracks || []).forEach((tr) => {
      (tr.pages || []).forEach((p) => {
        out.push({ ...p, trackId: tr.id, trackTitle: tr.title, spreadIndex: idx++ });
      });
    });
    return out;
  }, [tracks]);

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const numMatch = q.match(/^(?:trang\s*)?(\d+)$/i);
    if (numMatch) {
      const target = Number(numMatch[1]);
      return flatPages.filter((p) => p.pageLeft === target || p.pageRight === target);
    }
    return flatPages.filter((p) => {
      const hay = `${p.title} ${p.trackTitle} ${(p.keywords || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, flatPages]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (filteredMatches && filteredMatches.length > 0) {
      playTap();
      onJumpToSpread(filteredMatches[0].spreadIndex);
      setQuery('');
      onClose();
    }
  };

  let spreadCursor = 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[1px] flex"
      onClick={onClose}
    >
      <aside
        className="w-[320px] max-w-[86vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-soft)] shadow-2xl flex flex-col animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="safe-top p-4 border-b border-[var(--border-soft)] space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--primary)]" />
              <h2 className="text-base font-extrabold text-[var(--text-main)]">
                Mục lục &amp; Tìm trang
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="touch-target rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              aria-label="Đóng mục lục"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Gõ tên bài hoặc số trang (1–20)..."
              className="w-full h-11 pl-10 pr-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-soft)] text-sm text-[var(--text-main)] focus:outline-none focus:border-[var(--primary)]"
            />
          </form>
        </div>

        <nav className="flex-1 soft-scroll p-3.5 space-y-4 safe-bottom">
          {filteredMatches ? (
            filteredMatches.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)] px-2">
                Không tìm thấy trang phù hợp với &ldquo;{query}&rdquo;. Thử nhập số trang 1–20 hoặc từ khóa như &ldquo;đồng hồ&rdquo;, &ldquo;thám tử&rdquo; nhé!
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[var(--text-muted)] px-1">
                  Kết quả nhảy nhanh ({filteredMatches.length})
                </p>
                {filteredMatches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      onJumpToSpread(p.spreadIndex);
                      setQuery('');
                      onClose();
                    }}
                    className="w-full min-h-[48px] px-3 py-2.5 rounded-2xl bg-[var(--bg-paper)] hover:bg-[var(--primary-soft)] border border-[var(--border-soft)] text-left flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--text-main)] line-clamp-1">
                        {p.title}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] line-clamp-1">
                        {p.trackTitle}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-extrabold px-2 py-0.5 rounded-lg bg-[var(--primary)] text-white tabular-nums">
                      Tr.{p.pageLeft}–{p.pageRight}
                    </span>
                  </button>
                ))}
              </div>
            )
          ) : (
            (tracks || []).map((track) => {
              const items = (track.pages || []).map((p) => ({ ...p, spreadIndex: spreadCursor++ }));
              return (
                <div key={track.id} className="space-y-1.5">
                  <h3 className="text-xs font-extrabold text-[var(--primary-ink)] px-1 leading-snug">
                    {track.title}
                  </h3>
                  <div className="space-y-1">
                    {items.map((page) => {
                      const active = page.spreadIndex === currentSpreadIndex;
                      const done = completedPages.includes(page.id);
                      return (
                        <button
                          key={page.id}
                          type="button"
                          onClick={() => {
                            playTap();
                            onJumpToSpread(page.spreadIndex);
                            onClose();
                          }}
                          className={`w-full min-h-[46px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition ${
                            active
                              ? 'bg-[var(--primary-soft)] border border-[var(--primary)]/40 text-[var(--primary-ink)] font-bold'
                              : 'hover:bg-[var(--bg-paper)] text-[var(--text-secondary)] border border-transparent'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 tabular-nums ${
                              active
                                ? 'bg-[var(--primary)] text-white'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            {page.pageLeft}–{page.pageRight}
                          </span>
                          <span className="text-xs leading-snug flex-1 line-clamp-2">{page.title}</span>
                          {done && <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </nav>
      </aside>
    </div>
  );
}
