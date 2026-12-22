import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from '@shopify/theme-check-node';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const docsDir = path.join(root, 'docs');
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
  'mulberry silk',
  'pure silk',
  '2-day',
  'prime shipping',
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

// 1. Compliance scan across docs/**/*.html and dist/shopify-products.csv
const htmlFiles = walkFiles(docsDir, '.html');
const scanFiles = [...htmlFiles];
if (fs.existsSync(csvPath)) scanFiles.push(csvPath);

for (const file of scanFiles) {
  const text = fs.readFileSync(file, 'utf8').toLowerCase();
  for (const term of BANNED_TERMS) {
    if (text.includes(term)) {
      failures.push({ check: 'compliance', file: path.relative(root, file), term });
    }
  }
}

// 2. WCAG contrast audit
const contrastPairs = [
  ['#2B2623', '#FAF7F2', 7.0, 'ink on canvas'],
  ['#2B2623', '#FFFFFF', 7.0, 'ink on white'],
  ['#59504A', '#FAF7F2', 4.5, 'muted on canvas'],
  ['#59504A', '#EFE9DF', 4.5, 'muted on oat'],
  ['#FFFFFF', '#3E5647', 7.0, 'white on sage CTA'],
  ['#3E5647', '#FAF7F2', 7.0, 'sage link on canvas'],
  ['#FFFFFF', '#824D3F', 4.5, 'white on clay badge'],
  ['#7A3E3E', '#FDF3F2', 4.5, 'callout ink on callout bg']
];

const contrastResults = contrastPairs.map(([fg, bg, min, label]) => {
  const ratio = Number(contrastRatio(fg, bg).toFixed(2));
  if (ratio < min) failures.push({ check: 'wcag', label, ratio, min });
  return { label, ratio, pass: ratio >= min };
});

// 3. Asset integrity + image size budget (<= 250 KB)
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

const assetsDir = path.join(docsDir, 'assets');
const imageBudget = [];
for (const name of fs.readdirSync(assetsDir)) {
  if (!/\.(webp|jpe?g|png)$/i.test(name)) continue;
  const kb = Number((fs.statSync(path.join(assetsDir, name)).size / 1024).toFixed(1));
  imageBudget.push({ name, kb });
  if (kb > 250) failures.push({ check: 'image-budget', name, kb });
}

// 4. Shopify Theme Check
const offenses = await check(path.join(root, 'theme'));
const errorOffenses = offenses.filter((o) => o.severity === 0 || o.severity === 'error');
const warnCount = offenses.length - errorOffenses.length;
for (const off of errorOffenses) {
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
      contrastResults,
      images: imageBudget.length,
      themeCheckErrors: errorOffenses.length,
      themeCheckWarnings: warnCount,
      failures
    },
    null,
    2
  )
);

if (failures.length) process.exit(1);
