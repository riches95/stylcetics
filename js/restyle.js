// ============================================================================
// STYLCETICS — AI Room Restyle
// ============================================================================

(function () {
  "use strict";

  const CONFIG = window.STYLCETICS_CONFIG || {};
  const DATA = window.STYLCETICS_DATA || {};
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX_EDGE = 1536;
  const JPEG_QUALITY = 0.84;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const section = $("#restyle");
  if (!section) return;

  const els = {
    comingSoon: $("#restyleComingSoon"),
    studio: $("#restyleStudio"),
    form: $("#restyleForm"),
    file: $("#restyleFile"),
    camera: $("#restyleCamera"),
    dropzone: $("#restyleDropzone"),
    previewWrap: $("#restylePreviewWrap"),
    preview: $("#restylePreview"),
    note: $("#restyleNote"),
    honeypot: $("#restyleBot"),
    submit: $("#restyleSubmit"),
    status: $("#restyleStatus"),
    error: $("#restyleError"),
    loading: $("#restyleLoading"),
    loadingCopy: $("#restyleLoadingCopy"),
    result: $("#restyleResult"),
    slider: $("#restyleSlider"),
    beforeWrap: $("#restyleBeforeWrap"),
    handle: $("#restyleHandle"),
    beforeImg: $("#restyleBeforeImg"),
    afterImg: $("#restyleAfterImg"),
    package: $("#restylePackage"),
    unlock: $("#restyleUnlock"),
    unlockForm: $("#restyleUnlockForm"),
    unlockName: $("#restyleName"),
    unlockEmail: $("#restyleEmail"),
    unlockBot: $("#restyleUnlockBot"),
    unlockSubmit: $("#restyleUnlockSubmit"),
    unlockSuccess: $("#restyleUnlockSuccess"),
    unlockError: $("#restyleUnlockError"),
    downloadBtn: $("#restyleDownload"),
    guide: $("#restyleGuide"),
    reset: $("#restyleReset")
  };

  const state = {
    file: null,
    compressed: null,
    beforeUrl: "",
    afterUrl: "",
    afterBlob: null,
    watermarkedUrl: "",
    guide: null,
    roomType: "living",
    style: "signature",
    unlocked: false,
    busy: false
  };

  const loadingLines = [
    "Reading the architecture of your room…",
    "Keeping windows, perspective, and layout in place…",
    "Layering Stylcetics color, millwork, and textiles…",
    "Finishing the styled preview…"
  ];

  function show(el, on) {
    if (!el) return;
    el.hidden = !on;
  }

  function setError(message) {
    if (!els.error) return;
    els.error.textContent = message || "";
    els.error.classList.toggle("is-visible", Boolean(message));
  }

  function setStatus(message) {
    if (els.status) els.status.textContent = message || "";
  }

  function selectedValue(name) {
    const checked = $(`input[name="${name}"]:checked`, section);
    return checked ? checked.value : "";
  }

  async function compressImage(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#f6f2ec";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    let quality = JPEG_QUALITY;
    let blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    while (blob && blob.size > 1.6 * 1024 * 1024 && quality > 0.62) {
      quality -= 0.08;
      blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    }
    if (!blob) throw new Error("The photo could not be prepared.");
    const dataUrl = await blobToDataUrl(blob);
    return { blob, dataUrl, width, height, mimeType: "image/jpeg" };
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("The photo could not be read."));
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl, mimeType) {
    const parts = dataUrl.split(",");
    const binary = atob(parts[1] || "");
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mimeType || "image/jpeg" });
  }

  async function watermarkImage(sourceUrl) {
    const image = await loadImage(sourceUrl);
    const logo = await loadImage("assets/images/logo-mark.png");
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const mark = Math.max(48, Math.round(Math.min(canvas.width, canvas.height) * 0.12));
    const pad = Math.round(mark * 0.35);
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.drawImage(logo, canvas.width - mark - pad, canvas.height - mark - pad, mark, mark);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = "#f3ede4";
    ctx.font = `600 ${Math.max(12, Math.round(canvas.width * 0.018))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("STYLCETICS PREVIEW", canvas.width - pad, canvas.height - mark - pad - 10);
    ctx.restore();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    return URL.createObjectURL(blob);
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Image failed to load."));
      img.src = src;
    });
  }

  function recommendPackage(roomType, style) {
    const consultations = DATA.consultations || [];
    const byId = (id) => consultations.find((c) => c.id === id);
    const architectural = style === "signature" || style === "moody" || roomType === "kitchen";
    const primary = architectural ? byId("full-room-guidance") : byId("styling-refresh");
    const starter = byId("virtual-consult");
    return { primary, starter, architectural };
  }

  function renderPackage() {
    if (!els.package) return;
    const rec = recommendPackage(state.roomType, state.style);
    const primary = rec.primary || {};
    const starter = rec.starter || {};
    const roomLabel = {
      living: "living room",
      bedroom: "bedroom",
      office: "office or guest room",
      kitchen: "kitchen or dining room"
    }[state.roomType];
    els.package.innerHTML = `
      <div class="eyebrow">Matched service</div>
      <h3>${primary.name || "Styling & Refresh Session"}</h3>
      <p class="restyle-package-price"><strong>${primary.priceLabel || "$350–$500"}</strong> <span>${primary.priceNote || "per room"}</span></p>
      <p>${
        rec.architectural
          ? `This ${roomLabel} direction changes wall treatments, lighting, and the full furniture plan, so Full Room Design Guidance is the closest match.`
          : `This ${roomLabel} can often be refreshed around what already works. A Styling & Refresh Session is the closest match.`
      }</p>
      <p class="restyle-package-alt">Prefer a first conversation? ${starter.name || "Virtual Design Consultation"} is ${starter.priceLabel || "$125"}.</p>
      <a class="btn btn--brass" href="${CONFIG.calendlyUrl || "https://calendly.com/stylcetics"}" target="_blank" rel="noopener noreferrer">Book a consultation to make it real</a>
    `;
  }

  function renderGuide() {
    if (!els.guide || !state.guide) return;
    const palette = (state.guide.palette || [])
      .map(
        (c) => `
        <div class="swatch">
          <div class="swatch-chip" style="background:${c.hex};" title="${c.name}"></div>
          <span class="swatch-name">${c.name}</span>
        </div>`
      )
      .join("");
    const pieces = (state.guide.keyPieces || []).map((p) => `<li>${p}</li>`).join("");
    els.guide.innerHTML = `
      <div class="eyebrow">Key pieces &amp; palette</div>
      <p>${state.guide.summary || ""}</p>
      <div class="palette-grid restyle-palette">${palette}</div>
      <ul class="restyle-pieces">${pieces}</ul>
    `;
    show(els.guide, true);
  }

  function initSlider() {
    const slider = els.slider;
    const wrap = els.beforeWrap;
    const handle = els.handle;
    if (!slider || !wrap || !handle) return;

    let value = 50;
    const syncBeforeWidth = () => {
      if (els.beforeImg) els.beforeImg.style.width = `${slider.offsetWidth}px`;
    };
    const setValue = (next) => {
      value = Math.max(0, Math.min(100, next));
      wrap.style.width = `${value}%`;
      handle.style.left = `${value}%`;
      slider.setAttribute("aria-valuenow", String(Math.round(value)));
    };
    const fromEvent = (clientX) => {
      const rect = slider.getBoundingClientRect();
      setValue(((clientX - rect.left) / rect.width) * 100);
    };

    slider._restyleSync = () => {
      syncBeforeWidth();
      setValue(value);
    };

    if (els.beforeImg) {
      els.beforeImg.addEventListener("load", () => slider._restyleSync());
    }
    if (els.afterImg) {
      els.afterImg.addEventListener("load", () => slider._restyleSync());
    }

    syncBeforeWidth();
    window.addEventListener("resize", syncBeforeWidth);

    let dragging = false;
    slider.addEventListener("pointerdown", (e) => {
      dragging = true;
      slider.setPointerCapture(e.pointerId);
      fromEvent(e.clientX);
    });
    slider.addEventListener("pointermove", (e) => {
      if (dragging) fromEvent(e.clientX);
    });
    slider.addEventListener("pointerup", () => {
      dragging = false;
    });
    slider.addEventListener("pointercancel", () => {
      dragging = false;
    });
    slider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setValue(value - 4);
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setValue(value + 4);
      }
      if (e.key === "Home") {
        e.preventDefault();
        setValue(0);
      }
      if (e.key === "End") {
        e.preventDefault();
        setValue(100);
      }
    });
    setValue(50);
  }

  async function applyFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || "")) {
      setError("Please choose a photo of your room.");
      return;
    }
    setError("");
    try {
      const compressed = await compressImage(file);
      state.file = file;
      state.compressed = compressed;
      if (state.beforeUrl) URL.revokeObjectURL(state.beforeUrl);
      state.beforeUrl = URL.createObjectURL(compressed.blob);
      els.preview.src = state.beforeUrl;
      els.preview.alt = "Uploaded room photo ready to restyle";
      show(els.previewWrap, true);
      els.dropzone.classList.add("has-photo");
      setStatus("Photo ready. Choose a room type and style, then generate your preview.");
    } catch (err) {
      setError("That photo could not be opened. Try a JPEG or PNG from your camera roll.");
    }
  }

  function setBusy(busy) {
    state.busy = busy;
    if (els.submit) {
      els.submit.disabled = busy;
      els.submit.textContent = busy ? "Styling your room…" : "See your room, Stylcetics-styled";
    }
    show(els.loading, busy);
    section.classList.toggle("is-loading", busy);
  }

  function startLoadingCopy() {
    if (!els.loadingCopy) return () => {};
    let i = 0;
    els.loadingCopy.textContent = loadingLines[0];
    if (prefersReducedMotion) return () => {};
    const timer = setInterval(() => {
      i = (i + 1) % loadingLines.length;
      els.loadingCopy.textContent = loadingLines[i];
    }, 2800);
    return () => clearInterval(timer);
  }

  async function generate(event) {
    event.preventDefault();
    if (state.busy) return;
    if (els.honeypot && els.honeypot.value) return;
    if (!state.compressed) {
      setError("Upload or take a photo of your room first.");
      return;
    }
    state.roomType = selectedValue("restyleRoom") || "living";
    state.style = selectedValue("restyleStyle") || "signature";
    setError("");
    setBusy(true);
    show(els.result, false);
    const stopCopy = startLoadingCopy();

    try {
      const payload = {
        image: state.compressed.dataUrl.split(",")[1],
        mimeType: "image/jpeg",
        roomType: state.roomType,
        style: state.style,
        note: (els.note && els.note.value.trim()) || "",
        botcheck: (els.honeypot && els.honeypot.value) || ""
      };
      const res = await fetch("/api/restyle", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (data.comingSoon) {
        showComingSoon();
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "The restyle could not be generated just now.");
      }
      await showResult(data);
    } catch (err) {
      setError(err.message || "The restyle could not be generated just now. Please try again.");
    } finally {
      stopCopy();
      setBusy(false);
    }
  }

  async function showResult(data) {
    if (state.afterUrl) URL.revokeObjectURL(state.afterUrl);
    if (state.watermarkedUrl) URL.revokeObjectURL(state.watermarkedUrl);
    const mime = data.mimeType || "image/png";
    state.afterBlob = dataUrlToBlob(`data:${mime};base64,${data.image}`, mime);
    state.afterUrl = URL.createObjectURL(state.afterBlob);
    state.watermarkedUrl = await watermarkImage(state.afterUrl);
    state.guide = data.guide || null;
    state.unlocked = false;

    els.beforeImg.src = state.beforeUrl;
    els.beforeImg.alt = "Your room before the Stylcetics restyle";
    els.afterImg.src = state.watermarkedUrl;
    els.afterImg.alt = "Your room restyled in the selected Stylcetics direction, preview watermark";

    renderPackage();
    show(els.guide, false);
    show(els.downloadBtn, false);
    if (els.unlockForm) els.unlockForm.reset();
    if (els.unlockSuccess) {
      els.unlockSuccess.classList.remove("is-visible");
      els.unlockSuccess.textContent = "";
    }
    if (els.unlockError) {
      els.unlockError.classList.remove("is-visible");
      els.unlockError.textContent = "";
    }
    show(els.unlock, true);
    show(els.result, true);
    if (els.slider && els.slider._restyleSync) {
      requestAnimationFrame(() => {
        els.slider._restyleSync();
        requestAnimationFrame(() => els.slider._restyleSync());
      });
    }
    els.result.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    setStatus("Your Stylcetics preview is ready. Drag the slider to compare.");
  }

  async function unlock(event) {
    event.preventDefault();
    if (els.unlockBot && els.unlockBot.value) return;
    const name = (els.unlockName.value || "").trim();
    const email = (els.unlockEmail.value || "").trim();
    els.unlockError.classList.remove("is-visible");
    els.unlockSuccess.classList.remove("is-visible");
    if (!name || !email) {
      els.unlockError.textContent = "Please enter your name and email to download the full preview.";
      els.unlockError.classList.add("is-visible");
      return;
    }

    els.unlockSubmit.disabled = true;
    els.unlockSubmit.textContent = "Sending…";
    try {
      const payload = {
        access_key: CONFIG.web3formsKey,
        name,
        email,
        room_type: state.roomType,
        style: state.style,
        note: (els.note && els.note.value.trim()) || "",
        source: "AI Room Restyle tool",
        subject: "AI Room Restyle download request",
        message: [
          "A visitor used the AI Room Restyle tool and requested the full preview.",
          `Name: ${name}`,
          `Email: ${email}`,
          `Room type: ${state.roomType}`,
          `Style: ${state.style}`,
          `Note: ${(els.note && els.note.value.trim()) || "(none)"}`,
          "Source: AI restyle tool"
        ].join("\n")
      };
      const res = await fetch(CONFIG.web3formsEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "The request could not be sent.");
      }
      state.unlocked = true;
      els.afterImg.src = state.afterUrl;
      els.afterImg.alt = "Your room restyled in the selected Stylcetics direction";
      renderGuide();
      show(els.downloadBtn, true);
      els.unlockSuccess.textContent = "Thank you. Your full preview and styling notes are ready.";
      els.unlockSuccess.classList.add("is-visible");
    } catch (err) {
      const mailto = `mailto:${CONFIG.contactEmail || "hello@stylcetics.com"}?subject=${encodeURIComponent(
        "AI Room Restyle download"
      )}&body=${encodeURIComponent(`${name}\n${email}\n${state.roomType}\n${state.style}`)}`;
      els.unlockError.innerHTML = `The form could not send just now, so the download stays locked. Email <a href="${mailto}">${
        CONFIG.contactEmail || "hello@stylcetics.com"
      }</a> and the studio will follow up.`;
      els.unlockError.classList.add("is-visible");
    } finally {
      els.unlockSubmit.disabled = false;
      els.unlockSubmit.textContent = "Unlock full preview";
    }
  }

  function downloadFull() {
    if (!state.unlocked || !state.afterBlob) return;
    const link = document.createElement("a");
    const url = URL.createObjectURL(state.afterBlob);
    link.href = url;
    link.download = "stylcetics-room-restyle.jpg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    if (state.guide) {
      const lines = [
        "Stylcetics AI Room Restyle",
        state.guide.summary || "",
        "",
        "Palette",
        ...(state.guide.palette || []).map((c) => `- ${c.name} ${c.hex}`),
        "",
        "Key pieces",
        ...(state.guide.keyPieces || []).map((p) => `- ${p}`)
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/plain" });
      const notes = document.createElement("a");
      const notesUrl = URL.createObjectURL(blob);
      notes.href = notesUrl;
      notes.download = "stylcetics-key-pieces.txt";
      document.body.appendChild(notes);
      notes.click();
      notes.remove();
      setTimeout(() => URL.revokeObjectURL(notesUrl), 1500);
    }
  }

  function resetStudio() {
    state.file = null;
    state.compressed = null;
    state.guide = null;
    state.unlocked = false;
    if (els.form) els.form.reset();
    show(els.previewWrap, false);
    show(els.result, false);
    els.dropzone.classList.remove("has-photo");
    setError("");
    setStatus("");
  }

  function showComingSoon() {
    show(els.comingSoon, true);
    show(els.studio, false);
  }

  function showStudio() {
    show(els.comingSoon, false);
    show(els.studio, true);
  }

  async function checkAvailability() {
    show(els.comingSoon, false);
    show(els.studio, false);
    try {
      const res = await fetch("/api/restyle", { headers: { Accept: "application/json" } });
      if (!res.ok) {
        showComingSoon();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data.available) showStudio();
      else showComingSoon();
    } catch (err) {
      showComingSoon();
    }
  }

  function bindDropzone() {
    const zone = els.dropzone;
    if (!zone) return;
    ["dragenter", "dragover"].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        zone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        zone.classList.remove("is-dragover");
      });
    });
    zone.addEventListener("drop", (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      applyFile(file);
    });
  }

  if (els.file) {
    els.file.addEventListener("change", () => applyFile(els.file.files && els.file.files[0]));
  }
  if (els.camera) {
    els.camera.addEventListener("change", () => applyFile(els.camera.files && els.camera.files[0]));
  }
  if (els.form) els.form.addEventListener("submit", generate);
  if (els.unlockForm) els.unlockForm.addEventListener("submit", unlock);
  if (els.downloadBtn) els.downloadBtn.addEventListener("click", downloadFull);
  if (els.reset) els.reset.addEventListener("click", resetStudio);

  bindDropzone();
  initSlider();
  checkAvailability();
})();
