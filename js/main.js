// Loads homepage data, applies configured brand bindings, and marks future component mounts.

import { loadHomepageData } from "./services/dataService.js";
import { getGeneralInquiryUrl } from "./utils/whatsapp.js";
import { getInstagramDmUrl } from "./utils/instagram.js";
import { initHeroStage } from "./components/heroStage.js";
import {
  initCanvasMorph,
  initDiyaSpotlight,
  initMotion,
  initScrollReveals,
  replaySealIntro
} from "./components/motion.js";
import { initPortfolio } from "./components/portfolio.js";
import { initPricing } from "./components/pricing.js";

function populateContactBindings(siteConfig) {
  const contact = siteConfig?.contact ?? {};
  const instagramLink = document.querySelector('[data-contact="instagram"]');
  const instagramUrl = typeof contact.instagramUrl === "string" ? contact.instagramUrl.trim() : "";
  const instagramHandle = typeof contact.instagramHandle === "string" ? contact.instagramHandle.trim() : "";

  if (instagramLink && instagramUrl) {
    try {
      const url = new URL(instagramUrl, document.baseURI);
      if (url.protocol === "https:") {
        instagramLink.href = url.href;
        const handle = instagramLink.querySelector("[data-contact-handle]");
        if (handle) {
          handle.textContent = instagramHandle || "Visit our Instagram";
        }
        instagramLink.hidden = false;
      }
    } catch (error) {
      console.warn("ManaAhvanam: ignoring an invalid Instagram URL in site configuration.", error);
    }
  }

  const emailLink = document.querySelector('[data-contact="email"]');
  const email = typeof contact.email === "string" ? contact.email.trim() : "";
  if (emailLink && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailLink.href = `mailto:${email}`;
    const emailText = emailLink.querySelector("[data-contact-email]");
    if (emailText) {
      emailText.textContent = email;
    }
    emailLink.hidden = false;
  }
}

function bindInstagramDmLinks(siteConfig) {
  const url = getInstagramDmUrl(siteConfig);

  document.querySelectorAll('[data-instagram="dm"]').forEach((element) => {
    if (url) {
      element.setAttribute("href", url);
      element.removeAttribute("aria-disabled");
    } else {
      element.removeAttribute("href");
      element.setAttribute("aria-disabled", "true");
    }
  });
}

function bindSealReplay() {
  const button = document.getElementById("replay-seal-btn");

  if (!button) {
    return;
  }

  button.addEventListener("click", () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });

    if (reducedMotion) {
      replaySealIntro();
      return;
    }

    let completed = false;
    let timeout = 0;
    const finishReplay = () => {
      if (completed) {
        return;
      }
      completed = true;
      window.clearTimeout(timeout);
      document.removeEventListener("scrollend", finishReplay);
      replaySealIntro();
    };

    document.addEventListener("scrollend", finishReplay, { once: true });
    timeout = window.setTimeout(finishReplay, 900);
  });
}

function renderLanguagePills(targetId, languages) {
  const list = document.getElementById(targetId);

  if (!list) {
    return;
  }

  const items = Array.isArray(languages) ? languages : [];
  const fragment = document.createDocumentFragment();

  items.forEach((language) => {
    if (typeof language !== "string" || !language.trim()) {
      return;
    }

    const item = document.createElement("li");
    item.className = "language-pill";
    item.textContent = language;

    if (/[\u0C00-\u0C7F]/u.test(language)) {
      item.lang = "te";
    }

    fragment.append(item);
  });

  list.replaceChildren(fragment);
}

async function initializeHomepage() {
  initMotion();
  initScrollReveals();
  initCanvasMorph();
  initDiyaSpotlight();
  const footerYear = document.getElementById("footer-year");
  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }
  bindSealReplay();
  const { siteConfig, invites, pricing, errors } = await loadHomepageData();
  bindInstagramDmLinks(siteConfig);

  for (const [dataName, error] of Object.entries(errors)) {
    if (error) {
      console.warn(`ManaAhvanam: ${dataName} data could not be loaded. Related content may be unavailable.`, error);
    }
  }

  if (!siteConfig) {
    initHeroStage(null);
    initPortfolio({ invitesData: invites, siteConfig: null });
    initPricing({ pricingData: pricing, siteConfig: null });
    initScrollReveals();
    return;
  }

  const brand = siteConfig.brand ?? {};
  const languages = siteConfig.languages ?? {};
  renderLanguagePills("languages-core", languages.core);
  renderLanguagePills("languages-request", languages.onRequest);
  populateContactBindings(siteConfig);
  const pageTitle = brand.name && brand.tagline
    ? `${brand.name} — ${brand.tagline}`
    : null;

  if (pageTitle) {
    document.querySelectorAll("[data-brand-title]").forEach((element) => {
      element.textContent = pageTitle;
    });

    document.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]').forEach((element) => {
      element.setAttribute("content", pageTitle);
    });
  }

  if (brand.description) {
    document.querySelectorAll("[data-brand-description], [data-og-description], [data-twitter-description]").forEach((element) => {
      element.setAttribute("content", brand.description);
    });
  }

  const textBindings = [
    ["[data-brand-name]", brand.name],
    ["[data-brand-subname]", brand.subName],
    ["[data-brand-tagline]", brand.tagline]
  ];

  for (const [selector, value] of textBindings) {
    if (value) {
      document.querySelectorAll(selector).forEach((element) => {
        element.textContent = value;
      });
    }
  }

  const brandRegion = document.querySelector("[data-brand-region]");
  if (brandRegion) {
    brandRegion.textContent = brand.region || "";
  }

  if (brand.logoPath) {
    document.querySelectorAll("[data-brand-logo]").forEach((element) => {
      const medallion = element.closest(".brand-medallion");
      const fallback = medallion?.querySelector(".brand-medallion__fallback");
      const showFallback = () => {
        if (fallback) {
          fallback.textContent = brand.name
            ? brand.name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join("").toUpperCase()
            : "";
          medallion.classList.add("is-logo-fallback");
        }
      };

      element.addEventListener("error", showFallback, { once: true });
      element.setAttribute("src", `./${brand.logoPath.replace(/^\.?\//, "")}`);
      element.setAttribute("alt", "");

      if (element.complete && element.naturalWidth === 0) {
        showFallback();
      }
    });
  }

  const contact = siteConfig.contact ?? {};
  const whatsappDigits = String(contact.whatsappNumber ?? "").replace(/\D/g, "");
  const whatsappConfig = whatsappDigits.length >= 7 && whatsappDigits.length <= 15
    ? siteConfig
    : { ...siteConfig, contact: { ...contact, whatsappNumber: "" } };

  document.querySelectorAll('[data-whatsapp="general"]').forEach((element) => {
    element.setAttribute("href", getGeneralInquiryUrl(whatsappConfig));
  });

  initHeroStage(siteConfig);
  initPortfolio({ invitesData: invites, siteConfig: whatsappConfig });
  initPricing({ pricingData: pricing, siteConfig: whatsappConfig });
  initScrollReveals();
}

document.addEventListener("DOMContentLoaded", initializeHomepage, { once: true });
