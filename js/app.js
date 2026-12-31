/* Navegação, tema e ciclo de vida. */
(() => {
  const FE = window.FE, C = FE.calc, S = FE.store, U = FE.ui, { icon, act } = U, main = document.getElementById('app');
  const TABS = [['dashboard', 'home', 'Dashboard'], ['treinos', 'gym', 'Treinos'], ['alimentacao', 'food', 'Alimentação'], ['saude', 'heart', 'Saúde'], ['evolucao', 'chart', 'Evolução']];
  FE.route = { tab: 'dashboard', sub: '' };
  let dirty = false, prev = [], lastHash = null, after = null, today = C.today();
  const read = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'dashboard', [tab, ...r] = h.split('-'); return FE.views[tab] ? { tab, sub: r.join('-'), hash: h } : { tab: 'dashboard', sub: '', hash: 'dashboard' }; };
  FE.theme = () => { const t = S.ready() ? S.settings().theme : (() => { try { return localStorage.getItem('fe-theme') || 'dark'; } catch (e) { return 'dark'; } })(), host = document.documentElement.dataset.theme, sys = host || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'), v = t === 'auto' ? sys : t; document.documentElement.dataset.fe = v; try { localStorage.setItem('fe-theme', t); } catch (e) { /* opcional */ } };
  FE.loadPhotos = (root) => root.querySelectorAll('img[data-photo]').forEach(async (im) => { im.onerror = () => im.remove(); try { const u = await S.photos.url(im.dataset.photo); if (u) im.src = u; else im.remove(); } catch (e) { im.remove(); } });
  const nav = () => { const t = { sessao: 'treinos', editar: 'treinos' }[FE.route.tab] || FE.route.tab; document.getElementById('nav').innerHTML = TABS.map(([k, i, l]) => `<a href="#${k}"${k === t ? ' aria-current="page"' : ''}>${icon(i, 24)}<span>${l}</span></a>`).join(''); };
  FE.render = () => {
    if (FE.nuvem.out) return FE.nuvem.screen();
    dirty = false; const st = S.status.state;
    if (!S.ready()) { main.innerHTML = st === 'loading' ? '<div class="boot"><b>FE</b><p>Carregando seus dados</p></div>' : `<div class="boot"><b>FE</b><p>${U.esc(S.status.message)}</p>${st === 'dead' ? '<button class="btn" onclick="location.reload()">Tentar de novo</button>' : ''}</div>`; document.body.classList.add('wait'); return; }
    document.body.classList.remove('wait'); FE.route = read(); document.body.dataset.tab = FE.route.tab; FE.charts.reset();
    const ae = document.activeElement, key = ae && main.contains(ae) ? (ae.id ? '#' + CSS.escape(ae.id) : ae.dataset && ae.dataset.a ? `[data-a="${ae.dataset.a}"][data-v="${CSS.escape(ae.dataset.v || '')}"]` : null) : null, subX = (main.querySelector('.sub') || {}).scrollLeft;
    main.innerHTML = FE.views[FE.route.tab](FE.route.sub); nav(); FE.charts.mount(main); FE.wk.paintRest(); FE.wk.awake(); FE.loadPhotos(main); const d = document.getElementById('sheet'); if (d.open) FE.charts.mount(d);
    if (key) { const el = main.querySelector(key); if (el) el.focus({ preventScroll: true }); }
    const cur = main.querySelector('.sub [aria-current]'); if (cur) { if (subX) cur.parentElement.scrollLeft = subX; const p = cur.parentElement; if (cur.offsetLeft + cur.offsetWidth > p.scrollLeft + p.clientWidth || cur.offsetLeft < p.scrollLeft) p.scrollLeft = cur.offsetLeft - 16; }
  };
  let et; const enter = () => { FE.entering = true; document.body.classList.add('enter'); FE.render(); FE.entering = false; FE.fx.count(main); clearTimeout(et); et = setTimeout(() => document.body.classList.remove('enter'), 700); };
  const onHash = () => { const h = read().hash; if (h === lastHash) return FE.render(); if (lastHash) prev.push(lastHash); if (prev.length > 30) prev.shift(); lastHash = h; U.closeSheet(); enter(); window.scrollTo(0, 0); if (after) { const f = after; after = null; f(); } };
  FE.go = (h, then) => { after = then || null; if (read().hash === h && lastHash === h) { FE.render(); window.scrollTo(0, 0); if (after) { after = null; then(); } } else { location.hash = h; } };
  FE.back = () => { const p = prev.pop(); const to = p && p !== 'sessao' && p !== 'editar' && p !== lastHash ? p : FE.route.tab === 'sessao' ? 'treinos' : 'dashboard'; lastHash = null; location.hash = to; };
  act.go = (h) => FE.go(h); act.goBack = () => FE.back();
  window.addEventListener('hashchange', onHash);
  const typing = () => { const e = document.activeElement; return e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(radio|checkbox|date|file)$/.test(e.type) && main.contains(e); };
  const sync = () => { const el = document.getElementById('sync'), s = S.status.state; el.hidden = !S.ready() || s !== 'error'; el.textContent = S.status.message; };
  S.on((why) => { if (why === 'status') { sync(); if (!S.ready()) FE.render(); return; } if (why === 'ready') { FE.theme(); lastHash = read().hash; return enter(); } if (!S.ready()) return; if (why === 'remote') { FE.theme(); if (typing()) { dirty = true; return; } } if (FE.route.tab === 'ajustes' && typing()) { dirty = true; return; } FE.render(); });
  document.addEventListener('focusout', () => setTimeout(() => { if (dirty && !typing()) FE.render(); }, 150));
  document.getElementById('sheet').addEventListener('close', U.takeOnClose);
  document.getElementById('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') U.closeSheet(); });
  const newDay = () => { if (C.today() !== today) { today = C.today(); FE.health.setDay(null); FE.meals.setDay(null); if (S.ready()) { if (typing()) dirty = true; else FE.render(); } } };
  setInterval(newDay, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); else if (S.ready()) S.flush(); });
  new MutationObserver(FE.theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: light)').addEventListener('change', FE.theme);
  FE.theme(); FE.nuvem.boot();
})();
