---
layout: default
title: Accessibility
description: How ox.ca targets WCAG 2.2 AA, including keyboard support, dark mode, reduced motion, known limitations, and how to report a barrier.
permalink: /accessibility/
sitemap: true
last_modified_at: 2026-12-08
---

# Accessibility

## Our commitment

Accessibility is a subset of quality. This site targets [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/) and we track issues publicly to stay accountable.

## Features

- **Skip navigation** — a skip link is the first focusable item on every page.
- **Light/dark mode** — inherits your operating system preference and lets you override it with the toggle in the header. Your choice is saved across visits.
- **Keyboard navigation** — all interactive elements are reachable by keyboard; focus indicators meet 3:1 contrast in both colour modes.
- **Forced-colours (high contrast)** — the theme toggle keeps a visible border and label in forced-colours mode.
- **Reduced motion** — theme transitions are disabled when `prefers-reduced-motion: reduce` is active.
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
    <tr><th scope="row">ARIA live regions</th><td>Not used on this page</td></tr>
    <tr><th scope="row">PDF documents</th><td>One FWD50 handout PDF is hosted; an HTML one-page version is available</td></tr>
    <tr><th scope="row">Presentation decks</th><td>Slide decks have their own accessibility notes; they are not covered by this statement</td></tr>
  </tbody>
</table>

## Automated testing

This site is checked on every push with:

- [pa11y-ci](https://github.com/pa11y/pa11y-ci) — automated WCAG 2.1 AA checks, with WCAG 2.2 AA as the manual target
- [html-validate](https://html-validate.org/) — structural HTML validation
- [Lychee](https://github.com/lycheeverse/lychee) — broken link detection
- [cspell](https://cspell.org/) — spelling
- [SEO/AEO checks](https://github.com/mgifford/ox.ca/blob/main/scripts/check-seo.mjs) — titles, descriptions, canonicals, JSON-LD, and sitemap scope

## Reporting an issue

If you find an accessibility barrier, please [open an issue on GitHub](https://github.com/mgifford/ox.ca/issues) or [contact me directly](/). I aim to respond within five business days.

## Standards and references

- [WCAG 2.2 Understanding 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [WCAG 2.2 Understanding 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [CSS `prefers-color-scheme` media query](https://www.w3.org/TR/mediaqueries-5/#prefers-color-scheme)
- [Light/Dark Mode Accessibility Best Practices](https://github.com/mgifford/ACCESSIBILITY.md/blob/main/examples/LIGHT_DARK_MODE_ACCESSIBILITY_BEST_PRACTICES.md)

Last updated: 2026-12-08
