<div align="center">

  <img src="./assets/icon-192.png" alt="CleanBox Icon" width="84" height="84" />

  <h1>CleanBox</h1>

  <p>
    <strong>Bộ 24 công cụ xử lý văn bản, hình ảnh, PDF, QR/VietQR, dữ liệu &amp; tệp ZIP — 100% offline, không CDN</strong>
  </p>

  <p>
    <a href="https://vietanhnguyenkhac29-tech.github.io/CleanBox/">Website CleanBox</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Phiên_bản-v3.2.1-0284C7?style=flat-square" alt="Version" />
    <img src="https://img.shields.io/badge/Android-APK_Offline-10B981?style=flat-square" alt="Android APK" />
    <img src="https://img.shields.io/badge/Hoạt_động-100%25_Offline-10B981?style=flat-square" alt="Offline Ready" />
    <img src="https://img.shields.io/badge/CDN-Zero_CDN-0D9488?style=flat-square" alt="Zero CDN" />
    <img src="https://img.shields.io/badge/Xử_lý-Client--side-0EA5E9?style=flat-square" alt="Client-side" />
  </p>

</div>

---

## ✨ Giới thiệu

**CleanBox v3.2.1** là bộ hộp công cụ web &amp; ứng dụng Android (APK) đa năng chạy hoàn toàn cục bộ — **không cần Internet, không phụ thuộc CDN bên thứ ba, không quảng cáo và không gửi dữ liệu ra máy chủ**.

Toàn bộ giao diện CSS, thư viện PDF (`jsPDF`), thư viện QR (`QRCodeJS`) và biểu tượng PWA đều được đóng gói cục bộ trong repo. Bạn có thể mở trực tiếp `index.html` hoặc cài như ứng dụng PWA để dùng ngay cả khi mất mạng.

---

## 🎯 Điểm mới ở v3.2.1

- **Tối ưu mượt mà 60–120fps:** Loại bỏ `background-attachment: fixed` và cắt giảm hơn 90% lớp GPU `backdrop-filter` dư thừa trên 24 thẻ trang chủ (chỉ giữ glass blur nhẹ cho header/bottom dock/modal); thêm `@media (hover: hover)` chống dính hover trên màn hình cảm ứng và `prefers-reduced-transparency`.
- **Tối ưu xử lý ảnh thời gian thực:** Chuyển **Che mờ nhạy cảm** sang preview-canvas (`rAF` + fallback Blur cho Safari/WebView cũ), **Cắt & Xoay ảnh** xoay preview mượt rồi tái tạo gốc khi xuất, **Ghép ảnh** có polyfill `roundRect` + `rAF`, sửa rò rỉ bộ nhớ `ObjectURL` ở Watermark/EXIF và chặn vòng lặp vô hạn khi gặp JPEG hỏng.
- **Tương thích mọi thiết bị & màn hình:** Thêm `touch-action: none` cho `#picker-canvas`/`#crop-canvas`/`#redact-canvas`, `safe-area-inset` đủ 4 cạnh (Dynamic Island, tai thỏ, màn hình ngang, gập), chấp nhận ảnh không có MIME trên một số trình quản lý file Android, tự đồng bộ Dark Mode theo hệ thống, tạm dừng đồng hồ Unix khi ẩn tab.
- **Phát hành Android APK chính thức:** Bổ sung ứng dụng Android WebView (`WebViewAssetLoader` `https://appassets.androidplatform.net/` — offline 100%, hỗ trợ đầy đủ Web Crypto SHA-256/512, chọn file, lưu tệp vào `Downloads/`, nút Back Android & thanh trạng thái Light/Dark) kèm workflow GitHub Actions tự động build APK.

## ✨ Điểm mới nổi bật từ v3.2.0

- **Offline 100% thật sự (Zero CDN):** Đã loại bỏ hoàn toàn Tailwind Play CDN, Google Fonts và CDN ngoài; toàn bộ asset được đóng gói local trong `assets/` và `vendor/` và pre-cache bởi `sw.js` (`cleanbox-cache-v3.2.1`).
- **Giao diện Celestial Aurora &amp; Responsive hoàn chỉnh:** Phối màu đa lớp đồng bộ theo logo mới (Azure / Indigo / Glacial Teal), Glassmorphism, Bento Grid 2 cột trên điện thoại, Floating Glass Bottom Dock (icon SVG + `safe-area`), chống zoom iOS Safari (`16px` input trên mobile).
- **Kiến trúc module hóa sạch sẽ:** Tách khỏi file monolith 5.000 dòng thành các module rõ ràng (`js/core.js`, `js/tools-text.js`, `js/tools-image.js`, `js/tools-util.js`, `assets/styles.css`), loại bỏ toàn bộ inline `onclick`/`oninput`.
- **UI/UX hiện đại &amp; trực quan:**
  - **Trang chủ Bento Grid** với mục **Đã ghim (★)** và **Dùng gần đây (↺)**.
  - **Command Palette (`Ctrl + K`)** tìm nhanh mọi công cụ, hỗ trợ tìm không dấu.
  - **Thu gọn Sidebar** trên desktop, **Bottom Navigation + Drawer** trên mobile.
  - **Đồng bộ URL Hash** (`#vietqr-generator`, `#image-crop`...) — F5 không mất công cụ đang mở, dễ bookmark &amp; chia sẻ.
  - **Tự động nhận diện Dark Mode hệ thống** (`prefers-color-scheme`) kèm nút chuyển thủ công.
  - **Kéo thả toàn màn hình (Global Drag Overlay)** và **dán ảnh `Ctrl + V` trên mọi công cụ ảnh**.
  - **Toast thông minh có nút Hoàn tác** khi xóa văn bản hoặc ghi chú.
  - **Liên kết chuỗi công cụ (Tool Chaining):** chuyển nhanh văn bản/ảnh sang công cụ tiếp theo chỉ với 1 chạm.
- **PWA hoàn chỉnh:** Bổ sung `favicon.ico`, `favicon-96x96.png`, `apple-touch-icon.png` (180×180), PNG icons `192×192` / `512×512` và thông báo khi có phiên bản Service Worker mới.

---

## 🛠️ Danh sách 24 công cụ

### 📝 Nhóm Văn bản (8 công cụ)
| Công cụ | Mô tả chức năng |
| :--- | :--- |
| **Dọn rác văn bản** | Gộp dòng lỗi PDF **thông minh** (giữ nguyên danh sách bullet &amp; đoạn trống), xóa ký tự ẩn zero-width, chuẩn hóa dấu nháy, xóa khoảng trắng thừa, bỏ dấu tiếng Việt, mẫu thử, Undo/Redo &amp; chuyển nhanh sang công cụ khác. |
| **Chuyển kiểu chữ** | `IN HOA`, `in thường`, **Title Case chuẩn Unicode tiếng Việt** (kể cả sau dấu ngoặc), `Sentence case`, `camelCase`, `PascalCase`, `snake_case`, `url-slug` và `CONSTANT_CASE`. |
| **Ghi chú nhanh (.txt / .md)** | **Hỗ trợ nhiều ghi chú song song**, tìm kiếm nhanh, tự động lưu cục bộ (`safeStorage`), **Hoàn tác khi xóa nhầm**, thống kê từ/ký tự và tải `.txt` / `.md`. |
| **Tìm &amp; Thay thế** | Tìm kiếm thường hoặc Regex (có cảnh báo mẫu dễ gây chậm ReDoS), **Tìm tiếp**, **Thay từng kết quả**, **Thay thế tất cả**, **tô sáng vị trí khớp** và Undo/Redo. |
| **Lọc &amp; Sắp xếp dòng** | Xóa dòng trùng (tùy chọn bỏ qua HOA/thường), sắp xếp tiếng Việt `A → Z` / `Z → A` / theo độ dài, xáo trộn ngẫu nhiên, đánh số thứ tự, thêm tiền tố/hậu tố và Trim từng dòng. |
| **So sánh văn bản (Diff)** | Chế độ **Gộp (Unified)** và **2 cột song song (Side-by-Side)**, **tô màu chi tiết từng từ bị đổi**, bỏ qua khoảng trắng hoặc HOA/thường, đảo Cũ ↔ Mới. |
| **Trích xuất dữ liệu** *(Mới)* | Tự động rút **Email, Số điện thoại VN, URL, Hashtag, Số/Tiền** từ văn bản dài, tự lọc trùng và xuất `.txt` / `.csv`. |
| **Tạo mật khẩu mạnh** *(Mới)* | Sinh mật khẩu ngẫu nhiên an toàn bằng `crypto.getRandomValues` hoặc **Passphrase dễ nhớ**, thanh đo entropy bit, loại ký tự dễ nhầm (`0/O/l/I/1`), tạo hàng loạt 1–20 mật khẩu. |

### 🖼️ Nhóm Ảnh &amp; File (9 công cụ)
| Công cụ | Mô tả chức năng |
| :--- | :--- |
| **Nén &amp; Đổi đuôi ảnh** | Nén hàng loạt sang `WebP` / `JPG` / `PNG`, **thumbnail xem trước**, **thanh kéo so sánh Before/After**, thanh tiến trình, xóa lẻ từng ảnh, cảnh báo khi chọn PNG và tải gói `.zip` offline. |
| **Đổi kích thước ảnh** | Resize pixel kèm khóa tỷ lệ gốc, hỗ trợ `Ctrl + V` và **preset nhanh** (`50%`, `75%`, `1920×1080`, `1280×720`, `1080×1080`, `1200×630`). |
| **Gộp ảnh thành PDF** | Dùng `ObjectURL` tiết kiệm RAM, **kéo thả sắp xếp thứ tự trang**, xoay `90°`, tùy chọn khổ A4 / vừa khít, lề trang, chất lượng nén (Nhẹ / Cân bằng / Cao) và fallback in sạch. |
| **Cắt &amp; Xoay ảnh** | **8 tay nắm kéo thả từng góc/cạnh**, **xoay góc tự do (`-180° → +180°`)**, xoay nhanh `90°`, lật ngang/dọc, **preset tỷ lệ** (`1:1`, ảnh thẻ `3:4` / `4:6`, `4:3`, `16:9`, `9:16`) và nhập kích thước xuất (W×H). |
| **Đóng dấu ảnh (Watermark)** | Đóng dấu chữ hoặc logo PNG trong suốt, tùy chỉnh vị trí, lặp chéo, độ mờ, kích thước, **góc xoay &amp; khoảng cách lặp**, render mượt qua `requestAnimationFrame` không giật trên ảnh 4K. |
| **Che mờ nhạy cảm** *(Mới)* | Kéo chuột/chạm tay vẽ vùng **Ô vuông (Pixelate), Làm mờ (Blur) hoặc Hộp màu đặc** lên CCCD, SĐT, số tài khoản, khuôn mặt; có Undo và tự xóa metadata khi xuất. |
| **Ghép ảnh &amp; CCCD A4** *(Mới)* | Ghép 2–6 ảnh theo bố cục ngang, dọc, lưới `2×2` hoặc **Preset CCCD 2 mặt canh giữa khổ A4**, chỉnh khoảng cách, bo góc, màu nền và chuyển thẳng sang PDF. |
| **Xóa Metadata / EXIF ảnh** *(Mới)* | Phát hiện khối `EXIF (APP1)`, dấu hiệu `GPS`, `XMP`, `ICC` trong ảnh JPEG và tái mã hóa ảnh sạch hoàn toàn trước khi chia sẻ. |
| **Lấy mã màu từ ảnh** | Hỗ trợ `Ctrl + V`, **kính lúp soi từng pixel (Loupe)**, hiển thị `HEX` / `RGB` / `RGBA` / `HSL`, **tự trích xuất bảng màu chủ đạo (6 màu)** và **EyeDropper API** (Chrome/Edge). |

### 🧰 Nhóm Tiện ích &amp; Dữ liệu (7 công cụ)
| Công cụ | Mô tả chức năng |
| :--- | :--- |
| **Tạo mã QR tĩnh** | Tạo live offline bằng `vendor/qrcode.min.js` cho link/văn bản hoặc Wi-Fi (**hỗ trợ mạng ẩn**), **cảnh báo độ tương phản thấp**, copy ảnh QR trực tiếp và tải `.png`. |
| **Tạo mã VietQR** *(Mới)* | Tạo mã QR chuyển khoản cho 24 ngân hàng Việt Nam theo **chuẩn EMVCo / VietQR (CRC16-CCITT)** 100% offline, không gọi API ngoài. |
| **Chuyển đổi JSON / CSV** | Làm đẹp, thu gọn, **báo lỗi rõ dòng/cột**, chọn dấu phân cách (`,` / `;` Excel VN / `Tab` Google Sheets), **flatten object lồng nhau**, tự ép kiểu, **xem dạng Bảng**, copy Markdown table, mở file `.json`/`.csv` và Undo/Redo. |
| **Mã hóa / Hash / JWT** *(Mới)* | `Base64` (chuẩn UTF-8 tiếng Việt), `URL Encode/Decode`, `HTML Escape/Unescape`, giải mã `JWT` cục bộ (hiển thị hạn `exp`) và băm `SHA-256` / `SHA-512` qua Web Crypto API. |
| **Thời gian &amp; Ngày tháng** *(Mới)* | Quy đổi `Unix Timestamp` (giây/ms) ↔ giờ Việt Nam (`UTC+7`) live và tính khoảng cách giữa 2 ngày (tổng ngày, số tuần, **ngày làm việc T2–T6**). |
| **Chuyển đổi đơn vị nhanh** | Tách rõ **Nhị phân (`1024` — KiB/MiB/GiB/TiB)** và **Hệ SI (`1000` — KB/MB/GB/TB)**, CSS (`px/rem/em/pt/%`), Nhiệt độ (`°C/°F/K`) và Độ dài (`mm/cm/m/km/inch/ft`). |
| **Nén &amp; Xem file ZIP** *(Mới)* | Đóng gói nhiều tệp bất kỳ thành `.zip` hoặc **mở xem &amp; giải nén lẻ** file bên trong `.zip` (Store &amp; Deflate) hoàn toàn offline. |

---

## 📁 Cấu trúc dự án

```text
CleanBox/
├── index.html              # App shell sạch (không CDN, không inline JS)
├── favicon.ico             # Favicon chuẩn cho trình duyệt
├── manifest.json           # Cấu hình PWA (PNG 96/180/192/512)
├── sw.js                   # Service Worker v3.2.1 (pre-cache toàn bộ asset local)
├── README.md
├── assets/
│   ├── styles.css          # Design system thuần CSS + Dark Mode + Responsive
│   ├── favicon-96x96.png
│   ├── apple-touch-icon.png
│   ├── icon-192.png
│   └── icon-512.png
├── vendor/
│   ├── jspdf.umd.min.js    # Thư viện xuất PDF đóng gói cục bộ
│   └── qrcode.min.js       # Thư viện tạo mã QR đóng gói cục bộ
└── js/
    ├── core.js             # Router hash, Ctrl+K, Pin/Recent, Toast Undo, Zip, Dropzone
    ├── tools-text.js       # 8 công cụ nhóm Văn bản
    ├── tools-image.js      # 9 công cụ nhóm Ảnh & PDF
    └── tools-util.js       # 7 công cụ nhóm Tiện ích & Dữ liệu
```

---

## 🚀 Cách sử dụng &amp; Phím tắt

1. Mở trực tiếp tệp `index.html` bằng trình duyệt (Chrome, Edge, Safari, Firefox...) — hoạt động tốt cả khi mở cục bộ (`file://`) lẫn triển khai trên GitHub Pages (`https://`).
2. Dùng `Ctrl + K` để mở nhanh **Command Palette** và tìm công cụ.
3. Dùng `Ctrl + V` ở bất kỳ công cụ ảnh nào để dán ảnh từ clipboard.
4. Bấm `Esc` để đóng modal/drawer hoặc menu tìm kiếm.
5. Bấm **★** bên cạnh tên công cụ ở menu trái để ghim vào đầu danh sách.

### Khôi phục phiên bản trước (Git)
Trước khi nâng cấp lên v3.2.0, các phiên bản trước đã được sao lưu ở tag `v2.0-backup` và `v3.0-backup`:
```bash
git checkout v3.0-backup
# hoặc bản v2.0:
git checkout v2.0-backup
```

---

## 🔐 Ghi chú riêng tư &amp; bảo mật

- Toàn bộ xử lý văn bản, ảnh, PDF, ZIP, QR/VietQR và băm SHA diễn ra **100% trong bộ nhớ trình duyệt**.
- Chỉ các cài đặt giao diện (theme, danh sách ghim, công cụ gần đây, ghi chú nhanh) được lưu cục bộ trong `localStorage` của trình duyệt và có thể xóa bất cứ lúc nào.
