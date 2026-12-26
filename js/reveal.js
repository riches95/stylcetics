// ============================================================================
// STYLCETICS — Premium editorial scroll-reveal
// ============================================================================

(function () {
  "use strict";

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const REVEAL_SELECTOR = ".reveal, .reveal-rise, .reveal-mask";
  const observed = new WeakSet();
  let observer = null;
  let scrollTick = 0;

  function clearFailsafe() {
    if (window.__stylceticsRevealFailsafe) {
      window.clearTimeout(window.__stylceticsRevealFailsafe);
      window.__stylceticsRevealFailsafe = null;
    }
  }

  function revealAll() {
    document.querySelectorAll(REVEAL_SELECTOR).forEach((el) => {
      el.classList.add("is-visible");
    });
    document.querySelectorAll(".section-stage").forEach((section) => {
      section.classList.add("is-staged");
    });
  }

  function isRevealTarget(el) {
    return el && el.nodeType === 1 && el.matches(REVEAL_SELECTOR);
  }

  function collectTargets(scope) {
    const rootNode = scope && scope.querySelectorAll ? scope : document;
    const nodes = [];
    if (scope && isRevealTarget(scope)) nodes.push(scope);
    rootNode.querySelectorAll(REVEAL_SELECTOR).forEach((el) => nodes.push(el));
    return nodes;
  }

  function assignStagger(scope) {
    const rootNode = scope && scope.querySelectorAll ? scope : document;
    const groups = [];
    if (scope && scope.matches && scope.matches(".reveal-stagger")) groups.push(scope);
    rootNode.querySelectorAll(".reveal-stagger").forEach((group) => groups.push(group));

    groups.forEach((group) => {
      const items = Array.from(group.children).filter((child) => {
        return child.matches(REVEAL_SELECTOR) || child.querySelector(REVEAL_SELECTOR);
      });
      items.forEach((item, index) => {
        const delay = Math.min(index * 78, 420);
        const targets = isRevealTarget(item) ? [item] : Array.from(item.querySelectorAll(REVEAL_SELECTOR));
        targets.forEach((target, inner) => {
          target.style.setProperty("--reveal-delay", `${delay + inner * 40}ms`);
        });
      });
    });

    rootNode.querySelectorAll(".section-heading-row").forEach((row) => {
      Array.from(row.querySelectorAll(".reveal-rise, .reveal")).forEach((el, index) => {
        if (!el.style.getPropertyValue("--reveal-delay")) {
          el.style.setProperty("--reveal-delay", `${index * 90}ms`);
        }
      });
    });
  }

  function markVisible(el) {
    if (!el || el.classList.contains("is-visible")) return;
    el.classList.add("is-visible");
    const stage = el.closest(".section-stage");
    if (stage) stage.classList.add("is-staged");
    if (observer) observer.unobserve(el);
  }

  function inViewport(el, slack) {
    if (!el || el.hidden) return false;
    if (el.closest("[hidden]")) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    const viewH = window.innerHeight || document.documentElement.clientHeight;
    const viewW = window.innerWidth || document.documentElement.clientWidth;
    const pad = typeof slack === "number" ? slack : 0;
    return rect.bottom > -pad && rect.top < viewH + pad && rect.right > 0 && rect.left < viewW;
  }

  function revealIfReached(el, slack) {
    if (!el || el.classList.contains("is-visible")) return;
    if (inViewport(el, slack)) markVisible(el);
  }

  function revealSection(section, immediate) {
    if (!section) return;
    section.classList.add("is-staged");
    collectTargets(section).forEach((el) => {
      if (immediate || inViewport(el, 80) || section.id === (location.hash || "").slice(1)) {
        markVisible(el);
      } else if (observer && !observed.has(el)) {
        observer.observe(el);
        observed.add(el);
      }
    });
  }

  function revealHashTarget() {
    const id = (location.hash || "").replace("#", "");
    if (!id) return;
    const section = document.getElementById(id);
    if (!section) return;
    revealSection(section, true);
    collectTargets(section).forEach(markVisible);
  }

  function observeTarget(el) {
    if (!el || el.classList.contains("is-visible") || observed.has(el)) return;
    if (prefersReducedMotion) {
      markVisible(el);
      return;
    }
    if (!observer) return;
    observer.observe(el);
    observed.add(el);
  }

  function refresh(scope, options) {
    const opts = options || {};
    assignStagger(scope || document);
    collectTargets(scope || document).forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      if (prefersReducedMotion) {
        markVisible(el);
        return;
      }
      if (opts.immediateIfVisible && (inViewport(el, 40) || inViewport(el.closest(".portfolio-card") || el, 40))) {
        markVisible(el);
        return;
      }
      if (inViewport(el, -24) && el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        markVisible(el);
        return;
      }
      observeTarget(el);
    });
  }

  function revealVisibleNow() {
    collectTargets(document).forEach((el) => revealIfReached(el, 12));
    const hashId = (location.hash || "").slice(1);
    if (hashId) {
      const section = document.getElementById(hashId);
      if (section && inViewport(section, 120)) {
        collectTargets(section).forEach((el) => {
          if (inViewport(el, 80)) markVisible(el);
        });
      }
    }
  }

  function onScroll() {
    if (scrollTick) return;
    scrollTick = window.requestAnimationFrame(() => {
      scrollTick = 0;
      revealVisibleNow();
    });
  }

  function bindHashAndNav() {
    document.addEventListener("click", (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const id = (link.getAttribute("href") || "").slice(1);
      if (!id) return;
      const section = document.getElementById(id);
      if (!section) return;
      window.setTimeout(() => {
        revealSection(section, true);
        collectTargets(section).forEach(markVisible);
        revealVisibleNow();
      }, 40);
      window.setTimeout(revealVisibleNow, 420);
    });

    window.addEventListener("hashchange", () => {
      revealHashTarget();
      revealVisibleNow();
    });

    document.addEventListener("focusin", (event) => {
      const hidden = event.target.closest(REVEAL_SELECTOR);
      if (hidden && !hidden.classList.contains("is-visible")) {
        markVisible(hidden);
      }
    });
  }

  function watchDynamicRegions() {
    const restyle = document.getElementById("restyle");
    if (restyle && "MutationObserver" in window) {
      const mo = new MutationObserver(() => {
        refresh(restyle, { immediateIfVisible: true });
      });
      mo.observe(restyle, { attributes: true, subtree: true, attributeFilter: ["hidden"] });
    }
  }

  function init() {
    clearFailsafe();

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      root.classList.remove("js-reveal");
      revealAll();
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            markVisible(entry.target);
          }
        });
      },
      { threshold: [0, 0.08, 0.16], rootMargin: "0px 0px -8% 0px" }
    );

    refresh(document);
    revealHashTarget();
    bindHashAndNav();
    watchDynamicRegions();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.setTimeout(revealVisibleNow, 120);
  }

  window.StylceticsReveal = {
    init,
    refresh,
    revealAll,
    revealSection,
    revealVisibleNow
  };

  // Defer scripts run before DOMContentLoaded; wait so app.js can render grids first.
  if (document.readyState === "complete") {
    init();
  } else {
    document.addEventListener("DOMContentLoaded", init);
  }
})();
