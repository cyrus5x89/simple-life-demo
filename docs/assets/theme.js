// Simple Life LLC storefront interactions (zero external dependencies)
const CART_KEY = 'simple_life_demo_cart_v1';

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
    // Ignore storage quota / privacy mode restrictions
  }
}

function showToast(message) {
  const el = document.querySelector('[data-toast]');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

function setupDialogFallbacks() {
  const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
  const supportsInvoker = 'commandForElement' in HTMLButtonElement.prototype;

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    if (!supportsClosedBy && dialog.getAttribute('closedby') === 'any') {
      let pressedOutside = false;
      const isOutside = (event) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      dialog.addEventListener('pointerdown', (event) => {
        pressedOutside = isOutside(event);
      });
      dialog.addEventListener('pointerup', (event) => {
        if (pressedOutside && isOutside(event)) dialog.close();
      });
    }
  });

  if (!supportsInvoker) {
    document.addEventListener('click', (event) => {
      const opener = event.target.closest('[data-dialog-open]');
      if (opener) {
        const target = document.getElementById(opener.getAttribute('data-dialog-open'));
        if (target && !target.open) target.showModal();
        return;
      }
      const closer = event.target.closest('[data-dialog-close]');
      if (closer) {
        const target = document.getElementById(closer.getAttribute('data-dialog-close'));
        if (target && target.open) target.close();
      }
    });
  }

  document.querySelectorAll('[data-nav-close]').forEach((link) => {
    link.addEventListener('click', () => {
      const menu = document.getElementById('mobile-menu-dialog');
      if (menu && menu.open) menu.close();
    });
  });
}

function setupGallery() {
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  const slides = Array.from(gallery.querySelectorAll('[data-gallery-slide]'));
  const thumbs = Array.from(gallery.querySelectorAll('[data-gallery-thumb]'));

  const activate = (index) => {
    const idx = Math.max(0, Math.min(slides.length - 1, Number(index) || 0));
    slides.forEach((slide, i) => {
      const active = i === idx;
      slide.hidden = !active;
      slide.classList.toggle('is-active', active);
    });
    thumbs.forEach((thumb, i) => {
      const active = i === idx;
      thumb.classList.toggle('is-active', active);
      thumb.setAttribute('aria-pressed', String(active));
    });
  };

  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', () => activate(thumb.dataset.galleryThumb));
  });

  gallery._activateSlide = activate;
}

function getSelectedVariant() {
  const checked = document.querySelector('[data-variant-radio]:checked');
  if (!checked) return null;
  return {
    id: checked.value,
    title: checked.dataset.title,
    short: checked.dataset.short,
    price: Number(checked.dataset.price),
    image: checked.dataset.image,
    slide: Number(checked.dataset.slide || 0)
  };
}

function syncVariantUI() {
  const variant = getSelectedVariant();
  if (!variant) return;

  document.querySelectorAll('[data-variant-card]').forEach((card) => {
    card.classList.toggle('is-selected', card.dataset.variantCard === variant.id);
  });

  const priceEl = document.querySelector('[data-buybox-price]');
  if (priceEl) priceEl.textContent = money(variant.price);

  const mainAtc = document.querySelector('[data-sticky-sentinel]');
  if (mainAtc) mainAtc.textContent = `Add to Cart — ${money(variant.price)}`;

  const stickyTitle = document.querySelector('[data-sticky-title]');
  const stickyPrice = document.querySelector('[data-sticky-price]');
  if (stickyTitle) stickyTitle.textContent = variant.short;
  if (stickyPrice) stickyPrice.textContent = money(variant.price);

  const gallery = document.querySelector('[data-gallery]');
  if (gallery && typeof gallery._activateSlide === 'function') {
    gallery._activateSlide(variant.slide);
  }
}

function renderCart() {
  const items = loadCart();
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
  });

  const body = document.querySelector('[data-cart-items]');
  const footer = document.querySelector('[data-cart-footer]');
  const subtotalEl = document.querySelector('[data-cart-subtotal]');
  if (!body || !footer || !subtotalEl) return;

  subtotalEl.textContent = money(subtotal);

  if (items.length === 0) {
    body.innerHTML = '<p class="cart-drawer__empty">Your cart is currently empty.</p>';
    footer.hidden = true;
    return;
  }

  footer.hidden = false;
  body.innerHTML = '';

  items.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'cart-item';

    const img = document.createElement('img');
    img.className = 'cart-item__img';
    img.src = item.image;
    img.alt = item.title;
    img.width = 72;
    img.height = 88;

    const info = document.createElement('div');
    info.className = 'cart-item__info';

    const title = document.createElement('p');
    title.className = 'cart-item__title';
    title.textContent = item.title;

    const price = document.createElement('p');
    price.className = 'cart-item__price price-tabular';
    price.textContent = money(item.price * item.qty);

    const controls = document.createElement('div');
    controls.className = 'cart-item__controls';

    const dec = document.createElement('button');
    dec.type = 'button';
    dec.className = 'qty-btn';
    dec.setAttribute('aria-label', `Decrease quantity of ${item.title}`);
    dec.textContent = '-';
    dec.addEventListener('click', () => updateQty(item.id, -1));

    const qty = document.createElement('span');
    qty.className = 'qty-val';
    qty.textContent = String(item.qty);

    const inc = document.createElement('button');
    inc.type = 'button';
    inc.className = 'qty-btn';
    inc.setAttribute('aria-label', `Increase quantity of ${item.title}`);
    inc.textContent = '+';
    inc.addEventListener('click', () => updateQty(item.id, 1));

    const rem = document.createElement('button');
    rem.type = 'button';
    rem.className = 'remove-btn';
    rem.textContent = 'Remove';
    rem.addEventListener('click', () => removeItem(item.id));

    controls.append(dec, qty, inc, rem);
    info.append(title, price, controls);
    row.append(img, info);
    body.append(row);
  });
}

function addItem(variant) {
  const items = loadCart();
  const existing = items.find((i) => i.id === variant.id);
  if (existing) existing.qty += 1;
  else items.push({ id: variant.id, title: variant.title, price: variant.price, image: variant.image, qty: 1 });
  saveCart(items);
  renderCart();

  const drawer = document.getElementById('cart-drawer');
  if (drawer && !drawer.open) drawer.showModal();
}

function updateQty(id, delta) {
  const items = loadCart();
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) return;
  items[idx].qty += delta;
  if (items[idx].qty <= 0) items.splice(idx, 1);
  saveCart(items);
  renderCart();
}

function removeItem(id) {
  saveCart(loadCart().filter((i) => i.id !== id));
  renderCart();
}

function setupCheckout() {
  const openBtn = document.querySelector('[data-open-checkout]');
  const clearBtn = document.querySelector('[data-clear-demo-cart]');
  const cartDrawer = document.getElementById('cart-drawer');
  const modal = document.getElementById('demo-checkout-dialog');
  const summary = document.querySelector('[data-checkout-summary]');
  const totalEl = document.querySelector('[data-checkout-total]');
  if (!openBtn || !modal || !summary || !totalEl) return;

  openBtn.addEventListener('click', () => {
    const items = loadCart();
    const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    summary.innerHTML = '';
    items.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'checkout-summary__row';
      const label = document.createElement('span');
      label.textContent = `${item.qty} x ${item.title}`;
      const val = document.createElement('strong');
      val.className = 'price-tabular';
      val.textContent = money(item.price * item.qty);
      row.append(label, val);
      summary.append(row);
    });
    totalEl.textContent = money(total);
    if (cartDrawer && cartDrawer.open) cartDrawer.close();
    modal.showModal();
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      saveCart([]);
      renderCart();
      if (modal.open) modal.close();
      showToast('Demo cart cleared. No order was placed.');
    });
  }
}

function setupStickyAtc() {
  const sentinel = document.querySelector('[data-sticky-sentinel]');
  const sticky = document.querySelector('[data-sticky-atc]');
  if (!sentinel || !sticky) return;

  const update = () => {
    const scrolledPast = sentinel.getBoundingClientRect().bottom < 0;
    sticky.hidden = !scrolledPast;
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(update, { threshold: [0, 1] });
    observer.observe(sentinel);
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

function setupContactForm() {
  const form = document.querySelector('[data-contact-form]');
  const status = document.querySelector('[data-contact-status]');
  if (!form || !status) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      status.textContent = 'Please complete your name, email address, and message before submitting.';
      status.hidden = false;
      form.reportValidity();
      return;
    }
    status.textContent = 'Preview only: no email was sent. Live customer support activates when Simple Life LLC connects its domain inbox.';
    status.hidden = false;
    form.reset();
  });
}

function init() {
  setupDialogFallbacks();
  setupGallery();

  document.querySelectorAll('[data-variant-radio]').forEach((radio) => {
    radio.addEventListener('change', syncVariantUI);
  });

  document.querySelectorAll('[data-select-variant]').forEach((link) => {
    link.addEventListener('click', () => {
      const val = link.dataset.selectVariant;
      const radio = document.querySelector(`[data-variant-radio][value="${val}"]`);
      if (radio) {
        radio.checked = true;
        syncVariantUI();
      }
    });
  });

  document.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const variant = getSelectedVariant();
      if (variant) addItem(variant);
    });
  });

  setupCheckout();
  setupStickyAtc();
  setupContactForm();
  syncVariantUI();
  renderCart();
}

init();
