/* Treinos: planos, execução, cronômetro, histórico de cargas e editor. */
(() => {
  const FE = window.FE, C = FE.calc, S = FE.store, U = FE.ui, { icon, fmt, esc, nf, act, forms, inputs, card } = U;
  const V = (FE.views = FE.views || {});
  const slug = (s) => FE.food.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || S.uid();
  const done = () => S.all('workout').filter((w) => w.status === 'done' && w.entries.some((e) => e.status !== 'skipped' && e.sets.some((x) => x.done)));
  const active = () => S.all('workout').find((w) => w.status === 'active') || null;
  const planById = (id) => S.plans().find((p) => p.id === id);
  const lastOf = (planId) => done().filter((w) => w.planId === planId).pop();
  const key = (w) => w.date + (w.time || '') + String(w.createdAt).padStart(15, '0');
  const history = (exId, before) => done().filter((w) => !before || key(w) < key(before)).flatMap((w) => w.entries.filter((e) => e.exId === exId && e.status !== 'skipped' && C.topSet(e)).map((e) => ({ w, e, date: w.date })));
  const lastEntry = (exId, before) => history(exId, before).pop() || null;
  const catalog = () => { const m = new Map(); S.all('workout').forEach((w) => w.entries.forEach((e) => m.set(e.exId, e.name))); S.plans().forEach((p) => p.blocks.forEach((b) => b.exercises.forEach((e) => m.set(e.exId, e.name + (b.exercises.length > 1 ? ' (bi-set)' : ''))))); return [...m].map(([exId, name]) => ({ exId, name })).sort((a, b) => a.name.localeCompare(b.name, 'pt')); };
  const restTxt = (r) => (r ? (r[0] === r[1] ? `${r[0] < 60 ? r[0] + ' s' : fmt.sec(r[0]) + ' min'}` : `${fmt.sec(r[0])} a ${fmt.sec(r[1])} min`) : 'não informado');
  const setsTxt = (sets) => { const g = []; sets.forEach((s) => { const k = s.max ? 'máx.' : s.lo === s.hi ? String(s.lo) : `${s.lo} a ${s.hi}`; const l = g[g.length - 1]; if (l && l.k === k && l.t === s.tech) l.n++; else g.push({ k, n: 1, t: s.tech }); }); return g.map((x) => `${x.n}× ${x.k}${x.t ? ` + ${x.t.toLowerCase()}` : ''}`).join(' · '); };
  const brief = (b) => `${fmt.pl(b.sets.length, 'série', 'séries')}${b.exercises.length > 1 ? ', bi-set' : ''}`;
  const STATUS = { up: ['up', 'green', 'Evolução'], down: ['down', 'amber', 'Abaixo da última'], same: ['same', 'ink2', 'Igual à última'], mixed: ['swap', 'amber', 'Mudou carga e repetições'], mode: ['swap', 'ink2', 'Forma de registro mudou'], first: ['star', 'blue', 'Primeiro registro'], none: ['same', 'ink2', 'Sem dados'] };
  const badge = (st) => { const [i, c, t] = STATUS[st]; return `<span class="bdg" style="--c:var(--${c})">${icon(i, 15)}${t}</span>`; };
  const sets = (w) => { const e = w.entries.filter((x) => x.status !== 'skipped'); return { done: C.sum(e.map((x) => x.sets.filter((s) => s.done).length)), total: C.sum(w.entries.map((x) => x.sets.length)) }; };
  const pct = (w) => { const s = sets(w); return s.total ? Math.round((s.done / s.total) * 100) : 0; };
  const wVolume = (w) => C.sum(w.entries.filter((e) => e.status !== 'skipped').map(C.volume));
  const compareEntry = (w, e) => { const p = lastEntry(e.exId, w); return { p, r: C.compare(p && p.e, e) }; };
  FE.wk = { done, active, planById, lastOf, history, lastEntry, catalog, sets, pct, wVolume, compareEntry, badge, STATUS };

  /* ---------- aba Treinos ---------- */
  let feitos = 12; act.moreW = () => { feitos += 20; FE.render(); };
  const weekStrip = () => {
    const t = C.today(), w0 = C.weekStart(t);
    return `<div class="week">${C.range(w0, C.addDays(w0, 6)).map((d) => { const ws = done().filter((w) => w.date === d), pd = S.get('pd-' + d), pl = pd && planById(pd.planId); const l = ws.length ? ws.map((w) => w.letter).join('') : pl ? pl.letter : ''; return `<button data-a="planDay" data-v="${d}" class="${ws.length ? 'done' : pl ? 'plan' : ''}${d === t ? ' now' : ''}" aria-label="${fmt.full(d)}${ws.length ? ', treino feito' : pl ? ', planejado ' + esc(pl.name) : ''}"><small>${U.WD[C.parse(d).getDay()]}</small><b>${esc(l) || '<i></i>'}</b></button>`; }).join('')}</div>`;
  };
  const planTiles = () => `<div class="tiles">${S.plans().map((p) => { const l = lastOf(p.id); return `<button data-a="openPlan" data-v="${esc(p.id)}"><b>${esc(p.letter)}</b><span>${l ? fmt.ago(l.date) : 'nunca feito'}</span></button>`; }).join('')}</div>`;
  FE.wk.weekStrip = weekStrip; FE.wk.planTiles = planTiles;

  V.treinos = (sub) => {
    const nav = U.subnav([['treinos', 'Meus treinos'], ['treinos-exercicios', 'Exercícios'], ['treinos-feitos', 'Realizados']], 'treinos' + (sub ? '-' + sub : ''));
    if (sub === 'exercicios') {
      const list = catalog().map((x) => ({ ...x, h: history(x.exId) })).sort((a, b) => (b.h.length > 0) - (a.h.length > 0));
      return nav + `<h1>Exercícios</h1><ul class="list">${list.map((x) => { const l = x.h[x.h.length - 1]; return U.row('gym', 'red', x.name, l ? `${fmt.pl(x.h.length, 'registro', 'registros')}, último ${fmt.ago(l.date)}` : 'Sem registros', l ? fmt.set(C.topSet(l.e)) : '', 'exercise', x.exId); }).join('')}</ul>`;
    }
    if (sub === 'feitos') {
      const l = done().slice().reverse();
      return nav + `<h1>Treinos realizados</h1>${l.length ? `<div class="wcs">${l.slice(0, feitos).map(FE.summary.workoutCard).join('')}</div>${l.length > feitos ? '<button class="btn ghost wide" data-a="moreW">Mostrar mais</button>' : ''}` : U.empty('Nenhum treino concluído ainda.')}`;
    }
    const a = active();
    return nav + `<h1>Qual treino hoje?</h1>${a ? resume(a) : ''}
      <div class="plans">${S.plans().map((p) => { const l = lastOf(p.id); return `<button data-a="openPlan" data-v="${esc(p.id)}"><b>${esc(p.letter)}</b>${FE.muscles.single(FE.muscles.planLoad(p), 'pf')}<span><strong>${esc(FE.muscles.title(FE.muscles.planLoad(p), p.name))}</strong><small>${esc(p.name)}, ${l ? 'último ' + fmt.ago(l.date) : 'nunca feito'}</small><small>${fmt.pl(p.blocks.reduce((n, b) => n + b.exercises.length, 0), 'exercício', 'exercícios')}, ${C.sum(p.blocks.map((b) => b.sets.length))} séries</small></span></button>`; }).join('')}</div>
      <button class="btn ghost wide" data-a="newPlan">${icon('plus', 20)} Criar treino</button>
      <button class="btn ghost wide" data-a="pdfIn">${icon('up', 20)} Cadastrar por PDF ou foto</button>
      ${card('Semana', `<p class="mut">Toque em um dia para planejar. Você pode repetir o mesmo treino.</p>${weekStrip()}`)}`;
  };
  const resume = (a) => `<div class="bw rs"><button class="resume" data-a="go" data-v="sessao">${icon('clock')}<span><b>${esc(a.name)} em andamento</b><small>${sets(a).done} de ${sets(a).total} séries feitas</small></span>Continuar</button>${U.bin(a.id, a.name + ' em andamento')}</div>`;
  FE.wk.resume = resume; setTimeout(() => Object.assign(FE.wk, { setsTxt, restTxt, resolveEx }));
  FE.wk.drop = (id) => { if (wk && wk.id === id) { stopRest(); sid = wk = null; } };

  act.planDay = (d) => {
    const pd = S.get('pd-' + d), ws = done().filter((w) => w.date === d), past = d < C.today();
    U.sheet(fmt.day(d), `${ws.length ? `<ul class="list">${ws.map((w) => U.row('gym', 'red', w.name, 'Realizado', pct(w) + '%', 'openWorkout', w.id)).join('')}</ul>` : ''}
      ${past ? `<p class="mut">Esqueceu de anotar? Escolha o treino que você fez neste dia.</p>` : `<p class="mut">Escolha o treino planejado para este dia.</p>`}
      <div class="tiles dark">${S.plans().map((p) => `<button data-a="${past ? 'logPast' : 'setDay'}" data-v="${d}|${esc(p.id)}" class="${!past && pd && pd.planId === p.id ? 'on' : ''}"><b>${esc(p.letter)}</b><span>${esc(p.name)}</span></button>`).join('')}</div>${pd && !past ? `<button class="btn ghost wide" data-a="setDay" data-v="${d}|">Remover planejamento</button>` : ''}`);
  };
  act.setDay = (v) => { const [d, planId] = v.split('|'); if (planId) S.put({ id: 'pd-' + d, type: 'planday', date: d, planId }); else S.remove('pd-' + d); U.closeSheet(); };
  act.logPast = (v) => { const [d, id] = v.split('|'); U.closeSheet(); start(id, d); };

  /* tempo do treino: média dos seus últimos registros ou, sem eles, séries mais descanso */
  const minutes = (p) => { const t = done().filter((w) => w.planId === p.id).slice(-5).map((w) => (C.isNum(w.durMin) ? w.durMin : w.startedAt && w.endedAt ? (w.endedAt - w.startedAt) / 6e4 : null)).filter((x) => x > 10 && x < 240); if (t.length) return { m: Math.round(C.sum(t) / t.length), own: true };
    const s = C.sum(p.blocks.map((b) => C.sum(b.sets.map((x) => { const r = x.rest || b.rest; return 45 * b.exercises.length + (r ? (r[0] + r[1]) / 2 : 60); })) + 60)); return { m: Math.max(5, Math.round(s / 300) * 5), own: false }; };
  /* seta ao lado da última carga: compara os dois últimos registros do exercício */
  const trend = (h) => { if (h.length < 2) return ''; const st = C.compare(h[h.length - 2].e, h[h.length - 1].e).status, t = { up: ['up', 'Subiu'], same: ['same', 'Manteve'], down: ['down', 'Baixou'] }[st]; return t ? `<i class="tr ${st}" role="img" aria-label="${t[1]} desde a vez anterior">${icon(t[0], 17)}</i>` : ''; };
  /* detalhes do exercício sem precisar iniciar o treino */
  const detail = (b, n) => { const own = b.sets.some((x) => x.rest), tc = b.sets.map((x, k) => (x.tech ? `${k + 1}ª série: ${x.tech}` : '')).filter(Boolean); return `<div class="xd" id="xd${n}" hidden><ol class="xs">${b.sets.map((x, k) => `<li><b>${k + 1}ª</b><span>${x.max ? 'máximo' : x.lo === x.hi ? x.lo : `${x.lo} a ${x.hi}`}</span>${own ? `<small>${x.rest ? restTxt(x.rest) : '–'}</small>` : ''}</li>`).join('')}</ol>
    <p><b>Descanso</b> ${own && !b.rest ? 'o tempo aparece em cada série' : esc(restTxt(b.rest))}</p>${b.technique ? `<p><b>Orientação</b> ${esc(b.technique)}</p>` : ''}${tc.length ? `<p><b>Técnica</b> ${esc(tc.join('. '))}</p>` : ''}
    ${b.exercises.map((e) => FE.demo.html(e, b.exercises.length > 1)).join('')}<div class="xh">${b.exercises.map((e) => `<button type="button" class="lk" data-a="exercise" data-v="${esc(e.exId)}">Histórico${b.exercises.length > 1 ? ` de ${esc(e.name)}` : ' e músculos'}</button>`).join('')}</div></div>`; };
  const setOpen = (li, on) => { setTimeout(FE.demo.scan); li.classList.toggle('op', on); li.querySelector('.xd').hidden = !on; li.querySelectorAll('[aria-expanded]').forEach((x) => x.setAttribute('aria-expanded', on)); };
  const syncAll = () => { const l = [...document.querySelectorAll('.exs>li')], b = document.querySelector('[data-a=exAll]'), all = l.every((x) => x.classList.contains('op')); b.textContent = all ? 'Fechar todos' : 'Abrir todos'; b.setAttribute('aria-pressed', all); };
  act.exOpen = (_, el) => { const li = el.closest('li'); setOpen(li, !li.classList.contains('op')); syncAll(); };
  act.exAll = (_, el) => { const on = el.getAttribute('aria-pressed') !== 'true'; document.querySelectorAll('.exs>li').forEach((l) => setOpen(l, on)); syncAll(); };
  act.openPlan = (id) => {
    const p = planById(id); if (!p) return; const l = lastOf(id), t = minutes(p), ld = FE.muscles.planLoad(p), mu = Object.entries(ld).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => FE.muscles.NAMES[k]);
    U.sheet(p.name, `<dl class="psum"><div><dt>Músculos</dt><dd>${mu.join(', ') || '–'}</dd></div><div><dt>${t.own ? 'Tempo médio' : 'Tempo estimado'}</dt><dd>${fmt.dur(t.m)}</dd></div><div><dt>Última vez</dt><dd>${l ? fmt.ago(l.date) : 'nunca feito'}</dd></div></dl>
      <button class="btn wide" data-a="startPlan" data-v="${esc(id)}">Iniciar treino</button>
      <div class="xall"><span>${fmt.pl(C.sum(p.blocks.map((b) => b.exercises.length)), 'exercício', 'exercícios')}. Toque para ver os detalhes.</span><button type="button" class="lk" data-a="exAll" aria-pressed="false">Abrir todos</button></div>
      <ol class="exs">${p.blocks.map((b, n) => `<li class="${b.exercises.length > 1 ? 'duo' : ''}">${b.exercises.map((e) => { const h = history(e.exId), x = h[h.length - 1]; return `<button type="button" data-a="exOpen" data-v="${n}" aria-expanded="false" aria-controls="xd${n}">${FE.xico.tile(e)}<span class="et"><b>${esc(e.name)}</b>${b.exercises.length > 1 ? '' : `<small>${brief(b)}</small>`}</span>${x ? `<em>${fmt.set(C.topSet(x.e))}${trend(h)}</em>` : ''}<i class="chv">${icon('next', 18)}</i></button>`; }).join('')}${b.exercises.length > 1 ? `<small>${brief(b)}</small>` : ''}${detail(b, n)}</li>`).join('')}</ol>
      <p class="mut">As demonstrações são orientações gerais. Se sentir dor ou tiver dúvida na execução, peça ajuda a um professor.</p>
      <div class="fa"><button class="btn ghost" data-a="editPlan" data-v="${esc(id)}">${icon('edit', 18)} Editar</button><button class="btn ghost" data-a="pastDate" data-v="${esc(id)}">Outra data</button></div>`);
  };
  act.pastDate = (id) => U.formSheet('Registrar em outra data', 'pastDate', `<input type="hidden" name="plan" value="${esc(id)}">` + U.field('date', 'Data do treino', { type: 'date', value: C.addDays(C.today(), -1), attrs: `max="${C.today()}"` }), { submit: 'Abrir treino' });
  forms.pastDate = (v) => { U.needDate(v.date); U.closeSheet(); start(v.plan, v.date); };
  act.startPlan = (id) => {
    const a = active(); U.closeSheet();
    if (a) return U.confirmSheet('Já existe um treino em andamento', `${a.name} ainda está aberto. Conclua ou descarte esse treino antes de iniciar outro.`, 'Abrir treino atual', () => FE.go('sessao'));
    start(id);
  };

  /* ---------- execução ---------- */
  let sid = null, open = 0, sel = null, peek = false, oriOpen = true, wk = null; // wk: cópia de trabalho do treino aberto
  const mkEntry = (exId, name, b, before) => {
    const l = lastEntry(exId, before), ls = l ? C.doneSets(l.e) : [];
    return { exId, name, block: b.id, technique: b.technique || '', rest: b.rest || null, loadMode: l ? l.e.loadMode || 'total' : 'total', status: 'open', note: '', sets: b.sets.map((s, i) => ({ ...s, w: ls[i] ? ls[i].w : null, r: ls[i] ? ls[i].r : null, done: false, techDone: false })) };
  };
  const start = (planId, date) => {
    const p = planById(planId); if (!p) return; const past = date && date !== C.today(), at = { date: date || C.today(), time: past ? '12:00' : U.nowTime(), createdAt: Date.now() };
    const w = S.put({ type: 'workout', ...at, planId, name: p.name, letter: p.letter, status: past ? 'done' : 'active', manual: !!past, startedAt: past ? null : Date.now(), endedAt: null, note: '', entries: p.blocks.flatMap((b) => b.exercises.map((e) => mkEntry(e.exId, e.name, b, { ...at }))) });
    openSession(w.id);
  };
  const openSession = (id) => { sid = id; wk = null; open = 0; sel = null; FE.go('sessao'); };
  act.openWorkout = (id) => { U.closeSheet(); openSession(id); };
  const cur = () => {
    let r = sid ? S.get(sid) : null; if (!r) { r = active(); sid = r ? r.id : null; }
    if (!r) return (wk = null);
    if (!wk || wk.id !== r.id || r.updatedAt > wk.updatedAt) { wk = JSON.parse(JSON.stringify(r)); sel = null; const g = groups(wk); open = Math.max(0, g.findIndex((x) => !blockDone(x))); if (wk.status === 'done' && open < 0) open = 0; }
    return wk;
  };
  const save = (silent = true) => { const r = S.put(wk, silent); wk.updatedAt = r.updatedAt; };
  const groups = (w) => { const g = []; w.entries.forEach((e, i) => { const l = g[g.length - 1]; if (l && l.block === e.block) l.idx.push(i); else g.push({ block: e.block, idx: [i] }); }); g.forEach((x) => (x.es = x.idx.map((i) => w.entries[i]))); return g; };
  const blockDone = (g) => g.es.every((e) => e.status === 'skipped' || e.sets.every((s) => s.done));

  /* passo do botão de mais e menos, por exercício */
  const STEPS = [1, 2, 2.5, 5, 10];
  const stepOf = (e) => (S.settings().steps || {})[e.exId] || (/halter|serrote|eleva[cç][aã]o lateral$/i.test(e.name) ? 2 : 5);
  const liveIdx = (g) => g.es.map((e, j) => j).filter((j) => g.es[j].status !== 'skipped');
  const nextStep = (g) => { const l = liveIdx(g); for (let i = 0; i < g.es[0].sets.length; i++) for (const j of l) if (!g.es[j].sets[i].done) return { j, i }; return null; };
  const pick = (g) => { const l = liveIdx(g); if (!l.length) return null; if (sel && sel.g === open && l.includes(sel.j) && g.es[sel.j].sets[sel.i]) return sel; const n = nextStep(g); return n || { j: l[0], i: 0, over: true }; };
  /* orientação de carga: subir, repetir ou segurar */
  const tip = (e, i, last) => {
    if (e.sug) return e.sets.some((x) => x.done) ? '' : `<div class="tipc on">${icon('check', 20)}<p><b>+${nf(e.sug, 2)} kg aplicado</b></p><button data-a="unSug" data-v="${i}">Voltar</button></div>`;
    if ((last.loadMode || 'total') !== (e.loadMode || 'total')) return '';
    const x = C.suggest(last, stepOf(e)); if (!x) return '';
    if (x.kind === 'up') return `<div class="tipc">${icon('up', 22)}<p><b>Tente ${nf(x.to, 2)} kg hoje</b>Você chegou ao topo das repetições com ${nf(x.from, 2)} kg.</p><button data-a="useSug" data-v="${i}|${x.inc}">Usar</button></div>`;
    return `<p class="mut">${x.kind === 'hold' ? `Na última, faltaram repetições em ${fmt.pl(x.low, 'série', 'séries')}. Mantenha a carga ou baixe um pouco.` : `Hoje: repita ${nf(x.from, 2)} kg e busque o topo das repetições.`}</p>`;
  };
  act.useSug = (v) => { const [i, inc] = v.split('|').map(Number), e = wk.entries[i], l = lastEntry(e.exId, wk), ls = l ? C.doneSets(l.e) : [], top = ls.length ? Math.max(...ls.map((s) => s.w || 0)) : 0; e.sets.forEach((s, k) => { if (!s.done) { const w = s.w != null ? s.w : (ls[k] || {}).w || top; s.w0 = s.w; s.w = Math.round((w + inc) * 100) / 100; } }); e.sug = inc; save(); FE.render(); };
  act.unSug = (i) => { const e = wk.entries[+i]; e.sets.forEach((s) => { if (!s.done && 'w0' in s) s.w = s.w0; delete s.w0; }); delete e.sug; save(); FE.render(); };
  const setLabel = (g, p) => `${p.i + 1}ª série${g.es.length > 1 ? ` de ${String.fromCharCode(65 + p.j)}` : ''}`;
  const target = (s) => (s.max ? 'máximo possível' : `alvo ${s.lo} a ${s.hi}`);
  const restOf = (e, s) => ('rest' in s ? s.rest : e.rest);
  const counter = (k, key2, val, unit, sub, name) => `<div class="ct"><button data-a="bump" data-v="${k}|-1" aria-label="Diminuir ${name}">${icon('minus', 28)}</button><label for="${k}"><input id="${k}" inputmode="${k === 'w' ? 'decimal' : 'numeric'}" autocomplete="off" data-i="${k === 'w' ? 'setW' : 'setR'}" data-k="${key2}" value="${val}" placeholder="–" aria-label="${name}"><span>${unit}<small>${sub}</small></span></label><button data-a="bump" data-v="${k}|1" aria-label="Aumentar ${name}">${icon('plus', 28)}</button></div>`;
  V.sessao = () => {
    const w = cur(); if (!w) return `<h1>Nenhum treino aberto</h1>${planTiles()}`;
    const gs = groups(w), st = sets(w), live = w.status === 'active', g = gs[open] || gs[0], p = pick(g), allDone = gs.every(blockDone), nx = gs.findIndex((x, n) => n !== open && !blockDone(x));
    const nextG = gs.findIndex((x, n) => n > open && !blockDone(x)) >= 0 ? gs.findIndex((x, n) => n > open && !blockDone(x)) : nx, names = (x) => x.es.map((e) => e.name).join(' + ');
    const head = `<header class="sh"><div class="shr"><button class="ib" data-a="leave" aria-label="Voltar">${icon('back')}</button><div><h1>${esc(w.name)}</h1><small>${live ? `<span id="elapsed">${elapsed(w)}</span>` : `<label class="dl">${fmt.full(w.date)}${icon('edit', 15)}<input type="date" data-c="wDate" id="wdate" value="${w.date}" max="${C.today()}" aria-label="Data do treino"></label>`}</small></div><button class="btn sm sec" data-a="${live ? 'finish' : 'leave'}">${live ? 'Encerrar' : 'Pronto'}</button></div>
      <div class="sgs" role="img" aria-label="${st.done} de ${st.total} séries feitas">${gs.map((x, n) => { const t = C.sum(x.es.map((e) => e.sets.length)), d = x.es.every((e) => e.status === 'skipped') ? 0 : C.sum(x.es.map((e) => (e.status === 'skipped' ? e.sets.length : e.sets.filter((s) => s.done).length))); return `<i class="${n === open ? 'on' : ''}"><b style="width:${(d / t) * 100}%"></b></i>`; }).join('')}</div></header>`;
    const foot = `<div class="nx"><button data-a="${nextG >= 0 ? 'openBlock' : 'exList'}" data-v="${nextG}">${nextG >= 0 ? `<span class="xis">${gs[nextG].es.map((e) => FE.xico.tile(e)).join('')}</span>` : ''}<span class="nt2"><small>${nextG >= 0 ? 'A seguir' : 'Exercícios'}</small><b>${nextG >= 0 ? esc(names(gs[nextG])) : `${st.done} de ${st.total} séries feitas`}</b></span></button><button class="btn sm sec" data-a="exList">Ver lista</button></div>`;
    if (!p) return `${head}<section class="fx"><small>Exercício ${open + 1} de ${gs.length}</small><h2>${esc(names(g))}</h2><p class="mut">Marcado como não realizado.</p></section><button class="btn ghost wide" data-a="skipEx" data-v="${g.idx[0]}">Voltar a fazer</button>${foot}`;
    const e = g.es[p.j], s = e.sets[p.i], i = g.idx[p.j], key2 = `${i}.${p.i}`, l = lastEntry(e.exId, w), b = l && C.best(history(e.exId, w).map((h) => h.e)), bi = g.es.length > 1, r = s.r != null ? s.r : s.max ? '' : s.lo;
    const title = `<section class="fx"><div class="fxh"><div><small>Exercício ${open + 1} de ${gs.length}${bi ? ', bi-set' : ''}</small><h2>${esc(e.name)}</h2></div><button class="mt" data-a="exMenu" data-v="${i}" aria-label="Opções de ${esc(e.name)}">${FE.muscles.single(FE.muscles.entryLoad([e]), '', true)}<i>${icon('dots', 22)}</i></button></div>
      <p class="mut">${l ? `Última ${fmt.set(C.topSet(l.e))}. Melhor ${fmt.set(b.set)}.` : 'Primeira vez: registre a carga usada.'}${e.loadMode === 'lado' ? ' <b>Peso por lado.</b>' : ''}</p>
      ${l && (e.sug || !e.sets.some((x) => x.done)) ? tip(e, i, l.e) : ''}${e.note ? `<p class="nt">${esc(e.note)}</p>` : ''}
      ${FE.demo.has(e.name) ? `<button type="button" class="lk how" data-a="howTo" data-v="${i}">${icon('run', 18)} Como fazer</button>` : ''}
      ${e.technique && e.technique !== 'Bi-set' ? `<details class="ori"${oriOpen ? ' open' : ''}><summary>Orientação do treino</summary><p>${esc(e.technique)}</p></details>` : ''}
      ${bi ? `<div class="abx">${g.es.map((x, j) => `<button data-a="pickEx" data-v="${j}" aria-pressed="${j === p.j}" ${x.status === 'skipped' ? 'disabled' : ''}><b>${String.fromCharCode(65 + j)}</b><span>${esc(x.name)}</span></button>`).join('')}</div>` : ''}
      <div class="sts">${e.sets.map((x, n) => `<button data-a="pickSet" data-v="${n}" class="${x.done ? 'dn' : ''}" aria-pressed="${n === p.i}" aria-label="${n + 1}ª série, ${x.done ? 'feita, ' + fmt.set(x) : target(x)}"><b>${n + 1}ª</b><span>${x.done ? `${x.w ? nf(x.w, 2) + '×' : ''}${x.r}` : x.max ? 'máx.' : `${x.lo} a ${x.hi}`}</span></button>`).join('')}</div></section>`;
    if (allDone && !sel) return `${head}${title}<section class="alld">${icon('check', 44)}<h2>Todas as séries feitas</h2><p>Toque em uma série se quiser corrigir algo.</p></section><div class="dock"><button class="btn big1" id="mainbtn" data-a="${live ? 'finish' : 'leave'}">${live ? 'Concluir treino' : 'Pronto'}</button>${foot}</div>`;
    if (rest && !peek) return `${head}${title}<section class="rst" id="restbox" role="timer"><div class="rrb"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="98"/><circle class="rr" cx="110" cy="110" r="98" transform="rotate(-90 110 110)" stroke-dasharray="615.8"/></svg><div><small>Descanso</small><b></b></div></div><p id="restsub"></p><p class="rn">Depois: ${setLabel(g, p)}${s.w ? `, ${nf(s.w, 2)} kg` : ''}, ${target(s)}</p></section><div class="dock"><div class="fa"><button class="btn sec" data-a="rest15">+15 s</button><button class="btn" id="mainbtn" data-a="restSkip">Pular</button></div>${foot}</div>`;
    return `${head}${title}${rest ? `<button class="peek" data-a="unpeek" id="restbox"><span>Descanso</span><b></b></button>` : ''}
      <div class="cts">${counter('w', key2, s.w == null ? '' : nf(s.w, 2).replace('.', ''), 'kg', e.loadMode === 'lado' ? 'por lado' : '', 'carga')}${counter('r', key2, r, 'repetições', target(s), 'repetições')}</div>
      ${s.tech ? `<button class="tech${s.techDone ? ' on' : ''}" data-a="tech" data-v="${key2}" aria-pressed="${!!s.techDone}">${icon(s.techDone ? 'check' : 'plus', 18)}<span>${s.techDone ? 'Feito' : 'Marcar se fizer'}: ${esc(s.tech.toLowerCase())}</span></button>` : ''}
      ${restOf(e, s) || g.es.some((x) => x.rest || x.sets.some((y) => y.rest)) ? '' : `<p class="mut">O treino não informa o descanso daqui. <button class="lk" data-a="rest" data-v="${i}">Definir</button></p>`}
      <div class="dock"><button class="btn big1" id="mainbtn" data-a="ckSet" data-v="${key2}">${s.done ? 'Salvar' : 'Concluir'} ${setLabel(g, p)}</button>${s.done ? `<button class="lk ctr" data-a="unSet" data-v="${key2}">Desmarcar esta série</button>` : ''}${foot}</div>`;
  };
  const elapsed = (w) => (sets(w).done ? `${fmt.dur(Math.max(0, Math.floor((Date.now() - w.startedAt) / 6e4)))} de treino` : 'O tempo começa na 1ª série');
  setInterval(() => { const el = document.getElementById('elapsed'); if (el && wk) el.textContent = elapsed(wk); }, 15000);
  document.addEventListener('toggle', (ev) => { if (ev.target.matches && ev.target.matches('.ori')) oriOpen = ev.target.open; }, true);
  const at = (v) => { const [i, j] = v.split('.').map(Number); return { e: wk.entries[i], i, j, s: wk.entries[i].sets[j] }; };
  inputs.setW = (v, el) => { const n = C.num(v), ok = n != null && n >= 0 && n <= 1500; el.classList.toggle('bad', !!v.trim() && !ok); if (!v.trim()) at(el.dataset.k).s.w = null; else if (ok) at(el.dataset.k).s.w = n; save(); };
  inputs.setR = (v, el) => { const n = C.num(v), ok = Number.isInteger(n) && n > 0 && n <= 500, s = at(el.dataset.k).s; el.classList.toggle('bad', !ok); if (ok) { s.r = n; save(); } };
  inputs.wNote = (v) => { wk.note = v; save(); };
  const optW = (k, lo, hi) => (v, el) => { const n = C.num(v), ok = !v.trim() || (n >= lo && n <= hi); el.classList.toggle('bad', !ok); if (ok) { wk[k] = v.trim() ? Math.round(n) : null; save(); } };
  inputs.wDur = optW('durMin', 1, 600); inputs.wBpm = optW('bpm', 30, 230);
  inputs.wDate = (v) => { U.needDate(v); wk.date = v; save(false); };
  act.bump = (v) => { const [k, d] = v.split('|'), el = document.getElementById(k), { e, s } = at(el.dataset.k), c = C.num(el.value) || 0, n = k === 'w' ? Math.min(1500, Math.max(0, Math.round((c + d * stepOf(e)) * 100) / 100)) : Math.min(500, Math.max(1, Math.round(c) + +d)); s[k] = n; el.value = nf(n, 2).replace('.', ''); el.classList.remove('bad'); save(); };
  act.leave = () => { stopRest(); if (wk && wk.manual && !sets(wk).done) { S.remove(wk.id); sid = wk = null; } FE.back(); };
  act.openBlock = (n) => { open = +n; sel = null; peek = !!rest; U.closeSheet(); FE.render(); window.scrollTo(0, 0); };
  act.pickSet = (n) => { const g = groups(wk)[open], p = pick(g); sel = { g: open, j: p.j, i: +n }; peek = !!rest; FE.render(); };
  act.pickEx = (j) => { const g = groups(wk)[open], p = pick(g); sel = { g: open, j: +j, i: p.i }; peek = !!rest; FE.render(); };
  act.unpeek = () => { peek = false; sel = null; FE.render(); };
  act.tech = (v) => { const { s } = at(v); s.techDone = !s.techDone; save(); FE.render(); };
  act.unSet = (v) => { const { s } = at(v); s.done = false; sel = null; save(); FE.render(); };
  act.howTo = (i) => { const e = wk.entries[+i]; U.sheet(e.name, FE.demo.html(e)); FE.demo.scan(); };
  act.exList = () => { const gs = groups(wk); U.sheet('Exercícios do treino', `<p class="mut">Toque em um exercício para fazer agora, em qualquer ordem.</p><div class="exl">${gs.map((g, n) => { const dn = blockDone(g), sk = g.es.every((e) => e.status === 'skipped'); return `<button class="blk shut${dn ? ' dn' : ''}${n === open ? ' cur' : ''}" data-a="openBlock" data-v="${n}"><i>${sk ? icon('x', 18) : dn ? icon('check', 18) : n + 1}</i><span class="xis">${g.es.map((e) => FE.xico.tile(e)).join('')}</span><span><b>${esc(g.es.map((e) => e.name).join(' + '))}</b><small>${sk ? 'Não realizado' : g.es.some((e) => C.topSet(e)) ? esc(g.es.map((e) => fmt.set(C.topSet(e))).join(' e ')) : esc(setsTxt(g.es[0].sets))}</small></span></button>`; }).join('')}</div><details class="tipd"><summary>Orientações gerais do seu material</summary><dl class="tips">${FE.PLAN_TIPS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>
    <label class="fld" for="wnote"><span>Observações do treino</span><textarea id="wnote" rows="2" data-i="wNote" placeholder="Como foi hoje?">${esc(wk.note)}</textarea></label><div class="g2">${U.field('wdur', 'Duração', { type: 'num', unit: 'min', id: 'wdur', value: wk.durMin, ph: wk.startedAt ? 'Automática' : 'Opcional', attrs: 'data-i="wDur"' })}${U.field('wbpm', 'Batimentos médios', { type: 'num', unit: 'bpm', id: 'wbpm', value: wk.bpm, ph: 'Opcional', attrs: 'data-i="wBpm"' })}</div><button class="btn ghost danger wide" data-a="discard">${wk.status === 'active' ? 'Descartar treino' : 'Excluir treino'}</button>`); };
  let noLoad = null;
  act.ckSet = (v) => {
    const { e, i, j, s } = at(v), g = groups(wk).find((x) => x.idx.includes(i)), wi = document.getElementById('w'), ri = document.getElementById('r'), n = C.num(ri.value), was = s.done;
    if (wi.classList.contains('bad')) { wi.focus(); return U.toast('Confira a carga digitada'); }
    if (!Number.isInteger(n) || n < 1 || n > 500) { ri.focus(); return U.toast('Informe as repetições feitas'); }
    if (!was && s.w == null && !s.max && noLoad !== v) { noLoad = v; return U.toast('Sem carga? Toque de novo para confirmar'); }
    if (!was && wk.status === 'active' && !sets(wk).done) wk.startedAt = Date.now();
    s.r = n; s.done = true; e.status = 'open'; sel = null; const nextS = e.sets[j + 1]; if (nextS && !nextS.done && nextS.w == null) nextS.w = s.w;
    save();
    if (!was) {
      if (navigator.vibrate) navigator.vibrate(15);
      const roundDone = liveIdx(g).every((k) => g.es[k].sets[j].done), r = restOf(e, s), gs = groups(wk);
      if (blockDone(g)) { let q = gs.findIndex((x, k) => k > open && !blockDone(x)); if (q < 0) q = gs.findIndex((x) => !blockDone(x)); if (q >= 0) open = q; }
      if (r && roundDone && wk.status === 'active' && !gs.every(blockDone)) startRest(r);
    } else peek = false;
    FE.render();
  };
  act.addSet = (i) => { const g = groups(wk).find((x) => x.idx.includes(+i)); g.es.forEach((e) => { const l = e.sets[e.sets.length - 1]; e.sets.push({ ...l, tech: undefined, done: false, techDone: false }); }); sel = null; save(); U.closeSheet(); FE.render(); };
  act.exMenu = (i) => {
    const e = wk.entries[+i], sk = e.status === 'skipped', sp = stepOf(e), r0 = e.rest || (e.sets.find((s) => s.rest) || {}).rest;
    U.sheet(e.name, `<p class="lb">Como você registra o peso?</p><div class="seg">${[['total', 'Peso total'], ['lado', 'Por lado']].map(([k, t]) => `<label><input type="radio" name="lm" data-c="loadMode" data-k="${i}" value="${k}"${e.loadMode === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
      <p class="lb">Passo dos botões − e +, em kg</p><div class="seg">${STEPS.map((k) => `<label><input type="radio" name="stp" data-c="stepKg" data-k="${esc(e.exId)}" value="${k}"${k === sp ? ' checked' : ''}><span>${nf(k, 1)}</span></label>`).join('')}</div>
      <label class="fld" for="enote"><span>Observação do exercício</span><textarea id="enote" rows="2" data-i="eNote" data-k="${i}">${esc(e.note)}</textarea></label>
      <ul class="menu">${FE.demo.has(e.name) ? `<li><button data-a="howTo" data-v="${i}">${icon('run')} Como fazer</button></li>` : ''}<li><button data-a="rest" data-v="${i}">${icon('clock')}<span>Descanso</span><em>${restTxt(r0)}</em></button></li><li><button data-a="swapEx" data-v="${i}">${icon('swap')} Trocar por outro exercício</button></li><li><button data-a="skipEx" data-v="${i}">${icon(sk ? 'check' : 'x')} ${sk ? 'Voltar a fazer' : 'Não realizado'}</button></li><li><button data-a="addSet" data-v="${i}">${icon('plus')} Adicionar série</button></li><li><button data-a="rmSet" data-v="${i}">${icon('trash')} Remover última série</button></li><li><button data-a="exercise" data-v="${esc(e.exId)}">${icon('chart')} Ver histórico</button></li></ul>`, { onClose: () => FE.render() });
  };
  inputs.stepKg = (v, el) => S.saveSettings({ steps: { ...(S.settings().steps || {}), [el.dataset.k]: +v } });
  inputs.loadMode = (v, el) => { wk.entries[+el.dataset.k].loadMode = v; save(); };
  inputs.eNote = (v, el) => { wk.entries[+el.dataset.k].note = v; save(); };
  act.skipEx = (i) => { const e = wk.entries[+i]; if (e.status === 'skipped') e.status = 'open'; else { e.status = 'skipped'; e.sets.forEach((s) => (s.done = false)); const gs = groups(wk); if (blockDone(gs[open])) { const nx = gs.findIndex((x) => !blockDone(x)); if (nx >= 0) open = nx; } } sel = null; save(); U.closeSheet(); FE.render(); };
  act.rmSet = (i) => { const g = groups(wk).find((x) => x.idx.includes(+i)); if (g.es[0].sets.length < 2) return U.toast('O exercício precisa de pelo menos uma série'); g.es.forEach((e) => e.sets.pop()); sel = null; save(); U.closeSheet(); FE.render(); };
  act.swapEx = (i) => { const e = wk.entries[+i]; U.formSheet('Trocar exercício', 'swapEx', `<p class="mut">O histórico de ${esc(e.name)} não muda. A troca vale só para este treino.</p>` + U.field('name', 'Novo exercício', { attrs: 'list="cat" autocomplete="off"', req: 1, ph: 'Digite ou escolha' }) + `<datalist id="cat">${catalog().map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>`, { id: null, submit: 'Trocar', focus: '#f-name' }); document.querySelector('#sheet form').dataset.id = i; };
  const resolveEx = (name) => { const n = name.trim(), f = catalog().find((x) => FE.food.norm(x.name) === FE.food.norm(n)); return f ? { exId: f.exId, name: f.name.replace(/ \(bi-set\)$/, '') } : { exId: 'x-' + slug(n), name: n }; };
  forms.swapEx = (v, i) => { if (!v.name.trim()) throw new U.FormError('Informe o novo exercício.', 'name'); const e = wk.entries[+i], x = resolveEx(v.name), l = lastEntry(x.exId, wk), ls = l ? C.doneSets(l.e) : []; if (!e.swapFrom) e.swapFrom = e.exId; Object.assign(e, x, { status: 'open', technique: '', loadMode: l ? l.e.loadMode || 'total' : 'total' }); e.sets.forEach((s, k) => Object.assign(s, { done: false, w: ls[k] ? ls[k].w : null, r: ls[k] ? ls[k].r : null })); save(); U.closeSheet(); FE.render(); };
  act.discard = () => { const live = wk.status === 'active', id = wk.id; U.confirmSheet(live ? 'Descartar este treino?' : 'Excluir este treino?', live ? 'As séries registradas hoje serão excluídas.' : 'O treino sai do seu histórico e das comparações.', live ? 'Descartar' : 'Excluir', () => { stopRest(); const r = S.remove(id); sid = wk = null; FE.go('treinos'); U.toast('Treino excluído', () => S.restore(r)); }); };
  act.finish = () => {
    const st = sets(wk); if (!st.done) return U.toast('Conclua pelo menos uma série antes de encerrar');
    if (st.done < st.total) return U.confirmSheet('Concluir agora?', `Você fez ${st.done} de ${st.total} séries. Exercícios sem nenhuma série serão marcados como não realizados.`, 'Concluir treino', finish); finish();
  };
  const finish = () => {
    stopRest(); wk.entries.forEach((e) => { if (!e.sets.some((s) => s.done)) e.status = 'skipped'; }); wk.status = 'done'; wk.endedAt = Date.now(); save(false);
    const w = wk, cmp = w.entries.filter((e) => e.status !== 'skipped').map((e) => ({ e, ...compareEntry(w, e) })), n = (s) => cmp.filter((c) => c.r.status === s).length, id = w.id; sid = wk = null;
    FE.go('dashboard', () => U.sheet('Treino concluído', `${FE.muscles.figure((FE.wk.showMuscles([w]), FE.muscles.load([w]).m), { tap: true })}<div class="kp"><div><b>${pct(w)}%</b><span>das séries</span></div><div><b>${fmt.dur((w.endedAt - w.startedAt) / 6e4)}</b><span>duração</span></div><div><b>${nf(wVolume(w))}</b><span>kg de volume</span></div></div>
      ${(() => { const pr = FE.summary.records().filter((x) => x.wid === id); return pr.length ? `<p class="prb">${icon('up', 24)}<span><b>${fmt.pl(pr.length, 'recorde de carga', 'recordes de carga')}</b>${esc(pr.slice(0, 2).map((x) => `${x.name}, ${nf(x.to, 2)} kg`).join('. '))}</span></p>` : ''; })()}<p class="lead">${n('up') ? `Evolução em ${fmt.pl(n('up'), 'exercício', 'exercícios')}.` : cmp.every((c) => c.r.status === 'first') ? 'Primeiro registro feito. A partir do próximo, você verá as comparações.' : 'Treino registrado.'}</p>
      <ul class="cmp">${cmp.map(cmpRow).join('')}</ul><button class="btn ghost wide" data-a="openWorkout" data-v="${id}">Editar treino</button>`));
    if (FE.summary.records().some((x) => x.wid === id)) setTimeout(FE.fx.celebrate, 350);
  };
  const cmpRow = ({ e, r }) => `<li><div><b>${esc(e.name)}</b>${badge(r.status)}</div><small>${r.prev ? `${fmt.set(r.prev)} para ${fmt.set(r.cur)}${r.dKg ? `, ${fmt.sign(r.dKg, 2)} kg${r.dPct != null ? ` (${fmt.sign(r.dPct)}%)` : ''}` : ''}` : fmt.set(r.cur)}</small></li>`;
  FE.wk.cmpRow = cmpRow;

  /* ---------- tela acesa durante o treino ---------- */
  let lock = null, asking = false; const wake = { state: 'wakeLock' in navigator ? 'pronto' : 'sem' };
  FE.wk.wake = wake;
  const awake = async () => {
    const want = FE.route.tab === 'sessao' && !document.hidden && S.ready() && S.settings().awake !== false && !!active();
    if (!want) { if (lock) { const l = lock; lock = null; try { await l.release(); } catch (e) { /* já solta */ } } return; }
    if (lock || asking || wake.state === 'sem') return;
    asking = true;
    try { lock = await navigator.wakeLock.request('screen'); wake.state = 'ligada'; lock.addEventListener('release', () => { lock = null; }); } catch (e) { if (e && e.name === 'NotAllowedError' && !document.hidden) wake.state = 'negada'; } finally { asking = false; }
  };
  FE.wk.awake = awake;
  document.addEventListener('visibilitychange', awake); document.addEventListener('click', () => setTimeout(awake, 60));

  /* ---------- cronômetro de descanso ---------- */
  let rest = null, tick = null, ac = null, osc = null;
  const beepAt = (s) => { if (!S.settings().sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); osc = [0, 0.25].map((d) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = 0.18; o.connect(g).connect(ac.destination); o.start(ac.currentTime + s + d); o.stop(ac.currentTime + s + d + 0.15); return o; }); } catch (e) { osc = null; } };
  const hush = () => { if (osc) osc.forEach((o) => { try { o.stop(); o.disconnect(); } catch (e) { /* já parou */ } }); osc = null; };
  const startRest = (r) => { hush(); peek = false; rest = { t0: Date.now(), lo: r[0], hi: r[1], rung: false }; beepAt(r[0]); clearInterval(tick); tick = setInterval(paintRest, 250); paintRest(); };
  const stopRest = () => { hush(); clearInterval(tick); rest = null; peek = false; };
  const endRest = () => { stopRest(); if (FE.route.tab === 'sessao' && !(document.activeElement && document.activeElement.tagName === 'INPUT')) FE.render(); };
  const paintRest = () => {
    if (!rest) return; const s = (Date.now() - rest.t0) / 1000, left = rest.lo - s, el = document.getElementById('restbox');
    if (s > rest.hi + 60) return endRest(); if (left <= 0 && !rest.rung) { rest.rung = true; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
    if (!el) return; el.classList.toggle('go', left <= 0); el.querySelector('b').textContent = left > 0 ? fmt.sec(Math.ceil(left)) : 'Pronto';
    const m = el.querySelector('.rr'), t = document.getElementById('restsub'), bt = document.getElementById('mainbtn'); if (!m) return; m.style.strokeDashoffset = 615.8 * Math.min(1, s / rest.lo);
    t.textContent = left > 0 ? (rest.hi > rest.lo ? `Mínimo. Pode ir até ${fmt.sec(rest.hi)}.` : 'até a próxima série') : rest.hi > rest.lo && s < rest.hi ? `Até ${fmt.sec(Math.ceil(rest.hi - s))} a mais, se precisar` : 'Hora da próxima série'; bt.textContent = left > 0 ? 'Pular' : 'Começar série';
  };
  FE.wk.paintRest = paintRest;
  act.restSkip = () => { stopRest(); FE.render(); };
  act.rest15 = () => { const s = (Date.now() - rest.t0) / 1000; hush(); if (s > rest.lo) { rest.t0 = Date.now(); rest.lo = 15; rest.hi = 15; } else { rest.lo += 15; rest.hi = Math.max(rest.hi, rest.lo); } rest.rung = false; beepAt(rest.lo - (Date.now() - rest.t0) / 1000); paintRest(); };
  act.rest = (i) => { const e = wk.entries[+i], r = e.rest; U.sheet('Descanso', `<p class="mut">${r || e.sets.some((s) => s.rest) ? 'Intervalo do seu treino: ' + restTxt(r || e.sets.find((s) => s.rest).rest) + '.' : 'O PDF não informa o intervalo deste exercício. Escolha o seu.'} O tempo escolhido vale para as próximas séries deste treino.</p><div class="qk">${[30, 45, 60, 90, 120, 180].map((s) => `<button data-a="setRest" data-v="${i}|${s}">${fmt.sec(s)}</button>`).join('')}</div>`); };
  act.setRest = (v) => { const [i, s] = v.split('|').map(Number); groups(wk).find((g) => g.idx.includes(i)).es.forEach((e) => { e.rest = [s, s]; e.sets.forEach((x) => delete x.rest); }); save(); U.closeSheet(); FE.render(); };

  /* ---------- histórico de um exercício ---------- */
  const muRow = (x) => { const m = FE.muscles.of(x.exId, x.name), N = FE.muscles.NAMES, t = (l) => l.map((k) => N[k]).join(', '); return `<ul class="menu"><li><button data-a="muEdit" data-v="${esc(x.exId)}"><span><b>Músculos</b><br><small>${m.p.length ? t(m.p) + (m.s.length ? `. Auxiliares: ${t(m.s).toLowerCase()}` : '') : 'Não definidos'}</small></span><em>Corrigir</em></button></li></ul>`; };
  act.exercise = (exId) => {
    const x = catalog().find((c) => c.exId === exId), h = history(exId); if (!x) return;
    if (!h.length) return U.sheet(x.name, U.empty('Ainda sem séries concluídas. O histórico aparece depois do primeiro treino.') + muRow(x));
    const l = h[h.length - 1], mode = l.e.loadMode || 'total', same = h.filter((a) => (a.e.loadMode || 'total') === mode), p = h[h.length - 2], r = C.compare(p && p.e, l.e), b = C.best(same.map((a) => a.e)), load = same.some((a) => C.topSet(a.e).w);
    U.sheet(x.name, `<div class="big"><b>${fmt.set(r.cur)}</b>${badge(r.status)}</div>
      <dl class="kv"><div><dt>Carga anterior</dt><dd>${r.prev ? fmt.kg(r.prev.w || 0) : '–'}</dd></div><div><dt>Carga atual</dt><dd>${fmt.kg(r.cur.w || 0)}</dd></div><div><dt>Diferença</dt><dd>${r.dKg == null ? '–' : `${fmt.sign(r.dKg, 2)} kg${r.dPct != null ? ` (${fmt.sign(r.dPct)}%)` : ''}`}</dd></div><div><dt>Repetições</dt><dd>${r.prev ? `${r.prev.r} antes, ${r.cur.r} agora` : r.cur.r}</dd></div><div><dt>Melhor desempenho</dt><dd>${fmt.set(b.set)}</dd></div><div><dt>Registro do peso</dt><dd>${mode === 'lado' ? 'Por lado' : 'Total'}</dd></div></dl>
      ${r.status === 'mixed' ? '<p class="mut">A carga e as repetições mudaram em sentidos opostos, então não dá para chamar de evolução ou queda.</p>' : r.status === 'mode' ? '<p class="mut">O último treino usou outra forma de registrar o peso, por isso não há comparação direta.</p>' : ''}
      <h3>${load ? 'Maior carga por treino' : 'Repetições por treino'}</h3>${FE.charts.html({ kind: 'line', name: x.name, color: 'red', unit: load ? 'kg' : 'repetições', dec: 2, data: same.map((a) => { const t = C.topSet(a.e); return { label: `${fmt.dl(a.date)}, ${fmt.set(t)}`, short: fmt.d(a.date), x: a.date, y: load ? t.w || 0 : t.r }; }) })}
      ${muRow(x)}<h3>Todos os registros</h3><ul class="hist">${h.slice().reverse().slice(0, 40).map((a) => `<li><button data-a="openWorkout" data-v="${a.w.id}"><b>${fmt.dl(a.date)}</b><span>${C.doneSets(a.e).map(fmt.set).join(', ')}${a.e.loadMode === 'lado' ? ' (por lado)' : ''}</span>${a.e.note ? `<small>${esc(a.e.note)}</small>` : ''}</button></li>`).join('')}</ul>`);
  };

  /* ---------- editor de treinos ---------- */
  let ed = null;
  act.newPlan = () => { ed = { type: 'plan', name: '', letter: '', order: Math.max(0, ...S.plans().map((p) => p.order || 0)) + 1, blocks: [] }; FE.go('editar'); };
  act.editPlan = (id) => { ed = JSON.parse(JSON.stringify(planById(id))); U.closeSheet(); FE.go('editar'); };
  V.editar = () => {
    if (!ed) return `<h1>Nenhum treino em edição</h1><button class="btn" data-a="go" data-v="treinos">Ver treinos</button>`;
    return `<header class="sh"><button class="ib" data-a="cancelEdit" aria-label="Cancelar">${icon('x')}</button><div><h1>${ed.id ? 'Editar treino' : 'Novo treino'}</h1></div><button class="btn sm" data-a="savePlan">Salvar</button></header>
      <div class="g2">${U.field('pname', 'Nome', { value: ed.name, ph: 'Ex.: Treino E', attrs: 'data-i="pName" maxlength="40"' })}${U.field('pletter', 'Sigla', { value: ed.letter, ph: 'E', attrs: 'data-i="pLetter" maxlength="2"' })}</div>
      <ol class="edl">${ed.blocks.map((b, i) => `<li><button class="t" data-a="editBlock" data-v="${i}"><span class="xis${b.exercises.length > 1 ? ' duo' : ''}">${b.exercises.map((e) => FE.xico.tile(e, 28)).join('')}</span><span class="xt"><b>${esc(b.exercises.map((e) => e.name).join(' + '))}</b><small>${brief(b)}</small></span></button><span class="mv"><button class="ib" data-a="mvBlock" data-v="${i}|-1" aria-label="Subir" ${i ? '' : 'disabled'}>${icon('up', 18)}</button><button class="ib" data-a="mvBlock" data-v="${i}|1" aria-label="Descer" ${i < ed.blocks.length - 1 ? '' : 'disabled'}>${icon('down', 18)}</button><button class="ib" data-a="rmBlock" data-v="${i}" aria-label="Remover">${icon('trash', 18)}</button></span></li>`).join('')}</ol>
      ${ed.blocks.length ? '' : U.empty('Adicione o primeiro exercício deste treino.')}
      <button class="btn ghost wide" data-a="editBlock" data-v="-1">${icon('plus', 20)} Adicionar exercício</button>
      ${FE.DEFAULT_PLANS.some((p) => p.id === ed.id) ? '<button class="btn ghost wide" data-a="pdfPlan">Voltar ao treino original</button>' : ''}
      ${ed.id ? '<button class="btn ghost danger wide" data-a="rmPlan">Excluir treino</button>' : ''}`;
  };
  inputs.pName = (v) => (ed.name = v); inputs.pLetter = (v) => (ed.letter = v);
  act.cancelEdit = () => { ed = null; FE.go('treinos'); };
  act.mvBlock = (v) => { const [i, d] = v.split('|').map(Number); [ed.blocks[i], ed.blocks[i + d]] = [ed.blocks[i + d], ed.blocks[i]]; FE.render(); };
  act.rmBlock = (i) => { const [b] = ed.blocks.splice(+i, 1); FE.render(); U.toast('Exercício removido', () => { if (ed) { ed.blocks.splice(+i, 0, b); FE.render(); } }); };
  act.savePlan = () => { const n = ed.name.trim(); if (!n) { document.getElementById('f-pname').focus(); return U.toast('Dê um nome ao treino'); } if (!ed.blocks.length) return U.toast('Adicione pelo menos um exercício'); S.put({ ...ed, name: n, letter: (ed.letter.trim() || n.replace(/^treino\s+/i, '')[0]).toUpperCase() }); ed = null; FE.go('treinos'); U.toast('Treino salvo'); };
  act.rmPlan = () => U.confirmSheet('Excluir este treino?', 'Os treinos já realizados continuam no histórico.', 'Excluir', () => { const id = ed.id, p = planById(id); S.put({ id, type: 'plan', deleted: true }); ed = null; FE.go('treinos'); U.toast('Treino excluído', () => S.put(p)); });
  act.pdfPlan = () => { ed = { ...JSON.parse(JSON.stringify(FE.DEFAULT_PLANS.find((p) => p.id === ed.id))) }; FE.render(); U.toast('Original carregado. Toque em Salvar para confirmar'); };
  const setLine = (s = { lo: 8, hi: 12 }) => `<li><input name="lo" inputmode="numeric" aria-label="Mínimo de repetições" value="${s.max ? 'máx' : s.lo}"><span>a</span><input name="hi" inputmode="numeric" aria-label="Máximo de repetições" value="${s.max ? '' : s.hi}"><input name="tech" aria-label="Técnica" placeholder="Técnica (opcional)" value="${esc(s.tech || '')}"><input type="hidden" name="srest" value="${'rest' in s ? (s.rest || []).join('-') : 'x'}"><button type="button" class="ib" data-a="rmLine" aria-label="Remover série">${icon('x', 18)}</button></li>`;
  act.editBlock = (i) => {
    const b = ed.blocks[+i], x = b || { exercises: [], sets: [{ lo: 8, hi: 12 }, { lo: 8, hi: 12 }, { lo: 8, hi: 12 }], rest: null, technique: '' };
    U.formSheet(b ? 'Editar exercício' : 'Adicionar exercício', 'block', U.field('n1', 'Exercício', { value: (x.exercises[0] || {}).name, attrs: 'list="cat2" autocomplete="off"' }) + U.field('n2', 'Segundo exercício, se for bi-set', { value: (x.exercises[1] || {}).name, attrs: 'list="cat2" autocomplete="off"' }) + `<datalist id="cat2">${catalog().map((c) => `<option value="${esc(c.name)}">`).join('')}</datalist>` + (b ? '<label class="chk"><input type="checkbox" name="keep" checked><span>Se eu mudar o nome, manter o histórico de cargas</span></label>' : '')
      + `<div class="g2">${U.field('r1', 'Descanso mínimo', { type: 'num', value: x.rest && x.rest[0], unit: 's' })}${U.field('r2', 'Descanso máximo', { type: 'num', value: x.rest && x.rest[1], unit: 's' })}</div>` + U.field('technique', 'Orientação', { value: x.technique, ph: 'Ex.: pico de contração de 2 segundos' })
      + `<p class="lb">Séries e repetições</p><ol class="lines">${x.sets.map(setLine).join('')}</ol><button type="button" class="btn ghost wide" data-a="addLine">${icon('plus', 18)} Série</button>`, { submit: 'Aplicar' });
    document.querySelector('#sheet form').dataset.id = i;
  };
  act.addLine = () => { const ol = document.querySelector('.lines'), l = ol.lastElementChild, q = (n) => C.num(l.querySelector(`[name=${n}]`).value); ol.insertAdjacentHTML('beforeend', setLine(l && q('lo') ? { lo: q('lo'), hi: q('hi') || q('lo') } : undefined)); };
  act.rmLine = (_, el) => { if (el.closest('ol').children.length > 1) el.closest('li').remove(); else U.toast('Mantenha pelo menos uma série'); };
  forms.block = (v, i, f) => {
    const old = ed.blocks[+i]; if (!v.n1.trim()) throw new U.FormError('Informe o nome do exercício.', 'n1');
    const mk = (n, prev) => { if (!n.trim()) return null; if (prev && prev.name === n.trim()) return prev; if (prev && v.keep) return { exId: prev.exId, name: n.trim() }; return resolveEx(n); };
    const exercises = [mk(v.n1, old && old.exercises[0]), mk(v.n2, old && old.exercises[1])].filter(Boolean); if (exercises.length > 1 && exercises[0].exId === exercises[1].exId) throw new U.FormError('Escolha dois exercícios diferentes no bi-set.', 'n2');
    const a = U.optNum(v.r1, 'o descanso mínimo', 5, 900, 'r1'), b = U.optNum(v.r2, 'o descanso máximo', 5, 900, 'r2'), rest = a || b ? [Math.min(a || b, b || a), Math.max(a || b, b || a)] : null;
    const chg = old && JSON.stringify(rest) !== JSON.stringify(old.rest);
    const st = [...f.querySelectorAll('.lines li')].map((li) => { const g = (n) => li.querySelector(`[name=${n}]`).value.trim(), out = {}; if (/^m[aá]x/i.test(g('lo'))) out.max = true; else { const lo = C.num(g('lo')), hi = C.num(g('hi')) || lo; if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < 1 || hi < lo || hi > 200) throw new U.FormError('Confira as repetições: use, por exemplo, 8 a 12, ou "máx" no primeiro campo.'); out.lo = lo; out.hi = hi; } if (g('tech')) out.tech = g('tech'); const r = g('srest'); if (r !== 'x' && r && !chg) out.rest = r.split('-').map(Number); return out; });
    const blk = { id: old ? old.id : S.uid(), exercises, sets: st, rest, technique: v.technique.trim() }; if (old) ed.blocks[+i] = blk; else ed.blocks.push(blk); U.closeSheet(); FE.render();
  };
})();
