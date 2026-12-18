/* =========================================================
   Golazo Store V2 — chat de la tienda
   El .exe inyecta este archivo en la página de V1.
   - En un teléfono u otro equipo (cliente): burbuja de chat para hablar con la tienda.
   - En el PC de la tienda (operador): botones "Abrir en el teléfono" (QR) y "Chats".
   ========================================================= */
(function () {
  'use strict';

  const LS_ID = 'golazo-chat-id';
  const LS_NAME = 'golazo-chat-name';
  const LS_SEEN = 'golazo-chat-seen';
  const ID_RX = /^[A-Za-z0-9-]{8,64}$/;

  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } },
  };
  const h = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const time = (ts) => new Date(ts).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

  async function api(path, body) {
    const opts = body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' };
    const r = await fetch(path, opts);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  function randomId() {
    const a = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return 'c-' + Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function openOverlay(ov) {
    ov.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => ov.classList.add('open'));
  }

  api('/api/info')
    .then((info) => (info.operator ? operatorUI(info) : customerUI(info)))
    .catch(() => { /* sin servidor V2: la tienda funciona igual, sin chat */ });

  /* ======================= Operador (PC de la tienda) ======================= */
  function operatorUI(info) {
    const bar = h('div', 'gz-op-bar');
    bar.innerHTML = `
      <button class="gz-op-btn" type="button" data-gz-qr>📱 Abrir en el teléfono</button>
      <a class="gz-op-btn gz-op-main" href="/operador">💬 Chats <span class="gz-badge" hidden>0</span></a>`;
    document.body.appendChild(bar);

    const ov = h('div', 'overlay');
    ov.hidden = true;
    const url = info.urls && info.urls.length ? info.urls[0] + '?chat=1' : '';
    ov.innerHTML = `
      <div class="modal gz-qr-modal" role="dialog" aria-modal="true" aria-label="Abrir en el teléfono">
        <button class="icon-btn modal-close" data-close aria-label="Cerrar">×</button>
        <h2>Abre la tienda en tu teléfono</h2>
        ${url
          ? `<p class="muted">Escanea el código con la cámara del teléfono. Debe estar conectado a la misma red Wi-Fi que este PC.</p>
             <div class="gz-qr">${window.QR ? QR.toSVG(url, { label: 'Código QR de la tienda' }) : ''}</div>
             <code class="gz-url">${url}</code>`
          : `<p class="muted">No se detectó una red Wi-Fi o Ethernet en este PC, así que la tienda solo está disponible aquí.</p>`}
      </div>`;
    document.body.appendChild(ov);
    bar.querySelector('[data-gz-qr]').addEventListener('click', () => openOverlay(ov));

    const badge = bar.querySelector('.gz-badge');
    const poll = () => api('/api/op/conversations')
      .then((d) => { badge.textContent = d.unread; badge.hidden = !d.unread; })
      .catch(() => {})
      .finally(() => setTimeout(poll, 4000));
    poll();
  }

  /* ======================= Cliente (teléfono) ======================= */
  function customerUI() {
    let convId = storage.get(LS_ID);
    if (!convId || !ID_RX.test(convId)) { convId = randomId(); storage.set(LS_ID, convId); }
    let name = storage.get(LS_NAME) || '';
    let seen = Number(storage.get(LS_SEEN)) || 0;
    let isOpen = false;
    let lastId = 0;
    let unread = 0;
    let pollTimer = null;
    let firstLoad = true;
    const rendered = new Set();

    const fab = h('button', 'gz-fab', '<span aria-hidden="true">💬</span><span class="gz-fab-label">Chat</span><span class="gz-badge" hidden></span>');
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Abrir chat con la tienda');

    const panel = h('section', 'gz-chat');
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Chat con la tienda');
    panel.innerHTML = `
      <header class="gz-chat-head">
        <div class="gz-avatar" aria-hidden="true">⚽</div>
        <div class="gz-head-text">
          <strong>Golazo Store</strong>
          <small class="gz-status"><i></i><span>Conectando…</span></small>
        </div>
        <button class="gz-x" type="button" aria-label="Cerrar chat">×</button>
      </header>
      <div class="gz-msgs" aria-live="polite">
        <div class="gz-msg gz-them gz-system">¡Hola! 👋 Escríbenos aquí: dudas de tallas, envíos o personalización. Te responde el equipo de la tienda.</div>
      </div>
      <form class="gz-name-form" hidden>
        <label for="gzName">Antes de empezar, ¿cómo te llamas?</label>
        <div class="gz-row">
          <input id="gzName" maxlength="30" placeholder="Tu nombre" required autocomplete="given-name">
          <button type="submit">Empezar</button>
        </div>
      </form>
      <form class="gz-form" hidden>
        <textarea rows="1" maxlength="500" placeholder="Escribe tu mensaje…" aria-label="Mensaje"></textarea>
        <button type="submit" aria-label="Enviar">➤</button>
      </form>`;
    document.body.append(fab, panel);

    const msgs = panel.querySelector('.gz-msgs');
    const status = panel.querySelector('.gz-status');
    const nameForm = panel.querySelector('.gz-name-form');
    const form = panel.querySelector('.gz-form');
    const input = form.querySelector('textarea');
    const badge = fab.querySelector('.gz-badge');

    function showForms() {
      nameForm.hidden = !!name;
      form.hidden = !name;
    }

    function addMessage(m) {
      if (rendered.has(m.id)) return;
      rendered.add(m.id);
      lastId = Math.max(lastId, m.id);
      const mine = m.from === 'cliente';
      const bubble = h('div', 'gz-msg ' + (mine ? 'gz-me' : 'gz-them'));
      const text = h('div', 'gz-text');
      text.textContent = m.text;
      const meta = h('div', 'gz-meta');
      meta.textContent = (mine ? '' : 'Tienda · ') + time(m.ts);
      bubble.append(text, meta);
      msgs.appendChild(bubble);
      msgs.scrollTop = msgs.scrollHeight;

      if (!mine && m.id > seen) {
        if (isOpen) markSeen();
        else {
          unread++;
          badge.textContent = unread;
          badge.hidden = false;
          if (!firstLoad && navigator.vibrate) navigator.vibrate(120);
        }
      }
    }

    function markSeen() {
      seen = lastId;
      storage.set(LS_SEEN, String(seen));
      unread = 0;
      badge.hidden = true;
    }

    function setStatus(online, error) {
      status.classList.toggle('on', !!online && !error);
      status.querySelector('span').textContent = error
        ? 'Sin conexión con la tienda'
        : online ? 'En línea' : 'Fuera de línea · te responderemos pronto';
    }

    async function poll() {
      clearTimeout(pollTimer);
      try {
        const d = await api(`/api/chat/messages?conv=${encodeURIComponent(convId)}&since=${lastId}`);
        d.messages.forEach(addMessage);
        setStatus(d.operatorOnline, false);
      } catch (e) {
        setStatus(false, true);
      }
      firstLoad = false;
      pollTimer = setTimeout(poll, isOpen ? 1500 : 4000);
    }

    function openChat(prefill) {
      isOpen = true;
      panel.hidden = false;
      fab.classList.add('gz-hidden');
      document.body.classList.add('gz-chat-open');
      requestAnimationFrame(() => panel.classList.add('open'));
      markSeen();
      showForms();
      if (prefill) input.value = prefill;
      setTimeout(() => (name ? input : nameForm.querySelector('input')).focus(), 200);
      msgs.scrollTop = msgs.scrollHeight;
      poll();
    }

    function closeChat() {
      isOpen = false;
      panel.classList.remove('open');
      fab.classList.remove('gz-hidden');
      document.body.classList.remove('gz-chat-open');
      setTimeout(() => { if (!isOpen) panel.hidden = true; }, 200);
    }

    async function send() {
      const text = input.value.trim();
      if (!text) return;
      const btn = form.querySelector('button');
      btn.disabled = true;
      try {
        const m = await api('/api/chat/send', { conv: convId, name, text });
        input.value = '';
        autosize();
        addMessage(m);
      } catch (e) {
        const err = h('div', 'gz-msg gz-system gz-error');
        err.textContent = 'No se pudo enviar el mensaje. ¿Sigue abierto el programa de la tienda en el PC?';
        msgs.appendChild(err);
        msgs.scrollTop = msgs.scrollHeight;
      } finally {
        btn.disabled = false;
        input.focus();
      }
    }

    function autosize() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 120) + 'px';
      input.style.overflowY = input.scrollHeight > 120 ? 'auto' : 'hidden';
    }

    fab.addEventListener('click', () => openChat());
    panel.querySelector('.gz-x').addEventListener('click', closeChat);
    nameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = nameForm.querySelector('input').value.trim().slice(0, 30);
      if (!v) return;
      name = v;
      storage.set(LS_NAME, name);
      showForms();
      input.focus();
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); send(); });
    input.addEventListener('input', autosize);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen && !document.querySelector('.overlay.open')) closeChat();
    });

    // Botón "Preguntar por esta camiseta" dentro de la ficha de producto
    const productBody = document.getElementById('productBody');
    if (productBody) {
      new MutationObserver(() => {
        const info = productBody.querySelector('.pd-info');
        if (!info || info.querySelector('.gz-ask')) return;
        const ask = h('button', 'btn btn-ghost btn-block gz-ask', '💬 Preguntar por esta camiseta');
        ask.type = 'button';
        ask.addEventListener('click', () => {
          const team = (info.querySelector('h2') || {}).textContent || 'esta camiseta';
          const kit = ((info.querySelector('.eyebrow') || {}).textContent || '').split('·').pop().trim();
          const close = document.querySelector('#productModal [data-close]');
          if (close) close.click();
          openChat(`Hola, tengo una pregunta sobre la camiseta ${team}${kit ? ' (' + kit + ')' : ''}: `);
        });
        const add = info.querySelector('#addToCart');
        if (add) add.after(ask); else info.appendChild(ask);
      }).observe(productBody, { childList: true });
    }

    // Entrada desde el QR: ?chat=1 abre el chat directamente
    const params = new URLSearchParams(location.search);
    if (params.has('chat')) {
      history.replaceState(null, '', location.pathname + location.hash);
      openChat();
    } else {
      poll();
    }
  }
})();
