/* ==========================================================================
   CleanBox v3.2.1 — Core Engine (Shared Helpers, Router, Storage, Zip, UI)
   ========================================================================== */
(function () {
  "use strict";

  const ICONS = {
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    sparkle: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>',
    type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
    note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    list: '<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>',
    diff: '<rect width="8" height="16" x="2" y="4" rx="2"/><rect width="8" height="16" x="14" y="4" rx="2"/><path d="M6 9h.01"/><path d="M18 15h.01"/>',
    filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    resize: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
    pdf: '<path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M2 15h10"/><path d="m9 18 3-3-3-3"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    blur: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    eyeOff: '<path d="M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2"/><path d="M6.6 6.6A13.5 13.5 0 0 0 1 12s4 8 11 8a9.7 9.7 0 0 0 5.4-1.6"/><line x1="2" x2="22" y1="2" y2="22"/>',
    pipette: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
    qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M12 16v.01"/><path d="M16 12h1"/>',
    bank: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    code: '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    zip: '<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>',
    star: '<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>'
  };

  function svg(name, size = 16) {
    const path = ICONS[name] || ICONS.sparkle;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  const TOOLS = [
    // Văn bản
    { id: "text-cleaner", cat: "text", name: "Dọn rác văn bản", desc: "Gộp dòng PDF thông minh, xóa ký tự ẩn & khoảng trắng thừa.", icon: "sparkle", kw: "don rac pdf clean space dau tieng viet zero width" },
    { id: "case-converter", cat: "text", name: "Chuyển kiểu chữ", desc: "IN HOA, Title Case Unicode, camelCase, snake_case & URL Slug.", icon: "type", kw: "hoa thuong camel snake kebab slug pascal" },
    { id: "quick-note", cat: "text", name: "Ghi chú nhanh (.txt)", desc: "Nhiều ghi chú tự lưu cục bộ, tìm kiếm & tải .txt / .md.", icon: "note", kw: "ghi chu note txt md luu" },
    { id: "find-replace", cat: "text", name: "Tìm & Thay thế", desc: "Tìm tiếp, thay từng vị trí hoặc tất cả, tô màu kết quả khớp.", icon: "search", kw: "tim thay the find replace regex" },
    { id: "line-tools", cat: "text", name: "Lọc & Sắp xếp dòng", desc: "Xóa trùng, sắp xếp A–Z, theo độ dài, đánh số & thêm tiền/hậu tố.", icon: "list", kw: "loc trung sap xep sort dedupe danh so" },
    { id: "text-diff", cat: "text", name: "So sánh văn bản", desc: "Diff 1 hoặc 2 cột Side-by-Side, tô màu chi tiết từng từ đổi.", icon: "diff", kw: "so sanh diff compare" },
    { id: "data-extractor", cat: "text", name: "Trích xuất dữ liệu", desc: "Rút Email, SĐT, URL, Hashtag, số tiền & xuất CSV/TXT.", icon: "filter", badge: "Mới", kw: "trich xuat email sdt url hashtag extract" },
    { id: "password-gen", cat: "text", name: "Tạo mật khẩu mạnh", desc: "Ngẫu nhiên an toàn (Web Crypto), Passphrase & tạo hàng loạt.", icon: "key", badge: "Mới", kw: "mat khau password passphrase crypto" },

    // Ảnh & File
    { id: "image-compress", cat: "image", name: "Nén & Đổi đuôi ảnh", desc: "Nén WebP/JPG/PNG, xem trước Before/After & tải gói .zip.", icon: "image", kw: "nen anh compress webp jpg png zip" },
    { id: "image-resize", cat: "image", name: "Đổi kích thước ảnh", desc: "Resize pixel, preset nhanh (FHD/HD/50%), khóa tỷ lệ gốc.", icon: "resize", kw: "resize doi kich thuoc px" },
    { id: "image-to-pdf", cat: "image", name: "Gộp ảnh thành PDF", desc: "Kéo thả sắp xếp trang, xoay 90°, chọn chất lượng & xuất PDF.", icon: "pdf", kw: "pdf gop anh merge" },
    { id: "image-crop", cat: "image", name: "Cắt & Xoay ảnh", desc: "8 tay nắm kéo thả, xoay góc tự do, preset ảnh thẻ 3×4/4×6.", icon: "crop", kw: "cat xoay anh crop rotate anh the" },
    { id: "image-watermark", cat: "image", name: "Đóng dấu ảnh", desc: "Chữ hoặc logo mờ, xoay góc, lặp chéo mượt trên ảnh 4K.", icon: "shield", kw: "watermark dong dau ban quyen logo" },
    { id: "image-redact", cat: "image", name: "Che mờ nhạy cảm", desc: "Làm mờ Blur, ô vuông Pixelate hoặc che đen CCCD/SĐT.", icon: "blur", badge: "Mới", kw: "che mo blur pixelate cccd sdt an thong tin" },
    { id: "image-stitch", cat: "image", name: "Ghép ảnh / CCCD A4", desc: "Ghép 2–4 ảnh ngang/dọc/2×2 hoặc Preset 2 mặt CCCD khổ A4.", icon: "grid", badge: "Mới", kw: "ghep anh cccd cmnd collage a4" },
    { id: "image-exif", cat: "image", name: "Xóa Metadata / EXIF", desc: "Phát hiện & xóa sạch GPS, thông tin máy ảnh trước khi chia sẻ.", icon: "eyeOff", badge: "Mới", kw: "exif metadata gps xoa thong tin anh rieng tu" },
    { id: "color-picker", cat: "image", name: "Lấy mã màu từ ảnh", desc: "Kính lúp soi pixel, HEX/RGBA/HSL, trích xuất bảng màu & EyeDropper.", icon: "pipette", kw: "mau color picker hex rgb hsl palette" },

    // Tiện ích & Dữ liệu
    { id: "qr-generator", cat: "util", name: "Tạo mã QR tĩnh", desc: "Link, văn bản, Wi-Fi (hỗ trợ mạng ẩn), cảnh báo tương phản.", icon: "qr", kw: "qr code wifi link" },
    { id: "vietqr-generator", cat: "util", name: "Tạo mã VietQR", desc: "Tạo QR chuyển khoản ngân hàng VN chuẩn EMVCo 100% offline.", icon: "bank", badge: "Mới", kw: "vietqr ngan hang chuyen khoan stk emvco" },
    { id: "json-csv", cat: "util", name: "Chuyển đổi JSON / CSV", desc: "Format, xem dạng Bảng, phân cách ; / Tab, flatten & báo lỗi dòng.", icon: "code", kw: "json csv table excel format flatten" },
    { id: "crypto-tools", cat: "util", name: "Mã hóa / Hash / JWT", desc: "Base64 UTF-8, URL, HTML Entities, SHA-256/512 & đọc JWT local.", icon: "lock", badge: "Mới", kw: "base64 url encode html hash sha256 jwt" },
    { id: "date-time", cat: "util", name: "Thời gian & Ngày tháng", desc: "Unix Timestamp ↔ giờ VN & đếm ngày làm việc giữa 2 mốc.", icon: "clock", badge: "Mới", kw: "unix timestamp ngay gio dem ngay" },
    { id: "unit-converter", cat: "util", name: "Chuyển đổi đơn vị", desc: "Tách rõ KiB/MiB (1024) và KB/MB (1000), CSS, nhiệt độ, độ dài.", icon: "swap", kw: "don vi unit byte mb gb px rem" },
    { id: "zip-tool", cat: "util", name: "Nén & Xem file ZIP", desc: "Đóng gói nhiều file thành .zip hoặc đọc danh sách file bên trong.", icon: "zip", badge: "Mới", kw: "zip nen file giai nen archive" }
  ];

  const CAT_LABELS = {
    text: "Văn bản",
    image: "Ảnh & File",
    util: "Tiện ích & Dữ liệu"
  };

  /* -------------------- SAFE STORAGE -------------------- */
  const safeStorage = {
    get(key, fallback = null) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v;
      } catch {
        return fallback;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem(key, val);
        return true;
      } catch {
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },
    getJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    setJSON(key, obj) {
      return this.set(key, JSON.stringify(obj));
    }
  };

  /* -------------------- ESCAPE & HELPERS -------------------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeFilename(name, fallback = "cleanbox-file") {
    const cleaned = String(name || "")
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, "-")
      .replace(/\.{2,}/g, ".")
      .replace(/^\.+|\.+$/g, "")
      .trim()
      .slice(0, 120);
    return cleaned || fallback;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  function removeVietnameseAccents(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
  }

  /* -------------------- TOAST (CÓ PHÂN LOẠI + UNDO) -------------------- */
  function toast(message, type = "info", opts = {}) {
    const host = document.getElementById("toast-container");
    if (!host) return;
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    const iconChar = type === "success" ? "✓" : type === "warning" ? "⚠" : type === "error" ? "✕" : "ℹ";
    const span = document.createElement("span");
    span.textContent = `${iconChar}  ${message}`;
    el.appendChild(span);

    let timer;
    const dismiss = () => {
      clearTimeout(timer);
      el.remove();
    };

    if (typeof opts.onUndo === "function") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toast-undo";
      btn.textContent = opts.undoLabel || "Hoàn tác";
      btn.addEventListener("click", () => {
        opts.onUndo();
        dismiss();
      });
      el.appendChild(btn);
    }

    host.appendChild(el);
    while (host.children.length > 4) host.firstChild.remove();
    timer = setTimeout(dismiss, opts.duration || (opts.onUndo ? 5200 : 2600));
  }

  /* -------------------- COPY & DOWNLOAD -------------------- */
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast("Đã sao chép vào bộ nhớ tạm", "success");
    } catch {
      toast("Không thể sao chép tự động", "error");
    }
    ta.remove();
  }

  function copyText(text) {
    if (!text) {
      toast("Chưa có nội dung để sao chép", "warning");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast("Đã sao chép vào bộ nhớ tạm", "success"),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }

  function copyFrom(id) {
    const el = document.getElementById(id);
    if (!el) return;
    copyText(el.value);
  }

  async function copyCanvasImage(canvas) {
    if (!canvas) return;
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
      toast("Trình duyệt không hỗ trợ copy ảnh trực tiếp — hãy tải PNG", "warning");
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast("Đã sao chép ảnh vào bộ nhớ tạm", "success");
      } catch {
        toast("Không thể copy ảnh — trình duyệt chặn quyền clipboard", "warning");
      }
    }, "image/png");
  }

  function downloadBlob(blob, filename) {
    const safeName = sanitizeFilename(filename, "cleanbox-file");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
  }

  function downloadText(text, filename, mime = "text/plain;charset=utf-8") {
    if (!text) {
      toast("Chưa có nội dung để tải xuống", "warning");
      return;
    }
    downloadBlob(new Blob([text], { type: mime }), filename);
    toast("Đã lưu file " + sanitizeFilename(filename), "success");
  }

  function downloadFrom(id, filename) {
    const el = document.getElementById(id);
    if (!el || !el.value.trim()) {
      toast("Chưa có nội dung để tải xuống", "warning");
      return;
    }
    downloadText(el.value, filename);
  }

  /* -------------------- HISTORY MANAGER (UNDO / REDO THỐNG NHẤT) -------------------- */
  function createHistory(inputId, undoBtnId, redoBtnId, onChange) {
    const undoStack = [];
    const redoStack = [];
    const updateBtns = () => {
      const u = undoBtnId && document.getElementById(undoBtnId);
      const r = redoBtnId && document.getElementById(redoBtnId);
      if (u) u.disabled = undoStack.length === 0;
      if (r) r.disabled = redoStack.length === 0;
    };
    return {
      push(val) {
        if (undoStack.length && undoStack[undoStack.length - 1] === val) return;
        undoStack.push(val);
        if (undoStack.length > 40) undoStack.shift();
        redoStack.length = 0;
        updateBtns();
      },
      undo() {
        const el = document.getElementById(inputId);
        if (!el || !undoStack.length) return;
        redoStack.push(el.value);
        el.value = undoStack.pop();
        if (onChange) onChange();
        updateBtns();
        toast("Đã hoàn tác", "info");
      },
      redo() {
        const el = document.getElementById(inputId);
        if (!el || !redoStack.length) return;
        undoStack.push(el.value);
        el.value = redoStack.pop();
        if (onChange) onChange();
        updateBtns();
        toast("Đã làm lại", "info");
      },
      clearWithUndo(label = "Đã xóa trắng") {
        const el = document.getElementById(inputId);
        if (!el || !el.value) return;
        const prev = el.value;
        this.push(prev);
        el.value = "";
        if (onChange) onChange();
        toast(label, "info", {
          onUndo: () => {
            el.value = prev;
            if (onChange) onChange();
          }
        });
      },
      updateBtns
    };
  }

  /* -------------------- IMAGE LOADER AN TOÀN (CÓ onerror) -------------------- */
  function isImageFile(file) {
    if (!file) return false;
    return (file.type && file.type.startsWith("image/")) || /\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(file.name || "");
  }

  function loadImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!isImageFile(file)) {
        return reject(new Error("File không phải định dạng ảnh hợp lệ"));
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url, name: file.name || "image", size: file.size || 0, type: file.type || "image/png" });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Không thể đọc ảnh (file lỗi hoặc định dạng HEIC chưa được trình duyệt hỗ trợ)"));
      };
      img.src = url;
    });
  }

  function exportCanvas(canvas, mimeType, quality, filename) {
    return new Promise((resolve) => {
      let outCanvas = canvas;
      if (mimeType === "image/jpeg") {
        outCanvas = document.createElement("canvas");
        outCanvas.width = canvas.width;
        outCanvas.height = canvas.height;
        const ctx = outCanvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
        ctx.drawImage(canvas, 0, 0);
      }
      outCanvas.toBlob(
        (blob) => {
          if (!blob) {
            toast("Không thể xuất ảnh", "error");
            return resolve(false);
          }
          downloadBlob(blob, filename);
          toast(`Đã lưu ${sanitizeFilename(filename)} (${formatBytes(blob.size)})`, "success");
          resolve(true);
        },
        mimeType,
        quality
      );
    });
  }

  function mimeToExt(mime) {
    if (mime === "image/webp") return "webp";
    if (mime === "image/jpeg") return "jpg";
    if (mime === "image/avif") return "avif";
    return "png";
  }

  /* -------------------- DROPZONE CHUNG (CLICK + DRAG + KEYBOARD) -------------------- */
  const pasteHandlers = {};
  const globalDropHandlers = {};

  function setupDropzone(zoneId, inputId, onFiles, opts = {}) {
    const zone = document.getElementById(zoneId);
    const input = document.getElementById(inputId);
    if (!zone || !input) return;

    const triggerPick = () => input.click();
    zone.addEventListener("click", triggerPick);
    zone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerPick();
      }
    });
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add("drag-over");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("drag-over");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        onFiles(Array.from(e.dataTransfer.files));
      }
    });
    input.addEventListener("change", (e) => {
      if (e.target.files && e.target.files.length) {
        onFiles(Array.from(e.target.files));
      }
      input.value = "";
    });

    if (opts.toolId) {
      pasteHandlers[opts.toolId] = onFiles;
      globalDropHandlers[opts.toolId] = onFiles;
    }
  }

  /* -------------------- GLOBAL CTRL+V & GLOBAL DRAG OVERLAY -------------------- */
  window.addEventListener("paste", (e) => {
    const handler = pasteHandlers[state.currentTool];
    if (!handler) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    const files = [];
    for (const item of items) {
      if (item.kind === "file") {
        const f = item.getAsFile();
        if (f && (f.type.startsWith("image/") || state.currentTool === "zip-tool")) {
          files.push(f);
        }
      }
    }
    if (files.length) {
      e.preventDefault();
      handler(files);
      toast(`Đã dán ${files.length} tệp từ bộ nhớ tạm`, "info");
    }
  });

  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => {
    if (!e.dataTransfer || !e.dataTransfer.types || !e.dataTransfer.types.includes("Files")) return;
    if (!globalDropHandlers[state.currentTool]) return;
    dragDepth++;
    document.getElementById("global-drop-overlay")?.classList.remove("hidden");
  });
  window.addEventListener("dragover", (e) => {
    if (globalDropHandlers[state.currentTool]) e.preventDefault();
  });
  window.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      document.getElementById("global-drop-overlay")?.classList.add("hidden");
    }
  });
  window.addEventListener("drop", (e) => {
    dragDepth = 0;
    document.getElementById("global-drop-overlay")?.classList.add("hidden");
    const handler = globalDropHandlers[state.currentTool];
    if (!handler) return;
    // Bỏ qua nếu drop đã rơi trúng 1 dropzone cụ thể
    if (e.target && e.target.closest && e.target.closest(".dropzone")) return;
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      e.preventDefault();
      handler(Array.from(e.dataTransfer.files));
    }
  });

  /* -------------------- ZIP ENGINE (CREATE + INSPECT, 100% OFFLINE) -------------------- */
  const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  async function createZipBlob(entries, onProgress) {
    const totalBytes = entries.reduce((s, e) => s + (e.blob ? e.blob.size : 0), 0);
    if (totalBytes > 250 * 1024 * 1024) {
      throw new Error("Tổng dung lượng quá lớn (>250 MB) dễ tràn bộ nhớ trình duyệt — hãy chia nhỏ đợt tải.");
    }
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const usedNames = new Map();

    for (let idx = 0; idx < entries.length; idx++) {
      const entry = entries[idx];
      let name = sanitizeFilename(entry.name, `file-${idx + 1}`);
      if (usedNames.has(name)) {
        const c = usedNames.get(name) + 1;
        usedNames.set(name, c);
        const dot = name.lastIndexOf(".");
        name = dot > 0 ? `${name.slice(0, dot)}_${c}${name.slice(dot)}` : `${name}_${c}`;
      } else {
        usedNames.set(name, 1);
      }
      const nameBytes = encoder.encode(name);
      const data = new Uint8Array(await entry.blob.arrayBuffer());
      const crc = crc32(data);

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, data);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);
      offset += lh.length + data.length;
      if (onProgress) onProgress(Math.round(((idx + 1) / entries.length) * 100));
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: "application/zip" });
  }

  async function inspectZipFile(file) {
    const buf = await file.arrayBuffer();
    const view = new DataView(buf);
    const bytes = new Uint8Array(buf);
    // Tìm EOCD (0x06054b50) từ cuối buffer
    let eocdOffset = -1;
    const minOff = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOff; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) throw new Error("Không phải tệp .zip hợp lệ");
    const count = view.getUint16(eocdOffset + 10, true);
    let pos = view.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder("utf-8");
    const entries = [];

    for (let i = 0; i < count; i++) {
      if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const uncompSize = view.getUint32(pos + 24, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOff = view.getUint32(pos + 42, true);
      const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      const isDir = name.endsWith("/");
      entries.push({ name, method, compSize, uncompSize, localOff, isDir });
      pos += 46 + nameLen + extraLen + commentLen;
    }
    return { entries, buf, view, bytes };
  }

  async function extractZipEntry(zipData, entry) {
    const { view, bytes } = zipData;
    const pos = entry.localOff;
    if (view.getUint32(pos, true) !== 0x04034b50) throw new Error("Header mục file bị hỏng");
    const nameLen = view.getUint16(pos + 26, true);
    const extraLen = view.getUint16(pos + 28, true);
    const dataStart = pos + 30 + nameLen + extraLen;
    const raw = bytes.subarray(dataStart, dataStart + entry.compSize);
    if (entry.method === 0) {
      return new Blob([raw]);
    }
    if (entry.method === 8 && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("deflate-raw");
      const stream = new Blob([raw]).stream().pipeThrough(ds);
      return await new Response(stream).blob();
    }
    throw new Error("Trình duyệt không hỗ trợ giải nén phương thức này");
  }

  /* -------------------- STATE, PINNED, RECENT, THEME, ROUTER -------------------- */
  const state = {
    currentTool: "home",
    pinned: safeStorage.getJSON("cb-pinned", ["text-cleaner", "image-compress", "vietqr-generator"]),
    recent: safeStorage.getJSON("cb-recent", []),
    sidebarCollapsed: safeStorage.get("cb-sidebar-collapsed", "0") === "1"
  };

  function initTheme() {
    const saved = safeStorage.get("cleanbox-theme");
    const mq = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
    if (saved === "dark" || (!saved && mq && mq.matches)) {
      document.documentElement.classList.add("dark");
    }
    updateThemeIcon();
    if (mq && typeof mq.addEventListener === "function") {
      mq.addEventListener("change", (e) => {
        if (!safeStorage.get("cleanbox-theme")) {
          document.documentElement.classList.toggle("dark", e.matches);
          updateThemeIcon();
        }
      });
    }
    document.getElementById("theme-toggle")?.addEventListener("click", () => {
      const isDark = document.documentElement.classList.toggle("dark");
      safeStorage.set("cleanbox-theme", isDark ? "dark" : "light");
      updateThemeIcon();
    });
  }

  function updateThemeIcon() {
    const isDark = document.documentElement.classList.contains("dark");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", isDark ? "#070E1C" : "#EEF4FC");
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.innerHTML = isDark
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  }

  function togglePin(toolId, e) {
    if (e) e.stopPropagation();
    const idx = state.pinned.indexOf(toolId);
    if (idx >= 0) {
      state.pinned.splice(idx, 1);
      toast("Đã bỏ ghim công cụ", "info");
    } else {
      state.pinned.unshift(toolId);
      if (state.pinned.length > 8) state.pinned.pop();
      toast("Đã ghim lên đầu danh sách", "success");
    }
    safeStorage.setJSON("cb-pinned", state.pinned);
    renderNav();
    renderHome();
  }

  function switchTool(toolId, opts = {}) {
    const exists = toolId === "home" || TOOLS.some((t) => t.id === toolId);
    const targetId = exists ? toolId : "home";
    state.currentTool = targetId;

    document.querySelectorAll(".tool-panel").forEach((p) => p.classList.remove("active"));
    document.getElementById("panel-" + targetId)?.classList.add("active");

    if (targetId !== "home") {
      state.recent = [targetId, ...state.recent.filter((id) => id !== targetId)].slice(0, 6);
      safeStorage.setJSON("cb-recent", state.recent);
      if (location.hash !== "#" + targetId && !opts.fromHash) {
        history.replaceState(null, "", "#" + targetId);
      }
    } else if (!opts.fromHash && location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }

    renderNav();
    if (targetId === "home") renderHome();
    updateBottomNav();
    closeDrawer();
    try {
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
  }

  function buildNavMarkup(filterText = "") {
    const q = removeVietnameseAccents(filterText.trim().toLowerCase());
    const matchTool = (t) => !q || removeVietnameseAccents((t.name + " " + t.desc + " " + t.kw).toLowerCase()).includes(q);

    let html = `
      <div class="nav-group">
        <div class="nav-item-wrap">
          <button type="button" class="nav-item ${state.currentTool === "home" ? "active" : ""}" data-tool="home" title="Trang chủ">
            ${svg("home", 16)}<span class="nav-text">Trang chủ (24 công cụ)</span>
          </button>
        </div>
      </div>`;

    const pinnedTools = state.pinned.map((id) => TOOLS.find((t) => t.id === id)).filter((t) => t && matchTool(t));
    if (!q && pinnedTools.length) {
      html += `<div class="nav-group"><div class="nav-group-label">★ Đã ghim</div>`;
      html += pinnedTools.map((t) => navRow(t, true)).join("");
      html += `</div>`;
    }

    ["text", "image", "util"].forEach((cat) => {
      const list = TOOLS.filter((t) => t.cat === cat && matchTool(t));
      if (!list.length) return;
      html += `<div class="nav-group"><div class="nav-group-label"><span class="nav-group-dot cat-${cat}"></span>${CAT_LABELS[cat]}</div>`;
      html += list.map((t) => navRow(t, false)).join("");
      html += `</div>`;
    });

    return html;
  }

  function navRow(t) {
    const active = state.currentTool === t.id ? "active" : "";
    const pinned = state.pinned.includes(t.id) ? "pinned" : "";
    return `
      <div class="nav-item-wrap">
        <button type="button" class="nav-item ${active}" data-tool="${t.id}" data-cat="${t.cat}" title="${escapeHtml(t.name)}">
          ${svg(t.icon, 16)}<span class="nav-text">${escapeHtml(t.name)}</span>
        </button>
        <button type="button" class="pin-btn ${pinned}" data-pin="${t.id}" title="${pinned ? "Bỏ ghim" : "Ghim yêu thích"}" aria-label="Ghim ${escapeHtml(t.name)}">
          ${svg("star", 13)}
        </button>
      </div>`;
  }

  function renderNav() {
    const sideQ = document.getElementById("sidebar-search")?.value || "";
    const sideNav = document.getElementById("sidebar-nav");
    if (sideNav) sideNav.innerHTML = buildNavMarkup(sideQ);

    const drawQ = document.getElementById("drawer-search")?.value || "";
    const drawNav = document.getElementById("drawer-nav");
    if (drawNav) drawNav.innerHTML = buildNavMarkup(drawQ);
  }

  let homeCatFilter = "all";

  function renderHome() {
    const root = document.getElementById("home-dynamic");
    if (!root) return;
    document.querySelectorAll("#home-cat-tabs [data-cat-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.catFilter === homeCatFilter);
    });

    const cardHtml = (t) => {
      const isPinned = state.pinned.includes(t.id);
      return `
      <div class="tool-card" role="button" tabindex="0" data-tool="${t.id}" data-cat="${t.cat}">
        <div class="tool-card-top">
          <div class="tool-card-icon">${svg(t.icon, 18)}</div>
          <div class="tool-card-actions">
            ${t.badge ? `<span class="tool-card-badge">${escapeHtml(t.badge)}</span>` : ""}
            <button type="button" class="card-pin-btn ${isPinned ? "pinned" : ""}" data-pin="${t.id}" title="${isPinned ? "Bỏ ghim" : "Ghim yêu thích"}" aria-label="Ghim ${escapeHtml(t.name)}">${svg("star", 13)}</button>
          </div>
        </div>
        <div class="tool-card-name">${escapeHtml(t.name)}</div>
        <div class="tool-card-desc">${escapeHtml(t.desc)}</div>
      </div>`;
    };

    let html = "";
    if (homeCatFilter === "all") {
      const pinnedList = state.pinned.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
      const recentList = state.recent.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
      if (pinnedList.length) {
        html += `<div class="section-heading"><h3>★ Công cụ đã ghim</h3><span class="text-xs text-muted">Chạm ★ để ghim / bỏ ghim</span></div>`;
        html += `<div class="bento-grid">${pinnedList.map(cardHtml).join("")}</div>`;
      }
      if (recentList.length) {
        html += `<div class="section-heading"><h3>↺ Dùng gần đây</h3></div>`;
        html += `<div class="bento-grid">${recentList.map(cardHtml).join("")}</div>`;
      }
    }
    const cats = homeCatFilter === "all" ? ["text", "image", "util"] : [homeCatFilter];
    cats.forEach((cat) => {
      const list = TOOLS.filter((t) => t.cat === cat);
      html += `<div class="section-heading"><h3><span class="nav-group-dot cat-${cat}"></span> ${CAT_LABELS[cat]} <span class="pill">${list.length}</span></h3></div>`;
      html += `<div class="bento-grid">${list.map(cardHtml).join("")}</div>`;
    });
    root.innerHTML = html;
  }

  function updateBottomNav() {
    const activeCat = state.currentTool === "home"
      ? "home"
      : (TOOLS.find((t) => t.id === state.currentTool)?.cat || "home");
    document.querySelectorAll(".bottom-nav-btn[data-bnav]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.bnav === activeCat);
    });
  }

  function openDrawer(catFilter = "") {
    document.getElementById("mobile-drawer")?.classList.remove("hidden");
    const inp = document.getElementById("drawer-search");
    if (inp) {
      inp.value = catFilter;
      renderNav();
    }
  }
  function closeDrawer() {
    document.getElementById("mobile-drawer")?.classList.add("hidden");
  }

  /* -------------------- COMMAND PALETTE (CTRL + K) -------------------- */
  let cmdIndex = 0;
  let cmdFiltered = [];

  function openCmdPalette() {
    const modal = document.getElementById("cmd-modal");
    const input = document.getElementById("cmd-input");
    if (!modal || !input) return;
    modal.classList.remove("hidden");
    input.value = "";
    cmdIndex = 0;
    renderCmdResults("");
    setTimeout(() => input.focus(), 10);
  }
  function closeCmdPalette() {
    document.getElementById("cmd-modal")?.classList.add("hidden");
  }
  function renderCmdResults(query) {
    const box = document.getElementById("cmd-results");
    if (!box) return;
    const q = removeVietnameseAccents(query.trim().toLowerCase());
    cmdFiltered = [
      { id: "home", cat: "text", name: "Trang chủ", desc: "Xem toàn bộ 24 công cụ", icon: "home", kw: "home trang chu" },
      ...TOOLS
    ].filter((t) => !q || removeVietnameseAccents((t.name + " " + t.desc + " " + t.kw).toLowerCase()).includes(q));
    if (cmdIndex >= cmdFiltered.length) cmdIndex = 0;
    box.innerHTML = cmdFiltered.length
      ? cmdFiltered.map((t, i) => `
        <button type="button" class="cmd-item ${i === cmdIndex ? "selected" : ""}" data-cmd-id="${t.id}">
          ${svg(t.icon, 16)}
          <div style="min-width:0;flex:1">
            <div style="font-weight:700;font-size:13px">${escapeHtml(t.name)}</div>
            <div class="cmd-item-sub">${escapeHtml(t.desc)}</div>
          </div>
          <span class="pill" style="font-size:10px">${t.id === "home" ? "Tổng quan" : CAT_LABELS[t.cat]}</span>
        </button>`).join("")
      : `<div style="padding:20px;text-align:center;color:var(--text-muted)">Không tìm thấy công cụ phù hợp.</div>`;
  }

  /* -------------------- TOOL CHAINING (GỬI DỮ LIỆU GIỮA CÔNG CỤ) -------------------- */
  function sendTextTo(targetTool, text) {
    if (!text || !text.trim()) {
      toast("Chưa có văn bản để chuyển", "warning");
      return;
    }
    const map = {
      "text-cleaner": "cleaner-input",
      "case-converter": "case-input",
      "find-replace": "fr-input",
      "line-tools": "line-input",
      "data-extractor": "ext-input",
      "qr-generator": "qr-text-input",
      "text-diff": "diff-new",
      "crypto-tools": "crypto-input"
    };
    const fieldId = map[targetTool];
    if (fieldId) {
      const el = document.getElementById(fieldId);
      if (el) {
        el.value = text;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    switchTool(targetTool);
    toast("Đã chuyển văn bản sang công cụ mới", "success");
  }

  const imageReceivers = {};
  function registerImageReceiver(toolId, fn) {
    imageReceivers[toolId] = fn;
  }
  function sendImageTo(targetTool, fileOrBlob, filename = "cleanbox-image.png") {
    const fn = imageReceivers[targetTool];
    if (!fn || !fileOrBlob) {
      toast("Chưa có ảnh để chuyển", "warning");
      return;
    }
    const file = fileOrBlob instanceof File
      ? fileOrBlob
      : new File([fileOrBlob], filename, { type: fileOrBlob.type || "image/png" });
    switchTool(targetTool);
    fn([file]);
    toast("Đã chuyển ảnh sang công cụ mới", "success");
  }

  /* -------------------- MODAL HELPERS -------------------- */
  function openModal(id) {
    document.getElementById(id)?.classList.remove("hidden");
  }
  function closeModal(id) {
    document.getElementById(id)?.classList.add("hidden");
  }

  /* -------------------- GLOBAL EVENT LISTENERS -------------------- */
  function bindShellEvents() {
    initTheme();
    if (state.sidebarCollapsed) document.body.classList.add("sidebar-collapsed");

    // Delegate click cho nav item, pin button, home bento cards
    document.addEventListener("click", (e) => {
      const catBtn = e.target.closest("[data-cat-filter]");
      if (catBtn) {
        homeCatFilter = catBtn.dataset.catFilter;
        renderHome();
        return;
      }
      const openCmdBtn = e.target.closest("[data-open-cmd]");
      if (openCmdBtn) {
        openCmdPalette();
        return;
      }
      const pinBtn = e.target.closest("[data-pin]");
      if (pinBtn) {
        togglePin(pinBtn.dataset.pin, e);
        return;
      }
      const toolBtn = e.target.closest("[data-tool]");
      if (toolBtn) {
        switchTool(toolBtn.dataset.tool);
        return;
      }
      const cmdBtn = e.target.closest("[data-cmd-id]");
      if (cmdBtn) {
        switchTool(cmdBtn.dataset.cmdId);
        closeCmdPalette();
        return;
      }
      const openBtn = e.target.closest("[data-open-modal]");
      if (openBtn) {
        openModal(openBtn.dataset.openModal);
        return;
      }
      const closeBtn = e.target.closest("[data-close-modal]");
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
        return;
      }
      // Click backdrop để đóng modal
      if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
        e.target.classList.add("hidden");
      }
      if (e.target.id === "mobile-drawer") closeDrawer();
    });

    // Keyboard Enter/Space cho các thẻ công cụ role="button" ở Trang chủ
    document.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("tool-card")) {
        e.preventDefault();
        switchTool(e.target.dataset.tool);
      }
    });

    document.getElementById("sidebar-search")?.addEventListener("input", renderNav);
    document.getElementById("drawer-search")?.addEventListener("input", renderNav);
    document.getElementById("sidebar-collapse-btn")?.addEventListener("click", () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
      safeStorage.set("cb-sidebar-collapsed", state.sidebarCollapsed ? "1" : "0");
    });

    document.getElementById("mobile-menu-btn")?.addEventListener("click", () => openDrawer(""));
    document.getElementById("drawer-close-btn")?.addEventListener("click", closeDrawer);
    document.getElementById("cmd-trigger")?.addEventListener("click", openCmdPalette);

    // Bottom nav mobile
    document.querySelectorAll(".bottom-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.bnav;
        if (key === "home") switchTool("home");
        else if (key === "search") openCmdPalette();
        else if (key === "text") switchTool("text-cleaner");
        else if (key === "image") switchTool("image-compress");
        else if (key === "util") switchTool("vietqr-generator");
      });
    });

    // Command palette keyboard
    document.getElementById("cmd-input")?.addEventListener("input", (e) => {
      cmdIndex = 0;
      renderCmdResults(e.target.value);
    });
    document.getElementById("cmd-input")?.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        cmdIndex = (cmdIndex + 1) % Math.max(1, cmdFiltered.length);
        renderCmdResults(e.target.value);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        cmdIndex = (cmdIndex - 1 + Math.max(1, cmdFiltered.length)) % Math.max(1, cmdFiltered.length);
        renderCmdResults(e.target.value);
      } else if (e.key === "Enter" && cmdFiltered[cmdIndex]) {
        e.preventDefault();
        switchTool(cmdFiltered[cmdIndex].id);
        closeCmdPalette();
      }
    });

    // Global shortcuts: Ctrl+K, Esc
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const modal = document.getElementById("cmd-modal");
        if (modal && !modal.classList.contains("hidden")) closeCmdPalette();
        else openCmdPalette();
      } else if (e.key === "Escape") {
        closeCmdPalette();
        closeDrawer();
        document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
      }
    });

    window.addEventListener("hashchange", () => {
      const id = location.hash.replace(/^#/, "");
      switchTool(id || "home", { fromHash: true });
    });

    // Route khởi tạo từ hash
    const initId = location.hash.replace(/^#/, "");
    switchTool(initId || "home", { fromHash: true });

    // Đăng ký Service Worker + thông báo bản mới
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").then((reg) => {
          reg.addEventListener("updatefound", () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener("statechange", () => {
              if (nw.state === "installed" && navigator.serviceWorker.controller) {
                toast("Đã có phiên bản mới của CleanBox", "info", {
                  undoLabel: "Tải lại",
                  duration: 15000,
                  onUndo: () => {
                    nw.postMessage({ type: "SKIP_WAITING" });
                    location.reload();
                  }
                });
              }
            });
          });
        }).catch(() => {});
      });
    }
  }

  window.CB = {
    TOOLS,
    state,
    svg,
    safeStorage,
    escapeHtml,
    sanitizeFilename,
    formatBytes,
    removeVietnameseAccents,
    toast,
    copyText,
    copyFrom,
    copyCanvasImage,
    downloadBlob,
    downloadText,
    downloadFrom,
    createHistory,
    isImageFile,
    loadImageFile,
    exportCanvas,
    mimeToExt,
    setupDropzone,
    createZipBlob,
    inspectZipFile,
    extractZipEntry,
    switchTool,
    sendTextTo,
    registerImageReceiver,
    sendImageTo,
    openModal,
    closeModal,
    bindShellEvents
  };
})();
