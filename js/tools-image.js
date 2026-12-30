/* ==========================================================================
   CleanBox v3.2.1 — Nhóm 2: Công cụ Ảnh & PDF (9 công cụ)
   ========================================================================== */
(function () {
  "use strict";
  const {
    escapeHtml, formatBytes, toast, copyText, downloadBlob, isImageFile, loadImageFile,
    exportCanvas, mimeToExt, setupDropzone, createZipBlob, sanitizeFilename,
    registerImageReceiver, sendImageTo
  } = window.CB;

  function initImageTools() {
    initCompress();
    initResize();
    initImageToPdf();
    initCropRotate();
    initWatermark();
    initRedact();
    initStitch();
    initExifRemover();
    initColorPicker();
  }

  /* ========================================================================
     1. NÉN & ĐỔI ĐUÔI ẢNH (THUMBNAIL, XÓA LẺ, BEFORE/AFTER SLIDER, PROGRESS)
     ======================================================================== */
  function initCompress() {
    const qInput = document.getElementById("compress-quality");
    const qVal = document.getElementById("compress-quality-val");
    const fmtSel = document.getElementById("compress-format");
    const pngNote = document.getElementById("compress-png-note");
    const listEl = document.getElementById("compress-list");
    const actsEl = document.getElementById("compress-actions");
    const countEl = document.getElementById("compress-count");
    const progWrap = document.getElementById("compress-progress-wrap");
    const progBar = document.getElementById("compress-progress-bar");
    const compareWrap = document.getElementById("compress-compare-card");
    if (!qInput || !listEl) return;

    let items = [];
    let activeCompareId = null;

    const syncFormatUi = () => {
      const isPng = fmtSel.value === "image/png";
      qInput.disabled = isPng;
      pngNote?.classList.toggle("hidden", !isPng);
    };
    fmtSel.addEventListener("change", syncFormatUi);
    qInput.addEventListener("input", () => { qVal.textContent = qInput.value + "%"; });
    syncFormatUi();

    const compressOne = async (file, quality, mime) => {
      const loaded = await loadImageFile(file);
      const canvas = document.createElement("canvas");
      canvas.width = loaded.img.naturalWidth;
      canvas.height = loaded.img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (mime === "image/jpeg") {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(loaded.img, 0, 0);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Không nén được ảnh"))), mime, quality);
      });
      const ext = mimeToExt(mime);
      const base = (file.name || "anh").replace(/\.[^/.]+$/, "");
      return {
        id: "cmp-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
        file,
        blob,
        origUrl: loaded.url,
        outUrl: URL.createObjectURL(blob),
        name: `${base}.${ext}`,
        origSize: file.size,
        newSize: blob.size,
        w: canvas.width,
        h: canvas.height,
        ext: ext.toUpperCase()
      };
    };

    const cleanupItem = (it) => {
      try { URL.revokeObjectURL(it.origUrl); } catch {}
      try { URL.revokeObjectURL(it.outUrl); } catch {}
    };

    const showCompare = (item) => {
      if (!item || !compareWrap) return;
      activeCompareId = item.id;
      const box = document.getElementById("compress-compare-stage");
      const title = document.getElementById("compress-compare-title");
      title.textContent = `So sánh: ${item.name} (${formatBytes(item.origSize)} → ${formatBytes(item.newSize)})`;
      box.innerHTML = `
        <div class="compare-wrap" id="cmp-slider">
          <img src="${item.origUrl}" alt="Gốc" />
          <div class="compare-after" id="cmp-after"><img src="${item.outUrl}" alt="Sau nén" /></div>
          <div class="compare-handle" id="cmp-handle"><div class="compare-knob">↔</div></div>
          <span class="compare-tag" style="left:8px">Gốc</span>
          <span class="compare-tag" style="right:8px">${item.ext}</span>
        </div>`;
      compareWrap.classList.remove("hidden");
      const slider = document.getElementById("cmp-slider");
      const after = document.getElementById("cmp-after");
      const handle = document.getElementById("cmp-handle");
      let dragging = false;
      const updatePos = (clientX) => {
        const r = slider.getBoundingClientRect();
        const pct = Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100));
        after.style.clipPath = `inset(0 0 0 ${pct}%)`;
        handle.style.left = pct + "%";
      };
      slider.addEventListener("pointerdown", (e) => { dragging = true; slider.setPointerCapture(e.pointerId); updatePos(e.clientX); });
      slider.addEventListener("pointermove", (e) => { if (dragging) updatePos(e.clientX); });
      slider.addEventListener("pointerup", () => { dragging = false; });
    };

    const render = () => {
      actsEl.classList.toggle("hidden", items.length === 0);
      const totalOrig = items.reduce((s, i) => s + i.origSize, 0);
      const totalNew = items.reduce((s, i) => s + i.newSize, 0);
      const totalPct = totalOrig ? Math.round((1 - totalNew / totalOrig) * 100) : 0;
      countEl.textContent = `${items.length} ảnh • ${formatBytes(totalOrig)} → ${formatBytes(totalNew)} (${totalPct >= 0 ? "-" + totalPct : "+" + Math.abs(totalPct)}%)`;

      listEl.innerHTML = items.map((it) => {
        const pct = Math.round((1 - it.newSize / Math.max(1, it.origSize)) * 100);
        const badge = pct >= 0
          ? `<span class="text-success" style="font-weight:800">-${pct}%</span>`
          : `<span class="text-warning" style="font-weight:800">+${Math.abs(pct)}%</span>`;
        return `
          <div class="item-row">
            <div class="item-left">
              <img src="${it.outUrl}" alt="${escapeHtml(it.name)}" class="item-thumb" />
              <div style="min-width:0">
                <div class="item-title">${escapeHtml(it.name)}</div>
                <div class="item-meta">
                  <span>${it.w}×${it.h}</span>
                  <span>• ${formatBytes(it.origSize)} → <strong>${formatBytes(it.newSize)}</strong></span>
                  ${badge}
                  <span class="pill pill-primary" style="padding:1px 6px;font-size:10px">${it.ext}</span>
                </div>
              </div>
            </div>
            <div class="btn-group">
              <button type="button" class="btn btn-sm" data-cmp-view="${it.id}">So sánh</button>
              <button type="button" class="btn btn-sm btn-primary" data-cmp-dl="${it.id}">Lưu</button>
              <button type="button" class="btn btn-sm btn-soft" data-cmp-pdf="${it.id}" title="Gửi sang Gộp PDF">→ PDF</button>
              <button type="button" class="btn btn-sm btn-danger-ghost" data-cmp-rm="${it.id}" aria-label="Xóa">✕</button>
            </div>
          </div>`;
      }).join("");
      if (!items.some((i) => i.id === activeCompareId)) compareWrap?.classList.add("hidden");
    };

    const handleFiles = async (files) => {
      const imgs = files.filter(isImageFile);
      if (!imgs.length) { toast("Không có tệp ảnh hợp lệ", "warning"); return; }
      const q = parseInt(qInput.value, 10) / 100;
      const mime = fmtSel.value;
      progWrap.classList.remove("hidden");
      progBar.style.width = "0%";
      let ok = 0;
      for (let i = 0; i < imgs.length; i++) {
        try {
          const res = await compressOne(imgs[i], q, mime);
          items.unshift(res);
          ok++;
        } catch (err) {
          toast(`Lỗi ảnh ${imgs[i].name}: ${err.message}`, "error");
        }
        progBar.style.width = Math.round(((i + 1) / imgs.length) * 100) + "%";
      }
      setTimeout(() => progWrap.classList.add("hidden"), 400);
      render();
      if (ok) {
        toast(`Đã nén ${ok}/${imgs.length} ảnh`, "success");
        showCompare(items[0]);
      }
    };

    setupDropzone("compress-dropzone", "compress-file-input", handleFiles, { toolId: "image-compress" });
    registerImageReceiver("image-compress", handleFiles);

    listEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.cmpDl) {
        const it = items.find((i) => i.id === btn.dataset.cmpDl);
        if (it) downloadBlob(it.blob, it.name);
      } else if (btn.dataset.cmpView) {
        const it = items.find((i) => i.id === btn.dataset.cmpView);
        if (it) showCompare(it);
      } else if (btn.dataset.cmpPdf) {
        const it = items.find((i) => i.id === btn.dataset.cmpPdf);
        if (it) sendImageTo("image-to-pdf", it.blob, it.name);
      } else if (btn.dataset.cmpRm) {
        const idx = items.findIndex((i) => i.id === btn.dataset.cmpRm);
        if (idx >= 0) { cleanupItem(items[idx]); items.splice(idx, 1); render(); }
      }
    });

    document.getElementById("compress-reapply")?.addEventListener("click", async () => {
      if (!items.length) return;
      const q = parseInt(qInput.value, 10) / 100;
      const mime = fmtSel.value;
      const old = items;
      const next = [];
      progWrap.classList.remove("hidden");
      for (let i = 0; i < old.length; i++) {
        try { next.push(await compressOne(old[i].file, q, mime)); }
        catch (err) { next.push(old[i]); toast(err.message, "error"); }
        progBar.style.width = Math.round(((i + 1) / old.length) * 100) + "%";
      }
      old.forEach((o) => { if (!next.includes(o)) cleanupItem(o); });
      items = next;
      setTimeout(() => progWrap.classList.add("hidden"), 400);
      render();
      if (items[0]) showCompare(items[0]);
      toast("Đã nén lại toàn bộ theo cài đặt mới", "success");
    });

    document.getElementById("compress-zip")?.addEventListener("click", async () => {
      if (!items.length) return;
      try {
        const blob = await createZipBlob(items.map((i) => ({ name: i.name, blob: i.blob })));
        downloadBlob(blob, "cleanbox-images.zip");
        toast(`Đã tải gói ${items.length} ảnh (.zip)`, "success");
      } catch (err) { toast(err.message, "error"); }
    });

    document.getElementById("compress-clear")?.addEventListener("click", () => {
      items.forEach(cleanupItem);
      items = [];
      render();
    });
  }

  /* ========================================================================
     2. ĐỔI KÍCH THƯỚC ẢNH (PRESETS + CTRL+V + onerror)
     ======================================================================== */
  function initResize() {
    const controls = document.getElementById("resize-controls");
    const wEl = document.getElementById("resize-width");
    const hEl = document.getElementById("resize-height");
    const lockEl = document.getElementById("resize-lock-ratio");
    const prevImg = document.getElementById("resize-preview");
    const infoEl = document.getElementById("resize-original-info");
    if (!controls) return;

    let imgObj = null, baseName = "anh", ratio = 1, curUrl = null;

    const load = async (files) => {
      try {
        const loaded = await loadImageFile(files[0]);
        if (curUrl) URL.revokeObjectURL(curUrl);
        curUrl = loaded.url;
        imgObj = loaded.img;
        baseName = loaded.name.replace(/\.[^/.]+$/, "");
        ratio = imgObj.naturalWidth / imgObj.naturalHeight;
        wEl.value = imgObj.naturalWidth;
        hEl.value = imgObj.naturalHeight;
        prevImg.src = curUrl;
        infoEl.textContent = `${loaded.name} (${imgObj.naturalWidth} × ${imgObj.naturalHeight} px • ${formatBytes(loaded.size)})`;
        controls.classList.remove("hidden");
      } catch (err) { toast(err.message, "error"); }
    };

    setupDropzone("resize-dropzone", "resize-file-input", load, { toolId: "image-resize" });
    registerImageReceiver("image-resize", load);

    wEl.addEventListener("input", () => {
      if (lockEl.checked && wEl.value > 0) hEl.value = Math.max(1, Math.round(wEl.value / ratio));
    });
    hEl.addEventListener("input", () => {
      if (lockEl.checked && hEl.value > 0) wEl.value = Math.max(1, Math.round(hEl.value * ratio));
    });

    document.querySelectorAll("[data-resize-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!imgObj) return;
        const p = btn.dataset.resizePreset;
        if (p === "50%") { wEl.value = Math.max(1, Math.round(imgObj.naturalWidth * 0.5)); hEl.value = Math.max(1, Math.round(imgObj.naturalHeight * 0.5)); }
        else if (p === "75%") { wEl.value = Math.max(1, Math.round(imgObj.naturalWidth * 0.75)); hEl.value = Math.max(1, Math.round(imgObj.naturalHeight * 0.75)); }
        else if (p === "100%") { wEl.value = imgObj.naturalWidth; hEl.value = imgObj.naturalHeight; }
        else {
          const [pw, ph] = p.split("x").map(Number);
          lockEl.checked = false;
          wEl.value = pw;
          hEl.value = ph;
        }
      });
    });

    document.getElementById("resize-export")?.addEventListener("click", () => {
      if (!imgObj) return;
      const w = parseInt(wEl.value, 10), h = parseInt(hEl.value, 10);
      if (!w || !h || w <= 0 || h <= 0) { toast("Kích thước không hợp lệ", "warning"); return; }
      const mime = document.getElementById("resize-format").value;
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(imgObj, 0, 0, w, h);
      exportCanvas(c, mime, 0.92, `${baseName}-${w}x${h}.${mimeToExt(mime)}`);
    });
  }

  /* ========================================================================
     3. GỘP ẢNH THÀNH PDF (OBJECT URL NHẸ RAM + DRAG REORDER + QUALITY)
     ======================================================================== */
  function initImageToPdf() {
    const listEl = document.getElementById("pdf-list");
    const actsEl = document.getElementById("pdf-actions");
    if (!listEl) return;

    let pages = [];
    let dragSrcIdx = null;

    const cleanup = (it) => { try { URL.revokeObjectURL(it.url); } catch {} };

    const render = () => {
      actsEl.classList.toggle("hidden", pages.length === 0);
      listEl.innerHTML = pages.map((it, idx) => `
        <div class="item-row" draggable="true" data-pdf-idx="${idx}">
          <div class="item-left">
            <span class="item-idx" title="Kéo để sắp xếp">${idx + 1}</span>
            <img src="${it.url}" alt="${escapeHtml(it.name)}" class="item-thumb" style="transform:rotate(${it.rot}deg)" />
            <div style="min-width:0">
              <div class="item-title">${escapeHtml(it.name)}</div>
              <div class="item-meta">${formatBytes(it.size)}${it.rot ? ` • Xoay ${it.rot}°` : ""} • Kéo để đổi thứ tự</div>
            </div>
          </div>
          <div class="btn-group">
            <button type="button" class="btn btn-sm" data-pdf-rot="${idx}" title="Xoay 90°">↻</button>
            <button type="button" class="btn btn-sm" data-pdf-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="btn btn-sm" data-pdf-down="${idx}" ${idx === pages.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="btn btn-sm btn-danger-ghost" data-pdf-rm="${idx}">✕</button>
          </div>
        </div>`).join("");
    };

    const addFiles = async (files) => {
      let added = 0;
      for (const f of files) {
        if (!isImageFile(f)) continue;
        try {
          const loaded = await loadImageFile(f);
          pages.push({ id: Math.random(), name: loaded.name, size: loaded.size, url: loaded.url, img: loaded.img, rot: 0 });
          added++;
        } catch (err) { toast(`Lỗi ảnh ${f.name}: ${err.message}`, "error"); }
      }
      render();
      if (added) toast(`Đã thêm ${added} trang ảnh`, "success");
    };

    setupDropzone("pdf-dropzone", "pdf-file-input", addFiles, { toolId: "image-to-pdf" });
    registerImageReceiver("image-to-pdf", addFiles);

    listEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.pdfRot !== undefined) { const i = +b.dataset.pdfRot; pages[i].rot = (pages[i].rot + 90) % 360; render(); }
      else if (b.dataset.pdfUp !== undefined) { const i = +b.dataset.pdfUp; if (i > 0) { [pages[i], pages[i - 1]] = [pages[i - 1], pages[i]]; render(); } }
      else if (b.dataset.pdfDown !== undefined) { const i = +b.dataset.pdfDown; if (i < pages.length - 1) { [pages[i], pages[i + 1]] = [pages[i + 1], pages[i]]; render(); } }
      else if (b.dataset.pdfRm !== undefined) { const i = +b.dataset.pdfRm; cleanup(pages[i]); pages.splice(i, 1); render(); }
    });

    // Kéo thả sắp xếp thứ tự trang
    listEl.addEventListener("dragstart", (e) => {
      const row = e.target.closest("[data-pdf-idx]");
      if (!row) return;
      dragSrcIdx = +row.dataset.pdfIdx;
      row.classList.add("dragging");
    });
    listEl.addEventListener("dragend", (e) => e.target.closest("[data-pdf-idx]")?.classList.remove("dragging"));
    listEl.addEventListener("dragover", (e) => {
      const row = e.target.closest("[data-pdf-idx]");
      if (!row) return;
      e.preventDefault();
      row.classList.add("drag-target");
    });
    listEl.addEventListener("dragleave", (e) => e.target.closest("[data-pdf-idx]")?.classList.remove("drag-target"));
    listEl.addEventListener("drop", (e) => {
      const row = e.target.closest("[data-pdf-idx]");
      if (!row || dragSrcIdx === null) return;
      e.preventDefault();
      row.classList.remove("drag-target");
      const dst = +row.dataset.pdfIdx;
      if (dst !== dragSrcIdx) {
        const [moved] = pages.splice(dragSrcIdx, 1);
        pages.splice(dst, 0, moved);
        render();
      }
      dragSrcIdx = null;
    });

    document.getElementById("pdf-clear")?.addEventListener("click", () => { pages.forEach(cleanup); pages = []; render(); });

    const preparePage = (it, maxDim, jpegQ) => {
      const rot = it.rot || 0;
      const swap = rot === 90 || rot === 270;
      const natW = it.img.naturalWidth, natH = it.img.naturalHeight;
      const scale = maxDim ? Math.min(1, maxDim / Math.max(natW, natH)) : 1;
      const w = Math.round(natW * scale), h = Math.round(natH * scale);
      const c = document.createElement("canvas");
      c.width = swap ? h : w;
      c.height = swap ? w : h;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(it.img, -w / 2, -h / 2, w, h);
      return { dataUrl: c.toDataURL("image/jpeg", jpegQ), w: c.width, h: c.height };
    };

    document.getElementById("pdf-export")?.addEventListener("click", () => {
      if (!pages.length) { toast("Chưa có ảnh nào", "warning"); return; }
      const rawName = (document.getElementById("pdf-filename")?.value || "cleanbox-merged").trim().replace(/\.pdf$/i, "");
      const filename = sanitizeFilename(rawName, "cleanbox-merged") + ".pdf";
      const mode = document.getElementById("pdf-page-mode").value;
      const qPreset = document.getElementById("pdf-quality").value;
      const maxDim = qPreset === "light" ? 1400 : qPreset === "balanced" ? 2000 : 0;
      const jpegQ = qPreset === "light" ? 0.72 : qPreset === "balanced" ? 0.85 : 0.94;
      const margin = parseInt(document.getElementById("pdf-margin")?.value || "10", 10);

      if (window.jspdf && window.jspdf.jsPDF) {
        const { jsPDF } = window.jspdf;
        let doc = null;
        pages.forEach((p, i) => {
          const prep = preparePage(p, maxDim, jpegQ);
          if (mode === "fit") {
            // Giữ trang fit vừa phải (tối đa 297mm cạnh dài để tránh PDF khổng lồ)
            const ratio = Math.min(297 / Math.max(prep.w, prep.h), 0.264583);
            const wMm = Math.max(20, prep.w * ratio);
            const hMm = Math.max(20, prep.h * ratio);
            const orient = wMm > hMm ? "l" : "p";
            if (i === 0) doc = new jsPDF({ orientation: orient, unit: "mm", format: [wMm, hMm] });
            else doc.addPage([wMm, hMm], orient);
            doc.addImage(prep.dataUrl, "JPEG", 0, 0, wMm, hMm);
          } else {
            if (i === 0) doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
            else doc.addPage("a4", "p");
            const pw = doc.internal.pageSize.getWidth();
            const ph = doc.internal.pageSize.getHeight();
            const r = Math.min((pw - margin * 2) / prep.w, (ph - margin * 2) / prep.h);
            const dw = prep.w * r, dh = prep.h * r;
            doc.addImage(prep.dataUrl, "JPEG", (pw - dw) / 2, (ph - dh) / 2, dw, dh);
          }
        });
        doc.save(filename);
        toast(`Đã xuất ${filename} (${pages.length} trang)`, "success");
      } else {
        const printArea = document.getElementById("print-pdf-area");
        printArea.innerHTML = pages.map((p) => `<img src="${preparePage(p, 1800, 0.85).dataUrl}" />`).join("");
        toast("Đang mở hộp thoại Lưu dưới dạng PDF...", "info");
        setTimeout(() => {
          window.print();
          printArea.innerHTML = "";
        }, 180);
      }
    });
  }

  /* ========================================================================
     4. CẮT & XOAY ẢNH (8 TAY NẮM RESIZE + XOAY TỰ DO + PRESET ẢNH THẺ + WxH)
     ======================================================================== */
  function initCropRotate() {
    const ws = document.getElementById("crop-workspace");
    const canvas = document.getElementById("crop-canvas");
    if (!ws || !canvas) return;
    const ctx = canvas.getContext("2d");
    const infoEl = document.getElementById("crop-info");
    const rectInfo = document.getElementById("crop-rect-info");
    const angleEl = document.getElementById("crop-angle");
    const angleVal = document.getElementById("crop-angle-val");

    let baseImg = null, baseName = "anh-cat", baseUrl = null;
    let rot90 = 0, freeAngle = 0, flipH = 1, flipV = 1;
    let srcCanvas = document.createElement("canvas");
    let aspect = 0, scale = 1, srcScale = 1, rafCrop = 0;
    let rect = { x: 0, y: 0, w: 100, h: 100 };
    let drag = null;

    const rebuildSource = (resetBox = false, fullRes = false) => {
      if (!baseImg) return;
      const totalRad = ((rot90 + freeAngle) * Math.PI) / 180;
      const nw = baseImg.naturalWidth, nh = baseImg.naturalHeight;
      const prevScale = fullRes ? 1 : Math.min(1, 1400 / Math.max(nw, nh));
      srcScale = prevScale;
      const sw = Math.max(1, Math.round(nw * prevScale));
      const sh = Math.max(1, Math.round(nh * prevScale));
      const cos = Math.abs(Math.cos(totalRad)), sin = Math.abs(Math.sin(totalRad));
      srcCanvas.width = Math.max(1, Math.round(sw * cos + sh * sin));
      srcCanvas.height = Math.max(1, Math.round(sw * sin + sh * cos));
      const sctx = srcCanvas.getContext("2d");
      sctx.clearRect(0, 0, srcCanvas.width, srcCanvas.height);
      sctx.save();
      sctx.translate(srcCanvas.width / 2, srcCanvas.height / 2);
      sctx.rotate(totalRad);
      sctx.scale(flipH, flipV);
      sctx.drawImage(baseImg, -sw / 2, -sh / 2, sw, sh);
      sctx.restore();
      if (resetBox) resetCropRect();
      draw();
    };

    const resetCropRect = () => {
      const sw = srcCanvas.width, sh = srcCanvas.height;
      let w = sw * 0.8, h = sh * 0.8;
      if (aspect > 0) {
        if (w / h > aspect) w = h * aspect;
        else h = w / aspect;
      }
      rect = { x: Math.round((sw - w) / 2), y: Math.round((sh - h) / 2), w: Math.round(w), h: Math.round(h) };
    };

    const getHandles = () => {
      const rx = rect.x * scale, ry = rect.y * scale, rw = rect.w * scale, rh = rect.h * scale;
      return {
        nw: [rx, ry], n: [rx + rw / 2, ry], ne: [rx + rw, ry],
        e: [rx + rw, ry + rh / 2], se: [rx + rw, ry + rh],
        s: [rx + rw / 2, ry + rh], sw: [rx, ry + rh], w: [rx, ry + rh / 2]
      };
    };

    const draw = () => {
      if (!srcCanvas.width) return;
      scale = Math.min(1, 760 / srcCanvas.width, 400 / srcCanvas.height);
      canvas.width = Math.round(srcCanvas.width * scale);
      canvas.height = Math.round(srcCanvas.height * scale);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(srcCanvas, 0, 0, canvas.width, canvas.height);

      const rx = rect.x * scale, ry = rect.y * scale, rw = rect.w * scale, rh = rect.h * scale;
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(0, 0, canvas.width, ry);
      ctx.fillRect(0, ry + rh, canvas.width, canvas.height - (ry + rh));
      ctx.fillRect(0, ry, rx, rh);
      ctx.fillRect(rx + rw, ry, canvas.width - (rx + rw), rh);

      // Rule of thirds grid
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(rx + (rw * i) / 3, ry); ctx.lineTo(rx + (rw * i) / 3, ry + rh); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx, ry + (rh * i) / 3); ctx.lineTo(rx + rw, ry + (rh * i) / 3); ctx.stroke();
      }

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);

      // 8 handles
      const hs = getHandles();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2;
      Object.values(hs).forEach(([hx, hy]) => {
        ctx.fillRect(hx - 5, hy - 5, 10, 10);
        ctx.strokeRect(hx - 5, hy - 5, 10, 10);
      });
      rectInfo.textContent = `Vùng cắt: ${Math.round(rect.w)} × ${Math.round(rect.h)} px (Gốc: ${srcCanvas.width} × ${srcCanvas.height} px)`;
    };

    const load = async (files) => {
      try {
        const loaded = await loadImageFile(files[0]);
        if (baseUrl) URL.revokeObjectURL(baseUrl);
        baseUrl = loaded.url;
        baseImg = loaded.img;
        baseName = loaded.name.replace(/\.[^/.]+$/, "");
        rot90 = 0; freeAngle = 0; flipH = 1; flipV = 1;
        angleEl.value = "0"; angleVal.textContent = "0°";
        infoEl.textContent = `${loaded.name} (${baseImg.naturalWidth} × ${baseImg.naturalHeight} px)`;
        ws.classList.remove("hidden");
        rebuildSource(true);
      } catch (err) { toast(err.message, "error"); }
    };

    setupDropzone("crop-dropzone", "crop-file-input", load, { toolId: "image-crop" });
    registerImageReceiver("image-crop", load);

    const toSrc = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        cx: (e.clientX - r.left) * (canvas.width / r.width),
        cy: (e.clientY - r.top) * (canvas.height / r.height),
        x: Math.max(0, Math.min(srcCanvas.width, ((e.clientX - r.left) * (canvas.width / r.width)) / scale)),
        y: Math.max(0, Math.min(srcCanvas.height, ((e.clientY - r.top) * (canvas.height / r.height)) / scale))
      };
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (!baseImg) return;
      canvas.setPointerCapture(e.pointerId);
      const pt = toSrc(e);
      const hs = getHandles();
      for (const [key, [hx, hy]] of Object.entries(hs)) {
        if (Math.hypot(pt.cx - hx, pt.cy - hy) <= 12) {
          drag = { mode: "handle", handle: key, orig: { ...rect }, startX: pt.x, startY: pt.y };
          return;
        }
      }
      if (pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h) {
        drag = { mode: "move", orig: { ...rect }, startX: pt.x, startY: pt.y };
      } else {
        drag = { mode: "draw", startX: pt.x, startY: pt.y };
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!drag || !baseImg) return;
      const pt = toSrc(e);
      const sw = srcCanvas.width, sh = srcCanvas.height;
      const minS = 16;

      if (drag.mode === "move") {
        rect.x = Math.round(Math.max(0, Math.min(sw - rect.w, drag.orig.x + (pt.x - drag.startX))));
        rect.y = Math.round(Math.max(0, Math.min(sh - rect.h, drag.orig.y + (pt.y - drag.startY))));
      } else if (drag.mode === "handle") {
        const o = drag.orig;
        let x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
        if (drag.handle.includes("w")) x1 = Math.min(x2 - minS, Math.max(0, pt.x));
        if (drag.handle.includes("e")) x2 = Math.max(x1 + minS, Math.min(sw, pt.x));
        if (drag.handle.includes("n")) y1 = Math.min(y2 - minS, Math.max(0, pt.y));
        if (drag.handle.includes("s")) y2 = Math.max(y1 + minS, Math.min(sh, pt.y));
        let w = x2 - x1, h = y2 - y1;
        if (aspect > 0) {
          if (drag.handle === "n" || drag.handle === "s") { w = Math.min(sw, h * aspect); h = w / aspect; }
          else { h = Math.min(sh, w / aspect); w = h * aspect; }
          if (drag.handle.includes("w")) x1 = x2 - w;
          if (drag.handle.includes("n")) y1 = y2 - h;
        }
        x1 = Math.max(0, Math.min(sw - minS, x1));
        y1 = Math.max(0, Math.min(sh - minS, y1));
        w = Math.min(w, sw - x1);
        h = Math.min(h, sh - y1);
        rect = { x: Math.round(x1), y: Math.round(y1), w: Math.round(w), h: Math.round(h) };
      } else {
        const dx = pt.x - drag.startX, dy = pt.y - drag.startY;
        let w = Math.abs(dx), h = Math.abs(dy);
        if (aspect > 0) h = w / aspect;
        let x = dx < 0 ? drag.startX - w : drag.startX;
        let y = dy < 0 ? drag.startY - h : drag.startY;
        if (x < 0) { w += x; x = 0; }
        if (y < 0) { h += y; y = 0; }
        w = Math.min(w, sw - x);
        h = Math.min(h, sh - y);
        if (aspect > 0) {
          if (w / Math.max(1, h) > aspect) w = h * aspect;
          else h = w / aspect;
          if (dx < 0) x = drag.startX - w;
          if (dy < 0) y = drag.startY - h;
        }
        if (w >= minS && h >= minS) {
          rect = { x: Math.round(Math.max(0, x)), y: Math.round(Math.max(0, y)), w: Math.round(w), h: Math.round(h) };
        }
      }
      draw();
    });
    canvas.addEventListener("pointerup", () => { drag = null; });
    canvas.addEventListener("pointercancel", () => { drag = null; });

    document.querySelectorAll("[data-crop-op]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const op = btn.dataset.cropOp;
        if (op === "rotL") rot90 = (rot90 - 90) % 360;
        else if (op === "rotR") rot90 = (rot90 + 90) % 360;
        else if (op === "flipH") flipH *= -1;
        else if (op === "flipV") flipV *= -1;
        else if (op === "reset") { rot90 = 0; freeAngle = 0; flipH = 1; flipV = 1; angleEl.value = "0"; angleVal.textContent = "0°"; }
        rebuildSource(true);
      });
    });

    angleEl.addEventListener("input", () => {
      freeAngle = parseInt(angleEl.value, 10) || 0;
      angleVal.textContent = freeAngle + "°";
      cancelAnimationFrame(rafCrop);
      rafCrop = requestAnimationFrame(() => rebuildSource(false, false));
    });

    document.querySelectorAll(".crop-aspect-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        aspect = parseFloat(btn.dataset.aspect) || 0;
        document.querySelectorAll(".crop-aspect-btn").forEach((b) => b.classList.toggle("btn-active", b === btn));
        resetCropRect();
        draw();
      });
    });

    document.getElementById("crop-export")?.addEventListener("click", () => {
      if (!baseImg || rect.w < 1 || rect.h < 1) return;
      const inv = 1 / (srcScale || 1);
      const sx = Math.round(rect.x * inv), sy = Math.round(rect.y * inv);
      const sw = Math.max(1, Math.round(rect.w * inv)), sh = Math.max(1, Math.round(rect.h * inv));
      const outW = parseInt(document.getElementById("crop-out-w")?.value, 10) || sw;
      const outH = parseInt(document.getElementById("crop-out-h")?.value, 10) || sh;
      const mime = document.getElementById("crop-format").value;
      // Tái tạo ảnh xoay ở độ phân giải gốc khi xuất để giữ độ nét tối đa
      const totalRad = ((rot90 + freeAngle) * Math.PI) / 180;
      const nw = baseImg.naturalWidth, nh = baseImg.naturalHeight;
      const cos = Math.abs(Math.cos(totalRad)), sin = Math.abs(Math.sin(totalRad));
      const fullSrc = document.createElement("canvas");
      fullSrc.width = Math.max(1, Math.round(nw * cos + nh * sin));
      fullSrc.height = Math.max(1, Math.round(nw * sin + nh * cos));
      const fsctx = fullSrc.getContext("2d");
      fsctx.translate(fullSrc.width / 2, fullSrc.height / 2);
      fsctx.rotate(totalRad);
      fsctx.scale(flipH, flipV);
      fsctx.drawImage(baseImg, -nw / 2, -nh / 2);
      const out = document.createElement("canvas");
      out.width = Math.max(1, outW);
      out.height = Math.max(1, outH);
      out.getContext("2d").drawImage(fullSrc, sx, sy, sw, sh, 0, 0, out.width, out.height);
      exportCanvas(out, mime, 0.92, `${baseName}-crop-${out.width}x${out.height}.${mimeToExt(mime)}`);
    });
  }

  /* ========================================================================
     5. ĐÓNG DẤU ẢNH (rAF ANTI-LAG + XOAY GÓC + KHOẢNG CÁCH + CTRL+V)
     ======================================================================== */
  function initWatermark() {
    const ws = document.getElementById("wm-workspace");
    const canvas = document.getElementById("wm-canvas");
    if (!ws || !canvas) return;
    let baseImg = null, baseUrl = null, logoImg = null, logoUrl = null, baseName = "anh-watermark", rafId = 0;

    const drawWm = (target) => {
      if (!baseImg) return;
      const ctx = target.getContext("2d");
      const w = target.width, h = target.height;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(baseImg, 0, 0, w, h);

      const mode = document.getElementById("wm-mode").value;
      const pos = document.getElementById("wm-position").value;
      const opacity = parseInt(document.getElementById("wm-opacity").value, 10) / 100;
      const sizeVal = parseInt(document.getElementById("wm-size").value, 10);
      const angle = (parseInt(document.getElementById("wm-angle")?.value || "-30", 10) * Math.PI) / 180;
      const gap = parseFloat(document.getElementById("wm-gap")?.value || "1.8");

      document.getElementById("wm-opacity-val").textContent = Math.round(opacity * 100) + "%";
      document.getElementById("wm-size-val").textContent = sizeVal;
      const av = document.getElementById("wm-angle-val"); if (av) av.textContent = Math.round((angle * 180) / Math.PI) + "°";

      const sf = w / 800;
      const pad = Math.round(24 * sf);
      ctx.save();
      ctx.globalAlpha = opacity;

      if (mode === "text") {
        const text = document.getElementById("wm-text").value || "";
        const color = document.getElementById("wm-color").value;
        const fontSize = Math.max(12, Math.round(sizeVal * sf));
        ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
        ctx.fillStyle = color;
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = Math.max(2, 4 * sf);

        if (pos === "tile") {
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          // Giới hạn bước lặp để tránh treo tab trên ảnh 4K
          const stepX = Math.max(w / 14, ctx.measureText(text).width + fontSize * gap);
          const stepY = Math.max(h / 14, fontSize * gap * 2);
          for (let y = -h * 0.2; y < h * 1.25; y += stepY) {
            for (let x = -w * 0.2; x < w * 1.25; x += stepX) {
              ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.fillText(text, 0, 0); ctx.restore();
            }
          }
        } else {
          let x = w - pad, y = h - pad;
          ctx.textAlign = "right"; ctx.textBaseline = "bottom";
          if (pos === "bottom-left") { x = pad; ctx.textAlign = "left"; }
          if (pos === "top-left") { x = pad; y = pad; ctx.textAlign = "left"; ctx.textBaseline = "top"; }
          if (pos === "top-right") { x = w - pad; y = pad; ctx.textAlign = "right"; ctx.textBaseline = "top"; }
          if (pos === "center") { x = w / 2; y = h / 2; ctx.textAlign = "center"; ctx.textBaseline = "middle"; }
          ctx.save(); ctx.translate(x, y); ctx.rotate(pos === "center" ? angle : 0); ctx.fillText(text, 0, 0); ctx.restore();
        }
      } else if (logoImg) {
        const lw = Math.max(24, Math.round((w * sizeVal) / 200));
        const lh = Math.round(lw * (logoImg.naturalHeight / logoImg.naturalWidth));
        if (pos === "tile") {
          const sx = Math.max(w / 10, lw * gap), sy = Math.max(h / 10, lh * gap);
          for (let y = pad; y < h; y += sy) {
            for (let x = pad; x < w; x += sx) ctx.drawImage(logoImg, x, y, lw, lh);
          }
        } else {
          let x = w - lw - pad, y = h - lh - pad;
          if (pos === "bottom-left") x = pad;
          if (pos === "top-left") { x = pad; y = pad; }
          if (pos === "top-right") { x = w - lw - pad; y = pad; }
          if (pos === "center") { x = (w - lw) / 2; y = (h - lh) / 2; }
          ctx.drawImage(logoImg, x, y, lw, lh);
        }
      }
      ctx.restore();
    };

    const scheduleRender = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!baseImg) return;
        const s = Math.min(1, 760 / baseImg.naturalWidth, 400 / baseImg.naturalHeight);
        canvas.width = Math.round(baseImg.naturalWidth * s);
        canvas.height = Math.round(baseImg.naturalHeight * s);
        drawWm(canvas);
      });
    };

    const load = async (files) => {
      try {
        const loaded = await loadImageFile(files[0]);
        if (baseUrl) URL.revokeObjectURL(baseUrl);
        baseUrl = loaded.url;
        baseImg = loaded.img;
        baseName = loaded.name.replace(/\.[^/.]+$/, "");
        document.getElementById("wm-info").textContent = `${loaded.name} (${baseImg.naturalWidth} × ${baseImg.naturalHeight} px)`;
        ws.classList.remove("hidden");
        scheduleRender();
      } catch (err) { toast(err.message, "error"); }
    };
    setupDropzone("wm-dropzone", "wm-file-input", load, { toolId: "image-watermark" });
    registerImageReceiver("image-watermark", load);

    document.getElementById("wm-logo-input")?.addEventListener("change", async (e) => {
      if (!e.target.files[0]) return;
      try {
        const loaded = await loadImageFile(e.target.files[0]);
        if (logoUrl) URL.revokeObjectURL(logoUrl);
        logoUrl = loaded.url;
        logoImg = loaded.img;
        scheduleRender();
      }
      catch (err) { toast(err.message, "error"); }
    });
    document.getElementById("wm-mode")?.addEventListener("change", (e) => {
      const m = e.target.value;
      document.getElementById("wm-text-controls").classList.toggle("hidden", m !== "text");
      document.getElementById("wm-logo-controls").classList.toggle("hidden", m !== "logo");
      scheduleRender();
    });
    ["wm-position", "wm-opacity", "wm-size", "wm-text", "wm-color", "wm-angle", "wm-gap"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", scheduleRender);
      document.getElementById(id)?.addEventListener("change", scheduleRender);
    });
    document.getElementById("wm-export")?.addEventListener("click", () => {
      if (!baseImg) return;
      const mime = document.getElementById("wm-format").value;
      const out = document.createElement("canvas");
      out.width = baseImg.naturalWidth; out.height = baseImg.naturalHeight;
      drawWm(out);
      exportCanvas(out, mime, 0.92, `${baseName}-watermarked.${mimeToExt(mime)}`);
    });
  }

  /* ========================================================================
     6. CHE MỜ NHẠY CẢM (BLUR / PIXELATE / SOLID BLACK) — MỚI
     ======================================================================== */
  function initRedact() {
    const ws = document.getElementById("redact-workspace");
    const canvas = document.getElementById("redact-canvas");
    if (!ws || !canvas) return;
    const ctx = canvas.getContext("2d");
    let baseImg = null, baseUrl = null, baseName = "anh-da-che", boxes = [], drawing = null, scale = 1, rafRedact = 0;
    const prevCanvas = document.createElement("canvas");
    const supportsCssFilter = (() => {
      try {
        const c = document.createElement("canvas").getContext("2d");
        return c && "filter" in c;
      } catch { return false; }
    })();

    const applyMaskToCtx = (targetCtx, src, srcW, srcH, b, s = 1) => {
      const x = Math.max(0, Math.round(b.x * s)), y = Math.max(0, Math.round(b.y * s));
      const w = Math.round(b.w * s), h = Math.round(b.h * s);
      if (w < 2 || h < 2) return;
      if (b.mode === "solid") {
        targetCtx.fillStyle = b.color || "#0f172a";
        targetCtx.fillRect(x, y, w, h);
      } else if (b.mode === "pixelate") {
        const block = Math.max(3, Math.round(b.strength * (srcW / 600)));
        const tw = Math.max(1, Math.round(w / block));
        const th = Math.max(1, Math.round(h / block));
        const tmp = document.createElement("canvas");
        tmp.width = tw; tmp.height = th;
        tmp.getContext("2d").drawImage(src, x, y, w, h, 0, 0, tw, th);
        targetCtx.save();
        targetCtx.imageSmoothingEnabled = false;
        targetCtx.drawImage(tmp, 0, 0, tw, th, x, y, w, h);
        targetCtx.restore();
      } else if (supportsCssFilter) {
        targetCtx.save();
        targetCtx.beginPath();
        targetCtx.rect(x, y, w, h);
        targetCtx.clip();
        targetCtx.filter = `blur(${Math.max(3, b.strength * s)}px)`;
        targetCtx.drawImage(src, 0, 0, srcW, srcH);
        targetCtx.restore();
      } else {
        // Fallback Blur tương thích Safari cũ / Android WebView cũ (downscale + upscale mượt)
        const factor = Math.max(4, Math.round(b.strength * 0.9));
        const tw = Math.max(1, Math.round(w / factor));
        const th = Math.max(1, Math.round(h / factor));
        const tmp = document.createElement("canvas");
        tmp.width = tw; tmp.height = th;
        const tctx = tmp.getContext("2d");
        tctx.imageSmoothingEnabled = true;
        tctx.drawImage(src, x, y, w, h, 0, 0, tw, th);
        targetCtx.save();
        targetCtx.imageSmoothingEnabled = true;
        targetCtx.drawImage(tmp, 0, 0, tw, th, x, y, w, h);
        targetCtx.restore();
      }
    };

    const render = () => {
      if (!baseImg || !prevCanvas.width) return;
      canvas.width = prevCanvas.width;
      canvas.height = prevCanvas.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(prevCanvas, 0, 0);
      boxes.forEach((b) => applyMaskToCtx(ctx, prevCanvas, prevCanvas.width, prevCanvas.height, b, scale));
      if (drawing) {
        applyMaskToCtx(ctx, prevCanvas, prevCanvas.width, prevCanvas.height, drawing, scale);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.strokeRect(drawing.x * scale, drawing.y * scale, drawing.w * scale, drawing.h * scale);
      }
      document.getElementById("redact-count").textContent = `${boxes.length} vùng đã che`;
    };

    const scheduleRender = () => {
      cancelAnimationFrame(rafRedact);
      rafRedact = requestAnimationFrame(render);
    };

    const load = async (files) => {
      try {
        const loaded = await loadImageFile(files[0]);
        if (baseUrl) URL.revokeObjectURL(baseUrl);
        baseUrl = loaded.url;
        baseImg = loaded.img;
        baseName = loaded.name.replace(/\.[^/.]+$/, "");
        boxes = [];
        scale = Math.min(1, 780 / baseImg.naturalWidth, 430 / baseImg.naturalHeight);
        prevCanvas.width = Math.max(1, Math.round(baseImg.naturalWidth * scale));
        prevCanvas.height = Math.max(1, Math.round(baseImg.naturalHeight * scale));
        prevCanvas.getContext("2d").drawImage(baseImg, 0, 0, prevCanvas.width, prevCanvas.height);
        document.getElementById("redact-info").textContent = `${loaded.name} — Kéo chuột/chạm tay lên vùng cần che (SĐT, CCCD, khuôn mặt)`;
        ws.classList.remove("hidden");
        render();
      } catch (err) { toast(err.message, "error"); }
    };
    setupDropzone("redact-dropzone", "redact-file-input", load, { toolId: "image-redact" });
    registerImageReceiver("image-redact", load);

    const ptOf = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(baseImg.naturalWidth, ((e.clientX - r.left) * (canvas.width / r.width)) / scale)),
        y: Math.max(0, Math.min(baseImg.naturalHeight, ((e.clientY - r.top) * (canvas.height / r.height)) / scale))
      };
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (!baseImg) return;
      canvas.setPointerCapture(e.pointerId);
      const p = ptOf(e);
      drawing = {
        sx: p.x, sy: p.y, x: p.x, y: p.y, w: 0, h: 0,
        mode: document.getElementById("redact-mode").value,
        strength: parseInt(document.getElementById("redact-strength").value, 10) || 14,
        color: document.getElementById("redact-color").value
      };
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing || !baseImg) return;
      const p = ptOf(e);
      drawing.x = Math.min(drawing.sx, p.x);
      drawing.y = Math.min(drawing.sy, p.y);
      drawing.w = Math.abs(p.x - drawing.sx);
      drawing.h = Math.abs(p.y - drawing.sy);
      scheduleRender();
    });
    canvas.addEventListener("pointerup", () => {
      if (drawing && drawing.w >= 6 && drawing.h >= 6) boxes.push(drawing);
      drawing = null;
      render();
    });
    canvas.addEventListener("pointercancel", () => { drawing = null; render(); });

    document.getElementById("redact-undo")?.addEventListener("click", () => { boxes.pop(); render(); });
    document.getElementById("redact-clear")?.addEventListener("click", () => { boxes = []; render(); });
    document.getElementById("redact-export")?.addEventListener("click", () => {
      if (!baseImg) return;
      const out = document.createElement("canvas");
      out.width = baseImg.naturalWidth; out.height = baseImg.naturalHeight;
      const octx = out.getContext("2d");
      octx.drawImage(baseImg, 0, 0);
      boxes.forEach((b) => applyMaskToCtx(octx, baseImg, baseImg.naturalWidth, baseImg.naturalHeight, b, 1));
      exportCanvas(out, "image/png", 0.94, `${baseName}-redacted.png`);
    });
  }

  /* ========================================================================
     7. GHÉP ẢNH / CCCD 2 MẶT TRÊN A4 — MỚI
     ======================================================================== */
  function initStitch() {
    const ws = document.getElementById("stitch-workspace");
    const canvas = document.getElementById("stitch-canvas");
    if (!ws || !canvas) return;
    let list = [];
    let rafStitch = 0;

    const roundRectPath = (ctx, x, y, w, h, r) => {
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, r);
      } else {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
      }
    };

    const drawRoundImg = (ctx, img, x, y, w, h, r) => {
      ctx.save();
      if (r > 0) {
        ctx.beginPath();
        roundRectPath(ctx, x, y, w, h, r);
        ctx.clip();
      }
      const sr = img.naturalWidth / img.naturalHeight;
      const dr = w / h;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (document.getElementById("stitch-fit")?.value === "cover") {
        if (sr > dr) { sw = sh * dr; sx = (img.naturalWidth - sw) / 2; }
        else { sh = sw / dr; sy = (img.naturalHeight - sh) / 2; }
        ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
      } else {
        const sc = Math.min(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
        ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      }
      ctx.restore();
    };

    const renderStitch = () => {
      if (!list.length) { ws.classList.add("hidden"); return; }
      ws.classList.remove("hidden");
      const layout = document.getElementById("stitch-layout").value;
      const gap = parseInt(document.getElementById("stitch-gap").value, 10) || 16;
      const radius = parseInt(document.getElementById("stitch-radius").value, 10) || 0;
      const bg = document.getElementById("stitch-bg").value;
      const ctx = canvas.getContext("2d");

      if (layout === "cccd-a4") {
        // Khổ A4 @ 150dpi = 1240 x 1754 px
        canvas.width = 1240; canvas.height = 1754;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const cardW = 760, cardH = 480;
        const x = (canvas.width - cardW) / 2;
        if (list[0]) drawRoundImg(ctx, list[0].img, x, 300, cardW, cardH, radius);
        if (list[1]) drawRoundImg(ctx, list[1].img, x, 300 + cardH + gap * 3, cardW, cardH, radius);
      } else if (layout === "horizontal") {
        const h = 900;
        const widths = list.map((it) => Math.round(it.img.naturalWidth * (h / it.img.naturalHeight)));
        canvas.width = widths.reduce((a, b) => a + b, 0) + gap * (list.length + 1);
        canvas.height = h + gap * 2;
        ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
        let x = gap;
        list.forEach((it, i) => { drawRoundImg(ctx, it.img, x, gap, widths[i], h, radius); x += widths[i] + gap; });
      } else if (layout === "vertical") {
        const w = 1080;
        const heights = list.map((it) => Math.round(it.img.naturalHeight * (w / it.img.naturalWidth)));
        canvas.width = w + gap * 2;
        canvas.height = heights.reduce((a, b) => a + b, 0) + gap * (list.length + 1);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
        let y = gap;
        list.forEach((it, i) => { drawRoundImg(ctx, it.img, gap, y, w, heights[i], radius); y += heights[i] + gap; });
      } else {
        // Grid 2x2
        const cols = 2, rows = Math.ceil(list.length / 2);
        const cellW = 720, cellH = 540;
        canvas.width = cols * cellW + gap * (cols + 1);
        canvas.height = rows * cellH + gap * (rows + 1);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
        list.forEach((it, i) => {
          const r = Math.floor(i / 2), c = i % 2;
          drawRoundImg(ctx, it.img, gap + c * (cellW + gap), gap + r * (cellH + gap), cellW, cellH, radius);
        });
      }
      document.getElementById("stitch-count").textContent = `${list.length} ảnh • Đầu ra: ${canvas.width} × ${canvas.height} px`;
    };

    const add = async (files) => {
      for (const f of files) {
        if (!isImageFile(f) || list.length >= 6) continue;
        try { list.push(await loadImageFile(f)); }
        catch (err) { toast(err.message, "error"); }
      }
      renderStitch();
    };
    setupDropzone("stitch-dropzone", "stitch-file-input", add, { toolId: "image-stitch" });
    registerImageReceiver("image-stitch", add);

    const scheduleStitch = () => {
      cancelAnimationFrame(rafStitch);
      rafStitch = requestAnimationFrame(renderStitch);
    };
    ["stitch-layout", "stitch-gap", "stitch-radius", "stitch-bg", "stitch-fit"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", scheduleStitch);
      document.getElementById(id)?.addEventListener("change", renderStitch);
    });
    document.getElementById("stitch-swap")?.addEventListener("click", () => { list.reverse(); renderStitch(); });
    document.getElementById("stitch-clear")?.addEventListener("click", () => {
      list.forEach((i) => URL.revokeObjectURL(i.url));
      list = [];
      renderStitch();
    });
    document.getElementById("stitch-export")?.addEventListener("click", () => {
      if (!list.length) return;
      exportCanvas(canvas, "image/png", 0.94, "cleanbox-ghep-anh.png");
    });
    document.getElementById("stitch-to-pdf")?.addEventListener("click", () => {
      if (!list.length) return;
      canvas.toBlob((blob) => { if (blob) sendImageTo("image-to-pdf", blob, "cccd-a4.png"); }, "image/jpeg", 0.92);
    });
  }

  /* ========================================================================
     8. XÓA METADATA / EXIF ẢNH (PARSER APP1 JPEG + CLEAN RE-ENCODE) — MỚI
     ======================================================================== */
  async function detectJpegExif(file) {
    const buf = await file.slice(0, 128 * 1024).arrayBuffer();
    const view = new DataView(buf);
    if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) {
      return { isJpeg: false, hasExif: false, hasGps: false, hasXmp: false, details: [] };
    }
    let off = 2, hasExif = false, hasGps = false, hasXmp = false;
    const details = [];
    while (off + 4 < view.byteLength) {
      const marker = view.getUint16(off, false);
      if ((marker & 0xff00) !== 0xff00) break;
      if (marker === 0xffda || marker === 0xffd9) break;
      const len = view.getUint16(off + 2, false);
      if (len < 2) break;
      if (marker === 0xffe1 && off + 10 < view.byteLength) {
        const sig = new TextDecoder().decode(new Uint8Array(buf, off + 4, Math.min(28, len)));
        if (sig.startsWith("Exif")) {
          hasExif = true;
          details.push("Phát hiện khối EXIF (APP1) — có thể chứa model máy, ngày chụp, thông số ống kính.");
          const sliceStr = new TextDecoder("latin1").decode(new Uint8Array(buf, off + 4, Math.min(len, 4096)));
          if (sliceStr.includes("GPS")) { hasGps = true; details.push("Cảnh báo: có dấu hiệu thẻ dữ liệu GPS / vị trí!"); }
        } else if (sig.includes("adobe.com/xap")) {
          hasXmp = true;
          details.push("Phát hiện khối XMP (metadata chỉnh sửa / phần mềm).");
        }
      }
      if (marker === 0xffe2) details.push("Phát hiện khối ICC Profile / mở rộng (APP2).");
      if (marker === 0xffed) details.push("Phát hiện khối IPTC/Photoshop (APP13).");
      off += 2 + len;
    }
    return { isJpeg: true, hasExif, hasGps, hasXmp, details };
  }

  function initExifRemover() {
    const out = document.getElementById("exif-result");
    if (!out) return;
    let curFile = null, curImg = null, curUrl = null, curName = "anh-sach";

    const load = async (files) => {
      const f = files[0];
      if (!f) return;
      try {
        const loaded = await loadImageFile(f);
        if (curUrl) URL.revokeObjectURL(curUrl);
        curUrl = loaded.url;
        curFile = f; curImg = loaded.img;
        curName = f.name.replace(/\.[^/.]+$/, "");
        const info = await detectJpegExif(f);
        document.getElementById("exif-meta-list").innerHTML = `
          <div class="stat-card"><div class="stat-label">Tệp & Kích thước</div><div class="stat-val">${escapeHtml(f.name)}</div><div class="text-xs text-muted">${loaded.img.naturalWidth} × ${loaded.img.naturalHeight} px • ${formatBytes(f.size)}</div></div>
          <div class="stat-card"><div class="stat-label">Cập nhật lần cuối</div><div class="stat-val">${new Date(f.lastModified).toLocaleString("vi-VN")}</div></div>
          <div class="stat-card"><div class="stat-label">Trạng thái Metadata</div><div class="stat-val ${info.hasExif || info.hasGps || info.hasXmp ? "text-warning" : "text-success"}">${info.hasExif || info.hasGps || info.hasXmp ? "Phát hiện metadata!" : (info.isJpeg ? "Không thấy EXIF APP1" : "PNG / WebP / Khác")}</div></div>`;
        const notes = info.details.length
          ? info.details.map((d) => `<li>${escapeHtml(d)}</li>`).join("")
          : "<li>Bấm nút bên dưới để tái mã hóa ảnh sạch hoàn toàn (loại bỏ mọi metadata ẩn, EXIF, GPS, IPTC, XMP).</li>";
        document.getElementById("exif-details").innerHTML = `<ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--text-secondary)">${notes}</ul>`;
        out.classList.remove("hidden");
      } catch (err) { toast(err.message, "error"); }
    };

    setupDropzone("exif-dropzone", "exif-file-input", load, { toolId: "image-exif" });
    registerImageReceiver("image-exif", load);

    document.getElementById("exif-clean-export")?.addEventListener("click", () => {
      if (!curImg || !curFile) return;
      const mime = document.getElementById("exif-format").value;
      const c = document.createElement("canvas");
      c.width = curImg.naturalWidth; c.height = curImg.naturalHeight;
      c.getContext("2d").drawImage(curImg, 0, 0);
      exportCanvas(c, mime, 0.94, `${curName}-no-exif.${mimeToExt(mime)}`);
    });
  }

  /* ========================================================================
     9. LẤY MÃ MÀU TỪ ẢNH (LOUPE + RGBA + AUTO PALETTE + EYEDROPPER + CTRL+V)
     ======================================================================== */
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  }

  function extractDominantPalette(ctx, w, h, maxColors = 6) {
    const data = ctx.getImageData(0, 0, w, h).data;
    const buckets = new Map();
    const step = Math.max(1, Math.floor((w * h) / 4000)) * 4;
    for (let i = 0; i < data.length; i += step) {
      if (data[i + 3] < 180) continue;
      const r = Math.round(data[i] / 24) * 24;
      const g = Math.round(data[i + 1] / 24) * 24;
      const b = Math.round(data[i + 2] / 24) * 24;
      const key = `${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)}`;
      buckets.set(key, (buckets.get(key) || 0) + 1);
    }
    return Array.from(buckets.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxColors)
      .map(([k]) => {
        const [r, g, b] = k.split(",").map(Number);
        return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
      });
  }

  function initColorPicker() {
    const ws = document.getElementById("picker-workspace");
    const canvas = document.getElementById("picker-canvas");
    const loupe = document.getElementById("picker-loupe");
    const loupeCanvas = document.getElementById("picker-loupe-canvas");
    if (!ws || !canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const lctx = loupeCanvas?.getContext("2d");
    let history = [];

    const updateColorDisplay = (r, g, b, a = 255) => {
      const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
      const alpha = +(a / 255).toFixed(2);
      const rgba = alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`;
      const hsl = rgbToHsl(r, g, b);
      document.getElementById("picker-swatch").style.background = rgba;
      document.getElementById("picker-hex").textContent = hex;
      document.getElementById("picker-rgb").textContent = rgba;
      document.getElementById("picker-hsl").textContent = hsl;
      if (!history.includes(hex)) {
        history.unshift(hex);
        if (history.length > 12) history.pop();
        const wrap = document.getElementById("picker-history-wrap");
        const box = document.getElementById("picker-history");
        wrap.classList.remove("hidden");
        box.innerHTML = history.map((h) => `<button type="button" class="swatch-btn" data-copy-hex="${h}"><span class="swatch-dot" style="background:${h}"></span>${h}</button>`).join("");
      }
    };

    const load = async (files) => {
      try {
        const loaded = await loadImageFile(files[0]);
        const s = Math.min(1, 760 / loaded.img.naturalWidth, 390 / loaded.img.naturalHeight);
        canvas.width = Math.round(loaded.img.naturalWidth * s);
        canvas.height = Math.round(loaded.img.naturalHeight * s);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(loaded.img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(loaded.url);
        document.getElementById("picker-info").textContent = `${loaded.name} — Rê chuột soi pixel, bấm để lấy màu`;
        ws.classList.remove("hidden");

        // Tự trích bảng màu chủ đạo
        const palette = extractDominantPalette(ctx, canvas.width, canvas.height, 6);
        const palBox = document.getElementById("picker-palette");
        if (palBox) {
          palBox.innerHTML = palette.map((h) => `<button type="button" class="swatch-btn" data-copy-hex="${h}"><span class="swatch-dot" style="background:${h}"></span>${h}</button>`).join("");
        }
      } catch (err) { toast(err.message, "error"); }
    };

    setupDropzone("picker-dropzone", "picker-file-input", load, { toolId: "color-picker" });
    registerImageReceiver("color-picker", load);

    const coords = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(canvas.width - 1, Math.floor((e.clientX - r.left) * (canvas.width / r.width)))),
        y: Math.max(0, Math.min(canvas.height - 1, Math.floor((e.clientY - r.top) * (canvas.height / r.height)))),
        lx: e.clientX - r.left,
        ly: e.clientY - r.top
      };
    };

    canvas.addEventListener("pointermove", (e) => {
      if (!loupe || !lctx) return;
      const p = coords(e);
      loupe.classList.remove("hidden");
      loupe.style.left = (canvas.offsetLeft + p.lx - 44) + "px";
      loupe.style.top = (canvas.offsetTop + p.ly - 102) + "px";
      lctx.clearRect(0, 0, 88, 88);
      lctx.imageSmoothingEnabled = false;
      lctx.drawImage(canvas, p.x - 5, p.y - 5, 11, 11, 0, 0, 88, 88);
      lctx.strokeStyle = "#38bdf8";
      lctx.lineWidth = 2;
      lctx.strokeRect(40, 40, 8, 8);
    });
    canvas.addEventListener("pointerleave", () => loupe?.classList.add("hidden"));
    canvas.addEventListener("click", (e) => {
      const p = coords(e);
      const [r, g, b, a] = ctx.getImageData(p.x, p.y, 1, 1).data;
      updateColorDisplay(r, g, b, a);
    });

    // EyeDropper API nếu trình duyệt hỗ trợ (Chrome/Edge)
    const eyeBtn = document.getElementById("picker-eyedropper");
    if (eyeBtn) {
      if (!("EyeDropper" in window)) eyeBtn.classList.add("hidden");
      eyeBtn.addEventListener("click", async () => {
        try {
          const res = await new window.EyeDropper().open();
          const h = res.sRGBHex.replace("#", "");
          const n = parseInt(h, 16);
          updateColorDisplay((n >> 16) & 255, (n >> 8) & 255, n & 255, 255);
          copyText(res.sRGBHex.toUpperCase());
        } catch {}
      });
    }

    document.getElementById("picker-hex-btn")?.addEventListener("click", () => copyText(document.getElementById("picker-hex").textContent));
    document.getElementById("picker-rgb-btn")?.addEventListener("click", () => copyText(document.getElementById("picker-rgb").textContent));
    document.getElementById("picker-hsl-btn")?.addEventListener("click", () => copyText(document.getElementById("picker-hsl").textContent));

    ws.addEventListener("click", (e) => {
      const sw = e.target.closest("[data-copy-hex]");
      if (sw) copyText(sw.dataset.copyHex);
    });
  }

  window.CB.initImageTools = initImageTools;
})();
