// Controls the one-session seal intro, navbar behavior, and reduced-motion-aware CTA magnetism.

const INTRO_STORAGE_KEY = "manaahvanam-seal-intro-seen";
let sealIntroCleanup = null;
let scrollRevealObserver = null;

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function revealHero() {
  const hero = document.querySelector("#hero");

  if (hero) {
    hero.classList.add("is-revealed");
  }
}

function hasSeenIntro() {
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "true";
  } catch (error) {
    console.warn("ManaAhvanam: session storage is unavailable; the seal intro will not be remembered.", error);
    return false;
  }
}

function rememberIntro() {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "true");
  } catch (error) {
    console.warn("ManaAhvanam: unable to remember that the seal intro was dismissed.", error);
  }
}

function initSealIntro(forceReplay = false) {
  const intro = document.querySelector("[data-seal-intro]");
  const openButton = intro?.querySelector("[data-seal-open]");
  const skipButton = intro?.querySelector("[data-seal-skip]");
  const hero = document.querySelector("#hero");

  sealIntroCleanup?.();

  if (!intro || !openButton || !skipButton || !hero) {
    revealHero();
    return;
  }

  if ((!forceReplay && hasSeenIntro()) || prefersReducedMotion()) {
    intro.setAttribute("aria-hidden", "true");
    intro.classList.remove("is-active");
    revealHero();
    return;
  }

  let dismissed = false;
  let openTimer = 0;
  let closeTimer = 0;

  const cleanup = () => {
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    openButton.removeEventListener("click", onOpen);
    skipButton.removeEventListener("click", onSkip);
    intro.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("pagehide", cleanup);
  };

  const finish = (skipAnimation = false) => {
    if (dismissed) {
      return;
    }

    dismissed = true;
    window.clearTimeout(openTimer);
    rememberIntro();

    if (skipAnimation) {
      intro.classList.add("is-skipped");
      intro.classList.remove("is-active", "is-opening");
      intro.setAttribute("aria-hidden", "true");
      document.body.classList.remove("intro-is-open");
      cleanup();
      revealHero();
      hero.focus({ preventScroll: true });
      return;
    }

    intro.classList.add("is-opening");
    window.setTimeout(revealHero, 360);
    closeTimer = window.setTimeout(() => {
      intro.classList.remove("is-active", "is-opening");
      intro.setAttribute("aria-hidden", "true");
      document.body.classList.remove("intro-is-open");
      cleanup();
      hero.focus({ preventScroll: true });
    }, 1120);
  };

  const onOpen = () => finish();
  const onSkip = () => finish(true);
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finish(true);
      return;
    }

    if (event.key === "Tab") {
      const focusTargets = [openButton, skipButton];
      const first = focusTargets[0];
      const last = focusTargets[focusTargets.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  intro.classList.remove("is-skipped");
  intro.classList.add("is-active");
  intro.setAttribute("aria-hidden", "false");
  document.body.classList.add("intro-is-open");
  openButton.focus({ preventScroll: true });

  sealIntroCleanup = cleanup;
  openButton.addEventListener("click", onOpen);
  skipButton.addEventListener("click", onSkip);
  intro.addEventListener("keydown", onKeyDown);

  openTimer = window.setTimeout(() => finish(), 1400);
  window.addEventListener("pagehide", cleanup, { once: true });
}

/**
 * Reveals marked elements once as they enter the viewport.
 * Falls back to immediate visibility where IntersectionObserver is unavailable.
 */
export function initScrollReveals() {
  scrollRevealObserver?.disconnect();
  const elements = document.querySelectorAll("[data-reveal]:not(.is-visible)");

  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  scrollRevealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    rootMargin: "0px 0px -8% 0px",
    threshold: 0.12
  });

  elements.forEach((element) => scrollRevealObserver.observe(element));
}

/** Replays the wax-seal intro when a future footer control requests it. */
export function replaySealIntro() {
  if (sealIntroCleanup) {
    sealIntroCleanup();
    sealIntroCleanup = null;
  }

  initSealIntro(true);
}

/** Morphs the page canvas while the dark portfolio section occupies the viewport. */
export function initCanvasMorph() {
  const sections = document.querySelectorAll('[data-canvas="dark"]');

  if (sections.length === 0 || !("IntersectionObserver" in window)) {
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      document.body.classList.toggle("canvas-dark", entry.isIntersecting);
    });
  }, {
    rootMargin: "-22% 0px -28% 0px",
    threshold: 0.12
  });

  sections.forEach((section) => observer.observe(section));
}

/** Tracks a subtle pointer spotlight on the portfolio for fine-pointer desktop users. */
export function initDiyaSpotlight() {
  const portfolio = document.querySelector("#portfolio");
  const supportsFinePointer = window.matchMedia("(pointer: fine) and (hover: hover)").matches;

  if (!portfolio || !supportsFinePointer || prefersReducedMotion()) {
    return;
  }

  let animationFrame = 0;
  let pointerPosition = null;

  const updatePosition = () => {
    animationFrame = 0;
    if (!pointerPosition) {
      return;
    }

    const bounds = portfolio.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((pointerPosition.clientX - bounds.left) / bounds.width) * 100));
    const y = Math.max(0, Math.min(100, ((pointerPosition.clientY - bounds.top) / bounds.height) * 100));
    portfolio.style.setProperty("--diya-x", `${x}%`);
    portfolio.style.setProperty("--diya-y", `${y}%`);
  };

  portfolio.addEventListener("pointermove", (event) => {
    pointerPosition = event;
    if (!animationFrame) {
      animationFrame = window.requestAnimationFrame(updatePosition);
    }
  }, { passive: true });

  portfolio.addEventListener("pointerleave", () => {
    pointerPosition = null;
    portfolio.style.setProperty("--diya-x", "50%");
    portfolio.style.setProperty("--diya-y", "45%");
  });
}

function initNavbar() {
  const header = document.querySelector("#site-header");
  const toggle = header?.querySelector("[data-menu-toggle]");
  const drawer = header?.querySelector("#mobile-navigation");

  if (!header || !toggle || !drawer) {
    return;
  }

  const closeMenu = (restoreFocus = false) => {
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation menu");
    drawer.hidden = true;
    header.classList.remove("is-menu-open");

    if (restoreFocus) {
      toggle.focus();
    }
  };

  toggle.addEventListener("click", () => {
    const shouldOpen = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(shouldOpen));
    toggle.setAttribute("aria-label", shouldOpen ? "Close navigation menu" : "Open navigation menu");
    drawer.hidden = !shouldOpen;
    header.classList.toggle("is-menu-open", shouldOpen);
  });

  drawer.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      closeMenu();
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (!header.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawer.hidden) {
      event.preventDefault();
      closeMenu(true);
    }
  });

  window.matchMedia("(min-width: 48rem)").addEventListener?.("change", (event) => {
    if (event.matches) {
      closeMenu();
    }
  });

  const updateScrollState = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  window.addEventListener("scroll", updateScrollState, { passive: true });
  updateScrollState();
}

function initMagneticButtons() {
  if (prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    return;
  }

  document.querySelectorAll("[data-magnetic]").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const bounds = button.getBoundingClientRect();
      const offsetX = (event.clientX - bounds.left - bounds.width / 2) * 0.08;
      const offsetY = (event.clientY - bounds.top - bounds.height / 2) * 0.1;
      button.style.setProperty("--magnetic-x", `${Math.max(-5, Math.min(5, offsetX))}px`);
      button.style.setProperty("--magnetic-y", `${Math.max(-5, Math.min(5, offsetY))}px`);
    });

    button.addEventListener("pointerleave", () => {
      button.style.removeProperty("--magnetic-x");
      button.style.removeProperty("--magnetic-y");
    });
  });
}

export function initMotion() {
  initNavbar();
  initMagneticButtons();
  initSealIntro();
}
