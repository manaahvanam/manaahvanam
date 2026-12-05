# ManaAhvanam (`manaahvanam.com`) — GitHub Copilot Instructions

## Project Overview
- **Brand:** ManaAhvanam DigitalInvites studio
- **Tagline:** "Timeless Traditions. Modern Invitations."
- **Purpose:** Public showcase and booking homepage for a digital invitations studio offering Interactive Web Invites (`manaahvanam.com/your-event`), WhatsApp-ready E-Cards & Posters, Animated Video Invites, and Complete Celebration Suites across Weddings, Gruhapravesham, Traditional Milestones, Baby Ceremonies, Birthdays, Love Proposals, Anniversaries, and Cultural Events.
- **Languages Supported:** English, Telugu, Bilingual (English + Telugu); Tamil, Kannada, and Hindi on request.
- **Hosting:** GitHub Pages with custom domain `manaahvanam.com`.

## Repository Safety Rules
- **Never modify, move, or delete** `CNAME` when it is present on the publishing branch.
- Individual digital invite projects (such as `sampleinvite`) live in separate GitHub repositories and are linked externally; they are not stored as folders inside this homepage repository.
- Implement **only** what is requested in the current prompt—do not scaffold unrequested files or future sections ahead of schedule.

## Tech Stack & Constraints
- Pure semantic **HTML5**, modular **CSS3** (custom properties, responsive grid/flexbox), and **vanilla ES6+ JavaScript modules**.
- **Zero build tools, bundlers, or heavy frontend frameworks** so pages load fast inside mobile WhatsApp in-app browsers.
- Use **relative paths** cleanly so the site works both locally (e.g., Live Server / `python -m http.server`) and on GitHub Pages.

## Decoupled Data Architecture (Strict)
- **Never hardcode** portfolio samples, pricing packages, or studio contact details in `index.html`.
- Store all dynamic data in JSON files under `data/`:
  - `data/siteConfig.json` — brand metadata, contact details (WhatsApp, Instagram, email), region, hero presets
  - `data/invites.json` — portfolio samples catalog (`id`, `title`, `occasion`, `format`, `language`, `liveUrl`, `thumbnail`, `previewTheme`, `featured`, `active`) and `itemsPerPage`. Every non-empty `liveUrl` must be a full `https://` URL (for example, `https://manaahvanam.com/sampleinvite`) so iframe previews and full-page links work on both localhost and production.
  - `data/pricing.json` — currency, global `showPrices` boolean toggle, and packages (`id`, `name`, `badge`, `pricePrefix`, `price`, `turnaround`, `features`, `featured`, `active`)
- Every UI component must fetch data **exclusively** through `js/services/dataService.js`. Keep this service behind clean async methods (`getSiteConfig()`, `getInvites()`, `getPricing()`) so the backing store can later migrate from static JSON to Supabase without editing any UI module.
- All WhatsApp CTAs must be built via `js/utils/whatsapp.js` so each button pre-fills context-aware messages (selected sample or pricing package).

## Directory Structure
```text
[manaahvanam.com/](https://manaahvanam.com/)
├── CNAME
├── index.html
├── assets/
│   └── images/
│       └── logo.jpg
├── data/
│   ├── siteConfig.json
│   ├── invites.json
│   └── pricing.json
├── css/
│   ├── tokens.css
│   ├── base.css
│   ├── components.css
│   └── animations.css
└── js/
    ├── main.js
    ├── services/
    │   └── dataService.js
    ├── components/
    │   ├── motion.js
    │   ├── heroStage.js
    │   ├── portfolio.js
    │   └── pricing.js
    └── utils/
        └── whatsapp.js

```

## Visual Design System ("The Royal Seal & Living Mandapam")

* **Color Tokens (`css/tokens.css`):**
* `--bg-ivory`: `#FDF9F2` (Primary light page canvas)
* `--surface-silk`: `#F4EBDD` (Soft Silk Cream — elevated cards & alternating surfaces)
* `--primary-maroon`: `#4A0A0A` (Deep Temple Maroon — headings, dark showcase stage, footer)
* `--maroon-deep`: `#2B0505` (Midnight Mahogany — deepest backdrop & footer base)
* `--accent-gold`: `#C6923A` (Antique Gold — primary CTAs, borders, active pills)
* `--accent-champagne`: `#E8C677` (Champagne Gold — metallic shimmer & dark-stage headings)
* `--text-espresso`: `#2C1A17` (Dark Espresso — primary body text on light backgrounds)
* `--text-muted`: `#6B534B` (Warm Umber — captions & secondary labels)


* **Typography:**
* Display / Headings: `Cormorant Garamond` (600, 700)
* UI / Body: `Plus Jakarta Sans` (400, 500, 600)
* Telugu Script: `Noto Serif Telugu` (loaded for bilingual badges and Telugu greetings)


* **Logo Rendering Rule:** Always render `assets/images/logo.jpg` inside a circular mask (`border-radius: 50%`, `object-fit: cover`, slightly scaled if needed to crop cleanly to the outer gold ring and hide square corners).
* **Signature Theme Mechanics:**
1. **Wax-Sealed Veil Intro:** Runs once per session (`sessionStorage`), auto-unseals after ~1.4s or on click/skip, with a footer trigger to replay.
2. **Interactive Hero Phone Stage:** Framed in a temple-arch silhouette with live occasion pills (Wedding, Gruhapravesham, Love Proposal, Birthday) updating preview theme, greeting, micro-animation, and countdown.
3. **Kinetic Occasion Marquee:** Dual-direction ribbon pausing on hover.
4. **Day-to-Dusk Portfolio Morph + Diya Spotlight:** Smooth canvas transition from Warm Ivory to Deep Temple Maroon on the portfolio section with a subtle cursor-following radial gold glow on desktop.
5. **Sculpted Arch Cards & Mobile Preview Modal:** Rounded temple-arch frames with graceful typographic fallback using `previewTheme` whenever `thumbnail` is empty.



## Coding, Performance & Accessibility Standards

* Add a concise top-of-file comment explaining each module's responsibility.
* Use clean ES module exports, descriptive camelCase names for JS, kebab-case for CSS classes, and semicolons consistently.
* Avoid `innerHTML` with unescaped external strings; prefer DOM node creation or safe text assignment (`textContent`) where rendering dynamic JSON values.
* **Mobile-first responsive layout** with minimum `44px x 44px` touch targets for all interactive controls.
* **GPU-only animations:** Animate `transform`, `opacity`, or CSS custom properties only; never animate layout properties (`top`, `left`, `width`, `height`).
* **Reduced Motion:** Wrap all continuous motion, parallax, marquee drift, particle effects, and veil animations in `@media (prefers-reduced-motion: reduce)` fallbacks (and JS `matchMedia` checks).
* Provide clean fallback UI states if any JSON fetch fails.


