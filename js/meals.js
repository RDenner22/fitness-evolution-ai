/* Alimentação: registro, favoritas, alimentos próprios e análise. */
(() => {
  const FE = window.FE, C = FE.calc, S = FE.store, U = FE.ui, F = FE.food, { icon, fmt, esc, nf, act, forms, inputs, card } = U;
  const CATS = ['Café da manhã', 'Lanche da manhã', 'Almoço', 'Lanche da tarde', 'Jantar', 'Ceia', 'Refeição livre', 'Outra'];
  const LV = { good: 'green', mid: 'violet', low: 'amber', none: 'ink2' };
  const custom = () => S.all('food');
  const objective = () => { const g = S.goal('weight'), w = S.all('weight').slice(-1)[0], c = w ? w.kg : S.settings().startWeight; return g == null || c == null || Math.abs(c - g) < 0.5 ? null : g < c ? 'perder' : 'ganhar'; };
  const analyze = (m) => F.analyze(m, custom(), objective());
  const catNow = () => { const h = new Date().getHours(); return h < 9 ? CATS[0] : h < 11 ? CATS[1] : h < 15 ? CATS[2] : h < 18 ? CATS[3] : h < 22 ? CATS[4] : CATS[5]; };
  let day = null, d = null; // d: refeição em edição
  const SZ = { P: 'Pequena', M: 'Média', G: 'Grande' }, IC = FE.fico;
  const plur = (u, q) => (q > 1 ? u.split(' ').map((w, k, a) => (w === 'de' || a[k - 1] === 'de' ? w : w === 'colher' ? 'colheres' : w + 's')).join(' ') : u);
  const qtyTxt = (i) => (i.qty ? (i.sz && SZ[i.sz] ? `${SZ[i.sz].toLowerCase()}, ${nf(i.qty)} g` : `${i.qty === 0.5 ? '½' : nf(i.qty, 2)} ${i.unit === 'g' || i.unit === 'ml' ? i.unit : plur(i.unit, i.qty)}`) : 'sem quantidade');
  const shortN = (i) => (FE.MEAL.SHORT[i.foodId] || i.name).toLowerCase(), foodsTxt = (l) => l.map(shortN).join(', ');
  const icons = (l, n = 5) => `<span class="fis">${l.slice(0, n).map((x) => IC.tile(x.name, F.find(x.foodId, custom()), 22)).join('')}${l.length > n ? `<small>+${l.length - n}</small>` : ''}</span>`;
  const macros = (t) => `<dl class="mac"><div><dt>Calorias</dt><dd>${nf(t.kcal)} kcal</dd></div><div><dt>Proteínas</dt><dd>${nf(t.p)} g</dd></div><div><dt>Carboidratos</dt><dd>${nf(t.c)} g</dd></div><div><dt>Gorduras</dt><dd>${nf(t.fat)} g</dd></div></dl>`;
  const partial = (t) => (t.known ? ((t.known < t.n ? `Estimativa parcial: ${t.known} de ${t.n} itens têm quantidade e valores na tabela.` : 'Estimativa com valores da Tabela TACO (Unicamp) e dos alimentos que você cadastrou. Porções são aproximadas.') + (t.est ? ' Comidas fora da tabela usam médias aproximadas.' : '')) : 'Sem estimativa: faltam quantidades ou valores nutricionais.');
  FE.meals = { analyze, CATS, custom };

  const dref = (x) => (C.diffDays(x, C.today()) < 2 ? fmt.ago(x) : fmt.d(x));
  /* um toque para repetir a última refeição do mesmo tipo */
  const again = (ms) => { if (day !== C.today() || ms.some((m) => m.cat === catNow())) return ''; const l = S.all('meal').filter((m) => m.cat === catNow() && m.items.length && m.date < day).pop(); return l ? `<button class="agn" data-a="repNow" data-v="${l.id}">${IC.cat(l.cat, 28)}<span><b>Repetir ${esc((IC.CAT[l.cat] || [])[1] || l.cat).toLowerCase()} de ${dref(l.date)}</b><small>${esc(foodsTxt(l.items))}</small></span>${icon('swap', 22)}</button>` : ''; };
  act.repNow = (id) => { const l = S.get(id), r = S.put({ type: 'meal', date: C.today(), time: U.nowTime(), cat: l.cat, name: l.name || '', items: l.items, note: '', photo: null }); U.toast('Refeição registrada', () => S.remove(r.id)); FE.hab.askMeal(r); };
  FE.views.alimentacao = () => {
    day = day || C.today(); const ms = S.all('meal').filter((m) => m.date === day), an = ms.map(analyze), tot = F.total(ms.flatMap((m) => m.items), custom()), favs = S.all('fav');
    const lv = ['good', 'mid', 'low', 'none'].map((k) => [k, an.filter((a) => a.level === k).length]).filter((x) => x[1]);
    const mainDone = ms.map((m) => C.toMin(m.time)).filter((x) => x != null).sort((a, b) => a - b), gap = mainDone.length > 1 ? Math.max(...mainDone.slice(1).map((x, i) => x - mainDone[i])) : null;
    const wk = C.range(C.addDays(C.today(), -6), C.today()), reg = new Set(S.all('meal').map((m) => m.date)), wn = wk.filter((x) => reg.has(x)).length;
    return `<h1>Alimentação</h1>${U.dayNav(day, 'mealDay')}
      <button class="btn wide" data-a="newMeal">${icon('plus', 20)} Registrar refeição</button>
      ${again(ms)}${favs.length ? `<div class="chips">${favs.map((f) => `<button data-a="useFav" data-v="${f.id}">${icon('star', 16)}${esc(f.name)}</button>`).join('')}</div>` : ''}
      ${ms.length ? card('Resumo do dia', `${tot.known ? `<div class="k violet">${macros(tot)}</div>` : ''}<p class="mut">${partial(tot)}</p>
        <div class="tl" aria-label="Horários das refeições">${ms.map((m, i) => `<i style="left:${(C.toMin(m.time) / 1440) * 100}%;background:var(--${LV[an[i].level]})" title="${esc(m.time)}"></i>`).join('')}<small>0h</small><small>12h</small><small>24h</small></div>
        <p>${fmt.pl(ms.length, 'refeição registrada', 'refeições registradas')}. ${lv.map(([k, n]) => `${n} com "${F.LABEL[k].toLowerCase()}"`).join('; ')}.</p><p class="mut">${gap && gap >= 360 ? `O maior intervalo entre registros foi de ${fmt.dur(gap)}. ` : ''}Você registrou refeições em ${wn} dos últimos 7 dias. O padrão da semana diz mais do que uma refeição isolada.</p>`) : U.empty(day === C.today() ? 'Nenhuma refeição registrada hoje.' : 'Nenhuma refeição registrada neste dia.')}
      ${ms.map((m, i) => `<div class="bw"><button class="meal" data-a="viewMeal" data-v="${m.id}">${IC.cat(m.cat, 28)}<div><small>${esc(m.time)}${m.name ? `, ${esc(m.cat)}` : ''}</small><b>${esc(m.name || m.cat)}</b>${m.items.length ? icons(m.items) : ''}<p>${esc(m.items.map((x) => x.name).join(', ')) || 'Sem alimentos informados'}</p><span class="bdg" style="--c:var(--${LV[an[i].level]})">${an[i].label}</span></div>${m.photo ? `<img data-photo="${esc(m.photo)}" alt="">` : ''}</button>${U.bin(m.id, m.name || m.cat)}</div>`).join('')}
      <button class="btn ghost wide" data-a="myFoods">Meus alimentos cadastrados</button>`;
  };
  act.mealDay = inputs.mealDay = (v) => { if (v && v <= C.today()) { day = v; FE.render(); } };
  FE.meals.setDay = (v) => (day = v);

  const report = (m) => { const a = analyze(m), li = (t, l, c) => (l.length ? `<h3><i class="sw" style="background:var(--${c})"></i>${t}</h3><ul class="bl">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''); return `<span class="bdg lg" style="--c:var(--${LV[a.level]})">${a.label}</span>
    <div class="grp">${['P', 'V', 'F', 'C', 'G', 'L', 'D'].filter((g) => a.groups[g]).map((g) => `<span>${F.GROUPS[g]}</span>`).join('')}</div>${li('O que foi positivo', a.positives, 'green')}${li('O que poderia melhorar', a.improve, 'amber')}${li('Como equilibrar', [...new Set(a.how)], 'violet')}${a.goal ? `<h3><i class="sw" style="background:var(--red)"></i>Em relação aos seus objetivos</h3><p>${esc(a.goal)}</p>` : ''}
    ${a.total.known ? `<h3>Estimativa</h3>${macros(a.total)}` : ''}<p class="mut">${partial(a.total)} Análise educativa, sem valor de avaliação nutricional.</p>`; };
  act.viewMeal = (id) => { const m = S.get(id); U.sheet(m.name || m.cat, `<p class="mut">${fmt.day(m.date)}, ${esc(m.time)}, ${esc(m.cat)}</p>${m.photo ? `<img class="ph" data-photo="${esc(m.photo)}" alt="Foto da refeição">` : ''}<ul class="its ii">${m.items.map((i) => `<li>${IC.tile(i.name, F.find(i.foodId, custom()), 22)}<span>${esc(i.name)}</span><em>${esc(qtyTxt(i))}</em></li>`).join('')}</ul>${m.note ? `<p>${esc(m.note)}</p>` : ''}${report(m)}
    <div class="fa"><button class="btn ghost" data-a="favMeal" data-v="${id}">${icon('star', 18)} Favoritar</button><button class="btn" data-a="editMeal" data-v="${id}">${icon('edit', 18)} Editar</button></div><button class="btn ghost danger wide" data-a="del" data-v="${id}">${icon('trash', 18)} Excluir refeição</button>`); FE.loadPhotos(document.getElementById('sheet')); };
  act.favMeal = (id) => { const m = S.get(id); U.formSheet('Salvar como favorita', 'fav', `<input type="hidden" name="meal" value="${id}">` + U.field('name', 'Nome da favorita', { value: m.name || m.cat, req: 1 }), { focus: '#f-name' }); };
  forms.fav = (v) => { const m = S.get(v.meal); if (!v.name.trim()) throw new U.FormError('Informe um nome.', 'name'); S.put({ type: 'fav', name: v.name.trim(), cat: m.cat, items: m.items }); U.closeSheet(); U.toast('Favorita salva'); };
  act.useFav = (id) => { const f = S.get(id); U.sheet(f.name, `<ul class="its ii">${f.items.map((i) => `<li>${IC.tile(i.name, F.find(i.foodId, custom()), 22)}<span>${esc(i.name)}</span><em>${esc(qtyTxt(i))}</em></li>`).join('')}</ul><button class="btn wide" data-a="addFav" data-v="${id}">Registrar ${day === C.today() ? 'agora' : 'em ' + fmt.d(day)}</button><div class="fa"><button class="btn ghost danger" data-a="del" data-v="${id}">Excluir favorita</button><button class="btn ghost" data-a="adjFav" data-v="${id}">Ajustar antes</button></div>`); };
  act.addFav = (id) => { const f = S.get(id), r = S.put({ type: 'meal', date: day, time: U.nowTime(), cat: f.cat, name: f.name, items: f.items, note: '', photo: null }); U.closeSheet(); U.toast('Refeição registrada', () => S.remove(r.id)); FE.hab.askMeal(r); };
  act.adjFav = (id) => { const f = S.get(id); d = fresh({ cat: f.cat, name: f.name, items: f.items.map((x) => ({ ...x })) }); editor(); };

  /* ---------- editor da refeição ---------- */
  let blob = null, thumb = null, meta = false, more = false;
  const fresh = (x) => ({ type: 'meal', date: day || C.today(), time: U.nowTime(), cat: catNow(), name: '', items: [], note: '', photo: null, ...x });
  act.newMeal = () => { d = fresh(); editor(); };
  act.editMeal = (id) => { d = JSON.parse(JSON.stringify(S.get(id))); editor(); };
  const pull = () => { const f = document.querySelector('[data-f=meal]'); if (f) ['cat', 'date', 'time', 'name', 'note'].forEach((k) => (d[k] = f.elements[k].value)); };
  const unitOpts = (f, cur) => [...new Set([...(f ? Object.keys(f.p) : ['unidade', 'porção']), 'g', 'ml', ...(cur ? [cur] : [])])];
  /* quantidade usada da última vez para o mesmo alimento; sem histórico, uma medida caseira */
  const lastItem = (id, name) => { const l = S.all('meal'); for (let i = l.length - 1; i >= 0; i--) { const x = l[i].items.find((y) => (id ? y.foodId === id : F.norm(y.name) === F.norm(name)) && y.qty); if (x) return x; } return null; };
  const mk = (name, f) => { const l = lastItem(f && f.id, name); return l ? { name, foodId: f ? f.id : null, qty: l.qty, unit: l.unit, ...(l.sz ? { sz: l.sz } : {}) } : { name, foodId: f ? f.id : null, ...F.start(f) }; };
  const mkx = (o, f) => (o.x.qty != null || o.x.sz ? { name: f ? f.n : o.text, foodId: f ? f.id : null, ...F.amount(o.x, f) } : mk(f ? f.n : o.text, f));
  const add = (list) => { d.items.push(...list); const q = document.getElementById('fq'); q.value = ''; items(); finder(''); };
  const usual = (cat) => { const m = new Map(); S.all('meal').slice(-120).filter((x) => !cat || x.cat === cat).forEach((x) => x.items.forEach((i) => { if (!i.foodId || !F.find(i.foodId, custom())) return; m.set(i.foodId, (m.get(i.foodId) || 0) + 1); })); return [...m].sort((a, b) => b[1] - a[1]).map(([id]) => id); };
  /* botões do prato: primeiro o que você costuma comer nesse horário, depois as sugestões */
  let tiles = [];
  let grp = 'sug';
  const GR = [['carnes', 'Carnes, ovos e peixes', 'bife', 'frango bife moida linguica peixe ovo ovofrito'], ['arroz', 'Arroz, feijão e massas', 'arroz', 'arroz feijao massa batata fritas cereal tapioca sopa'], ['verde', 'Saladas e legumes', 'salada', 'salada tomate legume'], ['fruta', 'Frutas', 'fruta', 'banana fruta'], ['lanche', 'Pães e lanches', 'sanduiche', 'pao sanduiche salgado pizza sushi'], ['leite', 'Leite, queijos e whey', 'queijo', 'leite iogurte queijo shaker'], ['beb', 'Bebidas', 'copo', 'copo cafe cerveja'], ['doce', 'Doces', 'doce', 'doce chocolate sorvete'], ['extra', 'Castanhas, óleos e outros', 'castanha', 'castanha oleo prato']].map(([id, t, i, l]) => ({ id, t, i, l: l.split(' ') }));
  const GS = { carnes: 'Carnes', arroz: 'Arroz e massas', verde: 'Saladas', leite: 'Leite e queijos', lanche: 'Lanches', extra: 'Outros' };
  const inGroup = (g) => { const fs = [...custom(), ...FE.FOODS], at = (f) => { const k = g.l.indexOf(IC.of(f.n, f)[0]); return k; }; return fs.filter((f) => at(f) >= 0).sort((a, b) => at(a) - at(b)).map((f) => f.id); };
  const tileHtml = (ids) => `<div class="fts">${ids.map((id) => { const f = F.find(id, custom()), on = d.items.some((i) => i.foodId === id); return f ? `<button type="button" data-a="tileFood" data-v="${esc(id)}" aria-pressed="${on}">${IC.tile(f.n, f, 30)}<span>${esc(FE.MEAL.SHORT[id] || f.n)}</span></button>` : ''; }).join('')}</div>`;
  const picker = () => { const cn = (IC.CAT[d.cat] || [])[1] || d.cat, chip = (id, t) => `<button type="button" data-a="foodGrp" data-v="${id}" aria-pressed="${grp === id}">${t}</button>`, g = GR.find((x) => x.id === grp);
    return `<p class="lb">Toque no que você comeu</p><div class="gps" id="gps" role="group" aria-label="Tipo de comida">${chip('sug', 'Sugestões')}${GR.map((x) => chip(x.id, GS[x.id] || x.t)).join('')}${chip('all', 'Todas')}</div>` + (grp === 'all' ? GR.map((x) => `<p class="lb gh">${x.t}</p>${tileHtml(inGroup(x))}`).join('') : g ? tileHtml(inGroup(g)) : `${tileHtml(tiles)}<button type="button" class="btn sec wide" data-a="foodGrp" data-v="all">Ver todas as comidas</button>`); };
  act.foodGrp = (id) => { grp = id; finder(''); const e = document.querySelector('#gps [aria-pressed=true]'), w = e.parentElement; w.scrollLeft = e.offsetLeft - w.offsetLeft - 60; const b = w.closest('.sb'), y = w.getBoundingClientRect().top - b.getBoundingClientRect().top; if (y < 0 || id === 'all') b.scrollTop += y - 40; };
  const setTiles = () => { grp = 'sug'; tiles = [...new Set([...usual(d.cat).slice(0, 6), ...(FE.MEAL.SUGGEST[d.cat] || [])])].slice(0, 12); };
  const repeatable = () => { const l = S.all('meal').filter((m) => m.cat === d.cat && m.items.length && m.id !== d.id).pop(); return [...(l ? [{ id: l.id, t: `Igual a ${dref(l.date)}`, l: l.items }] : []), ...S.all('fav').map((f) => ({ id: f.id, t: f.name, l: f.items }))]; };
  let found = [];
  const amt = (o, f) => { const i = mkx(o, f); return i.qty ? qtyTxt(i) : ''; };
  const finder = (v) => {
    const fr = document.getElementById('fr'), q = v.trim();
    if (!q) { const og = document.getElementById('gps'), gx = og ? og.scrollLeft : 0; found = []; const rp = d.items.length ? [] : repeatable();
      fr.innerHTML = (rp.length ? `<div class="rep">${rp.slice(0, 3).map((r) => `<button type="button" data-a="repMeal" data-v="${r.id}">${icon('swap', 20)}<span><b>${esc(r.t)}</b><small>${esc(foodsTxt(r.l))}</small></span></button>`).join('')}</div>` : '') + picker(); if (gx) document.getElementById('gps').scrollLeft = gx; return; }
    const was = found; found = F.parse(q, custom()).map((o, k) => ({ ...o, n: was[k] && was[k].text === o.text ? was[k].n : 0 }));
    if (found.length > 1) { fr.innerHTML = `<ul class="res multi">${found.map((o, k) => { const f = o.foods[o.n || 0]; return `<li>${IC.tile(f ? f.n : o.q, f, 24)}<span><b>${esc(f ? f.n : o.text)}</b><small>${f ? esc(amt(o, f)) : 'não encontrado, entra como texto'}</small></span>${o.foods.length > 1 ? `<button type="button" class="lk" data-a="swapFound" data-v="${k}" aria-label="Trocar ${esc(f.n)}">Trocar</button>` : ''}</li>`; }).join('')}</ul><button type="button" class="btn sec wide" data-a="addMulti">Adicionar ${found.length} alimentos</button>`; return; }
    const o = found[0], l = o ? F.search(o.q, custom(), 6) : [], ql = o ? o.q : q;
    fr.innerHTML = `<ul class="res">${l.map((f) => `<li><button type="button" data-a="pickFood" data-v="${esc(f.id)}">${IC.tile(f.n, f, 24)}<span><b>${esc(f.n)}</b><small>${esc(amt(o, f))}</small></span>${icon('plus', 20)}</button></li>`).join('')}<li><button type="button" data-a="pickFree"><span>Usar "${esc(ql)}" como texto</span></button></li><li><button type="button" data-a="newFood"><span>Cadastrar com dados do rótulo</span></button></li></ul>`;
  };
  inputs.foodQ = (v) => finder(v);
  act.pickFood = (id) => { const f = F.find(id, custom()); add([mkx(found[0], f)]); document.getElementById('fq').focus(); };
  act.pickFree = () => { const o = found[0], q = document.getElementById('fq').value.trim(); add([{ name: o ? o.q : q, foodId: null, qty: o && o.x.qty != null ? o.x.qty : null, unit: o && o.x.qty != null ? o.x.unit || 'unidade' : null }]); };
  act.swapFound = (k) => { const o = found[+k]; o.n = ((o.n || 0) + 1) % o.foods.length; finder(document.getElementById('fq').value); };
  const addFound = () => { const l = found.map((o) => mkx(o, o.foods[o.n || 0] || null)); add(l); return l.length; };
  act.addMulti = () => addFound();
  act.tileFood = (id) => { const k = d.items.findIndex((i) => i.foodId === id); if (k >= 0) { d.items.splice(k, 1); items(); finder(''); } else { const f = F.find(id, custom()); add([mk(f.n, f)]); } };
  act.repMeal = (id) => { const r = S.get(id); add(r.items.map((x) => ({ ...x }))); };
  act.mealCat = (c) => { document.querySelector('[data-f=meal]').elements.cat.value = c; pull(); setTiles(); document.getElementById('cats').innerHTML = catBar(); preview(); if (!document.getElementById('fq').value) finder(''); };
  const catBar = () => CATS.map((c) => `<button type="button" data-a="mealCat" data-v="${c}" aria-pressed="${c === d.cat}" aria-label="${c}">${IC.cat(c, 24)}<span>${c === 'Lanche da manhã' ? 'Lanche manhã' : c === 'Lanche da tarde' ? 'Lanche tarde' : IC.CAT[c][1]}</span></button>`).join('');
  const whenTxt = () => `${fmt.day(d.date)}, ${d.time}`;
  const gr = (i) => { const g = F.grams(i, F.find(i.foodId, custom())); const f = F.find(i.foodId, custom()), v = f && F.nutri(i, f), kc = v ? `${nf(v.kcal)} kcal` : ''; return !i.qty ? 'sem quantidade' : [g && i.unit !== 'ml' && (i.unit !== 'g' || i.sz) ? `cerca de ${nf(g)} g` : '', kc].filter(Boolean).join(', '); };
  const det = new WeakSet(); // itens com a medida detalhada aberta
  const items = () => {
    document.getElementById('items').innerHTML = (d.items.length ? '<p class="lb">No prato</p>' : '') + d.items.map((i, n) => {
      const f = F.find(i.foodId, custom()), p = F.portions(f), nm = esc(i.name), easy = p && !det.has(i) && i.sz;
      const top = `<div class="r1">${IC.tile(i.name, f, 26)}<span><b>${nm}</b><small id="ig${n}">${gr(i)}</small></span><button type="button" class="ib" data-a="rmItem" data-v="${n}" aria-label="Remover ${nm}">${icon('x', 18)}</button></div>`;
      if (easy) return `<div class="fit">${top}<div class="szs" role="group" aria-label="Porção de ${nm}">${Object.entries(SZ).map(([k, t]) => `<button type="button" data-a="itSz" data-v="${n}|${k}" aria-pressed="${i.sz === k}">${t}</button>`).join('')}<button type="button" class="adj" data-a="itDet" data-v="${n}" aria-label="Informar a quantidade exata de ${nm}">${icon('edit', 18)}</button></div></div>`;
      return `<div class="fit">${top}<div class="r2"><button type="button" data-a="itQty" data-v="${n}|-1" aria-label="Diminuir quantidade de ${nm}">${icon('minus', 20)}</button><input id="iq${n}" inputmode="decimal" autocomplete="off" data-i="itQtyIn" data-k="${n}" value="${i.qty == null ? '' : nf(i.qty, 2).replace('.', '')}" placeholder="–" aria-label="Quantidade de ${nm}"><button type="button" data-a="itQty" data-v="${n}|1" aria-label="Aumentar quantidade de ${nm}">${icon('plus', 20)}</button><select id="iu${n}" data-c="itUnit" data-k="${n}" aria-label="Medida de ${nm}">${unitOpts(f, i.unit).map((u) => `<option value="${esc(u)}"${u === i.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select></div>${p ? `<button type="button" class="lk" data-a="itEasy" data-v="${n}">Usar pequena, média ou grande</button>` : ''}</div>`;
    }).join('');
    preview();
  };
  act.itSz = (v) => { const [n, k] = v.split('|'), i = d.items[+n]; i.sz = k; i.unit = 'g'; i.qty = F.portions(F.find(i.foodId, custom()))[k]; items(); };
  act.itDet = (n) => { det.add(d.items[+n]); items(); };
  act.itEasy = (n) => { det.delete(d.items[+n]); act.itSz(`${n}|M`); };
  const preview = () => {
    const p = document.getElementById('pv'), b = document.getElementById('msave'), n = d.items.length; if (!p) return; b.textContent = n ? `Salvar ${fmt.pl(n, 'alimento', 'alimentos')}` : 'Salvar refeição';
    d.items.forEach((i, k) => { const e = document.getElementById('ig' + k); if (e) e.textContent = gr(i); }); if (!n) { p.innerHTML = ''; return; } const a = analyze(d), t = a.total, main = ['Almoço', 'Jantar'].includes(d.cat), miss = a.level === 'none' ? [] : [!a.groups.P && 'proteína', !(a.groups.V || a.groups.F) && (main ? 'vegetais' : 'fruta')].filter(Boolean);
    p.innerHTML = `<span><b>${t.known ? nf(t.kcal) : '–'}</b> kcal</span><span><b>${t.known ? nf(t.p) : '–'}</b> g de proteína</span><small>${t.known < n ? `Estimativa com ${t.known} de ${n} itens` : 'Estimativa'}${miss.length ? `. Ainda sem ${miss.join(' e ')}` : ''}</small>`;
  };
  act.itQty = (v) => { const [n, s] = v.split('|').map(Number), i = d.items[n]; delete i.sz; const g = i.unit === 'g' || i.unit === 'ml'; if (i.qty == null) { i.qty = 1; i.unit = i.unit || document.getElementById('iu' + n).value; if (i.unit === 'g' || i.unit === 'ml') i.qty = 100; } else { const st = g ? 10 : s < 0 && i.qty <= 1 ? 0.5 : i.qty < 1 ? 0.5 : 1; i.qty = Math.min(5000, Math.max(g ? 5 : 0.5, Math.round((i.qty + s * st) * 100) / 100)); } document.getElementById('iq' + n).value = nf(i.qty, 2).replace('.', ''); preview(); };
  inputs.itQtyIn = (v, el) => { const n = C.num(v), i = d.items[+el.dataset.k]; delete i.sz; const ok = !v.trim() || (n > 0 && n <= 5000); el.classList.toggle('bad', !ok); if (ok) { i.qty = v.trim() ? n : null; i.unit = document.getElementById('iu' + el.dataset.k).value; } preview(); };
  inputs.itUnit = (v, el) => { const i = d.items[+el.dataset.k], f = F.find(i.foodId, custom()), g = F.grams(i, f), was = i.unit; delete i.sz; i.unit = v; if (i.qty != null) { if (v === 'g' || v === 'ml') i.qty = was === 'g' || was === 'ml' ? i.qty : g ? Math.round(g) : 100; else if (was === 'g' || was === 'ml') i.qty = f && f.p[v] ? Math.max(0.5, Math.round((i.qty / f.p[v]) * 2) / 2) : 1; } items(); };
  act.rmItem = (n) => { d.items.splice(+n, 1); items(); finder(document.getElementById('fq').value); };
  inputs.mealMeta = () => { pull(); document.getElementById('when').textContent = whenTxt(); preview(); if (!document.getElementById('fq').value) finder(''); };
  const photoBox = () => { document.getElementById('phb').innerHTML = `<label class="ib cam" aria-label="${thumb || d.photo ? 'Trocar foto' : 'Adicionar foto'}">${thumb ? `<img src="${thumb}" alt="">` : d.photo ? `<img data-photo="${esc(d.photo)}" alt="">` : icon('cam', 26)}<input type="file" id="photo" accept="image/*" data-c="photo"></label>`; document.getElementById('rmph').hidden = !(thumb || d.photo); FE.loadPhotos(document.getElementById('phb')); };
  const editor = (keep) => { if (!keep) { blob = null; thumb = null; meta = more = false; } setTiles(); U.sheet(d.id ? 'Editar refeição' : 'Registrar refeição', `<form data-f="meal" data-id="${d.id || ''}" novalidate>
    <input type="hidden" name="cat" id="f-cat" value="${esc(d.cat)}"><div class="cats" id="cats" role="group" aria-label="Qual refeição?">${catBar()}</div>
    <div class="srch"><label class="fld" for="fq"><span class="vh">Escreva o que comeu</span><input id="fq" autocomplete="off" enterkeyhint="done" data-i="foodQ" placeholder="Ou escreva: 2 ovos, 1 pão francês"></label><div id="phb"></div></div><button type="button" class="lk" id="rmph" data-a="rmPhoto" hidden>Remover foto</button>
    <div id="fr"></div><div id="items"></div>
    <details class="meta"${meta ? ' open' : ''}><summary>${icon('clock', 18)}<span id="when">${esc(whenTxt())}</span><em>Mudar</em></summary><div class="g2">${U.field('date', 'Data', { type: 'date', value: d.date, attrs: `max="${C.today()}" data-c="mealMeta"` })}${U.field('time', 'Horário', { type: 'time', value: d.time, attrs: 'data-c="mealMeta"' })}</div></details>
    <details class="meta"${more || d.name || d.note ? ' open' : ''}><summary>${icon('edit', 18)}<span>Mais detalhes</span></summary>${U.field('name', 'Nome da refeição', { value: d.name })}${U.field('note', 'Observações', { type: 'area', value: d.note })}</details>
    ${d.id ? `<button type="button" class="lk danger" data-a="del" data-v="${d.id}">Excluir refeição</button>` : ''}<p class="err" role="alert" hidden></p>
    <div class="svb"><div id="pv" class="pv"></div><button class="btn wide" id="msave" type="submit">Salvar refeição</button></div></form>`); items(); finder(''); photoBox(); const on = document.querySelector('#cats [aria-pressed=true]'); if (on) on.parentElement.scrollLeft = on.offsetLeft - 60; };
  act.rmPhoto = () => { if (d.photo) d.oldPhoto = d.photo; d.photo = null; blob = null; thumb = null; photoBox(); };
  inputs.photo = async (_, el) => { const f = el.files[0]; if (!f) return; blob = await U.shrink(f); if (thumb) URL.revokeObjectURL(thumb); thumb = URL.createObjectURL(blob); photoBox(); };
  forms.meal = async (v) => {
    if (document.getElementById('fq').value.trim() && found.length) { addFound(); return U.toast('Adicionado. Confira o prato e salve'); }
    if (document.querySelector('#items .bad')) throw new U.FormError('Confira as quantidades.');
    U.needDate(v.date); if (C.toMin(v.time) == null) throw new U.FormError('Informe o horário.', 'time'); if (!d.items.length && !v.note.trim() && !blob && !d.photo) throw new U.FormError('Adicione pelo menos um alimento, uma observação ou uma foto.');
    pull(); d.name = d.name.trim(); d.items.forEach((i) => { if (i.qty == null) i.unit = null; }); let old = d.oldPhoto; delete d.oldPhoto; if (blob) { const p = await S.photos.put(blob); old = old || d.photo; d.photo = p; blob = null; }
    const r = S.put(d); if (old) S.photos.del(old); day = r.date; FE.render(); act.viewMeal(r.id); FE.hab.askMeal(r, true);
  };

  /* ---------- alimentos do usuário ---------- */
  const foodForm = (f, back) => U.formSheet(f && f.id ? 'Editar alimento' : 'Cadastrar alimento', 'food', `<p class="mut">Copie do rótulo os valores por 100 g ou 100 ml. Deixe em branco o que não souber.</p><input type="hidden" name="back" value="${back ? 1 : ''}">` + U.field('n', 'Nome', { value: f && f.n }) + `<div class="g2">${[['kcal', 'Calorias', 'kcal', 0], ['p', 'Proteínas', 'g', 1], ['c', 'Carboidratos', 'g', 2], ['g', 'Gorduras', 'g', 3], ['fib', 'Fibras', 'g', 4]].map(([k, l, u, i]) => U.field('k_' + k, l, { type: 'num', unit: u, value: f && f.k ? f.k[i] : null })).join('')}${U.field('por', 'Peso de uma porção', { type: 'num', unit: 'g', value: f && f.p ? f.p['porção'] : null })}</div><p class="lb">Este alimento é fonte de</p><div class="cks">${Object.entries(F.GROUPS).map(([k, t]) => `<label><input type="checkbox" name="gr_${k}"${f && f.g && f.g.includes(k) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>` + U.field('nova', 'Grau de processamento', { type: 'select', value: f ? f.nova : 4, options: [[1, 'In natura ou caseiro'], [2, 'Ingrediente culinário'], [3, 'Processado'], [4, 'Ultraprocessado']] }), { id: f && f.id });
  act.newFood = () => { const q = document.getElementById('fq'); pull(); foodForm({ n: q ? q.value.trim() : '' }, true); };
  act.addFood = () => foodForm(null); act.editFood = (id) => foodForm(S.get(id));
  act.myFoods = () => U.sheet('Meus alimentos', (custom().length ? `<ul class="list">${custom().map((f) => U.row('food', 'violet', f.n, f.k ? `${nf(f.k[0])} kcal em 100 g` : 'Sem valores nutricionais', '', 'editFood', f.id)).join('')}</ul>` : U.empty('Cadastre whey, marcas e receitas que você usa com frequência.')) + `<button class="btn wide" data-a="addFood">${icon('plus', 20)} Cadastrar alimento</button>`);
  forms.food = (v, id) => { if (!v.n.trim()) throw new U.FormError('Informe o nome do alimento.', 'n'); const k = [['k_kcal', 'as calorias', 950], ['k_p', 'as proteínas', 100], ['k_c', 'os carboidratos', 100], ['k_g', 'as gorduras', 100], ['k_fib', 'as fibras', 100]].map(([f, l, m]) => U.optNum(v[f], l, 0, m, f)); if (k[0] == null && k.some((x) => x != null)) throw new U.FormError('Para usar os outros valores, informe também as calorias.', 'k_kcal'); const g = Object.keys(F.GROUPS).filter((x) => v['gr_' + x]), por = U.optNum(v.por, 'o peso da porção', 0.5, 2000, 'por');
    const r = S.put({ ...(id ? S.get(id) : {}), type: 'food', n: v.n.trim(), k: k[0] == null ? null : k, g, nova: +v.nova, p: por ? { 'porção': por } : {} }); if (v.back && d) { editor(true); add([mk(r.n, r)]); } else { U.closeSheet(); U.toast('Alimento salvo'); } };
})();
