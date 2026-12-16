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
     00 · Preloader + entrada del film
     ========================================================================== */
  const loader = $('[data-qi-loader]');
  const startHero = () => { root.classList.add('is-ready'); };

  function runLoader() {
    const seen = store('sessionStorage','qi-seen');
    if (seen || reduce) { loader.classList.add('is-gone'); requestAnimationFrame(startHero); return; }

    document.body.classList.add('qi-lock');
    const countEl = $('[data-qi-count]'), bar = $('[data-qi-loadbar]');
    // Se espera la fuente y el póster del film (lo primero que se ve)
    const fv = $('.qi-film__video');
    const first = new Image();
    first.src = (isMobile() && fv.dataset.posterMobile) || fv.getAttribute('poster');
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
  $$('.qi-film .qi-title-svg path').forEach((p, i) => p.style.setProperty('--i', i));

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

  /* ---------- Shop the look: pines numerados + ventanita ---------- */
  const looks = DATA.looks;
  const tabsBox = $('[data-qi-look-tabs]'), mediaBox = $('[data-qi-look-media]'), listBox = $('[data-qi-look-list]');
  const popEl = $('[data-qi-pop]');
  mediaBox.appendChild(popEl); // la ventanita vive sobre la foto
  let lookIdx = 0, lookState = [], popItem = -1;
  tabsBox.innerHTML = looks.map((l, i) =>
    `<button type="button" class="qi-tab" role="tab" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-qi-look-tab="${i}"><span class="qi-micro">Look</span><b>${pad2(i + 1)}</b></button>`).join('');
  mediaBox.insertAdjacentHTML('afterbegin', looks.map((l, i) =>
    `<div class="qi-look-img ${i === 0 ? 'is-active' : ''}"><img src="${src(l.img)}" alt="Look ${pad2(i + 1)} — ${l.mood}" loading="lazy" decoding="async" width="1100" height="1650"></div>`).join(''));
  const lookCounter = $('[data-qi-look-counter]');
  const lookBtn = $('[data-qi-add-look]');

  // Pestañas con flechas del teclado (patrón tablist)
  tabsBox.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? looks.length - 1
      : (lookIdx + (e.key === 'ArrowRight' ? 1 : -1) + looks.length) % looks.length;
    renderLook(n);
    $$('[data-qi-look-tab]')[n].focus();
  });
  // Deslizar la foto con el dedo para cambiar de look (si la ventanita está cerrada)
  let swipeX = null, swipeY = null;
  mediaBox.addEventListener('touchstart', e => { if (e.target.closest('[data-qi-pop]')) return; swipeX = e.touches[0].clientX; swipeY = e.touches[0].clientY; }, { passive: true });
  mediaBox.addEventListener('touchend', e => {
    if (swipeX === null) return;
    const dx = e.changedTouches[0].clientX - swipeX, dy = e.changedTouches[0].clientY - swipeY;
    swipeX = null;
    if (popItem < 0 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) renderLook((lookIdx + (dx < 0 ? 1 : -1) + looks.length) % looks.length);
  }, { passive: true });

  const itemState = st => {
    const p = P[st.id];
    return st.size ? `${p.colors[st.color].name} · Talla ${st.size}` : 'Elige talla';
  };

  function renderLook(n) {
    closePop(true);
    lookIdx = n;
    const l = looks[n];
    $$('[data-qi-look-tab]').forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
    $$('.qi-look-img', mediaBox).forEach((m, i) => m.classList.toggle('is-active', i === n));
    lookCounter.textContent = `${pad2(n + 1)} / ${pad2(looks.length)}`;
    $('[data-qi-look-mood]').textContent = l.mood;
    lookState = l.items.map(it => ({ id: it.id, color: it.color || 0, size: P[it.id].sizes.length === 1 ? P[it.id].sizes[0] : '' }));

    $$('.qi-pin', mediaBox).forEach(h => h.remove());
    l.items.forEach((it, i) => {
      const p = P[it.id];
      popEl.insertAdjacentHTML('beforebegin',
        `<button type="button" class="qi-pin" style="--x:${it.x}%;--y:${it.y}%;--i:${i}" data-qi-pin="${i}" aria-expanded="false" aria-label="${i + 1}. ${p.name}, ${money(p.price)}. Ver prenda"><span>${i + 1}</span></button>`);
    });
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.qi-pin', mediaBox).forEach(h => h.classList.add('is-current'))));
    renderLookList();
  }
  function renderLookList() {
    listBox.innerHTML = lookState.map((st, i) => {
      const p = P[st.id];
      return `<li><button type="button" class="qi-looks__item${st.size ? ' is-ready' : ''}${i === popItem ? ' is-active' : ''}" data-qi-pin="${i}">
        <span class="qi-looks__num">${i + 1}</span>
        <span class="qi-looks__iname">${p.name}</span>
        <span class="qi-looks__iprice">${money(p.price)}</span>
        <span class="qi-micro qi-looks__istate">${itemState(st)}</span>
      </button></li>`;
    }).join('');
    const total = lookState.reduce((s, st) => s + P[st.id].price, 0);
    lookBtn.textContent = `Agregar el look completo — ${money(total)}`;
  }

  function openPop(i, message) {
    const st = lookState[i], p = P[st.id], c = p.colors[st.color], it = looks[lookIdx].items[i];
    popItem = i;
    popEl.dataset.qiPid = st.id; popEl.dataset.color = st.color; popEl.dataset.size = st.size;
    const im = $('[data-qi-img]', popEl);
    im.src = sm(c.img[0]); im.alt = `${p.name} — ${c.name}`;
    $('[data-qi-pop-name]', popEl).textContent = p.name;
    $('[data-qi-pop-price]', popEl).textContent = money(p.price);
    $('[data-qi-colorname]', popEl).textContent = c.name;
    $('[data-qi-pop-sw]', popEl).innerHTML = swatchesHTML(p, st.color);
    $('[data-qi-pop-sizes]', popEl).innerHTML = sizesHTML(p, st.size);
    $('[data-qi-msg]', popEl).textContent = message || '';
    popEl.hidden = false;
    // Escritorio: la ventanita se ubica al lado del pin, sin salirse de la foto
    if (!isMobile()) {
      const mw = mediaBox.clientWidth, mh = mediaBox.clientHeight, pw = popEl.offsetWidth, ph = popEl.offsetHeight;
      const px = it.x / 100 * mw, py = it.y / 100 * mh;
      const left = it.x > 50 ? px - pw - 26 : px + 26;
      popEl.style.left = `${clamp(left, 12, mw - pw - 12)}px`;
      popEl.style.top = `${clamp(py - ph / 2, 12, mh - ph - 12)}px`;
    } else { popEl.style.left = popEl.style.top = ''; }
    $$('.qi-pin', mediaBox).forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-expanded', k === i); });
    $$('.qi-looks__item', listBox).forEach((b, k) => b.classList.toggle('is-active', k === i));
    requestAnimationFrame(() => popEl.classList.add('is-open'));
    if (message) { const s = $('.qi-sizes', popEl); s.classList.remove('is-shake'); void s.offsetWidth; s.classList.add('is-shake'); }
  }
  function closePop(instant) {
    if (popItem < 0) return;
    popItem = -1;
    popEl.classList.remove('is-open');
    if (instant) popEl.hidden = true; else setTimeout(() => { if (popItem < 0) popEl.hidden = true; }, 260);
    $$('.qi-pin', mediaBox).forEach(b => { b.classList.remove('is-active'); b.setAttribute('aria-expanded', 'false'); });
    $$('.qi-looks__item', listBox).forEach(b => b.classList.remove('is-active'));
  }
  // Lo que se elige en la ventanita se guarda en el look
  popEl.addEventListener('click', () => setTimeout(() => {
    if (popItem < 0) return;
    const st = lookState[popItem];
    st.color = +popEl.dataset.color; st.size = popEl.dataset.size;
    const keep = popItem;
    renderLookList();
    $$('.qi-looks__item', listBox).forEach((b, k) => b.classList.toggle('is-active', k === keep));
  }));
  // Clic fuera o Esc cierra la ventanita
  document.addEventListener('click', e => {
    if (popItem < 0) return;
    if (e.target.closest('[data-qi-pop], [data-qi-pin], [data-qi-add-look], .qi-pdp, .qi-cart, .qi-toast')) return;
    closePop();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && popItem >= 0 && !pdpEl.classList.contains('is-open')) closePop(); });
  addEventListener('resize', () => { if (popItem >= 0) openPop(popItem); });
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
    }).join('') : `<div class="qi-cart__empty"><p>Tu bolsa está vacía.</p><span class="qi-micro qi-muted">Your next favorite look is waiting.</span><a href="#qi-coleccion" class="qi-btn" data-qi-close-cart>Ver la colección</a></div>`;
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
    const missing = lookState.findIndex(st => !st.size);
    if (missing >= 0) return openPop(missing, 'Elige tu talla para completar el look');
    lookState.forEach(st => cart.add(st.id, st.color, st.size));
    closePop();
    const total = lookState.reduce((s, st) => s + P[st.id].price, 0);
    toast(looks[lookIdx].img, `Look ${pad2(lookIdx + 1)} agregado`, `${lookState.length} prendas · ${money(total)}`);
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
    if (t.matches('[data-qi-add-look]')) return addLook();
    if (t.matches('[data-qi-look-tab]')) return renderLook(+t.dataset.qiLookTab);
    if (t.matches('[data-qi-look-step]')) return renderLook((lookIdx + +t.dataset.qiLookStep + looks.length) % looks.length);
    if (t.matches('[data-qi-pin]')) { const i = +t.dataset.qiPin; return i === popItem ? closePop() : openPop(i); }
    if (t.matches('[data-qi-pop-close]')) return closePop();
    if (t.matches('[data-qi-rail-step]')) return rail.step(+t.dataset.qiRailStep);
    if (t.matches('[data-qi-filter]')) return filterAll(t.dataset.qiFilter);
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
      const v = $('video', t.closest('section'));
      const paused = !v.paused;
      v.dataset.userPaused = paused ? '1' : '';
      paused ? v.pause() : v.play().catch(() => {});
      t.classList.toggle('is-paused', paused);
      t.setAttribute('aria-label', paused ? 'Reproducir video' : 'Pausar video');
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
  }), { threshold: .04, rootMargin: '0px 0px 8% 0px' });
  $$('[data-qi-reveal], [data-qi-split], [data-qi-polaroids], .qi-grid .qi-card').forEach(el => io.observe(el));

  /* ---------- Videos: autoplay robusto en móvil ----------
     iOS/Android solo permiten autoplay si el video está silenciado e inline.
     Se reproduce cuando entra en pantalla, se pausa al salir, y si el navegador
     lo bloquea (ahorro de batería) se reintenta con el primer toque del usuario. */
  const allVideos = $$('video');
  // En móvil algunos videos usan otro corte (film: vertical · clip de campaña: horizontal)
  if (isMobile()) $$('video[data-poster-mobile]').forEach(v => { v.poster = v.dataset.posterMobile; });
  // Los videos NO se descargan al abrir la página: se cargan ~800 px antes de llegar.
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
  const isManual = v => v.hasAttribute('data-qi-manual'); // el film de cierre se reproduce al tocarlo
  const canAutoplay = v => !isManual(v) && v.dataset.userPaused !== '1';
  const tryPlay = v => {
    if (!canAutoplay(v)) return;
    loadVideo(v);
    const p = v.play();
    if (p && p.catch) p.catch(() => { v.dataset.blocked = '1'; });
  };
  const vio = new IntersectionObserver(entries => entries.forEach(en => {
    const v = en.target;
    if (en.isIntersecting) { if (!isManual(v)) { visibleVideos.add(v); tryPlay(v); } }
    else { visibleVideos.delete(v); v.pause(); }
  }), { threshold: 0.01 });
  allVideos.forEach(v => vio.observe(v));
  // Si el navegador bloqueó el autoplay, el primer toque/clic lo desbloquea
  const unlock = () => visibleVideos.forEach(v => { if (v.paused) tryPlay(v); });
  // Safari en iOS solo acepta touchend/click como gesto válido para reproducir
  ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) unlock(); });


  /* ---------- 02 · Carrusel "All day, all yours" ---------- */
  const rail = (() => {
    const sec = $('[data-qi-rail]'), track = $('[data-qi-rail-track]', sec);
    const count = $('[data-qi-rail-count]', sec), bar = $('[data-qi-rail-bar]', sec);
    const prev = $('[data-qi-rail-step="-1"]', sec), next = $('[data-qi-rail-step="1"]', sec);
    $$('img', track).forEach(im => { im.draggable = false; });
    const items = () => [...track.children].flatMap(el => el.classList.contains('qi-rail__group') ? [...el.children] : [el]);
    const offsets = () => {
      const t = track.getBoundingClientRect().left + parseFloat(getComputedStyle(track).paddingLeft);
      return items().map(el => el.getBoundingClientRect().left - t);
    };
    const nearest = o => o.reduce((b, v, i) => (Math.abs(v) < Math.abs(o[b]) ? i : b), 0);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const p = max > 0 ? track.scrollLeft / max : 0;
      bar.style.transform = `scaleX(${Math.max(p, .04)})`;
      count.textContent = `${pad2(nearest(offsets()) + 1)} / ${pad2(items().length)}`;
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > max - 4;
    };
    const step = d => {
      const o = offsets(), i = clamp(nearest(o) + d, 0, o.length - 1);
      track.scrollBy({ left: o[i], behavior: reduce ? 'auto' : 'smooth' });
    };
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    // Arrastrar con el mouse en escritorio (en táctil es el scroll nativo)
    let drag = null, moved = false;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest('.qi-sizes, .qi-card__opt, [data-qi-add]')) return;
      drag = { x: e.clientX, s: track.scrollLeft }; moved = false;
    });
    addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-drag'); }
      if (moved) track.scrollLeft = drag.s - dx;
    });
    addEventListener('pointerup', () => {
      if (!drag) return;
      drag = null;
      if (!moved) return;
      track.classList.remove('is-drag');
      const o = offsets(); track.scrollBy({ left: o[nearest(o)], behavior: 'smooth' });
      setTimeout(() => { moved = false; }, 0);
    });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener('keydown', e => {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    // Siempre arranca en la primera prenda (Chrome restaura la posición al recargar)
    track.scrollLeft = 0;
    addEventListener('load', () => { track.scrollLeft = 0; update(); });
    update();
    return { step, update };
  })();

  /* ---------- 05 · Colección completa: filtros por categoría ---------- */
  const allBox = $('[data-qi-all]'), filtersBox = $('[data-qi-filters]');
  const CAT_LABEL = { Jeans: 'Jeans', Camiseta: 'Camisetas', Top: 'Tops', Accesorio: 'Accesorios' };
  const allCards = $$('.qi-card', allBox);
  const cats = [...new Set(allCards.map(c => P[c.dataset.qiPid].cat))];
  filtersBox.innerHTML = [['all', 'Todo', allCards.length]]
    .concat(cats.map(c => [c, CAT_LABEL[c] || c, allCards.filter(k => P[k.dataset.qiPid].cat === c).length]))
    .map(([v, l, n], i) => `<button type="button" class="qi-chip" data-qi-filter="${v}" aria-pressed="${i === 0}">${l} <span>${n}</span></button>`).join('');
  function filterAll(v) {
    $$('[data-qi-filter]', filtersBox).forEach(b => b.setAttribute('aria-pressed', b.dataset.qiFilter === v));
    let k = 0;
    allCards.forEach(c => {
      const show = v === 'all' || P[c.dataset.qiPid].cat === v;
      c.hidden = !show;
      if (!show) return;
      c.classList.add('is-in');
      if (!reduce) c.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 550, delay: k++ * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  }

  /* ==========================================================================
     Escenas ligadas al scroll (un solo rAF)
     ========================================================================== */
  const mbar = $('[data-qi-mbar]');
  const filmTitle = $('[data-qi-film-title]'), filmVideo = $('.qi-film__video');
  const film2 = $('[data-qi-film2]'), film2Frame = $('[data-qi-film2-frame]'), film2Sticky = $('.qi-film2__sticky');
  const speedEls = $$('[data-qi-speed]');
  const endMark = $('.qi-end__mark'), endSvg = $('.qi-end__mark svg');
  function layout() {
    vw = innerWidth; vh = innerHeight;
    measure();
    rail.update();
  }

  /* Posiciones cacheadas: se miden una vez (y al cambiar el tamaño de la página),
     así el loop de scroll no fuerza recálculos de layout en cada cuadro. */
  const pos = {};
  speedEls.forEach(el => { el._speed = +el.dataset.qiSpeed; });
  function measure() {
    const y = scrollY, top = el => el.getBoundingClientRect().top + y;
    speedEls.forEach(el => { el.style.transform = ''; });
    pos.speed = speedEls.map(el => ({ el, t: top(el), h: el.offsetHeight, s: el._speed }));
    pos.film2 = { t: top(film2), h: film2.offsetHeight };
    pos.end = { t: top(endMark), h: endMark.offsetHeight };
  }
  let layoutQueued = false;
  const queueLayout = () => { if (layoutQueued) return; layoutQueued = true; requestAnimationFrame(() => { layoutQueued = false; layout(); }); };
  layout();
  addEventListener('resize', queueLayout);
  addEventListener('load', queueLayout);
  addEventListener('load', () => {
    const lazy = $$('img[loading="lazy"]');
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
    const batch = () => { lazy.splice(0, 4).forEach(img => { img.loading = 'eager'; }); if (lazy.length) idle(batch); };
    setTimeout(() => idle(batch), 600);
  });
  if (document.fonts) document.fonts.ready.then(queueLayout);
  // Si algo cambia de alto (imágenes, fuentes, filtros), se vuelve a medir
  if ('ResizeObserver' in window) {
    let lastH = 0;
    new ResizeObserver(() => { const h = root.offsetHeight; if (Math.abs(h - lastH) > 2) { lastH = h; queueLayout(); } }).observe(root);
  }

  let lastY = scrollY;
  function frame() {
    const y = scrollY;
    const dy = y - lastY; lastY = y;

    mbar.classList.toggle('is-on', y > vh * .6);

    if (!reduce) {
      /* 01 · Film de intro: el video se queda atrás y el titular se va antes (profundidad) */
      if (y < vh * 1.1) {
        const p = clamp(y / vh);
        filmVideo.style.transform = `translate3d(0,${y * .35}px,0) scale(${1 + p * .08})`;
        filmTitle.style.transform = `translate3d(0,${y * .18}px,0)`;
        filmTitle.style.opacity = 1 - clamp(p * 1.4);
      }

      /* 03 · Campaña: capas con distinta velocidad */
      if (!isMobile()) pos.speed.forEach(({ el, t, h, s }) => {
        const top = t - y;
        if (top > vh || top + h < 0) return;
        el.style.transform = `translate3d(0,${(top + h / 2 - vh / 2) * s}px,0)`;
      });

      /* 06 · Film de cierre: la ventana se expande a pantalla completa
         (escritorio: horizontal 4:3 · móvil: vertical) */
      const fTop = pos.film2.t - y;
      if (fTop < vh && fTop + pos.film2.h > 0) {
        const p = clamp(-fTop / (pos.film2.h - vh));
        const e = easeInOut(clamp(p / .6));
        let w0, h0;
        if (isMobile()) { w0 = vw * .56; h0 = Math.min(w0 * 16 / 9, vh * .72); }
        else { w0 = Math.min(vw * .36, 620); h0 = w0 * .75; }
        const w = lerp(w0, vw, e), h = lerp(h0, vh, e);
        film2Frame.style.setProperty('--l', `${(vw - w) / 2}px`);
        film2Frame.style.setProperty('--r', `${(vw - w) / 2}px`);
        film2Frame.style.setProperty('--t', `${(vh - h) / 2}px`);
        film2Frame.style.setProperty('--b', `${(vh - h) / 2}px`);
        film2Frame.style.setProperty('--vs', lerp(1.3, 1, e));
        film2Sticky.classList.toggle('is-full', e > .55);
      }

      /* Cierre: el INTERLUDE gigante sube */
      const eTop = pos.end.t - y;
      if (eTop < vh) {
        // termina de subir justo cuando la página llega al final (es lo último que se ve)
        const p = easeOut(clamp((vh - eTop) / (pos.end.h * .92)));
        endSvg.style.setProperty('--my', `${(1 - p) * 100}%`);
      }
    }
    requestAnimationFrame(frame);
  }

  runLoader();
  requestAnimationFrame(frame);
})();
