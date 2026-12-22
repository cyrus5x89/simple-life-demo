import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { check } from '@shopify/theme-check-node';
import { IMAGE_RULES, validateStorefrontImages } from './image-meta.mjs';
import { articles, products, site } from './site-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const docsDir = path.join(root, 'docs');
const themeDir = path.join(root, 'theme');
const csvPath = path.join(root, 'dist', 'shopify-products.csv');
const subpathPrefix = new URL(site.origin).pathname.replace(/\/?$/, '/');

const BANNED_TERMS = [
  'regrowth',
  'regrows',
  'anti-hair loss',
  'stops shedding',
  'activates follicles',
  'alopecia',
  'psoriasis',
  'eczema',
  'dandruff',
  'minoxidil',
  'rogaine',
  'finasteride',
  'detox',
  'mulberry silk',
  'pure silk',
  '2-day',
  'prime shipping',
  'crown affair',
  'ceremonia',
  'jones road',
  'necessaire',
  'oak essentials',
  'kitsch',
  'the ordinary',
  'mielle',
  'ouai',
  'briogeo',
  'my store',
  'happy customers',
  'verified buyer',
  'cjjt',
  'cjyd',
  'cjdropshipping'
];

function walkFiles(dir, ext) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, ext));
    else if (full.endsWith(ext)) out.push(full);
  }
  return out;
}

function luminance(hex) {
  const clean = hex.replace('#', '');
  const nums = [0, 2, 4].map((i) => {
    const c = parseInt(clean.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * nums[0] + 0.7152 * nums[1] + 0.0722 * nums[2];
}

function contrastRatio(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function extractSectionSchema(sectionType) {
  const file = path.join(themeDir, 'sections', `${sectionType}.liquid`);
  if (!fs.existsSync(file)) return null;
  const content = fs.readFileSync(file, 'utf8');
  const match = content.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
  if (!match) return null;
  return JSON.parse(match[1]);
}

function checkSettingsAgainstSchema(settingsObj, schemaSettings, contextLabel, failures) {
  if (!settingsObj || !schemaSettings) return;
  const byId = new Map();
  for (const def of schemaSettings) {
    if (def.id) byId.set(def.id, def);
  }
  for (const [key, val] of Object.entries(settingsObj)) {
    const def = byId.get(key);
    if (!def) {
      failures.push({ check: 'dawn-schema', context: contextLabel, key, message: 'Unknown setting key not in section schema' });
      continue;
    }
    if (def.type === 'select' && Array.isArray(def.options) && typeof val === 'string') {
      const allowed = def.options.map((o) => o.value);
      if (!allowed.includes(val)) {
        failures.push({
          check: 'dawn-schema',
          context: contextLabel,
          key,
          value: val,
          allowed,
          message: 'Invalid enum value for select setting'
        });
      }
    }
  }
}

const failures = [];

// 1. Validate Dawn JSON files parse cleanly AND conform to Dawn v16.2.0 schemas
const settingsDataPath = path.join(themeDir, 'config/settings_data.json');
const settingsSchemaPath = path.join(themeDir, 'config/settings_schema.json');
const jsonFiles = [
  settingsDataPath,
  path.join(themeDir, 'sections/header-group.json'),
  path.join(themeDir, 'sections/footer-group.json'),
  ...walkFiles(path.join(themeDir, 'templates'), '.json')
];
const parsedJson = new Map();
for (const jf of jsonFiles) {
  try {
    parsedJson.set(jf, JSON.parse(fs.readFileSync(jf, 'utf8')));
  } catch (err) {
    failures.push({ check: 'json', file: path.relative(root, jf), message: err.message });
  }
}

// 1b. Validate settings_data.json select enums against settings_schema.json
const settingsData = parsedJson.get(settingsDataPath);
if (settingsData?.current && fs.existsSync(settingsSchemaPath)) {
  const schemaGroups = JSON.parse(fs.readFileSync(settingsSchemaPath, 'utf8'));
  const schemaById = new Map();
  for (const group of schemaGroups) {
    for (const def of group.settings || []) {
      if (def.id) schemaById.set(def.id, def);
    }
  }
  for (const [key, val] of Object.entries(settingsData.current)) {
    const def = schemaById.get(key);
    if (def?.type === 'select' && Array.isArray(def.options) && typeof val === 'string') {
      const allowed = def.options.map((o) => o.value);
      if (!allowed.includes(val)) {
        failures.push({
          check: 'dawn-schema',
          context: 'config/settings_data.json',
          key,
          value: val,
          allowed,
          message: 'Invalid enum value in settings_data.json'
        });
      }
    }
  }
}

// 1c. Validate section & block settings in header-group, footer-group, templates/*.json
const sectionSchemaCache = new Map();
for (const jf of jsonFiles) {
  if (jf === settingsDataPath) continue;
  const doc = parsedJson.get(jf);
  if (!doc?.sections) continue;
  const rel = path.relative(root, jf);
  for (const [secKey, sec] of Object.entries(doc.sections)) {
    if (!sec?.type) continue;
    if (!sectionSchemaCache.has(sec.type)) {
      sectionSchemaCache.set(sec.type, extractSectionSchema(sec.type));
    }
    const schema = sectionSchemaCache.get(sec.type);
    if (!schema) continue;
    checkSettingsAgainstSchema(sec.settings, schema.settings, `${rel}#sections.${secKey}`, failures);
    if (sec.blocks) {
      const blockDefs = new Map((schema.blocks || []).map((b) => [b.type, b]));
      for (const [blkKey, blk] of Object.entries(sec.blocks)) {
        const bDef = blockDefs.get(blk.type);
        if (!bDef) {
          failures.push({
            check: 'dawn-schema',
            context: `${rel}#sections.${secKey}.blocks.${blkKey}`,
            type: blk.type,
            message: 'Unknown block type not in section schema'
          });
          continue;
        }
        checkSettingsAgainstSchema(
          blk.settings,
          bDef.settings,
          `${rel}#sections.${secKey}.blocks.${blkKey}`,
          failures
        );
      }
    }
  }
}

// 2. Expanded compliance scan across built HTML, Dawn JSON, CSV, search index, and preview sources
const htmlFiles = walkFiles(docsDir, '.html');
const scanFiles = [
  ...htmlFiles,
  ...walkFiles(path.join(themeDir, 'templates'), '.json'),
  settingsDataPath,
  path.join(themeDir, 'sections/header-group.json'),
  path.join(themeDir, 'sections/footer-group.json'),
  path.join(root, 'scripts/site-data.mjs'),
  path.join(root, 'scripts/preview-assets/dawn-storefront.css'),
  path.join(root, 'scripts/preview-assets/dawn-storefront.js')
];
if (fs.existsSync(csvPath)) scanFiles.push(csvPath);
const searchIdx = path.join(docsDir, 'assets/search-index.json');
if (fs.existsSync(searchIdx)) scanFiles.push(searchIdx);

for (const file of scanFiles) {
  const text = fs.readFileSync(file, 'utf8').toLowerCase();
  for (const term of BANNED_TERMS) {
    if (text.includes(term)) {
      failures.push({ check: 'compliance', file: path.relative(root, file), term });
    }
  }
}

// 3. Option C WCAG contrast ratios (including --color-accent & --color-border-strong)
const contrastPairs = [
  ['#202A28', '#F7F5EF', 7.0, 'ink on ivory canvas'],
  ['#202A28', '#FFFDF9', 7.0, 'ink on card surface'],
  ['#58615B', '#F7F5EF', 4.5, 'muted on ivory canvas'],
  ['#58615B', '#E5E4DA', 4.5, 'muted on stone band'],
  ['#FFFDF9', '#2F3E39', 7.0, 'white on slate olive CTA'],
  ['#2F3E39', '#F7F5EF', 7.0, 'slate olive on canvas'],
  ['#4A382D', '#EFE5D8', 7.0, 'callout ink on warm tint'],
  ['#6A5035', '#F7F5EF', 4.5, 'accent on ivory canvas'],
  ['#6A5035', '#E5E4DA', 4.5, 'accent on stone band'],
  ['#6A5035', '#FFFDF9', 4.5, 'accent on card surface'],
  ['#76766E', '#F7F5EF', 3.0, 'strong border on ivory canvas'],
  ['#76766E', '#FFFDF9', 3.0, 'strong border on card surface']
];
const contrastResults = contrastPairs.map(([fg, bg, min, label]) => {
  const ratio = Number(contrastRatio(fg, bg).toFixed(2));
  if (ratio < min) failures.push({ check: 'wcag', label, ratio, min });
  return { label, ratio, pass: ratio >= min };
});

// 4. Relative link, srcset (all candidates), subpath 404, single-h1, and zero external font check across HTML files
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const relFile = path.relative(root, file);

  // Single <h1> check
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) {
    failures.push({ check: 'semantics', file: relFile, message: `Expected 1 <h1>, found ${h1Count}` });
  }

  // Self-hosted font privacy check (zero external Google Fonts requests)
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(html)) {
    failures.push({ check: 'privacy', file: relFile, message: 'Unexpected external Google Fonts reference' });
  }

  // Head hygiene: viewport-fit=cover (#25), text-scale (#18), font preloads (#10), and a11y labels (#9)
  if (!/viewport-fit=cover/i.test(html)) {
    failures.push({ check: 'head-meta', file: relFile, message: 'Missing viewport-fit=cover' });
  }
  if (!/<meta\s+name="text-scale"\s+content="scale">/i.test(html)) {
    failures.push({ check: 'head-meta', file: relFile, message: 'Missing <meta name="text-scale" content="scale">' });
  }
  if (!/rel="preload"[^>]+as="font"[^>]+assistant-latin\.woff2[^>]+crossorigin/i.test(html)) {
    failures.push({ check: 'preload', file: relFile, message: 'Missing assistant-latin.woff2 crossorigin preload' });
  }
  if (!/rel="preload"[^>]+as="font"[^>]+libre-baskerville-latin\.woff2[^>]+crossorigin/i.test(html)) {
    failures.push({ check: 'preload', file: relFile, message: 'Missing libre-baskerville-latin.woff2 crossorigin preload' });
  }
  if (/data-cart-trigger[^>]*aria-label=/i.test(html)) {
    failures.push({ check: 'a11y-name', file: relFile, message: 'button.cart-btn should not override visible text with aria-label' });
  }
  if (/aria-label="Enlarge product photo"/i.test(html)) {
    failures.push({ check: 'a11y-name', file: relFile, message: 'gallery__zoom-btn aria-label mismatches visible Zoom label' });
  }
  if (/<img\s+id="lightbox-img"[^>]*\bsrc=/i.test(html)) {
    failures.push({ check: 'lcp-image', file: relFile, message: '#lightbox-img must defer src until opened' });
  }
  if (/class="gallery__thumb[^"]*"[^>]*>\s*<img\b/i.test(html)) {
    failures.push({ check: 'lcp-image', file: relFile, message: 'Gallery thumb must wrap <img> inside responsive <picture>' });
  }

  // BlogPosting ISO 8601 date validation (#12)
  const ldRe = /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let ldMatch;
  while ((ldMatch = ldRe.exec(html)) !== null) {
    try {
      const ld = JSON.parse(ldMatch[1]);
      if (ld?.['@type'] === 'BlogPosting') {
        for (const field of ['datePublished', 'dateModified']) {
          if (typeof ld[field] !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ld[field])) {
            failures.push({ check: 'jsonld-date', file: relFile, field, value: ld[field] });
          }
        }
      }
    } catch (err) {
      failures.push({ check: 'jsonld-parse', file: relFile, message: err.message });
    }
  }

  const attrRe = /(src|href|srcset|imagesrcset)="([^"]+)"/g;
  let match;
  while ((match = attrRe.exec(html)) !== null) {
    const attrName = match[1];
    const candidates =
      attrName === 'srcset' || attrName === 'imagesrcset'
        ? match[2].split(',').map((part) => part.trim().split(/\s+/)[0]).filter(Boolean)
        : [match[2].trim()];

    for (const raw of candidates) {
      if (/^(https?:|mailto:|tel:|#|data:)/.test(raw)) continue;
      const clean = raw.split('#')[0].split('?')[0];
      if (!clean) continue;
      let resolved;
      if (clean.startsWith(subpathPrefix)) {
        resolved = path.join(docsDir, clean.slice(subpathPrefix.length));
      } else {
        resolved = path.resolve(path.dirname(file), clean);
      }
      const isDir = fs.existsSync(resolved) && fs.statSync(resolved).isDirectory();
      const exists = fs.existsSync(resolved) && (!isDir || fs.existsSync(path.join(resolved, 'index.html')));
      if (!exists) {
        failures.push({ check: 'asset', file: relFile, ref: raw });
      }
    }
  }
}

// 4b. Verify CSS url(...) local references, [hidden] guard, and rem-only font sizes (#18)
const builtCssPath = path.join(docsDir, 'assets/dawn-storefront.css');
const cssText = fs.readFileSync(builtCssPath, 'utf8');
if (!/\[hidden\]\s*\{[^}]*display\s*:\s*none\s*!important/i.test(cssText)) {
  failures.push({
    check: 'css-hidden',
    file: 'docs/assets/dawn-storefront.css',
    message: 'Missing global [hidden] { display: none !important; } guard'
  });
}
if (/font-size\s*:\s*\d+(?:\.\d+)?px/i.test(cssText)) {
  failures.push({
    check: 'css-rem',
    file: 'docs/assets/dawn-storefront.css',
    message: 'Found hardcoded px font-size in dawn-storefront.css (must use rem)'
  });
}
const cssUrlRe = /url\((['"]?)([^)'"]+)\1\)/g;
let cssMatch;
while ((cssMatch = cssUrlRe.exec(cssText)) !== null) {
  const raw = cssMatch[2].trim();
  if (/^(https?:|data:|#)/.test(raw)) continue;
  const resolved = path.resolve(path.dirname(builtCssPath), raw.split('?')[0].split('#')[0]);
  if (!fs.existsSync(resolved)) {
    failures.push({ check: 'css-asset', file: 'docs/assets/dawn-storefront.css', ref: raw });
  }
}

// 4c. Verify static JS asset references and search normalization unit checks (#8)
const builtJsPath = path.join(docsDir, 'assets/dawn-storefront.js');
const jsText = fs.readFileSync(builtJsPath, 'utf8');
for (const jsAsset of ['assets/search-index.json']) {
  if (jsText.includes(jsAsset) && !fs.existsSync(path.join(docsDir, jsAsset))) {
    failures.push({ check: 'js-asset', file: 'docs/assets/dawn-storefront.js', ref: jsAsset });
  }
}

const searchFnMatch = jsText.match(
  /function normalizeSearchQuery[\s\S]*?function matchesSearch\(item,\s*rawQuery\)\s*\{[\s\S]*?\n\}/
);
if (!searchFnMatch) {
  failures.push({ check: 'search-unit', message: 'Could not extract matchesSearch from dawn-storefront.js' });
} else if (fs.existsSync(searchIdx)) {
  const searchItems = JSON.parse(fs.readFileSync(searchIdx, 'utf8'));
  const sandbox = {};
  vm.runInNewContext(`${searchFnMatch[0]}; this.matchesSearch = matchesSearch;`, sandbox);
  const runSearch = (q) => searchItems.filter((it) => sandbox.matchesSearch(it, q)).map((it) => it.url);
  for (const q of ['58 mm', '58mm']) {
    const urls = runSearch(q);
    for (const reqUrl of [
      'products/no-mess-scalp-oiling-ritual-kit/',
      'products/precision-scalp-oil-applicator-comb/',
      'pages/how-it-works/',
      'pages/faq/'
    ]) {
      if (!urls.includes(reqUrl)) {
        failures.push({ check: 'search-unit', query: q, missing: reqUrl, got: urls });
      }
    }
    if (urls.includes('products/gentle-22mm-satin-feel-hair-tie/')) {
      failures.push({ check: 'search-unit', query: q, unexpected: 'products/gentle-22mm-satin-feel-hair-tie/' });
    }
  }
  for (const [q, expectedUrl] of [
    ['60 mm', 'products/precision-scalp-oil-applicator-comb/'],
    ['60mm', 'products/precision-scalp-oil-applicator-comb/'],
    ['22 mm', 'products/gentle-22mm-satin-feel-hair-tie/'],
    ['22mm', 'products/gentle-22mm-satin-feel-hair-tie/'],
    ['30 ml', 'products/precision-scalp-oil-applicator-comb/'],
    ['30ml', 'products/precision-scalp-oil-applicator-comb/'],
    ['castor oil', 'blogs/journal/lightweight-oils-vs-thick-castor-oil/']
  ]) {
    const urls = runSearch(q);
    if (!urls.includes(expectedUrl)) {
      failures.push({ check: 'search-unit', query: q, missing: expectedUrl, got: urls });
    }
  }
}

// 4d. Static SEO hygiene: robots.txt, sitemap.xml, and noindex on 404/search/cart (#10)
const robotsPath = path.join(docsDir, 'robots.txt');
const sitemapPath = path.join(docsDir, 'sitemap.xml');
if (!fs.existsSync(robotsPath)) {
  failures.push({ check: 'seo', file: 'docs/robots.txt', message: 'Missing robots.txt' });
} else {
  const robotsTxt = fs.readFileSync(robotsPath, 'utf8');
  if (!robotsTxt.includes(`Sitemap: ${site.origin}/sitemap.xml`)) {
    failures.push({ check: 'seo', file: 'docs/robots.txt', message: 'robots.txt missing Sitemap directive' });
  }
}
if (!fs.existsSync(sitemapPath)) {
  failures.push({ check: 'seo', file: 'docs/sitemap.xml', message: 'Missing sitemap.xml' });
} else {
  const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
  const locs = Array.from(sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
  if (locs.length !== 18) {
    failures.push({ check: 'seo', file: 'docs/sitemap.xml', message: `Expected 18 sitemap URLs, found ${locs.length}` });
  }
  for (const excluded of ['/404.html', '/search/', '/cart/']) {
    if (locs.some((u) => u.endsWith(excluded))) {
      failures.push({ check: 'seo', file: 'docs/sitemap.xml', message: `Utility route ${excluded} must not appear in sitemap.xml` });
    }
  }
}
for (const noindexFile of ['404.html', 'search/index.html', 'cart/index.html']) {
  const fp = path.join(docsDir, noindexFile);
  const content = fs.readFileSync(fp, 'utf8');
  if (!/<meta\s+name="robots"\s+content="noindex">/i.test(content)) {
    failures.push({ check: 'seo', file: `docs/${noindexFile}`, message: 'Missing <meta name="robots" content="noindex">' });
  }
  if (noindexFile === '404.html' && /<link\s+rel="canonical"/i.test(content)) {
    failures.push({ check: 'seo', file: 'docs/404.html', message: '404.html must not emit self-canonical link' });
  }
}

// 5. Image spec (dimensions, presence, key naming) and <= 250 KB budget across theme/, responsive cache, and docs/
const referencedImageKeys = [
  ...products.flatMap((p) => [p.primary_image, p.secondary_image, ...p.gallery.map((g) => g.key)]),
  ...articles.map((a) => a.image)
];
const imageSpecErrors = validateStorefrontImages({
  themeAssetsDir: path.join(themeDir, 'assets'),
  responsiveDir: path.join(__dirname, 'preview-assets', 'responsive'),
  docsAssetsDir: path.join(docsDir, 'assets'),
  referencedKeys: referencedImageKeys
});
failures.push(...imageSpecErrors);

let imageCount = 0;
for (const dir of [path.join(docsDir, 'assets'), path.join(themeDir, 'assets')]) {
  const relDir = path.relative(root, dir);
  for (const name of fs.readdirSync(dir)) {
    if (!/\.(webp|jpe?g|png)$/i.test(name)) continue;
    if (dir.endsWith(path.join('docs', 'assets'))) imageCount += 1;
    const kb = Number((fs.statSync(path.join(dir, name)).size / 1024).toFixed(1));
    if (kb > IMAGE_RULES.maxFileSizeKb) failures.push({ check: 'image-budget', file: `${relDir}/${name}`, kb });
  }
}

// 6. Real Shopify Theme Check on Dawn v16.2.0 theme/
const offenses = await check(themeDir);
const errorOffenses = offenses.filter((o) => o.severity === 0 || o.severity === 'error');
const warnCount = offenses.length - errorOffenses.length;
for (const off of errorOffenses.slice(0, 20)) {
  failures.push({
    check: 'theme-check',
    rule: off.check,
    file: off.uri,
    message: off.message
  });
}

console.log(
  JSON.stringify(
    {
      htmlFiles: htmlFiles.length,
      dawnJsonFiles: jsonFiles.length,
      images: imageCount,
      contrastResults,
      themeCheckErrors: errorOffenses.length,
      themeCheckWarnings: warnCount,
      failures
    },
    null,
    2
  )
);

if (failures.length) process.exit(1);
