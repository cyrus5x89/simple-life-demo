// Simple Life LLC — Unified Dawn v16.2.0 static preview interactions (zero deps)
const CART_KEY = 'simple_life_dawn_cart_v1';
const NOTE_KEY = 'simple_life_dawn_note_v1';
const PREFIX = document.body.dataset.rootPrefix || './';

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage limits
  }
}

function loadNote() {
  try {
    return localStorage.getItem(NOTE_KEY) || '';
  } catch {
    return '';
  }
}

function saveNote(note) {
  try {
    localStorage.setItem(NOTE_KEY, note);
  } catch {
    // Ignore storage limits
  }
}

function showToast(msg) {
  const el = document.querySelector('[data-toast]');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

function setupDialogs() {
  const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
  const supportsInvoker = 'commandForElement' in HTMLButtonElement.prototype;

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });
    if (!supportsClosedBy && dialog.getAttribute('closedby') === 'any') {
      let downOutside = false;
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialog.addEventListener('pointerdown', (e) => {
        downOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (downOutside && outside(e)) dialog.close();
      });
    }
  });

  if (!supportsInvoker) {
    document.addEventListener('click', (e) => {
      const opener = e.target.closest('[data-dialog-open]');
      if (opener) {
        const d = document.getElementById(opener.dataset.dialogOpen);
        if (d && !d.open) d.showModal();
        return;
      }
      const closer = e.target.closest('[data-dialog-close]');
      if (closer) {
        const d = document.getElementById(closer.dataset.dialogClose);
        if (d && d.open) d.close();
      }
    });
  }
}

function addItem(item, qtyToAdd = 1, openDrawer = true) {
  const items = loadCart();
  const existing = items.find((i) => i.handle === item.handle);
  if (existing) existing.qty += qtyToAdd;
  else items.push({ ...item, qty: qtyToAdd });
  saveCart(items);
  renderAllCartViews();
  if (openDrawer) {
    const drawer = document.getElementById('cart-drawer');
    if (drawer && !drawer.open) drawer.showModal();
  } else {
    showToast(`Added ${item.title} to cart`);
  }
}

function updateQty(handle, delta) {
  const items = loadCart();
  const idx = items.findIndex((i) => i.handle === handle);
  if (idx === -1) return;
  items[idx].qty += delta;
  if (items[idx].qty <= 0) items.splice(idx, 1);
  saveCart(items);
  renderAllCartViews();
}

function removeItem(handle) {
  saveCart(loadCart().filter((i) => i.handle !== handle));
  renderAllCartViews();
}

function hasBothSingles(items) {
  return (
    items.some((i) => i.handle === 'precision-scalp-oil-applicator-comb') &&
    items.some((i) => i.handle === 'gentle-22mm-satin-feel-hair-tie')
  );
}

function buildCartLine(item, compact = false) {
  const row = document.createElement('div');
  row.className = 'cart-line';

  const img = document.createElement('img');
  img.className = 'cart-line__img';
  img.src = `${PREFIX}assets/${item.image}.jpg`;
  img.alt = item.title;
  img.width = 88;
  img.height = 112;

  const info = document.createElement('div');
  info.className = 'cart-line__info';

  const title = document.createElement('a');
  title.href = `${PREFIX}products/${item.handle}/`;
  title.textContent = item.title;
  title.style.fontWeight = '600';
  title.style.textDecoration = 'none';

  const price = document.createElement('p');
  price.className = 'price-tabular';
  price.style.fontSize = compact ? '14px' : '16px';
  price.textContent = money(item.price * item.qty);

  const controls = document.createElement('div');
  controls.className = 'cart-line__controls';

  const picker = document.createElement('div');
  picker.className = 'qty-picker';

  const dec = document.createElement('button');
  dec.type = 'button';
  dec.className = 'qty-btn';
  dec.setAttribute('aria-label', `Decrease quantity of ${item.title}`);
  dec.textContent = '-';
  dec.addEventListener('click', () => updateQty(item.handle, -1));

  const val = document.createElement('span');
  val.className = 'qty-val';
  val.textContent = String(item.qty);

  const inc = document.createElement('button');
  inc.type = 'button';
  inc.className = 'qty-btn';
  inc.setAttribute('aria-label', `Increase quantity of ${item.title}`);
  inc.textContent = '+';
  inc.addEventListener('click', () => updateQty(item.handle, 1));

  picker.append(dec, val, inc);

  const rem = document.createElement('button');
  rem.type = 'button';
  rem.className = 'remove-btn';
  rem.textContent = 'Remove';
  rem.addEventListener('click', () => removeItem(item.handle));

  controls.append(picker, rem);
  info.append(title, price, controls);
  row.append(img, info);
  return row;
}

function renderAllCartViews() {
  const items = loadCart();
  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
  });

  // Cart Drawer
  const drawerBody = document.querySelector('[data-cart-drawer-items]');
  const drawerFooter = document.querySelector('[data-cart-drawer-footer]');
  const drawerSubtotal = document.querySelector('[data-cart-drawer-subtotal]');
  if (drawerBody && drawerFooter && drawerSubtotal) {
    drawerSubtotal.textContent = money(subtotal);
    drawerBody.innerHTML = '';
    if (!items.length) {
      drawerBody.innerHTML = '<p class="text-muted">Your cart is currently empty.</p>';
      drawerFooter.hidden = true;
    } else {
      drawerFooter.hidden = false;
      items.forEach((item) => drawerBody.appendChild(buildCartLine(item, true)));
    }
  }

  // Dedicated /cart/ Page
  const pageContainer = document.querySelector('[data-cart-page-items]');
  const pageEmpty = document.querySelector('[data-cart-page-empty]');
  const pageSummary = document.querySelector('[data-cart-page-summary]');
  const pageSubtotal = document.querySelector('[data-cart-page-subtotal]');
  const kitNotice = document.querySelector('[data-kit-savings-notice]');
  if (pageContainer && pageEmpty && pageSummary && pageSubtotal) {
    pageContainer.innerHTML = '';
    pageSubtotal.textContent = money(subtotal);
    if (!items.length) {
      pageEmpty.hidden = false;
      pageSummary.hidden = true;
      if (kitNotice) kitNotice.hidden = true;
    } else {
      pageEmpty.hidden = true;
      pageSummary.hidden = false;
      items.forEach((item) => pageContainer.appendChild(buildCartLine(item, false)));
      if (kitNotice) kitNotice.hidden = !hasBothSingles(items);
    }
  }

  // Filter /cart/ upsell cards so items already in cart are never duplicated
  const upsellSection = document.querySelector('[data-cart-upsell-section]');
  const upsellGrid = document.querySelector('[data-cart-upsell-grid]');
  if (upsellSection && upsellGrid) {
    const inCart = new Set(items.map((i) => i.handle));
    let visibleCount = 0;
    upsellGrid.querySelectorAll('[data-product-handle]').forEach((card) => {
      const shouldHide = inCart.has(card.dataset.productHandle);
      card.hidden = shouldHide;
      if (!shouldHide) visibleCount += 1;
    });
    upsellSection.hidden = visibleCount === 0;
  }
}

function setupQuickAdd() {
  document.querySelectorAll('[data-add-product]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qtyInput = btn.closest('[data-pdp-buybox]')?.querySelector('[data-pdp-qty]');
      const qty = qtyInput ? Math.max(1, Number(qtyInput.textContent) || 1) : 1;
      addItem(
        {
          handle: btn.dataset.handle,
          title: btn.dataset.title,
          price: Number(btn.dataset.price),
          image: btn.dataset.image
        },
        qty,
        true
      );
    });
  });
}

function setupPdp() {
  const gallery = document.querySelector('[data-gallery]');
  if (gallery) {
    const slides = Array.from(gallery.querySelectorAll('[data-gallery-slide]'));
    const thumbs = Array.from(gallery.querySelectorAll('[data-gallery-thumb]'));
    const activate = (idx) => {
      slides.forEach((s, i) => {
        s.hidden = i !== idx;
      });
      thumbs.forEach((t, i) => {
        const active = i === idx;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
    };
    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => activate(Number(thumb.dataset.galleryThumb)));
    });

    const zoomBtn = gallery.querySelector('[data-lightbox-open]');
    const lightbox = document.getElementById('lightbox-dialog');
    const lightboxImg = document.getElementById('lightbox-img');
    if (zoomBtn && lightbox && lightboxImg) {
      zoomBtn.addEventListener('click', () => {
        const activeSlide = slides.find((s) => !s.hidden);
        const img = activeSlide?.querySelector('img');
        if (!img) return;
        lightboxImg.src = img.currentSrc || img.src;
        lightboxImg.alt = img.alt;
        lightbox.showModal();
      });
    }
  }

  // PDP Qty picker
  const qtyEl = document.querySelector('[data-pdp-qty]');
  document.querySelector('[data-pdp-qty-dec]')?.addEventListener('click', () => {
    if (!qtyEl) return;
    qtyEl.textContent = String(Math.max(1, (Number(qtyEl.textContent) || 1) - 1));
  });
  document.querySelector('[data-pdp-qty-inc]')?.addEventListener('click', () => {
    if (!qtyEl) return;
    qtyEl.textContent = String(Math.min(20, (Number(qtyEl.textContent) || 1) + 1));
  });

  // Sticky mobile ATC (only after scrolling past main button)
  const sentinel = document.querySelector('[data-sticky-sentinel]');
  const sticky = document.querySelector('[data-sticky-atc]');
  if (sentinel && sticky) {
    const update = () => {
      sticky.hidden = !(sentinel.getBoundingClientRect().bottom < 0);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(update, { threshold: [0, 1] }).observe(sentinel);
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }
}

function setupCollectionFilters() {
  const grid = document.querySelector('[data-collection-grid]');
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll('[data-product-card]'));
  const pills = Array.from(document.querySelectorAll('[data-filter-pill]'));
  const sortSelect = document.querySelector('[data-sort-select]');
  const countEl = document.querySelector('[data-collection-count]');
  let activeFilter = 'all';

  const apply = () => {
    const visible = [];
    cards.forEach((card) => {
      const match = activeFilter === 'all' || card.dataset.type === activeFilter || card.dataset.stage === activeFilter;
      card.hidden = !match;
      if (match) visible.push(card);
    });

    const mode = sortSelect?.value || 'featured';
    visible.sort((a, b) => {
      if (mode === 'price-asc') return Number(a.dataset.price) - Number(b.dataset.price);
      if (mode === 'price-desc') return Number(b.dataset.price) - Number(a.dataset.price);
      return Number(a.dataset.order) - Number(b.dataset.order);
    });
    visible.forEach((card) => grid.appendChild(card));
    if (countEl) countEl.textContent = `${visible.length} ${visible.length === 1 ? 'product' : 'products'}`;
  };

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeFilter = pill.dataset.filterPill;
      pills.forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
      apply();
    });
  });

  sortSelect?.addEventListener('change', apply);
  apply();
}

function setupBlogFilters() {
  const grid = document.querySelector('[data-blog-grid]');
  if (!grid) return;
  const cards = Array.from(grid.querySelectorAll('[data-article-card]'));
  const pills = Array.from(document.querySelectorAll('[data-topic-pill]'));
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const topic = pill.dataset.topicPill;
      pills.forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
      cards.forEach((card) => {
        card.hidden = topic !== 'all' && card.dataset.topic !== topic;
      });
    });
  });
}

function setupCartNoteAndCheckout() {
  const noteInput = document.querySelector('[data-cart-note]');
  if (noteInput) {
    noteInput.value = loadNote();
    noteInput.addEventListener('input', () => saveNote(noteInput.value));
  }

  document.querySelectorAll('[data-open-checkout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const items = loadCart();
      const total = items.reduce((s, i) => s + i.price * i.qty, 0);
      const summary = document.querySelector('[data-checkout-summary]');
      const totalEl = document.querySelector('[data-checkout-total]');
      const modal = document.getElementById('demo-checkout-dialog');
      const drawer = document.getElementById('cart-drawer');
      if (!summary || !totalEl || !modal) return;
      summary.innerHTML = '';
      items.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'row-between';
        row.style.fontSize = '14px';
        const l = document.createElement('span');
        l.textContent = `${item.qty} x ${item.title}`;
        const v = document.createElement('strong');
        v.className = 'price-tabular';
        v.textContent = money(item.price * item.qty);
        row.append(l, v);
        summary.append(row);
      });
      const note = loadNote().trim();
      if (note) {
        const nRow = document.createElement('p');
        nRow.className = 'text-muted';
        nRow.style.fontSize = '14px';
        nRow.textContent = `Order note: ${note}`;
        summary.append(nRow);
      }
      totalEl.textContent = money(total);
      if (drawer?.open) drawer.close();
      modal.showModal();
    });
  });

  document.querySelector('[data-clear-demo-cart]')?.addEventListener('click', () => {
    saveCart([]);
    saveNote('');
    if (noteInput) noteInput.value = '';
    renderAllCartViews();
    const modal = document.getElementById('demo-checkout-dialog');
    if (modal?.open) modal.close();
    showToast('Demo cart cleared. No order was placed.');
  });
}

async function fetchSearchIndex() {
  if (fetchSearchIndex._cache) return fetchSearchIndex._cache;
  try {
    const res = await fetch(`${PREFIX}assets/search-index.json`);
    fetchSearchIndex._cache = await res.json();
    return fetchSearchIndex._cache;
  } catch {
    return [];
  }
}

function renderSearchResults(container, items, query) {
  container.innerHTML = '';
  const q = query.trim().toLowerCase();
  if (!q) return;
  const matches = items.filter((item) => `${item.title} ${item.summary} ${item.tags || ''}`.toLowerCase().includes(q));
  if (!matches.length) {
    container.innerHTML =
      '<p class="text-muted">No matching items found. Try browsing our Hair &amp; Scalp Rituals collection or reading How It Works.</p>';
    return;
  }
  matches.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'search-result';
    const meta = document.createElement('span');
    meta.style.fontSize = '12px';
    meta.style.color = '#8A6B4B';
    meta.style.fontWeight = '600';
    meta.textContent = item.kind;
    const link = document.createElement('a');
    link.href = `${PREFIX}${item.url}`;
    link.textContent = item.title;
    link.style.fontFamily = 'var(--font-heading)';
    link.style.fontSize = '18px';
    link.style.textDecoration = 'none';
    const desc = document.createElement('p');
    desc.className = 'text-muted';
    desc.style.fontSize = '14px';
    desc.textContent = item.summary;
    row.append(meta, link, desc);
    container.append(row);
  });
}

function setupSearch() {
  const modalInput = document.querySelector('[data-search-modal-input]');
  const modalResults = document.querySelector('[data-search-modal-results]');
  if (modalInput && modalResults) {
    modalInput.addEventListener('input', async () => {
      const idx = await fetchSearchIndex();
      renderSearchResults(modalResults, idx, modalInput.value);
    });
  }

  const pageInput = document.querySelector('[data-search-page-input]');
  const pageResults = document.querySelector('[data-search-page-results]');
  if (pageInput && pageResults) {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('q') || '';
    pageInput.value = initial;
    fetchSearchIndex().then((idx) => renderSearchResults(pageResults, idx, initial));
    pageInput.closest('form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idx = await fetchSearchIndex();
      renderSearchResults(pageResults, idx, pageInput.value);
    });
  }
}

function setupForms() {
  document.querySelectorAll('[data-newsletter-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const status = form.parentElement?.querySelector('[data-newsletter-status]');
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      if (status) {
        status.textContent = 'Preview only: no email was subscribed. Shopify Email activates at launch.';
        status.hidden = false;
      }
      form.reset();
    });
  });

  const contact = document.querySelector('[data-contact-form]');
  if (contact) {
    contact.addEventListener('submit', (e) => {
      e.preventDefault();
      const status = contact.querySelector('[data-contact-status]');
      if (!contact.checkValidity()) {
        contact.reportValidity();
        return;
      }
      if (status) {
        status.textContent = 'Preview only: no message was sent. Live support activates with our domain inbox.';
        status.hidden = false;
      }
      contact.reset();
    });
  }
}

setupDialogs();
setupQuickAdd();
setupPdp();
setupCollectionFilters();
setupBlogFilters();
setupCartNoteAndCheckout();
setupSearch();
setupForms();
renderAllCartViews();
