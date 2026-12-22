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

fs.mkdirSync(distDir, { recursive: true });
const themeZip = path.join(distDir, 'simple-life-dawn-theme.zip');
fs.rmSync(themeZip, { force: true });
execFileSync('zip', ['-rq', themeZip, '.', '-x', '*.DS_Store'], { cwd: themeDir });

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

const rows = products.map((p) => [
  p.handle,
  p.title,
  `<p>${p.summary}</p><ul>${p.highlights.map((h) => `<li>${h}</li>`).join('')}</ul><p>${p.care_note}</p>`,
  site.brand_name,
  'Health & Beauty > Personal Care > Hair Care',
  p.type,
  p.tags.join(', '),
  'TRUE',
  'Title',
  'Default Title',
  p.sku,
  p.grams,
  'continue',
  'manual',
  (p.price / 100).toFixed(2),
  p.compare_value ? (p.compare_value / 100).toFixed(2) : '',
  'TRUE',
  'TRUE',
  `${site.origin}/assets/${p.primary_image}.jpg`,
  1,
  p.gallery[0].alt,
  `${p.title} | ${site.brand_name}`,
  p.card_summary,
  'draft'
]);

const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n') + '\n';
fs.writeFileSync(path.join(distDir, 'shopify-products.csv'), csv, 'utf8');
console.log(JSON.stringify({ themeZip: 'dist/simple-life-dawn-theme.zip', products: products.length }));
