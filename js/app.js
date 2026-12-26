// ============================================================================
// STYLCETICS — Interactive 3D Scroll Cinema & Luxury Storefront Engine
// ============================================================================

(function () {
  "use strict";

  const DATA = window.STYLCETICS_DATA;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Helpers
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad3 = (n) => String(n).padStart(3, "0");

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 3000);
  }

  // ==========================================================================
  // 1. RENDER DYNAMIC CONTENT (Palette, Portfolio, Consultations, Shop)
  // ==========================================================================
  function renderPalette() {
    const grid = $("#paletteGrid");
    if (!grid) return;
    grid.innerHTML = DATA.palette
      .map(
        (s) => `
      <div class="swatch">
        <div class="swatch-chip" style="background:${s.hex};" title="${s.name} (${s.hex})"></div>
        <span class="swatch-name">${s.name}</span>
        <span class="swatch-note">${s.note}</span>
      </div>`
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
      <article class="portfolio-card tilt-card ${filter === "All" && p.aspect === "wide" ? "is-wide" : ""}"
               data-portfolio-id="${p.id}" tabindex="0" role="button" aria-label="View ${p.title}">
        <div class="tilt-sheen" aria-hidden="true"></div>
        <div class="portfolio-media">
          <span class="portfolio-cat-chip">${p.category}</span>
          <img src="${p.image}" alt="${p.title}" loading="lazy">
          <span class="portfolio-view-hint" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M7 17L17 7M9 7h8v8"/>
            </svg>
          </span>
        </div>
        <div class="portfolio-body">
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

    attachTiltCards(grid);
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
  }

  function renderConsultations() {
    const grid = $("#consultGrid");
    if (grid) {
      grid.innerHTML = DATA.consultations
        .map(
          (c) => `
        <article class="consult-card reveal ${c.featured ? "is-featured" : ""}">
          <div class="consult-badge">${c.badge}</div>
          <h3>${c.name}</h3>
          <div class="consult-price">
            <strong>$${c.price.toLocaleString()}</strong>
            <span>${c.priceNote}</span>
          </div>
          <div class="consult-duration">${c.duration}</div>
          <p class="consult-desc">${c.description}</p>
          <ul class="consult-list">
            ${c.deliverables.map((d) => `<li>${d}</li>`).join("")}
          </ul>
          <button class="btn ${c.featured ? "btn--brass" : "btn--ghost-light"} btn--full" data-open-booking="${c.name}">
            Book ${c.name.split(" ")[0]} Session
          </button>
        </article>`
        )
        .join("");
    }

    const proc = $("#processRow");
    if (proc) {
      proc.innerHTML = DATA.process
        .map(
          (s) => `
        <div class="process-step">
          <div class="step-num">${s.step}</div>
          <h4>${s.title}</h4>
          <p>${s.text}</p>
        </div>`
        )
        .join("");
    }
  }

  function renderShop(filter = "All") {
    const grid = $("#shopGrid");
    if (!grid) return;
    const items =
      filter === "All"
        ? DATA.shop
        : DATA.shop.filter((p) => p.category === filter);

    grid.innerHTML = items
      .map(
        (item) => `
      <article class="product-card tilt-card">
        <div class="tilt-sheen" aria-hidden="true"></div>
        <div class="product-media" data-quick-view="${item.id}">
          <span class="product-badge">${item.badge}</span>
          <img src="${item.image}" alt="${item.name}" loading="lazy">
          <button class="quick-view-btn" type="button" data-quick-view="${item.id}">Quick View</button>
        </div>
        <div class="product-body">
          <div class="product-top">
            <span class="product-cat">${item.category}</span>
            <span class="product-price">$${item.price}</span>
          </div>
          <h3>${item.name}</h3>
          <p>${item.description}</p>
          <button class="btn btn--forest btn--sm btn--full" data-add-bag="${item.id}">Add to Bag</button>
        </div>
      </article>`
      )
      .join("");

    attachTiltCards(grid);
    $$("[data-quick-view]", grid).forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openProductModal(el.dataset.quickView);
      });
    });
    $$("[data-add-bag]", grid).forEach((btn) => {
      btn.addEventListener("click", () => addToBag(btn.dataset.addBag));
    });
  }

  // ==========================================================================
  // 2. 3D POINTER TILT & SPECULAR BRASS SHEEN
  // ==========================================================================
  function attachTiltCards(scope = document) {
    if (prefersReducedMotion || window.matchMedia("(hover: none)").matches) return;
    $$(".tilt-card", scope).forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotY = (px - 0.5) * 6.5;
        const rotX = (0.5 - py) * 5.5;
        card.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px)`;
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  // ==========================================================================
  // 3. 3D SCROLL WALKTHROUGH CANVAS ENGINE (120 Frames, Progressive Load)
  // ==========================================================================
  const FRAME_COUNT = 120;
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

  function sizeCanvas() {
    if (!cinemaCanvas || !ctx) return;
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
    if (!ctx || !cinemaCanvas || !img) return;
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
    // Two-pass load: load coarse keyframes first so scrolling is instant, then fill in-between frames
    const coarse = [];
    const rest = [];
    for (let i = 0; i < FRAME_COUNT; i++) {
      if (i % 6 === 0 || i === FRAME_COUNT - 1) coarse.push(i);
      else rest.push(i);
    }

    function loadSingle(idx) {
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = `assets/frames/frame_${pad3(idx)}.jpg`;
        img.onload = () => {
          frames[idx] = img;
          loadedCount++;
          if (loaderBarFill) {
            loaderBarFill.style.width = `${Math.round((loadedCount / FRAME_COUNT) * 100)}%`;
          }
          if (idx === 0 && cinemaPoster) {
            sizeCanvas();
            drawCoverFrame(img);
            lastDrawnIdx = 0;
            cinemaPoster.classList.add("is-hidden");
          }
          if (loadedCount >= Math.min(20, coarse.length) && cinemaLoader) {
            cinemaLoader.classList.add("is-ready");
          }
          resolve();
        };
        img.onerror = resolve;
      });
    }

    // Load frame 0 immediately, then coarse batch, then rest in small concurrent waves
    loadSingle(0).then(async () => {
      await Promise.all(coarse.slice(1).map(loadSingle));
      if (cinemaLoader) cinemaLoader.classList.add("is-ready");

      const batchSize = 8;
      for (let i = 0; i < rest.length; i += batchSize) {
        await Promise.all(rest.slice(i, i + batchSize).map(loadSingle));
      }
    });
  }

  function updateCinemaOverlays(p) {
    // Hero Panel fades out cleanly with subtle 3D depth recede
    if (heroPanel) {
      const heroAlpha = clamp(1 - (p - 0.04) / 0.16, 0, 1);
      const liftY = p * -90;
      const depthZ = p * -180;
      const tiltX = p * 12;
      heroPanel.style.opacity = heroAlpha.toFixed(3);
      heroPanel.style.transform = `perspective(1200px) translate3d(0, ${liftY.toFixed(1)}px, ${depthZ.toFixed(1)}px) rotateX(${tiltX.toFixed(2)}deg)`;
      heroPanel.style.pointerEvents = heroAlpha > 0.25 ? "auto" : "none";
    }

    // Chapter Cards Choreography (enter -> hold -> recede in 3D space)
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

      card.style.opacity = alpha.toFixed(3);
      if (card.classList.contains("is-center") && window.innerWidth > 640) {
        card.style.transform = `translate3d(-50%, calc(50% + ${y.toFixed(1)}px), ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`;
      } else {
        card.style.transform = `translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`;
      }
      card.style.pointerEvents = alpha > 0.35 ? "auto" : "none";
    });

    // Update Chapter Progress Rail
    let activeIdx = 0;
    DATA.chapters.forEach((ch, idx) => {
      if (p >= ch.range[0] && p < ch.range[1]) activeIdx = idx;
    });
    if (p >= 0.99) activeIdx = DATA.chapters.length - 1;
    railDots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === activeIdx);
    });
  }

  // Click Chapter Rail to Smooth-Jump
  railDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      if (!cinemaTrack) return;
      stopAutoGlide();
      const targetP = parseFloat(dot.dataset.jumpProgress || "0");
      const maxScroll = cinemaTrack.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: cinemaTrack.offsetTop + maxScroll * targetP,
        behavior: "smooth"
      });
    });
  });

  // Auto-Glide Tour Toggle (smoothly scrolls through the cinema track)
  function stopAutoGlide() {
    isAutoGliding = false;
    if (autoGlideIcon) autoGlideIcon.textContent = "▶";
    if (autoGlideText) autoGlideText.textContent = "Auto-Glide Tour";
  }

  if (autoGlideBtn) {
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

  // Cancel auto-glide on manual wheel/touch
  window.addEventListener("wheel", () => { if (isAutoGliding) stopAutoGlide(); }, { passive: true });
  window.addEventListener("touchstart", () => { if (isAutoGliding) stopAutoGlide(); }, { passive: true });

  // Pointer-reactive subtle 3D stage parallax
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

  // ==========================================================================
  // 4. UNIFIED SCROLL LOOP (Cinema + 3D Moodboard + Parallax Quote + Header)
  // ==========================================================================
  const header = $("#siteHeader");
  const scrollProgress = $("#scrollProgress");
  const moodCards = $$("#moodboard3d .mood-card, #moodboard3d .mood-tag");
  const quoteParallax = $("#quoteParallax");
  const navLinks = $$(".nav-links .nav-link");
  const sections = ["home", "studio", "portfolio", "consultations", "shop", "contact"].map((id) => $("#" + id));

  function updateScrollTargets() {
    const sy = window.scrollY;
    const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    // Top hairline progress
    if (scrollProgress) {
      scrollProgress.style.width = `${((sy / docMax) * 100).toFixed(2)}%`;
    }

    // Header glass transition
    if (header) {
      header.classList.toggle("is-scrolled", sy > 48);
    }

    // Cinema track progress
    if (cinemaTrack) {
      const top = cinemaTrack.offsetTop;
      const range = Math.max(1, cinemaTrack.offsetHeight - window.innerHeight);
      targetProgress = clamp((sy - top) / range, 0, 1);
    }

    // Active nav link highlight
    let currentId = "home";
    const marker = sy + window.innerHeight * 0.35;
    sections.forEach((sec) => {
      if (sec && sec.offsetTop <= marker) currentId = sec.id;
    });
    navLinks.forEach((a) => {
      a.classList.toggle("is-active", a.getAttribute("href") === `#${currentId}`);
    });

    // 3D Moodboard staggered depth parallax
    const mb = $("#moodboard3d");
    if (mb && !prefersReducedMotion) {
      const r = mb.getBoundingClientRect();
      if (r.top < window.innerHeight * 1.2 && r.bottom > -window.innerHeight * 0.2) {
        const norm = (r.top + r.height * 0.5 - window.innerHeight * 0.5) / window.innerHeight;
        moodCards.forEach((card, i) => {
          const depth = parseFloat(card.dataset.depth || "0.1");
          const ty = norm * depth * 180;
          const rotX = norm * depth * 16;
          const rotY = (i % 2 === 0 ? -1 : 1) * norm * depth * 10;
          card.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
        });
      }
    }

    // Parallax Quote Band background
    if (quoteParallax && !prefersReducedMotion) {
      const r = quoteParallax.parentElement.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        const norm = (r.top + r.height * 0.5 - window.innerHeight * 0.5) / window.innerHeight;
        quoteParallax.style.transform = `translate3d(0, ${(norm * 70).toFixed(1)}px, 0) scale(1.06)`;
      }
    }
  }

  function animationTick() {
    // Auto-glide drives actual smooth scroll position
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

    // Damped interpolation for cinema frame scrubbing
    smoothProgress = prefersReducedMotion
      ? targetProgress
      : lerp(smoothProgress, targetProgress, 0.13);

    smoothTiltX = lerp(smoothTiltX, pointerTiltX, 0.08);
    smoothTiltY = lerp(smoothTiltY, pointerTiltY, 0.08);

    // Subtle 3D perspective zoom + pointer tilt on cinema stage
    if (cinemaStage3d && !prefersReducedMotion) {
      const zoom = 1 + smoothProgress * 0.035;
      cinemaStage3d.style.transform = `scale(${zoom.toFixed(4)}) rotateX(${smoothTiltX.toFixed(2)}deg) rotateY(${smoothTiltY.toFixed(2)}deg)`;
    }

    // Draw frame to canvas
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
  window.addEventListener("resize", () => {
    sizeCanvas();
    lastDrawnIdx = -1;
    updateScrollTargets();
  });

  // ==========================================================================
  // 5. SCROLL REVEAL OBSERVER
  // ==========================================================================
  function initReveals() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    els.forEach((el) => obs.observe(el));
  }

  // ==========================================================================
  // 6. FILTERS & CHAPTER FILTER JUMPS
  // ==========================================================================
  function setupFilterBar(containerSel, onChange) {
    const bar = $(containerSel);
    if (!bar) return;
    $$(".filter-pill", bar).forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".filter-pill", bar).forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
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
        b.classList.toggle("is-active", b.dataset.filter === targetFilter);
      });
      renderPortfolio(targetFilter);
    });
  });

  // ==========================================================================
  // 7. MODALS (Portfolio Lightbox, Product Quick View, Booking)
  // ==========================================================================
  const backdrop = $("#backdrop");
  const allModals = $$(".modal");
  const bagDrawer = $("#bagDrawer");

  function closeAllOverlays() {
    backdrop.classList.remove("is-open");
    allModals.forEach((m) => m.classList.remove("is-open"));
    bagDrawer.classList.remove("is-open");
    bagDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function openModal(id) {
    closeAllOverlays();
    const modal = $(id);
    if (!modal) return;
    backdrop.classList.add("is-open");
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function openPortfolioModal(id) {
    const item = DATA.portfolio.find((p) => p.id === id);
    if (!item) return;
    $("#pmImg").src = item.image;
    $("#pmImg").alt = item.title;
    $("#pmCat").textContent = `${item.category} · ${item.location}`;
    $("#pmTitle").textContent = item.title;
    $("#pmSummary").textContent = item.summary;
    $("#pmIntent").textContent = item.intent;
    $("#pmMaterials").innerHTML = item.materials
      .map((m) => `<span class="material-chip">${m}</span>`)
      .join("");
    $("#pmBookBtn").onclick = () => openBookingModal("Full Room Design Guidance", item.title);
    openModal("#portfolioModal");
  }

  function openProductModal(id) {
    const item = DATA.shop.find((p) => p.id === id);
    if (!item) return;
    $("#prodImg").src = item.image;
    $("#prodImg").alt = item.name;
    $("#prodCat").textContent = `${item.category} · ${item.badge}`;
    $("#prodTitle").textContent = item.name;
    $("#prodPrice").textContent = `$${item.price}`;
    $("#prodDesc").textContent = item.description;
    $("#prodSpecs").innerHTML = `
      <span class="material-chip">${item.material}</span>
      <span class="material-chip">${item.dimensions}</span>
    `;
    $("#prodAddBtn").onclick = () => {
      addToBag(item.id);
      closeAllOverlays();
      openBag();
    };
    openModal("#productModal");
  }

  function openBookingModal(serviceName = "Virtual Design Consultation", reference = "") {
    const sel = $("#bkService");
    if (sel) sel.value = serviceName;
    if (reference) {
      $("#bkNotes").value = `Inspired by "${reference}". `;
    }
    const success = $("#bookingSuccess");
    if (success) success.classList.remove("is-visible");
    openModal("#bookingModal");
  }

  // Event delegation for data-open-booking buttons (works for dynamically rendered cards too)
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-booking]");
    if (trigger) {
      openBookingModal(trigger.dataset.openBooking);
    }
    if (e.target.closest("[data-close-modal]")) {
      closeAllOverlays();
    }
  });

  backdrop.addEventListener("click", closeAllOverlays);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllOverlays();
  });

  // ==========================================================================
  // 8. SHOPPING BAG DRAWER (Persisted in localStorage)
  // ==========================================================================
  let bag = [];
  try {
    bag = JSON.parse(localStorage.getItem("stylcetics_bag") || "[]");
  } catch {
    bag = [];
  }

  function saveBag() {
    try {
      localStorage.setItem("stylcetics_bag", JSON.stringify(bag));
    } catch {
      /* ignore storage restrictions */
    }
  }

  function updateBagUI() {
    const count = bag.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = bag.reduce((sum, item) => {
      const p = DATA.shop.find((s) => s.id === item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);

    $("#bagCount").textContent = String(count);
    $("#bagSubtotal").textContent = `$${subtotal.toLocaleString()}`;

    const body = $("#bagBody");
    if (bag.length === 0) {
      body.innerHTML = `
        <div class="bag-empty">
          <p style="font-family:var(--font-display);font-size:1.45rem;color:var(--ink);">Your bag is quietly empty.</p>
          <p>Explore curated vessels, styling guides, and tactile swatch decks.</p>
          <a href="#shop" class="btn btn--forest btn--sm" id="bagExploreBtn">Browse Collection</a>
        </div>`;
      const btn = $("#bagExploreBtn");
      if (btn) btn.addEventListener("click", closeAllOverlays);
      return;
    }

    body.innerHTML = bag
      .map((entry) => {
        const p = DATA.shop.find((s) => s.id === entry.id);
        if (!p) return "";
        return `
        <div class="bag-item">
          <img src="${p.image}" alt="${p.name}">
          <div>
            <div class="bag-item-title">${p.name}</div>
            <div class="bag-item-price">$${(p.price * entry.qty).toLocaleString()}</div>
            <div class="qty-controls">
              <button class="qty-btn" data-qty-id="${p.id}" data-qty-delta="-1" aria-label="Decrease quantity">&minus;</button>
              <span style="min-width:20px;text-align:center;font-size:0.86rem;">${entry.qty}</span>
              <button class="qty-btn" data-qty-id="${p.id}" data-qty-delta="1" aria-label="Increase quantity">+</button>
              <button class="qty-remove" data-remove-id="${p.id}">Remove</button>
            </div>
          </div>
        </div>`;
      })
      .join("");

    $$("[data-qty-id]", body).forEach((btn) => {
      btn.addEventListener("click", () => {
        changeQty(btn.dataset.qtyId, parseInt(btn.dataset.qtyDelta, 10));
      });
    });
    $$("[data-remove-id]", body).forEach((btn) => {
      btn.addEventListener("click", () => {
        bag = bag.filter((x) => x.id !== btn.dataset.removeId);
        saveBag();
        updateBagUI();
      });
    });
  }

  function addToBag(id) {
    const product = DATA.shop.find((p) => p.id === id);
    if (!product) return;
    const existing = bag.find((item) => item.id === id);
    if (existing) existing.qty += 1;
    else bag.push({ id, qty: 1 });
    saveBag();
    updateBagUI();
    showToast(`Added "${product.name}" to bag`);
  }

  function changeQty(id, delta) {
    const entry = bag.find((item) => item.id === id);
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) bag = bag.filter((item) => item.id !== id);
    saveBag();
    updateBagUI();
  }

  function openBag() {
    closeAllOverlays();
    updateBagUI();
    backdrop.classList.add("is-open");
    bagDrawer.classList.add("is-open");
    bagDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  $("#openBagBtn").addEventListener("click", openBag);
  $("#closeBagBtn").addEventListener("click", closeAllOverlays);
  $("#checkoutBtn").addEventListener("click", () => {
    if (bag.length === 0) {
      showToast("Add a piece before checking out");
      return;
    }
    showToast("Demo checkout ready — thank you for exploring Stylcetics!");
  });

  // ==========================================================================
  // 9. FORMS & MOBILE NAV
  // ==========================================================================
  $("#contactForm").addEventListener("submit", (e) => {
    e.preventDefault();
    $("#contactSuccess").classList.add("is-visible");
    e.target.reset();
    showToast("Inquiry sent to Stylcetics");
  });

  $("#bookingForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const service = $("#bkService").value;
    const name = $("#bkName").value;
    const date = $("#bkDate").value;
    const box = $("#bookingSuccess");
    box.textContent = `Thank you, ${name}. Your ${service} request for ${date} has been noted (demo mode). Check your email for next steps and intake guide.`;
    box.classList.add("is-visible");
    showToast("Consultation request received");
  });

  $("#newsletterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    e.target.reset();
    showToast("Welcome to the Stylcetics Journal");
  });

  // Set default booking date to tomorrow
  const dateInput = $("#bkDate");
  if (dateInput) {
    const tmr = new Date(Date.now() + 86400000 * 2);
    dateInput.value = tmr.toISOString().split("T")[0];
  }

  // Mobile Menu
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

  // ==========================================================================
  // 10. INITIALIZE
  // ==========================================================================
  renderPalette();
  renderPortfolio("All");
  renderConsultations();
  renderShop("All");
  setupFilterBar("#portfolioFilters", renderPortfolio);
  setupFilterBar("#shopFilters", renderShop);
  updateBagUI();
  initReveals();
  sizeCanvas();
  preloadFrames();
  updateScrollTargets();
  requestAnimationFrame(animationTick);
})();
