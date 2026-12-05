// Renders active pricing packages and routes package-specific inquiries through WhatsApp.

import { getGeneralInquiryUrl, getPackageInquiryUrl } from "../utils/whatsapp.js";

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text ?? "";
  return element;
}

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

function createFeature(feature) {
  const item = document.createElement("li");
  const checkmark = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  checkmark.setAttribute("viewBox", "0 0 20 20");
  checkmark.setAttribute("fill", "none");
  checkmark.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "m4 10 4 4 8-8");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("stroke-width", "1.8");
  checkmark.append(path);

  const text = document.createElement("span");
  text.textContent = feature;
  item.append(checkmark, text);
  return item;
}

function createPackageCard(pkg, pricingData, siteConfig, index) {
  const card = document.createElement("article");
  card.className = `pricing-card${pkg.featured === true ? " pricing-card--featured" : ""}`;
  card.dataset.reveal = "";
  card.style.setProperty("--reveal-delay", `${index * 100}ms`);

  if (typeof pkg.badge === "string" && pkg.badge.trim()) {
    const badge = createTextElement("p", "pricing-card__badge", pkg.badge);
    if (pkg.featured === true) {
      badge.classList.add("pricing-card__badge--featured");
    }
    card.append(badge);
  }

  card.append(
    createTextElement("h3", "pricing-card__name", pkg.name || "Celebration package")
  );

  const price = document.createElement("div");
  price.className = "pricing-card__price";

  if (pricingData.showPrices === true) {
    const amount = Number(pkg.price);

    if (Number.isFinite(amount)) {
      if (typeof pkg.pricePrefix === "string" && pkg.pricePrefix.trim()) {
        price.append(createTextElement("span", "pricing-card__prefix", pkg.pricePrefix));
      }
      price.append(createTextElement(
        "p",
        "pricing-card__amount",
        `${pricingData.currency || ""}${amount.toLocaleString("en-IN")}`
      ));
    } else {
      price.append(createTextElement(
        "p",
        "pricing-card__quote",
        pricingData.quoteFallbackLabel || "Request Custom Quote"
      ));
    }
  } else {
    price.append(createTextElement(
      "p",
      "pricing-card__quote",
      pricingData.quoteFallbackLabel || "Request Custom Quote"
    ));
  }

  card.append(price);

  if (typeof pkg.turnaround === "string" && pkg.turnaround.trim()) {
    card.append(createTextElement("p", "pricing-card__turnaround", `Ready in ${pkg.turnaround}`));
  }

  const features = Array.isArray(pkg.features)
    ? pkg.features.filter((feature) => typeof feature === "string" && feature.trim())
    : [];

  if (features.length > 0) {
    const list = document.createElement("ul");
    list.className = "pricing-card__features";
    list.setAttribute("aria-label", `${pkg.name || "Package"} features`);
    features.forEach((feature) => list.append(createFeature(feature)));
    card.append(list);
  }

  const action = createTextElement(
    "a",
    "button button--primary pricing-card__action",
    "Choose This Package"
  );
  action.href = getPackageInquiryUrl(usableContactConfig(siteConfig), pkg);
  action.rel = "noopener noreferrer";
  card.append(action);
  return card;
}

function renderFallback(status, siteConfig, message) {
  status.replaceChildren();
  const fallback = document.createElement("div");
  fallback.className = "pricing-status__fallback";
  fallback.append(
    createTextElement("p", "", message),
    createTextElement(
      "a",
      "button button--primary",
      "Ask for a Custom Quote"
    )
  );
  const link = fallback.lastElementChild;
  link.href = getGeneralInquiryUrl(usableContactConfig(siteConfig));
  link.rel = "noopener noreferrer";
  status.append(fallback);
}

/**
 * Renders active pricing packages with data-driven prices and contextual WhatsApp links.
 * @param {{ pricingData: { currency?: string, showPrices?: boolean, quoteFallbackLabel?: string, packages?: Array<Object> }|null, siteConfig: Object|null }} options
 */
export function initPricing({ pricingData, siteConfig } = {}) {
  const status = document.getElementById("pricing-status");
  const grid = document.getElementById("pricing-grid");

  if (!status || !grid) {
    return;
  }

  const packages = Array.isArray(pricingData?.packages)
    ? pricingData.packages.filter((pkg) => pkg && pkg.active !== false)
    : [];

  if (packages.length === 0) {
    grid.replaceChildren();
    renderFallback(
      status,
      siteConfig,
      "Our package details are being refreshed. Contact us and we’ll help tailor an invitation for your celebration."
    );
    return;
  }

  status.replaceChildren();
  grid.replaceChildren(...packages.map((pkg, index) => createPackageCard(
    pkg,
    pricingData,
    siteConfig,
    index
  )));
}
