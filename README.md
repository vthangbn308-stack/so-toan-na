# Sổ Toán của Na — PWA Học Toán Lớp 2 Tư Duy & Nâng Cao trên iPad

**Sổ Toán của Na** là ứng dụng web học tập dạng **PWA (Progressive Web App)** miễn phí 100%, chạy thuần trên trình duyệt (static frontend, không cần backend), tối ưu đặc biệt cho **iPad** (thêm thẳng ra Màn hình chính, chạy toàn màn hình và hoạt động mượt khi Offline).

---

## Tính năng nổi bật

- **Tập trung 100% Toán Lớp 2 (Kết nối tri thức + Tư duy nâng cao):**
  - 4 mạch kiến thức, 20 trang lý thuyết kèm hình minh họa SVG chính xác 100% (`TenFrameSVG`, `BarModelSVG` sơ đồ đoạn thẳng 2 bước, `ClockSVG`, đường gấp khúc, cân thăng bằng, đếm hình ghép), 52 câu hỏi khởi tạo + **Bộ sinh đề Toán 4 bậc vô hạn Offline** có hàm `verifyMathQuestion()` tự kiểm chứng đáp án bằng JavaScript.
  - **4 Bậc độ khó & Kinh tế Sao công bằng:**
    - Bậc 1 *Khởi động* (`+1 ⭐`), Bậc 2 *Thành thạo* (`+2 ⭐` — mặc định cho Na), Bậc 3 *Chinh phục* (`+3 ⭐`), Bậc 4 *Thám tử ⭐* (`+5 ⭐`).
    - Tự gợi ý lên bậc khi bé giải đúng 3 câu liên tiếp không cần gợi ý.
    - **Chống cày bài dễ:** Câu đã làm đúng ở phiên trước làm lại tối đa `+1 ⭐` với trần `5 ⭐/ngày`; riêng tự sửa câu trong **Sổ lỗi sai** thưởng đậm **`+3 ⭐`**.
- **Giao diện "Một màn hình — Một việc chính" chống rối mắt:**
  - **Trang chủ 4 thẻ lớn** + thanh **Hũ Sao Mục Tiêu** và nút bật nhanh **Đêm Sepia** bảo vệ mắt buổi tối.
  - **Màn hình Học tập trung (~85% diện tích):** thanh trên rút gọn đúng 4 thành phần (`← Trang chủ` | `Tên chương + tiến độ` | `⭐ Sao` | `⋯`), 2 ngăn kéo *Mục lục & Tìm trang* và *Trợ giảng* ẩn gọn mặc định, dùng **NumPad tích hợp** để bàn phím ảo iPadOS không bật lên che đề bài.
- **6 Dạng tương tác Toán chuyên sâu + Bảng nháp ô ly Canvas 2D:**
  1. **Vượt đá qua sông** (*PathQuestGame* — hỗ trợ tự nhập số qua NumPad)
  2. **Cô giáo nhí tìm lỗi sai** (*SpotMistakeGame*)
  3. **Đặt tính dọc có nhớ** (*ColumnMathGame* — điền từng hàng & bật nút *"Nhớ 1 / Mượn 1"*)
  4. **Xoay kim đồng hồ** (*InteractiveClockGame* — kéo kim bằng ngón tay hoặc chỉnh bước 15 phút)
  5. **Tương tác Ten-Frame & Sơ đồ đoạn thẳng** (*VisualModelGame* — giải toán lời văn 2 bước trực tiếp trên sơ đồ)
  6. **Cửa hàng nhỏ mua bán & Ghép cặp biểu thức** (*ShopAndMatchGame* — hỗ trợ cả kéo thả Pointer Events & chạm chọn 2 thẻ)
  - **Bảng nháp ô ly (`ScratchpadDrawer`):** mở ngay cạnh đề bài bằng ngón tay/Apple Pencil mà không làm mất tiến độ câu đang giải.
- **Sổ lỗi sai, Nhắc nghỉ mắt & Hệ thống thưởng 4 tầng:**
  - **Sổ lỗi sai & Ôn nhanh 3 phút:** lặp lại ngắt quãng chu kỳ `1 → 3 → 7 ngày` đến khi tốt nghiệp khỏi sổ lỗi.
  - **Nhắc nghỉ mắt nhẹ nhàng:** mặc định sau 20 phút (tùy chỉnh 15/20/25/30 phút hoặc tắt, không khóa cứng màn hình, thưởng `+2 ⭐ Đôi mắt khỏe`).
  - **Thưởng 4 tầng:** Tầng 1 (*Phụ kiện nhân vật & Đồ trang trí Phòng đọc SVG*), Tầng 2 (*4 cảnh cửa sổ thời tiết & mở khóa Bảng màu*), Tầng 3 (*Phiếu đổi quà ngoài đời chỉ trừ sao khi phụ huynh duyệt bằng PIN*), Tầng 4 (*Hộ chiếu Tem thành tựu chỉ mở bằng nỗ lực*).
- **Quản trị đề 0 đồng trong Góc phụ huynh (PIN mặc định `2026`):**
  - Báo cáo học tập 10 giây (số câu tuần này, streak, 2 dạng hay nhầm nhất, danh sách Sổ lỗi sai).
  - **Bộ tạo Prompt Copy–Paste JSON 0 đồng** (không cần API key) + **Tùy chọn Gemini BYOK** (lưu cục bộ `localStorage`, tự tải model thực tế, nén ảnh vở giấy ≤ 1024px, tự fallback Offline khi mất mạng hoặc lỗi `429`).
  - **Sao lưu & Khôi phục toàn bộ tiến độ (.json)** kết hợp `IndexedDB` + `navigator.storage.persist()`.

---

## 1. Cách chạy thử & kiểm tra giao diện iPad trên Windows

### Bước 1: Cài Node.js
- Cài **Node.js (LTS ≥ 18)** từ [https://nodejs.org](https://nodejs.org) (nếu máy chưa có).

### Bước 2: Chạy ứng dụng cục bộ bằng PowerShell
```powershell
cd so-toan-na
npm install
npm run dev
```
Mở đường dẫn `http://localhost:5173` bằng **Google Chrome** hoặc **Microsoft Edge**.

### Bước 3: Giả lập màn hình iPad trên Chrome DevTools
1. Nhấn **`F12`** (hoặc `Ctrl + Shift + I`) để mở Chrome DevTools.
2. Nhấn **`Ctrl + Shift + M`** để bật chế độ giả lập thiết bị.
3. Ở thanh chọn thiết bị phía trên, chọn **`iPad Air`** hoặc **`iPad Pro`**.
4. Bấm nút **Xoay màn hình (Rotate)** để kiểm tra cả **iPad nằm ngang** và **iPad xoay dọc** (thử bấm NumPad, mở Bảng nháp ô ly, xoay kim đồng hồ, kéo thả ghép cặp và chuyển Đêm Sepia).

### Kiểm tra bản đóng gói Production + PWA Offline
```powershell
npm run build
npm run preview
```

---

## 2. Cách đưa lên mạng miễn phí (Deploy)

Vì ứng dụng là **static frontend 100%**, bạn có thể deploy miễn phí có sẵn HTTPS (bắt buộc để cài PWA trên iPad).

### Cách A: Cloudflare Pages (Khuyên dùng — cực nhanh, miễn phí)
1. Đẩy thư mục `so-toan-na` lên 1 repository trên **GitHub**.
2. Vào [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Chọn repository và điền:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Nhấn **Save and Deploy**. Sau ~1 phút bạn sẽ có địa chỉ HTTPS dạng `https://so-toan-cua-na.pages.dev`.

### Cách B: GitHub Pages (Miễn phí — tự động deploy qua GitHub Actions)
1. Đẩy mã nguồn lên GitHub (giả sử tên repo là `so-toan-na`).
2. Workflow `.github/workflows/deploy.yml` sẽ tự động đặt `VITE_BASE_PATH="/<ten-repo>/"`, chạy `npm run build` và xuất bản thư mục `dist/`.
3. Trong repository trên GitHub, mở **Settings → Pages → Build and deployment → Source** chọn **GitHub Actions**.

---

## 3. Cách mở rộng thêm gói đề 0 đồng (2 cách)

### Cách 1: Copy–Paste Prompt JSON (0 đồng tuyệt đối, không cần API Key)
1. Vào **Góc phụ huynh** (PIN mặc định **`2026`**) → tab **Quản lý đề & AI**.
2. Ở mục **1. Bộ tạo Prompt Copy–Paste JSON**: chọn Mạch kiến thức, Bậc độ khó (1–4) và Số câu (10 hoặc 15) → bấm **Sao chép Prompt**.
3. Dán đoạn Prompt vào **Gemini Web** miễn phí (`gemini.google.com`) để lấy khối JSON kết quả.
4. Dán khối JSON đó vào mục **2. Nhập gói đề JSON** → bấm **Kiểm chứng & Lưu gói đề vào máy**. Hệ thống tự kiểm duyệt cấu trúc và chạy `verifyMathQuestion()` kiểm chứng lại mọi phép tính Toán bằng JavaScript trước khi lưu offline vào IndexedDB.

### Cách 2: Tùy chọn Gemini BYOK (tạo trực tiếp trong app & chụp ảnh vở giấy)
1. Truy cập [Google AI Studio](https://aistudio.google.com/apikey) và tạo 1 API Key miễn phí.
2. **LƯU Ý ĐỂ ĐẢM BẢO 0 ĐỒNG TUYỆT ĐỐI:** **KHÔNG gắn thẻ thanh toán (Billing)** vào dự án Google Cloud chứa API Key đó. Khi chưa gắn thẻ, Google chỉ chạy trong hạn mức Free Tier và tự dừng (lỗi `429`) khi chạm trần, không bao giờ phát sinh chi phí.
3. Trong **Góc phụ huynh → Quản lý đề & AI → mục 3. Tùy chọn Gemini BYOK**: dán API Key → bấm **Tải danh sách model** → chọn model nhóm **Flash / Hydrogen**.
4. Key chỉ lưu cục bộ trong `localStorage` của trình duyệt trên chiếc iPad đó (không nhúng code, không xuất ra file sao lưu). Khi mất mạng hoặc chạm giới hạn `429`, ứng dụng tự động chuyển sang chế độ Offline mượt mà.

---

## 4. Cách thêm Sổ Toán của Na ra Màn hình chính iPad (Chạy toàn màn hình & Offline)

1. Mở trình duyệt **Safari** trên iPad (bắt buộc dùng Safari trên iPadOS để cài PWA).
2. Truy cập đường dẫn HTTPS bạn vừa deploy (vd: `https://so-toan-cua-na.pages.dev`).
3. Đợi trang tải đầy đủ khoảng 3–5 giây để Service Worker lưu bộ nhớ đệm offline.
4. Chạm nút **Chia sẻ (Share)** (biểu tượng ô vuông có mũi tên hướng lên ở thanh trên Safari).
5. Chọn **"Thêm vào Màn hình chính"** (*Add to Home Screen*) → đặt tên **`Sổ Toán`** → bấm **Thêm (Add)**.
6. Mở biểu tượng **Sổ Toán** từ Màn hình chính iPad — ứng dụng chạy toàn màn hình như app thật và học bình thường cả khi tắt Wi-Fi!

### Mẹo bật giọng đọc Tiếng Việt miễn phí trên iPad (chỉ đọc khi bé bấm loa)
- Vào **Cài đặt (Settings) → Trợ năng (Accessibility) → Nội dung được đọc (Spoken Content) → Giọng nói (Voices) → Tiếng Việt** → tải giọng **Linh** miễn phí của Apple.

---

## 5. Sao lưu dữ liệu định kỳ trên iPad
- Ứng dụng tự lưu dữ liệu vào `IndexedDB + localStorage` và yêu cầu lưu bền vững (`navigator.storage.persist()`).
- Để an toàn tuyệt đối khi đổi máy hoặc dọn sạch Safari, định kỳ vào **Góc phụ huynh → Quản lý đề & AI → mục 4. Sao lưu & Khôi phục** để xuất file `.json` lưu vào ứng dụng **Tệp (Files) / iCloud Drive** trên iPad.
