/* Análise educativa das refeições, só com regras internas. */
(function (root) {
  const FE = (root.FE = root.FE || {});
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const GROUPS = { P: 'Proteína', V: 'Vegetais', F: 'Frutas', C: 'Carboidratos', G: 'Gorduras', L: 'Laticínios', D: 'Doces', B: 'Bebida' };
  const all = (custom) => [...custom, ...FE.FOODS];
  const alias = () => (FE.MEAL ? FE.MEAL.ALIAS : {});
  const sing = (t) => t.split(/\s+/).map((w) => (w.length > 3 ? w.replace(/oes$/, 'ao').replace(/aes$/, 'ao').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/s$/, '') : w)).join(' ');
  /* distância de uma letra: troca, falta ou sobra */
  const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (e++) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } } return e + (a.length - i) + (b.length - j) <= 1; };
  const SYN = { strogonoff: 'estrogonofe', stroganoff: 'estrogonofe', strogonofe: 'estrogonofe', mussarela: 'mucarela', mozarela: 'mucarela', esfiha: 'esfirra', hamburger: 'hamburguer', burguer: 'hamburguer', aipim: 'mandioca', macaxeira: 'mandioca', refri: 'refrigerante', bolacha: 'biscoito', hotdog: 'cachorro' };
  const syn = (t) => t.split(' ').map((w) => SYN[w] || w).join(' ');
  const STOP = new Set(['de', 'da', 'do', 'com', 'a', 'o', 'e', 'em', 'ao']);
  const search = (q, custom = [], n = 8) => {
    const t = syn(sing(norm(q).replace(/[-,]/g, ' ').replace(/\s+/g, ' '))); if (!t) return [];
    const words = t.split(' ').filter((w) => !STOP.has(w)); if (!words.length) return [];
    const A = alias(), pref = A[norm(q)] || A[t] || null, own = new Set(custom.map((f) => f.id));
    const rate = (fuzzy) => all(custom).map((f) => { const x = sing(norm(f.n).replace(/[-,()]/g, ' ').replace(/\s+/g, ' ')), xs = x.split(' '), hit = (w) => xs.some((y) => y.startsWith(w) || (fuzzy && w.length > 4 && (near(y, w) || near(y.slice(0, w.length), w)))); return { f, s: x === t ? (own.has(f.id) ? -2 : 0) : own.has(f.id) && x.startsWith(t) ? -1 : f.id === pref ? 0.5 : x.startsWith(t) ? 1 : words.every(hit) ? (hit(words[0]) && xs[0].startsWith(words[0]) ? 2 : 3) : 9 }; }).filter((o) => o.s < 9);
    let l = rate(false); if (!l.length) l = rate(true);
    if (pref && !l.some((o) => o.f.id === pref)) { const f = find(pref, custom); if (f) l.push({ f, s: 0.5 }); }
    if (!l.length) { const k = Object.keys(A).find((a) => a.length > 4 && near(a, t)); if (k) l.push({ f: find(A[k], custom), s: 0.5 }); }
    return l.sort((a, b) => a.s - b.s || a.f.n.length - b.f.n.length).slice(0, n).map((o) => o.f);
  };
  const find = (id, custom = []) => all(custom).find((f) => f.id === id) || null;
  const grams = (it, f) => {
    if (typeof it.qty !== 'number' || it.qty <= 0) return null;
    if (it.unit === 'g' || it.unit === 'ml') return it.qty;
    const g = f && f.p && f.p[it.unit]; return g ? g * it.qty : null;
  };
  /* porções: pequena, média e grande para o que se serve; contagem para o que vem em unidades */
  const portions = (f) => { if (!f || !f.m) return null; const r = (v) => (v >= 40 ? Math.round(v / 10) * 10 : v >= 10 ? Math.round(v / 5) * 5 : Math.round(v)); return { P: r(f.m * 0.6), M: f.m, G: r(f.m * 1.5) }; };
  const start = (f) => { if (!f) return { qty: null, unit: null }; const p = portions(f); if (p) return { qty: p.M, unit: 'g', sz: 'M' }; const u = Object.keys(f.p || {})[0]; return u ? { qty: 1, unit: u } : { qty: 100, unit: 'g' }; };
  const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, dez: 10, meio: 0.5, meia: 0.5 };
  /* medida escrita: [começo da palavra, gramas se o alimento não tiver a medida] */
  const UN = [['colher(?:es)?(?: de sopa)?', 'colher de sopa', 20], ['colher(?:es)? de cha', 'colher de chá', 5], ['conchas?', 'concha', 90], ['escumadeiras?', 'escumadeira', 85], ['fatias?', 'fatia', 30], ['copos?', 'copo', 200], ['xicaras?', 'xícara', 150], ['latas?', 'lata', 350], ['garrafas?', 'garrafa', 250], ['potes?', 'pote', 170], ['pedacos?', 'pedaço', 80], ['pratos?', 'prato', 250], ['tigelas?', 'tigela', 250], ['(?:doses?|scoops?|medidas?)', 'dose', 30], ['files?', 'filé médio', 100], ['(?:unidades?|un)', 'unidade', null], ['porc(?:ao|oes)', null, null], ['pacotes?', 'pacote', 80], ['gomos?', 'gomo', 60], ['folhas?', 'folha', 10]];
  const one = (raw) => {
    let t = raw.trim().replace(/^(comi|tomei|bebi|mais)\s+/i, ''), qty = null, unit = null, gfall = null, sz = null, n = norm(t);
    const cut = (len) => { t = t.slice(len).trim(); n = norm(t); };
    let m = /^(\w+)\s+e mei[oa]\s+/.exec(n); if (m && NUM[m[1]]) { qty = NUM[m[1]] + 0.5; cut(m[0].length); }
    else if ((m = /^(\d+)\/(\d+)\s+/.exec(n)) && +m[2]) { qty = m[1] / m[2]; cut(m[0].length); }
    else if ((m = /^(\d+(?:[.,]\d+)?)\s*(kg|gramas?|gr|g|ml|litros?|l)\b\s*(?:de\s+)?/.exec(n))) { const k = /^(kg|l)/.test(m[2]) ? 1000 : 1; qty = parseFloat(m[1].replace(',', '.')) * k; unit = /^(ml|l)/.test(m[2]) ? 'ml' : 'g'; cut(m[0].length); }
    else if ((m = /^(\d+(?:[.,]\d+)?)\s*x?\s+/.exec(n))) { qty = parseFloat(m[1].replace(',', '.')); cut(m[0].length); }
    else if ((m = /^([a-z]+)\s+/.exec(n)) && NUM[m[1]]) { qty = NUM[m[1]]; cut(m[0].length); }
    if (!unit) for (const [re, u, g] of [UN[1], ...UN]) { const x = new RegExp(`^${re}\\b\\s*(?:(?:cheias?|medi[oa]s?)\\s+)?(?:de\\s+|do\\s+|da\\s+)?`).exec(n); if (x && x[0].length < n.length) { unit = u; gfall = g; if (qty == null) qty = 1; cut(x[0].length); break; } }
    if ((m = /\s*\b(pequen[oa]s?|grandes?|medi[oa]s?|pouc[oa]|bastante|muit[oa])$/.exec(n)) && m.index > 0) { sz = /^(peq|pou)/.test(m[1]) ? 'P' : /^med/.test(m[1]) ? 'M' : 'G'; t = t.slice(0, m.index).trim(); }
    else if ((m = /^(pouc[oa]|bastante|muit[oa])\s+/.exec(n))) { sz = /^pou/.test(m[1]) ? 'P' : 'G'; cut(m[0].length); }
    return { q: t, qty, unit, gfall, sz };
  };
  /* aplica ao alimento a quantidade escrita */
  const amount = (x, f) => {
    if (!f) return x.qty != null ? { qty: x.qty, unit: x.unit || 'unidade' } : { qty: null, unit: null };
    const p = portions(f);
    if (x.unit === 'g' || x.unit === 'ml') return { qty: x.qty, unit: x.unit };
    if (x.qty != null && x.unit) { const u = Object.keys(f.p || {}).find((k) => k === x.unit) || Object.keys(f.p || {}).find((k) => norm(k).startsWith(norm(x.unit).split(' ')[0])); if (u) return { qty: x.qty, unit: u }; if (x.gfall) return { qty: Math.round(x.qty * x.gfall), unit: 'g' }; }
    if (x.qty === 0.5 && f.p && f.p.metade) return { qty: 1, unit: 'metade' };
    if (x.qty != null) { const u = Object.keys(f.p || {}).find((k) => /^unidade/.test(k)) || (p ? null : Object.keys(f.p || {})[0]); if (u) return { qty: x.qty, unit: u }; if (p) { const w = Object.keys(f.p || {}).find((k) => /^(filé|bife|pedaço|prato|fatia|concha)/.test(k)); return w ? { qty: x.qty, unit: w } : { qty: Math.round(p.M * x.qty), unit: 'g' }; } }
    if (p) return { qty: p[x.sz || 'M'], unit: 'g', sz: x.sz || 'M' };
    return start(f);
  };
  /* "2 ovos, 1 pão francês e café com leite" em uma lista de alimentos com quantidade */
  const parse = (text, custom = []) => {
    const out = []; const push = (s) => { const x = one(s); if (!x.q) return; const l = search(x.q, custom, 5); if (!l.length && / com /i.test(x.q)) { const [a, ...b] = s.split(/ com /i); push(a); b.forEach(push); return; } out.push({ text: s.trim(), q: x.q, x, foods: l }); };
    text.split(/[,;\n+]+/).forEach((c) => { const c1 = c.trim(); if (!c1) return; const ps = c1.replace(/\b(uma?|dois|duas|tr[eê]s) e mei([oa])\b/gi, '$1_e_mei$2').split(/\s+e\s+(?=\S)|\s+mais\s+(?=\S)/i).map((s) => s.replace(/_/g, ' ')); ps.forEach((s) => { if (s.trim()) push(s); }); });
    return out;
  };
  const nutri = (it, f) => {
    const g = grams(it, f); if (!f || !f.k || g == null) return null;
    const [kcal, p, c, fat, fib] = f.k.map((v) => ((v || 0) * g) / 100); return { kcal, p, c, fat, fib, g };
  };
  const total = (items, custom = []) => {
    const t = { kcal: 0, p: 0, c: 0, fat: 0, fib: 0, known: 0, est: 0, n: items.length };
    items.forEach((it) => { const f = find(it.foodId, custom), v = nutri(it, f); if (v) { t.known++; if (f.e) t.est++; ['kcal', 'p', 'c', 'fat', 'fib'].forEach((k) => (t[k] += v[k])); } });
    return t;
  };
  const LABEL = { good: 'Boa composição nutricional', mid: 'Pode ser melhorada', low: 'Menos equilibrada', none: 'Informação insuficiente para avaliar' };
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);

  const analyze = (meal, custom = [], objective = null) => {
    const items = meal.items || [], foods = items.map((it) => find(it.foodId, custom)), known = foods.filter(Boolean);
    const t = total(items, custom);
    const res = { level: 'none', label: LABEL.none, groups: {}, positives: [], improve: [], how: [], goal: '', total: t, unknown: items.filter((_, i) => !foods[i]).map((i) => i.name) };
    if (!known.length || known.length < items.length / 2) {
      res.improve.push(items.length ? 'Mais da metade dos itens não está na tabela de alimentos.' : 'Nenhum alimento foi informado.');
      res.how.push('Escolha os alimentos na busca ou cadastre os que faltam para receber uma análise.');
      return res;
    }
    const by = (g) => known.filter((f) => f.g.includes(g)), has = (g) => by(g).length > 0;
    Object.keys(GROUPS).forEach((g) => { if (has(g)) res.groups[g] = by(g).map((f) => f.n); });
    const solid = known.filter((f) => !(f.g.length === 1 && f.g[0] === 'B')), upf = known.filter((f) => f.nova === 4);
    const upShare = solid.length ? upf.length / Math.max(solid.length, upf.length) : 0;
    if (!solid.length) { // só café, chá etc.
      res.improve.push('Só há bebidas neste registro, então não dá para avaliar uma refeição.'); res.how.push('Se comeu algo junto, acrescente os alimentos.'); return res;
    }
    const main = ['Almoço', 'Jantar'].includes(meal.cat), veg = has('V') || has('F');
    const fibKnown = t.known === items.length;
    let score = 0;
    if (has('P')) { score += 2; res.positives.push(`Tem fonte de proteína: ${list([...new Set(by('P').map((f) => f.n.toLowerCase()))].slice(0, 3))}.`); }
    else { res.improve.push('Não aparece uma fonte de proteína.'); res.how.push(main ? 'Inclua ovos, frango, peixe, carne magra ou uma porção maior de feijão.' : 'Iogurte natural, ovo, queijo branco ou leite acrescentam proteína.'); }
    if (veg) { score += 2; res.positives.push(`Tem ${has('V') && has('F') ? 'vegetais e fruta' : has('V') ? 'vegetais' : 'fruta'}, que ajudam com fibras e variedade.`); }
    else { res.improve.push(main ? 'Não aparecem vegetais.' : 'Não aparece fruta nem vegetal.'); res.how.push(main ? 'Uma salada ou um legume cozido completaria o prato.' : 'Uma fruta combina bem com esse horário.'); }
    if (has('C')) { score += main ? 1 : 0.5; res.positives.push('Tem fonte de carboidrato, que fornece energia.'); }
    else if (main) res.improve.push('Não aparece uma fonte de carboidrato. Isso pode ser uma escolha sua, não um erro.');
    if (fibKnown && t.fib >= (main ? 7 : 3)) { score += 1; res.positives.push(`Boa presença de fibras: cerca de ${Math.round(t.fib)} g, em estimativa.`); }
    else if (fibKnown && t.fib < 2) res.how.push('Feijão, aveia, frutas com casca e integrais aumentam as fibras.');
    if (upShare === 0) { score += 1; res.positives.push('Os itens reconhecidos são pouco ou moderadamente processados.'); }
    else { if (upShare > 0.5) score -= 2; else score -= 0.5; res.improve.push(`${upf.length === 1 ? 'Um item é ultraprocessado' : `${upf.length} itens são ultraprocessados`}: ${list([...new Set(upf.map((f) => f.n.toLowerCase()))].slice(0, 3))}.`); res.how.push('Quando for prático, uma versão caseira ou menos processada deixa a refeição mais equilibrada.'); }
    if (by('G').filter((f) => f.nova >= 3 || /frit/i.test(f.n)).length >= 2) { score -= 1; res.improve.push('Há várias fontes de gordura na mesma refeição.'); res.how.push('Trocar um item frito por assado ou grelhado já reduz a gordura.'); }
    if (has('D') && !main) res.improve.push('Há itens com açúcar adicionado ou concentrado.');
    const need = main ? [5, 3] : [4, 2];
    res.level = score >= need[0] ? 'good' : score >= need[1] ? 'mid' : 'low';
    if (res.unknown.length) res.how.push(`Sem dados na tabela: ${list(res.unknown)}. A análise não considera ${res.unknown.length > 1 ? 'esses itens' : 'esse item'}.`);
    res.label = LABEL[res.level];
    const prot = has('P') ? 'A proteína presente ajuda na recuperação dos treinos' : 'Uma fonte de proteína ajudaria na recuperação dos treinos';
    res.goal = objective === 'perder' ? `${prot} e, com vegetais e fibras, costuma favorecer a saciedade. O que conta para o peso é o conjunto dos dias, não esta refeição.`
      : objective === 'ganhar' ? `${prot}. Para ganhar peso, a regularidade e a quantidade ao longo dos dias contam mais do que uma refeição.`
      : `${prot}. Uma refeição isolada não define seus resultados; o padrão das semanas é o que importa.`;
    return res;
  };
  FE.food = { GROUPS, LABEL, norm, search, parse, amount, portions, start, find, grams, nutri, total, analyze };
  if (typeof module !== 'undefined') module.exports = FE.food;
})(typeof window !== 'undefined' ? window : globalThis);
