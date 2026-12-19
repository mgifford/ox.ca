#!/usr/bin/env node
/**
 * SEO / AEO checks for the built _site directory.
 *
 * This is intentionally dependency-free. It checks the things that are easy to
 * regress: one clear title/description/canonical per core page, a small sitemap
 * containing only canonical pages, valid JSON-LD, and the discovery files.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const ROOT = process.cwd();
const SITE = join(ROOT, '_site');
const errors = [];
const warnings = [];

const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

function read(file) {
  return readFileSync(file, 'utf8');
}

function rel(file) {
  return relative(ROOT, file).split(sep).join('/');
}

function countMatches(text, re) {
  return [...text.matchAll(re)].length;
}

function attr(tag, name) {
  const match = tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, 'i'));
  return match ? match[1] : '';
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function urlToFile(url) {
  const parsed = new URL(url);
  if (parsed.origin !== 'https://ox.ca') return null;
  let pathname = decodeURIComponent(parsed.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  if (!pathname.includes('.')) pathname += '/index.html';
  const file = resolve(SITE, `.${pathname}`);
  if (!file.startsWith(SITE + sep) && file !== SITE) return null;
  return file;
}

function asArray(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function findJsonLdNodes(value, predicate, found = []) {
  if (Array.isArray(value)) {
    for (const item of value) findJsonLdNodes(item, predicate, found);
  } else if (value && typeof value === 'object') {
    if (predicate(value)) found.push(value);
    for (const child of Object.values(value)) findJsonLdNodes(child, predicate, found);
  }
  return found;
}

function checkEvents(parsed, label) {
  const events = findJsonLdNodes(
    parsed,
    (node) => node['@type'] === 'Event' || (Array.isArray(node['@type']) && node['@type'].includes('Event')),
  );

  for (const event of events) {
    const name = typeof event.name === 'string' ? event.name : '(unnamed Event)';
    const prefix = `${label}: Event "${name}"`;

    // These are required for Event rich results.
    for (const field of ['name', 'startDate', 'location']) {
      if (!event[field]) fail(`${prefix} is missing required field "${field}"`);
    }

    for (const location of asArray(event.location)) {
      if (location['@type'] === 'VirtualLocation') {
        if (!location.url) fail(`${prefix} VirtualLocation is missing "url"`);
        if (!['https://schema.org/OnlineEventAttendanceMode', 'https://schema.org/MixedEventAttendanceMode'].includes(event.eventAttendanceMode)) {
          fail(`${prefix} VirtualLocation needs an online or mixed attendance mode`);
        }
      } else {
        if (!location.address) fail(`${prefix} location is missing "address"`);
        if (event.eventAttendanceMode === 'https://schema.org/OnlineEventAttendanceMode') {
          fail(`${prefix} is marked online but its location is not a VirtualLocation`);
        }
      }
    }

    // Search Console treats these as non-critical suggestions, but keeping
    // them complete avoids new Events report warnings after publishing.
    for (const field of ['description', 'endDate', 'eventStatus', 'image', 'organizer', 'performer', 'offers']) {
      if (!event[field]) warn(`${prefix} is missing recommended field "${field}"`);
    }

    if (event.eventStatus && !/^https:\/\/schema\.org\/Event[A-Za-z]+$/.test(event.eventStatus)) {
      fail(`${prefix} has an invalid eventStatus: ${event.eventStatus}`);
    }

    for (const holder of [...asArray(event.organizer), ...asArray(event.performer)]) {
      if (!holder.name) warn(`${prefix} has an organizer or performer without a name`);
    }

    for (const offer of asArray(event.offers)) {
      for (const field of ['price', 'priceCurrency', 'availability']) {
        if (offer[field] === undefined) warn(`${prefix} offer is missing "${field}"`);
      }
    }
  }
}

function checkPage(file, { requireDescription = true, requireOneH1 = true } = {}) {
  if (!existsSync(file)) {
    fail(`${rel(file)}: missing`);
    return null;
  }
  const html = read(file);
  const label = rel(file);
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || html;
  const titles = [...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
  const descriptions = [...head.matchAll(/<meta\b[^>]*name=["']description["'][^>]*>/gi)];
  const canonicals = [...head.matchAll(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi)];
  const h1s = countMatches(html, /<h1\b[^>]*>/gi);
  const lang = html.match(/<html\b[^>]*lang=["']([^"']+)["']/i)?.[1] || '';

  if (titles.length !== 1) fail(`${label}: expected 1 <title>, found ${titles.length}`);
  if (titles.length === 1) {
    const title = titles[0][1].replace(/\s+/g, ' ').trim();
    if (title.length < 10) fail(`${label}: title is too short (${title.length})`);
    if (title.length > 75) warn(`${label}: title is long (${title.length} chars): ${title}`);
  }

  if (requireDescription) {
    if (descriptions.length !== 1) fail(`${label}: expected 1 meta description, found ${descriptions.length}`);
    if (descriptions.length === 1) {
      const description = attr(descriptions[0][0], 'content');
      if (description.length < 50) fail(`${label}: description is too short (${description.length})`);
      if (description.length > 180) warn(`${label}: description is long (${description.length} chars)`);
    }
  }

  if (canonicals.length !== 1) {
    fail(`${label}: expected 1 canonical link, found ${canonicals.length}`);
  } else {
    const href = attr(canonicals[0][0], 'href');
    if (!href.startsWith('https://ox.ca/')) fail(`${label}: canonical is not absolute: ${href}`);
  }

  if (!lang) fail(`${label}: missing <html lang>`);
  if (requireOneH1 && h1s !== 1) fail(`${label}: expected 1 <h1>, found ${h1s}`);

  const ogImages = [...head.matchAll(/<meta\b[^>]*property=["']og:image["'][^>]*>/gi)];
  if (ogImages.length !== 1) {
    fail(`${label}: expected 1 og:image, found ${ogImages.length}`);
  } else {
    const image = attr(ogImages[0][0], 'content');
    if (!image.startsWith('https://ox.ca/')) fail(`${label}: og:image is not absolute: ${image}`);
  }

  for (const key of ['og:image:width', 'og:image:height', 'og:image:alt']) {
    if (!new RegExp(`property=["']${key}["']`, 'i').test(head)) {
      fail(`${label}: missing ${key}`);
    }
  }

  const jsonLd = [...head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  if (jsonLd.length === 0) fail(`${label}: no JSON-LD`);
  for (const [, body] of jsonLd) {
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch (error) {
      fail(`${label}: invalid JSON-LD (${error.message})`);
      continue;
    }
    checkEvents(parsed, label);
  }

  if (html.includes('layout: null')) fail(`${label}: leaked "layout: null" text`);
  return { label, html };
}

function checkSitemap() {
  const file = join(SITE, 'sitemap.xml');
  if (!existsSync(file)) {
    fail('sitemap.xml: missing');
    return [];
  }
  const xml = read(file);
  const locs = [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((m) => decodeEntities(m[1].trim()));
  if (locs.length === 0) fail('sitemap.xml: no <loc> entries');
  if (locs.length > 40) warn(`sitemap.xml: ${locs.length} URLs; keep it small and canonical`);

  const seen = new Set();
  for (const url of locs) {
    if (seen.has(url)) fail(`sitemap.xml: duplicate URL ${url}`);
    seen.add(url);
    if (!url.startsWith('https://ox.ca/')) fail(`sitemap.xml: non-absolute URL ${url}`);
    if (/\/(p|fixing)\//.test(url)) fail(`sitemap.xml: non-content URL ${url}`);
    if (url.includes('/whisper.cpp/')) fail(`sitemap.xml: submodule URL ${url}`);
    if (/\.md($|\?)/.test(url)) fail(`sitemap.xml: markdown URL ${url}`);
    if (/README|AGENTS|one-page/i.test(url)) fail(`sitemap.xml: generated/internal URL ${url}`);
    const target = urlToFile(url);
    if (!target || !existsSync(target)) fail(`sitemap.xml: no built file for ${url}`);
  }
  return locs;
}

function checkRequiredFile(path, label = path) {
  const file = join(SITE, path);
  if (!existsSync(file)) fail(`${label}: missing`);
  return file;
}

if (!existsSync(SITE)) {
  console.error('✗ _site is missing. Run `bundle exec jekyll build` first.');
  process.exit(1);
}

const corePages = [
  join(SITE, 'index.html'),
  join(SITE, 'accessibility', 'index.html'),
  join(SITE, 'presentations', 'index.html'),
  join(SITE, '404.html'),
];

const titles = new Map();
const descriptions = new Map();
for (const file of corePages) {
  const result = checkPage(file);
  if (!result) continue;
  const title = result.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1].replace(/\s+/g, ' ').trim();
  const description = [...result.html.matchAll(/<meta\b[^>]*name=["']description["'][^>]*>/gi)]
    .map((m) => attr(m[0], 'content'))
    .find(Boolean);
  if (title) {
    if (titles.has(title)) fail(`${result.label}: duplicate title with ${titles.get(title)}`);
    titles.set(title, result.label);
  }
  if (description) {
    if (descriptions.has(description)) {
      fail(`${result.label}: duplicate description with ${descriptions.get(description)}`);
    }
    descriptions.set(description, result.label);
  }
}

const sitemapUrls = checkSitemap();
for (const url of sitemapUrls) {
  const file = urlToFile(url);
  if (file && existsSync(file) && !corePages.includes(file)) {
    // Slide decks intentionally use one h1 per slide. Their canonical page
    // still needs a title, description, canonical, social image and JSON-LD.
    const isTalk = url.startsWith('https://ox.ca/presentations/');
    checkPage(file, { requireOneH1: !isTalk });
  }
}

checkRequiredFile('llms.txt');
checkRequiredFile('profile.jsonld');
checkRequiredFile('favicon.ico');
checkRequiredFile('favicon.svg');
checkRequiredFile('apple-touch-icon.png');
checkRequiredFile('media/mike-gifford-social.png');
checkRequiredFile('media/mike-gifford-480.webp');
checkRequiredFile('media/mike-gifford-720.webp');
checkRequiredFile('media/mike-gifford-960.webp');

const profile = join(SITE, 'profile.jsonld');
if (existsSync(profile)) {
  try {
    const parsed = JSON.parse(read(profile));
    if (parsed['@type'] !== 'Person') fail('profile.jsonld: expected @type Person');
    if (!parsed.sameAs || parsed.sameAs.length < 5) fail('profile.jsonld: expected at least 5 sameAs profiles');
  } catch (error) {
    fail(`profile.jsonld: invalid JSON (${error.message})`);
  }
}

const llms = join(SITE, 'llms.txt');
if (existsSync(llms)) {
  const text = read(llms).trimStart();
  if (!text.startsWith('# Mike Gifford')) fail('llms.txt: expected "# Mike Gifford" heading');
  if (!text.includes('https://ox.ca/presentations/')) fail('llms.txt: missing presentations link');
  if (text.includes('{{')) fail('llms.txt: contains unrendered Liquid');
}

for (const warning of warnings) console.warn(`⚠ ${warning}`);
for (const error of errors) console.error(`✗ ${error}`);

if (errors.length > 0) {
  console.error(`\nSEO/AEO check failed: ${errors.length} error(s), ${warnings.length} warning(s).`);
  process.exit(1);
}

console.log(`✓ SEO/AEO check passed: ${corePages.length} core pages, ${sitemapUrls.length} sitemap URLs, 0 errors, ${warnings.length} warning(s).`);
