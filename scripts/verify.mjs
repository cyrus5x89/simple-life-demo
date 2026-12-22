import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from '@shopify/theme-check-node';
import { site } from './site-data.mjs';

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

  const attrRe = /(src|href|srcset)="([^"]+)"/g;
  let match;
  while ((match = attrRe.exec(html)) !== null) {
    const attrName = match[1];
    const candidates =
      attrName === 'srcset'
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

// 4b. Verify CSS url(...) local references AND [hidden] override guard
const builtCssPath = path.join(docsDir, 'assets/dawn-storefront.css');
const cssText = fs.readFileSync(builtCssPath, 'utf8');
if (!/\[hidden\]\s*\{[^}]*display\s*:\s*none\s*!important/i.test(cssText)) {
  failures.push({
    check: 'css-hidden',
    file: 'docs/assets/dawn-storefront.css',
    message: 'Missing global [hidden] { display: none !important; } guard'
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

// 4c. Verify static JS asset references exist (search-index.json)
const builtJsPath = path.join(docsDir, 'assets/dawn-storefront.js');
const jsText = fs.readFileSync(builtJsPath, 'utf8');
for (const jsAsset of ['assets/search-index.json']) {
  if (jsText.includes(jsAsset) && !fs.existsSync(path.join(docsDir, jsAsset))) {
    failures.push({ check: 'js-asset', file: 'docs/assets/dawn-storefront.js', ref: jsAsset });
  }
}

// 5. Image budget <= 250 KB in both docs/assets and theme/assets
let imageCount = 0;
for (const dir of [path.join(docsDir, 'assets'), path.join(themeDir, 'assets')]) {
  const relDir = path.relative(root, dir);
  for (const name of fs.readdirSync(dir)) {
    if (!/\.(webp|jpe?g|png)$/i.test(name)) continue;
    if (dir.endsWith(path.join('docs', 'assets'))) imageCount += 1;
    const kb = Number((fs.statSync(path.join(dir, name)).size / 1024).toFixed(1));
    if (kb > 250) failures.push({ check: 'image-budget', file: `${relDir}/${name}`, kb });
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
