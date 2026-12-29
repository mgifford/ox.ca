---
layout: default
title: Accessibility
description: How ox.ca targets WCAG 2.2 AA, including keyboard support, display preferences, reduced motion, known limitations, and how to report a barrier.
permalink: /accessibility/
sitemap: true
last_modified_at: 2026-12-29
---

# Accessibility

## Our commitment

Accessibility is a subset of quality. This site targets [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/) and we track issues publicly to stay accountable.

## Features

- **Skip navigation** — a skip link is the first focusable item on every page.
- **Display preferences** — choose System, Light, or Dark from the "Display preferences" control in the header. The site follows your operating system colour scheme by default; your choice is saved in this browser on this device and can be reset at any time.
- **Keyboard navigation** — all interactive elements are reachable by keyboard; focus indicators use an outline of at least 3px with at least 3:1 contrast against the page in both colour modes and remain visible in forced-colours mode.
- **Forced-colours mode** — system colours are respected, the Display preferences control keeps a visible boundary, and focus outlines remain visible.
- **Reduced motion** — transitions are disabled when `prefers-reduced-motion: reduce` is active.
- **Contrast preferences** — when your system requests more contrast, muted text, borders, and focus outlines are strengthened.
- **Text resizing** — body text respects your browser's default font size; the layout reflows at 320 CSS pixels and tolerates the WCAG text-spacing overrides.
- **Semantic HTML** — one `<h1>` on core pages, headings nested in order, `<main>` landmark present. Slide decks use one `<h1>` per slide as a presentation format.
- **Images** — every content image has descriptive `alt` text and explicit dimensions.
- **Link text** — links describe their destination rather than using generic phrases.
- **No trackers or third-party embeds** — the site loads no analytics, advertising, or social embeds.

## Known limitations

<table>
  <caption>Areas and current status</caption>
  <thead>
    <tr><th scope="col">Area</th><th scope="col">Status</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">ARIA live regions</th><td>One status message announces preference save and reset results; no other live regions are used</td></tr>
    <tr><th scope="row">Preference storage</th><td>Saved in this browser on this device. The Display preferences control requires JavaScript; without it the site follows your system setting. If storage is unavailable, the choice applies to the current page</td></tr>
    <tr><th scope="row">PDF documents</th><td>One FWD50 handout PDF is hosted; an HTML one-page version is available</td></tr>
    <tr><th scope="row">Presentation decks</th><td>Slide decks have their own accessibility notes; they are not covered by this statement</td></tr>
  </tbody>
</table>

## Automated testing

This site is checked on every pull request, and on every push to the main branch, with:

- [axe-core](https://github.com/dequelabs/axe-core) — automated checks for WCAG 2.2 A and AA rules in light and dark mode, on the main pages and four presentation decks. New failures stop the check; automated rules cover only part of WCAG
- [html-validate](https://html-validate.org/) — structural HTML validation
- [Lychee](https://github.com/lycheeverse/lychee) — broken link detection
- [cspell](https://cspell.org/) — spelling
- [SEO/AEO checks](https://github.com/mgifford/ox.ca/blob/main/scripts/check-seo.mjs) — titles, descriptions, canonicals, JSON-LD, and sitemap scope

Focus visibility in light, dark, and forced-colours modes, colour contrast, reflow, text spacing, and preference behaviour when storage is unavailable are checked manually; automated tools cannot detect those failures.

### Where the axe-core check runs

- **Settings:** the "Site check" step in [`quality.yml`](https://github.com/mgifford/ox.ca/blob/main/.github/workflows/quality.yml) lists the pages it tests
- **Code:** a [shared action in tune-my-repos](https://github.com/mgifford/tune-my-repos/tree/main/.github/actions/site-check), used at a fixed commit
- **Results:** open a pull request on GitHub, go to its Checks tab, select the "quality" job and read the summary
- **Other projects:** the [tune-my-repos accessibility page](https://github.com/mgifford/tune-my-repos/blob/main/ACCESSIBILITY.md) lists my other repositories that use the same check

## Reporting an issue

If you find an accessibility barrier, please [open an issue on GitHub](https://github.com/mgifford/ox.ca/issues) or [contact me directly](/). I aim to respond within five business days.

## Standards and references

- [WCAG 2.2 Understanding 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [WCAG 2.2 Understanding 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [CSS `prefers-color-scheme` media query](https://www.w3.org/TR/mediaqueries-5/#prefers-color-scheme)
- [CSS `prefers-contrast` media query](https://www.w3.org/TR/mediaqueries-5/#prefers-contrast)
- [Light/Dark Mode Accessibility Best Practices](https://github.com/mgifford/ACCESSIBILITY.md/blob/main/examples/LIGHT_DARK_MODE_ACCESSIBILITY_BEST_PRACTICES.md)
- [Color Contrast Accessibility Best Practices](https://github.com/mgifford/ACCESSIBILITY.md/blob/main/examples/COLOR_CONTRAST_ACCESSIBILITY_BEST_PRACTICES.md)
- [User Personalization and Accessibility Best Practices](https://github.com/mgifford/ACCESSIBILITY.md/blob/main/examples/USER_PERSONALIZATION_ACCESSIBILITY_BEST_PRACTICES.md)

Last updated: 2026-12-29
