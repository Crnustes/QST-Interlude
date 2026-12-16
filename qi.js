/* ==========================================================================
   QST — INTERLUDE · Issue 06 · For Her
   JS sin dependencias. Todo vive dentro de #qi-interlude.
   ========================================================================== */
(() => {
  'use strict';
  const root = document.getElementById('qi-interlude');
  if (!root) return;

  /* ---------- Utilidades ---------- */
  const $  = (s, c = root) => c.querySelector(s);
  const $$ = (s, c = root) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp  = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => innerWidth <= 900;
  const pad2 = n => String(n).padStart(2, '0');

  const DATA = JSON.parse($('#qi-data').textContent);
  const P = DATA.products;
  const MEDIA = root.dataset.media || 'media/';
  const src = k => (k.includes('/') ? k : `${MEDIA}${k}.webp`);
  // Versión de 700 px para tarjetas, miniaturas y carrito (≈3x más liviana)
  const sm = k => (k.includes("/") ? k : `${MEDIA}${k}-700.webp`);
  const store = (s, k, v) => { try { const st = window[s]; return v === undefined ? st.getItem(k) : st.setItem(k, v); } catch (e) { return null; } };
  const money = n => '$ ' + Number(n).toLocaleString('es-CO');

  let vw = innerWidth, vh = innerHeight;

  /* ==========================================================================
     00 · Preloader + entrada del hero
     ========================================================================== */
  const loader = $('[data-qi-loader]');
  const startHero = () => { root.classList.add('is-ready'); covers.start(); };

  function runLoader() {
    const seen = store('sessionStorage','qi-seen');
    if (seen || reduce) { loader.classList.add('is-gone'); requestAnimationFrame(startHero); return; }

    document.body.classList.add('qi-lock');
    const countEl = $('[data-qi-count]'), bar = $('[data-qi-loadbar]');
    const first = $('.qi-hero__cut.is-active');
    let assetsReady = false;
    Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      first.complete ? Promise.resolve() : new Promise(r => { first.onload = first.onerror = r; })
    ]).then(() => { assetsReady = true; });
    setTimeout(() => { assetsReady = true; }, 4000); // nunca bloquear más de 4s

    const t0 = performance.now(), DUR = 1500;
    let shown = 0;
    const tick = now => {
      const target = Math.min((now - t0) / DUR, assetsReady ? 1 : .86);
      shown = lerp(shown, target, .12);
      if (target === 1 && shown > .995) shown = 1;
      countEl.textContent = pad2(Math.round(easeInOut(shown) * 6));
      bar.style.transform = `scaleX(${shown})`;
      if (shown < 1) return requestAnimationFrame(tick);
      setTimeout(() => {
        loader.classList.add('is-done');
        setTimeout(startHero, 280);
        setTimeout(() => {
          loader.classList.add('is-gone');
          document.body.classList.remove('qi-lock');
          store('sessionStorage','qi-seen','1');
        }, 1150);
      }, 220);
    };
    requestAnimationFrame(tick);
  }

  // índice por letra para el stagger del titular
  $$('.qi-hero .qi-title-svg path').forEach((p, i) => p.style.setProperty('--i', i));

  /* ---------- Covers rotativos del hero ---------- */
  const covers = (() => {
    const cuts = $$('.qi-hero__cut');
    const names = ['Main character. Low-key.', 'Baggy, but on purpose.', 'Quiet flex.'];
    const nEl = $('[data-qi-cover-n]'), nameEl = $('[data-qi-cover-name]'), barEl = $('[data-qi-cover-bar]');
    const DUR = 3200;
    let i = 0, timer = null, anim = null, visible = true, started = false;

    const go = next => {
      const cur = cuts[i];
      cur.classList.add('is-leaving');
      cur.classList.remove('is-active');
      setTimeout(() => cur.classList.remove("is-leaving"), 700);
      i = next % cuts.length;
      cuts[i].classList.add('is-active');
      nEl.textContent = pad2(i + 1);
      nameEl.textContent = names[i] || '';
      cycle();
    };
    const cycle = () => {
      clearTimeout(timer);
      if (anim) anim.cancel();
      if (!visible || reduce) return;
      anim = barEl.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: DUR, easing: 'linear', fill: 'forwards' });
      timer = setTimeout(() => go(i + 1), DUR);
    };
    return {
      start() {
        if (started) return; started = true;
        setTimeout(() => cuts.forEach(c => { c.loading = 'eager'; }), 400); // las otras portadas, después de lo urgente
        setTimeout(cycle, 900);
      },
      setVisible(v) { if (v === visible) return; visible = v; if (started) cycle(); }
    };
  })();

  /* ==========================================================================
     Texto: split por palabras (respeta <em>)
     ========================================================================== */
  function splitWords(el) {
    let idx = 0;
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', idx++);
            w.appendChild(s); frag.appendChild(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(el);
  }
  $$('[data-qi-split]').forEach(splitWords);

  // Intro: palabras que se "encienden" con el scroll
  const introText = $('[data-qi-words]');
  introText.innerHTML = introText.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  const introWords = $$('.w', introText);

  /* ==========================================================================
     Productos (en Shopify estos datos vendrán de Liquid)
     ========================================================================== */
  const swatchesHTML = (p, ci) => p.colors.map((c, i) =>
    `<button type="button" class="qi-swatch" style="--c:${c.hex}" data-qi-swatch="${i}" aria-pressed="${i === ci}" aria-label="Color ${c.name}"></button>`).join('');

  const sizesHTML = (p, preset) => p.sizes.map(s => {
    const out = (p.soldout || []).includes(s);
    return `<button type="button" class="qi-size" data-qi-size="${s}" aria-pressed="${s === preset}" ${out ? 'disabled aria-label="' + s + ' agotada"' : ''}>${s}</button>`;
  }).join('');

  const dotsHTML = n => (n > 1 ? Array.from({ length: n }, (_, i) => `<i class="${i === 0 ? 'is-on' : ''}"></i>`).join('') : '');

  function cardHTML(id, i) {
    const p = P[id]; if (!p) return '';
    const c = p.colors[0];
    const preset = p.sizes.length === 1 ? p.sizes[0] : '';
    return `
    <article class="qi-card" data-qi-pid="${id}" data-color="0" data-size="${preset}" style="--i:${i}">
      <button type="button" class="qi-card__media" data-qi-quick aria-label="${p.name}: ver fotos, detalles y tallas">
        ${p.badge ? `<span class="qi-card__badge">${p.badge}</span>` : ''}
        <img class="is-on" src="${sm(c.img[0])}" alt="${p.name} — ${c.name}" loading="lazy" decoding="async" width="700" height="1050" data-qi-layer>
        <img src="${sm(c.img[1] || c.img[0])}" alt="" loading="lazy" decoding="async" width="700" height="1050" data-qi-layer>
        <span class="qi-card__dots" data-qi-dots aria-hidden="true">${dotsHTML(c.img.length)}</span>
        <span class="qi-card__quick" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="qi-micro qi-card__quicktxt">Vista rápida</span></span>
      </button>
      <div class="qi-card__row"><h3 class="qi-card__name">${p.name}</h3><span class="qi-card__price">${money(p.price)}</span></div>
      <div class="qi-card__opt"><span class="qi-micro qi-card__optlabel" data-qi-colorname>${c.name}</span>${swatchesHTML(p, 0)}</div>
      <div class="qi-sizes" role="group" aria-label="Talla">${sizesHTML(p, preset)}</div>
      <p class="qi-card__msg" aria-live="polite" data-qi-msg></p>
      <button type="button" class="qi-btn qi-btn--full" data-qi-add>Agregar</button>
    </article>`;
  }
  $$('[data-qi-products]').forEach(box => {
    box.innerHTML = box.dataset.qiProducts.split(',').map((id, i) => cardHTML(id.trim(), i)).join('');
  });

  /* ---------- Looks ---------- */
  const looks = DATA.looks;
  const tabsBox = $('[data-qi-look-tabs]'), mediaBox = $('[data-qi-look-media]'), itemsBox = $('[data-qi-look-items]');
  let lookIdx = 0;
  tabsBox.innerHTML = looks.map((l, i) =>
    `<button type="button" class="qi-tab" role="tab" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-qi-look-tab="${i}"><span class="qi-micro">Look</span><b>${pad2(i + 1)}</b></button>`).join('');
  mediaBox.insertAdjacentHTML('afterbegin', looks.map((l, i) =>
    `<div class="qi-look-img ${i === 0 ? 'is-active' : ''}"><img src="${src(l.img)}" alt="Look ${pad2(i + 1)} — ${l.mood}" loading="lazy" width="1100" height="1650"></div>`).join(''));
  const lookCounter = $('[data-qi-look-counter]');

  // Pestañas con flechas del teclado (patrón tablist)
  tabsBox.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? looks.length - 1
      : (lookIdx + (e.key === 'ArrowRight' ? 1 : -1) + looks.length) % looks.length;
    renderLook(n);
    $$('[data-qi-look-tab]')[n].focus();
  });
  // Deslizar la foto con el dedo para cambiar de look
  let swipeX = null, swipeY = null;
  mediaBox.addEventListener('touchstart', e => { swipeX = e.touches[0].clientX; swipeY = e.touches[0].clientY; }, { passive: true });
  mediaBox.addEventListener('touchend', e => {
    if (swipeX === null) return;
    const dx = e.changedTouches[0].clientX - swipeX, dy = e.changedTouches[0].clientY - swipeY;
    swipeX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) renderLook((lookIdx + (dx < 0 ? 1 : -1) + looks.length) % looks.length);
  }, { passive: true });

  function renderLook(n) {
    lookIdx = n;
    const l = looks[n];
    $$('[data-qi-look-tab]').forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
    $$('.qi-look-img', mediaBox).forEach((m, i) => m.classList.toggle('is-active', i === n));
    lookCounter.textContent = `${pad2(n + 1)} / ${pad2(looks.length)}`;
    $('[data-qi-look-mood]').textContent = l.mood;

    $$('.qi-hot', mediaBox).forEach(h => h.remove());
    l.items.forEach((it, i) => {
      const p = P[it.id];
      mediaBox.insertAdjacentHTML('beforeend',
        `<button type="button" class="qi-hot${it.x > 50 ? ' is-left' : ''}" style="--x:${it.x}%;--y:${it.y}%;--i:${i}" data-qi-hot="${i}" aria-label="${p.name}, ${money(p.price)}. Ver en la lista"><span class="qi-micro" aria-hidden="true">${p.name} — ${money(p.price)}</span></button>`);
    });
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.qi-hot', mediaBox).forEach(h => h.classList.add('is-current'))));

    itemsBox.innerHTML = l.items.map((it, i) => {
      const p = P[it.id], ci = it.color || 0, c = p.colors[ci];
      const preset = p.sizes.length === 1 ? p.sizes[0] : '';
      return `
      <div class="qi-litem" data-qi-pid="${it.id}" data-color="${ci}" data-size="${preset}" data-on="1" style="--i:${i}">
        <button type="button" class="qi-check" role="checkbox" aria-checked="true" data-qi-check aria-label="Incluir ${p.name}"></button>
        <button type="button" class="qi-litem__thumb" data-qi-quick aria-label="${p.name}: ver fotos y detalles"><img src="${sm(c.img[0])}" alt="${p.name}" data-qi-img="0" loading="lazy"></button>
        <div class="qi-litem__info">
          <div class="qi-card__row"><span class="qi-card__name">${p.name}</span><span class="qi-card__price">${money(p.price)}</span></div>
          <div class="qi-litem__vars">
            <div class="qi-card__opt"><span class="qi-micro qi-card__optlabel" data-qi-colorname>${c.name}</span>${swatchesHTML(p, ci)}</div>
            <div class="qi-sizes" role="group" aria-label="Talla">${sizesHTML(p, preset)}</div>
          </div>
          <p class="qi-card__msg" aria-live="polite" data-qi-msg></p>
        </div>
      </div>`;
    }).join('');
    updateLookTotal();
  }
  function updateLookTotal() {
    const on = $$('.qi-litem[data-on="1"]', itemsBox);
    const total = on.reduce((s, el) => s + P[el.dataset.qiPid].price, 0);
    const btn = $('[data-qi-add-look]');
    btn.textContent = on.length ? `Agregar el look completo — ${money(total)}` : 'Selecciona al menos una prenda';
    btn.disabled = !on.length;
  }
  renderLook(0);

  /* ==========================================================================
     Carrito (prototipo: localStorage · Shopify: /cart/add.js)
     ========================================================================== */
  const cart = {
    items: JSON.parse(store('localStorage','qi-cart') || '[]'),
    save() { store('localStorage','qi-cart', JSON.stringify(this.items)); },
    add(id, color, size, qty = 1) {
      const key = `${id}|${color}|${size}`;
      const found = this.items.find(i => i.key === key);
      found ? (found.qty += qty) : this.items.push({ key, id, color: +color, size, qty });
      this.save(); renderCart(true);
    },
    set(key, qty) {
      const it = this.items.find(i => i.key === key); if (!it) return;
      it.qty = qty; if (qty <= 0) this.items = this.items.filter(i => i.key !== key);
      this.save(); renderCart();
    },
    count() { return this.items.reduce((s, i) => s + i.qty, 0); },
    total() { return this.items.reduce((s, i) => s + P[i.id].price * i.qty, 0); }
  };

  const cartEl = $('[data-qi-cart]'), cartItems = $('[data-qi-cart-items]');
  function renderCart(bump) {
    const n = cart.count();
    $$('[data-qi-cart-count]').forEach(el => {
      el.textContent = n;
      el.classList.toggle('has-items', n > 0);
      if (bump && el.classList.contains('qi-count')) { el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
    });
    $('[data-qi-cart-total]').textContent = money(cart.total());
    $('[data-qi-checkout]').disabled = !n;
    cartItems.innerHTML = n ? cart.items.map(it => {
      const p = P[it.id], c = p.colors[it.color];
      return `<div class="qi-citem">
        <img src="${sm(c.img[0])}" alt="${p.name}">
        <div class="qi-citem__info">
          <span class="qi-card__name">${p.name}</span>
          <span class="qi-micro qi-muted">${c.name} · Talla ${it.size}</span>
          <div class="qi-qty"><button type="button" data-qi-qty="-1" data-key="${it.key}" aria-label="Menos">−</button><span>${it.qty}</span><button type="button" data-qi-qty="1" data-key="${it.key}" aria-label="Más">+</button></div>
        </div>
        <div class="qi-citem__right"><span class="qi-card__price">${money(p.price * it.qty)}</span><button type="button" class="qi-micro qi-citem__rm" data-qi-rm="${it.key}">Quitar</button></div>
      </div>`;
    }).join('') : `<div class="qi-cart__empty"><p>Tu bolsa está vacía.</p><span class="qi-micro qi-muted">Your next favorite look is waiting.</span><a href="#qi-denim" class="qi-btn" data-qi-close-cart>Explorar el denim</a></div>`;
  }
  renderCart();

  let lastFocus = null;
  const openCart = () => {
    lastFocus = document.activeElement;
    cartEl.classList.add('is-open'); cartEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('qi-lock');
    setTimeout(() => $('.qi-cart__head button', cartEl).focus(), 300);
  };
  const closeCart = () => {
    cartEl.classList.remove('is-open'); cartEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('qi-lock');
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  };
  addEventListener('keydown', e => {
    if (!cartEl.classList.contains('is-open')) return;
    if (e.key === 'Escape') return closeCart();
    if (e.key === 'Tab') { // mantener el foco dentro del carrito
      const f = $$('button:not([disabled]), a[href]', $('.qi-cart__panel'));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Toast ---------- */
  const toastEl = $('[data-qi-toast]');
  let toastT;
  function toast(imgKey, title, sub, withCart = true) {
    toastEl.innerHTML = `${imgKey ? `<img src="${sm(imgKey)}" alt="">` : ''}
      <div class="qi-toast__txt"><b>${title}</b><span class="qi-micro">${sub}</span></div>
      ${withCart ? '<button type="button" data-qi-open-cart>Ver bolsa</button>' : ''}`;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 3400);
  }

  /* ---------- Selección de variante ---------- */
  function setColor(host, ci) {
    const p = P[host.dataset.qiPid], c = p.colors[ci];
    host.dataset.color = ci;
    $$('[data-qi-swatch]', host).forEach((b, i) => b.setAttribute('aria-pressed', i === ci));
    $('[data-qi-colorname]', host).textContent = c.name;
    if (host.classList.contains('qi-card')) return cardGallery.reset(host, true);
    if (host === pdpDialog) return pdp.setGallery(0);
    $$('[data-qi-img]', host).forEach(im => {
      const k = c.img[+im.dataset.qiImg] || c.img[0];
      if (im.getAttribute('src') === sm(k)) return;
      im.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
      im.src = sm(k);
      if (im.dataset.qiImg === '0') im.alt = `${p.name} — ${c.name}`;
    });
  }
  function validate(host) {
    if (host.dataset.size) return true;
    const sizes = $('.qi-sizes', host), msg = $('[data-qi-msg]', host);
    sizes.classList.remove('is-shake'); void sizes.offsetWidth; sizes.classList.add('is-shake');
    msg.textContent = 'Elige tu talla';
    return false;
  }
  function addFromCard(card, btn) {
    if (!validate(card)) return;
    const { qiPid: id, color, size } = card.dataset, p = P[id];
    cart.add(id, color, size);
    btn.classList.add('is-added'); btn.textContent = 'Agregado ✓';
    setTimeout(() => { btn.classList.remove('is-added'); btn.textContent = btn.dataset.label || 'Agregar'; }, 1700);
    toast(p.colors[color].img[0], p.name, `${p.colors[color].name} · Talla ${size} · ${money(p.price)}`);
  }
  /* ---------- Tarjeta: las fotos van cambiando al pasar el mouse ---------- */
  const cardGallery = (() => {
    const st = new WeakMap(); // card → { k, timer }
    const gal = card => P[card.dataset.qiPid].colors[+card.dataset.color].img;
    const show = (card, k, instant) => {
      const g = gal(card), layers = $$('[data-qi-layer]', card);
      const cur = layers.find(l => l.classList.contains('is-on')) || layers[0];
      const next = layers.find(l => l !== cur);
      const url = sm(g[k]);
      const swap = () => { next.classList.add('is-on'); cur.classList.remove('is-on'); };
      if (cur.getAttribute('src') === url) { /* ya visible */ }
      else {
        next.src = url;
        if (instant) { next.style.transition = 'none'; swap(); requestAnimationFrame(() => { next.style.transition = ''; }); }
        else (next.decode ? next.decode().catch(() => {}) : Promise.resolve()).then(swap);
      }
      $$('[data-qi-dots] i', card).forEach((d, i) => d.classList.toggle('is-on', i === k));
      st.get(card).k = k;
    };
    const stop = card => { const s = st.get(card); if (s) clearInterval(s.timer); };
    return {
      init(card) { st.set(card, { k: 0, timer: null }); },
      start(card, every = 1100) {
        const g = gal(card); if (g.length < 2 || reduce) return;
        const s = st.get(card); if (s.running) return;
        stop(card); s.running = true;
        if (every === 1100) show(card, 1); // hover: cambia de inmediato
        s.timer = setInterval(() => show(card, (s.k + 1) % g.length), every);
      },
      stop(card) { const s = st.get(card); if (!s || !s.running) return; stop(card); s.running = false; show(card, 0); },
      reset(card, animate) {
        const s = st.get(card), was = s && s.running;
        stop(card); if (s) s.running = false;
        if (was && !hoverDevice) setTimeout(() => this.start(card, 1800), 50);
        $('[data-qi-dots]', card).innerHTML = dotsHTML(gal(card).length);
        show(card, 0, !animate);
        const img = $('[data-qi-layer].is-on', card);
        img.alt = `${P[card.dataset.qiPid].name} — ${P[card.dataset.qiPid].colors[+card.dataset.color].name}`;
      }
    };
  })();
  const hoverDevice = matchMedia('(hover:hover)').matches;
  // Táctil: las fotos rotan solas mientras la tarjeta está bien a la vista
  const cardIO = hoverDevice ? null : new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting && en.intersectionRatio >= .7) cardGallery.start(en.target, 1800);
    else cardGallery.stop(en.target);
  }), { threshold: [0, .7] });
  $$('.qi-card').forEach(card => {
    cardGallery.init(card);
    if (cardIO) return cardIO.observe(card);
    const media = $('.qi-card__media', card);
    media.addEventListener('pointerenter', () => cardGallery.start(card));
    media.addEventListener('pointerleave', () => cardGallery.stop(card));
  });

  /* ---------- Vista rápida de producto (popup) con galería y zoom ---------- */
  const pdpEl = $('[data-qi-pdp]'), pdpDialog = $('.qi-pdp__dialog', pdpEl);
  const pdp = (() => {
    const stage = $('[data-qi-pdp-stage]', pdpEl), img = $('[data-qi-pdp-img]', pdpEl);
    const thumbs = $('[data-qi-pdp-thumbs]', pdpEl), count = $('[data-qi-pdp-count]', pdpEl);
    const zoomBtn = $('[data-qi-pdp-zoom]', pdpEl);
    let k = 0, opener = null, zoomed = false;
    const gal = () => P[pdpDialog.dataset.qiPid].colors[+pdpDialog.dataset.color].img;

    const setZoom = (on, x = 50, y = 50) => {
      zoomed = on;
      stage.classList.toggle('is-zoom', on);
      zoomBtn.setAttribute('aria-pressed', on);
      zoomBtn.textContent = on ? '⊖ Salir del zoom' : '⊕ Zoom';
      img.style.transformOrigin = `${x}% ${y}%`;
    };
    const go = n => {
      const g = gal();
      k = (n + g.length) % g.length;
      setZoom(false);
      const p = P[pdpDialog.dataset.qiPid];
      img.src = src(g[k]);
      img.alt = `${p.name} — foto ${k + 1} de ${g.length}`;
      if (!reduce) img.animate([{ opacity: .3, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' });
      count.textContent = `${k + 1} / ${g.length}`;
      $$('button', thumbs).forEach((b, i) => { b.setAttribute('aria-current', i === k); });
      const active = $$('button', thumbs)[k];
      if (active) active.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      const one = g.length < 2;
      $$('[data-qi-pdp-step]', pdpEl).forEach(b => { b.hidden = one; });
      count.hidden = one;
    };
    const setGallery = start => {
      const g = gal(), p = P[pdpDialog.dataset.qiPid];
      thumbs.innerHTML = g.map((key, i) =>
        `<button type="button" data-qi-pdp-thumb="${i}" aria-label="Ver foto ${i + 1}"><img src="${sm(key)}" alt="" loading="lazy"></button>`).join('');
      go(start || 0);
      void p;
    };

    // Zoom: sigue al mouse / al dedo
    const pos = e => {
      const r = stage.getBoundingClientRect();
      return [clamp((e.clientX - r.left) / r.width) * 100, clamp((e.clientY - r.top) / r.height) * 100];
    };
    let downAt = null, swipeStart = null;
    stage.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      downAt = { x: e.clientX, y: e.clientY, t: Date.now() };
      if (!zoomed && e.pointerType !== 'mouse') swipeStart = e.clientX;
      if (zoomed) stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', e => {
      if (!zoomed) return;
      const [x, y] = pos(e);
      img.style.transformOrigin = `${x}% ${y}%`;
    });
    stage.addEventListener('pointerup', e => {
      if (!downAt || e.target.closest('button')) { downAt = null; return; }
      const dx = e.clientX - downAt.x, dy = e.clientY - downAt.y;
      const tap = Math.abs(dx) < 8 && Math.abs(dy) < 8 && Date.now() - downAt.t < 350;
      if (swipeStart !== null && !zoomed && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(k + (dx < 0 ? 1 : -1));
      else if (tap) { const [x, y] = pos(e); setZoom(!zoomed, x, y); }
      downAt = null; swipeStart = null;
    });

    const open = (id, ci, from) => {
      const p = P[id];
      opener = from || document.activeElement;
      pdpDialog.dataset.qiPid = id;
      pdpDialog.dataset.color = ci || 0;
      pdpDialog.dataset.size = p.sizes.length === 1 ? p.sizes[0] : '';
      $('[data-qi-pdp-cat]', pdpEl).textContent = p.cat || '';
      $('[data-qi-pdp-name]', pdpEl).textContent = p.name;
      $('[data-qi-pdp-price]', pdpEl).textContent = money(p.price);
      $('[data-qi-pdp-desc]', pdpEl).textContent = p.desc || '';
      $('[data-qi-pdp-fit]', pdpEl).textContent = p.fit || '—';
      $('[data-qi-pdp-mat]', pdpEl).textContent = p.material || '—';
      $('[data-qi-pdp-features]', pdpEl).innerHTML = (p.features || []).map(f => `<li><b>${f.t}</b><span>${f.s}</span></li>`).join('');
      $('[data-qi-pdp-swatches]', pdpEl).innerHTML = swatchesHTML(p, +pdpDialog.dataset.color);
      $('[data-qi-colorname]', pdpEl).textContent = p.colors[+pdpDialog.dataset.color].name;
      $('[data-qi-pdp-sizes]', pdpEl).innerHTML = sizesHTML(p, pdpDialog.dataset.size);
      $('[data-qi-msg]', pdpEl).textContent = '';
      setGallery(0);
      pdpDialog.scrollTop = 0;
      pdpEl.classList.add('is-open'); pdpEl.setAttribute('aria-hidden', 'false');
      document.body.classList.add('qi-lock');
      setTimeout(() => $('.qi-pdp__close', pdpEl).focus(), 250);
    };
    const close = () => {
      setZoom(false);
      pdpEl.classList.remove('is-open'); pdpEl.setAttribute('aria-hidden', 'true');
      if (!cartEl.classList.contains('is-open')) document.body.classList.remove('qi-lock');
      if (opener) opener.focus({ preventScroll: true });
    };
    addEventListener('keydown', e => {
      if (!pdpEl.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.stopImmediatePropagation(); return zoomed ? setZoom(false) : close(); }
      if (e.key === 'ArrowRight' && !e.target.closest('.qi-sizes')) go(k + 1);
      if (e.key === 'ArrowLeft' && !e.target.closest('.qi-sizes')) go(k - 1);
      if (e.key === 'Tab') {
        const f = $$('button:not([disabled]):not([hidden]), a[href]', pdpDialog);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }, true);
    return { open, close, go: d => go(k + d), to: go, zoom: () => setZoom(!zoomed), setGallery, isOpen: () => pdpEl.classList.contains('is-open') };
  })();

  function addLook() {
    const on = $$('.qi-litem[data-on="1"]', itemsBox);
    const ok = on.map(validate).every(Boolean);
    if (!ok) return;
    on.forEach(el => cart.add(el.dataset.qiPid, el.dataset.color, el.dataset.size));
    const first = P[on[0].dataset.qiPid];
    toast(looks[lookIdx].img, `Look ${pad2(lookIdx + 1)} agregado`, `${on.length} prenda${on.length > 1 ? 's' : ''} · ${money(on.reduce((s, el) => s + P[el.dataset.qiPid].price, 0))}`);
    void first;
  }

  /* ---------- Delegación de eventos ---------- */
  root.addEventListener('click', e => {
    const t = e.target.closest('button, a'); if (!t || !root.contains(t)) return;
    const host = t.closest('[data-qi-pid]');

    if (t.matches('[data-qi-noop]')) { e.preventDefault(); return; }
    if (t.matches('[data-qi-quick]')) { if (host.classList.contains('qi-card')) cardGallery.stop(host); return pdp.open(host.dataset.qiPid, +host.dataset.color, t); }
    if (t.matches('[data-qi-pdp-close]')) return pdp.close();
    if (t.matches('[data-qi-pdp-step]')) return pdp.go(+t.dataset.qiPdpStep);
    if (t.matches('[data-qi-pdp-thumb]')) return pdp.to(+t.dataset.qiPdpThumb);
    if (t.matches('[data-qi-pdp-zoom]')) return pdp.zoom();
    if (t.matches('[data-qi-swatch]')) return setColor(host, +t.dataset.qiSwatch);
    if (t.matches('[data-qi-size]')) {
      host.dataset.size = t.dataset.qiSize;
      $$('[data-qi-size]', host).forEach(b => b.setAttribute('aria-pressed', b === t));
      $('[data-qi-msg]', host).textContent = '';
      return;
    }
    if (t.matches('[data-qi-add]')) return addFromCard(host, t);
    if (t.matches('[data-qi-check]')) {
      const on = host.dataset.on !== '1';
      host.dataset.on = on ? '1' : '0';
      host.classList.toggle('is-off', !on);
      t.setAttribute('aria-checked', on);
      return updateLookTotal();
    }
    if (t.matches('[data-qi-add-look]')) return addLook();
    if (t.matches('[data-qi-look-tab]')) return renderLook(+t.dataset.qiLookTab);
    if (t.matches('[data-qi-look-step]')) return renderLook((lookIdx + +t.dataset.qiLookStep + looks.length) % looks.length);
    if (t.matches('[data-qi-hot]')) {
      const item = $$('.qi-litem', itemsBox)[+t.dataset.qiHot];
      $$('.qi-hot', mediaBox).forEach(h => h.classList.toggle('is-focus', h === t));
      if (isMobile()) item.scrollIntoView({ behavior: 'smooth', block: 'center' });
      item.classList.remove('is-flash'); void item.offsetWidth; item.classList.add('is-flash');
      setTimeout(() => item.classList.remove('is-flash'), 900);
      return;
    }
    if (t.matches('[data-qi-open-cart]')) { toastEl.classList.remove('is-on'); return openCart(); }
    if (t.matches('[data-qi-close-cart]')) { closeCart(); return; }
    if (t.matches('[data-qi-qty]')) {
      const it = cart.items.find(i => i.key === t.dataset.key);
      return cart.set(t.dataset.key, it.qty + +t.dataset.qiQty);
    }
    if (t.matches('[data-qi-rm]')) return cart.set(t.dataset.qiRm, 0);
    if (t.matches('[data-qi-checkout]')) {
      return toast(null, 'Prototipo', 'Aquí se conecta el checkout de Shopify', false);
    }
    if (t.matches('[data-qi-video-toggle]')) {
      const v = $('[data-qi-video]');
      film.userPaused = !v.paused;
      v.paused ? v.play() : v.pause();
      t.textContent = v.paused ? 'Play' : 'Pausa';
    }
  });
  $('[data-qi-cart] .qi-cart__scrim').addEventListener('click', closeCart);
  $('.qi-pdp__scrim').addEventListener('click', () => pdp.close());

  /* ==========================================================================
     Revelados al entrar en pantalla
     ========================================================================== */
  // El revelado espera a que la foto esté descargada y decodificada (máx. 1.2 s)
  const whenReady = (el, fn) => {
    const img = el.tagName === 'IMG' ? el : el.querySelector('img');
    if (!img || (img.complete && img.naturalWidth)) return fn();
    let done = false;
    const go = () => { if (done) return; done = true; fn(); };
    (img.decode ? img.decode() : new Promise(r => img.addEventListener('load', r, { once: true }))).then(go, go);
    setTimeout(go, 1200);
  };
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    whenReady(en.target, () => en.target.classList.add('is-in'));
  }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  $$('[data-qi-reveal], [data-qi-split], [data-qi-polaroids], .qi-grid .qi-card').forEach(el => io.observe(el));

  /* ---------- Videos: autoplay robusto en móvil ----------
     iOS/Android solo permiten autoplay si el video está silenciado e inline.
     Se reproduce cuando entra en pantalla, se pausa al salir, y si el navegador
     lo bloquea (ahorro de batería) se reintenta con el primer toque del usuario. */
  const allVideos = $$('video');
  // Los videos NO se descargan al abrir la página: se cargan ~800 px antes de llegar.
  // En móvil el film usa la versión liviana (1.4 MB en vez de 4 MB).
  const loadVideo = v => {
    if (v.dataset.loaded) return;
    v.dataset.loaded = '1';
    v.src = (isMobile() && v.dataset.srcMobile) || v.dataset.src;
    v.preload = 'auto';
  };
  const nearIO = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { loadVideo(en.target); nearIO.unobserve(en.target); }
  }), { rootMargin: '800px 0px' });
  allVideos.forEach(v => nearIO.observe(v));
  const visibleVideos = new Set();
  allVideos.forEach(v => {
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
  });
  const canAutoplay = v => !(v.hasAttribute('data-qi-video') && film.userPaused);
  const tryPlay = v => {
    if (!canAutoplay(v)) return;
    loadVideo(v);
    const p = v.play();
    if (p && p.catch) p.catch(() => { v.dataset.blocked = '1'; });
  };
  const vio = new IntersectionObserver(entries => entries.forEach(en => {
    const v = en.target;
    if (en.isIntersecting) { visibleVideos.add(v); tryPlay(v); }
    else { visibleVideos.delete(v); v.pause(); }
  }), { threshold: 0.01 });
  allVideos.forEach(v => vio.observe(v));
  // Si el navegador bloqueó el autoplay, el primer toque/clic lo desbloquea
  const unlock = () => visibleVideos.forEach(v => { if (v.paused) tryPlay(v); });
  // Safari en iOS solo acepta touchend/click como gesto válido para reproducir
  ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlock, { passive: true }));
  // Al volver a la pestaña, retomar
  document.addEventListener('visibilitychange', () => { if (!document.hidden) unlock(); });

  // Hero visible → covers rotan
  new IntersectionObserver(([en]) => covers.setVisible(en.isIntersecting), { threshold: .2 }).observe($('[data-qi-hero]'));
  document.addEventListener('visibilitychange', () => covers.setVisible(!document.hidden));

  /* ==========================================================================
     Escenas ligadas al scroll (un solo rAF)
     ========================================================================== */
  const nav = $('[data-qi-nav]'), mbar = $('[data-qi-mbar]');
  const hero = $('[data-qi-hero]'), heroTitle = $('[data-qi-hero-title]'), heroStage = $('[data-qi-hero-stage]');
  const filmSec = $('[data-qi-film]'), filmFrame = $('[data-qi-film-frame]'), filmVideo = $('[data-qi-video]');
  const filmL = $('[data-qi-film-l]'), filmR = $('[data-qi-film-r]'), filmSticky = $('.qi-film__sticky');
  const film = { userPaused: false, playing: false };
  const hSec = $('[data-qi-hscroll]'), hTrack = $('[data-qi-htrack]'), hBar = $('[data-qi-hbar]');
  const hEdits = $$('.qi-denim__edit img', hSec);
  const speedEls = $$('[data-qi-speed]');
  const endMark = $('.qi-end__mark'), endSvg = $('.qi-end__mark svg');
  const marquee = $('[data-qi-marquee] .qi-marquee__track');

  // Marquee: duplicar contenido para loop infinito
  marquee.innerHTML += marquee.innerHTML;
  let mqX = 0, mqW = 0, mqHover = false;
  marquee.parentElement.addEventListener('pointerenter', () => { mqHover = true; });
  marquee.parentElement.addEventListener('pointerleave', () => { mqHover = false; });

  let hDist = 0;
  function layout() {
    vw = innerWidth; vh = innerHeight;
    mqW = marquee.scrollWidth / 2;
    // En móvil el texto de denim va encima del carrusel; en escritorio, dentro del recorrido horizontal
    const dIntro = $('.qi-denim__intro', hSec);
    if (isMobile() && dIntro.parentElement === hTrack) hTrack.before(dIntro);
    else if (!isMobile() && dIntro.parentElement !== hTrack) hTrack.prepend(dIntro);
    if (isMobile() || reduce) { hSec.style.height = ''; hTrack.style.transform = ''; hDist = 0; }
    else {
      hDist = Math.max(0, hTrack.scrollWidth - vw);
      hSec.style.height = `${hDist + vh}px`;
    }
    measure();
  }

  /* Posiciones cacheadas: se miden una vez (y al cambiar el tamaño de la página),
     así el loop de scroll no fuerza recálculos de layout en cada cuadro. */
  const collage = $('.qi-edit__collage');
  const pos = {};
  function measure() {
    const y = scrollY, top = el => el.getBoundingClientRect().top + y;
    pos.intro = { t: top(introText), h: introText.offsetHeight };
    pos.film = { t: top(filmSec), h: filmSec.offsetHeight };
    pos.h = { t: top(hSec) };
    const tl = hTrack.getBoundingClientRect().left;
    pos.edits = hEdits.map(im => { const b = im.parentElement.getBoundingClientRect(); return { im, l: b.left - tl, w: b.width }; });
    pos.collage = { t: top(collage), h: collage.offsetHeight };
    pos.end = { t: top(endMark) };
  }
  let layoutQueued = false;
  const queueLayout = () => { if (layoutQueued) return; layoutQueued = true; requestAnimationFrame(() => { layoutQueued = false; layout(); }); };
  layout();
  addEventListener('resize', queueLayout);
  addEventListener('load', queueLayout);
  if (document.fonts) document.fonts.ready.then(queueLayout);
  // Si algo cambia de alto (imágenes, fuentes, looks), se vuelve a medir
  if ('ResizeObserver' in window) {
    let lastH = 0;
    new ResizeObserver(() => { const h = root.offsetHeight; if (Math.abs(h - lastH) > 2) { lastH = h; queueLayout(); } }).observe(root);
  }

  /* Denim en móvil: carrusel nativo, una prenda por gesto */
  const hItems = () => [...hTrack.children].flatMap(el => el.classList.contains('qi-denim__cards') ? [...el.children] : [el]);
  const hCount = $('[data-qi-hcount]', hSec), hPrev = $('[data-qi-hstep="-1"]', hSec), hNext = $('[data-qi-hstep="1"]', hSec);
  // distancia de cada prenda al borde izquierdo del carrusel (respetando el margen)
  const hOffsets = () => {
    const t = hTrack.getBoundingClientRect().left + parseFloat(getComputedStyle(hTrack).paddingLeft);
    return hItems().map(el => el.getBoundingClientRect().left - t);
  };
  const hCurrent = () => {
    const offs = hOffsets();
    return offs.reduce((best, o, i) => (Math.abs(o) < Math.abs(offs[best]) ? i : best), 0);
  };
  const hUpdate = () => {
    if (!isMobile()) return;
    const max = hTrack.scrollWidth - hTrack.clientWidth;
    const p = max > 0 ? hTrack.scrollLeft / max : 0;
    hBar.style.transform = `scaleX(${Math.max(p, .04)})`;
    hCount.textContent = `${pad2(hCurrent() + 1)} / ${pad2(hItems().length)}`;
    hPrev.disabled = hTrack.scrollLeft < 4;
    hNext.disabled = hTrack.scrollLeft > max - 4;
  };
  hTrack.addEventListener('scroll', () => requestAnimationFrame(hUpdate), { passive: true });
  hSec.addEventListener('click', e => {
    const b = e.target.closest('[data-qi-hstep]'); if (!b) return;
    const offs = hOffsets(), i = clamp(hCurrent() + +b.dataset.qiHstep, 0, offs.length - 1);
    hTrack.scrollBy({ left: offs[i], behavior: reduce ? 'auto' : 'smooth' });
  });
  addEventListener('resize', hUpdate);
  hUpdate();

  let mx = 0, my = 0, tmx = 0, tmy = 0;
  if (matchMedia('(hover:hover)').matches) {
    hero.addEventListener('pointermove', e => { tmx = e.clientX / vw - .5; tmy = e.clientY / vh - .5; });
    hero.addEventListener('pointerleave', () => { tmx = tmy = 0; });
  }

  speedEls.forEach(el => { el._speed = +el.dataset.qiSpeed; });
  let lastY = scrollY, vel = 0, introOn = -1;
  function frame() {
    const y = scrollY;
    const dy = y - lastY; lastY = y;
    vel = lerp(vel, dy, .12);

    // Nav
    nav.classList.toggle('is-solid', y > 40);
    if (!cartEl.classList.contains('is-open')) {
      if (y > vh && dy > 6) nav.classList.add('is-hidden');
      else if (dy < -6 || y < vh) nav.classList.remove('is-hidden');
    }
    mbar.classList.toggle('is-on', y > vh * .6);

    if (!reduce) {
      /* Hero: profundidad (titular más lento que la modelo) */
      if (y < vh * 1.2) {
        mx = lerp(mx, tmx, .06); my = lerp(my, tmy, .06);
        const p = y / vh;
        heroTitle.style.transform = `translate3d(${mx * -10}px, ${y * .42 + my * -6}px, 0)`;
        heroTitle.style.opacity = 1 - clamp(p * 1.1);
        heroStage.style.transform = `translate3d(calc(-50% + ${mx * 16}px), ${y * .12}px, 0) scale(${1 + p * .05})`;
      }

      /* Intro: palabras */
      const iTop = pos.intro.t - y;
      if (iTop < vh && iTop + pos.intro.h > 0) {
        const p = clamp((vh * .82 - iTop) / (pos.intro.h + vh * .25));
        const on = Math.round(p * introWords.length * 1.05);
        if (on !== introOn) { introOn = on; introWords.forEach((w, i) => w.classList.toggle('is-on', i < on)); }
      }

      /* Marquee: reacciona a la velocidad del scroll */
      if (mqW) {
        mqX -= (mqHover ? 0 : 0.6) + Math.min(Math.abs(vel) * .35, 14);
        if (mqX <= -mqW) mqX += mqW;
        marquee.style.transform = `translate3d(${mqX}px,0,0) skewX(${clamp(-vel * .15, -6, 6)}deg)`;
      }

      /* Film: la ventana se expande a pantalla completa */
      const fTop = pos.film.t - y;
      if (fTop < vh && fTop + pos.film.h > 0) {
        const p = clamp(-fTop / (pos.film.h - vh));
        const e = easeInOut(clamp(p / .62));
        const w0 = isMobile() ? vw * .78 : Math.min(vw * .36, 620), h0 = w0 * .75;
        const w = lerp(w0, vw, e), h = lerp(h0, vh, e);
        filmFrame.style.setProperty('--l', `${(vw - w) / 2}px`);
        filmFrame.style.setProperty('--r', `${(vw - w) / 2}px`);
        filmFrame.style.setProperty('--t', `${(vh - h) / 2}px`);
        filmFrame.style.setProperty('--b', `${(vh - h) / 2}px`);
        filmFrame.style.setProperty('--vs', lerp(1.3, 1, e));
        filmSticky.classList.toggle('is-full', e > .55);
        const wx = `${-e * vw * .02}px`;
        filmL.style.setProperty('--wx', wx); filmR.style.setProperty('--wx', wx);
      }

      /* Denim: scroll horizontal */
      if (hDist) {
        const hTop = pos.h.t - y;
        if (hTop < vh && hTop + hDist + vh > 0) {
          const p = clamp(-hTop / hDist), tx = -p * hDist;
          hTrack.style.transform = `translate3d(${tx}px,0,0)`;
          hBar.style.transform = `scaleX(${p})`;
          pos.edits.forEach(({ im, l, w }) => {
            const off = (l + tx + w / 2 - vw / 2) / vw;
            im.style.transform = `scale(1.12) translate3d(${off * -6}%,0,0)`;
          });
        }
      }

      /* Editorial: capas con distinta velocidad */
      const cTop = pos.collage.t - y;
      if (!isMobile() && cTop < vh && cTop + pos.collage.h > 0) {
        const d = cTop + pos.collage.h / 2 - vh / 2;
        speedEls.forEach(el => { el.style.transform = `translate3d(0,${d * el._speed}px,0)`; });
      }

      /* Cierre: el INTERLUDE gigante sube */
      const eTop = pos.end.t - y;
      if (eTop < vh) {
        const p = easeOut(clamp((vh - eTop) / (vh * .45)));
        endSvg.style.setProperty('--my', `${(1 - p) * 75}%`);
      }
    }
    requestAnimationFrame(frame);
  }

  runLoader();
  requestAnimationFrame(frame);
})();
