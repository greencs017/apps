/* Green Apps: portal que reúne las aplicaciones.
 * - Cada persona ve solo las aplicaciones en que está autorizada (lo decide cada aplicación).
 * - Ingreso único: el correo (o Google, para el administrador) vincula este dispositivo en todas.
 * - Cada aplicación se abre con su propio lanzador, que sigue funcionando igual por separado.
 * Todo el texto recibido se muestra con textContent. */
(() => {
  'use strict';
  const APPS = [
    { id: 'escalafon', short: 'Escalafón', name: 'Escalafón Online', desc: 'Escalafón, ascensos y retiros', path: '../escalafon-online/',
      icon: '../escalafon-online/icons-v3/icon-192.png', api: 'https://escalafon-online.vercel.app/api/green-apps' },
    { id: 'simulador', short: 'Simulador', name: 'Simulador de Remuneraciones', desc: 'Cálculo de remuneraciones', path: '../simulador-remuneraciones/',
      icon: '../simulador-remuneraciones/icono-simulador-v6.png', api: 'https://simulador-remuneraciones-delta.vercel.app/api/green-apps' },
    { id: 'licencias', short: 'Licencias', name: 'Revisor de Licencias Médicas', desc: 'Revisión y cotejo de licencias', path: '../revisor-licencias-medicas/',
      icon: '../revisor-licencias-medicas/icono-licencias-192.png', api: 'https://revisor-licencias-medicas.vercel.app/api/green-apps' },
    { id: 'revisor', short: 'Cargo Fiscal', name: 'Revisor de Cargo Fiscal', desc: 'Revista técnica L5', path: '../revisor-cargo-fiscal/',
      icon: '../revisor-cargo-fiscal/icons-v6/icon-192.png', api: 'https://revisor-cargo-l5.vercel.app/api/green-apps' },
    { id: 'greenbot', short: 'GreenBot', name: 'GreenBot', desc: 'Asistente de normativa e instrucciones institucionales', path: '../greenbot/',
      icon: '../greenbot/icono-greenbot-192.png', api: 'https://greenbot-psi.vercel.app/api/green-apps' },
    { id: 'novedades', short: 'Novedades', name: 'Novedades Policiales', desc: 'Cuentas para WhatsApp y mensaje oficial', path: '../novedades-policiales/',
      icon: '../novedades-policiales/icon-192.png?v=1', api: 'https://novedades-policiales.vercel.app/api/green-apps' }
  ];
  // Aplicaciones de libre acceso: se muestran a todos, sin revisar autorización ni pedir correo.
  const FREE_APPS = [
    { id: 'academia-fight', name: 'Academia Fight', desc: 'Juego de peleas', path: '../academia-fight/', icon: '../academia-fight/icon-192.png?v=1' },
    { id: 'green-english', name: 'Green Language', desc: 'Inglés para niños · Árabe para adultos', path: '../green-english/', icon: '../green-english/icon-192.png?v=1' },
    { id: 'mis-compras', name: 'Mis Compras', desc: 'Lista de compras con precios', path: '../mis-compras/', icon: '../mis-compras/icon-192.png?v=1' },
    { id: 'mis-calorias', name: 'Mis Calorías', desc: 'Calorías con foto y plan IA', path: '../mis-calorias/', icon: '../mis-calorias/icon-192.png?v=1' }
  ];
  // Aplicaciones familiares: solo aparecen en los dispositivos de la familia
  // (correo de la familia guardado en Green Apps, o si ya se abrió la aplicación en este dispositivo).
  // Los correos se guardan como huella SHA-256 para no publicarlos. El acceso real lo valida cada aplicación.
  const FAMILY_APPS = [
    { id: 'nuestro-bebe', short: 'Nuestro Bebé', name: 'Nuestro Bebé', desc: 'Diario del embarazo y del bebé', path: '../nuestro-bebe/', icon: '../nuestro-bebe/icon-192.png?v=1',
      flag: 'greenapps.family.nuestro-bebe', family: true,
      // Papá y mamá editan (se definen en Vercel); la familia que se agrega desde el panel solo puede mirar.
      api: 'https://nuestro-bebe-psi.vercel.app/api/green-apps',
      roles: { padres: 'Papá/Mamá · edita', familia: 'Familia · solo mira' }, addLabel: 'Nuestro Bebé · familia (solo mirar)',
      emails: ['f362769f2e40e73b2dbb692b689669507562015d9b167e3b7fa86ba82b19fcc4', 'f67b754c2ac747c2f2b58c442365b8a7f25c58212fefa20a5d9717cbdf3c6b41'] }
  ];
  const CLIENT_ID = '892491045559-mt2b7iabv71djbu6icf6rpl2a2fa90e8.apps.googleusercontent.com';
  const EMAIL_KEY = 'greenapps.email.v1', KNOWN_KEY = 'greenapps.authorized.v1', GOOGLE_KEY = 'greenapps.google.v1';
  const DEVICE_STORAGE_KEY = 'apps.admin.device.v1', DEVICE_COOKIE_KEY = 'apps_admin_device_v1';
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const store = {
    get: k => { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } },
    set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (_) {} }
  };

  // ---------- Dispositivo: el mismo identificador que usan los lanzadores de cada aplicación ----------
  function hex() { return Array.from(crypto.getRandomValues(new Uint8Array(32)), v => v.toString(16).padStart(2, '0')).join(''); }
  function deviceKey() {
    let key = store.get(DEVICE_STORAGE_KEY);
    if (!/^[a-f0-9]{64}$/.test(key)) {
      const c = document.cookie.split(';').map(v => v.trim()).find(v => v.startsWith(DEVICE_COOKIE_KEY + '='));
      try { key = c ? decodeURIComponent(c.slice(DEVICE_COOKIE_KEY.length + 1)) : ''; } catch (_) { key = ''; }
    }
    if (!/^[a-f0-9]{64}$/.test(key)) key = hex();
    store.set(DEVICE_STORAGE_KEY, key);
    document.cookie = DEVICE_COOKIE_KEY + '=' + encodeURIComponent(key) + '; Path=/apps/; Max-Age=315360000; SameSite=Lax; Secure';
    return key;
  }
  const ua = navigator.userAgent || '';
  const ipad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ios = ipad || /iPhone|iPod/i.test(ua);
  const standalone = navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  // Estructura común: el iPad ocupa el cupo «móvil/tablet» en todas las aplicaciones.
  const deviceFor = () => (ipad || /Mobi|Android|iPhone|iPod/i.test(ua) ? 'mobile' : 'desktop') + ':' + deviceKey();

  // ---------- Servicio de acceso de cada aplicación ----------
  async function ask(app, body) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch(app.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, device: deviceFor(app) }),
        signal: ctrl.signal, credentials: 'omit', cache: 'no-store' });
      const j = await r.json();
      if (!j.ok) throw Error(j.error || 'No respondió.');
      return j.data;
    } finally { clearTimeout(timer); }
  }
  // Aplicaciones familiares con servicio de acceso: dicen si el correo puede entrar y abren su panel al administrador.
  let familyResults = [];
  const askFamily = body => Promise.all(FAMILY_APPS.filter(app => app.api).map(app => ask(app, body).then(data => ({ app, data }), () => ({ app }))));
  async function askAll(body) {
    const famP = askFamily(body);
    const out = await Promise.all(APPS.map(app => ask(app, body).then(data => ({ app, data }), error => ({ app, error: error.name === 'AbortError' ? 'No respondió a tiempo.' : 'Sin conexión con el servicio.' }))));
    const known = new Set(store.get(KNOWN_KEY).split(',').filter(Boolean));
    out.forEach(r => { if (r.data) r.data.acceso === 'AUTORIZADO' ? known.add(r.app.id) : known.delete(r.app.id); });
    store.set(KNOWN_KEY, [...known].join(','));
    familyResults = await famP;
    familyResults.forEach(r => { if (r.data && r.data.acceso === 'AUTORIZADO' && !familyVisible.includes(r.app)) { store.set(r.app.flag, '1'); familyVisible.push(r.app); } });
    return out;
  }

  // ---------- Vista ----------
  const status = (text, error = false) => { $('status').textContent = text || ''; $('status').classList.toggle('error', !!error); };
  function open(app) {
    try { sessionStorage.setItem('greenapps.via', '1'); } catch (_) {}
    location.href = app.path + '?via=green-apps';
  }
  function card(app, stateText, warn) {
    const b = el('button', 'app'); b.type = 'button';
    const img = el('img'); img.src = app.icon; img.alt = ''; img.width = 56; img.height = 56;
    b.append(img, el('span', 'name', app.name), el('span', 'desc', app.desc), el('span', 'state' + (warn ? ' warn' : ''), stateText));
    b.onclick = () => open(app);
    return b;
  }
  const LABEL = { PENDIENTE: 'Solicitud pendiente de aprobación', RECHAZADO: 'Solicitud rechazada', SIN_ACCESO: 'Sin acceso · Solicitar' };
  let lastResults = [];
  function render(results) {
    lastResults = results;
    const grid = $('apps'), others = $('othersList');
    grid.textContent = ''; others.textContent = '';
    renderFamily();
    const known = new Set(store.get(KNOWN_KEY).split(',').filter(Boolean));
    let name = '', mine = 0, pendingLink = 0, recognized = 0, otherCount = 0, failed = 0;
    for (const { app, data, error } of results) {
      if (error) {
        failed++;
        if (known.has(app.id)) { grid.appendChild(card(app, error + ' Puedes intentar abrirla.', true)); mine++; }
        continue;
      }
      if (data.reconocido && data.nombre && !name) name = data.nombre;
      if (data.acceso === 'AUTORIZADO') {
        mine++;
        if (data.reconocido) recognized++; else pendingLink++;
        grid.appendChild(card(app, data.reconocido ? 'Listo para entrar' : (data.mensaje || 'Primera vez en este dispositivo: confirma tu ingreso en la aplicación.'), !data.reconocido));
      } else {
        otherCount++;
        const b = el('button', 'other'); b.type = 'button';
        const img = el('img'); img.src = app.icon; img.alt = '';
        const t = el('span', '', app.name); t.appendChild(el('small', '', LABEL[data.acceso] || LABEL.SIN_ACCESO));
        b.append(img, t); b.onclick = () => open(app);
        others.appendChild(b);
      }
    }
    $('greeting').textContent = name ? 'Hola, ' + (name === 'Administrador' ? 'administrador' : name.split(' ')[0]) : 'Tus aplicaciones en un solo lugar';
    $('otherApps').hidden = !otherCount;
    $('login').hidden = !(recognized === 0 || pendingLink > 0 || showLogin);
    const adminApps = results.filter(r => r.data && r.data.owner && r.data.reconocido).map(r => r.app)
      .concat(familyResults.filter(r => r.data && r.data.owner && r.data.reconocido).map(r => r.app));
    // Quien solo tiene aplicaciones familiares (por ejemplo, un familiar en Nuestro Bebé) no necesita más.
    const familyOnly = !mine && familyResults.some(r => r.data && r.data.acceso === 'AUTORIZADO' && !r.data.owner);
    if (familyOnly && !showLogin) $('login').hidden = true;
    // El administrador (Google) también ve las aplicaciones familiares.
    if (adminApps.length && FAMILY_APPS.some(app => !familyVisible.includes(app))) {
      FAMILY_APPS.forEach(app => store.set(app.flag, '1'));
      familyVisible = FAMILY_APPS.slice(); renderFamily();
    }
    // Confirmación periódica con Google (cada 30 días): se abre directamente la opción del administrador.
    if (results.some(r => r.data && r.data.owner && !r.data.reconocido)) { $('login').hidden = false; document.querySelector('details.owner').open = true; }
    $('openPanel').hidden = !adminApps.length;
    if (adminApps.length) loadPanel(adminApps, true);
    // Desde un aviso (…/green-apps/?panel=1) se abre directamente el panel.
    if (adminApps.length && !panelOpenedFromLink && new URLSearchParams(location.search).get('panel') === '1') {
      panelOpenedFromLink = true; $('openPanel').click();
    }
    if (!mine && familyVisible.length) status(familyVisible.length === 1 ? 'Tienes 1 aplicación.' : 'Tienes ' + familyVisible.length + ' aplicaciones.');
    else if (!mine) status(failed === APPS.length ? 'No fue posible revisar tus accesos. Revisa tu conexión y pulsa Actualizar.' : 'Aún no tienes aplicaciones vinculadas en este dispositivo. Ingresa tu correo para continuar.', failed === APPS.length);
    else status(mine === 1 ? 'Tienes 1 aplicación.' : 'Tienes ' + mine + ' aplicaciones.');
  }

  let showLogin = false, busy = false;
  async function refresh() {
    if (busy) return; busy = true;
    status('Revisando tus accesos…');
    try { render(await askAll({ op: 'estado', email: store.get(EMAIL_KEY) })); } finally { busy = false; }
  }

  $('emailForm').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status('Escribe un correo válido.', true); return; }
    const btn = e.submitter || $('emailForm').querySelector('button'); btn.disabled = true;
    status('Vinculando este dispositivo en tus aplicaciones…');
    try {
      store.set(EMAIL_KEY, email); showLogin = false; updateFamily();
      render(await askAll({ op: 'vincularCorreo', email }));
    } finally { btn.disabled = false; }
  };

  // ---------- Administrador: Google una sola vez para todas las aplicaciones ----------
  let googleLoaded = null;
  function loadGoogle() {
    if (googleLoaded) return googleLoaded;
    googleLoaded = new Promise((resolve, reject) => {
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => window.google && google.accounts && google.accounts.id ? resolve() : reject(Error('Google no pudo iniciarse.'));
      s.onerror = () => reject(Error('No fue posible cargar Google.'));
      document.head.appendChild(s);
    });
    return googleLoaded;
  }
  function credentialExp(jwt) {
    try { return Number(JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp) || 0; } catch (_) { return 0; }
  }
  document.querySelector('details.owner').addEventListener('toggle', async ev => {
    if (!ev.target.open || $('googleButton').childElementCount) return;
    $('googleStatus').textContent = 'Preparando Google…';
    try {
      await loadGoogle();
      google.accounts.id.initialize({ client_id: CLIENT_ID, auto_select: false, cancel_on_tap_outside: false, callback: async r => {
        if (!r.credential) { $('googleStatus').textContent = 'Google no entregó una credencial.'; return; }
        // Queda solo en esta sesión del navegador: si una aplicación vuelve a pedir Google, su lanzador la reutiliza.
        try { sessionStorage.setItem(GOOGLE_KEY, JSON.stringify({ credential: r.credential, exp: credentialExp(r.credential) })); } catch (_) {}
        $('googleStatus').textContent = 'Vinculando este dispositivo en las aplicaciones…';
        status('Vinculando este dispositivo en las aplicaciones…');
        const results = await askAll({ op: 'vincularGoogle', credential: r.credential });
        const linked = results.filter(x => x.data && x.data.reconocido).length;
        $('googleStatus').textContent = linked ? 'Listo: vinculado en ' + linked + ' de ' + APPS.length + ' aplicaciones.' : 'No se pudo vincular. ' + ((results.find(x => x.data && x.data.mensaje) || {}).data || {}).mensaje;
        showLogin = false; render(results);
      } });
      google.accounts.id.renderButton($('googleButton'), { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'es',
        width: Math.min(320, window.innerWidth - 80) });
      $('googleStatus').textContent = '';
    } catch (error) { $('googleStatus').textContent = error.message; }
  });

  // ---------- Panel único de autorizaciones (solo el administrador) ----------
  // Cada aplicación valida en su servidor que este dispositivo sea del administrador y aplica sus propias reglas.
  let panelOpenedFromLink = false;
  let panelApps = [], people = new Map(), panelErrors = [];
  const STATE_TEXT = { AUTORIZADO: 'Autorizado', PENDIENTE: 'Pendiente', RECHAZADO: 'Rechazado', SIN: 'Sin acceso' };
  const DEVICE_TEXT = { mobile: 'móvil', tablet: 'tablet', desktop: 'computador' };
  const pstatus = (t, e = false) => { $('panelStatus').textContent = t || ''; $('panelStatus').classList.toggle('error', !!e); };
  async function loadPanel(apps, quiet = false) {
    panelApps = apps;
    if (!quiet) pstatus('Cargando autorizaciones…');
    const lists = await Promise.all(apps.map(app => ask(app, { op: 'admin', accion: 'listar' }).then(d => ({ app, usuarios: d.usuarios }), e => ({ app, error: e.message }))));
    people = new Map(); panelErrors = lists.filter(l => l.error);
    for (const l of lists) for (const u of l.usuarios || []) {
      const key = String(u.email).toLowerCase();
      const p = people.get(key) || { email: key, nombre: '', apps: {} };
      if (!p.nombre && u.nombre) p.nombre = u.nombre;
      p.apps[l.app.id] = u; people.set(key, p);
    }
    const pending = [...people.values()].filter(needsAttention).length;
    $('panelBadge').hidden = !pending; $('panelBadge').textContent = pending;
    if (!$('panel').hidden) renderPanel();
    if (!quiet) pstatus(panelErrors.length ? 'No respondió: ' + panelErrors.map(l => l.app.short).join(', ') + '.' : people.size + ' persona(s) registradas.', !!panelErrors.length);
  }
  const needsAttention = p => Object.values(p.apps).some(u => u.estado === 'PENDIENTE' || (u.pendientes || []).length);
  function action(label, cls, fn, confirmText) {
    const b = el('button', 'act' + (cls ? ' ' + cls : ''), label); b.type = 'button';
    b.onclick = async () => {
      if (confirmText && !confirm(confirmText)) return;
      document.querySelectorAll('#panel .act').forEach(x => { x.disabled = true; });
      pstatus('Guardando…');
      try { await fn(); await loadPanel(panelApps); pstatus('Listo.'); }
      catch (e) { pstatus(e.message, true); renderPanel(); }
    };
    return b;
  }
  async function adminDo(app, accion, extra) { await ask(app, { op: 'admin', accion, ...extra }); }
  function personCard(p) {
    const box = el('div', 'person' + (needsAttention(p) ? ' attention' : ''));
    const head = el('div', 'person-head');
    head.append(el('strong', '', p.nombre || p.email), el('small', '', p.email));
    box.appendChild(head);
    // Quien solo está en apps familiares (p. ej. la familia de Nuestro Bebé) no muestra las apps institucionales.
    const onlyFamily = !panelApps.some(app => !app.family && p.apps[app.id]);
    for (const app of panelApps) {
      const u = p.apps[app.id], estado = u ? u.estado : 'SIN';
      const row = el('div', 'app-row');
      if (onlyFamily && !app.family) continue;
      if (app.family) {
        // Apps familiares: solo aparecen en las personas que ya tienen acceso (se agregan con «Agregar persona»).
        if (!u) continue;
        row.append(el('span', 'app-name', app.short), el('span', 'chip AUTORIZADO', (app.roles || {})[u.rol] || 'Autorizado'));
        if (u.rol === 'padres') row.appendChild(el('span', 'devices', 'Se cambia en Vercel'));
        else row.appendChild(action('Quitar acceso', 'bad', () => adminDo(app, 'eliminar', { email: p.email }),
          '¿Quitar el acceso de ' + (p.nombre || p.email) + ' a ' + app.short + '?'));
        box.appendChild(row);
        continue;
      }
      row.append(el('span', 'app-name', app.short), el('span', 'chip ' + estado, STATE_TEXT[estado] || estado));
      if (u && estado === 'AUTORIZADO') {
        const bound = Object.entries(u.dispositivos || {}).filter(([, v]) => v).map(([k]) => DEVICE_TEXT[k] || k);
        row.appendChild(el('span', 'devices', bound.length ? 'Vinculado: ' + bound.join(', ') : 'Sin dispositivo vinculado'));
      }
      const nombre = p.nombre;
      if (estado !== 'AUTORIZADO') row.appendChild(action('Autorizar', 'ok', () => adminDo(app, 'autorizar', { email: p.email, nombre })));
      if (estado === 'PENDIENTE') row.appendChild(action('Rechazar', 'bad', () => adminDo(app, 'rechazar', { email: p.email })));
      if (estado === 'AUTORIZADO') {
        for (const tipo of u.pendientes || []) {
          row.appendChild(action('Aprobar ' + (DEVICE_TEXT[tipo] || tipo) + ' nuevo', 'ok', () => adminDo(app, 'aprobarDispositivo', { email: p.email, tipo })));
          row.appendChild(action('No aprobar', 'bad', () => adminDo(app, 'rechazarDispositivo', { email: p.email, tipo })));
        }
        if (Object.values(u.dispositivos || {}).some(Boolean))
          row.appendChild(action('Restablecer dispositivos', '', () => adminDo(app, 'restablecer', { email: p.email }),
            'Se desvincularán los dispositivos de ' + (p.nombre || p.email) + ' en ' + app.short + '. Deberá volver a ingresar. ¿Continuar?'));
        row.appendChild(action('Quitar acceso', 'bad', () => adminDo(app, 'rechazar', { email: p.email }),
          '¿Quitar el acceso de ' + (p.nombre || p.email) + ' a ' + app.short + '?'));
      }
      box.appendChild(row);
    }
    const foot = el('div', 'person-foot');
    if (!panelApps.some(app => p.apps[app.id] && p.apps[app.id].rol !== 'padres')) return box;
    foot.appendChild(action('Eliminar de todas', 'bad', async () => {
      for (const app of panelApps) if (p.apps[app.id] && p.apps[app.id].rol !== 'padres') await adminDo(app, 'eliminar', { email: p.email });
    }, '¿Eliminar a ' + (p.nombre || p.email) + ' de todas las aplicaciones? Deberá solicitar acceso de nuevo.'));
    box.appendChild(foot);
    return box;
  }
  function renderPanel() {
    const all = [...people.values()].sort((a, b) => (a.nombre || a.email).localeCompare(b.nombre || b.email, 'es'));
    const pend = all.filter(needsAttention);
    const pbox = $('pending'); pbox.textContent = '';
    if (pend.length) { pbox.appendChild(el('h3', '', 'Solicitudes por revisar (' + pend.length + ')')); pend.forEach(p => pbox.appendChild(personCard(p))); }
    const q = $('search').value.trim().toLowerCase();
    const list = $('people'); list.textContent = '';
    const shown = all.filter(p => !needsAttention(p) && (!q || (p.nombre + ' ' + p.email).toLowerCase().includes(q)));
    shown.forEach(p => list.appendChild(personCard(p)));
    if (!shown.length) list.appendChild(el('p', 'note', q ? 'Nadie coincide con la búsqueda.' : 'No hay más personas registradas.'));
    const fs = $('addApps');
    fs.querySelectorAll('label').forEach(x => x.remove());
    for (const app of panelApps) {
      const l = el('label'), c = el('input'); c.type = 'checkbox'; c.value = app.id; c.checked = !app.family;
      // Al marcar una app familiar se desmarcan las institucionales (un familiar normalmente no las usa).
      if (app.family) c.onchange = () => { if (c.checked) fs.querySelectorAll('input').forEach(x => { if (x !== c && !panelApps.find(a => a.id === x.value).family) x.checked = false; }); };
      l.append(c, document.createTextNode(app.addLabel || app.name)); fs.appendChild(l);
    }
  }
  $('openPanel').onclick = () => {
    $('panel').hidden = false; ['apps', 'login', 'otherApps', 'openPanel', 'status'].forEach(id => { $(id).hidden = true; });
    renderPanel(); loadPanel(panelApps); preparePush(); window.scrollTo(0, 0);
  };
  $('closePanel').onclick = () => { $('panel').hidden = true; $('apps').hidden = false; $('status').hidden = false; refresh(); };
  $('search').oninput = () => renderPanel();
  $('addForm').onsubmit = async e => {
    e.preventDefault();
    const nombre = $('addName').value.trim(), email = $('addEmail').value.trim().toLowerCase();
    const ids = [...$('addApps').querySelectorAll('input:checked')].map(c => c.value);
    if (!ids.length) { pstatus('Elige al menos una aplicación.', true); return; }
    pstatus('Autorizando…');
    const fails = [];
    for (const app of panelApps.filter(a => ids.includes(a.id)))
      try { await adminDo(app, 'autorizar', { email, nombre }); } catch (err) { fails.push(app.short + ': ' + err.message); }
    await loadPanel(panelApps);
    if (fails.length) pstatus(fails.join(' · '), true);
    else { pstatus(nombre + ' quedó autorizado. Puede ingresar en Green Apps con su correo.'); $('addForm').reset(); $('addPerson').open = false; }
  };

  // ---------- Notificaciones del administrador (OneSignal, un solo permiso para las cuatro aplicaciones) ----------
  // El permiso se pide en esta página principal y desde una pulsación real (requisito de iPhone/iPad).
  const ONESIGNAL_APP_ID = '0956c8db-37fb-4a11-98bd-397d121ae8fa';
  let oneSignal = null, pushPromise = null;
  // Las aplicaciones familiares tienen sus propios avisos (no usan OneSignal).
  const pushApps = () => panelApps.filter(app => !app.family);
  const pushStatus = t => { $('pushStatus').textContent = t || ''; };
  function loadPush() {
    if (pushPromise) return pushPromise;
    pushPromise = new Promise((resolve, reject) => {
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(async sdk => {
        try { await sdk.init({ appId: ONESIGNAL_APP_ID, serviceWorkerParam: { scope: '/apps/' }, serviceWorkerPath: '/apps/OneSignalSDKWorker.js' }); oneSignal = sdk; resolve(sdk); }
        catch (e) { reject(e); }
      });
      const sc = document.createElement('script'); sc.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'; sc.defer = true;
      sc.onerror = () => reject(Error('No cargaron las notificaciones. Revisa tu conexión.'));
      document.head.appendChild(sc);
    });
    return pushPromise;
  }
  async function preparePush() {
    const btn = $('pushOn');
    if (ios && !standalone) { pushStatus('En iPhone o iPad, abre Green Apps desde su ícono en la pantalla de inicio para activar notificaciones.'); return; }
    try {
      const sdk = await Promise.race([loadPush(), new Promise((_, rej) => setTimeout(() => rej(Error('Las notificaciones no respondieron. Cierra y vuelve a abrir Green Apps.')), 15000))]);
      if (!sdk.Notifications.isPushSupported()) { pushStatus('Este navegador no admite notificaciones.'); return; }
      const on = sdk.Notifications.permission && sdk.User.PushSubscription.optedIn && sdk.User.PushSubscription.id;
      btn.textContent = on ? 'Volver a registrar este dispositivo' : 'Activar notificaciones';
      btn.disabled = false;
      if (on && !$('pushStatus').textContent) pushStatus('Las notificaciones están activas en este dispositivo.');
    } catch (e) { pushStatus(e.message); }
  }
  async function registerEverywhere(id) {
    const list = $('pushList'); list.textContent = '';
    let ok = 0;
    for (const app of pushApps()) {
      let text;
      try {
        const r = await ask(app, { op: 'admin', accion: 'registrarPush', subscriptionId: id });
        if (r.hecho && r.apiConfigurada) { ok++; text = 'activas'; }
        else if (r.hecho) text = 'registrado, pero falta la clave de OneSignal (guárdala más abajo)';
        else text = 'falta la clave de OneSignal (guárdala más abajo)';
      } catch (e) { text = e.message; }
      list.appendChild(el('li', '', app.short + ': ' + text));
    }
    pushStatus(ok === pushApps().length ? 'Listo: recibirás los avisos de las ' + ok + ' aplicaciones.' : 'Avisos activos en ' + ok + ' de ' + pushApps().length + ' aplicaciones.');
  }
  $('pushOn').onclick = () => {
    if (!oneSignal) return;
    $('pushOn').disabled = true; pushStatus('Solicitando permiso al dispositivo…');
    let req;
    try { req = oneSignal.Notifications.requestPermission(); } catch (e) { pushStatus(e.message); $('pushOn').disabled = false; return; }
    Promise.resolve(req).then(async () => {
      if (!oneSignal.Notifications.permission) throw Error('El dispositivo no concedió el permiso. Revisa Ajustes › Notificaciones.');
      await oneSignal.User.PushSubscription.optIn();
      let id = oneSignal.User.PushSubscription.id;
      for (let i = 0; !id && i < 20; i++) { await new Promise(r => setTimeout(r, 500)); id = oneSignal.User.PushSubscription.id; }
      if (!id) throw Error('No se obtuvo el registro del dispositivo. Reintenta.');
      pushStatus('Registrando este dispositivo en las aplicaciones…');
      await registerEverywhere(id);
    }).catch(e => pushStatus(e.message || 'No fue posible activar las notificaciones.')).finally(() => { $('pushOn').disabled = false; });
  };
  $('pushTest').onclick = async () => {
    pushStatus('Enviando prueba…');
    const out = [];
    for (const app of pushApps()) {
      try { const r = await ask(app, { op: 'admin', accion: 'probarPush' }); out.push(app.short + ': ' + (r.hecho ? 'enviada' : 'no enviada')); }
      catch (e) { out.push(app.short + ': ' + e.message); }
    }
    const list = $('pushList'); list.textContent = '';
    out.forEach(t => list.appendChild(el('li', '', t)));
    pushStatus('Resultado de la prueba:');
  };

  $('pushKeyForm').onsubmit = async e => {
    e.preventDefault();
    const apiKey = $('pushKey').value.trim();
    const btn = e.submitter || $('pushKeyForm').querySelector('button'); btn.disabled = true;
    pushStatus('Guardando la clave…');
    const list = $('pushList'); list.textContent = '';
    let ok = 0;
    for (const app of pushApps()) {
      try { await ask(app, { op: 'admin', accion: 'configurarClavePush', apiKey }); ok++; list.appendChild(el('li', '', app.short + ': clave guardada')); }
      catch (err) { list.appendChild(el('li', '', app.short + ': ' + err.message)); }
    }
    $('pushKey').value = ''; btn.disabled = false;
    pushStatus(ok === pushApps().length ? 'Clave guardada en las ' + ok + ' aplicaciones. Ahora pulsa «Activar notificaciones» y luego «Enviar una prueba».' : 'Clave guardada en ' + ok + ' de ' + pushApps().length + ' aplicaciones.');
  };

  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), v => v.toString(16).padStart(2, '0')).join('');
  }
  let familyVisible = [];
  async function updateFamily() {
    const email = store.get(EMAIL_KEY).trim().toLowerCase();
    let hash = '';
    try { hash = email ? await sha256(email) : ''; } catch (_) {}
    familyVisible = FAMILY_APPS.filter(app => store.get(app.flag) === '1' || (hash && app.emails.includes(hash)));
    familyVisible.forEach(app => store.set(app.flag, '1'));
    renderFamily();
  }
  function renderFamily() {
    const grid = $('apps');
    grid.querySelectorAll('.family-app').forEach(n => n.remove());
    familyVisible.forEach(app => { const c = card(app, 'Familia', false); c.classList.add('family-app'); grid.prepend(c); });
  }

  function renderFree() {
    const list = $('freeList');
    list.textContent = '';
    FREE_APPS.forEach(app => list.appendChild(card(app, 'Libre acceso', false)));
    $('freeApps').hidden = !FREE_APPS.length;
  }

  $('refresh').onclick = () => refresh();
  $('forget').onclick = () => { store.set(EMAIL_KEY, ''); $('email').value = ''; showLogin = true; $('login').hidden = false; $('email').focus(); };
  $('email').value = store.get(EMAIL_KEY);
  $('installHint').hidden = !(ios && !standalone);
  try { sessionStorage.removeItem('greenapps.via'); } catch (_) {}
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  renderFree();
  updateFamily();
  refresh();
})();

/* Sin rebote (Green Apps): la pantalla no se corre ni deja un espacio vacío al deslizar más allá del borde. */
(function () {
  if (typeof window === 'undefined' || window.__sinRebote) return;
  window.__sinRebote = true;
  var root = document.documentElement;
  function css() {
    try {
      root.style.overscrollBehavior = 'none';
      if (document.body) document.body.style.overscrollBehavior = 'none';
    } catch (e) {}
  }
  css();
  document.addEventListener('DOMContentLoaded', css);
  var lastX = 0, lastY = 0;
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length === 1) { lastX = e.touches[0].clientX; lastY = e.touches[0].clientY; }
  }, { passive: true });
  function canScroll(el, dy) {
    return dy > 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  }
  function scrollable(el) {
    if (el === document.body) return false;
    var oy = getComputedStyle(el).overflowY;
    return (oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 1;
  }
  function docScrollable() {
    var se = document.scrollingElement || root;
    if (getComputedStyle(root).overflowY === 'hidden' || (document.body && getComputedStyle(document.body).overflowY === 'hidden')) return false;
    return se.scrollHeight > se.clientHeight + 1;
  }
  document.addEventListener('touchmove', function (e) {
    if (!e.cancelable || e.touches.length !== 1) return;
    var t = e.touches[0], dx = t.clientX - lastX, dy = t.clientY - lastY;
    lastX = t.clientX; lastY = t.clientY;
    if (dy === 0 || Math.abs(dx) > Math.abs(dy)) return;      // deslizamiento horizontal: se respeta
    var target = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
    if (target && target.closest && target.closest('input[type=range],textarea,select,canvas,[data-permitir-rebote]')) return;
    for (var el = target; el && el.nodeType === 1; el = el.parentElement) {
      if (el === root) break;
      if (scrollable(el) && canScroll(el, dy)) return;          // algo puede seguir desplazándose: normal
    }
    if (docScrollable() && canScroll(document.scrollingElement || root, dy)) return;
    e.preventDefault();                                          // en el borde: sin rebote
  }, { passive: false });
})();
