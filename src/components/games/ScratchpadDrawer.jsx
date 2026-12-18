import React, { useRef, useState, useEffect } from 'react';
import { X, Eraser, Trash2, Pencil } from 'lucide-react';
import { playTap } from '../../engines/soundEngine.js';

/**
 * Bảng nháp ô ly Canvas 2D (Mốc 2) mở ngay cạnh đề bài mà KHÔNG làm mất tiến độ câu đang làm.
 * - Vẽ bằng ngón tay hoặc Apple Pencil (Pointer Events, touch-action: none).
 * - 2 màu bút + Cục tẩy (destination-out giữ nguyên nền ô ly) + Nút xóa sạch.
 */
export default function ScratchpadDrawer({ open, warmSepia = false, onClose }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef(null);

  const [tool, setTool] = useState('pen1'); // 'pen1' | 'pen2' | 'eraser'

  // Khởi tạo độ phân giải Retina (DPR) khi mở lần đầu (giữ nguyên nét vẽ nếu chỉ ẩn/hiện)
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    const box = containerRef.current;
    if (!canvas || !box) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(box.clientWidth);
    const h = Math.floor(box.clientHeight);
    if (w <= 0 || h <= 0) return;

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      // Lưu tạm nét vẽ cũ nếu resize
      let snapshot = null;
      if (canvas.width > 0 && canvas.height > 0) {
        snapshot = document.createElement('canvas');
        snapshot.width = canvas.width;
        snapshot.height = canvas.height;
        snapshot.getContext('2d')?.drawImage(canvas, 0, 0);
      }
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      if (snapshot) {
        ctx.drawImage(snapshot, 0, 0, w, h);
      }
    }
  }, [open]);

  const getPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPtRef.current = pt;

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 22;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle =
        tool === 'pen2' ? '#E07A5F' : warmSepia ? '#EFE6D5' : '#2B303A';
      ctx.lineWidth = 3.2;
    }
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current || !lastPtRef.current || !canvasRef.current) return;
    const pt = getPoint(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 22;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle =
        tool === 'pen2' ? '#E07A5F' : warmSepia ? '#EFE6D5' : '#2B303A';
      ctx.lineWidth = 3.2;
    }
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClearAll = () => {
    playTap();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  const gridLineColor = warmSepia ? 'rgba(239, 230, 213, 0.12)' : 'rgba(107, 154, 132, 0.18)';

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Nền mờ rất nhẹ để Na vẫn liếc nhìn được đề bài bên trái */}
      <div className="absolute inset-0 bg-black/15" onClick={onClose} />

      <aside
        className={`absolute right-0 top-0 bottom-0 w-[390px] max-w-[92vw] bg-[var(--bg-surface)] border-l border-[var(--border-soft)] shadow-2xl flex flex-col transition-transform duration-250 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Thanh công cụ gọn: 2 màu bút + Cục tẩy + Xóa nhanh + Đóng */}
        <div className="safe-top px-3.5 py-3 border-b border-[var(--border-soft)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playTap();
                setTool('pen1');
              }}
              className={`touch-target px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                tool === 'pen1'
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                  : 'border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--text-secondary)]'
              }`}
              title="Bút mực chính"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/20"
                style={{ backgroundColor: warmSepia ? '#EFE6D5' : '#2B303A' }}
              />
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playTap();
                setTool('pen2');
              }}
              className={`touch-target px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                tool === 'pen2'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--text-secondary)]'
              }`}
              title="Bút màu nhấn"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-[#E07A5F]" />
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playTap();
                setTool('eraser');
              }}
              className={`touch-target px-3 rounded-xl border text-xs font-bold flex items-center gap-1 transition ${
                tool === 'eraser'
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                  : 'border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--text-secondary)]'
              }`}
              title="Cục tẩy"
            >
              <Eraser className="w-4 h-4" />
              <span className="hidden sm:inline">Tẩy</span>
            </button>

            <button
              type="button"
              onClick={handleClearAll}
              className="touch-target px-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--danger)] hover:bg-[var(--danger-soft)] flex items-center justify-center"
              title="Xóa sạch bảng nháp"
              aria-label="Xóa sạch bảng nháp"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="touch-target rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            aria-label="Đóng bảng nháp"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Vùng giấy kẻ ô ly dịu nhẹ + Canvas 2D */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden safe-bottom"
          style={{
            backgroundColor: 'var(--bg-paper)',
            backgroundImage: `linear-gradient(to right, ${gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridLineColor} 1px, transparent 1px)`,
            backgroundSize: '26px 26px',
          }}
        >
          <span className="absolute top-2.5 left-3 text-[11px] font-bold text-[var(--text-muted)] pointer-events-none select-none">
            Bảng nháp ô ly — viết bằng ngón tay hoặc bút
          </span>
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
            className="w-full h-full block cursor-crosshair"
          />
        </div>
      </aside>
    </div>
  );
}
