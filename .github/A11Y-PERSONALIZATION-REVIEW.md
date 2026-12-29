# ox.ca accessibility review: focus, contrast, and display preferences

Date: 2026-12-09
Scope: root site pages (`/`, `/accessibility/`, `/404.html`); presentation decks are out of scope.
Method: local Jekyll build, axe-core 4.11 with Playwright/Chrome, manual keyboard, forced-colours, contrast, reflow, text-spacing, storage-failure, and no-JavaScript checks.
Merged: [PR #62](https://github.com/mgifford/ox.ca/pull/62) at `31f12b1`.
Live check: 2026-12-09; `https://ox.ca/accessibility/` serves the Display preferences control and the new focus tokens.

## Summary

Automated scans were clean before the review, and the base page was already solid: one `h1`, a working skip link, underlined prose links, correct text contrast in both themes, reflow at 320 CSS pixels, and targeted reduced motion.

The failures were in the presentation and preference layer: the light focus ring was 1.39:1, forced-colours mode discarded the link focus indicator, and the theme toggle failed when storage was blocked or denied. There was no System state and no Reset, stored values were applied without validation, and the accessibility statement claimed 3:1 focus contrast in both themes.

PR #62 fixed those issues and updated the statement. The live site now follows the system theme by default, offers System, Light, and Dark with Reset, keeps a visible outline in forced-colours mode, and applies a stored choice before trying to persist it.

## Evidence

| Check | Before | After |
| :--- | ---: | ---: |
| Text link, light (`#2378B4` to `#1a5c85`) | 4.67:1 | 7.09:1 |
| Text link, dark | 11.45:1 | 11.45:1 |
| Visited link, light / dark | not defined | 9.89:1 / 10.96:1 |
| Focus ring, light (`#90EE90` to `#0b5d1e`) | 1.39:1 | 7.94:1 |
| Focus ring, dark (`#4caf50`) | 6.79:1 | 6.79:1 |
| Control border, light / dark | 1.58:1 / 1.94:1 | 4.47:1 / 5.47:1 |
| Link focus, forced colours | no indicator | 3px `Highlight` outline |
| Storage read blocked | toggle dead | choice applies for the page, status message |
| Storage write denied | click throws, no change | choice applies, status message |
| System / Reset | absent | present |
| JavaScript disabled | visible dead toggle, wrong label | panel hidden, site follows system |

axe-core reported zero violations on all three pages in light and dark, before and after. The failures above were invisible to it.

## What changed

- [Focus styles](../assets/css/style.scss) use a 3px outline with a 2px offset. The old `outline: none` plus `box-shadow` pattern is gone.
- [Display preferences](../_layouts/default.html) use a native `<details>` disclosure with a visible label, System/Light/Dark radios, Reset, and a `role="status"` message.
- [Preference logic](../assets/js/theme-toggle.js) uses the versioned `oxca.theme.v1` key, an allowlist, legacy-key migration, and `try/catch` on read, write, and clear. It applies the theme before persisting it.
- [Contrast tokens](../assets/css/style.scss) now include visited links, stronger borders, `color-scheme`, and `prefers-contrast` handling. Body text uses relative sizing.
- [Accessibility statement](../accessibility.md) now matches the implementation and documents storage scope and the no-JavaScript fallback.

## Lessons learned

### Automated checks do not see state or paint

axe and pa11y passed while the focus ring was 1.39:1, forced-colours focus was absent, and the preference control failed with storage disabled. Those are paint and state problems, not markup problems. Keep a manual pass for focus visibility, forced colours, storage failure, no-JavaScript, and the System/Reset path.

### Test focus the way users reach it

The first test script called `element.focus()` and reported `outline-style: none` for every element, apparently proving the new ring was broken. It was a test artifact: programmatic focus does not always match `:focus-visible`. Real Tab and Enter navigation showed the ring on every stop. Keyboard-only evidence must use the keyboard.

### Focus must be an outline

`box-shadow` is not painted in forced-colours mode. A `box-shadow`-only ring therefore disappears for Windows High Contrast users even when it passes in normal themes. Use an `outline` for the indicator and add a forced-colours rule that uses `Highlight`. Do not set `forced-color-adjust: none` to preserve author colours.

### Measure the rendered pair, not the token

The old pale-green ring looked visible in a screenshot. Measured against `#fdfdfd`, it was 1.39:1. Text links at 4.67:1 pass AA, but they sit at the edge of the threshold; the updated contrast guidance recommends 7:1 when revising a palette. Compute ratios from the rendered colours, including states.

### Storage is not a guarantee

`localStorage` can throw on read, on write, or on clear. The old code read it before attaching the click handler and wrote before applying the theme, so a failure produced a dead control. Apply the choice in memory first, persist in `try/catch` second, and tell the user when the choice could not be saved. Test blocked reads and blocked writes separately.

### One state, one resolver

Theme state previously lived in the boot script, the toggle script, the CSS media query, and `localStorage`. Four sources of truth produced wrong labels, no-op clicks, and a permanently saved override. Use one allowlisted key and treat `system` as a real state. Include System and Reset so the operating-system preference stays reachable.

### Native disclosure beats a custom widget

A `<details>`/`<summary>` disclosure provides keyboard operation, expanded state, and focus behaviour without custom JavaScript. Keep the native marker: `display: inline-block` removes it, so use `display: list-item` with `width: fit-content`. Hide the panel until JavaScript initialises it so no-JavaScript visitors do not get a control that cannot work.

### A settings group is not a form

Wrapping the radios in `<form>` without a submit button triggered html-validate's WCAG H32 rule. A `<div>` with `<fieldset>` and `<legend>` is sufficient for settings that apply immediately. Validate the built pages, not just source files; this error existed only in `_site`.

### Preference CSS has precedence and specificity

A bare `:focus-visible` rule inside `prefers-contrast: more` lost to the more specific `summary:focus-visible` rule outside the query, so the intended 4px outline never applied. Media queries do not raise specificity. Match the base selector or use the same selector list.

### Build output and production must be compared

The local build and the production CSS matched, which made local measurements trustworthy. Check that before relying on local-only numbers. The compiled CSS still contains a literal `@use "jekyll-theme-minimal" as *;` line, so the theme's own CSS is not applied; that is a separate build issue, not an accessibility fix.

### CI must be able to fail

pa11y-ci runs with `|| true`, so a green accessibility check currently proves only that the scan ran. The accessibility statement lists the tools accurately, but the gate is soft. Making the scan blocking, or adding axe-core with the theme state set explicitly, is the next step.

## Residual work

- [x] Make pa11y-ci blocking, or add axe-core to CI for `/`, `/accessibility/`, and `/404.html` in light and dark. Done 2026-12-29: axe-core replaced pa11y-ci and blocks on new failures.
- [ ] Test in Firefox and Safari, with a dark forced-colours palette, and with real screen readers. Chromium emulation is not native OS testing.
- [ ] Give the presentation decks their own review; they have separate accessibility notes and are excluded from this statement.
- [ ] Decide whether to update the `theme-color` meta tag when a visitor overrides the system theme. This affects browser chrome only.
- [ ] Keep the `gh-cache` branch. The accessibility-scanner workflow uses `ox.ca-cache_key.txt` there to avoid duplicate issues.
- [ ] Consider a small Playwright regression test for the preference state machine (System, Reset, blocked storage, legacy key). The current evidence is manual.

## References

- [PR #62](https://github.com/mgifford/ox.ca/pull/62)
- [User Personalization and Accessibility Best Practices](https://mgifford.github.io/ACCESSIBILITY.md/examples/USER_PERSONALIZATION_ACCESSIBILITY_BEST_PRACTICES.html)
- [Color Contrast Accessibility Best Practices](https://mgifford.github.io/ACCESSIBILITY.md/examples/COLOR_CONTRAST_ACCESSIBILITY_BEST_PRACTICES.html)
- [WCAG 2.2 Understanding 2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- [WCAG 2.2 Understanding 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [WCAG 2.2 Understanding 1.4.12 Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html)
