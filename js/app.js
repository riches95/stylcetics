// ============================================================================
// STYLCETICS — Conversion site, real booking, and cinema walkthrough
// ============================================================================

(function () {
  "use strict";

  const DATA = window.STYLCETICS_DATA;
  const CONFIG = window.STYLCETICS_CONFIG;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad3 = (n) => String(n).padStart(3, "0");

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 3200);
  }

  function pictureMarkup(item, sizes, eager) {
    const loading = eager ? "eager" : "lazy";
    return `
      <picture>
        <source type="image/webp" srcset="${item.srcsetWebp}" sizes="${sizes}">
        <img src="${item.image}" alt="${item.alt || item.title}" loading="${loading}" decoding="async" width="1280" height="854">
      </picture>`;
  }

  function renderPalette() {
    const grid = $("#paletteGrid");
    if (!grid) return;
    grid.innerHTML = DATA.palette
      .map(
        (s) => `
      <div class="swatch reveal-rise">
        <div class="swatch-chip" style="background:${s.hex};" title="${s.name} (${s.hex})"></div>
        <span class="swatch-name">${s.name}</span>
        <span class="swatch-note">${s.note}</span>
      </div>`
      )
      .join("");
  }

  function renderFeatured() {
    const grid = $("#featuredGrid");
    if (!grid) return;
    grid.innerHTML = DATA.featured
      .map(
        (item, i) => `
      <a class="featured-card reveal-mask ${i === 0 ? "is-lead" : ""}" href="#portfolio" data-open-project="${item.id}">
        ${pictureMarkup(item, i === 0 ? "(max-width: 900px) 92vw, 58vw" : "(max-width: 900px) 92vw, 28vw", i < 2)}
        <span class="featured-card-copy">
          <span class="featured-card-cat">${item.category}</span>
          <strong>${item.title}</strong>
        </span>
      </a>`
      )
      .join("");
  }

  function renderPortfolio(filter = "All") {
    const grid = $("#portfolioGrid");
    if (!grid) return;
    const items =
      filter === "All"
        ? DATA.portfolio
        : DATA.portfolio.filter((p) => p.category === filter);

    grid.innerHTML = items
      .map(
        (p) => `
      <article class="portfolio-card ${filter === "All" && p.aspect === "wide" ? "is-wide" : ""}"
               data-portfolio-id="${p.id}" tabindex="0" role="button">
        <div class="portfolio-media reveal-mask">
          <span class="portfolio-cat-chip">${p.category}</span>
          ${pictureMarkup(p, p.aspect === "wide" ? "(max-width: 640px) 92vw, 66vw" : "(max-width: 640px) 92vw, 33vw")}
          <span class="portfolio-view-hint" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M7 17L17 7M9 7h8v8"/>
            </svg>
          </span>
        </div>
        <div class="portfolio-body reveal-rise">
          <div class="portfolio-meta">
            <span>${p.location}</span>
            <span>${p.year}</span>
          </div>
          <h3>${p.title}</h3>
          <p>${p.summary}</p>
        </div>
      </article>`
      )
      .join("");

    $$(".portfolio-card", grid).forEach((card) => {
      const open = () => openPortfolioModal(card.dataset.portfolioId);
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });

    if (window.StylceticsReveal) {
      window.StylceticsReveal.refresh(grid, { immediateIfVisible: true });
      window.requestAnimationFrame(() => {
        window.StylceticsReveal.refresh(grid, { immediateIfVisible: true });
        window.StylceticsReveal.revealVisibleNow();
      });
    }
  }

  function renderConsultations() {
    const grid = $("#consultGrid");
    if (grid) {
      grid.innerHTML = DATA.consultations
        .map(
          (c) => `
        <article class="consult-card reveal-rise ${c.featured ? "is-featured" : ""}">
          <div class="consult-badge">${c.badge}</div>
          <h3>${c.name}</h3>
          <div class="consult-price">
            <strong>${c.priceLabel}</strong>
            <span>${c.priceNote}</span>
          </div>
          <div class="consult-duration">${c.duration}</div>
          <p class="consult-desc">${c.description}</p>
          <ul class="consult-list">
            ${c.deliverables.map((d) => `<li>${d}</li>`).join("")}
          </ul>
          <a class="btn ${c.featured ? "btn--brass" : "btn--ghost-light"} btn--full" href="${CONFIG.calendlyUrl}" target="_blank" rel="noopener noreferrer">
            Book Consultation
          </a>
        </article>`
        )
        .join("");
    }

    const addons = $("#addonGrid");
    if (addons) {
      addons.innerHTML = DATA.addons
        .map(
          (a) => `
        <div class="addon-card reveal-rise">
          <span>${a.kicker}</span>
          <strong>${a.name}</strong>
          <em>${a.price}</em>
        </div>`
        )
        .join("");
    }

    const proc = $("#processRow");
    if (proc) {
      proc.innerHTML = DATA.process
        .map(
          (s) => `
        <div class="process-step reveal-rise">
          <div class="step-num">${s.step}</div>
          <h3>${s.title}</h3>
          <p>${s.text}</p>
        </div>`
        )
        .join("");
    }
  }

  // ==========================================================================
  // Cinema walkthrough
  // ==========================================================================
  const FRAME_COUNT = 120;
  const KEYFRAME_INDICES = [0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 102, 108, 114, 119];
  const cinemaTrack = $("#home");
  const cinemaStage3d = $("#cinemaStage3d");
  const cinemaCanvas = $("#cinemaCanvas");
  const cinemaPoster = $("#cinemaPoster");
  const cinemaLoader = $("#cinemaLoader");
  const loaderBarFill = $("#loaderBarFill");
  const frameReadout = $("#frameReadout");
  const heroPanel = $("#heroPanel");
  const chapterCards = $$("[data-chapter-card]");
  const railDots = $$(".rail-dot");
  const autoGlideBtn = $("#autoGlideBtn");
  const autoGlideIcon = $("#autoGlideIcon");
  const autoGlideText = $("#autoGlideText");
  const mobileHeroMq = window.matchMedia("(max-width: 640px)");

  const ctx = cinemaCanvas ? cinemaCanvas.getContext("2d", { alpha: false }) : null;
  const frames = new Array(FRAME_COUNT).fill(null);
  let loadedCount = 0;
  let lastDrawnIdx = -1;
  let targetProgress = 0;
  let smoothProgress = 0;
  let pointerTiltX = 0;
  let pointerTiltY = 0;
  let smoothTiltX = 0;
  let smoothTiltY = 0;
  let isAutoGliding = false;
  let glideDir = 1;
  let framesRequested = false;
  let tickRunning = false;

  function isMobileHero() {
    return mobileHeroMq.matches;
  }

  function walkthroughEnabled() {
    return !prefersReducedMotion && !isMobileHero();
  }

  function syncHeroPosterCopy() {
    if (!cinemaPoster) return;
    if (isMobileHero()) {
      cinemaPoster.alt = "Bedroom with a charcoal paneled accent wall, brass sconces, and white bedding";
      cinemaPoster.width = 1920;
      cinemaPoster.height = 1280;
    } else {
      cinemaPoster.alt = "Golden-hour open-concept dining and living room from a Stylcetics walkthrough";
      cinemaPoster.width = 1280;
      cinemaPoster.height = 720;
    }
  }

  function applyMobileHeroState() {
    document.documentElement.classList.toggle("is-mobile-hero", isMobileHero());
    syncHeroPosterCopy();
    if (cinemaTrack) {
      cinemaTrack.setAttribute(
        "aria-label",
        isMobileHero() ? "Stylcetics studio introduction" : "Stylcetics spatial walkthrough"
      );
    }
    if (!isMobileHero()) return;
    stopAutoGlide();
    if (cinemaPoster) cinemaPoster.classList.remove("is-hidden");
    if (cinemaLoader) cinemaLoader.classList.add("is-ready");
    if (heroPanel) {
      heroPanel.style.opacity = "1";
      heroPanel.style.transform = "none";
      heroPanel.style.pointerEvents = "auto";
    }
    if (cinemaStage3d) cinemaStage3d.style.transform = "";
  }

  function sizeCanvas() {
    if (!cinemaCanvas || !ctx || isMobileHero()) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cinemaCanvas.clientWidth || window.innerWidth;
    const h = cinemaCanvas.clientHeight || window.innerHeight;
    if (cinemaCanvas.width !== Math.round(w * dpr) || cinemaCanvas.height !== Math.round(h * dpr)) {
      cinemaCanvas.width = Math.round(w * dpr);
      cinemaCanvas.height = Math.round(h * dpr);
      lastDrawnIdx = -1;
    }
  }

  function findNearestLoaded(idx) {
    if (frames[idx] && frames[idx].complete && frames[idx].naturalWidth > 0) return idx;
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const a = idx - offset;
      const b = idx + offset;
      if (a >= 0 && frames[a] && frames[a].complete && frames[a].naturalWidth > 0) return a;
      if (b < FRAME_COUNT && frames[b] && frames[b].complete && frames[b].naturalWidth > 0) return b;
    }
    return -1;
  }

  function drawCoverFrame(img) {
    if (!ctx || !cinemaCanvas || !img || isMobileHero()) return;
    const cw = cinemaCanvas.width;
    const ch = cinemaCanvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return;

    const canvasRatio = cw / ch;
    const imgRatio = iw / ih;
    let drawW, drawH, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
      drawW = cw;
      drawH = cw / imgRatio;
      offsetX = 0;
      offsetY = (ch - drawH) * 0.5;
    } else {
      drawH = ch;
      drawW = ch * imgRatio;
      offsetX = (cw - drawW) * 0.5;
      offsetY = 0;
    }

    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  function preloadFrames() {
    if (framesRequested || !walkthroughEnabled()) return;
    framesRequested = true;
    function loadSingle(idx) {
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = `assets/frames/frame_${pad3(idx)}.jpg`;
        img.onload = () => {
          frames[idx] = img;
          loadedCount++;
          if (loaderBarFill) {
            loaderBarFill.style.width = `${Math.round((loadedCount / KEYFRAME_INDICES.length) * 100)}%`;
          }
          if (idx === 0 && cinemaPoster && walkthroughEnabled()) {
            sizeCanvas();
            drawCoverFrame(img);
            lastDrawnIdx = 0;
            cinemaPoster.classList.add("is-hidden");
          }
          if (loadedCount >= 6 && cinemaLoader) {
            cinemaLoader.classList.add("is-ready");
          }
          resolve();
        };
        img.onerror = resolve;
      });
    }

    loadSingle(0).then(async () => {
      await Promise.all(KEYFRAME_INDICES.slice(1).map(loadSingle));
      if (cinemaLoader) cinemaLoader.classList.add("is-ready");
    });
  }

  function updateCinemaOverlays(p) {
    if (isMobileHero()) {
      if (heroPanel) {
        heroPanel.style.opacity = "1";
        heroPanel.style.transform = "none";
        heroPanel.style.pointerEvents = "auto";
      }
      return;
    }
    if (heroPanel) {
      const heroAlpha = clamp(1 - (p - 0.04) / 0.16, 0, 1);
      const liftY = prefersReducedMotion ? 0 : p * -90;
      const depthZ = prefersReducedMotion ? 0 : p * -180;
      const tiltX = prefersReducedMotion ? 0 : p * 12;
      heroPanel.style.opacity = heroAlpha.toFixed(3);
      heroPanel.style.transform = `perspective(1200px) translate3d(0, ${liftY.toFixed(1)}px, ${depthZ.toFixed(1)}px) rotateX(${tiltX.toFixed(2)}deg)`;
      heroPanel.style.pointerEvents = heroAlpha > 0.25 ? "auto" : "none";
    }

    chapterCards.forEach((card) => {
      const id = card.dataset.chapterCard;
      const ch = DATA.chapters.find((c) => c.id === id);
      if (!ch) return;
      const [start, end] = ch.range;
      const local = (p - start) / (end - start);

      let alpha = 0;
      let y = 44;
      let z = -70;
      let rx = 9;

      if (local >= -0.05 && local <= 1.05) {
        if (local < 0.22) {
          const t = clamp(local / 0.22);
          alpha = t;
          y = lerp(44, 0, t);
          z = lerp(-70, 0, t);
          rx = lerp(9, 0, t);
        } else if (local <= 0.78) {
          alpha = 1;
          y = 0;
          z = 0;
          rx = 0;
        } else {
          const t = clamp((local - 0.78) / 0.22);
          alpha = 1 - t;
          y = lerp(0, -34, t);
          z = lerp(0, -60, t);
          rx = lerp(0, -6, t);
        }
      }

      if (prefersReducedMotion) {
        y = 0;
        z = 0;
        rx = 0;
      }

      card.style.opacity = alpha.toFixed(3);
      if (card.classList.contains("is-center") && window.innerWidth > 640) {
        card.style.transform = `translate3d(-50%, calc(50% + ${y.toFixed(1)}px), ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`;
      } else {
        card.style.transform = `translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`;
      }
      card.style.pointerEvents = alpha > 0.35 ? "auto" : "none";
    });

    let activeIdx = 0;
    DATA.chapters.forEach((ch, idx) => {
      if (p >= ch.range[0] && p < ch.range[1]) activeIdx = idx;
    });
    if (p >= 0.99) activeIdx = DATA.chapters.length - 1;
    railDots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === activeIdx);
    });
  }

  railDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      if (!cinemaTrack) return;
      stopAutoGlide();
      const targetP = parseFloat(dot.dataset.jumpProgress || "0");
      const maxScroll = cinemaTrack.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: cinemaTrack.offsetTop + maxScroll * targetP,
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    });
  });

  function stopAutoGlide() {
    isAutoGliding = false;
    if (autoGlideIcon) autoGlideIcon.textContent = "▶";
    if (autoGlideText) autoGlideText.textContent = "Auto-Glide Tour";
  }

  if (autoGlideBtn) {
    if (prefersReducedMotion) {
      autoGlideBtn.hidden = true;
    } else {
      autoGlideBtn.addEventListener("click", () => {
        if (isAutoGliding) {
          stopAutoGlide();
        } else {
          isAutoGliding = true;
          glideDir = 1;
          if (autoGlideIcon) autoGlideIcon.textContent = "❚❚";
          if (autoGlideText) autoGlideText.textContent = "Pause Tour";
        }
      });
    }
  }

  window.addEventListener("wheel", () => { if (isAutoGliding) stopAutoGlide(); }, { passive: true });
  window.addEventListener("touchstart", () => { if (isAutoGliding) stopAutoGlide(); }, { passive: true });

  if (!prefersReducedMotion) {
    window.addEventListener(
      "pointermove",
      (e) => {
        if (window.scrollY > (cinemaTrack ? cinemaTrack.offsetHeight : 1200)) return;
        pointerTiltX = (e.clientY / window.innerHeight - 0.5) * -2.2;
        pointerTiltY = (e.clientX / window.innerWidth - 0.5) * 2.8;
      },
      { passive: true }
    );
  }

  const header = $("#siteHeader");
  const scrollProgress = $("#scrollProgress");
  const navLinks = $$(".nav-links .nav-link");
  const sections = ["home", "restyle", "services", "portfolio", "studio", "contact"].map((id) => $("#" + id));
  const stickyBook = $(".sticky-book");

  function updateScrollTargets() {
    const sy = window.scrollY;
    const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (scrollProgress) {
      scrollProgress.style.width = `${((sy / docMax) * 100).toFixed(2)}%`;
    }

    if (header) {
      header.classList.toggle("is-scrolled", sy > 48);
    }

    if (cinemaTrack) {
      if (isMobileHero()) {
        targetProgress = 0;
      } else {
        const top = cinemaTrack.offsetTop;
        const range = Math.max(1, cinemaTrack.offsetHeight - window.innerHeight);
        targetProgress = clamp((sy - top) / range, 0, 1);
      }
    }

    let currentId = "home";
    const marker = sy + window.innerHeight * 0.35;
    sections.forEach((sec) => {
      if (sec && sec.offsetTop <= marker) currentId = sec.id;
    });
    navLinks.forEach((a) => {
      a.classList.toggle("is-active", a.getAttribute("href") === `#${currentId}`);
    });

    if (stickyBook) {
      const pastHero = cinemaTrack
        ? sy > cinemaTrack.offsetHeight - window.innerHeight * (isMobileHero() ? 0.18 : 0.35)
        : sy > 400;
      const contact = $("#contact");
      const nearContact = contact ? contact.getBoundingClientRect().top < window.innerHeight * 0.85 : false;
      const restyle = $("#restyle");
      const restyleRect = restyle ? restyle.getBoundingClientRect() : null;
      const nearRestyle = restyleRect ? restyleRect.top < window.innerHeight * 0.9 && restyleRect.bottom > 96 : false;
      stickyBook.classList.toggle("is-visible", pastHero && !nearContact && !nearRestyle);
    }
  }

  function startWalkthrough() {
    if (!walkthroughEnabled()) return;
    preloadFrames();
    if (frames[0] && cinemaPoster) cinemaPoster.classList.add("is-hidden");
    if (!tickRunning) {
      tickRunning = true;
      requestAnimationFrame(animationTick);
    }
  }

  function animationTick() {
    if (!walkthroughEnabled()) {
      tickRunning = false;
      applyMobileHeroState();
      return;
    }

    if (isAutoGliding && cinemaTrack) {
      const maxScroll = cinemaTrack.offsetHeight - window.innerHeight;
      const step = maxScroll * 0.0014 * glideDir;
      const nextY = window.scrollY + step;
      if (nextY >= cinemaTrack.offsetTop + maxScroll) {
        window.scrollTo(0, cinemaTrack.offsetTop + maxScroll);
        stopAutoGlide();
      } else {
        window.scrollTo(0, Math.max(0, nextY));
      }
    }

    smoothProgress = prefersReducedMotion
      ? targetProgress
      : lerp(smoothProgress, targetProgress, 0.13);

    smoothTiltX = lerp(smoothTiltX, pointerTiltX, 0.08);
    smoothTiltY = lerp(smoothTiltY, pointerTiltY, 0.08);

    if (cinemaStage3d && !prefersReducedMotion) {
      const zoom = 1 + smoothProgress * 0.035;
      cinemaStage3d.style.transform = `scale(${zoom.toFixed(4)}) rotateX(${smoothTiltX.toFixed(2)}deg) rotateY(${smoothTiltY.toFixed(2)}deg)`;
    }

    const desiredIdx = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(smoothProgress * (FRAME_COUNT - 1))));
    const nearestIdx = findNearestLoaded(desiredIdx);
    if (nearestIdx !== -1 && nearestIdx !== lastDrawnIdx) {
      sizeCanvas();
      drawCoverFrame(frames[nearestIdx]);
      lastDrawnIdx = nearestIdx;
    }

    if (frameReadout) {
      frameReadout.textContent = `${pad3(desiredIdx + 1)} / ${FRAME_COUNT}`;
    }

    updateCinemaOverlays(smoothProgress);
    requestAnimationFrame(animationTick);
  }

  window.addEventListener("scroll", updateScrollTargets, { passive: true });
  function handleViewportChange() {
    applyMobileHeroState();
    sizeCanvas();
    lastDrawnIdx = -1;
    updateScrollTargets();
    startWalkthrough();
    if (window.StylceticsReveal) window.StylceticsReveal.revealVisibleNow();
  }

  window.addEventListener("resize", handleViewportChange);
  if (typeof mobileHeroMq.addEventListener === "function") {
    mobileHeroMq.addEventListener("change", handleViewportChange);
  } else if (typeof mobileHeroMq.addListener === "function") {
    mobileHeroMq.addListener(handleViewportChange);
  }

  function setupFilterBar(containerSel, onChange) {
    const bar = $(containerSel);
    if (!bar) return;
    $$(".filter-pill", bar).forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".filter-pill", bar).forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
        onChange(btn.dataset.filter);
      });
    });
  }

  $$("[data-filter-jump]").forEach((link) => {
    link.addEventListener("click", () => {
      const targetFilter = link.dataset.filterJump;
      const bar = $("#portfolioFilters");
      if (!bar) return;
      $$(".filter-pill", bar).forEach((b) => {
        const on = b.dataset.filter === targetFilter;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      renderPortfolio(targetFilter);
    });
  });

  const backdrop = $("#backdrop");
  const allModals = $$(".modal");
  let lastFocus = null;

  function closeAllOverlays() {
    backdrop.classList.remove("is-open");
    allModals.forEach((m) => {
      m.classList.remove("is-open");
      m.setAttribute("aria-hidden", "true");
    });
    document.body.style.overflow = "";
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function openModal(id) {
    closeAllOverlays();
    const modal = $(id);
    if (!modal) return;
    lastFocus = document.activeElement;
    backdrop.classList.add("is-open");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const closeBtn = $(".modal-close", modal);
    if (closeBtn) closeBtn.focus();
  }

  function openPortfolioModal(id) {
    const item = DATA.portfolio.find((p) => p.id === id);
    if (!item) return;
    $("#pmImg").src = item.image;
    $("#pmImg").alt = item.alt || item.title;
    $("#pmCat").textContent = `${item.category} · ${item.location}`;
    $("#pmTitle").textContent = item.title;
    $("#pmSummary").textContent = item.summary;
    $("#pmIntent").textContent = item.intent;
    $("#pmMaterials").innerHTML = item.materials
      .map((m) => `<span class="material-chip">${m}</span>`)
      .join("");
    openModal("#portfolioModal");
  }

  document.addEventListener("click", (e) => {
    const project = e.target.closest("[data-open-project]");
    if (project) {
      e.preventDefault();
      openPortfolioModal(project.dataset.openProject);
    }
    if (e.target.closest("[data-close-modal]")) {
      closeAllOverlays();
    }
  });

  backdrop.addEventListener("click", closeAllOverlays);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllOverlays();
  });

  // Before / After slider
  function initBeforeAfter() {
    const slider = $("#beforeAfter");
    const wrap = $("#baBeforeWrap");
    const handle = $("#baHandle");
    if (!slider || !wrap || !handle) return;

    let value = 50;
    const beforeImg = $(".ba-before", slider);
    const syncBeforeWidth = () => {
      if (beforeImg) beforeImg.style.width = `${slider.offsetWidth}px`;
    };
    const setValue = (next) => {
      value = Math.max(0, Math.min(100, next));
      wrap.style.width = `${value}%`;
      handle.style.left = `${value}%`;
      slider.setAttribute("aria-valuenow", String(Math.round(value)));
    };
    syncBeforeWidth();
    window.addEventListener("resize", syncBeforeWidth);

    const fromEvent = (clientX) => {
      const rect = slider.getBoundingClientRect();
      setValue(((clientX - rect.left) / rect.width) * 100);
    };

    let dragging = false;
    slider.addEventListener("pointerdown", (e) => {
      dragging = true;
      slider.setPointerCapture(e.pointerId);
      fromEvent(e.clientX);
    });
    slider.addEventListener("pointermove", (e) => {
      if (dragging) fromEvent(e.clientX);
    });
    slider.addEventListener("pointerup", () => { dragging = false; });
    slider.addEventListener("pointercancel", () => { dragging = false; });
    slider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); setValue(value - 4); }
      if (e.key === "ArrowRight") { e.preventDefault(); setValue(value + 4); }
      if (e.key === "Home") { e.preventDefault(); setValue(0); }
      if (e.key === "End") { e.preventDefault(); setValue(100); }
    });
    setValue(50);
  }

  function setFormState(successEl, errorEl, type, message) {
    successEl.classList.remove("is-visible");
    errorEl.classList.remove("is-visible");
    successEl.textContent = "";
    errorEl.textContent = "";
    if (type === "success") {
      successEl.textContent = message;
      successEl.classList.add("is-visible");
    } else if (type === "error") {
      errorEl.innerHTML = message;
      errorEl.classList.add("is-visible");
    }
  }

  async function submitContact(form) {
    const successEl = $("#contactSuccess");
    const errorEl = $("#contactError");
    const submitBtn = $("#contactSubmit");
    const honeypot = $("#cBot");
    if (honeypot && honeypot.value) return;

    const payload = {
      access_key: CONFIG.web3formsKey,
      first_name: $("#cFirst").value.trim(),
      last_name: $("#cLast").value.trim(),
      email: $("#cEmail").value.trim(),
      service: $("#cService").value,
      message: $("#cMessage").value.trim(),
      subject: "New Stylcetics website inquiry"
    };

    if (!payload.first_name || !payload.last_name || !payload.email || !payload.service || !payload.message) {
      setFormState(successEl, errorEl, "error", "Please complete every field before sending.");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";
    setFormState(successEl, errorEl, "", "");

    try {
      const res = await fetch(CONFIG.web3formsEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "The message could not be sent.");
      }
      form.reset();
      setFormState(
        successEl,
        errorEl,
        "success",
        "Thank you. Your message was sent to Stylcetics. The studio typically responds within 1–2 business days."
      );
      showToast("Message sent to Stylcetics");
    } catch (err) {
      const mailto = `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent("Stylcetics inquiry")}&body=${encodeURIComponent(
        `${payload.first_name} ${payload.last_name}\n${payload.email}\n${payload.service}\n\n${payload.message}`
      )}`;
      setFormState(
        successEl,
        errorEl,
        "error",
        `The form could not send just now. Email <a href="${mailto}">${CONFIG.contactEmail}</a> and the studio will follow up.`
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Message";
    }
  }

  $("#contactForm").addEventListener("submit", (e) => {
    e.preventDefault();
    submitContact(e.target);
  });

  const menuToggle = $("#menuToggle");
  const mobileNav = $("#mobileNav");
  function toggleMobileMenu(force) {
    const isOpen = typeof force === "boolean" ? force : !mobileNav.classList.contains("is-open");
    mobileNav.classList.toggle("is-open", isOpen);
    menuToggle.classList.toggle("is-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    mobileNav.setAttribute("aria-hidden", String(!isOpen));
    document.body.style.overflow = isOpen ? "hidden" : "";
  }
  menuToggle.addEventListener("click", () => toggleMobileMenu());
  $$("a, button", mobileNav).forEach((el) => {
    el.addEventListener("click", () => toggleMobileMenu(false));
  });

  renderPalette();
  renderFeatured();
  renderPortfolio("All");
  renderConsultations();
  setupFilterBar("#portfolioFilters", renderPortfolio);
  initBeforeAfter();
  if (window.StylceticsReveal) {
    window.StylceticsReveal.refresh(document);
  }
  applyMobileHeroState();
  sizeCanvas();
  updateScrollTargets();
  if (prefersReducedMotion || isMobileHero()) {
    if (cinemaLoader) cinemaLoader.classList.add("is-ready");
    if (cinemaPoster) cinemaPoster.classList.remove("is-hidden");
  } else {
    startWalkthrough();
  }
})();
