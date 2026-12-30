/* ==========================================================================
   CleanBox v3.2.1 — Nhóm 3: Tiện ích & Dữ liệu (7 công cụ)
   ========================================================================== */
(function () {
  "use strict";
  const {
    escapeHtml, formatBytes, toast, copyText, copyFrom, copyCanvasImage,
    downloadBlob, downloadText, setupDropzone, createZipBlob, inspectZipFile,
    extractZipEntry, createHistory
  } = window.CB;

  function initUtilTools() {
    initQrGenerator();
    initVietQr();
    initJsonCsv();
    initCryptoTools();
    initDateTime();
    initUnitConverter();
    initZipTool();
  }

  /* Helper độ tương phản WCAG */
  function hexToRgbObj(hex) {
    const h = hex.replace("#", "");
    const num = parseInt(h, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }
  function luminance({ r, g, b }) {
    const f = (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function contrastRatio(hex1, hex2) {
    const l1 = luminance(hexToRgbObj(hex1));
    const l2 = luminance(hexToRgbObj(hex2));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function renderQrToCanvas(payload, outCanvas, size, fg, bg) {
    if (typeof window.QRCode === "undefined") {
      throw new Error("Thư viện QR local chưa tải được (vendor/qrcode.min.js)");
    }
    const host = document.createElement("div");
    host.style.display = "none";
    document.body.appendChild(host);
    try {
      new window.QRCode(host, {
        text: payload,
        width: size,
        height: size,
        colorDark: fg,
        colorLight: bg,
        correctLevel: window.QRCode.CorrectLevel.M
      });
      const src = host.querySelector("canvas") || host.querySelector("img");
      if (!src) throw new Error("Không tạo được ảnh QR (nội dung có thể quá dài)");
      const pad = Math.round(size * 0.08);
      outCanvas.width = size + pad * 2;
      outCanvas.height = size + pad * 2;
      const ctx = outCanvas.getContext("2d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
      ctx.drawImage(src, pad, pad, size, size);
      return true;
    } finally {
      host.remove();
    }
  }

  /* ========================================================================
     1. TẠO MÃ QR TĨNH (LIVE + CẢNH BÁO TƯƠNG PHẢN + WI-FI ẨN + COPY ẢNH)
     ======================================================================== */
  function escapeWifiField(str) {
    return String(str).replace(/([\\;,:"])/g, "\\$1");
  }

  function initQrGenerator() {
    const outCanvas = document.getElementById("qr-output-canvas");
    const placeholder = document.getElementById("qr-placeholder");
    const dlBtn = document.getElementById("qr-download-btn");
    const copyBtn = document.getElementById("qr-copy-btn");
    const warnEl = document.getElementById("qr-contrast-warn");
    if (!outCanvas) return;

    const generate = (silent = false) => {
      const mode = document.getElementById("qr-mode").value;
      const fg = document.getElementById("qr-fg").value;
      const bg = document.getElementById("qr-bg").value;
      const ratio = contrastRatio(fg, bg);
      if (warnEl) {
        warnEl.classList.toggle("hidden", ratio >= 3.2);
        if (ratio < 3.2) warnEl.textContent = `⚠ Độ tương phản thấp (${ratio.toFixed(1)}:1) — camera có thể khó quét mã này.`;
      }

      let payload = "";
      if (mode === "text") {
        payload = document.getElementById("qr-text-input").value.trim();
      } else {
        const ssid = document.getElementById("qr-wifi-ssid").value.trim();
        const pass = document.getElementById("qr-wifi-pass").value;
        const enc = document.getElementById("qr-wifi-enc").value;
        const hidden = document.getElementById("qr-wifi-hidden")?.checked;
        if (!ssid) {
          if (!silent) toast("Vui lòng nhập tên Wi-Fi (SSID)", "warning");
          return;
        }
        payload = `WIFI:T:${enc};S:${escapeWifiField(ssid)};P:${escapeWifiField(pass)};${hidden ? "H:true;" : ""};`;
      }
      if (!payload) {
        outCanvas.classList.add("hidden");
        dlBtn.classList.add("hidden");
        copyBtn.classList.add("hidden");
        placeholder.classList.remove("hidden");
        if (!silent) toast("Vui lòng nhập nội dung để tạo mã QR", "warning");
        return;
      }
      const size = parseInt(document.getElementById("qr-size").value, 10) || 512;
      try {
        renderQrToCanvas(payload, outCanvas, size, fg, bg);
        outCanvas.classList.remove("hidden");
        placeholder.classList.add("hidden");
        dlBtn.classList.remove("hidden");
        copyBtn.classList.remove("hidden");
        if (!silent) toast("Đã tạo mã QR", "success");
      } catch (err) {
        toast("Lỗi tạo QR: " + err.message, "error");
      }
    };

    document.getElementById("qr-mode").addEventListener("change", (e) => {
      const m = e.target.value;
      document.getElementById("qr-text-fields").classList.toggle("hidden", m !== "text");
      document.getElementById("qr-wifi-fields").classList.toggle("hidden", m !== "wifi");
      generate(true);
    });

    let timer;
    ["qr-text-input", "qr-wifi-ssid", "qr-wifi-pass", "qr-wifi-enc", "qr-wifi-hidden", "qr-size", "qr-fg", "qr-bg"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(() => generate(true), 180);
      });
      document.getElementById(id)?.addEventListener("change", () => generate(true));
    });

    document.getElementById("qr-gen-btn")?.addEventListener("click", () => generate(false));
    dlBtn.addEventListener("click", () => {
      outCanvas.toBlob((blob) => {
        if (blob) { downloadBlob(blob, "cleanbox-qrcode.png"); toast("Đã lưu mã QR (.png)", "success"); }
      }, "image/png");
    });
    copyBtn.addEventListener("click", () => copyCanvasImage(outCanvas));
  }

  /* ========================================================================
     2. TẠO MÃ VIETQR (EMVCo + CRC16-CCITT, 100% OFFLINE)
     ======================================================================== */
  const VN_BANKS = [
    ["970436", "Vietcombank (VCB)"],
    ["970407", "Techcombank (TCB)"],
    ["970422", "MB Bank (MB)"],
    ["970418", "BIDV"],
    ["970415", "VietinBank (CTG)"],
    ["970416", "ACB"],
    ["970432", "VPBank"],
    ["970423", "TPBank"],
    ["970405", "Agribank"],
    ["970403", "Sacombank"],
    ["970441", "VIB"],
    ["970437", "HDBank"],
    ["970443", "SHB"],
    ["970426", "MSB"],
    ["970448", "OCB"],
    ["970440", "SeABank"],
    ["970431", "Eximbank"],
    ["970449", "LPBank"],
    ["970424", "Shinhan Bank"],
    ["970454", "VietCapitalBank (BVBank)"],
    ["970428", "Nam A Bank"],
    ["970406", "DongA Bank"],
    ["970412", "PVcomBank"],
    ["970419", "NCB"]
  ];

  function tlv(id, value) {
    const v = String(value);
    return id + String(v.length).padStart(2, "0") + v;
  }

  function crc16Ccitt(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
        crc &= 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }

  function buildVietQrPayload({ bin, account, amount, memo }) {
    const benef = tlv("00", bin) + tlv("01", account);
    const merchant = tlv("00", "A000000727") + tlv("01", benef) + tlv("02", "QRIBFTTA");
    const hasAmount = amount && Number(amount) > 0;
    let payload = tlv("00", "01")
      + tlv("01", hasAmount ? "12" : "11")
      + tlv("38", merchant)
      + tlv("53", "704");
    if (hasAmount) payload += tlv("54", String(Math.round(Number(amount))));
    payload += tlv("58", "VN");
    if (memo) {
      const cleanMemo = memo.replace(/[^\x20-\x7E]/g, "").trim().slice(0, 50);
      if (cleanMemo) payload += tlv("62", tlv("08", cleanMemo));
    }
    payload += "6304";
    return payload + crc16Ccitt(payload);
  }

  function initVietQr() {
    const bankSel = document.getElementById("vqr-bank");
    const canvas = document.getElementById("vqr-canvas");
    if (!bankSel || !canvas) return;
    bankSel.innerHTML = VN_BANKS.map(([bin, name]) => `<option value="${bin}">${escapeHtml(name)}</option>`).join("");

    const dlBtn = document.getElementById("vqr-download");
    const copyBtn = document.getElementById("vqr-copy");
    const copyPayloadBtn = document.getElementById("vqr-copy-payload");
    const ph = document.getElementById("vqr-placeholder");
    const payloadOut = document.getElementById("vqr-payload");
    let lastPayload = "";

    const generate = (silent = false) => {
      const bin = bankSel.value;
      const account = (document.getElementById("vqr-account").value || "").replace(/\s+/g, "");
      const amount = (document.getElementById("vqr-amount").value || "").replace(/[^\d]/g, "");
      const memoRaw = document.getElementById("vqr-memo").value || "";
      const memo = window.CB.removeVietnameseAccents(memoRaw).trim();

      if (!account) {
        if (!silent) toast("Vui lòng nhập số tài khoản ngân hàng", "warning");
        return;
      }
      try {
        const emv = buildVietQrPayload({ bin, account, amount, memo });
        lastPayload = emv;
        if (payloadOut) payloadOut.value = emv;
        renderQrToCanvas(emv, canvas, 512, "#0F172A", "#FFFFFF");
        canvas.classList.remove("hidden");
        ph.classList.add("hidden");
        dlBtn.classList.remove("hidden");
        copyBtn.classList.remove("hidden");
        copyPayloadBtn.classList.remove("hidden");
        if (!silent) toast("Đã tạo mã VietQR chuẩn EMVCo (100% offline)", "success");
      } catch (err) {
        toast("Lỗi tạo VietQR: " + err.message, "error");
      }
    };

    document.getElementById("vqr-gen")?.addEventListener("click", () => generate(false));
    ["vqr-bank", "vqr-account", "vqr-amount", "vqr-memo"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        if (document.getElementById("vqr-account").value.trim().length >= 6) generate(true);
      });
    });
    dlBtn.addEventListener("click", () => {
      const acc = (document.getElementById("vqr-account").value || "vietqr").trim();
      canvas.toBlob((blob) => {
        if (blob) { downloadBlob(blob, `vietqr-${acc}.png`); toast("Đã lưu ảnh VietQR", "success"); }
      }, "image/png");
    });
    copyBtn.addEventListener("click", () => copyCanvasImage(canvas));
    copyPayloadBtn.addEventListener("click", () => copyText(lastPayload));
  }

  /* ========================================================================
     3. CHUYỂN ĐỔI JSON / CSV (TABLE PREVIEW + DELIMITER + FLATTEN + UNDO)
     ======================================================================== */
  let jsonHistory;
  function parseDelimited(text, sep) {
    const rows = [];
    let row = [], cell = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === sep) { row.push(cell); cell = ""; }
        else if (ch === "\r" && next === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; i++; }
        else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
        else cell += ch;
      }
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim() !== ""));
  }

  function escapeCsvCell(val, sep) {
    const s = val === null || val === undefined ? "" : typeof val === "object" ? JSON.stringify(val) : String(val);
    const mustQuote = s.includes(sep) || /["\n\r]/.test(s);
    return mustQuote ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function flattenObj(obj, prefix = "", res = {}) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      res[prefix || "value"] = Array.isArray(obj) ? JSON.stringify(obj) : obj;
      return res;
    }
    Object.keys(obj).forEach((k) => {
      const key = prefix ? `${prefix}.${k}` : k;
      if (obj[k] && typeof obj[k] === "object" && !Array.isArray(obj[k])) {
        flattenObj(obj[k], key, res);
      } else {
        res[key] = obj[k];
      }
    });
    return res;
  }

  function autoCast(v) {
    const t = v.trim();
    if (t === "") return "";
    if (t === "true") return true;
    if (t === "false") return false;
    if (t === "null") return null;
    if (/^-?\d+(?:\.\d+)?$/.test(t) && !(t.length > 1 && t.startsWith("0") && !t.includes("."))) return Number(t);
    return v;
  }

  function locateJsonError(raw, errMsg) {
    if (/\(line\s+\d+\s+column\s+\d+\)/i.test(errMsg)) return errMsg;
    const m = /position\s+(\d+)/i.exec(errMsg);
    if (!m) return errMsg;
    const pos = parseInt(m[1], 10);
    const before = raw.slice(0, pos).split("\n");
    return `${errMsg} (Dòng ${before.length}, cột ${before[before.length - 1].length + 1})`;
  }

  function initJsonCsv() {
    const ta = document.getElementById("json-input");
    const status = document.getElementById("json-status");
    const tableWrap = document.getElementById("json-table-wrap");
    if (!ta) return;

    let lastTableData = null;
    const setStatus = (msg, type = "info") => {
      status.textContent = msg;
      status.className = type === "ok" ? "pill pill-success" : type === "err" ? "pill pill-danger" : "pill pill-primary";
    };

    jsonHistory = createHistory("json-input", "json-undo-btn", "json-redo-btn", null);

    const getSep = () => {
      const v = document.getElementById("json-sep")?.value || ",";
      return v === "tab" ? "\t" : v;
    };

    const renderTable = (arr, filter = "") => {
      if (!arr || !arr.length) { tableWrap.classList.add("hidden"); return; }
      const keys = Array.from(new Set(arr.flatMap((o) => Object.keys(o || {}))));
      const q = filter.trim().toLowerCase();
      const rows = arr.filter((o) => !q || keys.some((k) => String(o[k] ?? "").toLowerCase().includes(q)));
      lastTableData = { keys, rows };
      const thead = `<tr>${keys.map((k) => `<th>${escapeHtml(k)}</th>`).join("")}</tr>`;
      const tbody = rows.slice(0, 200).map((o) =>
        `<tr>${keys.map((k) => `<td title="${escapeHtml(String(o[k] ?? ""))}">${escapeHtml(String(o[k] ?? ""))}</td>`).join("")}</tr>`
      ).join("");
      tableWrap.innerHTML = `<table class="data-table"><thead>${thead}</thead><tbody>${tbody}</tbody></table>`;
      tableWrap.classList.remove("hidden");
    };

    document.querySelectorAll("[data-json]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.json;
        const raw = ta.value.trim();
        if (!raw) { toast("Vui lòng nhập JSON hoặc CSV", "warning"); return; }
        const sep = getSep();

        if (act === "csvToJson") {
          const rows = parseDelimited(raw, sep);
          if (rows.length < 2) { setStatus("CSV cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu", "err"); return; }
          const headers = rows[0].map((h) => h.trim());
          const cast = document.getElementById("json-cast")?.checked;
          const arr = rows.slice(1).map((r) => {
            const obj = {};
            headers.forEach((h, i) => {
              const val = r[i] !== undefined ? r[i] : "";
              obj[h || `col_${i + 1}`] = cast ? autoCast(val) : val;
            });
            return obj;
          });
          jsonHistory.push(ta.value);
          ta.value = JSON.stringify(arr, null, 2);
          renderTable(arr);
          setStatus(`CSV → JSON (${arr.length} dòng)`, "ok");
          toast("Đã chuyển CSV sang JSON", "success");
          return;
        }

        if (act === "previewTable") {
          try {
            const parsed = JSON.parse(raw);
            const list = Array.isArray(parsed) ? parsed : [parsed];
            const flat = document.getElementById("json-flatten")?.checked ? list.map((x) => flattenObj(x)) : list;
            renderTable(flat);
            setStatus(`Hiển thị bảng ${flat.length} dòng`, "ok");
          } catch {
            const rows = parseDelimited(raw, sep);
            if (rows.length >= 2) {
              const headers = rows[0].map((h) => h.trim());
              const arr = rows.slice(1).map((r) => {
                const o = {}; headers.forEach((h, i) => o[h || `col_${i + 1}`] = r[i] ?? ""); return o;
              });
              renderTable(arr);
              setStatus(`Hiển thị bảng CSV (${arr.length} dòng)`, "ok");
            } else {
              setStatus("Dữ liệu không hợp lệ để xem bảng", "err");
            }
          }
          return;
        }

        try {
          const parsed = JSON.parse(raw);
          if (act === "format") {
            jsonHistory.push(ta.value);
            ta.value = JSON.stringify(parsed, null, 2);
            setStatus("JSON hợp lệ (Đã làm đẹp)", "ok");
          } else if (act === "minify") {
            jsonHistory.push(ta.value);
            ta.value = JSON.stringify(parsed);
            setStatus("JSON hợp lệ (Đã thu gọn)", "ok");
          } else if (act === "validate") {
            setStatus("JSON hoàn toàn hợp lệ ✓", "ok");
            toast("Cú pháp JSON hợp lệ", "success");
          } else if (act === "jsonToCsv") {
            const rawList = Array.isArray(parsed) ? parsed : [parsed];
            if (!rawList.length || typeof rawList[0] !== "object" || rawList[0] === null) {
              setStatus("Cần mảng đối tượng JSON để chuyển sang CSV", "err");
              return;
            }
            const list = document.getElementById("json-flatten")?.checked ? rawList.map((x) => flattenObj(x)) : rawList;
            const keys = Array.from(new Set(list.flatMap((o) => Object.keys(o || {}))));
            const lines = [keys.map((k) => escapeCsvCell(k, sep)).join(sep)];
            list.forEach((o) => lines.push(keys.map((k) => escapeCsvCell(o ? o[k] : "", sep)).join(sep)));
            jsonHistory.push(ta.value);
            ta.value = lines.join("\n");
            renderTable(list);
            setStatus(`JSON → CSV (${list.length} dòng)`, "ok");
          }
        } catch (err) {
          setStatus(locateJsonError(raw, err.message), "err");
          toast("Cú pháp JSON không hợp lệ", "error");
        }
      });
    });

    document.getElementById("json-copy-md")?.addEventListener("click", () => {
      if (!lastTableData || !lastTableData.keys.length) {
        toast("Hãy bấm 'Xem bảng' hoặc chuyển CSV/JSON trước", "warning");
        return;
      }
      const { keys, rows } = lastTableData;
      const head = `| ${keys.join(" | ")} |`;
      const sep = `| ${keys.map(() => "---").join(" | ")} |`;
      const body = rows.slice(0, 200).map((r) => `| ${keys.map((k) => String(r[k] ?? "").replace(/\|/g, "\\|")).join(" | ")} |`);
      copyText([head, sep, ...body].join("\n"));
    });

    document.getElementById("json-file-input")?.addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      jsonHistory.push(ta.value);
      ta.value = await f.text();
      setStatus(`Đã nạp ${f.name}`, "ok");
      e.target.value = "";
    });

    document.getElementById("json-sample")?.addEventListener("click", () => {
      jsonHistory.push(ta.value);
      ta.value = JSON.stringify([
        { id: 1, ten: "Nguyễn Văn An", phong: { ma: "IT", ten: "Kỹ thuật" }, diem: 9.5, active: true },
        { id: 2, ten: "Trần Thị Bình", phong: { ma: "MK", ten: "Marketing" }, diem: 8.8, active: true },
        { id: 3, ten: "Lê Hoàng Cường", phong: { ma: "HR", ten: "Nhân sự" }, diem: 9.1, active: false }
      ], null, 2);
      setStatus("Đã nạp JSON mẫu có object lồng nhau", "info");
    });

    document.getElementById("json-undo-btn")?.addEventListener("click", () => jsonHistory.undo());
    document.getElementById("json-redo-btn")?.addEventListener("click", () => jsonHistory.redo());
    document.getElementById("json-clear")?.addEventListener("click", () => {
      jsonHistory.clearWithUndo("Đã xóa dữ liệu");
      tableWrap.classList.add("hidden");
      setStatus("Sẵn sàng", "info");
    });
    document.getElementById("json-dl-json")?.addEventListener("click", () => downloadText(ta.value, "cleanbox-data.json", "application/json;charset=utf-8"));
    document.getElementById("json-dl-csv")?.addEventListener("click", () => downloadText("\uFEFF" + ta.value, "cleanbox-data.csv", "text/csv;charset=utf-8"));
    document.getElementById("json-copy")?.addEventListener("click", () => copyFrom("json-input"));
  }

  /* ========================================================================
     4. MÃ HÓA / GIẢI MÃ / HASH / JWT (100% LOCAL WEB CRYPTO)
     ======================================================================== */
  function utf8ToB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }
  function b64ToUtf8(b64) {
    const norm = b64.trim().replace(/-/g, "+").replace(/_/g, "/");
    const pad = norm.length % 4 ? norm + "=".repeat(4 - (norm.length % 4)) : norm;
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }
  async function digestHex(algo, str) {
    if (!crypto || !crypto.subtle) throw new Error("Trình duyệt yêu cầu HTTPS hoặc localhost để dùng Web Crypto API");
    const data = new TextEncoder().encode(str);
    const buf = await crypto.subtle.digest(algo, data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function initCryptoTools() {
    const input = document.getElementById("crypto-input");
    const output = document.getElementById("crypto-output");
    if (!input || !output) return;

    document.querySelectorAll("[data-crypto]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const act = btn.dataset.crypto;
        const val = input.value;
        if (!val) { toast("Vui lòng nhập chuỗi đầu vào", "warning"); return; }
        try {
          if (act === "b64enc") output.value = utf8ToB64(val);
          else if (act === "b64dec") output.value = b64ToUtf8(val);
          else if (act === "urlenc") output.value = encodeURIComponent(val);
          else if (act === "urldec") output.value = decodeURIComponent(val);
          else if (act === "htmlenc") output.value = escapeHtml(val);
          else if (act === "htmldec") {
            const d = document.createElement("textarea");
            d.innerHTML = val;
            output.value = d.value;
          } else if (act === "jwt") {
            const parts = val.trim().split(".");
            if (parts.length < 2) throw new Error("Chuỗi không đúng định dạng JWT (header.payload.signature)");
            const header = JSON.parse(b64ToUtf8(parts[0]));
            const payload = JSON.parse(b64ToUtf8(parts[1]));
            let note = "";
            if (payload.exp) {
              const expDate = new Date(payload.exp * 1000);
              note = `\n// Hết hạn (exp): ${expDate.toLocaleString("vi-VN")} ${expDate < new Date() ? "[ĐÃ HẾT HẠN]" : "[Còn hạn]"}`;
            }
            output.value = JSON.stringify({ header, payload }, null, 2) + note;
          } else if (act.startsWith("sha")) {
            const algo = act === "sha1" ? "SHA-1" : act === "sha384" ? "SHA-384" : act === "sha512" ? "SHA-512" : "SHA-256";
            output.value = await digestHex(algo, val);
          }
          toast("Đã xử lý xong", "success");
        } catch (err) {
          toast("Lỗi: " + err.message, "error");
        }
      });
    });

    document.getElementById("crypto-copy")?.addEventListener("click", () => copyFrom("crypto-output"));
    document.getElementById("crypto-swap")?.addEventListener("click", () => {
      [input.value, output.value] = [output.value, input.value];
    });
    document.getElementById("crypto-clear")?.addEventListener("click", () => { input.value = ""; output.value = ""; });
  }

  /* ========================================================================
     5. THỜI GIAN & NGÀY THÁNG (UNIX TIMESTAMP + ĐẾM NGÀY LÀM VIỆC)
     ======================================================================== */
  function initDateTime() {
    const liveEl = document.getElementById("dt-live-unix");
    const tsInput = document.getElementById("dt-unix-input");
    const dateInput = document.getElementById("dt-date-input");
    if (!liveEl) return;

    const tick = () => {
      const now = new Date();
      liveEl.textContent = Math.floor(now.getTime() / 1000);
      const vn = document.getElementById("dt-live-vn");
      if (vn) vn.textContent = now.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
    };
    tick();
    setInterval(() => {
      if (!document.hidden && window.CB.state.currentTool === "date-time") tick();
    }, 1000);

    document.getElementById("dt-use-now")?.addEventListener("click", () => {
      tsInput.value = Math.floor(Date.now() / 1000);
      convertFromUnix();
    });

    const convertFromUnix = () => {
      const raw = Number(tsInput.value.trim());
      if (!Number.isFinite(raw)) return;
      const ms = Math.abs(raw) < 1e12 ? raw * 1000 : raw;
      const d = new Date(ms);
      if (isNaN(d.getTime())) { toast("Timestamp không hợp lệ", "error"); return; }
      document.getElementById("dt-res-vn").textContent = d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
      document.getElementById("dt-res-utc").textContent = d.toISOString();
      document.getElementById("dt-res-ms").textContent = d.getTime();
    };
    document.getElementById("dt-to-date")?.addEventListener("click", convertFromUnix);

    document.getElementById("dt-to-unix")?.addEventListener("click", () => {
      const d = new Date(dateInput.value);
      if (isNaN(d.getTime())) { toast("Vui lòng chọn ngày giờ hợp lệ", "warning"); return; }
      tsInput.value = Math.floor(d.getTime() / 1000);
      convertFromUnix();
    });

    // Khoảng cách 2 ngày + ngày làm việc (T2–T6)
    const startEl = document.getElementById("dt-start");
    const endEl = document.getElementById("dt-end");
    const today = new Date().toISOString().slice(0, 10);
    if (startEl) startEl.value = today;
    if (endEl) {
      const next = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
      endEl.value = next;
    }
    const calcDiff = () => {
      const s = new Date(startEl.value + "T00:00:00");
      const e = new Date(endEl.value + "T00:00:00");
      if (isNaN(s) || isNaN(e)) return;
      const lo = s <= e ? s : e;
      const hi = s <= e ? e : s;
      const days = Math.round((hi - lo) / 86400000);
      let workdays = 0;
      const cur = new Date(lo);
      for (let i = 0; i <= days && i < 20000; i++) {
        const dow = cur.getDay();
        if (dow !== 0 && dow !== 6) workdays++;
        cur.setDate(cur.getDate() + 1);
      }
      document.getElementById("dt-diff-days").textContent = `${days} ngày`;
      document.getElementById("dt-diff-weeks").textContent = `${(days / 7).toFixed(1)} tuần`;
      document.getElementById("dt-diff-work").textContent = `${workdays} ngày (T2–T6)`;
    };
    startEl?.addEventListener("change", calcDiff);
    endEl?.addEventListener("change", calcDiff);
    calcDiff();
  }

  /* ========================================================================
     6. CHUYỂN ĐỔI ĐƠN VỊ (TÁCH RÕ KiB/MiB 1024 vs KB/MB 1000)
     ======================================================================== */
  const UNIT_DEFS = {
    dataBin: {
      units: ["B", "KiB", "MiB", "GiB", "TiB"],
      toBase: (v, u) => v * Math.pow(1024, ["B", "KiB", "MiB", "GiB", "TiB"].indexOf(u)),
      fromBase: (b, u) => b / Math.pow(1024, ["B", "KiB", "MiB", "GiB", "TiB"].indexOf(u))
    },
    dataSi: {
      units: ["B", "KB", "MB", "GB", "TB"],
      toBase: (v, u) => v * Math.pow(1000, ["B", "KB", "MB", "GB", "TB"].indexOf(u)),
      fromBase: (b, u) => b / Math.pow(1000, ["B", "KB", "MB", "GB", "TB"].indexOf(u))
    },
    css: {
      units: ["px", "rem", "em", "pt", "%"],
      toBase: (v, u) => {
        const base = parseFloat(document.getElementById("unit-css-base").value) || 16;
        return u === "px" ? v : (u === "rem" || u === "em") ? v * base : u === "pt" ? v * (96 / 72) : (v / 100) * base;
      },
      fromBase: (px, u) => {
        const base = parseFloat(document.getElementById("unit-css-base").value) || 16;
        return u === "px" ? px : (u === "rem" || u === "em") ? px / base : u === "pt" ? px * (72 / 96) : (px / base) * 100;
      }
    },
    temp: {
      units: ["°C", "°F", "K"],
      toBase: (v, u) => (u === "°F" ? ((v - 32) * 5) / 9 : u === "K" ? v - 273.15 : v),
      fromBase: (c, u) => (u === "°F" ? (c * 9) / 5 + 32 : u === "K" ? c + 273.15 : c)
    },
    length: {
      units: ["mm", "cm", "m", "km", "inch", "ft"],
      f: { mm: 0.001, cm: 0.01, m: 1, km: 1000, inch: 0.0254, ft: 0.3048 },
      toBase: (v, u) => v * UNIT_DEFS.length.f[u],
      fromBase: (m, u) => m / UNIT_DEFS.length.f[u]
    }
  };

  function initUnitConverter() {
    const valEl = document.getElementById("unit-value");
    const fromSel = document.getElementById("unit-from");
    const toSel = document.getElementById("unit-to");
    if (!valEl || !fromSel || !toSel) return;
    let curCat = "dataBin";

    const fmt = (n) => (isFinite(n) ? parseFloat(n.toFixed(6)).toString() : "0");
    const compute = () => {
      const def = UNIT_DEFS[curCat];
      const v = parseFloat(valEl.value);
      if (isNaN(v)) {
        document.getElementById("unit-result").textContent = "0";
        document.getElementById("unit-all-grid").innerHTML = "";
        return;
      }
      const base = def.toBase(v, fromSel.value);
      const res = def.fromBase(base, toSel.value);
      document.getElementById("unit-result").textContent = `${fmt(res)} ${toSel.value}`;
      document.getElementById("unit-all-grid").innerHTML = def.units.map((u) => {
        const x = fmt(def.fromBase(base, u));
        return `<div class="stat-card"><div class="stat-label">${u}</div><div class="stat-val" title="${x}">${x}</div></div>`;
      }).join("");
    };

    const setCat = (cat) => {
      curCat = cat;
      document.querySelectorAll(".unit-cat-btn").forEach((b) => {
        b.classList.toggle("btn-active", b.dataset.cat === cat);
      });
      document.getElementById("unit-css-base-wrap").classList.toggle("hidden", cat !== "css");
      const units = UNIT_DEFS[cat].units;
      fromSel.innerHTML = units.map((u) => `<option value="${u}">${u}</option>`).join("");
      toSel.innerHTML = units.map((u) => `<option value="${u}">${u}</option>`).join("");
      fromSel.selectedIndex = cat.startsWith("data") ? 2 : 0;
      toSel.selectedIndex = cat.startsWith("data") ? 3 : 1;
      compute();
    };

    document.querySelectorAll(".unit-cat-btn").forEach((b) => b.addEventListener("click", () => setCat(b.dataset.cat)));
    valEl.addEventListener("input", compute);
    fromSel.addEventListener("change", compute);
    toSel.addEventListener("change", compute);
    document.getElementById("unit-css-base")?.addEventListener("input", compute);
    document.getElementById("unit-swap")?.addEventListener("click", () => {
      [fromSel.value, toSel.value] = [toSel.value, fromSel.value];
      compute();
    });
    document.getElementById("unit-copy")?.addEventListener("click", () => copyText(document.getElementById("unit-result").textContent));
    setCat("dataBin");
  }

  /* ========================================================================
     7. NÉN & XEM FILE ZIP (100% OFFLINE)
     ======================================================================== */
  function initZipTool() {
    let packFiles = [];
    let openedZip = null;

    const renderPackList = () => {
      const listEl = document.getElementById("zip-pack-list");
      const acts = document.getElementById("zip-pack-actions");
      if (!listEl || !acts) return;
      acts.classList.toggle("hidden", packFiles.length === 0);
      const total = packFiles.reduce((s, f) => s + f.size, 0);
      document.getElementById("zip-pack-count").textContent = `${packFiles.length} tệp • ${formatBytes(total)}`;
      listEl.innerHTML = packFiles.map((f, i) => `
        <div class="item-row">
          <div class="item-left">
            <span class="item-idx">${i + 1}</span>
            <div style="min-width:0">
              <div class="item-title">${escapeHtml(f.name)}</div>
              <div class="item-meta">${formatBytes(f.size)}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-danger-ghost" data-zip-rm="${i}">Xóa</button>
        </div>`).join("");
    };

    setupDropzone("zip-pack-drop", "zip-pack-input", (files) => {
      packFiles.push(...files);
      renderPackList();
      toast(`Đã thêm ${files.length} tệp vào gói ZIP`, "success");
    }, { toolId: "zip-tool" });

    document.getElementById("zip-pack-list")?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-zip-rm]");
      if (!b) return;
      packFiles.splice(parseInt(b.dataset.zipRm, 10), 1);
      renderPackList();
    });

    document.getElementById("zip-pack-clear")?.addEventListener("click", () => { packFiles = []; renderPackList(); });

    document.getElementById("zip-pack-create")?.addEventListener("click", async () => {
      if (!packFiles.length) return;
      try {
        const rawName = (document.getElementById("zip-pack-name")?.value || "cleanbox-archive").trim();
        const name = rawName.toLowerCase().endsWith(".zip") ? rawName : rawName + ".zip";
        const zipBlob = await createZipBlob(packFiles.map((f) => ({ name: f.name, blob: f })));
        downloadBlob(zipBlob, name);
        toast(`Đã đóng gói ${packFiles.length} tệp (${formatBytes(zipBlob.size)})`, "success");
      } catch (err) {
        toast(err.message, "error");
      }
    });

    // Đọc & giải nén lẻ file .zip
    setupDropzone("zip-read-drop", "zip-read-input", async (files) => {
      const f = files[0];
      if (!f) return;
      try {
        openedZip = await inspectZipFile(f);
        const listEl = document.getElementById("zip-read-list");
        document.getElementById("zip-read-info").textContent = `${f.name} • ${openedZip.entries.length} mục bên trong`;
        listEl.innerHTML = openedZip.entries.map((entry, idx) => `
          <div class="item-row">
            <div class="item-left">
              <div style="min-width:0">
                <div class="item-title">${entry.isDir ? "📁 " : "📄 "}${escapeHtml(entry.name)}</div>
                <div class="item-meta">${formatBytes(entry.uncompSize)} ${entry.method === 8 ? "• Deflate" : "• Store"}</div>
              </div>
            </div>
            ${entry.isDir ? "" : `<button type="button" class="btn btn-sm btn-soft" data-zip-ext="${idx}">Tải xuống</button>`}
          </div>`).join("");
        toast(`Đã đọc ${openedZip.entries.length} mục trong ${f.name}`, "success");
      } catch (err) {
        toast("Không đọc được file ZIP: " + err.message, "error");
      }
    });

    document.getElementById("zip-read-list")?.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-zip-ext]");
      if (!b || !openedZip) return;
      const entry = openedZip.entries[parseInt(b.dataset.zipExt, 10)];
      try {
        const blob = await extractZipEntry(openedZip, entry);
        const fname = entry.name.split("/").pop() || "extracted-file";
        downloadBlob(blob, fname);
        toast("Đã giải nén " + fname, "success");
      } catch (err) {
        toast(err.message, "error");
      }
    });
  }

  window.CB.initUtilTools = initUtilTools;
})();
