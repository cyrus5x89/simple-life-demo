import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IMAGE_DIMS, IMAGE_RULES, IMAGE_SPECS, RESPONSIVE_WIDTHS } from './image-meta.mjs';
import { site, products, collections, articles, faqGroups, policies } from './site-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const themeDir = path.join(root, 'theme');
const outDir = path.join(root, 'docs');
const previewAssetsDir = path.join(__dirname, 'preview-assets');
const responsiveCacheDir = path.join(previewAssetsDir, 'responsive');
const INDEXABLE_URLS = [];

// Read real Dawn v16.2.0 config to ensure static build mirrors the Shopify Theme Editor source
const dawnSettings = JSON.parse(fs.readFileSync(path.join(themeDir, 'config/settings_data.json'), 'utf8')).current;
const headerGroup = JSON.parse(fs.readFileSync(path.join(themeDir, 'sections/header-group.json'), 'utf8'));
const announcementText =
  headerGroup.sections['announcement-bar']?.blocks?.['announcement-bar-0']?.settings?.text || site.announcement;

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const safeJsonLd = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')}</script>`;

function breadcrumbJsonLd(crumbs) {
  if (!crumbs || !crumbs.length) return '';
  return safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: c.name,
      item: `${site.origin}${c.path}`
    }))
  });
}

function linkifySupportEmail(text) {
  const escaped = esc(text);
  const emailEsc = esc(site.support_email);
  return escaped.replaceAll(emailEsc, `<a href="mailto:${emailEsc}">${emailEsc}</a>`);
}

const icons = {
  search: (sz = 20) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  bag: (sz = 24) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  menu: (sz = 24) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>`,
  x: (sz = 24) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  check: (sz = 24) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  box: (sz = 20) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>`,
  droplet: (sz = 20) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/><line x1="3" y1="3" x2="21" y2="21"/></svg>`,
  battery: (sz = 20) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="16" height="10" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/><line x1="3" y1="3" x2="21" y2="21"/></svg>`,
  truck: (sz = 20) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 17 16 17 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
  info: (sz = 20) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  zoom: (sz = 20) => `<svg class="icon icon--${sz}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>`,
  chevronDown: () => `<svg class="select-wrap__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`
};

function responsiveSrcset(key, p) {
  const [dimW] = IMAGE_DIMS[key] || [1200, 900];
  return `${p}assets/${key}-240w.webp 240w, ${p}assets/${key}-760w.webp 760w, ${p}assets/${key}.webp ${dimW}w`;
}

function picture(
  key,
  alt,
  {
    w,
    h,
    cls = '',
    lcp = false,
    eager = false,
    hiddenSlide = false,
    sizes = '(min-width: 990px) 564px, (min-width: 750px) 46vw, 94vw',
    fullSrcAttr = false
  } = {},
  p
) {
  const [dimW, dimH] = IMAGE_DIMS[key] || [1200, 900];
  const width = w ?? dimW;
  const height = h ?? dimH;
  const attrs = lcp
    ? 'fetchpriority="high" decoding="async"'
    : eager
      ? 'decoding="async"'
      : hiddenSlide
        ? 'fetchpriority="low" loading="lazy" decoding="async"'
        : 'loading="lazy" decoding="async"';
  const fullAttr = fullSrcAttr ? ` data-full-src="${p}assets/${key}.webp"` : '';
  return `<picture><source srcset="${responsiveSrcset(key, p)}" sizes="${sizes}" type="image/webp"><img src="${p}assets/${key}.jpg" alt="${esc(alt)}" width="${width}" height="${height}" class="${cls}" ${attrs}${fullAttr}></picture>`;
}

function productCard(
  prod,
  order,
  p,
  { showQuickAdd = true, headingTag = 'h3', lcp = false, eager = false, colClass = 'card-col-3' } = {}
) {
  const compareHtml = prod.compare_display
    ? `<span class="product-card__compare price-tabular">${prod.compare_display}</span>`
    : '';
  const badgeHtml = prod.savings_display ? `<span class="tag-plain">${esc(prod.savings_display)}</span>` : '';
  const cardSizes =
    colClass === 'card-col-2'
      ? '(min-width: 990px) 564px, (min-width: 750px) 46vw, 94vw'
      : '(min-width: 990px) 368px, (min-width: 750px) 46vw, 94vw';
  const [secW, secH] = IMAGE_DIMS[prod.secondary_image] || [1000, 1250];
  return `
    <article class="product-card ${colClass}" data-product-card data-product-handle="${esc(prod.handle)}" data-type="${esc(prod.type)}" data-stage="${esc(prod.ritual_stage)}" data-price="${prod.price}" data-order="${order}">
      <a href="${p}products/${prod.handle}/" class="product-card__media" aria-label="View ${esc(prod.title)}" data-hover-alt="${p}assets/${prod.secondary_image}-760w.webp" data-hover-w="${secW}" data-hover-h="${secH}">
        ${picture(prod.primary_image, prod.gallery[0].alt, { cls: 'product-card__img', lcp, eager, sizes: cardSizes }, p)}
      </a>
      <div class="product-card__body">
        <div class="product-card__meta">
          <span>${esc(prod.ritual_stage)}</span>
          ${badgeHtml}
        </div>
        <${headingTag} class="product-card__title"><a href="${p}products/${prod.handle}/">${esc(prod.title)}</a></${headingTag}>
        <p class="product-card__desc">${esc(prod.card_summary)}</p>
        <div class="product-card__specs">
          <span><strong>Best for:</strong> ${esc(prod.best_for)}</span>
          <span><strong>Included:</strong> ${esc(prod.included)}</span>
        </div>
        <div class="product-card__price-row">
          <span class="product-card__price price-tabular">${prod.price_display}</span>
          ${compareHtml}
        </div>
        <div class="product-card__actions">
          ${
            showQuickAdd
              ? `<button type="button" class="btn btn--primary btn--full btn--sm" data-add-product data-handle="${prod.handle}" data-title="${esc(prod.title)}" data-price="${prod.price}" data-image="${prod.primary_image}" aria-label="Add to Cart: ${esc(prod.title)}">Add to Cart</button>`
              : ''
          }
          <a href="${p}products/${prod.handle}/" class="btn btn--secondary btn--full btn--sm" aria-label="View Details: ${esc(prod.title)}">View Details</a>
        </div>
      </div>
    </article>`;
}

function blogCard(article, p, { headingTag = 'h3', colClass = 'card-col-3', lcp = false, eager = false } = {}) {
  const cardSizes =
    colClass === 'card-col-2'
      ? '(min-width: 990px) 564px, (min-width: 750px) 46vw, 94vw'
      : '(min-width: 990px) 368px, (min-width: 750px) 46vw, 94vw';
  return `
    <article class="blog-card ${colClass}" data-article-card data-topic="${esc(article.topic)}">
      <a href="${p}blogs/journal/${article.slug}/" class="blog-card__media">
        ${picture(article.image, article.image_alt, { cls: `blog-card__img${article.image === 'pdp-hand-hold' ? ' img-pos-top' : ''}`, lcp, eager, sizes: cardSizes }, p)}
      </a>
      <div class="blog-card__body">
        <p class="product-card__meta"><span>${esc(article.topic)}</span><span>${esc(article.read_time)}</span></p>
        <${headingTag} class="blog-card__title"><a href="${p}blogs/journal/${article.slug}/">${esc(article.title)}</a></${headingTag}>
        <p class="blog-card__desc">${esc(article.excerpt)}</p>
        <a href="${p}blogs/journal/${article.slug}/" class="inline-link mt-16">Read Guide</a>
      </div>
    </article>`;
}

function layout({
  depth,
  rootPrefix = null,
  title,
  description,
  canonicalPath,
  bodyHtml,
  activeNav = '',
  lcpPreload = null,
  extraJsonLd = '',
  ogType = 'website',
  ogImage = 'og-share.jpg',
  bodyClass = '',
  breadcrumbs = null,
  noindex = false
}) {
  const p = rootPrefix ?? (depth === 0 ? './' : '../'.repeat(depth));
  if (!noindex && canonicalPath) {
    INDEXABLE_URLS.push(`${site.origin}${canonicalPath}`);
  }
  const scheme1 = dawnSettings.color_schemes['scheme-1'].settings;
  const scheme2 = dawnSettings.color_schemes['scheme-2'].settings;
  const scheme3 = dawnSettings.color_schemes['scheme-3'].settings;
  const scheme4 = dawnSettings.color_schemes['scheme-4'].settings;
  const scheme5 = dawnSettings.color_schemes['scheme-5'].settings;

  const navLink = (href, label, key) =>
    `<a href="${p}${href}" class="site-nav__link"${activeNav === key ? ' aria-current="page"' : ''}>${label}</a>`;

  const orgJsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.legal_name,
    url: site.origin,
    email: site.support_email
  });

  const lcpPreloadTag = (() => {
    if (!lcpPreload) return '';
    const key = typeof lcpPreload === 'string' ? lcpPreload : lcpPreload.key;
    const sizes =
      typeof lcpPreload === 'string'
        ? '(min-width: 1024px) 552px, (min-width: 750px) 46vw, 94vw'
        : lcpPreload.sizes;
    return `<link rel="preload" as="image" imagesrcset="${responsiveSrcset(key, p)}" imagesizes="${sizes}" type="image/webp" fetchpriority="high">`;
  })();

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="text-scale" content="scale">
    <meta name="theme-color" content="${scheme3.background}">
    ${noindex ? '<meta name="robots" content="noindex">' : ''}
    ${canonicalPath ? `<link rel="canonical" href="${site.origin}${canonicalPath}">` : ''}
    <link rel="icon" type="image/svg+xml" href="${p}assets/favicon.svg">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta property="og:type" content="${esc(ogType)}">
    <meta property="og:site_name" content="${esc(site.legal_name)}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    ${canonicalPath ? `<meta property="og:url" content="${site.origin}${canonicalPath}">` : ''}
    <meta property="og:image" content="${site.origin}/assets/${esc(ogImage)}">
    <meta name="twitter:card" content="summary_large_image">
    ${lcpPreloadTag}
    <link rel="preload" as="font" href="${p}assets/fonts/assistant-latin.woff2" type="font/woff2" crossorigin>
    <link rel="preload" as="font" href="${p}assets/fonts/libre-baskerville-latin.woff2" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="${p}assets/dawn-storefront.css">
    <style>
      :root {
        --color-canvas: ${scheme1.background};
        --color-surface: ${scheme4.background};
        --color-alt: ${scheme2.background};
        --color-ink: ${scheme1.text};
        --color-primary: ${scheme3.background};
        --color-callout-bg: ${scheme5.background};
        --color-callout-ink: ${scheme5.text};
      }
    </style>
    ${orgJsonLd}
    ${breadcrumbJsonLd(breadcrumbs)}
    ${extraJsonLd}
  </head>
  <body${bodyClass ? ` class="${esc(bodyClass)}"` : ''} data-root-prefix="${p}">
    <a class="skip-link" href="#MainContent">Skip to main content</a>

    <div class="announcement-bar" role="region" aria-label="Store announcements">
      <div class="container announcement-bar__inner">
        <p class="announcement-bar__text">${esc(announcementText)}</p>
      </div>
    </div>

    <header class="site-header">
      <div class="container site-header__inner">
        <button type="button" class="icon-btn site-header__menu-btn" command="show-modal" commandfor="mobile-menu-dialog" data-dialog-open="mobile-menu-dialog" aria-label="Open menu">
          ${icons.menu(24)}
        </button>

        <a href="${p}" class="site-logo">
          <span class="site-logo__mark" aria-hidden="true">SL</span>
          <span class="site-logo__text">${esc(site.brand_name)}</span>
        </a>

        <nav class="site-nav" aria-label="Primary navigation">
          ${navLink('collections/all/', 'Shop', 'shop')}
          ${navLink('pages/how-it-works/', 'How It Works', 'how')}
          ${navLink('blogs/journal/', 'Care Journal', 'journal')}
          ${navLink('pages/about/', 'About', 'about')}
          ${navLink('pages/faq/', 'FAQ', 'faq')}
          ${navLink('pages/contact/', 'Contact', 'contact')}
        </nav>

        <div class="site-header__actions">
          <button type="button" class="icon-btn" command="show-modal" commandfor="search-dialog" data-dialog-open="search-dialog" aria-label="Search store">
            ${icons.search(20)}
          </button>
          <button type="button" class="cart-btn" data-cart-trigger command="show-modal" commandfor="cart-drawer" data-dialog-open="cart-drawer">
            ${icons.bag(24)}
            <span class="cart-btn__label">Cart</span>
            <span class="cart-btn__count" data-cart-count>0</span>
            <span class="sr-only" data-cart-unit> items</span>
          </button>
        </div>
      </div>
    </header>

    <main id="MainContent" tabindex="-1">
      ${bodyHtml}
    </main>

    <footer class="site-footer">
      <div class="container site-footer__grid">
        <div class="site-footer__brand">
          <a href="${p}" class="site-logo mb-16" style="justify-self:start">
            <span class="site-logo__mark" aria-hidden="true">SL</span>
            <span class="site-logo__text">${esc(site.legal_name)}</span>
          </a>
          <p style="font-size:0.875rem;line-height:1.4286;color:var(--color-ink-muted);max-width:44ch;margin-bottom:12px">
            ${esc(site.tagline)} Thoughtful, non-medical tools for fine, mature, and sensitive hair routines.
          </p>
          <p style="font-size:0.875rem;line-height:1.4286">Email: <a href="mailto:${site.support_email}">${site.support_email}</a> <span class="text-muted">(preview placeholder inbox)</span></p>
        </div>

        <div class="site-footer__col">
          <h2 class="site-footer__heading">Shop</h2>
          <ul class="site-footer__list">
            <li><a href="${p}collections/all/">All Ritual Tools</a></li>
            <li><a href="${p}products/no-mess-scalp-oiling-ritual-kit/">Complete Ritual Kit</a></li>
            <li><a href="${p}products/precision-scalp-oil-applicator-comb/">Scalp Oil Applicator Comb</a></li>
            <li><a href="${p}products/gentle-22mm-satin-feel-hair-tie/">22 mm Satin-Feel Hair Tie</a></li>
            <li><a href="${p}cart/">Your Cart</a></li>
          </ul>
        </div>

        <div class="site-footer__col">
          <h2 class="site-footer__heading">Explore</h2>
          <ul class="site-footer__list">
            <li><a href="${p}pages/about/">About Simple Life</a></li>
            <li><a href="${p}pages/how-it-works/">How It Works &amp; Drying</a></li>
            <li><a href="${p}blogs/journal/">Care Journal</a></li>
            <li><a href="${p}pages/faq/">FAQ</a></li>
            <li><a href="${p}search/">Search</a></li>
          </ul>
        </div>

        <div class="site-footer__col site-footer__col--wide">
          <h2 class="site-footer__heading">Policies &amp; Care</h2>
          <ul class="site-footer__list">
            <li><a href="${p}pages/shipping-policy/">Shipping Policy (4&ndash;8 business days US)</a></li>
            <li><a href="${p}pages/refund-policy/">Refund &amp; 30-Day Return Policy</a></li>
            <li><a href="${p}pages/privacy-policy/">Privacy Policy</a></li>
            <li><a href="${p}pages/terms-of-service/">Terms of Service</a></li>
            <li><a href="${p}pages/contact/">Contact Support</a></li>
          </ul>
        </div>
      </div>

      <div class="container site-footer__bottom">
        <p>&copy; 2026 ${esc(site.legal_name)}. All rights reserved.</p>
        <p>Built on Shopify Dawn v16.2.0 architecture &middot; Preview storefront</p>
      </div>
    </footer>

    <dialog id="mobile-menu-dialog" class="drawer-left" closedby="any" aria-labelledby="mobile-menu-title">
      <div class="drawer__header">
        <h2 id="mobile-menu-title" class="drawer__title">Menu</h2>
        <button type="button" class="icon-btn" command="close" commandfor="mobile-menu-dialog" data-dialog-close="mobile-menu-dialog" aria-label="Close menu">${icons.x(24)}</button>
      </div>
      <nav class="drawer__body" aria-label="Mobile navigation">
        <a href="${p}" class="nav-drawer__link">Home</a>
        <a href="${p}collections/all/" class="nav-drawer__link">Shop All Ritual Tools</a>
        <a href="${p}pages/how-it-works/" class="nav-drawer__link">How It Works &amp; Gentle Drying</a>
        <a href="${p}blogs/journal/" class="nav-drawer__link">Care Journal</a>
        <a href="${p}pages/about/" class="nav-drawer__link">About Simple Life</a>
        <a href="${p}pages/faq/" class="nav-drawer__link">FAQ</a>
        <a href="${p}search/" class="nav-drawer__link">Search</a>
        <a href="${p}cart/" class="nav-drawer__link">Your Cart</a>
        <a href="${p}pages/contact/" class="nav-drawer__link">Contact</a>
      </nav>
    </dialog>

    <dialog id="search-dialog" class="modal-box" closedby="any" aria-labelledby="search-dialog-title">
      <div class="drawer__header">
        <h2 id="search-dialog-title" class="drawer__title">Search Simple Life</h2>
        <button type="button" class="icon-btn" command="close" commandfor="search-dialog" data-dialog-close="search-dialog" aria-label="Close search">${icons.x(24)}</button>
      </div>
      <div class="drawer__body">
        <form action="${p}search/" method="get" class="form-stack">
          <div class="form-field">
            <label for="search-modal-input">Search tools, oils, or care guides</label>
            <input id="search-modal-input" name="q" type="search" class="text-input" placeholder="Try: comb, hair tie, castor oil, drying" autocomplete="off" spellcheck="false" autofocus data-search-modal-input>
          </div>
          <button type="submit" class="btn btn--secondary btn--sm" style="align-self:flex-start">View Full Search Results</button>
        </form>
        <div data-search-modal-results aria-live="polite"></div>
      </div>
    </dialog>

    <dialog id="cart-drawer" class="drawer-right" closedby="any" aria-labelledby="cart-drawer-title">
      <div class="drawer__header">
        <h2 id="cart-drawer-title" class="drawer__title">Your Cart</h2>
        <button type="button" class="icon-btn" command="close" commandfor="cart-drawer" data-dialog-close="cart-drawer" aria-label="Close cart">${icons.x(24)}</button>
      </div>
      <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-cart-drawer-status></p>
      <div class="drawer__body">
        <div data-kit-savings-notice class="callout-note" hidden>
          ${icons.info(20)}
          <p data-kit-savings-text></p>
        </div>
        <div data-cart-drawer-items>
          <p class="text-muted">Your cart is currently empty.</p>
        </div>
      </div>
      <div class="drawer__footer" data-cart-drawer-footer hidden>
        <div class="form-field">
          <label for="drawer-order-note" style="font-size:0.875rem;line-height:1.4286">Order note (optional)</label>
          <textarea id="drawer-order-note" name="note" class="textarea-input" rows="2" maxlength="500" placeholder="Gift note or delivery question..." data-cart-note></textarea>
        </div>
        <div class="row-between">
          <span>Subtotal</span>
          <strong class="price-tabular" data-cart-drawer-subtotal>$0.00</strong>
        </div>
        <p style="font-size:0.875rem;line-height:1.4286;color:var(--color-ink-muted)">Tracked US Shipping: 1&ndash;3 business days processing + 4&ndash;8 business days delivery.</p>
        <button type="button" class="btn btn--primary btn--full" data-open-checkout>Proceed to Demo Checkout</button>
        <a href="${p}cart/" class="btn btn--secondary btn--full">View Full Cart Page</a>
      </div>
    </dialog>

    <dialog id="demo-checkout-dialog" class="modal-box" closedby="any" aria-labelledby="demo-checkout-title">
      <div class="drawer__header">
        <h2 id="demo-checkout-title" class="drawer__title">Demo Checkout Summary</h2>
        <button type="button" class="icon-btn" command="close" commandfor="demo-checkout-dialog" data-dialog-close="demo-checkout-dialog" aria-label="Close checkout summary">${icons.x(24)}</button>
      </div>
      <div class="drawer__body">
        <div class="callout-note">
          ${icons.info(20)}
          <p><strong>Storefront preview only.</strong> No payment is collected here. Shop Pay, Apple Pay, and card checkout activate once this Dawn theme connects to the live Simple Life LLC Shopify store.</p>
        </div>
        <div data-checkout-summary class="form-stack"></div>
        <div style="border-top:1px solid var(--color-border);padding-top:16px" class="form-stack">
          <div class="row-between" style="font-size:0.875rem;color:var(--color-ink-muted)"><span>Estimated US Delivery</span><span>4&ndash;8 business days (+1&ndash;3d processing)</span></div>
          <div class="row-between" style="font-size:0.875rem;color:var(--color-ink-muted)"><span>Returns</span><span>30-day return window</span></div>
          <div class="row-between"><strong>Total (before tax)</strong><strong class="price-tabular" data-checkout-total>$0.00</strong></div>
        </div>
        <button type="button" class="btn btn--primary btn--full" data-clear-demo-cart>Clear Demo Cart</button>
        <a href="${p}collections/all/" class="btn btn--secondary btn--full">Continue Browsing Collection</a>
      </div>
    </dialog>

    <div class="toast" data-toast popover="manual" role="status" aria-live="polite" aria-atomic="true" hidden></div>
    <script src="${p}assets/dawn-storefront.js" defer></script>
  </body>
</html>`;
}

function writePage(relPath, html) {
  const dest = path.join(outDir, relPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html, 'utf8');
}

function renderHome() {
  const p = './';
  const body = `
    <section class="banner">
      <div class="banner__media">
        ${picture('brand-hero-wide', 'Calm morning limestone bathroom counter with the compact 58 mm scalp oil applicator comb, amber oil bottle, and oatmeal waffle towel', { w: 1600, h: 900, cls: 'banner__img', lcp: true, sizes: '100vw' }, p)}
        <div class="banner__overlay" aria-hidden="true"></div>
      </div>
      <div class="container banner__wrap">
        <div class="banner__box">
          <p class="eyebrow">Simple Life &middot; Everyday Hair &amp; Scalp Rituals</p>
          <h1 class="h1 banner__title">A calmer pre-wash ritual for scalp, hair, and real mornings.</h1>
          <p class="banner__text">Thoughtful, battery-free tools that help you apply lightweight scalp oils cleanly, hold lengths gently, and dry your hair with less friction.</p>
          <div class="banner__actions">
            <a href="${p}collections/all/" class="btn btn--primary">Explore the Ritual</a>
            <a href="${p}pages/how-it-works/" class="btn btn--secondary">How It Works</a>
          </div>
        </div>
      </div>
    </section>

    <section class="reassurance" aria-label="Store facts">
      <div class="container">
        <ul class="reassurance__list">
          <li class="reassurance__item">${icons.box(20)}<span>Small-batch US shop</span></li>
          <li class="reassurance__item">${icons.droplet(20)}<span>Ships dry and empty</span></li>
          <li class="reassurance__item">${icons.battery(20)}<span>Zero batteries or cords</span></li>
          <li class="reassurance__item">${icons.truck(20)}<span>Tracked US shipping (4&ndash;8 days)</span></li>
        </ul>
      </div>
    </section>

    <section class="section scheme-alt">
      <div class="container rich-text">
        <p class="eyebrow">Why Simple Life LLC</p>
        <h2 class="h2">Everyday hair care should feel quiet, clean, and unhurried.</h2>
        <p>Many women tell us the same thing about scalp oiling: droppers leave greasy fingertips, oil runs down the hair shaft, and bulky tools feel awkward in the hand. We started Simple Life LLC around three straightforward, non-medical essentials with exact dimensions, honest material labels, and zero loud promises.</p>
        <a href="${p}pages/about/" class="btn btn--secondary">Read Our Story</a>
      </div>
    </section>

    <section class="section scheme-canvas">
      <div class="container">
        <div class="section-head section-head--split">
          <div>
            <p class="eyebrow">Choose Your Ritual</p>
            <h2 class="h2">Three purposeful essentials</h2>
            <p class="lead mt-16">Start with the tool you need most—or choose the complete two-piece set and save $12.95 transparently.</p>
          </div>
          <a href="${p}collections/all/" class="btn btn--secondary">View All Products</a>
        </div>
        <div class="grid-cards">
          ${products.map((prod, i) => productCard(prod, i, p)).join('')}
        </div>
      </div>
    </section>

    <section class="section scheme-alt">
      <div class="container">
        <div class="section-head">
          <p class="eyebrow">How It Works</p>
          <h2 class="h2">The ritual in three calm steps</h2>
        </div>
        <div class="grid-cards">
          <article class="info-card card-col-3">
            <div class="info-card__media">${picture('step-refill', 'Hands holding a glass dropper of lightweight oil above the compact 58 mm applicator comb on a marble bathroom vanity', { w: 1200, h: 900, cls: 'info-card__img', sizes: '(min-width: 990px) 368px, (min-width: 750px) 46vw, 94vw' }, p)}</div>
            <div class="info-card__body">
              <p class="eyebrow" style="margin-bottom:0">Step 1</p>
              <h3 class="info-card__title">Prepare and fill</h3>
              <p class="info-card__desc">Add lightweight oil or watery serum into the 30 ml chamber. Keep hair lifted loosely with the gentle 22 mm satin-feel tie.</p>
            </div>
          </article>
          <article class="info-card card-col-3">
            <div class="info-card__media">${picture('hero-vanity', 'Compact champagne-gold scalp oil applicator comb resting cleanly on a sunlit bathroom vanity', { w: 1200, h: 900, cls: 'info-card__img', sizes: '(min-width: 990px) 368px, (min-width: 750px) 46vw, 94vw' }, p)}</div>
            <div class="info-card__body">
              <p class="eyebrow" style="margin-bottom:0">Step 2</p>
              <h3 class="info-card__title">Glide four part lines</h3>
              <p class="info-card__desc">Sweep gently from front to crown with rounded roller tips—measured contact along your scalp, clean fingers.</p>
            </div>
          </article>
          <article class="info-card card-col-3">
            <div class="info-card__media">${picture('step-rinse', 'Hands rinsing the compact applicator comb under warm tap water over a ceramic sink', { w: 1200, h: 900, cls: 'info-card__img', sizes: '(min-width: 990px) 368px, (min-width: 750px) 46vw, 94vw' }, p)}</div>
            <div class="info-card__body">
              <p class="eyebrow" style="margin-bottom:0">Step 3</p>
              <h3 class="info-card__title">Wash, blot &amp; dry softly</h3>
              <p class="info-card__desc">Wash per your oil label, blot with a waffle towel, dry gently on low heat, and rinse the comb in 20 seconds.</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="section scheme-canvas">
      <div class="container split">
        <div class="split__media">${picture('journal-towel-dry', 'Woman blotting damp fine hair softly with an oatmeal waffle towel near morning window light', { w: 1200, h: 900, cls: 'split__img', sizes: '(min-width: 1024px) 552px, 94vw' }, p)}</div>
        <div class="split__body">
          <p class="eyebrow" style="margin-bottom:0">Gentle Drying &amp; After-Care</p>
          <h2 class="h2">What happens after oiling matters just as much.</h2>
          <p>Rough towel friction and blasting high heat can leave fine or mature hair feeling tangled and dry. Our complete five-step routine covers preparation, gentle application, scalp-warm washing, waffle-towel blotting, low-heat drying, and clean storage.</p>
          <a href="${p}pages/how-it-works/" class="btn btn--secondary">Read the 5-Step Care Guide</a>
        </div>
      </div>
    </section>

    <section class="section scheme-surface" style="border-top:1px solid var(--color-border);border-bottom:1px solid var(--color-border)">
      <div class="container split split--reverse">
        <div class="split__media">${picture('pdp-teeth-closeup', 'Close-up of the compact 58 mm applicator comb showing 15 chrome roller tips and 6 black soft teeth', { w: 1000, h: 1250, cls: 'split__img', sizes: '(min-width: 1024px) 552px, 94vw' }, p)}</div>
        <div class="split__body">
          <p class="eyebrow" style="margin-bottom:0">Honest Scale &amp; Construction</p>
          <h2 class="h2">Compact by design—never bulky in your hand.</h2>
          <p>At just 58 &times; 58 &times; 60 mm (roughly egg-sized and 63g), the Precision Applicator Comb sits effortlessly between your fingertips and stands roughly at the shoulder of a standard 30 ml dropper bottle.</p>
          <ul class="fact-list">
            <li class="fact-list__item"><span class="fact-list__label">Dimensions</span><strong>58 &times; 58 &times; 60 mm</strong></li>
            <li class="fact-list__item"><span class="fact-list__label">Dispensing tips</span><strong>15 chrome-finish stainless-steel</strong></li>
            <li class="fact-list__item"><span class="fact-list__label">Massage teeth</span><strong>6 soft matte-black</strong></li>
            <li class="fact-list__item"><span class="fact-list__label">Tank &amp; port</span><strong>30 ml &middot; 16 mm port</strong></li>
          </ul>
          <a href="${p}products/precision-scalp-oil-applicator-comb/" class="btn btn--secondary">See Comb Specifications</a>
        </div>
      </div>
    </section>

    <section class="section scheme-alt">
      <div class="container split">
        <div class="split__media">${picture('about-ritual-table', 'Compact 58 mm applicator comb beside the blush 22 mm satin-feel hair tie and a taller amber oil dropper bottle on cream-veined marble', { w: 1200, h: 900, cls: 'split__img', sizes: '(min-width: 1024px) 552px, 94vw' }, p)}</div>
        <div class="split__body">
          <p class="eyebrow" style="margin-bottom:0">Complete Value</p>
          <h2 class="h2">The Complete Ritual Kit</h2>
          <p>Pair the compact applicator comb ($29.95) with our generous ~100 mm blush-champagne 22 mm satin-feel hair tie ($27.95). Bought separately they total $57.90; together in the Ritual Kit they are $44.95—saving $12.95 with zero hidden fees.</p>
          <a href="${p}products/no-mess-scalp-oiling-ritual-kit/" class="btn btn--primary">View the Ritual Kit &mdash; $44.95</a>
        </div>
      </div>
    </section>

    <section class="section scheme-canvas">
      <div class="container">
        <div class="section-head section-head--split">
          <div>
            <p class="eyebrow">Care Journal</p>
            <h2 class="h2">Practical reading for calmer hair days</h2>
          </div>
          <a href="${p}blogs/journal/" class="btn btn--secondary">View All Guides</a>
        </div>
        <div class="grid-cards">
          ${articles.map((a) => blogCard(a, p)).join('')}
        </div>
      </div>
    </section>

    <section class="section scheme-alt">
      <div class="container container--narrow">
        <div class="section-head">
          <p class="eyebrow">Quick Answers</p>
          <h2 class="h2">Common questions before ordering</h2>
        </div>
        <div class="accordion">
          <details><summary>Does the comb come filled with oil?</summary><div class="accordion__content"><p>No. Every comb ships dry and empty so you can use the lightweight oil or watery serum you already trust.</p></div></details>
          <details><summary>Will pure thick castor oil work?</summary><div class="accordion__content"><p>Pure thick castor oil moves slowly through precision tips. Dilute it with a lighter carrier oil or choose watery serums for smooth flow.</p></div></details>
          <details><summary>How long does US shipping take?</summary><div class="accordion__content"><p>Orders process in 1&ndash;3 business days and arrive in approximately 4&ndash;8 business days within the United States with tracked delivery.</p></div></details>
        </div>
        <p class="mt-24"><a href="${p}pages/faq/" class="inline-link">See all 12 frequently asked questions</a></p>
      </div>
    </section>

    <section class="section scheme-canvas">
      <div class="container rich-text">
        <p class="eyebrow">Journal Dispatch</p>
        <h2 class="h2">Quiet notes for simpler hair rituals</h2>
        <p>Occasional guides on gentle pre-wash care, oil textures, and low-heat drying habits. No spam and no flash-sale noise.</p>
        <form class="newsletter-form" data-newsletter-form novalidate>
          <label for="home-email" class="sr-only">Email address</label>
          <input id="home-email" name="email" type="email" class="text-input" placeholder="you@example.com" autocomplete="email" autocorrect="off" autocapitalize="none" spellcheck="false" aria-describedby="home-email-error" required>
          <button type="submit" class="btn btn--primary">Subscribe</button>
        </form>
        <p id="home-email-error" class="field-error mt-16" data-newsletter-error role="alert"></p>
        <p class="form-status mt-16" data-newsletter-status role="status" aria-live="polite"></p>
      </div>
    </section>`;

  writePage(
    'index.html',
    layout({
      depth: 0,
      title: 'Simple Life — Calm Hair & Scalp Ritual Tools',
      description: 'Thoughtful, battery-free scalp oil applicator comb, gentle 22 mm satin-feel hair tie, and practical pre-wash care guides from Simple Life LLC.',
      canonicalPath: '/',
      bodyHtml: body,
      lcpPreload: { key: 'brand-hero-wide', sizes: '100vw' }
    })
  );
}

function renderCollectionsList() {
  const p = '../';
  const body = `
    <section class="section scheme-canvas">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">Collections</span></nav>
        <h1 class="h1 mb-16">Collections</h1>
        <p class="lead mb-32">Shop calm, everyday tools curated for clean pre-wash scalp care and gentle drying routines.</p>
        <div class="grid-cards">
          <article class="info-card card-col-2">
            <a href="${p}collections/all/" class="info-card__media">${picture('brand-hero-wide', 'Full Hair and Scalp Rituals collection on sunlit limestone', { cls: 'info-card__img', lcp: true }, p)}</a>
            <div class="info-card__body">
              <h2 class="info-card__title"><a href="${p}collections/all/">Hair &amp; Scalp Rituals (3)</a></h2>
              <p class="info-card__desc">Our complete range: the compact applicator comb, gentle 22 mm satin-feel hair tie, and complete ritual kit.</p>
              <a href="${p}collections/all/" class="inline-link mt-16">Browse Collection</a>
            </div>
          </article>
          <article class="info-card card-col-2">
            <a href="${p}products/no-mess-scalp-oiling-ritual-kit/" class="info-card__media">${picture('pdp-ritual-kit', 'No-Mess Scalp Oiling Ritual Kit with the compact applicator comb and blush hair tie on a stone bathroom vanity', { cls: 'info-card__img', eager: true }, p)}</a>
            <div class="info-card__body">
              <h2 class="info-card__title"><a href="${p}products/no-mess-scalp-oiling-ritual-kit/">The Complete Ritual Kit</a></h2>
              <p class="info-card__desc">Pair both essentials together for $44.95 ($57.90 combined value&mdash;save $12.95).</p>
              <a href="${p}products/no-mess-scalp-oiling-ritual-kit/" class="inline-link mt-16">View Ritual Kit</a>
            </div>
          </article>
        </div>
      </div>
    </section>`;
  writePage(
    'collections/index.html',
    layout({
      depth: 1,
      title: 'Collections | Simple Life',
      description: 'Browse Simple Life LLC hair and scalp ritual collections.',
      canonicalPath: '/collections/',
      bodyHtml: body,
      lcpPreload: { key: 'brand-hero-wide', sizes: '(min-width: 990px) 564px, (min-width: 750px) 46vw, 94vw' },
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections/' }
      ]
    })
  );
}

function renderCollectionAll() {
  const p = '../../';
  const col = collections[0];
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><a href="${p}collections/">Collections</a><span>/</span><span aria-current="page">${esc(col.title)}</span></nav>
        <h1 class="h1 mb-16">${esc(col.title)}</h1>
        <p class="lead mb-24">${esc(col.description)}</p>

        <div class="facets" aria-label="Filter and sort products">
          <div class="facets__pills" role="group" aria-label="Filter by product type">
            <button type="button" class="filter-pill" data-filter-pill="all" aria-pressed="true">All (3)</button>
            <button type="button" class="filter-pill" data-filter-pill="Ritual Kit" aria-pressed="false">Ritual Kit</button>
            <button type="button" class="filter-pill" data-filter-pill="Applicator Comb" aria-pressed="false">Applicator Comb</button>
            <button type="button" class="filter-pill" data-filter-pill="Hair Accessory" aria-pressed="false">Hair Accessories</button>
          </div>
          <div class="facets__right">
            <span data-collection-count aria-live="polite">3 products</span>
            <label for="sort-select" class="text-muted">Sort:</label>
            <span class="select-wrap">
              <select id="sort-select" class="select-input" data-sort-select>
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
              ${icons.chevronDown()}
            </span>
          </div>
        </div>

        <div class="grid-cards" data-collection-grid>
          ${products.map((prod, i) => productCard(prod, i, p, { headingTag: 'h2', lcp: i === 0, eager: i > 0 && i < 3 })).join('')}
        </div>
      </div>
    </section>

    <section class="section scheme-alt">
      <div class="container split">
        <div class="split__media">${picture('about-ritual-table', 'Everyday hair care tools arranged on a stone bathroom vanity beside the sink', { cls: 'split__img', sizes: '(min-width: 1024px) 552px, 94vw' }, p)}</div>
        <div class="split__body">
          <p class="eyebrow" style="margin-bottom:0">Not Sure Where to Start?</p>
          <h2 class="h2">See the full 5-step pre-wash &amp; gentle drying guide.</h2>
          <p>Learn which oils flow smoothly through the 15 chrome-finish stainless-steel roller-ball tips, how to section hair calmly, and why waffle-towel blotting makes wash day easier on fine hair.</p>
          <a href="${p}pages/how-it-works/" class="btn btn--secondary">How It Works</a>
        </div>
      </div>
    </section>`;

  writePage(
    'collections/all/index.html',
    layout({
      depth: 2,
      title: 'Hair & Scalp Rituals | Simple Life',
      description: col.description,
      canonicalPath: '/collections/all/',
      bodyHtml: body,
      activeNav: 'shop',
      lcpPreload: { key: products[0].primary_image, sizes: '(min-width: 990px) 368px, (min-width: 750px) 46vw, 94vw' },
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections/' },
        { name: col.title, path: '/collections/all/' }
      ]
    })
  );
}

function renderPdp(prod) {
  const p = '../../';
  const related = prod.related.map((h) => products.find((item) => item.handle === h)).filter(Boolean);
  const compareHtml = prod.compare_display
    ? `<span class="product-card__compare price-tabular" style="font-size:1rem">${prod.compare_display}</span><span class="tag-plain">${esc(prod.savings_display)}</span>`
    : '';

  const upgradeHtml =
    prod.handle === 'precision-scalp-oil-applicator-comb'
      ? `<div class="upgrade-box"><strong>Want the complete two-piece routine?</strong><p>Add the gentle ~100 mm blush 22 mm satin-feel hair tie in the Ritual Kit for $44.95 total ($57.90 combined value&mdash;save $12.95).</p><a href="${p}products/no-mess-scalp-oiling-ritual-kit/" class="inline-link">View the Complete Ritual Kit</a></div>`
      : prod.handle === 'gentle-22mm-satin-feel-hair-tie'
        ? `<div class="upgrade-box"><strong>Pairing with scalp oil?</strong><p>Save $12.95 by getting the tie together with our compact applicator comb in the Ritual Kit ($44.95).</p><a href="${p}products/no-mess-scalp-oiling-ritual-kit/" class="inline-link">View the Complete Ritual Kit</a></div>`
        : '';

  const comparisonTable =
    prod.handle !== 'gentle-22mm-satin-feel-hair-tie'
      ? `
      <section class="section scheme-alt">
        <div class="container container--narrow">
          <div class="section-head">
            <p class="eyebrow">Side-by-Side</p>
            <h2 class="h2">Glass Dropper vs. Precision Applicator Comb</h2>
          </div>
          <div class="table-scroll" tabindex="0" role="region" aria-label="Glass Dropper versus Precision Applicator Comb comparison">
            <table class="specs-table">
              <thead><tr><th scope="col">Detail</th><th scope="col">Traditional Glass Dropper</th><th scope="col">Simple Life Applicator Comb</th></tr></thead>
              <tbody>
                <tr><th scope="row">Where oil lands</th><td>Often coats hair lengths and drips</td><td>Guided straight onto scalp part lines</td></tr>
                <tr><th scope="row">Hands during application</th><td>Oily fingertips needing constant wiping</td><td>Clean, dry fingertip grip on outer dome</td></tr>
                <tr><th scope="row">Flow control</th><td>Squeeze-bulb guesswork</td><td>15 chrome-finish stainless-steel roller-ball tips</td></tr>
                <tr><th scope="row">Cleanup</th><td>Wipe bottle neck</td><td>20-second warm-water rinse via 16 mm port</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>`
      : '';

  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: prod.title,
    sku: prod.sku,
    description: prod.summary,
    image: prod.gallery.map((g) => `${site.origin}/assets/${g.key}.jpg`),
    brand: { '@type': 'Brand', name: site.brand_name },
    offers: {
      '@type': 'Offer',
      url: `${site.origin}/products/${prod.handle}/`,
      priceCurrency: 'USD',
      price: (prod.price / 100).toFixed(2),
      availability: 'https://schema.org/InStock'
    }
  });

  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="${p}">Home</a><span>/</span>
          <a href="${p}collections/all/">Hair &amp; Scalp Rituals</a><span>/</span>
          <span aria-current="page">${esc(prod.title)}</span>
        </nav>

        <div class="pdp">
          <div class="pdp__media" data-gallery data-gallery-title="${esc(prod.short_title)}">
            <div class="gallery__stage">
              ${prod.gallery
                .map(
                  (g, i) => `
                  <div data-gallery-slide="${i}"${i === 0 ? '' : ' hidden'}>
                    ${picture(g.key, g.alt, { cls: 'gallery__img', lcp: i === 0, hiddenSlide: i > 0, sizes: '(min-width: 1024px) 552px, (min-width: 750px) 46vw, 94vw', fullSrcAttr: true }, p)}
                  </div>`
                )
                .join('')}
              <button type="button" class="gallery__zoom-btn" data-lightbox-open aria-label="Zoom product photo">
                ${icons.zoom(20)}<span>Zoom</span>
              </button>
            </div>
            <div class="gallery__thumbs" style="--thumb-count:${prod.gallery.length}" role="group" aria-label="Product gallery views">
              ${prod.gallery
                .map((g, i) => {
                  const [tw, th] = IMAGE_DIMS[g.key] || [1000, 1250];
                  const thumbH = Math.round((120 * th) / tw);
                  return `
                  <button type="button" class="gallery__thumb${i === 0 ? ' is-active' : ''}" data-gallery-thumb="${i}" aria-pressed="${i === 0}" aria-label="Show photo ${i + 1} of ${prod.gallery.length}: ${esc(g.alt)}">
                    <picture><source srcset="${p}assets/${g.key}-240w.webp" type="image/webp"><img src="${p}assets/${g.key}.jpg" alt="" width="120" height="${thumbH}" loading="lazy" decoding="async"></picture>
                  </button>`;
                })
                .join('')}
            </div>
          </div>

          <div class="pdp__info" data-pdp-buybox>
            <p class="eyebrow" style="margin-bottom:0">${esc(site.brand_name)} &middot; ${esc(prod.ritual_stage)}</p>
            <h1 class="h1">${esc(prod.title)}</h1>
            <div class="pdp__price-row">
              <span class="pdp__price price-tabular">${prod.price_display}</span>
              ${compareHtml}
            </div>
            <p class="pdp__summary">${esc(prod.summary)}</p>

            <div class="form-field">
              <span id="pdp-qty-label" style="font-size:0.875rem;font-weight:600">Quantity</span>
              <div class="qty-picker" role="group" aria-labelledby="pdp-qty-label">
                <button type="button" class="qty-btn" data-pdp-qty-dec aria-label="Decrease quantity">-</button>
                <span class="qty-val" data-pdp-qty aria-live="polite" aria-atomic="true">1</span>
                <button type="button" class="qty-btn" data-pdp-qty-inc aria-label="Increase quantity">+</button>
              </div>
            </div>

            <button type="button" class="btn btn--primary btn--full" data-add-product data-sticky-sentinel data-handle="${prod.handle}" data-title="${esc(prod.title)}" data-price="${prod.price}" data-image="${prod.primary_image}">
              Add to Cart &mdash; ${prod.price_display}
            </button>

            <p style="font-size:0.875rem;line-height:1.4286;color:var(--color-ink-muted);display:inline-flex;align-items:center;gap:8px">
              ${icons.truck(20)}<span>Tracked US shipping (4&ndash;8 business days + 1&ndash;3d processing) &middot; 30-day returns</span>
            </p>

            ${upgradeHtml}

            <ul class="check-list">
              ${prod.highlights.map((h) => `<li class="check-list__item">${icons.check(24)}<span>${esc(h)}</span></li>`).join('')}
            </ul>

            <div class="callout-note">
              ${icons.info(20)}
              <p><strong>Care Note:</strong> ${esc(prod.care_note)}</p>
            </div>

            <div class="table-scroll" tabindex="0" role="region" aria-label="Product specifications">
              <table class="specs-table" aria-label="Product specifications">
                <tbody>
                  ${prod.specs.map((s) => `<tr><th scope="row">${esc(s.label)}</th><td>${esc(s.value)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>

            <div class="accordion">
              <details><summary>What&apos;s Included &amp; Exact Size</summary><div class="accordion__content"><p>${esc(prod.tabs.included)}</p></div></details>
              <details><summary>How to Use &amp; Clean</summary><div class="accordion__content"><p>${esc(prod.tabs.care)}</p></div></details>
              <details><summary>Materials &amp; Honest Disclosures</summary><div class="accordion__content"><p>${esc(prod.tabs.materials)}</p></div></details>
              <details><summary>Shipping &amp; 30-Day Returns</summary><div class="accordion__content"><p>${esc(prod.tabs.shipping)}</p></div></details>
            </div>
          </div>
        </div>
      </div>
    </section>

    ${comparisonTable}

    <section class="section scheme-canvas">
      <div class="container">
        <div class="section-head">
          <p class="eyebrow">Complete Your Setup</p>
          <h2 class="h2">Pair with your ritual</h2>
        </div>
        <div class="grid-cards">
          ${related.map((item, i) => productCard(item, i, p, { colClass: 'card-col-2' })).join('')}
        </div>
      </div>
    </section>

    <div class="sticky-atc" data-sticky-atc hidden>
      <div class="sticky-atc__info">
        <span class="sticky-atc__title">${esc(prod.short_title)}</span>
        <span class="sticky-atc__price price-tabular">${prod.price_display}</span>
      </div>
      <button type="button" class="btn btn--primary btn--sm" data-add-product data-sticky-atc-btn data-handle="${prod.handle}" data-title="${esc(prod.title)}" data-price="${prod.price}" data-image="${prod.primary_image}" aria-label="Add to Cart: ${esc(prod.title)}">Add to Cart</button>
    </div>

    <dialog id="lightbox-dialog" class="lightbox-modal" closedby="any" aria-labelledby="lightbox-title">
      <div class="drawer__header">
        <h2 id="lightbox-title" class="drawer__title">${esc(prod.short_title)} (1 of ${prod.gallery.length})</h2>
        <button type="button" class="icon-btn" command="close" commandfor="lightbox-dialog" data-dialog-close="lightbox-dialog" aria-label="Close zoom view">${icons.x(24)}</button>
      </div>
      <img id="lightbox-img" class="lightbox-modal__img" alt="">
      <div class="lightbox-modal__footer">
        <button type="button" class="btn btn--secondary btn--sm" data-lightbox-prev aria-label="Previous product photo">Previous</button>
        <span class="text-muted" style="font-size:0.875rem;line-height:1.4286" data-lightbox-counter aria-live="polite">1 / ${prod.gallery.length}</span>
        <button type="button" class="btn btn--secondary btn--sm" data-lightbox-next aria-label="Next product photo">Next</button>
      </div>
    </dialog>`;

  writePage(
    `products/${prod.handle}/index.html`,
    layout({
      depth: 2,
      title: `${prod.title} | Simple Life`,
      description: prod.card_summary,
      canonicalPath: `/products/${prod.handle}/`,
      bodyHtml: body,
      lcpPreload: { key: prod.primary_image, sizes: '(min-width: 1024px) 552px, (min-width: 750px) 46vw, 94vw' },
      extraJsonLd: jsonLd,
      ogType: 'product',
      ogImage: `${prod.primary_image}.jpg`,
      bodyClass: 'has-sticky-atc',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Hair & Scalp Rituals', path: '/collections/all/' },
        { name: prod.title, path: `/products/${prod.handle}/` }
      ]
    })
  );
}

function renderCartPage() {
  const p = '../';
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">Your Cart</span></nav>
        <h1 class="h1 mb-24">Your Cart</h1>

        <div data-kit-savings-notice class="callout-note mb-24" hidden>
          ${icons.info(20)}
          <p data-kit-savings-text><strong>Helpful value note:</strong> You have both the Precision Comb ($29.95) and the 22 mm Hair Tie ($27.95) in your cart ($57.90 combined). We never alter your cart automatically, though the <a href="${p}products/no-mess-scalp-oiling-ritual-kit/">Complete Ritual Kit</a> pairs both for <strong>$44.95</strong> (save $12.95).</p>
        </div>

        <div data-cart-page-empty class="section--compact" style="text-align:center;border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface);padding:48px 24px">
          <h2 class="h2 mb-16">Your cart is currently empty.</h2>
          <p class="lead mb-24" style="margin-inline:auto">Explore our three calm, battery-free essentials for pre-wash scalp care and gentle hair holds.</p>
          <a href="${p}collections/all/" class="btn btn--primary" data-empty-cart-cta>Explore the Ritual</a>
        </div>

        <div class="cart-layout" data-cart-page-summary hidden>
          <div class="cart-layout__items" data-cart-page-items></div>
          <aside class="cart-layout__summary" aria-label="Order summary">
            <h2 class="h3">Order Summary</h2>
            <div class="row-between"><span>Subtotal</span><strong class="price-tabular" data-cart-page-subtotal>$0.00</strong></div>
            <p style="font-size:0.875rem;line-height:1.4286;color:var(--color-ink-muted)">Tracked US shipping: 1&ndash;3 business days processing + 4&ndash;8 business days delivery. 30-day returns on clean, dry, empty, unused items.</p>
            <div class="form-field">
              <label for="cart-order-note">Order note (optional)</label>
              <textarea id="cart-order-note" name="note" class="textarea-input" rows="3" maxlength="500" placeholder="Gift note or delivery question..." data-cart-note></textarea>
            </div>
            <button type="button" class="btn btn--primary btn--full" data-open-checkout>Proceed to Demo Checkout</button>
            <a href="${p}collections/all/" class="btn btn--secondary btn--full">Continue Shopping</a>
          </aside>
        </div>
      </div>
    </section>

    <section class="section scheme-alt" data-cart-upsell-section>
      <div class="container">
        <div class="section-head"><p class="eyebrow">Add to Your Routine</p><h2 class="h2">Complete your ritual</h2></div>
        <div class="grid-cards" data-cart-upsell-grid>${products.map((prod, i) => productCard(prod, i, p)).join('')}</div>
      </div>
    </section>`;

  writePage(
    'cart/index.html',
    layout({
      depth: 1,
      title: 'Your Cart | Simple Life',
      description: 'Review your Simple Life LLC scalp and hair ritual order.',
      canonicalPath: '/cart/',
      bodyHtml: body,
      noindex: true,
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Your Cart', path: '/cart/' }
      ]
    })
  );
}

function renderAbout() {
  const p = '../../';
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">About Simple Life</span></nav>
        <div class="split">
          <div class="split__body">
            <p class="eyebrow" style="margin-bottom:0">About Simple Life LLC</p>
            <h1 class="h1">Calm tools for real mornings—without the noise.</h1>
            <p>Simple Life LLC is a small US wellness shop created for women who want straightforward, trustworthy hair and scalp care tools without hype, cords, or confusing 10-step regimens.</p>
            <p>We measure every item honestly, disclose that our Precision Scalp Oil Applicator Comb ships dry and empty without oil, and write practical guides covering everything from light oil compatibility to gentle towel drying.</p>
          </div>
          <div class="split__media">${picture('about-ritual-table', 'Cream-veined marble bathroom vanity with the compact 58 mm applicator comb beside the blush hair tie and a taller amber oil dropper bottle', { w: 1200, h: 900, cls: 'split__img', lcp: true, sizes: '(min-width: 1024px) 552px, 94vw' }, p)}</div>
        </div>
      </div>
    </section>

    <section class="section scheme-alt">
      <div class="container">
        <div class="section-head"><p class="eyebrow">Our Principles</p><h2 class="h2">What guides every item we carry</h2></div>
        <div class="grid-cards">
          <div class="info-card card-col-4"><div class="info-card__body"><h3 class="info-card__title">Calm</h3><p class="info-card__desc">Quiet forms and unhurried daily habits designed to blend into a real bathroom counter.</p></div></div>
          <div class="info-card card-col-4"><div class="info-card__body"><h3 class="info-card__title">Practical</h3><p class="info-card__desc">Manual, battery-free mechanics that rinse clean in seconds with warm water.</p></div></div>
          <div class="info-card card-col-4"><div class="info-card__body"><h3 class="info-card__title">Transparent</h3><p class="info-card__desc">Exact millimeter sizes, accurate satin-feel labeling, and realistic 4&ndash;8 day US delivery windows.</p></div></div>
          <div class="info-card card-col-4"><div class="info-card__body"><h3 class="info-card__title">Small-Batch</h3><p class="info-card__desc">A focused three-SKU range chosen to work together rather than cluttering your shelf.</p></div></div>
        </div>
      </div>
    </section>

    <section class="section scheme-canvas">
      <div class="container container--narrow prose">
        <h2 class="h2">What Simple Life does not claim</h2>
        <p>Trust starts with clear boundaries. We believe you deserve honest descriptions before placing an order:</p>
        <ul>
          <li>We do not make medical claims or sell devices as treatments for hair loss or scalp conditions.</li>
          <li>We do not publish fabricated customer reviews, artificial countdown timers, or inflated compare-at prices.</li>
          <li>We do not print unverified fiber percentages on textiles before documentation is confirmed.</li>
        </ul>
        <p class="mt-16"><a href="${p}pages/how-it-works/" class="btn btn--secondary">Explore Our 5-Step Care Guide</a></p>
      </div>
    </section>`;

  writePage(
    'pages/about/index.html',
    layout({
      depth: 2,
      title: 'About Simple Life LLC | Calm Everyday Hair Care',
      description: 'Learn why Simple Life LLC focuses on small-batch, non-medical scalp and hair ritual tools with honest specifications.',
      canonicalPath: '/pages/about/',
      bodyHtml: body,
      activeNav: 'about',
      lcpPreload: { key: 'about-ritual-table', sizes: '(min-width: 1024px) 552px, 94vw' },
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'About Simple Life', path: '/pages/about/' }
      ]
    })
  );
}

function renderHowItWorks() {
  const p = '../../';
  const steps = [
    {
      num: 'Step 1 · Prepare',
      title: 'Choose a lightweight oil and section softly',
      text: 'Draw a lightweight oil (jojoba, grapeseed, or a diluted rosemary blend) or watery scalp serum into a glass dropper and fill the compact 30 ml chamber. Gather lower lengths loosely with a generous 22 mm satin-feel hair tie to keep shoulders clear.',
      img: 'step-refill',
      alt: 'Hands holding a glass dropper of pale botanical oil poised cleanly above the compact applicator comb on a cream marble bathroom counter'
    },
    {
      num: 'Step 2 · Apply',
      title: 'Glide gently along four part lines',
      text: 'Pinch the egg-sized 58 mm dome lightly between fingertips and sweep from front to crown along four simple part lines. Let the 15 chrome-finish stainless-steel roller-ball tips do the work with feather-light pressure—never scrub or tug fine hair.',
      img: 'pdp-hand-hold',
      alt: 'Woman gliding the compact champagne-gold comb smoothly along her center hair part',
      portrait: true
    },
    {
      num: 'Step 3 · Wash & Rinse',
      title: 'Cleanse gently in warm—not hot—water',
      text: 'Wait for the time listed on your chosen oil bottle. Emulsify mild shampoo with warm water in your palms first, massage your scalp gently with fingertips, and apply conditioner only from mid-length to ends. Rinse the empty comb under warm tap water with a drop of mild shampoo for 20 seconds right after.',
      img: 'step-rinse',
      alt: 'Hands rinsing the compact applicator comb under warm tap water over a ceramic sink'
    },
    {
      num: 'Step 4 · Dry Gently',
      title: 'Blot with a waffle towel and finish on low heat',
      text: 'Wet hair tangles easily under rough rubbing. Press excess water gently between folds of a soft waffle-weave cotton towel, detangle slowly from the bottom up with a wide-tooth comb, and use a low or cool dryer setting held about six inches away.',
      img: 'journal-towel-dry',
      alt: 'Hands gently blotting damp fine hair with an oatmeal waffle-weave cotton towel'
    },
    {
      num: 'Step 5 · Air-Dry & Store',
      title: 'Keep clean and dry between calm mornings',
      text: 'Shake off excess water after rinsing, stand the comb upside down on a clean towel edge until dry, and store it dry on your bathroom vanity ready for your next pre-wash ritual.',
      img: 'hero-vanity',
      alt: 'Compact champagne-gold applicator comb resting dry on a folded white cotton hand towel on a cream marble bathroom vanity'
    }
  ];

  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">How It Works &amp; Gentle Drying</span></nav>
        <p class="eyebrow">Step-by-Step Care Guide</p>
        <h1 class="h1 mb-16">How to oil, wash, and dry gently in five calm steps.</h1>
        <p class="lead">Everything you need for a clean, unhurried pre-wash routine—from choosing the right oil viscosity to gentle towel blotting and low-heat drying.</p>
      </div>
    </section>

    ${steps
      .map(
        (st, idx) => `
      <section class="section--compact ${idx % 2 === 1 ? 'scheme-alt' : 'scheme-canvas'}">
        <div class="container split${idx % 2 === 1 ? ' split--reverse' : ''}">
          <div class="split__media">${picture(st.img, st.alt, { cls: `split__img${st.portrait ? ' img-pos-top' : ''}`, lcp: idx === 0, sizes: '(min-width: 1024px) 552px, 94vw' }, p)}</div>
          <div class="split__body">
            <p class="eyebrow" style="margin-bottom:0">${esc(st.num)}</p>
            <h2 class="h2">${esc(st.title)}</h2>
            <p>${esc(st.text)}</p>
          </div>
        </div>
      </section>`
      )
      .join('')}

    <section class="section scheme-surface" style="border-top:1px solid var(--color-border)">
      <div class="container container--narrow">
        <h2 class="h2 mb-16">Oil Compatibility Quick Table</h2>
        <p class="lead mb-24">Precision roller-ball tips work best with thin, pourable liquids.</p>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Oil compatibility quick table">
          <table class="specs-table">
            <thead><tr><th scope="col">Liquid Type</th><th scope="col">Flow Rating</th><th scope="col">Tip</th></tr></thead>
            <tbody>
              <tr><th scope="row">Watery scalp serums</th><td>Smooth &amp; even</td><td>Ideal straight into chamber</td></tr>
              <tr><th scope="row">Jojoba, grapeseed, squalane</th><td>Smooth &amp; measured</td><td>Light pressure along part lines</td></tr>
              <tr><th scope="row">Diluted rosemary oil blends</th><td>Smooth</td><td>Rinse with mild shampoo after use</td></tr>
              <tr><th scope="row">Pure unblended castor oil</th><td>Slow / thick</td><td>Dilute with lighter carrier oil first</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout-note mt-24">
          ${icons.info(20)}
          <p>Stop using any cosmetic oil if skin irritation occurs. Simple Life applicator combs ship completely dry and empty and are not medical devices.</p>
        </div>
      </div>
    </section>`;

  writePage(
    'pages/how-it-works/index.html',
    layout({
      depth: 2,
      title: 'How It Works & Gentle Drying Guide | Simple Life',
      description: 'Complete 5-step guide to pre-wash scalp oiling, warm-water washing, waffle-towel blotting, low-heat drying, and cleaning.',
      canonicalPath: '/pages/how-it-works/',
      bodyHtml: body,
      activeNav: 'how',
      lcpPreload: { key: 'step-refill', sizes: '(min-width: 1024px) 552px, 94vw' },
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'How It Works & Gentle Drying', path: '/pages/how-it-works/' }
      ]
    })
  );
}

function renderFaq() {
  const p = '../../';
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container container--narrow">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">FAQ</span></nav>
        <p class="eyebrow">Help Center</p>
        <h1 class="h1 mb-16">Frequently Asked Questions</h1>
        <p class="lead mb-32">Honest answers about dimensions, oil textures, gentle drying habits, materials, shipping, and 30-day returns.</p>
        ${faqGroups
          .map(
            (group, gIdx) => `
          <div class="mb-32">
            <h2 class="h2 mb-16" style="font-size:1.5rem;line-height:1.3333">${esc(group.title)}</h2>
            <div class="accordion">
              ${group.items
                .map(
                  (item, iIdx) => `
                <details${gIdx === 0 && iIdx === 0 ? ' open' : ''}>
                  <summary>${esc(item.q)}</summary>
                  <div class="accordion__content"><p>${linkifySupportEmail(item.a)}</p></div>
                </details>`
                )
                .join('')}
            </div>
          </div>`
          )
          .join('')}
        <div class="upgrade-box">
          <strong>Still have a question?</strong>
          <p>Reach out to Simple Life LLC anytime and we will be glad to help.</p>
          <a href="${p}pages/contact/" class="inline-link">Contact Support</a>
        </div>
      </div>
    </section>`;

  const faqJsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqGroups.flatMap((g) =>
      g.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a }
      }))
    )
  });

  writePage(
    'pages/faq/index.html',
    layout({
      depth: 2,
      title: 'Frequently Asked Questions | Simple Life LLC',
      description: 'Answers about applicator comb sizing, oil compatibility, cleaning, drying habits, shipping, and 30-day returns.',
      canonicalPath: '/pages/faq/',
      bodyHtml: body,
      activeNav: 'faq',
      extraJsonLd: faqJsonLd,
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'FAQ', path: '/pages/faq/' }
      ]
    })
  );
}

function renderBlog() {
  const p = '../../';
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">Care Journal</span></nav>
        <p class="eyebrow">Simple Life Care Journal</p>
        <h1 class="h1 mb-16">Calm reading for everyday hair care</h1>
        <p class="lead mb-24">Practical, non-medical guides on pre-wash oiling, light oil compatibility, and low-friction towel and heat drying habits.</p>
        <div class="facets" style="border-top:1px solid var(--color-border)">
          <div class="facets__pills" role="group" aria-label="Filter journal by topic">
            <button type="button" class="filter-pill" data-topic-pill="all" aria-pressed="true">All Guides</button>
            <button type="button" class="filter-pill" data-topic-pill="Pre-Wash Routine" aria-pressed="false">Pre-Wash Routine</button>
            <button type="button" class="filter-pill" data-topic-pill="Oil Compatibility" aria-pressed="false">Oil Compatibility</button>
            <button type="button" class="filter-pill" data-topic-pill="Gentle Drying" aria-pressed="false">Gentle Drying</button>
          </div>
        </div>
        <div class="grid-cards" data-blog-grid>
          ${articles.map((a, i) => blogCard(a, p, { headingTag: 'h2', lcp: i === 0, eager: i > 0 && i < 3 })).join('')}
        </div>
      </div>
    </section>`;

  writePage(
    'blogs/journal/index.html',
    layout({
      depth: 2,
      title: 'Care Journal | Simple Life',
      description: 'Practical guides on scalp oiling, lightweight oils, and gentle drying routines for fine and mature hair.',
      canonicalPath: '/blogs/journal/',
      bodyHtml: body,
      activeNav: 'journal',
      lcpPreload: { key: articles[0].image, sizes: '(min-width: 990px) 368px, (min-width: 750px) 46vw, 94vw' },
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Care Journal', path: '/blogs/journal/' }
      ]
    })
  );
}

function renderArticle(article) {
  const p = '../../../';
  const rec = products.find((item) => item.handle === article.recommended_product) || products[0];
  const others = articles.filter((a) => a.slug !== article.slug);
  const body = `
    <article class="section--compact scheme-canvas">
      <div class="container container--narrow prose">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="${p}">Home</a><span>/</span>
          <a href="${p}blogs/journal/">Care Journal</a><span>/</span>
          <span aria-current="page">${esc(article.topic)}</span>
        </nav>
        <p class="eyebrow" style="margin-bottom:0">${esc(article.topic)} &middot; ${esc(article.read_time)}</p>
        <h1 class="h1">${esc(article.title)}</h1>
        <p class="text-muted" style="font-size:0.875rem">Published <time datetime="${esc(article.date_iso)}">${esc(article.date)}</time> &middot; Updated <time datetime="${esc(site.last_updated_iso)}">${esc(site.last_updated)}</time> &middot; By Simple Life LLC</p>
        ${picture(article.image, article.image_alt, { cls: 'article-hero', lcp: true, sizes: '(min-width: 820px) 736px, 94vw' }, p)}
        <p class="lead">${esc(article.excerpt)}</p>
        ${article.sections
          .map((sec) => `<h2>${esc(sec.heading)}</h2>${sec.body.map((para) => `<p>${esc(para)}</p>`).join('')}`)
          .join('')}
        <div class="callout-note mt-16">
          ${icons.info(20)}
          <p>${esc(article.caution)}</p>
        </div>
        <div class="upgrade-box mt-24">
          <strong>Mentioned in this guide</strong>
          <p>${esc(rec.title)} &mdash; ${esc(rec.price_display)}. ${esc(rec.card_summary)}</p>
          <a href="${p}products/${rec.handle}/" class="inline-link">View Product Details</a>
        </div>
      </div>
    </article>

    <section class="section scheme-alt">
      <div class="container">
        <h2 class="h2 mb-24">Continue Reading</h2>
        <div class="grid-cards">${others.map((a) => blogCard(a, p, { colClass: 'card-col-2' })).join('')}</div>
      </div>
    </section>`;

  const articleJsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.excerpt,
    image: `${site.origin}/assets/${article.image}.jpg`,
    datePublished: article.date_iso,
    dateModified: site.last_updated_iso,
    author: { '@type': 'Organization', name: site.legal_name },
    publisher: { '@type': 'Organization', name: site.legal_name },
    mainEntityOfPage: `${site.origin}/blogs/journal/${article.slug}/`
  });

  writePage(
    `blogs/journal/${article.slug}/index.html`,
    layout({
      depth: 3,
      title: `${article.title} | Simple Life Journal`,
      description: article.excerpt,
      canonicalPath: `/blogs/journal/${article.slug}/`,
      bodyHtml: body,
      activeNav: 'journal',
      lcpPreload: { key: article.image, sizes: '(min-width: 820px) 736px, 94vw' },
      ogType: 'article',
      ogImage: `${article.image}.jpg`,
      extraJsonLd: articleJsonLd,
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Care Journal', path: '/blogs/journal/' },
        { name: article.title, path: `/blogs/journal/${article.slug}/` }
      ]
    })
  );
}

function renderSearch() {
  const p = '../';
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container container--narrow">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">Search</span></nav>
        <h1 class="h1 mb-16">Search Simple Life</h1>
        <form action="./" method="get" class="newsletter-form" style="max-width:none;margin-bottom:24px">
          <label for="search-page-input" class="sr-only">Search query</label>
          <input id="search-page-input" name="q" type="search" class="text-input" placeholder="Search: comb, hair tie, castor oil, drying, returns" autocomplete="off" spellcheck="false" data-search-page-input>
          <button type="submit" class="btn btn--primary">Search</button>
        </form>
        <p class="text-muted mb-24 search-helpful-links" style="font-size:0.875rem">Helpful links: <a href="${p}collections/all/">All Ritual Tools</a> &middot; <a href="${p}pages/how-it-works/">How It Works</a> &middot; <a href="${p}blogs/journal/">Care Journal</a> &middot; <a href="${p}pages/faq/">FAQ</a></p>
        <div data-search-page-results aria-live="polite"><p class="text-muted">Enter a keyword above (for example: comb, hair tie, castor oil, drying, or shipping) to search tools, care guides, FAQs, and policies.</p></div>
      </div>
    </section>`;

  writePage(
    'search/index.html',
    layout({
      depth: 1,
      title: 'Search | Simple Life',
      description: 'Search Simple Life LLC scalp care tools, care guides, and FAQs.',
      canonicalPath: '/search/',
      bodyHtml: body,
      noindex: true,
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Search', path: '/search/' }
      ]
    })
  );
}

function renderContact() {
  const p = '../../';
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container container--narrow prose">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">Contact</span></nav>
        <p class="eyebrow" style="margin-bottom:0">Customer Care</p>
        <h1 class="h1">Contact Simple Life LLC</h1>
        <p>Questions about compact comb sizing, oil compatibility, cleaning, or a US order? Reach out anytime at <a href="mailto:${site.support_email}">${site.support_email}</a> or use the form below.</p>
        <p class="text-muted" style="font-size:0.875rem"><em>Placeholder inbox while our custom domain is being connected.</em></p>
        <form class="form-stack mt-16" style="padding:24px;border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface)" data-contact-form novalidate>
          <div class="form-field">
            <label for="c-name">Your name</label>
            <input id="c-name" name="name" type="text" class="text-input" autocomplete="name" aria-describedby="c-name-error" required>
            <p id="c-name-error" class="field-error" data-field-error="name" role="alert"></p>
          </div>
          <div class="form-field">
            <label for="c-email">Email address</label>
            <input id="c-email" name="email" type="email" class="text-input" autocomplete="email" autocorrect="off" autocapitalize="none" spellcheck="false" aria-describedby="c-email-error" required>
            <p id="c-email-error" class="field-error" data-field-error="email" role="alert"></p>
          </div>
          <div class="form-field">
            <label for="c-msg">How can we help?</label>
            <textarea id="c-msg" name="message" class="textarea-input" rows="5" aria-describedby="c-msg-error" required></textarea>
            <p id="c-msg-error" class="field-error" data-field-error="message" role="alert"></p>
          </div>
          <button type="submit" class="btn btn--primary" style="align-self:flex-start">Send Message</button>
          <p class="form-status" data-contact-status role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>`;

  writePage(
    'pages/contact/index.html',
    layout({
      depth: 2,
      title: 'Contact | Simple Life LLC',
      description: 'Contact Simple Life LLC customer support.',
      canonicalPath: '/pages/contact/',
      bodyHtml: body,
      activeNav: 'contact',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Contact', path: '/pages/contact/' }
      ]
    })
  );
}

function renderPolicy(pol) {
  const p = '../../';
  const body = `
    <section class="section--compact scheme-canvas">
      <div class="container container--narrow prose">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${p}">Home</a><span>/</span><span aria-current="page">${esc(pol.title)}</span></nav>
        <h1 class="h1">${esc(pol.title)}</h1>
        <div class="callout-note">
          ${icons.info(20)}
          <p><strong>Summary:</strong> ${esc(pol.summary)}</p>
        </div>
        ${pol.body}
        <p class="text-muted mt-24" style="font-size:0.875rem">Last updated: ${esc(site.last_updated)} &middot; ${esc(site.legal_name)}</p>
      </div>
    </section>`;

  writePage(
    `pages/${pol.handle}/index.html`,
    layout({
      depth: 2,
      title: `${pol.title} | Simple Life LLC`,
      description: pol.description,
      canonicalPath: `/pages/${pol.handle}/`,
      bodyHtml: body,
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: pol.title, path: `/pages/${pol.handle}/` }
      ]
    })
  );
}

function render404() {
  const p = new URL(site.origin).pathname.replace(/\/?$/, '/');
  const body = `
    <section class="section scheme-canvas">
      <div class="container rich-text">
        <p class="eyebrow">404</p>
        <h1 class="h1">We could not find that page.</h1>
        <p>Return home or browse our calm hair and scalp ritual collection below.</p>
        <div class="banner__actions" style="justify-content:center">
          <a href="${p}" class="btn btn--primary">Back to Home</a>
          <a href="${p}collections/all/" class="btn btn--secondary">Shop Ritual Tools</a>
        </div>
      </div>
    </section>`;

  writePage(
    '404.html',
    layout({
      depth: 0,
      rootPrefix: p,
      title: 'Page Not Found | Simple Life',
      description: 'Page not found on Simple Life LLC.',
      canonicalPath: null,
      noindex: true,
      bodyHtml: body
    })
  );
}

function ensureResponsiveImages(destAssets) {
  fs.mkdirSync(responsiveCacheDir, { recursive: true });
  const expectedFiles = new Set();
  const webpQ = String(IMAGE_RULES.quality.webpResponsive.default);
  for (const [key, spec] of Object.entries(IMAGE_SPECS.images)) {
    if (!spec.responsive) continue;
    const srcJpg = path.join(themeDir, 'assets', `${key}.jpg`);
    if (!fs.existsSync(srcJpg)) continue;
    const srcMtime = fs.statSync(srcJpg).mtimeMs;
    for (const width of RESPONSIVE_WIDTHS) {
      const fileName = `${key}-${width}w.webp`;
      expectedFiles.add(fileName);
      const cached = path.join(responsiveCacheDir, fileName);
      const stale = !fs.existsSync(cached) || fs.statSync(cached).mtimeMs < srcMtime;
      if (stale) {
        try {
          execFileSync('cwebp', [
            '-quiet',
            '-mt',
            '-sharp_yuv',
            '-q',
            webpQ,
            '-resize',
            String(width),
            '0',
            srcJpg,
            '-o',
            cached
          ]);
        } catch (err) {
          if (err?.code === 'ENOENT' && fs.existsSync(cached)) {
            console.warn(`cwebp not found; reusing cached ${fileName}`);
          } else {
            throw err;
          }
        }
      }
      fs.copyFileSync(cached, path.join(destAssets, fileName));
    }
  }
  for (const existing of fs.readdirSync(responsiveCacheDir)) {
    if (!expectedFiles.has(existing)) {
      fs.rmSync(path.join(responsiveCacheDir, existing), { force: true });
    }
  }
}

function writeSeoFiles() {
  const robots = `User-agent: *\nAllow: /\nSitemap: ${site.origin}/sitemap.xml\n`;
  fs.writeFileSync(path.join(outDir, 'robots.txt'), robots, 'utf8');

  const urlsXml = INDEXABLE_URLS.map(
    (loc) => `  <url>\n    <loc>${esc(loc)}</loc>\n    <lastmod>${esc(site.last_updated_iso)}</lastmod>\n  </url>`
  ).join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap, 'utf8');
}

function copyAssetsAndIndex() {
  const destAssets = path.join(outDir, 'assets');
  const destFonts = path.join(destAssets, 'fonts');
  fs.mkdirSync(destFonts, { recursive: true });
  for (const file of fs.readdirSync(path.join(themeDir, 'assets'))) {
    if (/\.(webp|jpe?g|svg)$/i.test(file)) {
      fs.copyFileSync(path.join(themeDir, 'assets', file), path.join(destAssets, file));
    }
  }
  ensureResponsiveImages(destAssets);
  const srcFonts = path.join(previewAssetsDir, 'fonts');
  if (fs.existsSync(srcFonts)) {
    for (const fontFile of fs.readdirSync(srcFonts)) {
      if (fontFile.endsWith('.woff2')) {
        fs.copyFileSync(path.join(srcFonts, fontFile), path.join(destFonts, fontFile));
      }
    }
  }
  fs.copyFileSync(path.join(previewAssetsDir, 'dawn-storefront.css'), path.join(destAssets, 'dawn-storefront.css'));
  fs.copyFileSync(path.join(previewAssetsDir, 'dawn-storefront.js'), path.join(destAssets, 'dawn-storefront.js'));

  const index = [
    ...products.map((p) => ({
      kind: 'Product',
      title: `${p.title} (${p.price_display})`,
      summary: p.card_summary,
      tags: `${p.tags.join(' ')} ${p.construction} ${p.sku}`,
      url: `products/${p.handle}/`
    })),
    ...articles.map((a) => ({
      kind: 'Care Journal',
      title: a.title,
      summary: a.excerpt,
      tags: a.topic,
      url: `blogs/journal/${a.slug}/`
    })),
    {
      kind: 'Guide',
      title: 'How It Works & Gentle Drying Guide',
      summary: 'Complete 5-step pre-wash scalp oiling, warm-water wash, waffle-towel blotting, and low-heat drying.',
      tags: 'drying towel rinse oil compatibility pre-wash 58 mm',
      url: 'pages/how-it-works/'
    },
    {
      kind: 'Help',
      title: 'Frequently Asked Questions',
      summary: 'Comb dimensions (58x58x60mm), oil types, returns, and tracked US shipping.',
      tags: 'faq shipping returns castor oil 58 mm satin-feel',
      url: 'pages/faq/'
    },
    {
      kind: 'About',
      title: 'About Simple Life LLC',
      summary: 'Small-batch US wellness shop creating straightforward, battery-free scalp and hair care tools with honest dimensions.',
      tags: 'about brand story non-medical transparent small-batch',
      url: 'pages/about/'
    },
    {
      kind: 'Support',
      title: 'Contact Simple Life LLC',
      summary: 'Reach customer care with questions about comb sizing, oil compatibility, cleaning, or US orders.',
      tags: 'contact support email help order question',
      url: 'pages/contact/'
    },
    ...policies.map((pol) => ({
      kind: 'Policy',
      title: pol.title,
      summary: pol.summary,
      tags: `${pol.handle} policy ${pol.title.toLowerCase()}`,
      url: `pages/${pol.handle}/`
    }))
  ];
  fs.writeFileSync(path.join(destAssets, 'search-index.json'), JSON.stringify(index, null, 2), 'utf8');
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');
copyAssetsAndIndex();

renderHome();
renderCollectionsList();
renderCollectionAll();
products.forEach(renderPdp);
renderCartPage();
renderAbout();
renderHowItWorks();
renderFaq();
renderBlog();
articles.forEach(renderArticle);
renderSearch();
renderContact();
policies.forEach(renderPolicy);
render404();
writeSeoFiles();

const totalPages = 1 + 1 + 1 + products.length + 1 + 1 + 1 + 1 + 1 + articles.length + 1 + 1 + policies.length + 1;
console.log(JSON.stringify({ built: 'docs/', pages: totalPages, sitemapUrls: INDEXABLE_URLS.length, dawnVersion: 'v16.2.0' }));
