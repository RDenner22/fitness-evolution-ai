/* Músculos por exercício (anatomia geral, corrigível pelo usuário) e mapa corporal. */
(() => {
  const FE = window.FE, C = FE.calc, S = FE.store, { esc, nf } = FE.charts;
  const NAMES = { peito: 'Peito', ombros: 'Ombros', triceps: 'Tríceps', biceps: 'Bíceps', antebraco: 'Antebraços', costas: 'Costas', trapezio: 'Trapézio', lombar: 'Lombar', abdomen: 'Abdômen', quadriceps: 'Quadríceps', posterior: 'Posterior de coxa', gluteos: 'Glúteos', adutores: 'Adutores', panturrilha: 'Panturrilhas' };
  /* [regra no nome, principais, auxiliares]: vale a primeira que servir */
  const RULES = [
    [/crucifixo|voador|peck|crossover/, 'peito', 'ombros'], [/supino|flex[aã]o de bra|paralela/, 'peito', 'triceps ombros'], [/rosca|b[ií]ceps/, 'biceps', 'antebraco'],
    [/tr[ií]ceps|coice/, 'triceps', ''], [/desenvolvimento|arnold/, 'ombros', 'triceps trapezio'], [/eleva[cç][aã]o frontal/, 'ombros', 'peito'], [/eleva[cç][aã]o lateral/, 'ombros', 'trapezio'], [/remada alta/, 'ombros trapezio', 'biceps'], [/encolhimento/, 'trapezio', 'antebraco'],
    [/eleva[cç][aã]o de quadril|elevação p[eé]lvica|hip thrust|gl[uú]teo|abdutor/, 'gluteos', 'posterior'], [/adutor/, 'adutores', ''], [/extensora/, 'quadriceps', ''], [/flexor|flexora/, 'posterior', 'panturrilha'], [/stiff/, 'posterior gluteos', 'lombar'], [/terra/, 'gluteos lombar posterior', 'costas trapezio quadriceps antebraco'],
    [/agachamento|leg|hack|afundo|avan[cç]o|b[uú]lgaro|passada/, 'quadriceps gluteos', 'adutores posterior'], [/panturrilha|g[eê]meos/, 'panturrilha', ''],
    [/remada|serrote/, 'costas', 'biceps trapezio'], [/pulley|puxada|barra fixa|pulldown/, 'costas', 'biceps'], [/lombar|hiperextens/, 'lombar', 'gluteos posterior'], [/abdominal|prancha|infra|supra|obl[ií]quo/, 'abdomen', ''],
  ];
  const guess = (name) => { const n = name.toLowerCase(), r = RULES.find(([re]) => re.test(n)), sp = (s) => (s ? s.split(' ') : []); if (!r) return { p: [], s: [] }; let p = sp(r[1]), s = sp(r[2]); if (/abdutor/.test(n)) s = []; return { p, s }; };
  const of = (exId, name) => (S.settings().muscles || {})[exId] || guess(name);
  /* séries feitas por músculo: principal conta 1, auxiliar conta meia */
  const load = (ws) => { const m = {}, ex = {}; ws.forEach((w) => w.entries.forEach((e) => { if (e.status === 'skipped') return; const n = C.doneSets(e).length; if (!n) return; const x = of(e.exId, e.name); [[x.p, 1], [x.s, 0.5]].forEach(([l, k]) => l.forEach((g) => { m[g] = (m[g] || 0) + n * k; (ex[g] = ex[g] || new Set()).add(e.name); })); })); return { m, ex }; };
  const levels = (m) => { const mx = Math.max(0, ...Object.values(m)), o = {}; Object.entries(m).forEach(([k, v]) => (o[k] = v ? Math.max(1, Math.ceil((v / mx) * 4)) : 0)); return o; };

  const label = (m) => { const t = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => NAMES[k]); return `Mapa muscular. ${t.length ? 'Mais trabalhados: ' + t.join(', ') : 'Sem séries registradas'}`; };
  /* na aba Evolução a foto do usuário entra no lugar do boneco; as pernas seguem no neon */
  const figure = (m, o = {}) => { const lv = levels(m), wrap = (h) => (o.tap ? h : `<div role="img" aria-label="${label(m)}">${h}</div>`); if (FE.me.on() && !o.mini) return wrap(FE.me.pair(lv, o.tap, FE.neon.legs(lv, o.tap))); return wrap(FE.neon.pair(lv, o.tap, o.mini ? 'mini-mm' : '')); };
  const entryLoad = (es) => { const m = {}; es.forEach((e) => { const x = of(e.exId, e.name), n = (e.sets || []).length || 1; x.p.forEach((k) => (m[k] = (m[k] || 0) + n)); x.s.forEach((k) => (m[k] = (m[k] || 0) + n * 0.3)); }); return m; };
  const planLoad = (p) => entryLoad(p.blocks.flatMap((b) => b.exercises.map((e) => ({ ...e, sets: b.sets }))));
  /* "Peito e bíceps": os dois músculos com mais séries no treino */
  const title = (m, alt) => { const l = Object.entries(m).sort((a, b) => b[1] - a[1]), t = l.slice(0, 2).filter(([, v]) => v >= l[0][1] * 0.35).map(([k]) => NAMES[k].replace(' de coxa', '')); return t.length ? t[0] + (t[1] ? ' e ' + t[1].toLowerCase() : '') : alt; };
  const sum = (m, ks) => ks.reduce((a, k) => a + (m[k] || 0), 0);
  const isBack = (m) => sum(m, ['costas', 'trapezio', 'triceps', 'lombar', 'gluteos', 'posterior']) > sum(m, ['peito', 'biceps', 'abdomen', 'quadriceps', 'adutores', 'ombros', 'antebraco']);
  const isLow = (m) => sum(m, ['quadriceps', 'posterior', 'gluteos', 'adutores', 'panturrilha']) > sum(m, ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'abdomen', 'lombar', 'trapezio', 'antebraco']);
  const single = (m, cls, crop) => { const v = isBack(m) ? 'costas' : 'frente', lv = levels(m); return crop ? FE.neon.zoom(v, lv, cls) : FE.neon.one(v, lv, cls + (isLow(m) ? ' low' : '')); };
  FE.muscles = { entryLoad, planLoad, title, single, NAMES, of, guess, load, levels, figure };

  /* ---------- correção pelo usuário ---------- */
  const U = FE.ui; let ed = null;
  const chips = () => `<div class="cks">${Object.entries(NAMES).map(([k, t]) => { const s = ed.p.includes(k) ? 'p' : ed.s.includes(k) ? 's' : ''; return `<button type="button" class="mc ${s}" data-a="muTog" data-v="${k}">${t}${s ? `<small>${s === 'p' ? 'principal' : 'auxiliar'}</small>` : ''}</button>`; }).join('')}</div>`;
  U.act.muEdit = (exId) => { const x = FE.wk.catalog().find((c) => c.exId === exId), o = of(exId, x.name); ed = { exId, name: x.name, p: [...o.p], s: [...o.s] }; muSheet(); };
  const muSheet = () => U.sheet('Músculos trabalhados', `<p class="mut">${esc(ed.name)}. Toque para alternar entre principal, auxiliar e fora. Principal conta uma série inteira no mapa; auxiliar conta meia.</p>${chips()}<div class="fa"><button class="btn ghost" data-a="muReset">Voltar ao padrão</button><button class="btn" data-a="muSave">Salvar</button></div>`);
  U.act.muTog = (k) => { if (ed.p.includes(k)) { ed.p = ed.p.filter((x) => x !== k); ed.s.push(k); } else if (ed.s.includes(k)) ed.s = ed.s.filter((x) => x !== k); else ed.p.push(k); document.querySelector('#sheet .cks').outerHTML = chips(); };
  U.act.muReset = () => { const g = guess(ed.name); ed.p = [...g.p]; ed.s = [...g.s]; document.querySelector('#sheet .cks').outerHTML = chips(); };
  U.act.muSave = () => { S.saveSettings({ muscles: { ...(S.settings().muscles || {}), [ed.exId]: { p: ed.p, s: ed.s } } }); U.closeSheet(); U.toast('Músculos atualizados'); };
})();
