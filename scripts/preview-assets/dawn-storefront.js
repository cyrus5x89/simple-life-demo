// Simple Life LLC — Unified Dawn v16.2.0 static preview interactions (zero deps)
const CART_KEY = 'simple_life_dawn_cart_v1';
const NOTE_KEY = 'simple_life_dawn_note_v1';
const PREFIX = document.body.dataset.rootPrefix || './';
const MAX_QTY = 20;
const COMB_HANDLE = 'precision-scalp-oil-applicator-comb';
const TIE_HANDLE = 'gentle-22mm-satin-feel-hair-tie';
const KIT_HANDLE = 'no-mess-scalp-oiling-ritual-kit';
const KIT_SAVINGS_PER_PAIR = 1295;
const COMBINED_SINGLES_PER_PAIR = 5790;
const KIT_PRICE = 4495;

let cartMemoryFallback = [];
let noteMemoryFallback = '';
let storageUnavailable = false;
let storageWarned = false;
let checkoutOpenedFromDrawer = false;
let lightboxTrigger = null;

const SAFE_SLUG_RE = /^[a-z0-9-]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
const DIALOG_OPEN_GRACE_MS = 280;

function armDialogOpenGrace(dialog) {
  if (!dialog) return;
  dialog._openedAt = performance.now();
  dialog.classList.add('dialog--opening');
  if (dialog._wantsLightDismiss) {
    dialog.setAttribute('closedby', 'closerequest');
  }
  clearTimeout(dialog._graceTimer);
  dialog._graceTimer = setTimeout(() => {
    dialog.classList.remove('dialog--opening');
    if (dialog._wantsLightDismiss) {
      dialog.setAttribute('closedby', 'any');
    }
  }, DIALOG_OPEN_GRACE_MS);
}

function clearDialogOpenGrace(dialog) {
  if (!dialog) return;
  clearTimeout(dialog._graceTimer);
  dialog.classList.remove('dialog--opening');
  if (dialog._wantsLightDismiss) {
    dialog.setAttribute('closedby', 'any');
  }
}

function openModalDialog(dialog) {
  if (!dialog || dialog.open) return;
  dialog._wasOpen = true;
  dialog.showModal();
  armDialogOpenGrace(dialog);
}

const money = (cents) => {
  const num = Number(cents);
  return `$${((Number.isFinite(num) && num >= 0 ? num : 0) / 100).toFixed(2)}`;
};

function sanitizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const handle = typeof raw.handle === 'string' ? raw.handle.trim() : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const image = typeof raw.image === 'string' ? raw.image.trim() : '';
  const price = Math.round(Number(raw.price));
  const qty = Math.min(MAX_QTY, Math.max(1, Math.round(Number(raw.qty) || 0)));
  if (
    !SAFE_SLUG_RE.test(handle) ||
    !SAFE_SLUG_RE.test(image) ||
    !title ||
    !Number.isFinite(price) ||
    price < 0 ||
    !Number.isFinite(qty) ||
    qty < 1
  ) {
    return null;
  }
  return { handle, title, image, price, qty };
}

function sanitizeCart(rawList) {
  if (!Array.isArray(rawList)) return [];
  const merged = new Map();
  for (const entry of rawList) {
    const clean = sanitizeItem(entry);
    if (!clean) continue;
    const prev = merged.get(clean.handle);
    if (prev) {
      prev.qty = Math.min(MAX_QTY, prev.qty + clean.qty);
    } else {
      merged.set(clean.handle, clean);
    }
  }
  return Array.from(merged.values());
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    storageUnavailable = false;
    if (raw === null) {
      cartMemoryFallback = [];
      return [];
    }
    const parsed = JSON.parse(raw);
    const clean = sanitizeCart(parsed);
    cartMemoryFallback = clean;
    return clean;
  } catch {
    storageUnavailable = true;
    return cartMemoryFallback.slice();
  }
}

function saveCart(items) {
  const clean = sanitizeCart(items);
  cartMemoryFallback = clean;
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(clean));
    storageUnavailable = false;
  } catch {
    storageUnavailable = true;
    if (!storageWarned) {
      storageWarned = true;
      showToast('Browser storage is unavailable; cart stays active for this tab only.');
    }
  }
}

function loadNote() {
  try {
    const val = localStorage.getItem(NOTE_KEY);
    if (val === null) {
      noteMemoryFallback = '';
      return '';
    }
    noteMemoryFallback = val;
    return val;
  } catch {
    return noteMemoryFallback;
  }
}

function saveNote(note) {
  const clean = String(note ?? '');
  noteMemoryFallback = clean;
  try {
    localStorage.setItem(NOTE_KEY, clean);
  } catch {
    // Keep in-memory note for current session
  }
}

function showToast(msg) {
  const el = document.querySelector('[data-toast]');
  const drawer = document.getElementById('cart-drawer');
  const drawerStatus = drawer?.querySelector('[data-cart-drawer-status]');
  if (drawer?.open && drawerStatus) {
    drawerStatus.textContent = '';
    requestAnimationFrame(() => {
      drawerStatus.textContent = msg;
    });
  }
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  if (typeof el.showPopover === 'function') {
    try {
      if (el.matches(':popover-open')) el.hidePopover();
      el.showPopover();
    } catch {
      // Fallback to fixed positioning when popover API is unavailable
    }
  }
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    if (typeof el.hidePopover === 'function') {
      try {
        if (el.matches(':popover-open')) el.hidePopover();
      } catch {
        // Ignore if already dismissed
      }
    }
    el.hidden = true;
  }, 2600);
}

function setupDialogs() {
  const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
  const supportsInvoker = 'commandForElement' in HTMLButtonElement.prototype;

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog._wantsLightDismiss = dialog.getAttribute('closedby') === 'any';

    // Catch both declarative command="show-modal" and script showModal() openings (#16, #21)
    const openObserver = new MutationObserver(() => {
      if (dialog.open && !dialog._wasOpen) {
        dialog._wasOpen = true;
        armDialogOpenGrace(dialog);
      } else if (!dialog.open) {
        dialog._wasOpen = false;
      }
    });
    openObserver.observe(dialog, { attributes: true, attributeFilter: ['open'] });

    dialog.addEventListener('close', () => {
      dialog._wasOpen = false;
      clearDialogOpenGrace(dialog);
      dialog.returnValue = '';
      if (dialog.id === 'demo-checkout-dialog' && checkoutOpenedFromDrawer) {
        checkoutOpenedFromDrawer = false;
        document.querySelector('[data-cart-trigger]')?.focus();
      } else if (dialog.id === 'lightbox-dialog' && lightboxTrigger) {
        const trigger = lightboxTrigger;
        lightboxTrigger = null;
        trigger.focus();
      }
    });

    if (!supportsClosedBy && dialog._wantsLightDismiss) {
      let downOutside = false;
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialog.addEventListener('pointerdown', (e) => {
        if (performance.now() - (dialog._openedAt || 0) < DIALOG_OPEN_GRACE_MS) {
          downOutside = false;
          return;
        }
        downOutside = e.button === 0 && outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (performance.now() - (dialog._openedAt || 0) < DIALOG_OPEN_GRACE_MS) {
          downOutside = false;
          return;
        }
        if (downOutside && e.button === 0 && outside(e)) dialog.close();
        downOutside = false;
      });
    }
  });

  // Synchronously arm open grace on declarative trigger clicks before rapid Click 2 arrives (#16, #21)
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-dialog-open]:not(:disabled)');
    if (opener) {
      const d = document.getElementById(opener.dataset.dialogOpen);
      if (d && !d.open) {
        d._wasOpen = true;
        if (!supportsInvoker) d.showModal();
        armDialogOpenGrace(d);
      }
      return;
    }
    if (!supportsInvoker) {
      const closer = e.target.closest('[data-dialog-close]');
      if (closer) {
        const d = document.getElementById(closer.dataset.dialogClose);
        if (d && d.open) d.close();
      }
    }
  });

  // Close mobile menu drawer automatically when rotating/resizing to desktop nav layout (#23)
  const desktopNavMq = window.matchMedia('(min-width: 990px)');
  const closeMobileMenuOnDesktop = (e) => {
    if (e.matches) {
      const mobileMenu = document.getElementById('mobile-menu-dialog');
      if (mobileMenu?.open) mobileMenu.close();
    }
  };
  desktopNavMq.addEventListener('change', closeMobileMenuOnDesktop);
}

function addItem(item, qtyToAdd = 1, openDrawer = true) {
  const cleanItem = sanitizeItem({ ...item, qty: qtyToAdd });
  if (!cleanItem) return;
  const items = loadCart();
  const existing = items.find((i) => i.handle === cleanItem.handle);
  let capped = false;
  if (existing) {
    if (existing.qty >= MAX_QTY) {
      capped = true;
    } else {
      const sum = existing.qty + cleanItem.qty;
      capped = sum > MAX_QTY;
      existing.qty = Math.min(MAX_QTY, sum);
    }
  } else {
    items.push(cleanItem);
  }
  saveCart(items);
  renderAllCartViews();
  if (openDrawer) {
    const drawer = document.getElementById('cart-drawer');
    openModalDialog(drawer);
    if (capped) showToast(`Maximum quantity (${MAX_QTY}) reached.`);
  } else {
    showToast(capped ? `Maximum quantity (${MAX_QTY}) reached.` : `Added ${cleanItem.title} to cart`);
  }
}

function updateQty(handle, delta, focusContext = null) {
  const items = loadCart();
  const idx = items.findIndex((i) => i.handle === handle);
  if (idx === -1) return;
  const nextQty = Math.min(MAX_QTY, items[idx].qty + delta);
  if (nextQty <= 0) {
    items.splice(idx, 1);
  } else {
    items[idx].qty = nextQty;
  }
  saveCart(items);
  renderAllCartViews(focusContext);
}

function removeItem(handle, focusContext = null) {
  saveCart(loadCart().filter((i) => i.handle !== handle));
  renderAllCartViews(focusContext);
}

function getKitSavingsPairs(items) {
  const comb = items.find((i) => i.handle === COMB_HANDLE)?.qty || 0;
  const tie = items.find((i) => i.handle === TIE_HANDLE)?.qty || 0;
  return Math.min(comb, tie);
}

function buildCartLine(item, compact = false, scope = 'page') {
  const row = document.createElement('div');
  row.className = 'cart-line';

  const img = document.createElement('img');
  img.className = 'cart-line__img';
  img.src = `${PREFIX}assets/${item.image}-240w.webp`;
  img.onerror = () => {
    img.onerror = null;
    img.src = `${PREFIX}assets/${item.image}.jpg`;
  };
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
  price.style.fontSize = compact ? '0.875rem' : '1rem';
  price.textContent = money(item.price * item.qty);

  const controls = document.createElement('div');
  controls.className = 'cart-line__controls';

  const picker = document.createElement('div');
  picker.className = 'qty-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', `Quantity for ${item.title}`);

  const dec = document.createElement('button');
  dec.type = 'button';
  dec.className = 'qty-btn';
  dec.dataset.cartScope = scope;
  dec.dataset.cartAction = 'dec';
  dec.dataset.handle = item.handle;
  dec.setAttribute('aria-label', `Decrease quantity of ${item.title}`);
  dec.textContent = '-';
  dec.addEventListener('click', () => updateQty(item.handle, -1, { scope, handle: item.handle, action: 'dec' }));

  const val = document.createElement('span');
  val.className = 'qty-val';
  val.textContent = String(item.qty);

  const inc = document.createElement('button');
  inc.type = 'button';
  inc.className = 'qty-btn';
  inc.dataset.cartScope = scope;
  inc.dataset.cartAction = 'inc';
  inc.dataset.handle = item.handle;
  inc.setAttribute('aria-label', `Increase quantity of ${item.title}`);
  inc.textContent = '+';
  if (item.qty >= MAX_QTY) {
    inc.setAttribute('aria-disabled', 'true');
  }
  inc.addEventListener('click', () => {
    if (item.qty >= MAX_QTY) {
      showToast(`Maximum quantity (${MAX_QTY}) reached.`);
      return;
    }
    updateQty(item.handle, 1, { scope, handle: item.handle, action: 'inc' });
  });

  picker.append(dec, val, inc);

  const rem = document.createElement('button');
  rem.type = 'button';
  rem.className = 'remove-btn';
  rem.dataset.cartScope = scope;
  rem.dataset.cartAction = 'remove';
  rem.dataset.handle = item.handle;
  rem.textContent = 'Remove';
  rem.addEventListener('click', () => removeItem(item.handle, { scope, handle: item.handle, action: 'remove' }));

  controls.append(picker, rem);
  info.append(title, price, controls);
  row.append(img, info);
  return row;
}

function updateKitNoticeContent(noticeEl, pairs) {
  if (!noticeEl) return;
  if (pairs < 1) {
    noticeEl.hidden = true;
    return;
  }
  noticeEl.hidden = false;
  const textEl = noticeEl.querySelector('[data-kit-savings-text]');
  if (!textEl) return;
  const combined = money(pairs * COMBINED_SINGLES_PER_PAIR);
  const kitTotal = money(pairs * KIT_PRICE);
  const savings = money(pairs * KIT_SAVINGS_PER_PAIR);
  const pairLabel = pairs === 1 ? 'a Precision Comb and 22 mm Hair Tie' : `${pairs} pairs of Precision Comb + 22 mm Hair Tie`;
  textEl.innerHTML = '';
  const strong = document.createElement('strong');
  strong.textContent = 'Helpful value note: ';
  const before = document.createTextNode(
    `You have ${pairLabel} in your cart (${combined} combined). We never alter your cart automatically, though the `
  );
  const link = document.createElement('a');
  link.href = `${PREFIX}products/${KIT_HANDLE}/`;
  link.textContent = 'Complete Ritual Kit';
  const after = document.createTextNode(
    ` pairs ${pairs === 1 ? 'both' : `${pairs} sets`} for ${kitTotal} (save ${savings}).`
  );
  textEl.append(strong, before, link, after);
}

function restoreCartFocus(focusContext) {
  if (!focusContext) return;
  const { scope, handle, action } = focusContext;
  const escAttr = (v) => (typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(v) : v);
  const scopeEsc = escAttr(scope);
  const handleEsc = escAttr(handle);
  const actionEsc = escAttr(action);
  const exact = document.querySelector(
    `[data-cart-scope="${scopeEsc}"][data-handle="${handleEsc}"][data-cart-action="${actionEsc}"]`
  );
  if (exact && !exact.disabled) {
    exact.focus();
    return;
  }
  const sameRowBtn = document.querySelector(
    `[data-cart-scope="${scopeEsc}"][data-handle="${handleEsc}"]:not([disabled])`
  );
  if (sameRowBtn) {
    sameRowBtn.focus();
    return;
  }
  const sameScopeBtn = document.querySelector(`[data-cart-scope="${scopeEsc}"]:not([disabled])`);
  if (sameScopeBtn) {
    sameScopeBtn.focus();
    return;
  }
  if (scope === 'drawer') {
    document.querySelector('#cart-drawer [data-dialog-close]')?.focus();
  } else {
    document.querySelector('[data-empty-cart-cta]')?.focus();
  }
}

function renderAllCartViews(focusContext = null) {
  const items = loadCart();
  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const pairs = getKitSavingsPairs(items);

  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
  });

  document.querySelectorAll('[data-cart-unit]').forEach((el) => {
    el.textContent = count === 1 ? ' item' : ' items';
  });

  document.querySelectorAll('[data-kit-savings-notice]').forEach((notice) => {
    updateKitNoticeContent(notice, pairs);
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
      items.forEach((item) => drawerBody.appendChild(buildCartLine(item, true, 'drawer')));
    }
  }

  // Dedicated /cart/ Page
  const pageContainer = document.querySelector('[data-cart-page-items]');
  const pageEmpty = document.querySelector('[data-cart-page-empty]');
  const pageSummary = document.querySelector('[data-cart-page-summary]');
  const pageSubtotal = document.querySelector('[data-cart-page-subtotal]');
  if (pageContainer && pageEmpty && pageSummary && pageSubtotal) {
    pageContainer.innerHTML = '';
    pageSubtotal.textContent = money(subtotal);
    if (!items.length) {
      pageEmpty.hidden = false;
      pageSummary.hidden = true;
    } else {
      pageEmpty.hidden = true;
      pageSummary.hidden = false;
      items.forEach((item) => pageContainer.appendChild(buildCartLine(item, false, 'page')));
    }
  }

  // Filter /cart/ upsell cards: hide items already in cart and hide singles when Ritual Kit is already in cart
  const upsellSection = document.querySelector('[data-cart-upsell-section]');
  const upsellGrid = document.querySelector('[data-cart-upsell-grid]');
  if (upsellSection && upsellGrid) {
    const inCart = new Set(items.map((i) => i.handle));
    const hasKit = inCart.has(KIT_HANDLE);
    let visibleCount = 0;
    upsellGrid.querySelectorAll('[data-product-handle]').forEach((card) => {
      const h = card.dataset.productHandle;
      const redundantWithKit = hasKit && (h === COMB_HANDLE || h === TIE_HANDLE);
      const shouldHide = inCart.has(h) || redundantWithKit;
      card.hidden = shouldHide;
      if (!shouldHide) visibleCount += 1;
    });
    upsellGrid.dataset.upsellCount = String(visibleCount);
    upsellSection.hidden = visibleCount === 0;
  }

  restoreCartFocus(focusContext);
}

function setupQuickAdd() {
  document.querySelectorAll('[data-add-product]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qtyInput = btn.hasAttribute('data-sticky-atc-btn')
        ? document.querySelector('[data-pdp-buybox] [data-pdp-qty]')
        : btn.closest('[data-pdp-buybox]')?.querySelector('[data-pdp-qty]');
      const qty = qtyInput ? Math.min(MAX_QTY, Math.max(1, Number(qtyInput.textContent) || 1)) : 1;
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
    const galleryTitle = gallery.dataset.galleryTitle || 'Product Photo';
    let currentIndex = 0;

    const lightbox = document.getElementById('lightbox-dialog');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxCounter = document.querySelector('[data-lightbox-counter]');

    const syncLightbox = () => {
      const activeSlide = slides[currentIndex];
      const img = activeSlide?.querySelector('img');
      if (!img || !lightboxImg) return;
      lightboxImg.src = img.dataset.fullSrc || img.currentSrc || img.src;
      lightboxImg.alt = img.alt;
      if (lightboxTitle) lightboxTitle.textContent = `${galleryTitle} (${currentIndex + 1} of ${slides.length})`;
      if (lightboxCounter) lightboxCounter.textContent = `${currentIndex + 1} / ${slides.length}`;
    };

    const activate = (idx) => {
      currentIndex = ((idx % slides.length) + slides.length) % slides.length;
      slides.forEach((s, i) => {
        s.hidden = i !== currentIndex;
      });
      thumbs.forEach((t, i) => {
        const active = i === currentIndex;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
      if (lightbox?.open) syncLightbox();
    };

    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => activate(Number(thumb.dataset.galleryThumb)));
    });

    const zoomBtn = gallery.querySelector('[data-lightbox-open]');
    if (zoomBtn && lightbox && lightboxImg) {
      zoomBtn.addEventListener('click', () => {
        lightboxTrigger = zoomBtn;
        syncLightbox();
        openModalDialog(lightbox);
      });

      lightbox.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => {
        activate(currentIndex - 1);
      });
      lightbox.querySelector('[data-lightbox-next]')?.addEventListener('click', () => {
        activate(currentIndex + 1);
      });
      lightbox.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          activate(currentIndex - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          activate(currentIndex + 1);
        }
      });
    }
  }

  // PDP Qty picker
  const qtyEl = document.querySelector('[data-pdp-qty]');
  const qtyDecBtn = document.querySelector('[data-pdp-qty-dec]');
  const qtyIncBtn = document.querySelector('[data-pdp-qty-inc]');
  const syncPdpQtyState = () => {
    if (!qtyEl) return;
    const cur = Number(qtyEl.textContent) || 1;
    if (qtyDecBtn) {
      if (cur <= 1) qtyDecBtn.setAttribute('aria-disabled', 'true');
      else qtyDecBtn.removeAttribute('aria-disabled');
    }
    if (qtyIncBtn) {
      if (cur >= MAX_QTY) qtyIncBtn.setAttribute('aria-disabled', 'true');
      else qtyIncBtn.removeAttribute('aria-disabled');
    }
  };
  qtyDecBtn?.addEventListener('click', () => {
    if (!qtyEl) return;
    qtyEl.textContent = String(Math.max(1, (Number(qtyEl.textContent) || 1) - 1));
    syncPdpQtyState();
  });
  qtyIncBtn?.addEventListener('click', () => {
    if (!qtyEl) return;
    const cur = Number(qtyEl.textContent) || 1;
    if (cur >= MAX_QTY) {
      showToast(`Maximum quantity (${MAX_QTY}) reached.`);
      return;
    }
    qtyEl.textContent = String(Math.min(MAX_QTY, cur + 1));
    syncPdpQtyState();
  });
  syncPdpQtyState();

  // Sticky mobile ATC (handles gradual scroll, instant jump, and fast fling, #15)
  const sentinel = document.querySelector('[data-sticky-sentinel]');
  const sticky = document.querySelector('[data-sticky-atc]');
  if (sentinel && sticky) {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      sticky.hidden = !(sentinel.getBoundingClientRect().bottom < 0);
    };
    const scheduleUpdate = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(update, { threshold: [0, 1] }).observe(sentinel);
    }
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    update();
  }
}

function setupHoverAltImages() {
  if (!window.matchMedia('(hover: hover)').matches) return;
  document.querySelectorAll('.product-card__media[data-hover-alt]').forEach((media) => {
    const hydrate = () => {
      if (media.querySelector('.product-card__img--alt')) return;
      const src = media.dataset.hoverAlt;
      if (!src) return;
      const altImg = document.createElement('img');
      altImg.src = src;
      altImg.alt = '';
      altImg.width = Number(media.dataset.hoverW) || 1000;
      altImg.height = Number(media.dataset.hoverH) || 1250;
      altImg.decoding = 'async';
      altImg.className = 'product-card__img product-card__img--alt';
      media.appendChild(altImg);
    };
    media.addEventListener('pointerenter', hydrate, { once: true });
    media.addEventListener('focusin', hydrate, { once: true });
  });
}

function setupCollectionFilters() {
  const grid = document.querySelector('[data-collection-grid]');
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll('[data-product-card]'));
  const pills = Array.from(document.querySelectorAll('[data-filter-pill]'));
  const sortSelect = document.querySelector('[data-sort-select]');
  const countEl = document.querySelector('[data-collection-count]');

  const params = new URLSearchParams(window.location.search);
  const initialType = params.get('type');
  const initialSort = params.get('sort');
  let activeFilter = pills.some((p) => p.dataset.filterPill === initialType) ? initialType : 'all';
  if (sortSelect && initialSort && Array.from(sortSelect.options).some((o) => o.value === initialSort)) {
    sortSelect.value = initialSort;
  }

  const syncUrl = () => {
    const next = new URLSearchParams(window.location.search);
    if (activeFilter === 'all') next.delete('type');
    else next.set('type', activeFilter);
    const mode = sortSelect?.value || 'featured';
    if (mode === 'featured') next.delete('sort');
    else next.set('sort', mode);
    const qs = next.toString();
    history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  };

  const apply = (pushUrl = false) => {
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
    pills.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.filterPill === activeFilter)));
    if (countEl) countEl.textContent = `${visible.length} ${visible.length === 1 ? 'product' : 'products'}`;
    if (pushUrl) syncUrl();
  };

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeFilter = pill.dataset.filterPill;
      apply(true);
    });
  });

  sortSelect?.addEventListener('change', () => apply(true));
  apply(false);
}

function setupBlogFilters() {
  const grid = document.querySelector('[data-blog-grid]');
  if (!grid) return;
  const cards = Array.from(grid.querySelectorAll('[data-article-card]'));
  const pills = Array.from(document.querySelectorAll('[data-topic-pill]'));
  const params = new URLSearchParams(window.location.search);
  const initialTopic = params.get('topic');
  let activeTopic = pills.some((p) => p.dataset.topicPill === initialTopic) ? initialTopic : 'all';

  const apply = (pushUrl = false) => {
    pills.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.topicPill === activeTopic)));
    cards.forEach((card) => {
      card.hidden = activeTopic !== 'all' && card.dataset.topic !== activeTopic;
    });
    if (pushUrl) {
      const next = new URLSearchParams(window.location.search);
      if (activeTopic === 'all') next.delete('topic');
      else next.set('topic', activeTopic);
      const qs = next.toString();
      history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
    }
  };

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeTopic = pill.dataset.topicPill;
      apply(true);
    });
  });
  apply(false);
}

function setupCartNoteAndCheckout() {
  const noteInputs = Array.from(document.querySelectorAll('[data-cart-note]'));
  const syncNotes = (val, source = null) => {
    noteInputs.forEach((input) => {
      if (input !== source) input.value = val;
    });
  };
  if (noteInputs.length) {
    syncNotes(loadNote());
    noteInputs.forEach((input) => {
      input.addEventListener('input', () => {
        saveNote(input.value);
        syncNotes(input.value, input);
      });
    });
  }

  document.querySelectorAll('[data-open-checkout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const items = loadCart();
      if (!items.length) return;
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
        row.style.fontSize = '0.875rem';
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
        nRow.style.fontSize = '0.875rem';
        nRow.textContent = `Order note: ${note}`;
        summary.append(nRow);
      }
      totalEl.textContent = money(total);
      checkoutOpenedFromDrawer = Boolean(drawer?.open);
      if (drawer?.open) drawer.close();
      openModalDialog(modal);
    });
  });

  document.querySelector('[data-clear-demo-cart]')?.addEventListener('click', () => {
    saveCart([]);
    saveNote('');
    syncNotes('');
    renderAllCartViews();
    const modal = document.getElementById('demo-checkout-dialog');
    if (modal?.open) modal.close();
    showToast('Demo cart cleared. No order was placed.');
  });
}

let searchIndexCache = null;
let searchIndexPromise = null;

async function fetchSearchIndex() {
  if (searchIndexCache) return { ok: true, items: searchIndexCache };
  if (!searchIndexPromise) {
    searchIndexPromise = fetch(`${PREFIX}assets/search-index.json`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error('Invalid search index');
        searchIndexCache = data;
        return { ok: true, items: data };
      })
      .catch(() => ({ ok: false, items: [] }))
      .finally(() => {
        searchIndexPromise = null;
      });
  }
  return searchIndexPromise;
}

function normalizeSearchQuery(str) {
  return String(str ?? '')
    .toLowerCase()
    .replace(/×/g, ' x ')
    .replace(/(\d+)\s*(mm|ml|g)\b/g, '$1$2')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeSearchHaystack(str) {
  return String(str ?? '')
    .toLowerCase()
    .replace(/×/g, ' x ')
    .replace(/(\d+(?:\s*x\s*\d+)+)\s*(mm|ml|g)\b/g, (full, nums, unit) => {
      const parts = nums.split(/\s*x\s*/).filter(Boolean);
      return `${full} ${parts.map((n) => `${n}${unit} ${n} ${unit}`).join(' ')}`;
    })
    .replace(/(\d+)\s*(mm|ml|g)\b/g, '$1$2 $1 $2')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesSearch(item, rawQuery) {
  const normQuery = normalizeSearchQuery(rawQuery);
  if (!normQuery) return false;
  const haystack = normalizeSearchHaystack(`${item.title} ${item.summary} ${item.tags || ''}`);
  const compactHaystack = haystack.replace(/\s+/g, '');
  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.every((tok) => haystack.includes(tok) || compactHaystack.includes(tok));
}

function renderSearchResults(container, result, query, showEmptyPrompt = false) {
  container.innerHTML = '';
  const q = query.trim();
  if (!q) {
    if (showEmptyPrompt) {
      container.innerHTML =
        '<p class="text-muted">Enter a keyword above (for example: comb, hair tie, castor oil, drying, or shipping) to search tools, care guides, FAQs, and policies.</p>';
    }
    return;
  }
  if (!result.ok) {
    container.innerHTML =
      '<p class="text-muted">Search is temporarily unavailable. Please browse our Hair &amp; Scalp Rituals collection or try again.</p>';
    return;
  }
  const matches = result.items.filter((item) => matchesSearch(item, q));
  if (!matches.length) {
    container.innerHTML =
      '<p class="text-muted">No matching items found. Try browsing our Hair &amp; Scalp Rituals collection or reading How It Works.</p>';
    return;
  }
  matches.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'search-result';
    const meta = document.createElement('span');
    meta.style.fontSize = '0.75rem';
    meta.style.color = 'var(--color-accent)';
    meta.style.fontWeight = '600';
    meta.textContent = item.kind;
    const link = document.createElement('a');
    link.href = `${PREFIX}${item.url}`;
    link.textContent = item.title;
    link.style.fontFamily = 'var(--font-heading)';
    link.style.fontSize = '1.125rem';
    link.style.textDecoration = 'none';
    const desc = document.createElement('p');
    desc.className = 'text-muted';
    desc.style.fontSize = '0.875rem';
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
      const res = await fetchSearchIndex();
      renderSearchResults(modalResults, res, modalInput.value, false);
    });
  }

  const pageInput = document.querySelector('[data-search-page-input]');
  const pageResults = document.querySelector('[data-search-page-results]');
  if (pageInput && pageResults) {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('q') || '';
    pageInput.value = initial;
    if (initial.trim()) {
      fetchSearchIndex().then((res) => renderSearchResults(pageResults, res, initial, true));
    }
    pageInput.closest('form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = pageInput.value.trim();
      const next = new URLSearchParams(window.location.search);
      if (val) next.set('q', val);
      else next.delete('q');
      const qs = next.toString();
      history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
      const res = await fetchSearchIndex();
      renderSearchResults(pageResults, res, val, true);
    });
  }
}

function setFieldError(input, errorEl, message) {
  if (!input || !errorEl) return;
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
  } else {
    input.removeAttribute('aria-invalid');
    errorEl.textContent = '';
  }
}

function isValidEmailValue(input, val) {
  return Boolean(val) && Boolean(input?.checkValidity()) && EMAIL_RE.test(val);
}

function setupForms() {
  document.querySelectorAll('[data-newsletter-form]').forEach((form) => {
    const emailInput = form.querySelector('input[type="email"]');
    const errorEl = form.parentElement?.querySelector('[data-newsletter-error]');
    const status = form.parentElement?.querySelector('[data-newsletter-status]');
    let submitted = false;

    emailInput?.addEventListener('input', () => {
      submitted = false;
      setFieldError(emailInput, errorEl, '');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!emailInput) return;
      const val = emailInput.value.trim();
      if (submitted && !val) return;
      emailInput.value = val;
      if (!isValidEmailValue(emailInput, val)) {
        submitted = false;
        setFieldError(emailInput, errorEl, 'Please enter a valid email address.');
        if (status) status.textContent = '';
        emailInput.focus();
        return;
      }
      setFieldError(emailInput, errorEl, '');
      submitted = true;
      if (status) {
        status.textContent = 'Preview only: no email was subscribed. Shopify Email activates at launch.';
      }
      form.reset();
    });
  });

  const contact = document.querySelector('[data-contact-form]');
  if (contact) {
    const nameInput = contact.querySelector('#c-name');
    const emailInput = contact.querySelector('#c-email');
    const msgInput = contact.querySelector('#c-msg');
    const nameErr = contact.querySelector('[data-field-error="name"]');
    const emailErr = contact.querySelector('[data-field-error="email"]');
    const msgErr = contact.querySelector('[data-field-error="message"]');
    const status = contact.querySelector('[data-contact-status]');
    let submitted = false;

    nameInput?.addEventListener('input', () => {
      submitted = false;
      setFieldError(nameInput, nameErr, '');
    });
    emailInput?.addEventListener('input', () => {
      submitted = false;
      setFieldError(emailInput, emailErr, '');
    });
    msgInput?.addEventListener('input', () => {
      submitted = false;
      setFieldError(msgInput, msgErr, '');
    });

    contact.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = nameInput?.value.trim() || '';
      const emailVal = emailInput?.value.trim() || '';
      const msgVal = msgInput?.value.trim() || '';
      if (submitted && !nameVal && !emailVal && !msgVal) return;
      let firstInvalid = null;

      if (!nameVal) {
        setFieldError(nameInput, nameErr, 'Please enter your name.');
        firstInvalid ||= nameInput;
      } else {
        setFieldError(nameInput, nameErr, '');
      }

      if (emailInput) emailInput.value = emailVal;
      if (!isValidEmailValue(emailInput, emailVal)) {
        setFieldError(emailInput, emailErr, 'Please enter a valid email address.');
        firstInvalid ||= emailInput;
      } else {
        setFieldError(emailInput, emailErr, '');
      }

      if (!msgVal) {
        setFieldError(msgInput, msgErr, 'Please enter a short message so we know how to help.');
        firstInvalid ||= msgInput;
      } else {
        setFieldError(msgInput, msgErr, '');
      }

      if (firstInvalid) {
        submitted = false;
        if (status) status.textContent = '';
        firstInvalid.focus();
        return;
      }

      submitted = true;
      if (status) {
        status.textContent = 'Preview only: no message was sent. Live support activates with our domain inbox.';
      }
      contact.reset();
    });
  }
}

window.addEventListener('storage', (e) => {
  if (e.key === null || e.key === CART_KEY) {
    renderAllCartViews();
  }
  if (e.key === null || e.key === NOTE_KEY) {
    const note = loadNote();
    document.querySelectorAll('[data-cart-note]').forEach((input) => {
      input.value = note;
    });
  }
});

setupDialogs();
setupQuickAdd();
setupPdp();
setupHoverAltImages();
setupCollectionFilters();
setupBlogFilters();
setupCartNoteAndCheckout();
setupSearch();
setupForms();
renderAllCartViews();
