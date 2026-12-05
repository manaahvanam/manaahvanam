// Creates safe Instagram Direct Message URLs from configured contact details.

const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);
const HANDLE_PATTERN = /^[A-Za-z0-9._]{1,30}$/;

/**
 * Normalizes an Instagram handle or Instagram profile URL to a username.
 * @param {string|null|undefined} handle
 * @returns {string} A validated handle, or an empty string for invalid input.
 */
export function normalizeInstagramHandle(handle) {
  if (typeof handle !== "string") {
    return "";
  }

  let value = handle.trim();
  if (!value) {
    return "";
  }

  if (value.startsWith("@")) {
    value = value.replace(/^@+/, "");
  } else if (/^(?:https?:\/\/|(?:www\.)?instagram\.com(?:\/|$))/i.test(value)) {
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    } catch {
      return "";
    }

    if (url.protocol !== "https:" || !INSTAGRAM_HOSTS.has(url.hostname.toLowerCase())) {
      return "";
    }

    value = url.pathname.split("/").filter(Boolean)[0] || "";
  }

  return HANDLE_PATTERN.test(value) ? value : "";
}

/**
 * Builds an Instagram DM URL from the configured handle, falling back to its profile URL.
 * @param {Object|null|undefined} siteConfig
 * @returns {string} A safe Instagram DM URL, or an empty string when configuration is invalid.
 */
export function getInstagramDmUrl(siteConfig) {
  const contact = siteConfig?.contact ?? {};
  const configuredHandle = typeof contact.instagramHandle === "string"
    ? contact.instagramHandle.trim()
    : "";
  const handle = normalizeInstagramHandle(
    configuredHandle || contact.instagramUrl
  );

  return handle ? `https://ig.me/m/${encodeURIComponent(handle)}` : "";
}
