/* Peças de interface: formatação, ícones, janelas, avisos, formulários e eventos. */
(() => {
  const FE = (window.FE = window.FE || {}), C = FE.calc, { esc, nf } = FE.charts;
  const I = {
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', gym: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', food: 'M7 3v8a2 2 0 004 0V3M9 13v8M17 3c-2 1-3 4-3 7s1 4 3 4v7z', heart: 'M12 20s-7-4.6-9-9c-1.3-3 .6-7 4.200-7C9.600 4 11 5.500 12 7c1-1.500 2.400-3 4.800-3 3.600 0 5.500 4 4.200 7-2 4.400-9 9-9 9z', chart: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7',
    cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 104 0 2 2 0 10-4 0M6 17a2 2 0 104 0 2 2 0 10-4 0', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 12.500l4.500 4.500L19 7', x: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', up: 'M12 19V6M6 11l6-6 6 6', down: 'M12 5v13M6 13l6 6 6-6',
    water: 'M12 3s7 7.500 7 12a7 7 0 01-14 0c0-4.500 7-12 7-12z', moon: 'M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z', run: 'M13 5a1.500 1.500 0 103 0 1.500 1.500 0 10-3 0M7 10l4-2 3 3 3 1M11 8l-1 6 4 2v5M10 14l-2 3H4', scale: 'M4 4h16v16H4zM8 9a5 5 0 018 0l-3 2h-2z', edit: 'M4 20h4L19 9l-4-4L4 16z', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', dots: 'M5 12h.010M12 12h.010M19 12h.010', swap: 'M4 8h13l-3-3M20 16H7l3 3', clock: 'M12 7v5l3 2M3.500 12a8.500 8.500 0 1017 0 8.500 8.500 0 10-17 0', star: 'M12 4l2.500 5 5.500.8-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.500-.8z', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM9 13a3 3 0 106 0 3 3 0 10-6 0', file: 'M6 3h8l4 4v14H6zM14 3v4h4', same: 'M5 9h14M5 15h14', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM9 12a3 3 0 106 0 3 3 0 10-6 0',
  };
  /* ícones ilustrados: traço grosso, miolo translúcido e um detalhe cheio */
  const BIG = {
    peso: '<rect class="f" x="6" y="8" width="36" height="33" rx="10"/><path class="s" d="M14 24a10 10 0 0120 0z"/><path d="M24 24l4.500-6"/><path d="M17 33h14" opacity=".6"/>',
    agua: '<path class="f" d="M24 4.500C31.500 13 37 19.500 37 27.500a13 13 0 01-26 0C11 19.500 16.500 13 24 4.500z"/><path class="s n" d="M12 28.500c4-3.200 8-3.200 12 0s8 3.200 12 0a12 11.500 0 01-24 0z"/><path d="M17.500 24c.5-3 2-5.500 4-8" opacity=".75"/>',
    refeicao: '<circle class="f" cx="24" cy="24" r="10.500"/><circle class="s n" cx="24" cy="24" r="5.500"/><path d="M5 9v7a4 4 0 008 0V9M9 9v30M43 39V9c-4.500 2.500-6 9-5 17h5"/>',
    sono: '<path class="f" d="M37 30.500A16 16 0 1119.500 9.500 12.500 12.500 0 0037 30.500z"/><path d="M28 8h9l-9 10h9"/><path d="M38 21h5l-5 5.500h5" opacity=".7"/>',
    cardio: '<path class="f" d="M24 41S6 31 6 18.500A9.500 9.500 0 0124 14a9.500 9.500 0 0118 4.500C42 31 24 41 24 41z"/><path class="w" d="M8 25h8l3.500-7 5.500 13 4-9 2 3h9"/>',
    medidas: '<path class="f" d="M6 23a14 14 0 0128 0v15H20A14.500 14.500 0 016 23z"/><circle class="s" cx="20" cy="23" r="5.500"/><path d="M34 38h9v-6M20 38v-4M25 38v-3M30 38v-4M38.500 38v-3"/>',
  };
  /* ícones das metas de marcar: item riscado, escolhido pelo nome */
  Object.assign(BIG, {
    acucar: '<path class="f" d="M24 7l14 7.500v17L24 39l-14-7.500v-17z"/><path d="M10 14.500L24 22l14-7.500M24 22v17"/><path class="cut" d="M7 42L42 6"/><path class="no" d="M7 42L42 6"/>',
    refri: '<path class="f" d="M16 6h16l4 5v26l-4 5H16l-4-5V11z"/><path d="M12 12h24M12 36h24"/><path class="s" d="M12 20h24v9H12z"/><path class="cut" d="M6 42L42 7"/><path class="no" d="M6 42L42 7"/>',
  });
  const habitIcon = (name, s = 26) => { const n = String(name).toLowerCase(), k = /a[cç][uú]car|doce/.test(n) ? 'acucar' : /refri|coca|guaran/.test(n) ? 'refri' : null; return k ? big(k, s) : ''; };
  const big = (n, s = 42) => `<svg class="bi" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${BIG[n]}</svg>`;
  const icon = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'dots' ? 3 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const fmt = {
    kg: (v, d = 2) => (v == null ? '–' : `${nf(v, d)} kg`), sign: (v, d = 1) => (v == null ? '–' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v), d)}`),
    d: (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}`, dl: (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`,
    day: (iso) => { const n = C.diffDays(iso, C.today()); return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : n === -1 ? 'Amanhã' : `${WD[C.parse(iso).getDay()]}, ${fmt.d(iso)}`; },
    full: (iso) => { const d = C.parse(iso); return `${['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][d.getDay()]}, ${d.getDate()} de ${MO[d.getMonth()]}`; },
    ago: (iso) => { const n = C.diffDays(iso, C.today()); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`; },
    dur: (m) => (m == null ? '–' : m < 60 ? `${Math.round(m)}min` : `${Math.floor(Math.round(m) / 60)}h${C.pad(Math.round(m) % 60)}`),
    sec: (s) => `${Math.floor(s / 60)}:${C.pad(Math.floor(s % 60))}`, ml: (v) => (v == null ? '–' : v >= 1000 ? `${nf(v / 1000, 2)} L` : `${nf(v)} ml`),
    pl: (n, one, many) => `${nf(n)} ${n === 1 ? one : many}`,
    set: (s) => (s ? `${s.w ? nf(s.w, 2) + ' kg × ' : ''}${s.r}${s.w ? '' : ' repetições'}` : '–'),
  };
  /* reduz a foto e descarta metadados, como a localização */
  const shrink = async (file) => { const url = URL.createObjectURL(file); try { const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82)); if (!b) throw 0; return b; } catch (e) { throw new Error('Não consegui abrir essa imagem. Tente uma foto em JPG ou PNG'); } finally { URL.revokeObjectURL(url); } };
  const nowTime = () => { const d = new Date(); return `${C.pad(d.getHours())}:${C.pad(d.getMinutes())}`; };

  /* ---------- formulários ---------- */
  const field = (name, label, o = {}) => {
    const id = o.id || 'f-' + name, v = o.value == null ? '' : typeof o.value === 'number' ? nf(o.value, 3).replace(/\./g, '') : o.value;
    const a = `id="${id}" name="${name}" ${o.req ? 'required' : ''} ${o.attrs || ''}`;
    const inp = o.type === 'select' ? `<select ${a}>${o.options.map((x) => { const [k, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${String(k) === String(o.value) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`
      : o.type === 'area' ? `<textarea ${a} rows="2" placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`
      : `<input ${a} type="${o.type === 'num' ? 'text' : o.type || 'text'}" ${o.type === 'num' ? 'inputmode="decimal" autocomplete="off"' : ''} value="${esc(v)}" placeholder="${esc(o.ph || '')}">`;
    return `<label class="fld" for="${id}"><span>${esc(label)}</span>${inp}${o.unit ? `<i>${esc(o.unit)}</i>` : ''}</label>`;
  };
  const seg = (name, value, opts) => `<div class="seg" role="radiogroup">${opts.map(([k, t]) => `<label><input type="radio" name="${name}" value="${esc(k)}"${String(k) === String(value) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  class FormError extends Error { constructor(m, f) { super(m); this.field = f; } }
  const needNum = (v, label, min, max, f) => { const n = C.num(v); if (n == null) throw new FormError(`Informe ${label} em números.`, f); if (n < min || n > max) throw new FormError(`Confira ${label}: use um valor entre ${nf(min, 2)} e ${nf(max, 2)}.`, f); return n; };
  const optNum = (v, label, min, max, f) => (String(v == null ? '' : v).trim() === '' ? null : needNum(v, label, min, max, f));
  const needDate = (v, f = 'date') => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '') || v < '2000-01-01') throw new FormError('Informe uma data válida.', f); if (v > C.today()) throw new FormError('A data não pode estar no futuro.', f); return v; };

  /* ---------- janela inferior ---------- */
  const dlg = () => document.getElementById('sheet');
  let onClose = null, returnTo = null;
  const sheet = (title, body, o = {}) => { host(document.body);
    const d = dlg(); onClose = o.onClose || null; if (!d.open) returnTo = document.activeElement;
    d.innerHTML = `<header><h2 tabindex="-1" autofocus>${esc(title)}</h2><button class="ib" data-a="closeSheet" aria-label="Fechar">${icon('x')}</button></header><div class="sb">${body}</div>`;
    if (!d.open) d.showModal(); d.scrollTop = 0; d.querySelector('.sb').scrollTop = 0; FE.charts.mount(d); if (o.focus) { const el = d.querySelector(o.focus); if (el) { el.focus(); if (el.select) el.select(); } }
  };
  const closeSheet = () => { const d = dlg(); if (d.open) d.close(); };
  const formSheet = (title, name, fields, o = {}) => sheet(title, `<form data-f="${name}" data-id="${esc(o.id || '')}" novalidate>${fields}<p class="err" role="alert" hidden></p><div class="fa">${o.id ? `<button type="button" class="btn ghost danger" data-a="del" data-v="${esc(o.id)}">Excluir</button>` : ''}<button class="btn" type="submit">${esc(o.submit || 'Salvar')}</button></div></form>`, o);

  /* ---------- avisos ---------- */
  /* com uma janela aberta, só o que está dentro dela aceita toque: o aviso muda de lugar junto */
  const host = (to) => { const t = document.getElementById('toast'); if (!t || t.parentElement === to) return; const on = !t.hidden && t.innerHTML; to.append(t); try { if (on && t.showPopover) t.showPopover(); } catch (e) { /* sem popover */ } };
  let tt; const toast = (msg, undo) => { const t = document.getElementById('toast'); host(dlg().open ? dlg() : document.body); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Desfazer</button>' : ''}`; t.hidden = false; try { if (t.showPopover) { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } } catch (e) { /* sem popover, fica na página */ } clearTimeout(tt); if (undo) t.querySelector('button').onclick = () => { t.hidden = true; undo(); }; tt = setTimeout(() => (t.hidden = true), undo ? 8000 : 2600); };
  const confirmSheet = (title, text, label, fn) => { sheet(title, `<p class="lead">${esc(text)}</p><div class="fa"><button class="btn ghost" data-a="closeSheet">Cancelar</button><button class="btn dangerbg" id="confirm-yes">${esc(label)}</button></div>`); document.getElementById('confirm-yes').onclick = () => { closeSheet(); fn(); }; };

  /* ---------- eventos ---------- */
  const act = {}, forms = {}, inputs = {};
  const guard = (fn) => { try { const r = fn(); if (r && r.catch) r.catch(fail); } catch (e) { fail(e); } };
  const fail = (e) => { if (!(e instanceof FormError)) console.error(e); toast(e && e.message ? e.message : 'Algo não funcionou. Tente de novo.'); };
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; if (el.dataset.a in act) { if (el.tagName === 'A') e.preventDefault(); guard(() => act[el.dataset.a](el.dataset.v, el, e)); } });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-a]')) { e.preventDefault(); guard(() => act[e.target.dataset.a](e.target.dataset.v, e.target, e)); } });
  document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.i; if (k && inputs[k]) guard(() => inputs[k](e.target.value, e.target, e)); });
  document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.c; if (k && inputs[k]) guard(() => inputs[k](e.target.value, e.target, e)); });
  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); if (f.dataset.busy) return; f.dataset.busy = 1;
    const err = f.querySelector('.err'); if (err) err.hidden = true;
    try { await forms[f.dataset.f](Object.fromEntries(new FormData(f)), f.dataset.id || null, f); }
    catch (x) { if (!(x instanceof FormError)) console.error(x); if (err) { err.textContent = x.message || 'Não foi possível salvar.'; err.hidden = false; const el = x.field && f.elements[x.field]; if (el && el.focus) el.focus(); } else fail(x); }
    delete f.dataset.busy;
  });
  document.addEventListener('focusin', (e) => { if (e.target.matches('.ct input')) setTimeout(() => e.target.select && e.target.select(), 0); });
  act.closeSheet = closeSheet;
  act.del = (id) => { const r = FE.store.remove(id); closeSheet(); if (r) { toast('Registro excluído', () => FE.store.restore(r)); if (r.photo) setTimeout(() => { if (!FE.store.get(id)) FE.store.photos.del(r.photo); }, 9000); } };

  const card = (title, body, o = {}) => `<section class="card ${o.cls || ''}">${title ? `<header><h2>${title}</h2>${o.right || ''}</header>` : ''}${body}</section>`;
  const link = (t, a, v = '') => `<button class="lk" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
  /* lixeira ao lado de cada registro: um toque exclui, com Desfazer */
  const BIN = new Set(['editWater', 'editSleep', 'editCardio', 'editWeight', 'editMeasure', 'editFood', 'viewWorkout', 'openWorkout', 'viewMeal', 'histHabit', 'goPhotos']);
  const bin = (id, name) => `<button type="button" class="bin" data-a="bin" data-v="${esc(id)}" aria-label="Excluir ${esc(name)}">${icon('trash', 20)}</button>`;
  const GONE = { workout: 'Treino excluído', meal: 'Refeição excluída', water: 'Água excluída', sleep: 'Sono excluído', cardio: 'Cardio excluído', weight: 'Pesagem excluída', measure: 'Medidas excluídas', food: 'Alimento excluído', habitlog: 'Marcação excluída' };
  act.bin = (id, el) => {
    const r = FE.store.get(id); if (!r) return; if (r.type === 'photo') return act.phDel(id);
    if (r.type === 'workout') FE.wk.drop(id);
    const li = el && el.closest('#sheet li'), ul = li && li.parentElement, nx = li && li.nextSibling; if (li) li.remove();
    FE.store.remove(id);
    toast(GONE[r.type] || 'Registro excluído', () => { FE.store.restore(r); if (ul && ul.isConnected) ul.insertBefore(li, nx && nx.parentNode === ul ? nx : null); });
    if (r.photo) setTimeout(() => { if (!FE.store.get(id)) FE.store.photos.del(r.photo); }, 9000);
  };
  const row = (ic, color, title, sub, right, a, v) => `<li><button data-a="${a}" data-v="${esc(v)}"><i class="dot" style="--c:var(--${color})">${icon(ic, 18)}</i><span><b>${esc(title)}</b><small>${esc(sub)}</small></span><em>${esc(right)}</em></button>${BIN.has(a) ? bin(v, `${title}, ${sub}`) : ''}</li>`;
  const empty = (t, btn = '') => `<div class="nodata"><p>${esc(t)}</p>${btn}</div>`;
  const subnav = (items, cur) => `<nav class="sub">${items.map(([k, t]) => `<a href="#${k}"${k === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
  const dayNav = (date, a) => `<div class="daynav"><button class="ib" data-a="${a}" data-v="${C.addDays(date, -1)}" aria-label="Dia anterior">${icon('back')}</button><label><b>${fmt.day(date)}</b><input type="date" id="dn-${a}" data-c="${a}" value="${date}" max="${C.today()}" aria-label="Escolher data"></label><button class="ib" data-a="${a}" data-v="${C.addDays(date, 1)}" aria-label="Próximo dia" ${date >= C.today() ? 'disabled' : ''}>${icon('next')}</button></div>`;
  FE.ui = { icon, big, fmt, esc, nf, field, seg, FormError, needNum, optNum, needDate, sheet, closeSheet, formSheet, toast, confirmSheet, act, forms, inputs, card, link, row, bin, habitIcon, empty, subnav, dayNav, nowTime, shrink, WD, MO, takeOnClose: () => { host(document.body); const f = onClose; onClose = null; if (f) f(); if (returnTo && returnTo.isConnected) returnTo.focus({ preventScroll: true }); } };
})();
