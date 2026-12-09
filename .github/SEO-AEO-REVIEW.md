# ox.ca + Project Atlas: SEO and AEO alignment review

Date: 2026-12-08  
Scope: [ox.ca](https://ox.ca/), the local Jekyll source, and [mgifford.github.io](https://mgifford.github.io/) (Project Atlas)  
Method: Lighthouse 12 mobile run, sitemap crawl of 129 URLs, manual HTML/metadata review, and review of the Atlas repository.  
Limits: Lighthouse is a lab measurement. I had no access to Search Console, analytics, or ranking data. Nothing here guarantees rankings or AI citations.

Related review: [ox.ca accessibility review: focus, contrast, and display preferences](A11Y-PERSONALIZATION-REVIEW.md) (2026-12-09).

**Implementation status (2026-12-08):** Phase 1 is implemented in the working tree: responsive images, favicons and social card, head/layout repair, skip link and navigation, `/p/` repair, sitemap cleanup, `Person`/`ProfilePage` JSON-LD, `llms.txt`, `profile.jsonld`, and an SEO/AEO check in CI. Local lab result after the change: Lighthouse 100 for performance, accessibility, best practices and SEO; LCP 1.4 s (from 21.8 s); about 71 KiB total page weight; CLS 0. Phase 2 is also implemented: the home page is now an answer-first profile, and each canonical talk has a title, description, canonical URL, Open Graph metadata and `PresentationDigitalDocument` JSON-LD in the sitemap. The pre-existing CI failures were fixed: generated deck landmarks/doctypes, link-check paths, and the `lychee` configuration. Deployed at `4422c56`; QA, Quality Checks and Pages deployment are green.

---

## 1. Executive summary

ox.ca already has the basics that many personal sites miss: HTTPS support, a canonical URL, a robots file, a sitemap, descriptive link text, and a clean, lightweight theme. Lighthouse gives it **SEO 100**.

That score is misleading. The site is not yet doing the job of a canonical personal authority page:

- A **4.1 MB, 4480 x 6720 px hero image** produces a **21.8 second mobile LCP**. This is the single largest problem on the site.
- The home page is **145 words**, has **no navigation**, no link to the presentations, and no link to Project Atlas.
- The page has **two `h1` elements**, no skip link, and a theme script that **prevents pinch-zoom on iPhone**.
- The `<head>` contains **duplicate and conflicting metadata**: two descriptions, two `twitter:card` values, a relative `og:image`, and `lang="en-US"` despite an en-CA intent.
- **65 of 128 HTML pages** in the sitemap have no meta description; **50** have no canonical; **106** do not have exactly one `h1`. Most are presentation decks, demos, and submodule documentation that should not be indexed at all.
- `/p/` is visibly broken: it renders the literal text `layout: null`.
- Project Atlas references `https://ox.ca/#person` in its JSON-LD, but **ox.ca never defines that entity**. The two sites have no visible links to each other.

Project Atlas is ahead on discovery architecture: it has `llms.txt`, a JSON-LD graph, a sitemap index, a skip link, static fallbacks, and a discovery audit. It is weaker on runtime performance (Lighthouse 63, TBT 4.36 s, CLS 0.11) and is disconnected from ox.ca.

**The right model is not to make ox.ca look like Atlas.** It is to make ox.ca the canonical person/authority hub and Atlas the canonical project catalogue, then connect them with one entity graph, reciprocal links, and consistent facts.

### Priority order

1. Fix the image and the `<head>` (performance and correctness).
2. Fix the page skeleton (one `h1`, skip link, navigation, no zoom block).
3. Make the home page an answer-first biography with links to talks and projects.
4. Make the presentations index static, complete, and metadata-rich.
5. Add `llms.txt`, `profile.jsonld`, `Person`/`ProfilePage` schema, and reciprocal Atlas links.
6. Clean the sitemap and add an SEO/AEO check to CI.

---

## 2. Scorecard

| Area | ox.ca | Project Atlas | What it means |
| :--- | ---: | ---: | :--- |
| Lighthouse performance (mobile) | **74** | 63 | Both need work; ox.ca's problem is one image. |
| Largest Contentful Paint | **21.8 s** | 1.7 s | ox.ca fails Core Web Vitals badly. |
| Total Blocking Time | 0 ms | 4,360 ms | Atlas ships too much main-thread JavaScript. |
| Cumulative Layout Shift | 0 | 0.11 | Atlas needs layout stability work. |
| Lighthouse accessibility | **96** | 98 | ox.ca: link contrast and unsized image; the zoom block is a separate WCAG issue. Atlas: heading order and label mismatch. |
| Lighthouse best practices | **96** | 100 | ox.ca: favicon 404. |
| Lighthouse SEO | **100** | 100 | A shallow checklist; it does not measure content quality or AEO. |
| Structured data | Generic `WebSite` only | `CollectionPage`, `ItemList`, `Person` stub | ox.ca has no person entity. |
| `llms.txt` | Missing | Present | ox.ca gap. |
| Sitemap hygiene | 129 URLs, mostly demos/internal pages | 7 core URLs + index | ox.ca gap. |
| Reciprocal links | None to Atlas | None to ox.ca | Both gap. |

Lighthouse command used:

```bash
npx lighthouse@12 https://ox.ca/ \
  --only-categories=performance,seo,accessibility,best-practices \
  --chrome-flags="--headless --no-sandbox"
```

---

## 3. What the crawl found

The live sitemap has **129 URLs**:

| Category | Count | Should it be indexed? |
| :--- | ---: | :--- |
| Presentation pages (excluding `whisper.cpp`) | 50 | Only the presentation index and one canonical URL per talk. |
| `presentations/whisper.cpp/` submodule docs | 40 | No. Development documentation, not site content. |
| `/p/` shortlinks | 17 | No. Redirects. |
| `/fixing/` reveal.js tests | 15 | No. Internal test fixtures. |
| Core pages (`/`, `/accessibility/`) | 2 | Yes. |
| Other README/media directory indexes | 5 | No, unless there is a real resource page. |

Metadata gaps across 128 HTML responses:

| Check | Pages failing |
| :--- | ---: |
| No meta description | 65 |
| No canonical link | 50 |
| Not exactly one `h1` | 106 |
| No JSON-LD | 67 |
| `lang` not `en`, `en-US`, or `en-CA` | 18 |
| Duplicate descriptions | 61 (the same site description repeated) |
| Titles over 65 characters | 8 |

Some of the multiple-`h1` results are expected in slide decks, where each slide is a `<section>` with its own heading. That is a presentation-format choice, not necessarily a WCAG failure. It is still a poor signal for search engines, and it means the deck's own title is not clear. The fix is to give each canonical deck a real `<title>`, description, canonical URL, and schema, and to keep alternate formats out of the index.

---

## 4. Critical findings and fixes

### P0: the hero image is the LCP bottleneck

[`_layouts/default.html`](../_layouts/default.html#L49-L53) serves:

```html
<img src="/media/Open_UK_SOOC250460.jpg" alt="..." fetchpriority="high">
```

The file is **4,128,443 bytes** and **4480 x 6720 px**, displayed at **240 x 360 px**. Lighthouse attributes about **20.0 s** of LCP savings and **4,092,158 bytes** of waste to it.

Measured alternatives from the same source image:

| Width | JPEG (q82) | WebP (q80) |
| ---: | ---: | ---: |
| 480 px | 32 KB | **17 KB** |
| 720 px | 74 KB | 42 KB |
| 960 px | 140 KB | 89 KB |

Use a responsive `<picture>` with explicit dimensions:

```html
<picture>
  <source type="image/webp"
          srcset="/media/mike-gifford-480.webp 480w,
                  /media/mike-gifford-720.webp 720w,
                  /media/mike-gifford-960.webp 960w"
          sizes="(min-width: 600px) 240px, 90vw">
  <img src="/media/mike-gifford-720.jpg"
       width="240" height="360"
       alt="Mike Gifford wearing a CivicActions jacket and T-shirt"
       fetchpriority="high" decoding="async">
</picture>
```

Keep the full-size original as the linked image, not the default. This one change should move mobile LCP from 21.8 s to under 2.5 s.

### P0: duplicate and incorrect `<head>` metadata

[`_layouts/default.html`](../_layouts/default.html#L8-L30) hard-codes description, `og:title`, `og:description`, `og:image`, and `twitter:card`, then calls `{% seo %}`. The result is two descriptions and two conflicting Twitter card values. `og:image` is a relative path, so social crawlers cannot resolve it.

The config also uses `site.lang: en-ca` as a literal key. Jekyll reads `site.lang`, not `site["site.lang"]`, so the page renders `lang="en-US"` and `og:locale="en_US"`.

Recommended:

```yaml
# _config.yml
lang: en-CA
title: Mike Gifford
description: >-
  Mike Gifford leads open standards and accessibility at CivicActions.
  Drupal Core Accessibility Maintainer and W3C Invited Expert working
  on a sustainable web.
url: https://ox.ca
logo: /media/mike-gifford-social.png   # 1200 x 630 social card, not the portrait
twitter:
  username: mgifford
  card: summary_large_image
social:
  name: Mike Gifford
  links:
    - https://github.com/mgifford
    - https://www.linkedin.com/in/mgifford/
    - https://mastodon.social/@mgifford
    - https://bsky.app/profile/ox.ca
    - https://www.drupal.org/u/mgifford
    - https://en.wikipedia.org/wiki/User:Mgifford
```

Then choose one approach for the head:

- **Preferred:** replace `{% seo %}` with one explicit include that emits title, description, canonical, Open Graph, Twitter, and JSON-LD per page.
- **Minimum:** remove the hand-written tags and let `{% seo %}` emit them, then add only the missing `og:image:width`, `og:image:height`, `og:image:alt`, and `twitter:image`.

Either way, every page needs a unique `title` and `description` in front matter.

### P0: two `h1` elements and no skip link

[`_layouts/default.html`](../_layouts/default.html#L36) makes the site name an `h1`. Every page then adds its own `h1` in the content. The home page has `Mike Gifford` and `In Brief`; the accessibility page has `Mike Gifford` and `Accessibility`.

Change the site name to a `<p class="site-title">` or `<div>`, keep exactly one `h1` in `<main>`, and add a skip link:

```html
<body>
  <a class="skip-link" href="#main">Skip to main content</a>
  ...
  <main id="main">
```

```css
.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  background: var(--color-background);
  color: var(--color-text);
  padding: 0.75rem 1rem;
  z-index: 100;
}
.skip-link:focus {
  left: 1rem;
  top: 1rem;
}
```

This also fixes the false claim in [`accessibility.md`](../accessibility.md#L19-L20) that the site has one `h1` and that a skip link is "not yet present".

### P0: the theme script prevents zoom on iPhone

[`_layouts/default.html`](../_layouts/default.html#L73) loads `/assets/js/scale.fix.js` from the theme. That script rewrites the viewport to `maximum-scale=1.0` on iPhone, which prevents pinch-zoom and fails WCAG 1.4.4 (Resize Text). Remove the script tag. The theme can still be responsive without it.

### P0: links rely on colour alone

[`assets/css/style.scss`](../assets/css/style.scss#L107-L110) sets `text-decoration: none` globally. Lighthouse flags the photo-credit links: link colour `#81d4fa` against surrounding `#aaaaaa` is 1.4:1, and there is no underline. Add an underline for links in body text, or at least for links inside paragraphs:

```css
p a,
li a {
  text-decoration: underline;
  text-underline-offset: 0.15em;
}
```

Keep the hover/focus styling. This is a WCAG 1.4.1 fix and makes the page easier to scan.

### P0: `/p/` is broken and all shortlinks are indexable

[`p/index.html`](../p/index.html#L1-L8) starts with `<!DOCTYPE html>` followed by `layout: null`. Because there are no YAML front matter fences, Jekyll copies the text literally, and the live page displays `layout: null`.

Fix every file under `p/`:

```html
---
layout: null
permalink: /p/
sitemap: false
---
<!DOCTYPE html>
<html lang="en-CA">
<head>
  <meta charset="utf-8">
  <title>Redirecting to presentations</title>
  <link rel="canonical" href="https://ox.ca/presentations/">
  <meta name="robots" content="noindex, follow">
  <meta http-equiv="refresh" content="0; url=/presentations/">
</head>
...
```

Use absolute canonical URLs and `noindex, follow`. Do not use `robots.txt` `Disallow` for these; you want crawlers to see the canonical and consolidate signals.

### P0: sitemap noise

The sitemap should list only pages that are meant to rank. Start with:

```text
/
/accessibility/
/presentations/
/presentations/<canonical-talk>/   (one per talk)
```

Exclude or mark `sitemap: false`:

- `p/` redirects
- `fixing/` reveal.js test fixtures
- `presentations/whisper.cpp/`
- `presentations/AGENTS.md`
- `presentations/README-whisper.md`
- README-generated directory indexes
- alternate `one-page.html` and non-canonical deck variants

Two practical options:

1. Add `sitemap: false` to the front matter of each page that should not be indexed.
2. Exclude whole directories from the Jekyll build where they are development-only:

```yaml
exclude:
  - fixing
  - presentations/whisper.cpp
  - presentations/AGENTS.md
  - presentations/README-whisper.md
```

The second option is cleaner for `whisper.cpp` and `fixing`, but verify that no public page links to them first. `presentations/README-whisper.md` is maintenance documentation, not public content.

### P0: HTTPS is not enforced

`http://ox.ca/` returns **200** instead of redirecting to HTTPS. Enable **Enforce HTTPS** in the GitHub Pages settings, or add an "Always Use HTTPS" rule at Cloudflare. Then confirm:

```bash
curl -I http://ox.ca/
# expect 301 or 308 to https://ox.ca/
```

`https://www.ox.ca/` does not resolve. That is acceptable if the apex is canonical, but decide deliberately and keep all links on `https://ox.ca/`.

**Current DNS diagnosis (2026-12-09):** the apex A/AAAA records now point at GitHub Pages and the apex certificate is a valid Let's Encrypt certificate for `ox.ca`. The remaining failure is the `www` record: it is a CNAME to `ox.ca`, but GitHub expects `www.ox.ca` to be a CNAME to `mgifford.github.io`. GitHub reports `InvalidDNSError` for `www.ox.ca`, and the custom domain is not fully associated, which is why `https://ox.ca/` still returns GitHub's "Site not found" page.

In Cloudflare DNS, keep the apex records below and set the records to **DNS only** (grey cloud):

```text
A     ox.ca   185.199.108.153
A     ox.ca   185.199.109.153
A     ox.ca   185.199.110.153
A     ox.ca   185.199.111.153
AAAA  ox.ca   2606:50c0:8000::153
AAAA  ox.ca   2606:50c0:8001::153
AAAA  ox.ca   2606:50c0:8002::153
AAAA  ox.ca   2606:50c0:8003::153
CNAME www.ox.ca   mgifford.github.io   (DNS only)
```

If `www` is not needed, delete the `www` record instead; GitHub will still check the apex. Then set the custom domain in GitHub Pages to **`ox.ca`** (not `www.ox.ca`), remove and re-add it if it is already present, wait for the DNS check to pass, and enable **Enforce HTTPS**. The apex certificate is already issued, so this should be the last step.

If GitHub still serves the generic `*.github.io` certificate for `www` after revalidation, it has not reissued the certificate with a `www` SAN. In that case, either keep only the apex (remove `www`) or proxy `www` through Cloudflare and add an edge Redirect Rule to `https://ox.ca`; Cloudflare's certificate will cover `www`, and the redirect happens before any origin request.
 There are no CAA records on `ox.ca`, so Let's Encrypt is not blocked. If Cloudflare proxy/WAF is required, keep it in front and use Cloudflare's HTTPS redirect and HSTS instead; GitHub's Enforce HTTPS setting will stay unavailable.

### P1: the home page is too thin and has no navigation

[`index.md`](../index.md) is 145 words in `<main>`, with four `h2` sections and no link to the presentations or to Atlas. It reads like a contact card, not an authority page.

The home page should answer, in the first 100 words:

- Who is Mike Gifford?
- What does he do now?
- What is he known for?
- Where can I find his talks, writing, and projects?
- How do I contact him?

Suggested outline:

```markdown
# Mike Gifford

Accessibility, open standards, and a sustainable web.

I'm Mike Gifford. I help governments and open-source teams build
accessible, sustainable digital services. I'm the Open Standards and
Practices Lead at CivicActions, a Drupal Core Accessibility Maintainer,
and a W3C Invited Expert.

## Key facts

- **Role:** Open Standards and Practices Lead, CivicActions
- **Standards:** W3C Invited Expert; Drupal Core Accessibility Maintainer
- **Focus:** Web accessibility, open standards, digital procurement, web sustainability
- **Contact:** [Email Mike Gifford](mailto:mike@ox.ca)

## What I do

- Help public-sector teams buy and build accessible digital services.
- Maintain accessibility in Drupal core and support authoring tools.
- Advance web sustainability and open standards through W3C groups.

## Selected work

- [Project Atlas](https://mgifford.github.io/): a catalogue of my open-source projects and recent activity.
- [Talks and presentations](/presentations/): slide decks and one-page summaries with event dates.
- [Digital Accessibility Ethics](https://lflegal.com/book/digital-accessibility-ethics): chapter on accessibility and open source.
- [CivicActions profile](https://civicactions.com/team/mike-gifford): current role.

## Recent talks

- ...

## Elsewhere

- [GitHub](https://github.com/mgifford) · [LinkedIn](...) · [Mastodon](...) · [Bluesky](...)

## About this site

[Accessibility statement](/accessibility/) · [Source](https://github.com/mgifford/ox.ca) · Last updated: 2026-12-08
```

Do not keep the Google Doc as the primary biography. The FOSDEM speaker page already points to ox.ca for the biography; ox.ca should be the canonical source. Keep the Google Doc as an archive or remove the link.

### P1: the presentations index is JavaScript-only and incomplete

[`presentations/index.html`](../presentations/index.html#L112-L133) contains only four decks in a JavaScript array. The live site has many more: UNOSW 2026, FWD50, DrupalCamp Ottawa, Accessible Digital Commons, Open-source a11y tools, and others. With JavaScript disabled, `<main id="deck-list">` is empty.

This is both an accessibility and an AEO problem: the main content is not in the initial HTML.

Fix:

- Move the deck list into `_data/presentations.yml` (title, description, date, event, canonical URL, one-page URL, topics, language).
- Render static `<article>` cards with Liquid at build time.
- Use JavaScript only for filtering or theme switching.
- Add a meta description, canonical URL, Open Graph tags, and `CollectionPage` + `ItemList` JSON-LD.
- Add a visible link back to ox.ca.

### P1: no person entity, and Atlas points at an undefined `@id`

Project Atlas's [`projects.jsonld`](https://github.com/mgifford/mgifford.github.io/blob/master/projects.jsonld) defines:

```json
{
  "@type": "Person",
  "@id": "https://ox.ca/#person",
  "name": "Mike Gifford",
  "url": "https://ox.ca/",
  "sameAs": ["https://github.com/mgifford"]
}
```

That node should be fully defined on ox.ca. Add a `Person` + `ProfilePage` + `WebSite` graph:

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://ox.ca/#person",
      "name": "Mike Gifford",
      "givenName": "Mike",
      "familyName": "Gifford",
      "url": "https://ox.ca/",
      "image": "https://ox.ca/media/mike-gifford-1200.jpg",
      "description": "Open Standards and Practices Lead at CivicActions, Drupal Core Accessibility Maintainer, and W3C Invited Expert.",
      "jobTitle": "Open Standards and Practices Lead",
      "worksFor": {
        "@type": "Organization",
        "name": "CivicActions",
        "url": "https://civicactions.com/"
      },
      "knowsAbout": [
        "Web accessibility",
        "WCAG",
        "Drupal",
        "Open standards",
        "Digital procurement",
        "Web sustainability"
      ],
      "sameAs": [
        "https://github.com/mgifford",
        "https://www.linkedin.com/in/mgifford/",
        "https://mastodon.social/@mgifford",
        "https://bsky.app/profile/ox.ca",
        "https://www.drupal.org/u/mgifford",
        "https://en.wikipedia.org/wiki/User:Mgifford",
        "https://www.flickr.com/photos/mgifford/",
        "https://civicactions.com/team/mike-gifford"
      ]
    },
    {
      "@type": "WebSite",
      "@id": "https://ox.ca/#website",
      "url": "https://ox.ca/",
      "name": "Mike Gifford",
      "inLanguage": "en-CA",
      "publisher": { "@id": "https://ox.ca/#person" }
    },
    {
      "@type": "ProfilePage",
      "@id": "https://ox.ca/#profile",
      "url": "https://ox.ca/",
      "name": "Mike Gifford",
      "inLanguage": "en-CA",
      "isPartOf": { "@id": "https://ox.ca/#website" },
      "mainEntity": { "@id": "https://ox.ca/#person" }
    }
  ]
}
```

Do not use the portrait as an `Organization` logo. If you keep `{% seo %}`, it currently emits a `WebSite` node with `publisher` as an `Organization` named "Mike Gifford" and the portrait as a logo. That is semantically wrong. Replace it with the graph above.

### P1: no `llms.txt` or machine-readable profile

Add `https://ox.ca/llms.txt`:

```markdown
# Mike Gifford

> Mike Gifford is the Open Standards and Practices Lead at CivicActions,
> a Drupal Core Accessibility Maintainer, and a W3C Invited Expert.
> He works on web accessibility, open standards, digital procurement,
> and web sustainability.

## Canonical pages

- [Mike Gifford](https://ox.ca/): biography, current roles, selected work, and contact.
- [Talks and presentations](https://ox.ca/presentations/): slide decks and one-page summaries with event dates.
- [Accessibility statement](https://ox.ca/accessibility/): WCAG 2.2 AA target, features, and known limitations.
- [Project Atlas](https://mgifford.github.io/): catalogue of open-source projects and recent activity.
- [CivicActions profile](https://civicactions.com/team/mike-gifford): current role.

## Contact

- Email: mike@ox.ca
- LinkedIn: https://www.linkedin.com/in/mgifford/
- Mastodon: https://mastodon.social/@mgifford
- Bluesky: https://bsky.app/profile/ox.ca
- GitHub: https://github.com/mgifford

## Notes

- Last updated: 2026-12-08
- This file is a discovery aid, not a substitute for the linked pages.
- No claim is made about search ranking or AI citation.
```

`llms.txt` is an emerging convention, not a standard that every AI system reads. It is cheap to publish and useful to the systems that do. Do not treat it as a guarantee.

Also publish `https://ox.ca/profile.jsonld` and link it from the head:

```html
<link rel="alternate" type="application/ld+json" href="https://ox.ca/profile.jsonld">
```

Atlas already does this pattern with `projects.jsonld`.

### P1: favicon and social card are missing

`https://ox.ca/favicon.ico` is **404**, and the home page references it. Add:

- `favicon.ico`
- `favicon.svg`
- `apple-touch-icon.png` (180 x 180)
- a 1200 x 630 social card with the name and role

Use absolute URLs for `og:image` and include `og:image:width`, `og:image:height`, and `og:image:alt`. Add `twitter:image` and `twitter:image:alt`.

### P1: Cloudflare mangles the Mastodon handle

The live home page renders:

```html
Mastodon: @<span class="__cf_email__" data-cfemail="...">[email protected]</span>
```

Cloudflare's email obfuscation treats `@mgifford@mastodon.social` as an email address. Visitors and screen readers see `[email protected]`.

Fix by changing the visible text to a form that is not an email address, for example:

```html
<a href="https://mastodon.social/@mgifford">Mastodon: mgifford on mastodon.social</a>
```

Apply the same fix in [`_includes/social.md`](../_includes/social.md#L7).

### P1: the accessibility statement is stale and inaccurate

[`accessibility.md`](../accessibility.md) says:

- A skip link is "not yet present" (it should be implemented, then updated).
- The site has one `h1` (it currently has two).
- No PDFs are hosted (there is a PDF under `presentations/FWD50-Independence/`).
- pa11y checks WCAG 2.1 AA (the target is WCAG 2.2 AA).
- Font Awesome is a third-party embed (remove it, then update).

Update the date, claims, and known limitations after the fixes. An accessibility statement that overclaims is worse than one that is honest about a small number of known gaps.

---

## 5. Alignment model for ox.ca and Project Atlas

### Roles

| Property | Job | Primary intent | Canonical entity |
| :--- | :--- | :--- | :--- |
| `ox.ca` | Person and authority hub: biography, roles, talks, publications, contact, accessibility statement | "Mike Gifford", "Mike Gifford accessibility", "Mike Gifford talks" | `https://ox.ca/#person` |
| `mgifford.github.io` | Project catalogue and evidence: projects, activity, contributions, reports | "Mike Gifford projects", "Mike Gifford open source" | `https://mgifford.github.io/#catalogue`, maintained by `https://ox.ca/#person` |
| `civicactions.com/team/mike-gifford` | Employer profile | Current role | External `sameAs` |
| GitHub, LinkedIn, Mastodon, Bluesky, Drupal, Wikipedia | Profiles | Identity verification | `sameAs` |

### Rules

1. **One canonical biography.** Write one 2–3 sentence bio and use it on ox.ca, Atlas, GitHub, CivicActions, and event profiles. The current variants say "Open Standards and Practices Lead", "Senior Strategist", and "Board President" in different places. Pick the current role and date the history.
2. **One entity ID.** `https://ox.ca/#person` is defined on ox.ca and referenced by Atlas. Atlas can keep a stub, but the stub should point at the full definition, not invent a second person.
3. **Reciprocal visible links.** ox.ca should link to Atlas as "Project Atlas: my open-source project catalogue." Atlas should link to ox.ca as "About Mike Gifford" in its header or footer. JSON-LD alone is not a user-facing connection.
4. **Do not duplicate project pages.** ox.ca summarizes selected work and links out. Atlas owns the catalogue, activity, and evidence. This avoids two pages competing for the same project queries.
5. **Consistent facts.** Name, role, employer, focus areas, and profile URLs should match everywhere. Add `rel="me"` to the social links on ox.ca.
6. **Same quality bar.** Both sites target WCAG 2.2 AA, work without JavaScript, respect reduced motion, and avoid trackers. ox.ca needs a skip link and no zoom block; Atlas needs heading-order and performance work.

### Atlas changes to request

These are in the Atlas repository, not ox.ca:

- Add a visible "About Mike Gifford" link to [ox.ca](https://ox.ca/) in the header or footer.
- Enrich the `Person` node in `projects.jsonld` / `build-registry.mjs` with `jobTitle`, `worksFor`, `knowsAbout`, and the full `sameAs` list, or reference `https://ox.ca/#person` without redefining a thin stub.
- Add ox.ca to `llms.txt` under "Canonical pages".
- Update the GitHub repository description and homepage:
  - Description: "Project Atlas: a curated, evidence-linked catalogue of Mike Gifford's open-source projects and activity."
  - Homepage: `https://mgifford.github.io/` (currently `http://`).
- Add topics such as `open-source`, `project-catalogue`, `accessibility`, `activity`, `discovery`.
- Fix the Atlas performance issues separately: 4.36 s TBT, 0.11 CLS, heading order, and label-content-name mismatch.

### ox.ca repository metadata

Update the GitHub repository description and topics so Atlas and GitHub search describe the site accurately:

- Description: "Personal site of Mike Gifford: accessibility, open standards, and web sustainability."
- Topics: `accessibility`, `open-standards`, `sustainability`, `jekyll`, `personal-site`, `seo`, `aeo`.

---

## 6. SEO implementation checklist

### Titles and descriptions

Every indexable page needs a unique pair. Suggested:

| URL | Title | Description |
| :--- | :--- | :--- |
| `/` | `Mike Gifford \| Accessibility, open standards, sustainable web` | `Mike Gifford leads open standards and accessibility at CivicActions. Drupal Core Accessibility Maintainer and W3C Invited Expert working on a sustainable web.` |
| `/presentations/` | `Talks and presentations \| Mike Gifford` | `Slide decks and one-page summaries by Mike Gifford on accessibility, open source, procurement, and digital sovereignty, with event dates and source links.` |
| `/accessibility/` | `Accessibility statement \| Mike Gifford` | `How ox.ca targets WCAG 2.2 AA: keyboard support, dark mode, reduced motion, known limitations, and how to report a barrier.` |
| Each talk | `Talk title \| Mike Gifford` | A 1–2 sentence abstract with the event and date. |
| `/404.html` | `Page not found \| Mike Gifford` | `The page you requested does not exist. Browse Mike Gifford's talks, projects, or contact details.` |

### One `h1`, logical headings

- Site name: `<p class="site-title">`, not `h1`.
- Page title: one `h1` in `<main>`.
- Sections: `h2`, nested `h3` where needed.
- Slide decks: one `h1` on the cover, `h2` per slide, as [`presentations/AGENTS.md`](../presentations/AGENTS.md) already says.

### Internal linking

- Home → presentations, accessibility, Atlas, CivicActions, publications.
- Presentations index → every canonical talk, one-page version, and source.
- Each talk → presentations index, event page, speaker bio, related talks.
- Accessibility statement → home, source repository, issue tracker.
- Footer → accessibility, source, license, last updated.

Use descriptive link text. Avoid "here", "read more", and bare URLs.

### Canonical and redirects

- One canonical URL per talk.
- Alternate formats (`one-page.html`, non-canonical decks) either canonicalize to the preferred URL or are excluded from the sitemap.
- Shortlinks: `noindex, follow`, absolute canonical, meta refresh.
- No `robots.txt` `Disallow` for pages that need consolidation; use `noindex` or canonical.
- Enforce HTTPS.

### Sitemap

- Only canonical, indexable, 200-status pages.
- Add `lastmod` where the page has a meaningful update date.
- Keep it under about 20–30 URLs unless there is a real archive.
- Do not include PDFs, directories, README-generated pages, demos, or submodule docs.

### Images and performance

- Responsive hero image, explicit dimensions, WebP/AVIF, under 50 KB at the largest displayed size.
- Remove Font Awesome CSS: 73,890 bytes uncompressed (18.8 KB transferred), render-blocking, and unused on the rendered page. The icons live only in unused includes.
- Remove `scale.fix.js`.
- Keep the font preload; the font is only 19 KB.
- Set a performance budget: mobile LCP < 2.5 s, CLS < 0.1, TBT < 200 ms.
- Add Lighthouse CI or a small Playwright check to enforce the budget.

### Crawlability

- `robots.txt` currently allows all and returns 200 to GPTBot, ClaudeBot, and PerplexityBot. Keep that if the goal is discoverability.
- Add explicit AI crawler groups only if you want to document intent. `User-agent: * Allow: /` already permits them.
- Add `llms.txt` to the root.
- Submit the sitemap to Google Search Console and Bing Webmaster Tools.
- Add IndexNow or a Bing ping to the deploy workflow if you want faster discovery.

---

## 7. AEO implementation checklist

AEO (Answer Engine Optimization, sometimes called GEO) is not a separate trick. It is the combination of clear answers, strong entities, clean HTML, and citations.

### Write answer-first content

Put the direct answer in the first paragraph, before the biography narrative:

> Mike Gifford is the Open Standards and Practices Lead at CivicActions. He is a Drupal Core Accessibility Maintainer and a W3C Invited Expert. His work focuses on web accessibility, open standards, digital procurement, and web sustainability.

Then expand. Use short paragraphs, meaningful headings, and lists. Avoid marketing adjectives that cannot be verified.

### Add key facts and Q&A

A `<dl>` of key facts is easy for people and machines to extract:

```html
<dl>
  <dt>Role</dt><dd>Open Standards and Practices Lead, CivicActions</dd>
  <dt>Standards work</dt><dd>W3C Invited Expert; Drupal Core Accessibility Maintainer</dd>
  <dt>Focus</dt><dd>Web accessibility, open standards, digital procurement, web sustainability</dd>
  <dt>Contact</dt><dd><a href="mailto:mike@ox.ca">Email Mike Gifford</a></dd>
</dl>
```

If you add a FAQ, make the questions genuine and visible. Do not add `FAQPage` markup for questions that are not on the page, and do not expect FAQ rich results; Google restricts them. The value is in the text, not the rich result.

### Use the right schema

- Home: `Person`, `ProfilePage`, `WebSite`.
- Presentations index: `CollectionPage` + `ItemList`.
- Each talk: `PresentationDigitalDocument` with `author`, `datePublished`, `inLanguage`, `license`, `about`, and `event`.
- Accessibility statement: `WebPage` + `BreadcrumbList`.
- Publication: `Chapter` or `Book` where accurate.

Example for a talk:

```json
{
  "@context": "https://schema.org",
  "@type": "PresentationDigitalDocument",
  "@id": "https://ox.ca/presentations/example/#presentation",
  "name": "Scaling Accessibility Through Open Source",
  "description": "A talk on how open-source tools and practices scale accessibility in public-sector teams.",
  "url": "https://ox.ca/presentations/example/",
  "author": { "@id": "https://ox.ca/#person" },
  "datePublished": "2026-06-26",
  "inLanguage": "en",
  "license": "https://creativecommons.org/licenses/by-sa/4.0/",
  "about": ["Web accessibility", "Open source", "Digital procurement"],
  "event": {
    "@type": "Event",
    "name": "UN Open Source Week 2026",
    "startDate": "2026-06-26",
    "location": { "@type": "Place", "name": "United Nations, New York" }
  }
}
```

Only include facts you can verify. If the event location or date is uncertain, omit it rather than guess.

### Make the content work without JavaScript

The presentations index is the clearest failure: the deck list is built in the browser. AI crawlers and many search crawlers do not execute JavaScript reliably. Put the cards in the HTML, then enhance.

### Keep facts consistent

AEO systems cross-check claims. The current public bios disagree:

- "Open Standards and Practices Lead" (CivicActions, FOSDEM 2025/2026)
- "Senior Strategist" (Drupal profile, older bios)
- "Board President" (The Org) vs "Board Member" (W3C email signature)

Pick the current role, date the previous roles, and ask the main profile sites to use the same sentence. The [CivicActions profile](https://civicactions.com/team/mike-gifford) is authoritative for the current role; the [Drupal profile](https://www.drupal.org/u/mgifford) and [FOSDEM page](https://fosdem.org/2026/schedule/speaker/mike_gifford/) are useful corroboration.

### Measure AI visibility honestly

There is no reliable rank tracker for AI answers. A practical monthly check:

1. Ask the same 5–10 questions in ChatGPT, Claude, Perplexity, Gemini, and Copilot:
   - Who is Mike Gifford?
   - What does Mike Gifford do?
   - What is Mike Gifford known for in accessibility?
   - Find Mike Gifford's presentations on procurement.
   - What has Mike Gifford written about accessibility and open source?
2. Record whether ox.ca is cited, which URL is cited, and which facts are wrong.
3. Fix the source page, not the AI tool.
4. Do not claim success from a single citation; look for consistent, correct entity facts over time.

---

## 8. Suggested page map

Keep the site small and canonical:

```text
/                               ProfilePage: bio, key facts, selected work, talks, publications, contact
/accessibility/                 Accessibility statement
/presentations/                 CollectionPage: all talks, static, with dates and events
/presentations/<talk>/          One canonical page per talk (or the existing deck URL)
/404.html                       Custom not-found page
/llms.txt                       Machine-readable summary
/profile.jsonld                 Person graph
/sitemap.xml                    Canonical URLs only
/robots.txt                     Allow public content; sitemap
```

Optional later:

- `/writing/` if the publication list grows.
- `/speaking/` if the talk archive outgrows one page.
- `/feed.xml` for talks and writing.

Do not create a page per repository. Atlas already owns that, and thin duplicate pages would compete with it.

---

## 9. Roadmap

### Week 1: stop the bleeding

- [ ] Replace the hero image with responsive WebP/AVIF and explicit dimensions.
- [ ] Remove Font Awesome CSS and `scale.fix.js`.
- [ ] Fix `_config.yml` `lang`, `title`, `description`, `url`, `logo`, `twitter`, `social`.
- [ ] Remove duplicate head tags; use one metadata source.
- [ ] Fix the site-name `h1`; add a skip link; add navigation.
- [ ] Add underlines for links in body text.
- [ ] Fix `/p/` front matter, canonical URLs, `noindex`, and sitemap exclusion.
- [ ] Fix the Mastodon link text.
- [ ] Enforce HTTPS.
- [ ] Add favicon and social card.

### Weeks 2–4: make it an authority page

- [ ] Rewrite the home page with answer-first copy, key facts, selected work, talks, publications, and contact.
- [ ] Move the biography from Google Docs to ox.ca.
- [ ] Rebuild the presentations index as static HTML from a data file.
- [ ] Add one canonical URL, title, description, and `PresentationDigitalDocument` schema per talk.
- [ ] Add `Person`, `ProfilePage`, and `WebSite` JSON-LD.
- [ ] Add `llms.txt` and `profile.jsonld`.
- [ ] Clean the sitemap; add `lastmod`.
- [ ] Add a custom 404 page.
- [ ] Update the accessibility statement.

### Month 2: connect the estate

- [ ] Add reciprocal links between ox.ca and Atlas.
- [ ] Enrich the Atlas `Person` node and `llms.txt`.
- [ ] Update GitHub repository descriptions and topics for both sites.
- [ ] Ask CivicActions, FOSDEM, Drupal, and event organizers to use the canonical bio and link to ox.ca.
- [ ] Submit sitemaps to Google Search Console and Bing Webmaster Tools.
- [ ] Add an SEO/AEO check to CI.

### Quarter: measure and maintain

- [ ] Review Search Console queries monthly: name, role, talk titles, accessibility topics.
- [ ] Run Lighthouse mobile monthly; keep LCP < 2.5 s and accessibility at 100.
- [ ] Run the AI visibility prompts monthly.
- [ ] Update the "last updated" date and the talks list after each event.
- [ ] Audit for stale facts and broken links quarterly.

---

## 10. Definition of done

A page is ready to index when all of these are true:

- [ ] Unique `<title>` (roughly 15–60 characters) and meta description (roughly 70–155 characters).
- [ ] Exactly one `h1`; headings nested without skips.
- [ ] Absolute canonical URL.
- [ ] Absolute Open Graph image with width, height, and alt text.
- [ ] `lang="en-CA"` on ox.ca pages (or `en` on slides, consistently).
- [ ] Valid JSON-LD for the page type.
- [ ] In the sitemap only if it is canonical and indexable.
- [ ] No `noindex`, no redirect, no duplicate variant.
- [ ] Works without JavaScript.
- [ ] Passes Lighthouse mobile: performance ≥ 90, accessibility 100, SEO 100, LCP < 2.5 s, CLS < 0.1.
- [ ] Internal links use descriptive text and point to the canonical URL.

For the site as a whole:

- [ ] `https://ox.ca/llms.txt` returns 200.
- [ ] `https://ox.ca/profile.jsonld` returns valid JSON-LD.
- [ ] `https://ox.ca/sitemap.xml` contains only canonical URLs.
- [ ] `http://ox.ca/` redirects to `https://ox.ca/`.
- [ ] `https://ox.ca/favicon.ico` returns 200.
- [ ] `https://ox.ca/#person` is defined on the home page.
- [ ] Atlas links to ox.ca, and ox.ca links to Atlas.
- [ ] GPTBot, ClaudeBot, and PerplexityBot receive 200.

---

## 11. Evidence appendix

### Lighthouse 12 mobile, 2026-12-08

| Metric | ox.ca | Atlas |
| :--- | ---: | ---: |
| Performance | 74 | 63 |
| Accessibility | 96 | 98 |
| Best practices | 96 | 100 |
| SEO | 100 | 100 |
| FCP | 1.8 s | 1.2 s |
| LCP | 21.8 s | 1.7 s |
| Speed Index | 1.8 s | 4.9 s |
| TBT | 0 ms | 4,360 ms |
| CLS | 0 | 0.11 |
| TTI | 21.8 s | 5.7 s |
| Total bytes | 4,088 KiB | — |

ox.ca failing audits:

- `largest-contentful-paint` (21.8 s)
- `unsized-images`
- `link-in-text-block`
- `errors-in-console` (favicon 404)
- `uses-responsive-images` (4,092,158 bytes wasted)
- `render-blocking-resources` (Font Awesome, 941 ms)
- `total-byte-weight` (4,088 KiB)

Atlas failing audits:

- `heading-order`
- `label-content-name-mismatch`
- `mainthread-work-breakdown` (5.2 s)
- `layout-shifts` (one shift, CLS 0.11)
- `dom-size` (904 elements)

### Sitemap crawl, 2026-12-08

- 129 URLs in `https://ox.ca/sitemap.xml`
- 128 returned 200 HTML at crawl time
- 50 presentation pages outside `whisper.cpp`
- 40 `whisper.cpp` URLs
- 17 `/p/` URLs
- 15 `/fixing/` URLs
- 2 core pages
- 5 other README/media directory indexes

### References

- [ox.ca](https://ox.ca/)
- [Project Atlas](https://mgifford.github.io/)
- [Project Atlas repository](https://github.com/mgifford/mgifford.github.io/)
- [ox.ca repository](https://github.com/mgifford/ox.ca)
- [CivicActions profile](https://civicactions.com/team/mike-gifford)
- [Drupal profile](https://www.drupal.org/u/mgifford)
- [FOSDEM 2026 speaker page](https://fosdem.org/2026/schedule/speaker/mike_gifford/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [Schema.org Person](https://schema.org/Person)
- [Schema.org ProfilePage](https://schema.org/ProfilePage)
- [llms.txt proposal](https://llmstxt.org/)

## 12. Lessons learned

### Jekyll and GitHub Pages

- `site.lang: en-ca` is a literal key, not the site language. Use `lang: en-CA`; Jekyll reads `site.lang`.
- GitHub Pages uses `jekyll-titles-from-headings`; without an explicit front-matter title, the first heading becomes the page title. This produced “In Brief | Mike Gifford”.
- `jekyll-sitemap` only includes pages marked `sitemap: true` when a global default sets `sitemap: false`. This kept redirects, demos, and documentation out of the index.
- GitHub Pages also runs optional front matter and README-index plugins. Exclude presentation READMEs, deck sources, and internal docs or they become public HTML pages.
- HTML pages with YAML front matter cannot be passed directly to `html-validate`; validate the built `_site` output and ignore source redirect stubs in `.htmlvalidateignore`.

### CI and link checking

- QA and Quality Checks only run on `main`. Pushing a feature branch does not exercise the gates.
- `lychee-action@v2.0.2` defaults to lychee v0.16.1, which does not support `--root-dir`. Pin a newer lychee version or use the floating `@v2` action.
- A duplicate built-site link check is fragile because external/CDN responses vary in CI. Keep one strict source link check (QA) and let the built-site check be informational or removed.
- Generated slide exports had lowercase doctypes and duplicate/empty landmark labels. Normalize generated HTML before committing; validate the built presentation pages, not just hand-written pages.

### DNS and HTTPS

- GitHub Pages apex: four A records and four AAAA records, DNS-only. Do not leave Cloudflare proxying the apex.
- `www` must be a CNAME to `<user>.github.io`, not to the apex. A CNAME to the apex produces `InvalidDNSError`.
- A Cloudflare Redirect Rule only runs when the hostname has a proxied DNS record. Deleting `www` removes the hostname before the rule can run.
- GitHub issues the `www` certificate only if the `www` CNAME resolves when the certificate is requested. A later DNS fix may not reissue it; use a Cloudflare redirect or keep only the apex.
- macOS can cache a negative DNS answer even after public DNS is correct. Flush with `sudo dscacheutil -flushcache` and `sudo killall -HUP mDNSResponder`.

### Performance and discoverability

- A 4.1 MB, 4480 px portrait displayed at 240 px produced a 21.8 s LCP. A 480 px WebP at about 20 KB brought LCP to about 1.4 s.
- Set `sizes` to the actual displayed width, not `90vw`, or the browser downloads an unnecessarily large image.
- The home page should answer who, what, and how to contact in the first paragraph. `llms.txt`, `Person`/`ProfilePage` JSON-LD, per-talk `PresentationDigitalDocument` schema, and a small sitemap are more useful than an inflated one.
- `https://ox.ca/#person` is now a real entity definition; Atlas can reference it instead of duplicating a thin `Person` stub.
