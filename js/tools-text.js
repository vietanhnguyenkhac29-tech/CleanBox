/* ==========================================================================
   CleanBox v3.2.0 — Nhóm 1: Công cụ Văn bản (8 công cụ)
   ========================================================================== */
(function () {
  "use strict";
  const {
    safeStorage, escapeHtml, removeVietnameseAccents, toast,
    copyText, copyFrom, downloadText, downloadFrom, createHistory, sendTextTo
  } = window.CB;

  function initTextTools() {
    initTextCleaner();
    initCaseConverter();
    initQuickNotes();
    initFindReplace();
    initLineTools();
    initTextDiff();
    initDataExtractor();
    initPasswordGen();
  }

  /* ========================================================================
     1. DỌN RÁC VĂN BẢN (SMART PDF JOIN + KÝ TỰ ẨN + CHUẨN HÓA DẤU NHÁY)
     ======================================================================== */
  let cleanerHistory;
  function updateCleanerStats() {
    const el = document.getElementById("cleaner-input");
    const out = document.getElementById("cleaner-stats");
    if (!el || !out) return;
    const val = el.value;
    const words = val.trim() ? val.trim().split(/\s+/).length : 0;
    const chars = val.length;
    const lines = val ? val.split(/\r?\n/).length : 0;
    const mins = words ? Math.max(1, Math.ceil(words / 200)) : 0;
    out.textContent = `${words} từ • ${chars} ký tự • ${lines} dòng${mins ? ` • ~${mins} phút đọc` : ""}`;
  }

  function smartPdfJoin(text) {
    // Giữ nguyên dòng trống phân đoạn, bullet/list và tiêu đề ngắn
    const normalized = text.replace(/\r\n/g, "\n");
    const paragraphs = normalized.split(/\n{2,}/);
    const listRx = /^\s*(?:[-•*+–—]|\d+[.)]|[a-zA-Z][.)])\s+/;
    return paragraphs.map((p) => {
      const lines = p.split("\n");
      const out = [];
      for (let i = 0; i < lines.length; i++) {
        const cur = lines[i].trimEnd();
        if (i === 0) { out.push(cur); continue; }
        const prev = out[out.length - 1];
        const prevTrim = prev.trim();
        const curTrim = cur.trim();
        if (!curTrim) { out.push(""); continue; }
        const isList = listRx.test(curTrim);
        const prevEndsSentence = /[.!?:;]$/.test(prevTrim) && prevTrim.length < 70;
        if (isList || prevEndsSentence) {
          out.push(curTrim);
        } else {
          // Xử lý từ bị gạch nối cuối dòng trong PDF tiếng Anh
          if (/[a-zA-Z]-$/.test(prevTrim) && /^[a-z]/.test(curTrim)) {
            out[out.length - 1] = prevTrim.slice(0, -1) + curTrim;
          } else {
            out[out.length - 1] = prevTrim + " " + curTrim;
          }
        }
      }
      return out.join("\n");
    }).join("\n\n");
  }

  function stripInvisibleChars(text) {
    return text
      .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
      .replace(/\u00A0/g, " ")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/\u2026/g, "...");
  }

  function initTextCleaner() {
    const input = document.getElementById("cleaner-input");
    if (!input) return;
    cleanerHistory = createHistory("cleaner-input", "cleaner-undo-btn", "cleaner-redo-btn", updateCleanerStats);
    input.addEventListener("input", updateCleanerStats);

    document.getElementById("cleaner-mono")?.addEventListener("change", (e) => {
      input.classList.toggle("font-mono", e.target.checked);
    });

    document.querySelectorAll("[data-clean]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.clean;
        if (!input.value) { toast("Vui lòng dán văn bản trước", "warning"); return; }
        cleanerHistory.push(input.value);
        let t = input.value;
        if (mode === "invisible" || mode === "all") t = stripInvisibleChars(t);
        if (mode === "pdf" || mode === "all") t = smartPdfJoin(t);
        if (mode === "spaces" || mode === "all") {
          t = t.replace(/[ \t]+/g, " ").split("\n").map((l) => l.trim()).join("\n");
        }
        if (mode === "emptyLines" || mode === "all") {
          t = t.split("\n").filter((l) => l.trim() !== "").join("\n").trim();
        }
        if (mode === "noAccents") t = removeVietnameseAccents(t);
        input.value = t;
        updateCleanerStats();
        toast("Đã làm sạch văn bản", "success");
      });
    });

    document.getElementById("cleaner-sample")?.addEventListener("click", () => {
      cleanerHistory.push(input.value);
      input.value = "  Báo cáo   tổng kết\nquý 4 năm 2026\ncủa nhóm sản phẩm CleanBox.\u200B  \n\n\n- Tối ưu   tốc độ xử lý  ảnh\n- Bổ sung  công cụ   “VietQR” và Che mờ ảnh\n- Hoạt động offline 100%  không gửi dữ liệu";
      updateCleanerStats();
      toast("Đã nạp văn bản mẫu lỗi PDF & ký tự ẩn", "info");
    });

    document.getElementById("cleaner-undo-btn")?.addEventListener("click", () => cleanerHistory.undo());
    document.getElementById("cleaner-redo-btn")?.addEventListener("click", () => cleanerHistory.redo());
    document.getElementById("cleaner-clear")?.addEventListener("click", () => cleanerHistory.clearWithUndo("Đã xóa văn bản"));
    document.getElementById("cleaner-copy")?.addEventListener("click", () => copyFrom("cleaner-input"));
    document.getElementById("cleaner-download")?.addEventListener("click", () => downloadFrom("cleaner-input", "van-ban-sach.txt"));
    document.querySelectorAll("[data-clean-send]").forEach((btn) => {
      btn.addEventListener("click", () => sendTextTo(btn.dataset.cleanSend, input.value));
    });
    updateCleanerStats();
  }

  /* ========================================================================
     2. CHUYỂN KIỂU CHỮ (UNICODE TITLE CASE + SLUG + CASE LẬP TRÌNH)
     ======================================================================== */
  let caseHistory;
  function updateCaseStats() {
    const el = document.getElementById("case-input");
    const out = document.getElementById("case-stats");
    if (!el || !out) return;
    const val = el.value;
    const words = val.trim() ? val.trim().split(/\s+/).length : 0;
    out.textContent = `${words} từ • ${val.length} ký tự`;
  }

  function toWords(str) {
    return removeVietnameseAccents(str)
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[^a-zA-Z0-9]+/g, " ")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }

  function initCaseConverter() {
    const input = document.getElementById("case-input");
    if (!input) return;
    caseHistory = createHistory("case-input", "case-undo-btn", "case-redo-btn", updateCaseStats);
    input.addEventListener("input", updateCaseStats);

    document.querySelectorAll("[data-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.case;
        const val = input.value;
        if (!val.trim()) { toast("Vui lòng nhập văn bản", "warning"); return; }
        caseHistory.push(val);
        let res = val;
        if (type === "upper") res = val.toUpperCase();
        else if (type === "lower") res = val.toLowerCase();
        else if (type === "title") {
          // Hỗ trợ Unicode chuẩn tiếng Việt, kể cả sau dấu ngoặc ("xin chào")
          res = val.toLowerCase().replace(/(^|[\s(\[{"'“‘/-])(\p{L})/gu, (m, p, c) => p + c.toUpperCase());
        } else if (type === "sentence") {
          res = val.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, p, c) => p + c.toUpperCase());
        } else if (type === "camel") {
          res = toWords(val).map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join("");
        } else if (type === "pascal") {
          res = toWords(val).map((w) => w[0].toUpperCase() + w.slice(1)).join("");
        } else if (type === "snake") {
          res = toWords(val).join("_");
        } else if (type === "kebab" || type === "slug") {
          res = toWords(val).join("-");
        } else if (type === "constant") {
          res = toWords(val).join("_").toUpperCase();
        }
        input.value = res;
        updateCaseStats();
        toast("Đã chuyển đổi kiểu chữ", "success");
      });
    });

    document.getElementById("case-sample")?.addEventListener("click", () => {
      caseHistory.push(input.value);
      input.value = "hướng dẫn tạo (mã qr vietqr) chuẩn ngân hàng việt nam 2026. chạy 100% offline!";
      updateCaseStats();
    });
    document.getElementById("case-undo-btn")?.addEventListener("click", () => caseHistory.undo());
    document.getElementById("case-redo-btn")?.addEventListener("click", () => caseHistory.redo());
    document.getElementById("case-clear")?.addEventListener("click", () => caseHistory.clearWithUndo("Đã xóa văn bản"));
    document.getElementById("case-copy")?.addEventListener("click", () => copyFrom("case-input"));
    document.getElementById("case-download")?.addEventListener("click", () => downloadFrom("case-input", "chuyen-kieu-chu.txt"));
    updateCaseStats();
  }

  /* ========================================================================
     3. GHI CHÚ NHANH (MULTI-NOTE + SEARCH + UNDO XÓA + SAFE STORAGE)
     ======================================================================== */
  let notes = [];
  let activeNoteId = null;

  function loadNotes() {
    const saved = safeStorage.getJSON("cb-notes-v3", null);
    if (Array.isArray(saved) && saved.length) {
      notes = saved;
    } else {
      // Di chuyển dữ liệu cũ từ v2.0 nếu có
      const legacy = safeStorage.get("cleanbox-quick-note", "");
      notes = [{
        id: "note-" + Date.now(),
        title: "ghi-chu-cleanbox",
        content: legacy,
        updatedAt: Date.now()
      }];
    }
    activeNoteId = notes[0].id;
  }

  function saveNotes() {
    const ok = safeStorage.setJSON("cb-notes-v3", notes);
    const status = document.getElementById("note-save-status");
    if (status) {
      status.className = ok ? "pill pill-success" : "pill pill-warning";
      status.innerHTML = ok
        ? '<span class="dot"></span>Đã lưu tự động'
        : '<span class="dot"></span>Không lưu được (bộ nhớ đầy / ẩn danh)';
    }
  }

  function getActiveNote() {
    return notes.find((n) => n.id === activeNoteId) || notes[0];
  }

  function renderNotesList() {
    const listEl = document.getElementById("note-list");
    if (!listEl) return;
    const q = removeVietnameseAccents((document.getElementById("note-search")?.value || "").trim().toLowerCase());
    const filtered = notes.filter((n) =>
      !q || removeVietnameseAccents((n.title + " " + n.content).toLowerCase()).includes(q)
    );
    listEl.innerHTML = filtered.length
      ? filtered.map((n) => `
        <button type="button" class="note-item ${n.id === activeNoteId ? "active" : ""}" data-note-id="${escapeHtml(n.id)}">
          <div class="note-item-title">${escapeHtml(n.title || "Không tiêu đề")}</div>
          <div class="note-item-preview">${escapeHtml((n.content || "Trống...").replace(/\s+/g, " ").slice(0, 60))}</div>
        </button>`).join("")
      : `<div class="text-xs text-muted" style="padding:10px">Không có ghi chú khớp.</div>`;
  }

  function syncNoteEditor() {
    const n = getActiveNote();
    if (!n) return;
    activeNoteId = n.id;
    const fn = document.getElementById("note-filename");
    const ta = document.getElementById("note-input");
    if (fn) fn.value = n.title || "";
    if (ta) ta.value = n.content || "";
    updateNoteStats();
    renderNotesList();
  }

  function updateNoteStats() {
    const ta = document.getElementById("note-input");
    const out = document.getElementById("note-stats");
    if (!ta || !out) return;
    const words = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
    out.textContent = `${words} từ • ${ta.value.length} ký tự`;
  }

  function initQuickNotes() {
    const ta = document.getElementById("note-input");
    const fn = document.getElementById("note-filename");
    if (!ta || !fn) return;
    loadNotes();
    syncNoteEditor();

    let saveTimer;
    const scheduleSave = () => {
      const status = document.getElementById("note-save-status");
      if (status) {
        status.className = "pill pill-warning";
        status.innerHTML = '<span class="dot"></span>Đang lưu...';
      }
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const n = getActiveNote();
        if (n) {
          n.title = fn.value.trim() || "ghi-chu";
          n.content = ta.value;
          n.updatedAt = Date.now();
        }
        saveNotes();
        renderNotesList();
      }, 280);
    };

    ta.addEventListener("input", () => { updateNoteStats(); scheduleSave(); });
    fn.addEventListener("input", scheduleSave);
    document.getElementById("note-search")?.addEventListener("input", renderNotesList);

    document.getElementById("note-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-note-id]");
      if (!btn) return;
      activeNoteId = btn.dataset.noteId;
      syncNoteEditor();
    });

    document.getElementById("note-new")?.addEventListener("click", () => {
      const id = "note-" + Date.now();
      notes.unshift({ id, title: `ghi-chu-${notes.length + 1}`, content: "", updatedAt: Date.now() });
      activeNoteId = id;
      saveNotes();
      syncNoteEditor();
      ta.focus();
      toast("Đã tạo ghi chú mới", "success");
    });

    document.getElementById("note-delete")?.addEventListener("click", () => {
      const idx = notes.findIndex((n) => n.id === activeNoteId);
      if (idx < 0) return;
      const removed = notes[idx];
      if (notes.length === 1) {
        notes[0] = { id: removed.id, title: "ghi-chu-cleanbox", content: "", updatedAt: Date.now() };
      } else {
        notes.splice(idx, 1);
        activeNoteId = notes[0].id;
      }
      saveNotes();
      syncNoteEditor();
      toast("Đã xóa ghi chú", "info", {
        onUndo: () => {
          if (notes.length === 1 && notes[0].id === removed.id) notes[0] = removed;
          else notes.splice(Math.min(idx, notes.length), 0, removed);
          activeNoteId = removed.id;
          saveNotes();
          syncNoteEditor();
        }
      });
    });

    document.getElementById("note-copy")?.addEventListener("click", () => copyFrom("note-input"));
    document.getElementById("note-download-txt")?.addEventListener("click", () => {
      const base = (fn.value || "ghi-chu-cleanbox").trim().replace(/\.(txt|md)$/i, "");
      downloadText(ta.value, base + ".txt");
    });
    document.getElementById("note-download-md")?.addEventListener("click", () => {
      const base = (fn.value || "ghi-chu-cleanbox").trim().replace(/\.(txt|md)$/i, "");
      downloadText(ta.value, base + ".md", "text/markdown;charset=utf-8");
    });
  }

  /* ========================================================================
     4. TÌM & THAY THẾ (FIND NEXT + REPLACE ONE + REPLACE ALL + HIGHLIGHT)
     ======================================================================== */
  let frHistory;
  let frMatchIndex = 0;

  function buildFrRegex(global = true) {
    const pattern = document.getElementById("fr-find")?.value || "";
    if (!pattern) return null;
    const isCase = document.getElementById("fr-case")?.checked;
    const isRegex = document.getElementById("fr-regex")?.checked;
    if (isRegex) {
      // Cảnh báo đơn giản các mẫu backtracking nguy hiểm (ReDoS)
      if (/(\+|\*)\s*\)\s*(\+|\*|\{\d)/.test(pattern)) {
        throw new Error("Biểu thức có nguy cơ gây chậm (nested quantifier). Hãy đơn giản hóa regex.");
      }
      return new RegExp(pattern, (global ? "g" : "") + (isCase ? "" : "i"));
    }
    const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(escaped, (global ? "g" : "") + (isCase ? "" : "i"));
  }

  function collectFrMatches(text, rx) {
    const list = [];
    if (!rx || !text) return list;
    let m;
    let guard = 0;
    while ((m = rx.exec(text)) !== null) {
      list.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
      if (m[0].length === 0) rx.lastIndex++;
      if (++guard > 5000) break;
    }
    return list;
  }

  function updateFrPreview() {
    const ta = document.getElementById("fr-input");
    const badge = document.getElementById("fr-match-badge");
    const preview = document.getElementById("fr-preview");
    if (!ta || !badge || !preview) return;
    const findVal = document.getElementById("fr-find")?.value || "";
    if (!findVal || !ta.value) {
      badge.className = "pill pill-primary tabular-nums";
      badge.textContent = "0 kết quả khớp";
      preview.classList.add("hidden");
      return;
    }
    try {
      const rx = buildFrRegex(true);
      const matches = collectFrMatches(ta.value, rx);
      if (frMatchIndex >= matches.length) frMatchIndex = 0;
      badge.className = matches.length ? "pill pill-success tabular-nums" : "pill tabular-nums";
      badge.textContent = matches.length ? `${frMatchIndex + 1} / ${matches.length} kết quả` : "0 kết quả khớp";

      if (matches.length && ta.value.length <= 30000) {
        let html = "";
        let last = 0;
        const limit = Math.min(matches.length, 300);
        for (let i = 0; i < limit; i++) {
          const m = matches[i];
          html += escapeHtml(ta.value.slice(last, m.start));
          html += `<mark class="${i === frMatchIndex ? "current" : ""}">${escapeHtml(m.text)}</mark>`;
          last = m.end;
        }
        html += escapeHtml(ta.value.slice(last));
        preview.innerHTML = html;
        preview.classList.remove("hidden");
      } else {
        preview.classList.add("hidden");
      }
    } catch (err) {
      badge.className = "pill pill-danger";
      badge.textContent = err.message.slice(0, 40);
      preview.classList.add("hidden");
    }
  }

  function initFindReplace() {
    const ta = document.getElementById("fr-input");
    if (!ta) return;
    frHistory = createHistory("fr-input", "fr-undo-btn", "fr-redo-btn", updateFrPreview);

    ["fr-find", "fr-input", "fr-case", "fr-regex"].forEach((id) => {
      const el = document.getElementById(id);
      el?.addEventListener("input", () => { frMatchIndex = 0; updateFrPreview(); });
      el?.addEventListener("change", () => { frMatchIndex = 0; updateFrPreview(); });
    });

    document.getElementById("fr-next")?.addEventListener("click", () => {
      try {
        const matches = collectFrMatches(ta.value, buildFrRegex(true));
        if (!matches.length) { toast("Không có kết quả khớp", "warning"); return; }
        frMatchIndex = (frMatchIndex + 1) % matches.length;
        const m = matches[frMatchIndex];
        ta.focus();
        ta.setSelectionRange(m.start, m.end);
        updateFrPreview();
      } catch (err) { toast(err.message, "error"); }
    });

    document.getElementById("fr-replace-one")?.addEventListener("click", () => {
      const rep = document.getElementById("fr-replace")?.value || "";
      try {
        const rx = buildFrRegex(true);
        const matches = collectFrMatches(ta.value, rx);
        if (!matches.length) { toast("Không tìm thấy kết quả nào", "warning"); return; }
        const m = matches[Math.min(frMatchIndex, matches.length - 1)];
        frHistory.push(ta.value);
        const isRegex = document.getElementById("fr-regex")?.checked;
        const replacement = isRegex ? m.text.replace(buildFrRegex(false), rep) : rep;
        ta.value = ta.value.slice(0, m.start) + replacement + ta.value.slice(m.end);
        updateFrPreview();
        toast("Đã thay thế 1 vị trí", "success");
      } catch (err) { toast(err.message, "error"); }
    });

    document.getElementById("fr-replace-all")?.addEventListener("click", () => {
      const rep = document.getElementById("fr-replace")?.value || "";
      try {
        const rx = buildFrRegex(true);
        if (!rx) { toast("Vui lòng nhập nội dung cần tìm", "warning"); return; }
        const matches = collectFrMatches(ta.value, rx);
        if (!matches.length) { toast("Không tìm thấy kết quả nào khớp", "warning"); return; }
        frHistory.push(ta.value);
        ta.value = ta.value.replace(buildFrRegex(true), rep);
        frMatchIndex = 0;
        updateFrPreview();
        toast(`Đã thay thế ${matches.length} vị trí`, "success");
      } catch (err) { toast(err.message, "error"); }
    });

    document.getElementById("fr-undo-btn")?.addEventListener("click", () => frHistory.undo());
    document.getElementById("fr-redo-btn")?.addEventListener("click", () => frHistory.redo());
    document.getElementById("fr-clear")?.addEventListener("click", () => frHistory.clearWithUndo("Đã xóa văn bản"));
    document.getElementById("fr-copy")?.addEventListener("click", () => copyFrom("fr-input"));
    document.getElementById("fr-download")?.addEventListener("click", () => downloadFrom("fr-input", "tim-va-thay-the.txt"));
  }

  /* ========================================================================
     5. LỌC & SẮP XẾP DÒNG
     ======================================================================== */
  let lineHistory;
  function updateLineStats() {
    const el = document.getElementById("line-input");
    const out = document.getElementById("line-stats");
    if (!el || !out) return;
    const count = el.value ? el.value.split(/\r?\n/).length : 0;
    const nonEmpty = el.value ? el.value.split(/\r?\n/).filter((l) => l.trim()).length : 0;
    out.textContent = `${count} dòng (${nonEmpty} có nội dung)`;
  }

  function initLineTools() {
    const input = document.getElementById("line-input");
    if (!input) return;
    lineHistory = createHistory("line-input", "line-undo-btn", "line-redo-btn", updateLineStats);
    input.addEventListener("input", updateLineStats);

    document.querySelectorAll("[data-line]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.line;
        if (!input.value.trim()) { toast("Vui lòng nhập danh sách dòng", "warning"); return; }
        lineHistory.push(input.value);
        let lines = input.value.split(/\r?\n/);
        const ignoreCase = document.getElementById("line-ignore-case")?.checked;
        if (act === "dedupe") {
          const seen = new Set();
          lines = lines.filter((l) => {
            const key = ignoreCase ? l.trim().toLowerCase() : l;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        } else if (act === "sortAsc") lines.sort((a, b) => a.localeCompare(b, "vi"));
        else if (act === "sortDesc") lines.sort((a, b) => b.localeCompare(a, "vi"));
        else if (act === "sortLen") lines.sort((a, b) => a.length - b.length);
        else if (act === "shuffle") {
          for (let i = lines.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [lines[i], lines[j]] = [lines[j], lines[i]];
          }
        } else if (act === "number") lines = lines.map((l, i) => `${i + 1}. ${l}`);
        else if (act === "reverse") lines.reverse();
        else if (act === "trimEmpty") lines = lines.filter((l) => l.trim() !== "");
        else if (act === "trimEach") lines = lines.map((l) => l.trim());
        else if (act === "affix") {
          const pre = document.getElementById("line-prefix")?.value || "";
          const suf = document.getElementById("line-suffix")?.value || "";
          lines = lines.map((l) => pre + l + suf);
        }
        input.value = lines.join("\n");
        updateLineStats();
        toast("Đã xử lý danh sách dòng", "success");
      });
    });

    document.getElementById("line-sample")?.addEventListener("click", () => {
      lineHistory.push(input.value);
      input.value = "Hà Nội\nĐà Nẵng\nTP. Hồ Chí Minh\nhà nội\nCần Thơ\n\nHải Phòng\nĐà Nẵng";
      updateLineStats();
    });
    document.getElementById("line-undo-btn")?.addEventListener("click", () => lineHistory.undo());
    document.getElementById("line-redo-btn")?.addEventListener("click", () => lineHistory.redo());
    document.getElementById("line-clear")?.addEventListener("click", () => lineHistory.clearWithUndo("Đã xóa danh sách"));
    document.getElementById("line-copy")?.addEventListener("click", () => copyFrom("line-input"));
    document.getElementById("line-download")?.addEventListener("click", () => downloadFrom("line-input", "danh-sach-da-loc.txt"));
    updateLineStats();
  }

  /* ========================================================================
     6. SO SÁNH VĂN BẢN (UNIFIED + SIDE-BY-SIDE + WORD-LEVEL DIFF)
     ======================================================================== */
  function diffWords(oldLine, newLine) {
    const a = oldLine.split(/(\s+)/);
    const b = newLine.split(/(\s+)/);
    const m = a.length, n = b.length;
    if (m * n > 25000) {
      return { oldHtml: escapeHtml(oldLine), newHtml: escapeHtml(newLine) };
    }
    const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let oldHtml = "", newHtml = "", i = 0, j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        const s = escapeHtml(a[i]);
        oldHtml += s; newHtml += s; i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        oldHtml += `<span class="diff-word-del">${escapeHtml(a[i++])}</span>`;
      } else {
        newHtml += `<span class="diff-word-add">${escapeHtml(b[j++])}</span>`;
      }
    }
    while (i < m) oldHtml += `<span class="diff-word-del">${escapeHtml(a[i++])}</span>`;
    while (j < n) newHtml += `<span class="diff-word-add">${escapeHtml(b[j++])}</span>`;
    return { oldHtml, newHtml };
  }

  function runTextDiff() {
    const oldRaw = document.getElementById("diff-old")?.value || "";
    const newRaw = document.getElementById("diff-new")?.value || "";
    const ignoreWs = document.getElementById("diff-ignore-ws")?.checked;
    const ignoreCase = document.getElementById("diff-ignore-case")?.checked;
    const mode = document.getElementById("diff-view-mode")?.value || "unified";

    const a = oldRaw ? oldRaw.split(/\r?\n/) : [];
    const b = newRaw ? newRaw.split(/\r?\n/) : [];
    const norm = (s) => {
      let r = ignoreWs ? s.trim() : s;
      return ignoreCase ? r.toLowerCase() : r;
    };

    const m = a.length, n = b.length;
    const ops = [];
    if (m * n <= 250000) {
      const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          dp[i][j] = norm(a[i]) === norm(b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      let i = 0, j = 0;
      while (i < m && j < n) {
        if (norm(a[i]) === norm(b[j])) {
          ops.push({ type: "same", oldLn: i + 1, newLn: j + 1, oldText: a[i], newText: b[j] });
          i++; j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
          ops.push({ type: "del", oldLn: i + 1, oldText: a[i] });
          i++;
        } else {
          ops.push({ type: "add", newLn: j + 1, newText: b[j] });
          j++;
        }
      }
      while (i < m) ops.push({ type: "del", oldLn: i + 1, oldText: a[i++] });
      while (j < n) ops.push({ type: "add", newLn: j + 1, newText: b[j++] });
    } else {
      const maxLen = Math.max(m, n);
      for (let k = 0; k < maxLen; k++) {
        if (k < m && k < n && norm(a[k]) === norm(b[k])) {
          ops.push({ type: "same", oldLn: k + 1, newLn: k + 1, oldText: a[k], newText: b[k] });
        } else {
          if (k < m) ops.push({ type: "del", oldLn: k + 1, oldText: a[k] });
          if (k < n) ops.push({ type: "add", newLn: k + 1, newText: b[k] });
        }
      }
    }

    // Ghép cặp del + add liền kề để highlight từng từ
    let added = 0, removed = 0, same = 0;
    const outEl = document.getElementById("diff-output");
    if (!outEl) return;

    if (mode === "sbs") {
      let rows = "";
      for (let k = 0; k < ops.length; k++) {
        const cur = ops[k];
        if (cur.type === "same") {
          same++;
          rows += `<div class="diff-sbs-cell"><span class="diff-ln">${cur.oldLn}</span><span>${escapeHtml(cur.oldText) || "&nbsp;"}</span></div>`;
          rows += `<div class="diff-sbs-cell"><span class="diff-ln">${cur.newLn}</span><span>${escapeHtml(cur.newText) || "&nbsp;"}</span></div>`;
        } else if (cur.type === "del" && ops[k + 1] && ops[k + 1].type === "add") {
          const nxt = ops[++k];
          removed++; added++;
          const wd = diffWords(cur.oldText, nxt.newText);
          rows += `<div class="diff-sbs-cell diff-del"><span class="diff-ln">${cur.oldLn}</span><span>${wd.oldHtml || "&nbsp;"}</span></div>`;
          rows += `<div class="diff-sbs-cell diff-add"><span class="diff-ln">${nxt.newLn}</span><span>${wd.newHtml || "&nbsp;"}</span></div>`;
        } else if (cur.type === "del") {
          removed++;
          rows += `<div class="diff-sbs-cell diff-del"><span class="diff-ln">${cur.oldLn}</span><span>${escapeHtml(cur.oldText) || "&nbsp;"}</span></div>`;
          rows += `<div class="diff-sbs-cell text-muted">&nbsp;</div>`;
        } else {
          added++;
          rows += `<div class="diff-sbs-cell text-muted">&nbsp;</div>`;
          rows += `<div class="diff-sbs-cell diff-add"><span class="diff-ln">${cur.newLn}</span><span>${escapeHtml(cur.newText) || "&nbsp;"}</span></div>`;
        }
      }
      outEl.innerHTML = `<div class="diff-sbs">${rows || '<div class="diff-sbs-cell text-muted">Hai văn bản trống.</div>'}</div>`;
    } else {
      let html = "";
      for (let k = 0; k < ops.length; k++) {
        const cur = ops[k];
        if (cur.type === "same") {
          same++;
          html += `<div class="diff-line"><span class="diff-ln">${cur.oldLn}</span><span>&nbsp;</span><span>${escapeHtml(cur.newText) || "&nbsp;"}</span></div>`;
        } else if (cur.type === "del" && ops[k + 1] && ops[k + 1].type === "add") {
          const nxt = ops[++k];
          removed++; added++;
          const wd = diffWords(cur.oldText, nxt.newText);
          html += `<div class="diff-line diff-del"><span class="diff-ln">${cur.oldLn}</span><strong>-</strong><span>${wd.oldHtml || "&nbsp;"}</span></div>`;
          html += `<div class="diff-line diff-add"><span class="diff-ln">${nxt.newLn}</span><strong>+</strong><span>${wd.newHtml || "&nbsp;"}</span></div>`;
        } else if (cur.type === "del") {
          removed++;
          html += `<div class="diff-line diff-del"><span class="diff-ln">${cur.oldLn}</span><strong>-</strong><span>${escapeHtml(cur.oldText) || "&nbsp;"}</span></div>`;
        } else {
          added++;
          html += `<div class="diff-line diff-add"><span class="diff-ln">${cur.newLn}</span><strong>+</strong><span>${escapeHtml(cur.newText) || "&nbsp;"}</span></div>`;
        }
      }
      outEl.innerHTML = html || '<div style="padding:12px" class="text-muted">Hai văn bản trống.</div>';
    }

    outEl.classList.remove("hidden");
    document.getElementById("diff-stats").textContent = `+${added} thêm • -${removed} xóa • ${same} giữ nguyên`;
  }

  function initTextDiff() {
    document.getElementById("diff-run")?.addEventListener("click", runTextDiff);
    document.getElementById("diff-view-mode")?.addEventListener("change", () => {
      if (!document.getElementById("diff-output").classList.contains("hidden")) runTextDiff();
    });
    document.getElementById("diff-swap")?.addEventListener("click", () => {
      const a = document.getElementById("diff-old");
      const b = document.getElementById("diff-new");
      [a.value, b.value] = [b.value, a.value];
      runTextDiff();
    });
    document.getElementById("diff-sample")?.addEventListener("click", () => {
      document.getElementById("diff-old").value = "Xin chào CleanBox v2.0\nHỗ trợ 15 công cụ cơ bản\nDùng Tailwind CDN trực tuyến\nMiễn phí 100%";
      document.getElementById("diff-new").value = "Xin chào CleanBox v3.2.0\nHỗ trợ 24 công cụ chuyên nghiệp\nChạy 100% Offline không cần CDN\nMiễn phí 100%\nCó thêm VietQR và Che mờ ảnh!";
      runTextDiff();
    });
    document.getElementById("diff-clear")?.addEventListener("click", () => {
      document.getElementById("diff-old").value = "";
      document.getElementById("diff-new").value = "";
      document.getElementById("diff-output").classList.add("hidden");
      document.getElementById("diff-stats").textContent = "Chưa so sánh";
    });
  }

  /* ========================================================================
     7. TRÍCH XUẤT DỮ LIỆU (EMAIL, SĐT VN, URL, HASHTAG, SỐ)
     ======================================================================== */
  function initDataExtractor() {
    const input = document.getElementById("ext-input");
    const output = document.getElementById("ext-output");
    const badge = document.getElementById("ext-stats");
    if (!input || !output) return;

    const PATTERNS = {
      email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      phone: /(?:\+84|84|0)(?:3|5|7|8|9|2\d)(?:[\s.-]?\d){7,8}\b/g,
      url: /https?:\/\/[^\s"'<>)]+/gi,
      hashtag: /#[\p{L}\p{N}_]+/gu,
      number: /\b\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?\b|\b\d+\b/g
    };

    document.querySelectorAll("[data-extract]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.extract;
        const text = input.value;
        if (!text.trim()) { toast("Vui lòng dán văn bản nguồn", "warning"); return; }
        let items = text.match(PATTERNS[type]) || [];
        items = items.map((s) => s.trim());
        if (document.getElementById("ext-dedupe")?.checked) {
          const seen = new Set();
          items = items.filter((i) => {
            const k = i.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        }
        output.value = items.join("\n");
        badge.textContent = `${items.length} kết quả`;
        toast(items.length ? `Đã trích xuất ${items.length} mục` : "Không tìm thấy mục nào khớp", items.length ? "success" : "warning");
      });
    });

    document.getElementById("ext-sample")?.addEventListener("click", () => {
      input.value = "Liên hệ sale@cleanbox.vn hoặc support@example.org.\nHotline: 0912.345.678, CSKH: +84 987 654 321.\nWeb: https://vietanhnguyenkhac29-tech.github.io/CleanBox/\nGiá gói: 250.000đ #cleanbox #offline_first #tienich";
      toast("Đã nạp văn bản mẫu", "info");
    });
    document.getElementById("ext-copy")?.addEventListener("click", () => copyFrom("ext-output"));
    document.getElementById("ext-download-txt")?.addEventListener("click", () => downloadFrom("ext-output", "du-lieu-trich-xuat.txt"));
    document.getElementById("ext-download-csv")?.addEventListener("click", () => {
      const lines = output.value.split(/\r?\n/).filter(Boolean);
      if (!lines.length) { toast("Chưa có dữ liệu", "warning"); return; }
      const csv = "\uFEFFgia_tri\n" + lines.map((l) => `"${l.replace(/"/g, '""')}"`).join("\n");
      downloadText(csv, "du-lieu-trich-xuat.csv", "text/csv;charset=utf-8");
    });
    document.getElementById("ext-clear")?.addEventListener("click", () => {
      input.value = "";
      output.value = "";
      badge.textContent = "0 kết quả";
    });
  }

  /* ========================================================================
     8. TẠO MẬT KHẨU & PASSPHRASE (CRYPTO-SAFE)
     ======================================================================== */
  const WORD_LIST = [
    "bien","may","song","gio","nang","troi","cay","hoa","la","suoi","nui","dao",
    "sao","trang","dem","sang","mua","thu","dong","xuan","xanh","trang","vang","tim",
    "bac","dong","sat","da","cat","khoa","cua","den","sach","but","ban","ghe",
    "nha","pho","duong","cau","thuyen","tau","xe","chim","ca","meo","cho","ngua",
    "su","tu","ho","bao","rong","hac","yen","sen","cuc","mai","dao","truc",
    "khoe","vui","an","binh","nhanh","manh","ben","vung","thong","minh","tot","lanh",
    "sky","wave","code","blue","mint","star","cloud","stone","leaf","wind","core","lock"
  ];

  function secureRand(max) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / max) * max;
    let v;
    do {
      crypto.getRandomValues(arr);
      v = arr[0];
    } while (v >= limit);
    return v % max;
  }

  function calcEntropy(pw, mode, poolSize) {
    if (!pw) return 0;
    if (mode === "passphrase") {
      const count = pw.split("-").length;
      return Math.round(count * Math.log2(WORD_LIST.length));
    }
    return Math.round(pw.length * Math.log2(Math.max(2, poolSize)));
  }

  function initPasswordGen() {
    const out = document.getElementById("pw-output");
    if (!out) return;

    const lenInput = document.getElementById("pw-length");
    const lenVal = document.getElementById("pw-length-val");
    const modeSel = document.getElementById("pw-mode");

    const generate = () => {
      const mode = modeSel.value;
      const len = parseInt(lenInput.value, 10) || 16;
      const qty = Math.max(1, Math.min(20, parseInt(document.getElementById("pw-qty")?.value, 10) || 1));
      lenVal.textContent = mode === "passphrase" ? `${len} từ` : `${len} ký tự`;

      let pool = "";
      if (mode === "random") {
        const noAmb = document.getElementById("pw-no-amb")?.checked;
        let up = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        let lo = "abcdefghijklmnopqrstuvwxyz";
        let num = "0123456789";
        const sym = "!@#$%^&*()-_=+[]{}?";
        if (noAmb) {
          up = up.replace(/[IO]/g, "");
          lo = lo.replace(/[lo]/g, "");
          num = num.replace(/[01]/g, "");
        }
        if (document.getElementById("pw-upper")?.checked) pool += up;
        if (document.getElementById("pw-lower")?.checked) pool += lo;
        if (document.getElementById("pw-num")?.checked) pool += num;
        if (document.getElementById("pw-sym")?.checked) pool += sym;
        if (!pool) pool = lo + num;
      }

      const list = [];
      for (let q = 0; q < qty; q++) {
        if (mode === "passphrase") {
          const words = [];
          for (let i = 0; i < Math.min(10, Math.max(3, len)); i++) {
            words.push(WORD_LIST[secureRand(WORD_LIST.length)]);
          }
          list.push(words.join("-") + "-" + (10 + secureRand(89)));
        } else {
          let s = "";
          for (let i = 0; i < len; i++) s += pool[secureRand(pool.length)];
          list.push(s);
        }
      }
      out.value = list.join("\n");

      const entropy = calcEntropy(list[0], mode, pool.length || WORD_LIST.length);
      const fill = document.getElementById("pw-meter-fill");
      const label = document.getElementById("pw-strength");
      const pct = Math.min(100, Math.round((entropy / 110) * 100));
      fill.style.width = pct + "%";
      if (entropy >= 80) {
        fill.style.background = "#10b981";
        label.textContent = `Rất mạnh (~${entropy} bits entropy)`;
      } else if (entropy >= 55) {
        fill.style.background = "#0ea5e9";
        label.textContent = `Mạnh (~${entropy} bits entropy)`;
      } else if (entropy >= 38) {
        fill.style.background = "#f59e0b";
        label.textContent = `Trung bình (~${entropy} bits entropy)`;
      } else {
        fill.style.background = "#f43f5e";
        label.textContent = `Yếu (~${entropy} bits entropy)`;
      }
    };

    modeSel.addEventListener("change", () => {
      const isPass = modeSel.value === "passphrase";
      document.getElementById("pw-char-opts")?.classList.toggle("hidden", isPass);
      lenInput.min = isPass ? "3" : "6";
      lenInput.max = isPass ? "10" : "64";
      lenInput.value = isPass ? "5" : "18";
      generate();
    });

    ["pw-length", "pw-qty", "pw-upper", "pw-lower", "pw-num", "pw-sym", "pw-no-amb"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", generate);
      document.getElementById(id)?.addEventListener("change", generate);
    });
    document.getElementById("pw-gen")?.addEventListener("click", generate);
    document.getElementById("pw-copy")?.addEventListener("click", () => copyText(out.value.split("\n")[0]));
    document.getElementById("pw-copy-all")?.addEventListener("click", () => copyFrom("pw-output"));
    generate();
  }

  window.CB.initTextTools = initTextTools;
})();
