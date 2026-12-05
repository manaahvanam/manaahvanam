// Renders the invite catalog, occasion filters, and accessible live/style preview dialog.

import { getGeneralInquiryUrl, getSampleInquiryUrl } from "../utils/whatsapp.js";

const DEFAULT_PAGE_SIZE = 6;

function usableContactConfig(siteConfig) {
  const contact = siteConfig?.contact ?? {};
  const digits = String(contact.whatsappNumber ?? "").replace(/\D/g, "");

  if (digits.length >= 7 && digits.length <= 15) {
    return siteConfig;
  }

  return {
    ...siteConfig,
    contact: { ...contact, whatsappNumber: "" }
  };
}

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text ?? "";
  return element;
}

function safeColor(value, fallback) {
  return typeof value === "string" && /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)
    ? value
    : fallback;
}

function safeAssetUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    const url = new URL(value, document.baseURI);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function createActionLink(text, href, className) {
  const link = createTextElement("a", `button ${className}`, text);
  link.href = href;
  link.rel = "noopener noreferrer";
  return link;
}

function createPreviewMockup(invite) {
  const theme = invite.previewTheme ?? {};
  const mockup = document.createElement("article");
  mockup.className = "preview-phone__screen preview-mockup";
  mockup.style.setProperty("--mockup-bg", safeColor(theme.bg, "#FDF9F2"));
  mockup.style.setProperty("--mockup-accent", safeColor(theme.accent, "#C6923A"));
  mockup.append(
    createTextElement("span", "preview-mockup__ornament", ""),
    createTextElement("p", "preview-mockup__motif", theme.motif || "A celebration framed in timeless detail"),
    createTextElement("h3", "", invite.title || "A celebration to remember"),
    createTextElement("p", "preview-mockup__subtitle", theme.subtitle || "A thoughtful invitation, designed around your day.")
  );

  const details = document.createElement("p");
  details.className = "preview-mockup__details";
  details.append(
    createTextElement("span", "", invite.format || "Digital Invitation"),
    createTextElement("span", "", invite.language || "Language on request")
  );
  mockup.append(details);
  return mockup;
}

function createCardPreview(invite) {
  const visual = document.createElement("div");
  visual.className = "portfolio-card__visual";
  const theme = invite.previewTheme ?? {};
  visual.style.setProperty("--card-bg", safeColor(theme.bg, "#FDF9F2"));
  visual.style.setProperty("--card-accent", safeColor(theme.accent, "#C6923A"));
  const thumbnailUrl = safeAssetUrl(invite.thumbnail);

  if (thumbnailUrl) {
    const image = document.createElement("img");
    image.className = "portfolio-card__thumbnail";
    image.src = thumbnailUrl;
    image.alt = invite.title ? `${invite.title} invitation preview` : "Invitation preview";
    image.loading = "lazy";
    image.decoding = "async";
    visual.append(image);
    return visual;
  }

  const preview = document.createElement("div");
  preview.className = "portfolio-card__preview";
  preview.append(
    createTextElement("span", "portfolio-card__ornament", ""),
    createTextElement("p", "portfolio-card__motif", theme.motif || "A celebration framed in timeless detail"),
    createTextElement("p", "portfolio-card__subtitle", theme.subtitle || "A thoughtful invitation, designed around your day.")
  );
  visual.append(preview);
  return visual;
}

function createInviteCard(invite, siteConfig, openPreview) {
  const item = document.createElement("li");
  item.className = "portfolio-card-item";
  const card = document.createElement("article");
  card.className = "portfolio-card";
  const liveUrl = safeAssetUrl(invite.liveUrl);
  const title = invite.title || "Invitation sample";

  card.append(createCardPreview(invite));
  const details = document.createElement("div");
  details.className = "portfolio-card__details";
  details.append(
    createTextElement("h3", "portfolio-card__title", title),
    createTextElement("p", "portfolio-card__format", invite.format || "Digital Invitation"),
    createTextElement("span", "portfolio-card__language", invite.language || "Language on request")
  );

  const actions = document.createElement("div");
  actions.className = "portfolio-card__actions";
  const previewButton = createTextElement(
    "button",
    "button--secondary",
    liveUrl ? "Live Preview" : "Preview Style"
  );
  previewButton.type = "button";
  previewButton.addEventListener("click", () => openPreview(invite, liveUrl, previewButton));
  const sampleLink = createActionLink(
    liveUrl ? "Request Similar" : "Request Sample",
    getSampleInquiryUrl(usableContactConfig(siteConfig), invite),
    "button--primary"
  );
  actions.append(previewButton, sampleLink);
  details.append(actions);
  card.append(details);
  item.append(card);
  return item;
}

function showFallback(status, siteConfig, message) {
  status.replaceChildren();
  const fallback = document.createElement("div");
  fallback.className = "portfolio-status__fallback";
  fallback.append(
    createTextElement("p", "", message),
    createActionLink("Ask us about invitation styles", getGeneralInquiryUrl(usableContactConfig(siteConfig)), "button--primary")
  );
  status.append(fallback);
}

function initializeModal(siteConfig) {
  const modal = document.getElementById("preview-modal");
  const dialog = modal?.querySelector('[role="dialog"]');
  const stage = modal?.querySelector("[data-modal-stage]");
  const title = modal?.querySelector("#preview-modal-title");
  const meta = modal?.querySelector("#preview-modal-meta");
  const closeButton = modal?.querySelector("[data-modal-close]");
  const backdrop = modal?.querySelector("[data-modal-backdrop]");
  const openFullLink = modal?.querySelector("[data-modal-open-full]");
  const requestLink = modal?.querySelector("[data-modal-request]");

  if (!modal || !dialog || !stage || !title || !meta || !closeButton || !backdrop || !openFullLink || !requestLink) {
    return null;
  }

  let returnFocus = null;
  let iframe = null;

  const close = () => {
    if (modal.hidden) {
      return;
    }

    if (iframe) {
      iframe.src = "about:blank";
      iframe.removeAttribute("src");
      iframe = null;
    }

    stage.replaceChildren();
    modal.classList.remove("is-open");
    modal.hidden = true;
    document.body.classList.remove("preview-modal-open");
    openFullLink.hidden = true;
    openFullLink.removeAttribute("href");
    if (returnFocus?.isConnected) {
      returnFocus.focus();
    }
    returnFocus = null;
  };

  const getFocusable = () => [...dialog.querySelectorAll(
    'a[href]:not([hidden]), button:not([disabled]):not([hidden]), iframe'
  )].filter((element) => element.getClientRects().length > 0);

  modal.addEventListener("click", (event) => {
    if (event.target === backdrop || event.target === closeButton || closeButton.contains(event.target)) {
      close();
    }
  });

  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusable = getFocusable();
    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  closeButton.addEventListener("click", close);
  backdrop.addEventListener("click", close);

  const open = (invite, liveUrl, trigger) => {
    returnFocus = trigger;
    title.textContent = invite.title || "Invitation preview";
    meta.textContent = [invite.occasion, invite.language].filter(Boolean).join(" · ");
    requestLink.href = getSampleInquiryUrl(usableContactConfig(siteConfig), invite);
    openFullLink.hidden = !liveUrl;

    if (liveUrl) {
      openFullLink.href = liveUrl;
      openFullLink.target = "_blank";
      openFullLink.rel = "noopener noreferrer";
      const phone = document.createElement("div");
      phone.className = "preview-phone";
      const speaker = createTextElement("span", "preview-phone__speaker", "");
      speaker.setAttribute("aria-hidden", "true");
      const screen = document.createElement("div");
      screen.className = "preview-phone__screen";
      iframe = document.createElement("iframe");
      iframe.className = "preview-phone__frame";
      iframe.title = `${invite.title || "Invitation"} live preview`;
      iframe.loading = "eager";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      const shimmer = createTextElement("span", "preview-phone__loading", "");
      shimmer.setAttribute("aria-hidden", "true");
      iframe.addEventListener("load", () => shimmer.remove(), { once: true });
      iframe.src = liveUrl;
      screen.append(iframe, shimmer);
      phone.append(speaker, screen);
      stage.replaceChildren(phone);
    } else {
      openFullLink.removeAttribute("href");
      const phone = document.createElement("div");
      phone.className = "preview-phone";
      const speaker = createTextElement("span", "preview-phone__speaker", "");
      speaker.setAttribute("aria-hidden", "true");
      phone.append(speaker, createPreviewMockup(invite));
      stage.replaceChildren(phone);
    }

    modal.hidden = false;
    modal.classList.remove("is-open");
    document.body.classList.add("preview-modal-open");
    window.requestAnimationFrame(() => {
      modal.classList.add("is-open");
      closeButton.focus();
    });
  };

  return { open, close };
}

function renderFilters(filterList, invites, onFilter) {
  const filters = [
    { label: "Featured", type: "featured" },
    { label: "All", type: "all" }
  ];
  const occasions = [...new Set(
    invites.map((invite) => invite.occasion).filter((occasion) => typeof occasion === "string" && occasion.trim())
  )];
  occasions.forEach((occasion) => filters.push({ label: occasion, type: "occasion", value: occasion }));

  filterList.replaceChildren();
  const buttons = filters.map((filter, index) => {
    const button = createTextElement("button", "portfolio-filter", filter.label);
    button.type = "button";
    button.id = `portfolio-filter-${index + 1}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", "portfolio-grid");
    button.setAttribute("aria-selected", String(index === 0));
    button.setAttribute("tabindex", index === 0 ? "0" : "-1");
    button.dataset.filterType = filter.type;
    if (filter.value) {
      button.dataset.filterValue = filter.value;
    }
    button.addEventListener("click", () => onFilter(filter, index));
    filterList.append(button);
    return button;
  });

  filterList.addEventListener("keydown", (event) => {
    const currentIndex = buttons.indexOf(document.activeElement);
    let nextIndex = currentIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % buttons.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = buttons.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    buttons[nextIndex].focus();
    buttons[nextIndex].click();
  });

  return buttons;
}

/**
 * Renders the active invite catalog with filters, incremental paging, and modal previews.
 * @param {{ invitesData: { itemsPerPage?: number, invites?: Array<Object> }|null, siteConfig: Object|null }} options
 */
export function initPortfolio({ invitesData, siteConfig } = {}) {
  const filters = document.getElementById("portfolio-filters");
  const status = document.getElementById("portfolio-status");
  const grid = document.getElementById("portfolio-grid");
  const pagination = document.getElementById("portfolio-pagination");
  const showMore = pagination?.querySelector("[data-portfolio-more]");

  if (!filters || !status || !grid || !pagination || !showMore) {
    return;
  }

  const modal = initializeModal(siteConfig);
  const invites = Array.isArray(invitesData?.invites)
    ? invitesData.invites.filter((invite) => invite && invite.active !== false)
    : [];
  const pageSize = Number.isInteger(invitesData?.itemsPerPage) && invitesData.itemsPerPage > 0
    ? invitesData.itemsPerPage
    : DEFAULT_PAGE_SIZE;

  if (invites.length === 0) {
    filters.replaceChildren();
    grid.replaceChildren();
    showMore.hidden = true;
    showFallback(status, siteConfig, "Our sample gallery is being refreshed. Get in touch and we’ll help you find a style you love.");
    return;
  }

  status.replaceChildren();
  let selectedFilter = { type: "featured", label: "Featured" };
  let visibleCount = pageSize;
  const filterButtons = renderFilters(filters, invites, (filter) => {
    selectedFilter = filter;
    visibleCount = pageSize;
    renderCards();
  });

  function getFilteredInvites() {
    if (selectedFilter.type === "featured") {
      return invites.filter((invite) => invite.featured === true);
    }

    if (selectedFilter.type === "occasion") {
      return invites.filter((invite) => invite.occasion === selectedFilter.value);
    }

    return invites;
  }

  function renderCards() {
    const filteredInvites = getFilteredInvites();
    const visibleInvites = filteredInvites.slice(0, visibleCount);
    grid.replaceChildren(...visibleInvites.map((invite) => createInviteCard(
      invite,
      siteConfig,
      (selectedInvite, liveUrl, trigger) => {
        if (modal) {
          modal.open(selectedInvite, liveUrl, trigger);
        }
      }
    )));

    status.textContent = filteredInvites.length
      ? `Showing ${visibleInvites.length} of ${filteredInvites.length} invitation${filteredInvites.length === 1 ? "" : "s"}.`
      : "No featured invitations yet. Browse all samples to explore more styles.";
    showMore.hidden = visibleCount >= filteredInvites.length;

    filterButtons.forEach((button) => {
      const isSelected = button.dataset.filterType === selectedFilter.type
        && (selectedFilter.type !== "occasion" || button.dataset.filterValue === selectedFilter.value);
      button.setAttribute("aria-selected", String(isSelected));
      button.setAttribute("tabindex", isSelected ? "0" : "-1");
    });
  }
  showMore.addEventListener("click", () => {
    visibleCount += pageSize;
    renderCards();
  });
  renderCards();
}
