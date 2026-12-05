// Provides the site's JSON data through a cacheable, replaceable service boundary.

const DATA_PATHS = {
  siteConfig: "./data/siteConfig.json",
  invites: "./data/invites.json",
  pricing: "./data/pricing.json"
};

const requestCache = new Map();

async function fetchJson(path) {
  if (!requestCache.has(path)) {
    const request = fetch(path).then((response) => {
      if (!response.ok) {
        throw new Error(`Unable to load ${path}: HTTP ${response.status} ${response.statusText}`.trim());
      }

      return response.json();
    }).catch((error) => {
      if (error instanceof SyntaxError) {
        throw new Error(`Unable to parse JSON from ${path}: ${error.message}`);
      }

      throw error;
    });

    requestCache.set(path, request);
  }

  return requestCache.get(path);
}

/**
 * Loads site identity, contact, language, and hero preset data.
 * @returns {Promise<Object>} The site configuration JSON object.
 */
export async function getSiteConfig() {
  return fetchJson(DATA_PATHS.siteConfig);
}

/**
 * Loads the invite catalog, optionally including inactive entries.
 * @param {{ includeInactive?: boolean }} [options]
 * @returns {Promise<{ itemsPerPage: number, invites: Array<Object> }>} The page size and filtered invites.
 */
export async function getInvites({ includeInactive = false } = {}) {
  const data = await fetchJson(DATA_PATHS.invites);

  return {
    ...data,
    invites: includeInactive
      ? data.invites
      : data.invites.filter((invite) => invite.active)
  };
}

/**
 * Loads pricing settings and packages, optionally including inactive packages.
 * @param {{ includeInactive?: boolean }} [options]
 * @returns {Promise<{ currency: string, showPrices: boolean, quoteFallbackLabel: string, packages: Array<Object> }>}
 */
export async function getPricing({ includeInactive = false } = {}) {
  const data = await fetchJson(DATA_PATHS.pricing);

  return {
    ...data,
    packages: includeInactive
      ? data.packages
      : data.packages.filter((pkg) => pkg.active)
  };
}

/**
 * Loads all homepage data without allowing one failed file to reject the whole result.
 * @returns {Promise<{ siteConfig: Object|null, invites: Object|null, pricing: Object|null, errors: Object }>}
 * Each errors property is null on success or the corresponding Error on failure.
 */
export async function loadHomepageData() {
  const results = await Promise.allSettled([
    getSiteConfig(),
    getInvites(),
    getPricing()
  ]);
  const [siteConfigResult, invitesResult, pricingResult] = results;

  return {
    siteConfig: siteConfigResult.status === "fulfilled" ? siteConfigResult.value : null,
    invites: invitesResult.status === "fulfilled" ? invitesResult.value : null,
    pricing: pricingResult.status === "fulfilled" ? pricingResult.value : null,
    errors: {
      siteConfig: siteConfigResult.status === "rejected" ? siteConfigResult.reason : null,
      invites: invitesResult.status === "rejected" ? invitesResult.reason : null,
      pricing: pricingResult.status === "rejected" ? pricingResult.reason : null
    }
  };
}
