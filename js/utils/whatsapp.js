// Builds safe WhatsApp links with messages tailored to the selected service or sample.

const FALLBACK_MESSAGE = "Hello ManaAhvanam! I would love to know more about your digital invitations.";

/**
 * Removes formatting characters from a WhatsApp phone number.
 * @param {string|number|null|undefined} number
 * @returns {string} Digits only, or an empty string when no number is supplied.
 */
export function sanitizePhone(number) {
  return String(number ?? "").replace(/\D/g, "");
}

/**
 * Creates a WhatsApp click-to-chat URL, falling back to a numberless chat URL if needed.
 * @param {string|number|null|undefined} phoneNumber
 * @param {string} message
 * @returns {string} An encoded https://wa.me URL.
 */
export function buildWhatsAppUrl(phoneNumber, message) {
  const phone = sanitizePhone(phoneNumber);
  const safeMessage = typeof message === "string" && message.trim()
    ? message.trim()
    : FALLBACK_MESSAGE;
  const phonePath = phone ? `/${phone}` : "/";

  return `https://wa.me${phonePath}?text=${encodeURIComponent(safeMessage)}`;
}

function getContact(siteConfig) {
  return siteConfig?.contact ?? {};
}

/**
 * Creates a general inquiry link using the configured default message when available.
 * @param {Object} siteConfig
 * @returns {string} A WhatsApp inquiry URL.
 */
export function getGeneralInquiryUrl(siteConfig) {
  const contact = getContact(siteConfig);

  return buildWhatsAppUrl(
    contact.whatsappNumber,
    contact.defaultWhatsappMessage || FALLBACK_MESSAGE
  );
}

/**
 * Creates a sample request link that identifies the selected invite and occasion.
 * @param {Object} siteConfig
 * @param {{ title: string, occasion: string }} invite
 * @returns {string} A WhatsApp sample inquiry URL.
 */
export function getSampleInquiryUrl(siteConfig, invite) {
  const contact = getContact(siteConfig);
  const title = invite?.title || "a digital invitation sample";
  const occasion = invite?.occasion ? ` for ${invite.occasion}` : "";
  const message = `Hello ManaAhvanam! I would love to see a sample like "${title}"${occasion}. Could you share more details?`;

  return buildWhatsAppUrl(contact.whatsappNumber, message);
}

/**
 * Creates a pricing inquiry link that identifies the selected package.
 * @param {Object} siteConfig
 * @param {{ name: string }} pkg
 * @returns {string} A WhatsApp package inquiry URL.
 */
export function getPackageInquiryUrl(siteConfig, pkg) {
  const contact = getContact(siteConfig);
  const packageName = pkg?.name || "a celebration package";
  const message = `Hello ManaAhvanam! I am interested in the "${packageName}" package. Could you share more details and help me get started?`;

  return buildWhatsAppUrl(contact.whatsappNumber, message);
}
