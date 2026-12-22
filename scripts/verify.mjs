import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from '@shopify/theme-check-node';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const docsDir = path.join(root, 'docs');
const themeDir = path.join(root, 'theme');
const csvPath = path.join(root, 'dist', 'shopify-products.csv');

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

const failures = [];

// 1. Validate Dawn JSON files parse cleanly
const jsonFiles = [
  path.join(themeDir, 'config/settings_data.json'),
  path.join(themeDir, 'sections/header-group.json'),
  path.join(themeDir, 'sections/footer-group.json'),
  ...walkFiles(path.join(themeDir, 'templates'), '.json')
];
for (const jf of jsonFiles) {
  try {
    JSON.parse(fs.readFileSync(jf, 'utf8'));
  } catch (err) {
    failures.push({ check: 'json', file: path.relative(root, jf), message: err.message });
  }
}

// 2. Compliance scan
const htmlFiles = walkFiles(docsDir, '.html');
const scanFiles = [...htmlFiles, ...walkFiles(path.join(themeDir, 'templates'), '.json')];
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

// 3. Option C WCAG contrast ratios
const contrastPairs = [
  ['#202A28', '#F7F5EF', 7.0, 'ink on ivory canvas'],
  ['#202A28', '#FFFDF9', 7.0, 'ink on card surface'],
  ['#58615B', '#F7F5EF', 4.5, 'muted on ivory canvas'],
  ['#58615B', '#E5E4DA', 4.5, 'muted on stone band'],
  ['#FFFDF9', '#2F3E39', 7.0, 'white on slate olive CTA'],
  ['#2F3E39', '#F7F5EF', 7.0, 'slate olive on canvas'],
  ['#4A382D', '#EFE5D8', 7.0, 'callout ink on warm tint']
];
const contrastResults = contrastPairs.map(([fg, bg, min, label]) => {
  const ratio = Number(contrastRatio(fg, bg).toFixed(2));
  if (ratio < min) failures.push({ check: 'wcag', label, ratio, min });
  return { label, ratio, pass: ratio >= min };
});

// 4. Relative link & asset integrity across all 21 HTML files
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const attrRe = /(?:src|href|srcset)="([^"]+)"/g;
  let match;
  while ((match = attrRe.exec(html)) !== null) {
    const raw = match[1].trim().split(' ')[0];
    if (/^(https?:|mailto:|tel:|#|data:)/.test(raw)) continue;
    const clean = raw.split('#')[0].split('?')[0];
    if (!clean) continue;
    const resolved = path.resolve(path.dirname(file), clean);
    const isDir = fs.existsSync(resolved) && fs.statSync(resolved).isDirectory();
    const exists = fs.existsSync(resolved) && (!isDir || fs.existsSync(path.join(resolved, 'index.html')));
    if (!exists) {
      failures.push({ check: 'asset', file: path.relative(root, file), ref: raw });
    }
  }
}

// 5. Image budget <= 250 KB
const assetsDir = path.join(docsDir, 'assets');
let imageCount = 0;
for (const name of fs.readdirSync(assetsDir)) {
  if (!/\.(webp|jpe?g|png)$/i.test(name)) continue;
  imageCount += 1;
  const kb = Number((fs.statSync(path.join(assetsDir, name)).size / 1024).toFixed(1));
  if (kb > 250) failures.push({ check: 'image-budget', name, kb });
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
