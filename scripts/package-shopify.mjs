import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, products } from './site-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const themeDir = path.join(root, 'theme');
const distDir = path.join(root, 'dist');

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function htmlEsc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildBodyHtml(p) {
  const highlights = p.highlights.map((h) => `<li>${htmlEsc(h)}</li>`).join('');
  const specsRows = p.specs
    .map((s) => `<tr><th scope="row">${htmlEsc(s.label)}</th><td>${htmlEsc(s.value)}</td></tr>`)
    .join('');
  return `<p>${htmlEsc(p.summary)}</p><ul>${highlights}</ul><table><tbody>${specsRows}</tbody></table><p>${htmlEsc(p.care_note)}</p>`;
}

fs.mkdirSync(distDir, { recursive: true });
// Clean stale v1 artifact if present
fs.rmSync(path.join(distDir, 'simple-life-theme.zip'), { force: true });

const themeZip = path.join(distDir, 'simple-life-dawn-theme.zip');
fs.rmSync(themeZip, { force: true });
execFileSync(
  'zip',
  [
    '-rq',
    themeZip,
    '.',
    '-x',
    '*.DS_Store',
    'LICENSE.md',
    'README.md',
    'release-notes.md',
    '.gitignore',
    '.prettierrc.json',
    '.theme-check.yml',
    '.github/*',
    'assets/*.jpg',
    'assets/*.jpeg',
    'assets/*.webp'
  ],
  { cwd: themeDir }
);

const headers = [
  'Handle',
  'Title',
  'Body (HTML)',
  'Vendor',
  'Product Category',
  'Type',
  'Tags',
  'Published',
  'Option1 Name',
  'Option1 Value',
  'Variant SKU',
  'Variant Grams',
  'Variant Inventory Tracker',
  'Variant Inventory Policy',
  'Variant Fulfillment Service',
  'Variant Price',
  'Variant Compare At Price',
  'Variant Requires Shipping',
  'Variant Taxable',
  'Image Src',
  'Image Position',
  'Image Alt Text',
  'SEO Title',
  'SEO Description',
  'Status'
];

const rows = [];
for (const p of products) {
  const firstImg = p.gallery[0];
  rows.push([
    p.handle,
    p.title,
    buildBodyHtml(p),
    site.brand_name,
    'Health & Beauty > Personal Care > Hair Care',
    p.type,
    p.tags.join(', '),
    'FALSE',
    'Title',
    'Default Title',
    p.sku,
    p.grams,
    '',
    'continue',
    'manual',
    (p.price / 100).toFixed(2),
    p.compare_value ? (p.compare_value / 100).toFixed(2) : '',
    'TRUE',
    'TRUE',
    `${site.origin}/assets/${firstImg.key}.jpg`,
    1,
    firstImg.alt,
    `${p.title} | ${site.brand_name}`,
    p.card_summary,
    'draft'
  ]);
  for (let i = 1; i < p.gallery.length; i += 1) {
    const g = p.gallery[i];
    const extraRow = new Array(headers.length).fill('');
    extraRow[0] = p.handle;
    extraRow[19] = `${site.origin}/assets/${g.key}.jpg`;
    extraRow[20] = i + 1;
    extraRow[21] = g.alt;
    rows.push(extraRow);
  }
}

const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n') + '\n';
fs.writeFileSync(path.join(distDir, 'shopify-products.csv'), csv, 'utf8');
console.log(JSON.stringify({ themeZip: 'dist/simple-life-dawn-theme.zip', products: products.length, csvRows: rows.length }));
