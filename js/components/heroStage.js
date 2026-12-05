// Renders the data-driven hero tabs and keeps the invitation preview and countdown in sync.

const EFFECTS = new Set(["petals", "sparkles", "hearts", "confetti"]);
const COUNTDOWN_UNITS = [
  ["days", 86_400_000],
  ["hours", 3_600_000],
  ["minutes", 60_000],
  ["seconds", 1_000]
];

function setText(root, selector, value) {
  const element = root.querySelector(selector);

  if (element) {
    element.textContent = value ?? "";
  }
}

function renderHeadline(element, text) {
  if (!element) {
    return;
  }

  const lines = String(text ?? "").match(/[^.!?]+[.!?]?/g)?.map((line) => line.trim()).filter(Boolean) ?? [];
  element.replaceChildren();

  if (lines.length === 0) {
    return;
  }

  for (const line of lines) {
    const mask = document.createElement("span");
    const content = document.createElement("span");
    mask.className = "hero-title__line-mask";
    content.className = "hero-title__line";
    content.textContent = line;
    mask.append(content);
    element.append(mask);
  }
}

function renderParticles(layer, effect) {
  layer.replaceChildren();
  layer.dataset.effect = effect;

  for (let index = 0; index < 8; index += 1) {
    const particle = document.createElement("span");
    const position = 8 + ((index * 37) % 84);
    particle.className = "hero-effect-particle";
    particle.style.setProperty("--particle-x", `${position}%`);
    particle.style.setProperty("--particle-size", `${4 + (index % 3) * 2}px`);
    particle.style.setProperty("--particle-delay", `${-(index * 0.72)}s`);
    layer.append(particle);
  }
}

function updateCountdown(root, eventDate) {
  const targetTime = Date.parse(eventDate);

  if (!Number.isFinite(targetTime)) {
    root.querySelectorAll("[data-countdown]").forEach((element) => {
      element.textContent = "--";
    });
    return;
  }

  let remaining = Math.max(0, targetTime - Date.now());
  const values = {};

  for (const [unit, duration] of COUNTDOWN_UNITS) {
    values[unit] = Math.floor(remaining / duration);
    remaining %= duration;
  }

  root.querySelectorAll("[data-countdown]").forEach((element) => {
    const value = values[element.dataset.countdown];
    element.textContent = value === undefined ? "--" : String(value).padStart(2, "0");
  });
}

function renderPreset(root, preset, index, tabs) {
  setText(root, "[data-hero-badge-en]", preset.label);
  setText(root, "[data-hero-badge-te]", preset.teluguGreeting);
  setText(root, "[data-preview-badge]", preset.badge || preset.label);
  setText(root, "[data-preview-greeting]", preset.teluguGreeting);
  setText(root, "[data-preview-headline]", preset.headline);
  setText(root, "[data-preview-subline]", preset.subline);
  setText(root, "[data-preview-venue]", preset.venue);

  const screen = root.querySelector("[data-phone-screen]");
  const effectLayer = root.querySelector("[data-effect-layer]");
  const theme = preset.theme ?? {};
  const effect = EFFECTS.has(preset.effect) ? preset.effect : "sparkles";

  if (screen) {
    screen.style.setProperty("--phone-bg", theme.bg || "var(--bg-ivory)");
    screen.style.setProperty("--phone-surface", theme.surface || "var(--surface-silk)");
    screen.style.setProperty("--phone-accent", theme.accent || "var(--accent-gold)");
    screen.style.setProperty("--phone-text", theme.text || "var(--primary-maroon)");
    screen.dataset.effect = effect;
    screen.setAttribute("aria-labelledby", `hero-tab-${index + 1}`);
  }

  if (effectLayer) {
    renderParticles(effectLayer, effect);
  }

  tabs.querySelectorAll('[role="tab"]').forEach((tab, tabIndex) => {
    const isSelected = tabIndex === index;
    tab.setAttribute("aria-selected", String(isSelected));
    tab.setAttribute("tabindex", isSelected ? "0" : "-1");
  });

  updateCountdown(root, preset.eventDateISO);
  const status = root.querySelector("[data-hero-status]");

  if (status) {
    status.textContent = `${preset.label} invitation preview selected.`;
  }
}

function createTabs(tabList, presets, onSelect) {
  const tabs = presets.map((preset, index) => {
    const tab = document.createElement("button");
    tab.className = "hero-occasion-tab";
    tab.type = "button";
    tab.id = `hero-tab-${index + 1}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "hero-phone-preview");
    tab.setAttribute("aria-selected", "false");
    tab.setAttribute("tabindex", "-1");
    tab.textContent = preset.label;
    tab.addEventListener("click", () => onSelect(index));
    return tab;
  });

  tabs.forEach((tab) => tabList.append(tab));
  tabList.addEventListener("keydown", (event) => {
    const currentIndex = tabs.findIndex((tab) => tab === document.activeElement);
    let nextIndex = currentIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    tabs[nextIndex].focus();
    onSelect(nextIndex);
  });

  return tabs;
}

export function initHeroStage(siteConfig) {
  const root = document.querySelector("[data-hero-stage]");

  if (!root) {
    return;
  }

  const presets = Array.isArray(siteConfig?.heroPresets)
    ? siteConfig.heroPresets.filter((preset) => preset && preset.id && preset.label)
    : [];
  const tabList = root.querySelector("[data-hero-tabs]");
  const error = root.querySelector("[data-hero-error]");
  const title = root.querySelector(".hero-title");

  renderHeadline(title, siteConfig?.brand?.tagline || title?.textContent);

  if (!tabList || presets.length === 0) {
    if (error) {
      error.hidden = false;
      error.textContent = "The invitation preview is temporarily unavailable.";
    }
    return;
  }

  let activeIndex = 0;
  let countdownTimer = 0;
  const selectPreset = (index) => {
    activeIndex = index;
    renderPreset(root, presets[index], index, tabList);
    window.clearInterval(countdownTimer);
    updateCountdown(root, presets[index].eventDateISO);
    countdownTimer = window.setInterval(() => {
      updateCountdown(root, presets[activeIndex].eventDateISO);
    }, 1000);
  };

  createTabs(tabList, presets, selectPreset);
  selectPreset(0);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      updateCountdown(root, presets[activeIndex].eventDateISO);
    }
  });
}
