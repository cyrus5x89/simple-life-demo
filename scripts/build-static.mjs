import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';
import { site, product, pages } from './site-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const themeDir = path.join(root, 'theme');
const outDir = path.join(root, 'docs');

const translations = JSON.parse(fs.readFileSync(path.join(themeDir, 'locales/en.default.json'), 'utf8'));
const settingsData = JSON.parse(fs.readFileSync(path.join(themeDir, 'config/settings_data.json'), 'utf8'));
const settings = { ...settingsData.current };

const schemaRe = /{%\s*schema\s*%}[\s\S]*?{%\s*endschema\s*%}/g;

function getTranslation(key) {
  return String(key)
    .split('.')
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), translations);
}

function makeEngine(prefix) {
  const engine = new Liquid({
    root: [themeDir],
    partials: [path.join(themeDir, 'snippets'), path.join(themeDir, 'sections'), themeDir],
    extname: '.liquid',
    cache: false,
    strictFilters: false,
    strictVariables: false
  });

  engine.registerFilter('asset_url', (value) => {
    const clean = String(value || '').replace(/^\/+/, '');
    return `${prefix}assets/${clean}`;
  });
  engine.registerFilter('stylesheet_tag', (value) => `<link rel="stylesheet" href="${value}">`);
  engine.registerFilter('t', (value) => getTranslation(value) ?? value);
  return engine;
}

function makeRoutes(prefix) {
  return {
    root_url: prefix,
    product_url: `${prefix}products/${product.handle}/`,
    shipping_url: `${prefix}pages/shipping-policy/`,
    refund_url: `${prefix}pages/refund-policy/`,
    privacy_url: `${prefix}pages/privacy-policy/`,
    terms_url: `${prefix}pages/terms-of-service/`,
    contact_url: `${prefix}pages/contact/`
  };
}

async function renderSection(engine, sectionName, sectionSettings, ctx) {
  const filePath = path.join(themeDir, 'sections', `${sectionName}.liquid`);
  const source = fs.readFileSync(filePath, 'utf8').replace(schemaRe, '');
  return engine.parseAndRender(source, { ...ctx, section: { id: sectionName, settings: sectionSettings || {} } });
}

async function renderTemplate({ outRelPath, depth, templateName, pageTitle, pageDescription, pageObj, canonicalPath }) {
  const prefix = depth === 0 ? './' : '../'.repeat(depth);
  const engine = makeEngine(prefix);
  const routes = makeRoutes(prefix);

  const templatePath = path.join(themeDir, 'templates', `${templateName}.json`);
  const templateJson = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

  const ctx = {
    settings,
    routes,
    request: { locale: { iso_code: 'en' }, origin: site.origin },
    template: { name: templateName.split('.')[0] },
    product,
    page: pageObj || null,
    page_title: pageTitle,
    page_description: pageDescription,
    canonical_url: `${site.origin}${canonicalPath}`
  };

  const parts = [];
  for (const key of templateJson.order) {
    const block = templateJson.sections[key];
    parts.push(await renderSection(engine, block.type, block.settings, ctx));
  }

  const layoutSource = fs.readFileSync(path.join(themeDir, 'layout/theme.liquid'), 'utf8');
  const html = await engine.parseAndRender(layoutSource, {
    ...ctx,
    content_for_header: '',
    content_for_layout: parts.join('\n')
  });

  const dest = path.join(outDir, outRelPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html, 'utf8');
}

function copyAssets() {
  const srcAssets = path.join(themeDir, 'assets');
  const destAssets = path.join(outDir, 'assets');
  fs.mkdirSync(destAssets, { recursive: true });
  for (const file of fs.readdirSync(srcAssets)) {
    if (file === '.DS_Store') continue;
    fs.copyFileSync(path.join(srcAssets, file), path.join(destAssets, file));
  }
}

async function main() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  copyAssets();
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');

  await renderTemplate({
    outRelPath: 'index.html',
    depth: 0,
    templateName: 'index',
    pageTitle: 'Simple Life — Precision Scalp Oil Applicator Comb',
    pageDescription: product.seo_description,
    canonicalPath: '/'
  });

  await renderTemplate({
    outRelPath: `products/${product.handle}/index.html`,
    depth: 2,
    templateName: 'product',
    pageTitle: `${product.title} | Simple Life`,
    pageDescription: product.seo_description,
    canonicalPath: `/products/${product.handle}/`
  });

  for (const page of pages) {
    await renderTemplate({
      outRelPath: `pages/${page.handle}/index.html`,
      depth: 2,
      templateName: page.template,
      pageTitle: `${page.title} | Simple Life LLC`,
      pageDescription: page.description,
      pageObj: page,
      canonicalPath: `/pages/${page.handle}/`
    });
  }

  console.log(JSON.stringify({ built: 'docs/', pages: 2 + pages.length }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
