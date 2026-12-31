/* Metas de marcar: um deslize conta como um dia, não apaga o caminho. */
(() => {
  const FE = window.FE, C = FE.calc, S = FE.store, U = FE.ui, { icon, fmt, esc, act } = U;
  const logs = (id) => S.all('habitlog').filter((l) => l.habit === id), key = (id, d) => `hl-${id}-${d}`, log = (id, d) => S.get(key(id, d));
  const kind = (h) => { const n = h.name.toLowerCase(); return /a[cç][uú]car|doce/.test(n) ? 'acucar' : /refri|coca|guaran/.test(n) ? 'refri' : null; };
  const mark = (id, date, ok, why) => { if (ok == null) S.remove(key(id, date)); else S.put({ id: key(id, date), type: 'habitlog', habit: id, date, ok, ...(why ? { why } : {}) }); };
  const WHY = { festa: 'Festa ou evento', vontade: 'Vontade', estresse: 'Estresse', opcao: 'Falta de opção' };

  /* ontem sem marcação não quebra a sequência: o app pergunta antes */
  const view = (h) => { const t = C.today(), y = C.addDays(t, -1), lg = logs(h.id), st = C.habitStats(lg, t), a = C.addDays(t, -29), w = lg.filter((l) => l.date >= a && l.date <= t), td = log(h.id, t), yd = log(h.id, y), ask = !yd && lg.some((l) => l.date < y);
    let cur = st.current; if (ask && (!td || td.ok) && (log(h.id, C.addDays(t, -2)) || {}).ok) cur = (td ? 1 : 0) + C.habitStats(lg.filter((l) => l.date < y), C.addDays(y, -1)).current; const best = Math.max(st.best, cur), ok = w.filter((l) => l.ok).length;
    const txt = !w.length ? (st.best ? `Recorde: ${fmt.pl(st.best, 'dia', 'dias')}` : 'Marque o primeiro dia') : cur ? `${fmt.pl(cur, 'dia seguido', 'dias seguidos')}${h.target ? ` de ${h.target}` : best > cur ? `. Recorde: ${best}` : cur > 1 ? ', seu recorde' : ''}` : td && !td.ok ? `${best ? `Recorde: ${best}. ` : ''}Nova sequência amanhã` : `${best ? `Recorde: ${best}. ` : ''}Nova sequência hoje`;
    return { cur, best, ok, n: w.length, txt, ask, td: td ? td.ok : null }; };
  const btns = (h, d, td, what) => `<div class="yn"><button data-a="hMark" data-v="${esc(h.id)}|${d}|1" class="y" aria-pressed="${td === true}" aria-label="${esc(h.name)}: consegui ${what}">${icon('check', 22)}</button><button data-a="hMark" data-v="${esc(h.id)}|${d}|0" class="n" aria-pressed="${td === false}" aria-label="${esc(h.name)}: ${what} não">${icon('x', 20)}</button></div>`;
  const yday = (h, v) => (v.ask ? `<div class="yd"><span>E ontem?</span>${btns(h, C.addDays(C.today(), -1), null, 'ontem')}</div>` : '');
  const cards = () => S.habits().map((h, i, l) => { const v = view(h); return `<div class="k green${i === l.length - 1 && l.length % 2 ? ' wide' : ''}"><button class="hn" data-a="habit" data-v="${esc(h.id)}"><small>${U.habitIcon(h.name, 28)}${esc(h.name)}</small><b>${v.ok}<i>${v.n ? `de ${fmt.pl(v.n, 'dia', 'dias')}` : 'dias'}</i></b><p>${esc(v.txt)}</p></button>${yday(h, v)}${v.ask ? `<div class="yd"><span>Hoje</span>${btns(h, C.today(), v.td, 'hoje')}</div>` : btns(h, C.today(), v.td, 'hoje')}</div>`; }).join('');

  const today = (id) => S.habits().find((h) => h.id === id);
  act.hMark = (v) => { const [id, d, ok] = v.split('|'), c = log(id, d), n = ok === '1', h = today(id); if (c && c.ok === n) return mark(id, d, null); mark(id, d, n); if (!n) return slip(h, d);
    const x = view(h); if ((h.target && x.cur === h.target) || [7, 14, 30, 60, 100, 200, 365].includes(x.cur)) FE.fx.celebrate(); if (h.target && x.cur === h.target) U.toast(`Meta de ${h.target} dias seguidos atingida`); else if (x.cur > 1 && x.cur === x.best) U.toast(`${x.cur} dias seguidos, seu melhor resultado`); };

  /* depois do deslize: sem bronca, tudo opcional */
  const slip = (h, d) => { const v = view(h), sg = kind(h) === 'refri' ? S.habits().find((x) => kind(x) === 'acucar') : null, sl = sg && log(sg.id, d), cur = (log(h.id, d) || {}).why;
    U.sheet('Registrado', `<p class="lead">${v.ok ? `Foram ${v.ok} de ${fmt.pl(v.n, 'dia', 'dias')} nos últimos 30. Um dia não apaga os outros.` : 'Começar já conta. Amanhã é uma nova chance.'}</p>
      ${sg && !(sl && !sl.ok) ? `<div class="nxs"><p>O refrigerante tinha açúcar?</p><div class="fa"><button class="btn sm sec" data-a="closeSheet">Era zero</button><button class="btn sm" data-a="hSugar" data-v="${esc(h.id)}|${esc(sg.id)}|${d}">Tinha, marcar também</button></div></div>` : ''}
      <p class="lb">O que pesou? <span class="mut">Opcional</span></p><div class="chips whys">${Object.entries(WHY).map(([k, t]) => `<button type="button" data-a="hWhy" data-v="${esc(h.id)}|${d}|${k}" aria-pressed="${cur === k}">${t}</button>`).join('')}</div><button class="btn wide" data-a="closeSheet">Pronto</button>`); };
  act.hWhy = (v) => { const [id, d, k] = v.split('|'), c = log(id, d); if (!c) return; mark(id, d, false, c.why === k ? null : k); document.querySelectorAll('.whys button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v && c.why !== k)); };
  act.hSugar = (v) => { const [id, sg, d] = v.split('|'); mark(sg, d, false, (log(id, d) || {}).why); slip(today(id), d); U.toast('Marcado nos dois'); };

  /* padrão dos deslizes: só com pelo menos 4 registrados */
  const pattern = (id) => { const no = logs(id).filter((l) => !l.ok); if (no.length < 4) return ''; const top = (f) => { const m = {}; no.forEach((l) => { const k = f(l); if (k != null) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]; }, D = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], dy = top((l) => C.parse(l.date).getDay()), wy = top((l) => l.why || null), o = []; if (dy && dy[1] >= 2 && dy[1] / no.length >= 0.35) o.push(`Acontece mais: ${D[dy[0]]} (${dy[1]} de ${no.length}).`); if (wy && wy[1] >= 2) o.push(`Motivo mais comum: ${WHY[wy[0]].toLowerCase()}.`); return o.length ? `<div class="nxs"><small>Seu padrão</small><p>${o.join(' ')}</p></div>` : ''; };

  /* refeição com refrigerante ou doce: sugere, quem confirma é a pessoa */
  const SODA = /refrigerante|\brefri\b|\bcoca\b|coca-cola|guarana/, NOTSODA = /acai|xarope|\bpo\b/, ZERO = /zero|diet|light|sem acucar/, SWEET = /doce de|brigadeiro|brownie|\bbolo\b|pudim|sorvete|chocolate|achocolatado|recheado|pacoca|condensado|pao de mel|acucar|\bmel\b/, NOSUGAR = /amargo|barra de proteina|batata/;
  const found = (items) => { const l = items.map((i) => ({ t: i.name, n: FE.food.norm(i.name) })), soda = (x) => SODA.test(x.n) && !NOTSODA.test(x.n); return { refri: l.filter(soda).map((x) => x.t), acucar: l.filter((x) => !ZERO.test(x.n) && (soda(x) || (SWEET.test(x.n) && !NOSUGAR.test(x.n)))).map((x) => x.t) }; };
  const askMeal = (m, inline) => { if (!m || m.date > C.today()) return; const f = found(m.items), hs = S.habits().filter((h) => kind(h) && f[kind(h)].length && !((log(h.id, m.date) || { ok: true }).ok === false)); if (!hs.length) return; const names = [...new Set(hs.flatMap((h) => f[kind(h)]))], txt = `Você registrou ${esc(names.join(', ').toLowerCase())}. Quer marcar ${fmt.day(m.date).toLowerCase()} como não cumprido em ${esc(hs.map((h) => `"${h.name}"`).join(' e '))}?`, b = `<div class="fa"><button class="btn ghost" data-a="hSkip">Não marcar</button><button class="btn" data-a="hMeal" data-v="${hs.map((h) => esc(h.id)).join(',')}|${m.date}">Marcar</button></div>`;
    if (inline) { const sb = document.querySelector('#sheet .sb'); if (sb) sb.insertAdjacentHTML('afterbegin', `<div class="nxs hq"><p>${txt}</p>${b}</div>`); } else setTimeout(() => { if (S.get(m.id)) U.sheet('Marcar nas suas metas?', `<p class="lead">${txt}</p>${b}`); }, 350); };
  const endAsk = (el) => { const q = el && el.closest('.hq'); if (q) q.remove(); else U.closeSheet(); };
  act.hSkip = (_, el) => endAsk(el);
  act.hMeal = (v, el) => { const [ids, d] = v.split('|'), l = ids.split(','), old = l.map((id) => [id, log(id, d)]); l.forEach((id) => mark(id, d, false)); endAsk(el); U.toast('Marcado', () => old.forEach(([id, o]) => (o ? mark(id, d, o.ok, o.why) : mark(id, d, null)))); };
  FE.hab = { view, cards, btns, yday, pattern, askMeal, found };
})();
