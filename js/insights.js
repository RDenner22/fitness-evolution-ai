/* Análise de progresso: só usa o que foi registrado e separa fatos de hipóteses. */
(() => {
  const FE = window.FE, C = FE.calc, S = FE.store;
  const stats = (from, to) => {
    const R = C.inRange(from, to), days = Math.max(1, C.diffDays(from, to > C.today() ? C.today() : to) + 1), T = (t) => S.all(t).filter(R);
    const w = FE.wk.done().filter(R), water = new Map(), sl = T('sleep'), cd = T('cardio'), wt = T('weight'), meals = T('meal'), hl = T('habitlog');
    T('water').forEach((r) => water.set(r.date, (water.get(r.date) || 0) + r.ml));
    const wv = [...water];
    const loads = { up: [], down: [], same: [], mixed: [], other: [] };
    new Set(w.flatMap((x) => x.entries.map((e) => e.exId))).forEach((id) => {
      const h = FE.wk.history(id), inside = h.filter((x) => R(x)), before = h.filter((x) => x.date < from); if (!inside.length) return;
      const ref = before.length ? before[before.length - 1] : inside.length > 1 ? inside[0] : null, last = inside[inside.length - 1]; if (!ref) return;
      const r = C.compare(ref.e, last.e); (loads[r.status] || loads.other).push({ name: last.e.name, exId: id, r });
    });
    const meas = {}; Object.keys(FE.measAll()).forEach((k) => { const l = T('measure').filter((m) => C.isNum(m[k])); if (l.length) meas[k] = { first: l[0], last: l[l.length - 1], diff: l.length > 1 ? l[l.length - 1][k] - l[0][k] : null }; });
    return { from, to, days, workouts: w.length, trainDays: new Set(w.map((x) => x.date)).size, volume: C.sum(w.map(FE.wk.wVolume)), loads,
      waterAvg: C.avg(wv.map((x) => x[1])), waterDays: wv.length, waterHit: wv.filter(([d, v]) => { const g = S.goal('water', d); return g && v >= g; }).length,
      sleepAvg: C.avg(sl.map((x) => x.min)), sleepN: sl.length, cardioMin: C.sum(cd.map((x) => x.min)), cardioN: cd.length, cardioDays: new Set(cd.map((x) => x.date)).size, km: C.sum(cd.map((x) => x.km || 0)),
      weightAvg: C.avg(wt.map((x) => x.kg)), weightN: wt.length, weightFirst: wt[0] || null, weightLast: wt[wt.length - 1] || null, meals: meals.length, mealDays: new Set(meals.map((m) => m.date)).size,
      habitOk: hl.filter((x) => x.ok).length, habitN: hl.length, meas };
  };
  /* fatos comparando a janela escolhida com a janela anterior do mesmo tamanho */
  const facts = (n, end = C.today()) => {
    const { fmt, nf } = FE.ui, a = stats(C.addDays(end, 1 - n), end), b = stats(C.addDays(end, 1 - 2 * n), C.addDays(end, -n)), out = { good: [], watch: [], info: [], missing: [], a, b };
    const F = (k, cat, text) => out[k].push({ cat, text });
    if (a.workouts) { const d = a.workouts - b.workouts; F(d > 0 && b.workouts ? 'good' : d < 0 ? 'watch' : 'info', 'treino', `${fmt.pl(a.workouts, 'treino feito', 'treinos feitos')}${b.workouts ? `, contra ${nf(b.workouts)} no período anterior` : ''}.`); } else F('missing', 'treino', 'Nenhum treino registrado.');
    const names = (l) => l.slice(0, 3).map((x) => x.name).join(', ') + (l.length > 3 ? ` e mais ${l.length - 3}` : '');
    if (a.loads.up.length) F('good', 'carga', `Evolução em ${fmt.pl(a.loads.up.length, 'exercício', 'exercícios')}: ${names(a.loads.up)}.`);
    if (a.loads.down.length) F('watch', 'carga', `Desempenho abaixo do registro de referência em ${fmt.pl(a.loads.down.length, 'exercício', 'exercícios')}: ${names(a.loads.down)}.`);
    if (a.loads.same.length) F('info', 'carga', `Sem mudança em ${fmt.pl(a.loads.same.length, 'exercício', 'exercícios')}: ${names(a.loads.same)}.`);
    if (a.weightN) { const all = S.all('weight').filter((r) => r.date <= end), ref = all.filter((r) => r.date < a.from).pop() || (a.weightN > 1 ? a.weightFirst : null), l = a.weightLast;
      if (ref) { const d = l.kg - ref.kg, g = S.goal('weight'), to = g == null ? 0 : Math.abs(ref.kg - g) - Math.abs(l.kg - g); F(Math.abs(d) < 0.3 || g == null ? 'info' : to > 0 ? 'good' : 'watch', 'peso', Math.abs(d) < 0.3 ? `Peso relativamente estável: ${fmt.kg(l.kg)}.` : `Peso de ${fmt.kg(ref.kg)} para ${fmt.kg(l.kg)} (${fmt.sign(d)} kg)${g == null ? '' : to > 0 ? ', mais perto da meta' : ', mais longe da meta'}.`); }
      else F('info', 'peso', `Uma pesagem no período: ${fmt.kg(l.kg)}.`); } else F('missing', 'peso', 'Nenhuma pesagem registrada.');
    if (a.sleepN) { const d = b.sleepN >= 2 && a.sleepN >= 2 ? a.sleepAvg - b.sleepAvg : null; F(d != null && d <= -20 ? 'watch' : d != null && d >= 20 ? 'good' : 'info', 'sono', `Média de sono de ${fmt.dur(a.sleepAvg)} em ${fmt.pl(a.sleepN, 'noite', 'noites')}${d != null && Math.abs(d) >= 20 ? `, ${fmt.dur(Math.abs(d))} a ${d < 0 ? 'menos' : 'mais'} que no período anterior` : ''}.`); } else F('missing', 'sono', 'Nenhuma noite de sono registrada.');
    if (a.waterDays && S.goal('water')) F(a.waterHit >= a.waterDays / 2 ? 'good' : 'watch', 'agua', `Meta de água atingida em ${a.waterHit} de ${fmt.pl(a.waterDays, 'dia registrado', 'dias registrados')} (média de ${fmt.ml(a.waterAvg)}).`); else if (!a.waterDays) F('missing', 'agua', 'Nenhum registro de água.');
    if (a.cardioN) F(b.cardioN && a.cardioMin > b.cardioMin ? 'good' : 'info', 'cardio', `Cardio em ${fmt.pl(a.cardioDays, 'dia', 'dias')}, somando ${fmt.dur(a.cardioMin)}${b.cardioN ? ` (antes, ${fmt.dur(b.cardioMin)})` : ''}.`); else F('missing', 'cardio', 'Nenhum cardio registrado.');
    if (a.meals) F('info', 'alimento', `${fmt.pl(a.meals, 'refeição registrada', 'refeições registradas')} em ${fmt.pl(a.mealDays, 'dia', 'dias')}.`); else F('missing', 'alimento', 'Nenhuma refeição registrada.');
    if (a.habitN) F('info', 'meta', `Metas de marcar: ${a.habitOk} de ${fmt.pl(a.habitN, 'marcação cumprida', 'marcações cumpridas')}.`);
    Object.entries(a.meas).forEach(([k, m]) => { if (m.diff) F('info', 'peso', `${FE.measAll()[k]}: ${fmt.sign(m.diff)} cm entre ${fmt.d(m.first.date)} e ${fmt.d(m.last.date)}.`); });
    return out;
  };
  /* hipóteses: coincidências nos dados, nunca causa */
  const hypotheses = (n, end = C.today()) => {
    const { fmt } = FE.ui, from = C.addDays(end, 1 - n), out = [], sl = new Map(S.all('sleep').map((r) => [r.date, r.min]));
    const ws = FE.wk.done().filter(C.inRange(from, end)).filter((w) => sl.has(w.date)).map((w) => { const c = w.entries.filter((e) => e.status !== 'skipped').map((e) => FE.wk.compareEntry(w, e).r.status).filter((s) => ['up', 'down', 'same'].includes(s)); return { m: sl.get(w.date), n: c.length, up: c.filter((s) => s === 'up').length }; }).filter((x) => x.n);
    const lo = ws.filter((x) => x.m < 420), hi = ws.filter((x) => x.m >= 420), rate = (l) => Math.round((C.sum(l.map((x) => x.up)) / C.sum(l.map((x) => x.n))) * 100);
    if (lo.length >= 3 && hi.length >= 3) out.push(`Nos ${hi.length} treinos após noites de 7h ou mais, ${rate(hi)}% dos exercícios evoluíram; nos ${lo.length} após noites mais curtas, ${rate(lo)}%. Pode ser coincidência: carga, alimentação e ordem dos treinos também variam.`);
    const a = stats(from, end); if (a.weightN >= 3 && a.loads.up.length >= 2) { const d = a.weightLast.kg - a.weightFirst.kg; if (Math.abs(d) < 0.8) out.push(`Seu peso variou pouco (${fmt.sign(d)} kg) enquanto ${a.loads.up.length} exercícios evoluíram. Isso é compatível com ganho de força, mas só o peso não mostra mudança de composição corporal.`); }
    return out;
  };
  FE.insights = { stats, facts, hypotheses };
})();
