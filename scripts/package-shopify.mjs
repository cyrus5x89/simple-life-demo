import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, product } from './site-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const themeDir = path.join(root, 'theme');
const distDir = path.join(root, 'dist');

function csvEscape(value) {
  const s = String(value ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

fs.mkdirSync(distDir, { recursive: true });

const themeZip = path.join(distDir, 'simple-life-theme.zip');
fs.rmSync(themeZip, { force: true });
execFileSync('zip', ['-rq', themeZip, '.', '-x', '*.DS_Store'], { cwd: themeDir });

const bodyHtml = [
  '<p>Apply lightweight scalp oils and watery serums straight to your roots—not your hands. Smooth, rounded comb teeth glide cleanly along part lines with zero batteries and zero mess.</p>',
  '<ul>',
  '<li><strong>Clean, targeted application:</strong> Guides lightweight oils straight to your scalp instead of soaking hair lengths.</li>',
  '<li><strong>Gentle on fine &amp; mature hair:</strong> Rounded roller tips glide without tugging.</li>',
  '<li><strong>Measured &amp; easy to rinse:</strong> Compact 2.3 x 2.3 x 2.4 in refill chamber (30 ml capacity, 15 roller tips + 6 massage teeth) rinses clean in 20 seconds with warm water and mild shampoo.</li>',
  '<li><strong>Honest care note:</strong> Ships dry and empty. Best with lightweight oils (jojoba, diluted rosemary blends) or watery serums; dilute pure thick castor oil first.</li>',
  '</ul>',
  '<p>Tracked US Shipping: 1-3 business days processing plus 4-8 business days delivery. 30-day returns.</p>'
].join('');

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
  'Variant Requires Shipping',
  'Variant Taxable',
  'Image Src',
  'Image Position',
  'Image Alt Text',
  'SEO Title',
  'SEO Description',
  'Status'
];

const rows = product.variants.map((variant, idx) => [
  product.handle,
  idx === 0 ? product.title : '',
  idx === 0 ? bodyHtml : '',
  idx === 0 ? product.vendor : '',
  idx === 0 ? 'Health & Beauty > Personal Care > Hair Care > Hair Combs' : '',
  idx === 0 ? product.type : '',
  idx === 0 ? product.tags : '',
  idx === 0 ? 'TRUE' : '',
  idx === 0 ? 'Option' : '',
  variant.option1,
  variant.sku,
  variant.grams,
  '',
  'continue',
  'manual',
  variant.price_decimal,
  'TRUE',
  'TRUE',
  `${site.origin}/assets/${variant.image}`,
  idx + 1,
  variant.title,
  idx === 0 ? `${product.title} | Simple Life` : '',
  idx === 0 ? product.seo_description : '',
  idx === 0 ? 'draft' : ''
]);

const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n') + '\n';
const csvPath = path.join(distDir, 'shopify-products.csv');
fs.writeFileSync(csvPath, csv, 'utf8');

console.log(JSON.stringify({ themeZip: 'dist/simple-life-theme.zip', productCsv: 'dist/shopify-products.csv' }));
