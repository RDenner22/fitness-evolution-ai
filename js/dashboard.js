/* Dashboard: treino do dia em destaque, anéis, blocos coloridos e gráficos. */
(() => {
  const FE = window.FE, C = FE.calc, S = FE.store, U = FE.ui, { icon, fmt, esc, nf, act, card } = U, { html: chart, meter } = FE.charts, M = FE.muscles, X = FE.fx;
  let ch = 'peso', pick = null;
  const nextPlan = () => { const t = C.today(), dn = new Set(FE.wk.done().map((w) => w.date + w.planId)); return S.all('planday').filter((p) => p.date >= t && !dn.has(p.date + p.planId)).map((p) => ({ date: p.date, plan: FE.wk.planById(p.planId) })).find((p) => p.plan) || null; };
  const freqSpec = () => ({ kind: 'bar', name: 'Treinos por semana', color: 'red', unit: 'treinos', data: FE.health.weeks(8).map((w) => { const n = FE.wk.done().filter(C.inRange(w, C.addDays(w, 6))).length; return { label: `Semana de ${fmt.d(w)}`, short: fmt.d(w), y: n || null }; }), target: S.goal('workouts') ? { v: S.goal('workouts'), name: 'Meta' } : null, empty: 'Conclua um treino para ver sua frequência.' });
  const CH = { peso: ['Peso', () => chart(FE.body.weightSpec())], cargas: ['Cargas', () => FE.body.loadPick()], treinos: ['Treinos', () => chart(freqSpec())], agua: ['Água', () => chart(FE.health.waterSpec(7))], sono: ['Sono', () => chart(FE.health.sleepSpec(7))], cardio: ['Cardio', () => chart(FE.health.cardioSpec('min')) + chart(FE.health.cardioSpec('n'))] };
  /* o treino em destaque: o que está aberto, o planejado para hoje, o tocado ou o que está há mais tempo sem fazer */
  const featured = (a, np) => { const t = C.today(), ps = S.plans(); if (a) return FE.wk.planById(a.planId) || { ...a, blocks: [] }; const p = ps.find((x) => x.id === pick); if (p) return p; if (np && np.date === t) return np.plan; return ps.slice().sort((x, y) => { const f = (z) => (FE.wk.lastOf(z.id) || { date: '' }).date; return f(x) < f(y) ? -1 : f(x) > f(y) ? 1 : (x.order || 0) - (y.order || 0); })[0]; };
  const hero = () => {
    const a = FE.wk.active(), np = nextPlan(), s = S.settings(), p = featured(a, np), t = C.today(), today = np && np.date === t && p && p.id === np.plan.id; if (!p) return `<section class="hero"><div class="ht"><h2>Crie seu treino</h2><button class="go" data-a="newPlan">Criar treino</button></div></section>`;
    const m = a ? M.entryLoad(a.entries) : M.planLoad(p), title = M.title(m, p.name), l = FE.wk.lastOf(p.id), n = a ? a.entries.length : p.blocks.reduce((k, b) => k + b.exercises.length, 0), long = Math.max(...title.split(' ').map((x) => x.length)) > 8 || title.length > 14;
    return `<section class="hero">${M.single(m, 'hero-fig')}<div class="hb"><small>${s.name ? `Olá, ${esc(s.name)}. ` : ''}${fmt.full(t)}</small><a class="ib" href="#historico" aria-label="Histórico e calendário">${icon('cal')}</a><a class="ib" href="#ajustes" aria-label="Ajustes">${icon('gear')}</a></div>
      <div class="ht"><h1 class="${long ? 'lg' : ''}">${esc(title)}</h1><p>${a ? `${esc(a.name)} em andamento, ${FE.wk.sets(a).done} de ${FE.wk.sets(a).total} séries` : `${today ? `Hoje é dia do ${esc(p.name)}. ` : `${esc(p.name)}. `}${fmt.pl(n, 'exercício', 'exercícios')}${l ? `, último ${fmt.ago(l.date)}` : ''}`}</p>
      ${a ? `<button class="go" data-a="go" data-v="sessao">${icon('gym', 24)}Continuar treino</button>` : `<button class="go" data-a="startPlan" data-v="${esc(p.id)}">${icon('gym', 24)}Começar</button><button class="see" data-a="openPlan" data-v="${esc(p.id)}">Ver exercícios</button>`}</div>
      ${a ? '' : `<div class="ltr" role="group" aria-label="Escolher treino">${S.plans().map((x) => `<button data-a="dashPlan" data-v="${esc(x.id)}" aria-pressed="${x.id === p.id}" aria-label="${esc(x.name)}">${esc(x.letter)}</button>`).join('')}</div>`}${FE.wk.weekStrip()}</section>`;
  };
  act.dashPlan = (id) => { pick = id; FE.render(); };
  const habits = () => FE.hab.cards();
  const line = (l) => { if (l.length < 2) return ''; const v = l.map((r) => r.kg), lo = Math.min(...v), sp = Math.max(...v) - lo || 1; return `<svg class="ln2" viewBox="0 0 150 70" preserveAspectRatio="none" aria-hidden="true"><path d="${v.map((y, i) => `${i ? 'L' : 'M'}${(5 + (140 * i) / (v.length - 1)).toFixed(1)},${(62 - ((y - lo) / sp) * 54).toFixed(1)}`).join('')}"/></svg>`; };
  /* sua semana: aparece no domingo e na segunda, até ser fechada */
  const weekOf = () => { const t = C.today(), d = C.parse(t).getDay(); return d === 0 ? C.weekStart(t) : d === 1 ? C.addDays(C.weekStart(t), -7) : null; };
  const weekOn = () => { const a = weekOf(); if (!a || S.settings().weekSeen === a) return null; const st = FE.insights.stats(a, C.addDays(a, 6)); return st.workouts || st.weightN || st.waterDays || st.cardioN || st.sleepN ? st : null; };
  const focus = (x) => {
    const g = S.goal('workouts', x.to);
    if (g && x.workouts < g) return `${g - x.workouts === 1 ? 'Faltou 1 treino' : `Faltaram ${g - x.workouts} treinos`} para a meta. Marque os dias da próxima semana no calendário do topo.`;
    if (x.sleepN >= 3 && x.sleepAvg < 420) return `Sono: a média foi de ${fmt.dur(x.sleepAvg)}. Tente deitar um pouco mais cedo.`;
    if (x.waterDays && S.goal('water') && x.waterHit < x.waterDays / 2) return `Água: a meta foi batida em ${x.waterHit} de ${fmt.pl(x.waterDays, 'dia', 'dias')}.`;
    if (x.loads.down.length) return `${x.loads.down[0].name} ficou abaixo da última vez. Repita a carga antes de subir.`;
    if (!x.weightN) return 'Registre uma pesagem na próxima semana para acompanhar o peso.';
    return 'Manter o ritmo. Nada pede mudança agora.';
  };
  const week = () => {
    const x = weekOn(); if (!x) return ''; const g = S.goal('workouts', x.to), pr = FE.summary.records().filter(C.inRange(x.from, x.to)).length, ref = S.all('weight').filter((r) => r.date < x.from).pop() || (x.weightN > 1 ? x.weightFirst : null), dk = x.weightLast && ref ? x.weightLast.kg - ref.kg : null;
    return `<section class="card wkc"><header><h2>Sua semana</h2><button class="ib" data-a="weekSeen" data-v="${x.from}" aria-label="Fechar o resumo da semana">${icon('x', 20)}</button></header><div class="kp"><div><b>${x.workouts}${g ? `<i>/${g}</i>` : ''}</b><span>treinos</span></div><div><b>${pr}</b><span>${pr === 1 ? 'recorde' : 'recordes'}</span></div><div><b>${dk == null ? '–' : fmt.sign(dk)}</b><span>kg no peso</span></div></div>${x.volume ? `<p>${nf(x.volume)} kg de volume${x.cardioMin ? ` e ${fmt.dur(x.cardioMin)} de cardio` : ''}.</p>` : ''}<p class="foc"><b>Para focar</b>${esc(focus(x))}</p><button class="btn sec sm" data-a="weekGo" data-v="${x.from}">Ver resumo completo</button></section>`;
  };
  act.weekSeen = (a) => { S.saveSettings({ weekSeen: a }); U.toast('Resumo fechado. Ele continua em Evolução'); };
  act.weekGo = (a) => { act.sumMode('week'); act.sumMove(a); FE.go('evolucao'); };
  FE.dashCharts = () => card('Gráficos', `<div class="chips tab">${Object.entries(CH).map(([k, [l]]) => `<button data-a="dashChart" data-v="${k}" aria-pressed="${k === ch}">${l}</button>`).join('')}</div>${CH[ch][1]()}`);
  FE.views.dashboard = () => {
    const t = C.today(), s = S.settings(), w0 = C.weekStart(t), wk = FE.insights.stats(w0, C.addDays(w0, 6)), wg = S.goal('workouts'), g = S.goal('water') || 0, ml = FE.health.waterOf(t), w = C.waterStats(ml, g), cg = S.goal('cardio'), i = FE.body.weightInfo(), td = C.sum(S.all('cardio').filter((r) => r.date === t).map((r) => r.min));
    const f = FE.insights.facts(7), sum = [...f.good, ...f.watch].slice(0, 4), n = S.exportJSON().records.length, old = s.lastBackup ? C.diffDays(s.lastBackup, t) : null, nag = n >= 15 && (old == null || old >= 14), ms = S.all('meal').filter((m) => m.date === t), tot = FE.food.total(ms.flatMap((m) => m.items), FE.meals.custom());
    const cw = FE.health.weeks(6).map((x) => C.sum(S.all('cardio').filter(C.inRange(x, C.addDays(x, 6))).map((r) => r.min))), lg = (c, a, v, l, to) => `<button data-a="go" data-v="${to}"><i style="background:var(--${c})"></i><span><b class="cu">${v}</b><small>${l}</small></span></button>`;
    return `${hero()}
      <section class="card rings">${X.rings([['treinos', wg ? wk.workouts / wg : 0, 'red'], ['agua', g ? ml / g : 0, 'blue'], ['cardio', cg ? wk.cardioMin / cg : 0, 'amber']])}<div>${lg('red', 0, `${wk.workouts}${wg ? ` de ${wg}` : ''}`, wg ? `treinos, ${Math.round((wk.workouts / wg) * 100)}%` : 'treinos na semana', 'treinos-feitos')}${lg('blue', 0, fmt.ml(ml), `de água${g ? `, ${w.pct}%` : ''}`, 'saude')}${lg('amber', 0, `${nf(wk.cardioMin)}${cg ? ` de ${nf(cg)}` : ''}`, cg ? `min de cardio, ${Math.round((wk.cardioMin / cg) * 100)}%` : 'min de cardio na semana', 'saude-cardio')}</div></section>
      <div class="quick" role="group" aria-label="Registrar">${[['newMeal', 'refeicao', 'Refeição', 'violet'], ['newWeight', 'peso', 'Peso', 'red'], ['newSleep', 'sono', 'Sono', 'blue'], ['newCardio', 'cardio', 'Cardio', 'amber'], ['newMeasure', 'medidas', 'Medidas', 'red']].map(([x, ic, l, c]) => `<button data-a="${x}" aria-label="Registrar ${l.toLowerCase()}"><i class="qd ${c}">${U.big(ic, 32)}</i>${l}</button>`).join('')}</div>
      ${week()}${X.water(ml, g, `<div class="wq"><button data-a="addWater" data-v="250">+250</button><button data-a="addWater" data-v="500">+500</button><button data-a="qWater" aria-label="Outra quantidade">${icon('plus', 22)}</button></div>`, 'dw')}
      <div class="bento">${habits()}
        <button class="k dark wide" data-a="go" data-v="evolucao-corpo"><small>Peso atual</small><b><span class="cu">${i.c == null ? '–' : nf(i.c, 1)}</span><i>kg</i></b><p>${i.c == null ? 'Toque para registrar' : `Inicial ${fmt.kg(i.s, 1)}, meta ${i.g == null ? 'não definida' : fmt.kg(i.g, 1)}${i.diff ? `. ${fmt.kg(Math.abs(i.diff), 1)} ${i.diff < 0 ? 'a menos' : 'a mais'}${i.pct != null ? `, ${nf(Math.max(0, i.pct), 0)}% do caminho` : ''}` : ''}`}</p>${i.pct != null ? meter(i.pct, 'red') : ''}${line(S.all('weight').slice(-12))}</button>
        <button class="k amber" data-a="go" data-v="saude-cardio"><small>${U.big('cardio', 24)}Cardio na semana</small><b><span class="cu">${nf(wk.cardioMin)}</span><i>min</i></b>${cw.some(Boolean) ? X.bars(cw) : `<p>${td ? `Hoje, ${td} min` : 'Sem registro'}</p>`}</button>
        <button class="k violet" data-a="go" data-v="alimentacao"><small>${U.big('refeicao', 24)}${tot.known ? 'Proteína hoje' : 'Refeições hoje'}</small><b><span class="cu">${tot.known ? nf(tot.p) : ms.length}</span>${tot.known ? '<i>g</i>' : ''}</b><p>${tot.known ? `${nf(tot.kcal)} kcal, estimativa` : ms.length ? 'Toque para ver' : 'Nada registrado'}</p></button></div>
      ${wk.workouts ? `<button class="card mw" data-a="go" data-v="evolucao"><h2>Músculos da semana</h2>${M.figure(M.load(FE.wk.done().filter((x) => x.date >= w0)).m)}<span class="lk">Ver resumo</span></button>` : ''}
      ${sum.length && !weekOn() ? card('Resumo dos últimos 7 dias', FE.body.factList(sum), { right: '<a class="lk" href="#evolucao-analise">Ver análise</a>' }) : ''}
      ${nag ? `<section class="card nag"><p><b>${old == null ? 'Você ainda não fez um backup.' : `Seu último backup foi ${fmt.ago(s.lastBackup)}.`}</b> Guarde uma cópia dos seus ${n} registros.</p><button class="btn sm sec" data-a="backup">Fazer backup</button></section>` : ''}`;
  };
  act.dashChart = (k) => { ch = k; FE.render(); };
})();
