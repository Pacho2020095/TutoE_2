'use strict';

/* =========================================================
   Golazo V5 — la tienda en vivo con GitHub Pages (sobre V4 "Golazo × GitHub")
   Todo funciona en el navegador: sin servidor ni dependencias, por eso
   GitHub Pages la puede publicar tal cual.
   De V4: camiseta colaboración (patrón "commits"), categoría Colab, Historial.
   Nuevo en V5: sección "Compartir" con un QR de la dirección pública (js/qr.js).
   ========================================================= */

const STORAGE_KEY = 'golazo-cart-v1';
const PERSO_PRICE = 25000;
const FREE_SHIPPING_FROM = 250000;
const SHIPPING_COST = 15000;
const COUPONS = { GOLAZO10: 0.10 };
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const CATEGORIES = { todos: 'Todos', colab: 'Colab', clubes: 'Clubes', selecciones: 'Selecciones', retro: 'Retro' };
const CITIES = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Bucaramanga', 'Pereira', 'Manizales', 'Santa Marta', 'Otra'];
const HUES = ['orange', 'yellow', 'blue'];

/* Equipos ficticios. colors = [base, secundario, detalles]; ink = color del estampado. */
const PRODUCTS = [
  // V4: camiseta de la colaboración. Va primero para ser la destacada del catálogo.
  { id: 13, team: 'Commit FC',          kit: 'Edición Golazo × GitHub', cat: 'colab', price: 249900, colors: ['#0d1117', '#2da44e', '#2da44e'], ink: '#ffffff', pattern: 'commits', tag: 'Colab GitHub', collab: true },
  { id: 1,  team: 'Atlético Montaña',   kit: 'Local 2026/27',     cat: 'clubes',      price: 229900, colors: ['#c8102e', '#ffffff', '#111827'], ink: '#111827', pattern: 'stripes', tag: 'Nuevo' },
  { id: 2,  team: 'Real Costa FC',      kit: 'Visitante 2026/27', cat: 'clubes',      price: 219900, colors: ['#f8fafc', '#1d4ed8', '#1d4ed8'], ink: '#1d4ed8', pattern: 'band' },
  { id: 3,  team: 'Deportivo Andino',   kit: 'Local 2026/27',     cat: 'clubes',      price: 209900, old: 239900, colors: ['#15803d', '#facc15', '#facc15'], ink: '#ffffff', pattern: 'hoops', tag: 'Oferta' },
  { id: 4,  team: 'Unión Caribe',       kit: 'Tercera 2026/27',   cat: 'clubes',      price: 199900, colors: ['#0e7490', '#f97316', '#f97316'], ink: '#ffffff', pattern: 'sash' },
  { id: 5,  team: 'Selección Cóndor',   kit: 'Local Mundial',     cat: 'selecciones', price: 279900, colors: ['#facc15', '#1e3a8a', '#b91c1c'], ink: '#1e3a8a', pattern: 'chevron', tag: 'Mundial' },
  { id: 6,  team: 'Selección Jaguar',   kit: 'Visitante Mundial', cat: 'selecciones', price: 269900, colors: ['#111827', '#22c55e', '#22c55e'], ink: '#22c55e', pattern: 'solid' },
  { id: 7,  team: 'Selección Albatros', kit: 'Local Mundial',     cat: 'selecciones', price: 259900, colors: ['#e0f2fe', '#0284c7', '#0284c7'], ink: '#0c4a6e', pattern: 'stripes' },
  { id: 8,  team: 'Racing Pampa',       kit: 'Retro 1986',        cat: 'retro',       price: 189900, colors: ['#7dd3fc', '#ffffff', '#0f172a'], ink: '#0f172a', pattern: 'stripes', tag: 'Edición limitada' },
  { id: 9,  team: 'Sporting Valle',     kit: 'Retro 1994',        cat: 'retro',       price: 179900, old: 209900, colors: ['#7c2d12', '#fde68a', '#fde68a'], ink: '#fde68a', pattern: 'halves', tag: 'Oferta' },
  { id: 10, team: 'Olímpica Bahía',     kit: 'Retro 1978',        cat: 'retro',       price: 174900, colors: ['#f8fafc', '#dc2626', '#dc2626'], ink: '#dc2626', pattern: 'sash' },
  { id: 11, team: 'Inter Sabana',       kit: 'Local 2026/27',     cat: 'clubes',      price: 239900, colors: ['#1e1b4b', '#38bdf8', '#38bdf8'], ink: '#ffffff', pattern: 'stripes' },
  { id: 12, team: 'Estrella Polar',     kit: 'Portero 2026/27',   cat: 'clubes',      price: 199900, colors: ['#a3e635', '#14532d', '#14532d'], ink: '#14532d', pattern: 'chevron', soldOut: ['XS', 'XXL'] },
];

/* ---------- Utilidades ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const fmt = (n) => money.format(n).replace(/\s/g, '');
const byId = (id) => PRODUCTS.find((p) => p.id === Number(id));
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
// V4: el nombre de la colaboración conserva sus mayúsculas ("Golazo × GitHub")
const kitText = (p) => (p.collab ? 'edición Golazo × GitHub' : p.kit.toLowerCase());

/* ---------- Dibujo de camisetas en SVG ---------- */
let svgUid = 0;
const BODY = 'M62 22 L84 12 Q100 26 116 12 L138 22 L186 52 L168 90 L148 80 L148 206 Q100 213 52 206 L52 80 L32 90 L14 52 Z';

function jerseySVG(p, { view = 'front', name = '', number = '' } = {}) {
  const id = 'j' + ++svgUid;
  const [c1, c2, c3] = p.colors;
  let pattern = '';
  switch (p.pattern) {
    case 'stripes':
      for (let x = 58; x < 200; x += 28) pattern += `<rect x="${x}" y="0" width="14" height="220" fill="${c2}"/>`;
      break;
    case 'hoops':
      for (let y = 46; y < 220; y += 32) pattern += `<rect x="0" y="${y}" width="200" height="16" fill="${c2}"/>`;
      break;
    case 'sash':
      pattern = view === 'front'
        ? `<polygon points="40,10 78,10 180,215 142,215" fill="${c2}"/>`
        : `<rect x="0" y="190" width="200" height="30" fill="${c2}"/>`;
      break;
    case 'halves':
      pattern = `<rect x="${view === 'front' ? 100 : 0}" y="0" width="100" height="220" fill="${c2}"/>`;
      break;
    case 'band':
      pattern = `<rect x="0" y="84" width="200" height="24" fill="${c2}"/>`;
      break;
    case 'commits': {
      // Cuadrícula tipo "gráfico de contribuciones": tonos de verde fijos (no aleatorios)
      const greens = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
      const rows = view === 'front' ? [150, 162, 174, 186, 198] : [172, 184, 196];
      const cols = view === 'front' ? 14 : 14;
      rows.forEach((y, r) => {
        for (let c = 0; c < cols; c++) {
          const g = greens[(c * 7 + r * 3 + (c % 3) * r) % greens.length];
          pattern += `<rect x="${17 + c * 12}" y="${y}" width="10" height="10" fill="${g}"/>`;
        }
      });
      break;
    }
    case 'chevron':
      pattern = view === 'front'
        ? `<polygon points="52,52 100,108 148,52 148,76 100,132 52,76" fill="${c2}"/>`
        : `<rect x="0" y="22" width="200" height="12" fill="${c2}"/>`;
      break;
  }
  const cuffs = `<polygon points="14,52 32,90 39,86 21,48" fill="${c3}"/><polygon points="186,52 168,90 161,86 179,48" fill="${c3}"/>`;
  const retro = p.cat === 'retro';
  const collar = view === 'front'
    ? (retro
        ? `<path d="M84 12 L100 34 L116 12" fill="none" stroke="${c3}" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="42" r="1.8" fill="${c3}"/><circle cx="100" cy="50" r="1.8" fill="${c3}"/>`
        : `<path d="M84 12 Q100 30 116 12" fill="none" stroke="${c3}" stroke-width="5" stroke-linecap="round"/>`)
    : `<path d="M84 12 Q100 19 116 12" fill="none" stroke="${c3}" stroke-width="5" stroke-linecap="round"/>`;

  let details = '';
  if (view === 'front') {
    details = `
      <g transform="translate(122 58)">
        <path d="M0 0 H16 V10 Q16 18 8 22 Q0 18 0 10 Z" fill="${c3}" stroke="${c2 === c1 ? '#fff' : c2}" stroke-width="1.5"/>
        <text x="8" y="13" text-anchor="middle" font-size="8" font-weight="800" fill="${c2 === c3 ? c1 : c2}" font-family="Arial">${esc(p.team.trim()[0])}</text>
      </g>
      <path d="M70 64 l6 -6 l6 6" fill="none" stroke="${p.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="100" y="${p.collab ? 112 : 140}" text-anchor="middle" font-size="${p.collab ? 11.5 : 15}" font-weight="900" letter-spacing="1.5" fill="${p.ink}" font-family="Anton, Arial Black, Arial" opacity=".92">${p.collab ? 'GOLAZO × GITHUB' : 'GOLAZO'}</text>`;
  } else {
    const label = (name || '').toUpperCase();
    const fs = label.length > 9 ? 13 : 16;
    details = `
      <text x="100" y="62" text-anchor="middle" font-size="${fs}" letter-spacing="1.5" fill="${p.ink}" stroke="rgba(0,0,0,.25)" stroke-width=".6" paint-order="stroke" font-family="Anton, Arial Black, Arial">${esc(label)}</text>
      <text x="100" y="156" text-anchor="middle" font-size="84" fill="${p.ink}" stroke="rgba(0,0,0,.25)" stroke-width="1.2" paint-order="stroke" font-family="Anton, Arial Black, Arial">${esc(number)}</text>`;
  }

  return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Camiseta ${esc(p.team)} ${esc(p.kit)}">
    <defs>
      <clipPath id="${id}c"><path d="${BODY}"/></clipPath>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".18"/>
        <stop offset=".45" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".16"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#${id}c)">
      <rect width="200" height="220" fill="${c1}"/>
      ${pattern}
      ${cuffs}
      <rect width="200" height="220" fill="url(#${id}g)"/>
    </g>
    <path d="${BODY}" fill="none" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>
    ${collar}
    ${details}
  </svg>`;
}

/* Recorte: silueta plana desplazada detrás de la camiseta ("error de impresión") */
function cutout(p, opts = {}, shadow = '#000000') {
  return `<div class="cutout">
    <svg class="jersey-shadow" viewBox="0 0 200 220" aria-hidden="true"><path d="${BODY}" fill="${shadow}"/></svg>
    ${jerseySVG(p, opts)}
  </div>`;
}

const sizesText = (p) => (p.soldOut && p.soldOut.length ? `Agotadas: ${p.soldOut.join(', ')}` : 'Tallas XS a XXL');

/* ---------- Estado ---------- */
const state = { cat: 'todos', q: '', sort: 'rel', maxPrice: 300000, coupon: null };
let cart = loadCart();
let pd = null; // producto abierto en la ficha

function loadCart() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data.filter((i) => byId(i.id)) : [];
  } catch { return []; }
}
function saveCart() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch { /* sin almacenamiento */ }
}
const unitPrice = (item) => byId(item.id).price + (item.name || item.number ? PERSO_PRICE : 0);

function totals() {
  const sub = cart.reduce((s, i) => s + unitPrice(i) * i.qty, 0);
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const disc = state.coupon ? Math.round(sub * COUPONS[state.coupon]) : 0;
  const ship = sub === 0 || sub - disc >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST;
  return { sub, count, disc, ship, total: sub - disc + ship };
}

/* ---------- Catálogo ---------- */
function filteredProducts() {
  const q = norm(state.q.trim());
  const list = PRODUCTS.filter((p) =>
    (state.cat === 'todos' || p.cat === state.cat) &&
    p.price <= state.maxPrice &&
    (!q || norm(`${p.team} ${p.kit} ${CATEGORIES[p.cat]}`).includes(q)));
  if (state.sort === 'asc') list.sort((a, b) => a.price - b.price);
  if (state.sort === 'desc') list.sort((a, b) => b.price - a.price);
  if (state.sort === 'name') list.sort((a, b) => a.team.localeCompare(b.team, 'es'));
  return list;
}

function renderChips() {
  $('#chips').innerHTML = Object.entries(CATEGORIES).map(([k, label]) => {
    const n = k === 'todos' ? PRODUCTS.length : PRODUCTS.filter((p) => p.cat === k).length;
    return `<button class="chip ${state.cat === k ? 'active' : ''}" data-cat="${k}" aria-pressed="${state.cat === k}">${label}<span class="chip-n">${n}</span></button>`;
  }).join('');
}

function renderGrid() {
  const list = filteredProducts();
  $('#priceLabel').textContent = fmt(state.maxPrice);
  const info = $('#resultInfo');
  info.textContent = pad2(list.length);
  info.setAttribute('aria-label', `${list.length} ${list.length === 1 ? 'camiseta' : 'camisetas'}`);
  if (!list.length) {
    $('#grid').innerHTML = `<div class="empty"><p class="empty-big">0</p><p>Ninguna camiseta con esos filtros.</p><button class="btn btn-ink" data-reset>Limpiar filtros</button></div>`;
    return;
  }
  $('#grid').innerHTML = list.map((p, i) => `
    <article class="card hue-${HUES[i % HUES.length]}${p.collab ? ' card-collab' : ''}" style="animation-delay:${i * 40}ms">
      <div class="card-top">
        <span class="card-num" aria-hidden="true">${pad2(i + 1)}</span>
        ${p.tag ? `<span class="tag">${p.tag}</span>` : ''}
      </div>
      <button class="card-media" data-open="${p.id}" aria-label="Ver ${esc(p.team)}">${cutout(p)}</button>
      <div class="card-body">
        <h3>${p.team}</h3>
        <p class="card-kit">${CATEGORIES[p.cat]}, ${kitText(p)}</p>
        <p class="card-sizes">${sizesText(p)}</p>
        <div class="card-foot">
          <p class="price">${fmt(p.price)}${p.old ? `<s>antes ${fmt(p.old)}</s>` : ''}</p>
          <div class="card-actions">
            <button class="btn btn-ghost btn-sm" data-quick="${p.id}" title="Añadir talla M sin personalizar">+ Talla M</button>
            <button class="btn btn-primary btn-sm" data-open="${p.id}">Personalizar</button>
          </div>
        </div>
      </div>
    </article>`).join('');
  paintGrid();
}

/* Colorea las tarjetas según su posición real en la rejilla: ninguna tarjeta
   comparte color con la de su izquierda ni con la de arriba (la destacada,
   que ocupa 2×2 en escritorio, cuenta como vecina de todas las que toca).
   Se recalcula al cambiar el ancho, porque cambia el número de columnas. */
function paintGrid() {
  const cards = [...document.querySelectorAll('#grid .card')];
  if (cards.length < 2) return;
  const box = cards.map((el) => ({
    el, x: el.offsetLeft, y: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight,
  }));
  const GAP = 6; // filete de 3px + margen de redondeo
  const overlap = (a1, a2, b1, b2) => Math.min(a2, b2) - Math.max(a1, b1) > 0;
  box.sort((a, b) => a.y - b.y || a.x - b.x);
  const used = { orange: 0, yellow: 0, blue: 0 };
  box.forEach((c, i) => {
    const taken = new Set();
    box.slice(0, i).forEach((o) => {
      const leftOf = Math.abs(o.r - c.x) <= GAP && overlap(o.y, o.b, c.y, c.b);
      const above = Math.abs(o.b - c.y) <= GAP && overlap(o.x, o.r, c.x, c.r);
      if (leftOf || above) taken.add(o.hue);
    });
    // Entre los colores libres, el menos usado; empate → orden naranja, amarillo, azul rotado por posición
    const order = HUES.map((_, k) => HUES[(i + k) % HUES.length]);
    const free = order.filter((h) => !taken.has(h));
    const pool = free.length ? free : order;
    c.hue = pool.reduce((best, h) => (used[h] < used[best] ? h : best), pool[0]);
    used[c.hue]++;
    HUES.forEach((h) => c.el.classList.toggle(`hue-${h}`, h === c.hue));
  });
}

// Se vigila el tamaño de la rejilla (no solo el de la ventana): así también se recalcula
// cuando cambia el ancho disponible por zoom, barra lateral o carga de la fuente.
let paintTimer;
const repaintSoon = () => { clearTimeout(paintTimer); paintTimer = setTimeout(paintGrid, 120); };
if ('ResizeObserver' in window) new ResizeObserver(repaintSoon).observe(document.getElementById('grid'));
else window.addEventListener('resize', repaintSoon);

/* ---------- Ficha de producto ---------- */
function openProduct(id) {
  const p = byId(id);
  const soldOut = p.soldOut || [];
  pd = { p, view: 'front', size: !soldOut.includes('M') ? 'M' : SIZES.find((s) => !soldOut.includes(s)), name: '', number: '', qty: 1 };
  const desc = p.cat === 'retro'
    ? `Reedición del modelo ${p.kit.replace('Retro ', '')}. Algodón piqué, cuello polo con botones y escudo bordado.`
    : `Camiseta ${kitText(p)}. Tejido transpirable de secado rápido, corte regular y escudo termosellado. 100 % poliéster reciclado.`;

  $('#productBody').innerHTML = `
    <div class="pd">
      <div class="pd-preview">
        <div id="pdSvg"></div>
        <div class="segmented" role="group" aria-label="Vista">
          <button data-view="front">Frente</button>
          <button data-view="back">Espalda</button>
        </div>
      </div>
      <div class="pd-info">
        <p class="eyebrow">${CATEGORIES[p.cat]} · ${p.kit}</p>
        <h2>${p.team}</h2>
        <p class="price">${fmt(p.price)}${p.old ? `<s>antes ${fmt(p.old)}</s>` : ''}</p>
        <p class="pd-desc">${desc}</p>
        <div>
          <div class="field-label"><span>Talla</span><span>Guía: M = 96–102 cm de pecho</span></div>
          <div class="sizes">${SIZES.map((s) => `<button class="size" data-size="${s}" ${soldOut.includes(s) ? 'disabled title="Agotada"' : ''}>${s}</button>`).join('')}</div>
        </div>
        <div>
          <div class="field-label"><span>Nombre y dorsal</span><span>+${fmt(PERSO_PRICE)}</span></div>
          <div class="perso">
            <input id="pdName" class="input" placeholder="Nombre" maxlength="12" aria-label="Nombre en la espalda">
            <input id="pdNum" class="input" placeholder="N.º" inputmode="numeric" maxlength="2" aria-label="Dorsal">
          </div>
        </div>
        <div class="pd-row">
          <div class="field-label" style="margin:0"><span>Cantidad</span></div>
          <div class="qty"><button data-qty="-1" aria-label="Menos">−</button><span id="pdQty">1</span><button data-qty="1" aria-label="Más">+</button></div>
        </div>
        <button id="addToCart" class="btn btn-primary btn-block"></button>
        <p class="pd-note">Envío en 2 a 4 días hábiles. Cambio de talla gratis.</p>
      </div>
    </div>`;
  updateProduct();
  openOverlay($('#productModal'));
}

function updateProduct() {
  if (!pd) return;
  $('#pdSvg').innerHTML = cutout(pd.p, { view: pd.view, name: pd.name, number: pd.number });
  document.querySelectorAll('#productBody [data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === pd.view));
  document.querySelectorAll('#productBody [data-size]').forEach((b) => b.classList.toggle('active', b.dataset.size === pd.size));
  $('#pdQty').textContent = pd.qty;
  const total = unitPrice({ id: pd.p.id, name: pd.name, number: pd.number }) * pd.qty;
  $('#addToCart').textContent = `Añadir al carrito — ${fmt(total)}`;
}

/* ---------- Carrito ---------- */
function addToCart({ id, size, name = '', number = '', qty = 1 }) {
  const key = [id, size, name, number].join('|');
  const existing = cart.find((i) => i.key === key);
  if (existing) existing.qty = Math.min(existing.qty + qty, 10);
  else cart.push({ key, id, size, name, number, qty });
  saveCart();
  renderCart();
  const btn = $('#cartBtn');
  btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
  toast(`${byId(id).team}, talla ${size}: al carrito`);
}

function renderCart() {
  const t = totals();
  $('#cartCount').textContent = t.count;

  if (!cart.length) {
    $('#shipProgress').innerHTML = '';
    $('#cartFoot').innerHTML = '';
    $('#cartItems').innerHTML = `<div class="cart-empty"><p class="big">0</p><p>Tu carrito está vacío.</p><button class="btn btn-ink" data-close>Ver camisetas</button></div>`;
    return;
  }

  const net = t.sub - t.disc;
  const pct = Math.min(100, Math.round((net / FREE_SHIPPING_FROM) * 100));
  $('#shipProgress').innerHTML = net >= FREE_SHIPPING_FROM
    ? `<b>Envío gratis.</b> Ya lo tienes.<div class="bar"><i style="width:100%"></i></div>`
    : `Te faltan <b>${fmt(FREE_SHIPPING_FROM - net)}</b> para el envío gratis.<div class="bar"><i style="width:${pct}%"></i></div>`;

  $('#cartItems').innerHTML = cart.map((i) => {
    const p = byId(i.id);
    const perso = i.name || i.number ? ` · ${esc(i.name || '—')} ${esc(i.number || '')}`.trimEnd() : '';
    return `
      <div class="cart-item">
        <div class="cart-thumb">${jerseySVG(p, { view: perso ? 'back' : 'front', name: i.name, number: i.number })}</div>
        <div>
          <h4>${p.team}</h4>
          <p class="meta">${p.kit}, talla ${i.size}${perso}</p>
          <div class="qty"><button data-cart-qty="-1" data-key="${esc(i.key)}" aria-label="Menos">−</button><span>${i.qty}</span><button data-cart-qty="1" data-key="${esc(i.key)}" aria-label="Más">+</button></div>
        </div>
        <div class="right">
          <strong>${fmt(unitPrice(i) * i.qty)}</strong>
          <button class="link-btn" data-remove="${esc(i.key)}">Quitar</button>
        </div>
      </div>`;
  }).join('');

  $('#cartFoot').innerHTML = `
    ${state.coupon
      ? `<div class="coupon-ok"><span>Cupón <b>${state.coupon}</b> aplicado (−${COUPONS[state.coupon] * 100} %)</span><button class="link-btn" data-remove-coupon>Quitar</button></div>`
      : `<form class="coupon" id="couponForm"><input class="input" name="code" placeholder="Código de descuento" aria-label="Código de descuento"><button class="btn btn-ghost" type="submit">Aplicar</button></form>`}
    ${summaryHTML(t)}
    <button class="btn btn-accent btn-block" id="goCheckout">Finalizar compra</button>`;
}

function summaryHTML(t) {
  return `<div class="summary">
    <div><span>Subtotal (${t.count} ${t.count === 1 ? 'artículo' : 'artículos'})</span><span>${fmt(t.sub)}</span></div>
    ${t.disc ? `<div class="discount"><span>Descuento</span><span>−${fmt(t.disc)}</span></div>` : ''}
    <div><span>Envío</span><span>${t.ship ? fmt(t.ship) : 'Gratis'}</span></div>
    <div class="total"><span>Total</span><span>${fmt(t.total)}</span></div>
  </div>`;
}

/* ---------- Checkout (simulado) ---------- */
function openCheckout() {
  if (!cart.length) return;
  const t = totals();
  $('#checkoutBody').innerHTML = `
    <div class="checkout">
      <form class="checkout-form" id="checkoutForm">
        <h2>Datos de envío</h2>
        <div class="form-grid">
          <div class="form-field full"><label for="coName">Nombre completo</label><input id="coName" name="name" class="input" required autocomplete="name"></div>
          <div class="form-field"><label for="coEmail">Correo</label><input id="coEmail" name="email" type="email" class="input" required autocomplete="email"></div>
          <div class="form-field"><label for="coPhone">Celular</label><input id="coPhone" name="phone" type="tel" class="input" required pattern="[0-9 +]{7,15}" autocomplete="tel"></div>
          <div class="form-field full"><label for="coAddr">Dirección</label><input id="coAddr" name="address" class="input" required autocomplete="street-address"></div>
          <div class="form-field full"><label for="coCity">Ciudad</label>
            <select id="coCity" name="city" class="input" required>${CITIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
        </div>
        <div>
          <div class="field-label"><span>Método de pago</span></div>
          <div class="pay-options">
            <label class="pay-option"><input type="radio" name="pay" value="Contraentrega" checked> Pago contraentrega</label>
            <label class="pay-option"><input type="radio" name="pay" value="Transferencia"> Transferencia bancaria</label>
            <label class="pay-option"><input type="radio" name="pay" value="Tarjeta"> Tarjeta (pasarela simulada)</label>
          </div>
        </div>
        <p class="demo-note">Demo: no se cobra nada y los datos no salen de tu navegador.</p>
        <button class="btn btn-primary btn-block" type="submit">Confirmar pedido — ${fmt(t.total)}</button>
      </form>
      <aside class="checkout-summary">
        <h3>Tu pedido</h3>
        ${cart.map((i) => {
          const p = byId(i.id);
          return `<div class="mini-item"><div class="cart-thumb">${jerseySVG(p)}</div><div><b>${p.team}</b><small>Talla ${i.size} · x${i.qty}${i.name || i.number ? ' · personalizada' : ''}</small></div><span>${fmt(unitPrice(i) * i.qty)}</span></div>`;
        }).join('')}
        ${summaryHTML(t)}
      </aside>
    </div>`;
  closeOverlay($('#cartOverlay'));
  openOverlay($('#checkoutModal'));
  setTimeout(() => { const n = $('#coName'); if (n) n.focus(); }, 250);
}

function confirmOrder(form) {
  const data = Object.fromEntries(new FormData(form));
  const t = totals();
  const orderId = 'GZ-' + Date.now().toString().slice(-6);
  cart = [];
  state.coupon = null;
  saveCart();
  renderCart();
  $('#checkoutBody').innerHTML = `
    <div class="success">
      <p class="success-kicker">Pedido confirmado</p>
      <h2 class="success-title">¡Golazo!</h2>
      <p>Gracias, ${esc(data.name.split(' ')[0])}. Tu pedido llega a ${esc(data.city)} en 2 a 4 días hábiles.</p>
      <p class="order-id">${orderId}</p>
      <p class="caption">Total ${fmt(t.total)} · pago ${esc(data.pay).toLowerCase()}. Enviaríamos la confirmación a ${esc(data.email)} (simulado).</p>
      <button class="btn btn-ink" data-close>Seguir comprando</button>
    </div>`;
}

/* ---------- Overlays y aviso ---------- */
function openOverlay(el) {
  el.hidden = false;
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => el.classList.add('open'));
}
function closeOverlay(el) {
  if (!el || el.hidden) return;
  el.classList.remove('open');
  setTimeout(() => {
    el.hidden = true;
    if (!document.querySelector('.overlay.open')) document.body.classList.remove('no-scroll');
  }, 120);
}
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ---------- Eventos ---------- */
function resetFilters() {
  Object.assign(state, { cat: 'todos', q: '', sort: 'rel', maxPrice: 300000 });
  $('#search').value = '';
  $('#sort').value = 'rel';
  $('#priceRange').value = 300000;
  renderChips();
  renderGrid();
}

document.addEventListener('click', (e) => {
  const t = e.target;
  const el = (sel) => t.closest(sel);

  if (el('[data-cat]')) { state.cat = el('[data-cat]').dataset.cat; renderChips(); renderGrid(); return; }
  if (el('[data-reset]')) { resetFilters(); return; }
  if (el('[data-open]')) { openProduct(el('[data-open]').dataset.open); return; }
  if (el('[data-quick]')) {
    const p = byId(el('[data-quick]').dataset.quick);
    if ((p.soldOut || []).includes('M')) { openProduct(p.id); return; }
    addToCart({ id: p.id, size: 'M' });
    return;
  }
  if (el('#copyUrl')) { copyShareUrl(); return; }
  if (el('#cartBtn')) { renderCart(); openOverlay($('#cartOverlay')); return; }

  // Ficha de producto
  if (pd && el('#productBody')) {
    if (el('[data-view]')) { pd.view = el('[data-view]').dataset.view; updateProduct(); return; }
    if (el('[data-size]') && !el('[data-size]').disabled) { pd.size = el('[data-size]').dataset.size; updateProduct(); return; }
    if (el('[data-qty]')) { pd.qty = Math.max(1, Math.min(10, pd.qty + Number(el('[data-qty]').dataset.qty))); updateProduct(); return; }
    if (el('#addToCart')) {
      addToCart({ id: pd.p.id, size: pd.size, name: pd.name, number: pd.number, qty: pd.qty });
      closeOverlay($('#productModal'));
      return;
    }
  }

  // Carrito
  if (el('[data-cart-qty]')) {
    const b = el('[data-cart-qty]');
    const item = cart.find((i) => i.key === b.dataset.key);
    if (item) {
      item.qty += Number(b.dataset.cartQty);
      if (item.qty < 1) cart = cart.filter((i) => i !== item);
      item.qty = Math.min(item.qty, 10);
      saveCart(); renderCart();
    }
    return;
  }
  if (el('[data-remove]')) { cart = cart.filter((i) => i.key !== el('[data-remove]').dataset.remove); saveCart(); renderCart(); return; }
  if (el('[data-remove-coupon]')) { state.coupon = null; renderCart(); return; }
  if (el('#goCheckout')) { openCheckout(); return; }

  // Cerrar overlays (botón o clic en el fondo)
  if (el('[data-close]')) { closeOverlay(el('.overlay')); return; }
  if (t.classList.contains('overlay')) closeOverlay(t);
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'search') { state.q = e.target.value; renderGrid(); }
  if (e.target.id === 'priceRange') { state.maxPrice = Number(e.target.value); renderGrid(); }
  if (e.target.id === 'pdName' && pd) {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-ZÁÉÍÓÚÑÜ .'-]/g, '').slice(0, 12);
    pd.name = e.target.value.trim(); pd.view = 'back'; updateProduct();
  }
  if (e.target.id === 'pdNum' && pd) {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 2);
    pd.number = e.target.value; pd.view = 'back'; updateProduct();
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'sort') { state.sort = e.target.value; renderGrid(); }
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  e.preventDefault();
  if (form.id === 'couponForm') {
    const code = form.code.value.trim().toUpperCase();
    if (COUPONS[code]) { state.coupon = code; renderCart(); toast(`Cupón ${code} aplicado`); }
    else { toast('Cupón no válido. Prueba GOLAZO10'); form.code.select(); }
  }
  if (form.id === 'checkoutForm') confirmOrder(form);
  if (form.id === 'newsletter') { form.reset(); toast('Listo: te avisaremos de los lanzamientos'); }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = [...document.querySelectorAll('.overlay.open')].pop();
  if (open) closeOverlay(open);
});

/* ---------- Compartir (V5): QR de la dirección de la página ---------- */
function renderShare() {
  const url = location.origin + location.pathname.replace(/index\.html$/, '');
  const box = $('#shareQr');
  const online = location.protocol === 'https:' || location.protocol === 'http:';
  $('#shareUrl').textContent = online ? url : 'Se verá cuando la página esté publicada';
  $('#copyUrl').hidden = !online;
  if (!online) {
    box.innerHTML = '<p class="share-wait">El código QR aparece cuando abres la página desde internet (GitHub Pages).</p>';
    return;
  }
  try {
    box.innerHTML = QR.toSVG(url, { label: 'Código QR con la dirección de la tienda', dark: '#000000' }) +
      '<figcaption class="caption">Fig. 2 — Esta misma página, en código QR.</figcaption>';
  } catch {
    box.innerHTML = '<p class="share-wait">La dirección es demasiado larga para el código QR.</p>';
  }
}

async function copyShareUrl() {
  const url = $('#shareUrl').textContent;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const t = document.createElement('textarea');
    t.value = url; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch { /* sin portapapeles */ }
    t.remove();
  }
  toast('Enlace copiado');
}

/* ---------- Inicio ---------- */
(function init() {
  const hero = byId(13); // V4: la camiseta de la colaboración
  $('#heroArt').innerHTML = cutout(hero, { view: 'back', name: 'TU NOMBRE', number: '05' }, '#000000');
  renderShare();
  renderChips();
  renderGrid();
  renderCart();
})();
