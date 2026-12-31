/* Boneco neon com as fitas de medida. Mostra onde cada medida é tirada; não simula o corpo do usuário. */
(() => {
  const FE = (window.FE = window.FE || {}), { esc } = FE.charts;
  /* lado do rótulo na tela, y do rótulo, traço da fita e ponto de saída da linha */
  const peito = { side: -1, ly: 48, d: 'M-35,103C-18,112 10,112 24,104', from: [-35, 103], mu: ['peito'] }, abdomen = { side: -1, ly: 176, d: 'M-31,174C-15,182 11,182 26,174', from: [-31, 174], mu: ['abdomen'] };
  const cintura = { side: 1, ly: 146, d: 'M-26,154C-12,161 11,161 24,154', from: [24, 154], mu: ['abdomen', 'lombar'] }, quadril = { side: 1, ly: 208, d: 'M-34,202C-17,211 12,211 29,202', from: [29, 202], mu: ['gluteos'] };
  const bL = { side: -1, ly: 112, d: 'M-53,117C-48,122 -41,122 -36,117', from: [-53, 117], mu: ['biceps', 'triceps'] }, bR = { side: 1, ly: 84, d: 'M26,117C31,122 38,122 43,117', from: [43, 117], mu: ['biceps', 'triceps'] };
  const cL = { side: -1, ly: 246, d: 'M-34,236C-26,243 -12,243 -4,236', from: [-34, 236], mu: ['quadriceps', 'posterior'] }, cR = { side: 1, ly: 270, d: 'M1,236C9,243 22,243 29,236', from: [29, 236], mu: ['quadriceps', 'posterior'] };
  /* de frente, o lado direito do corpo aparece à esquerda da tela; de costas, os lados coincidem */
  const ZV = { front: { peito, bracoD: bL, abdomen, coxaD: cL, bracoE: bR, cintura, quadril, coxaE: cR }, back: { bracoE: bL, coxaE: cL, bracoD: bR, cintura, quadril, coxaD: cR } };
  FE.MEASURES = { peito: 'Peito', cintura: 'Cintura', abdomen: 'Abdômen', quadril: 'Quadril', bracoE: 'Braço esquerdo', bracoD: 'Braço direito', coxaE: 'Coxa esquerda', coxaD: 'Coxa direita' };
  /* registros antigos tinham um valor só, sem lado: continuam visíveis como foram salvos */
  FE.OLD_MEASURES = { braco: 'Braço sem lado', coxa: 'Coxa sem lado' };
  FE.measAll = () => { const l = FE.store.all('measure'), o = { ...FE.MEASURES }; Object.entries(FE.OLD_MEASURES).forEach(([k, t]) => { if (l.some((r) => FE.calc.isNum(r[k]))) o[k] = t; }); return o; };
  const SHORT = { bracoE: 'Braço esq.', bracoD: 'Braço dir.', coxaE: 'Coxa esq.', coxaD: 'Coxa dir.' };
  FE.zoneMu = (k) => (ZV.front[k] || {}).mu || [];
  /* manequim 3D: as fitas dão a volta, então todas as medidas aparecem também de costas */
  const big = (o) => Object.fromEntries(Object.entries(o).map(([k, z]) => [k, { ...z, ly: Math.round(z.ly * 1.12) }]));
  const ZM0 = { front: ZV.front, back: { peito, bracoE: bL, abdomen, coxaE: cL, bracoD: bR, cintura, quadril, coxaD: cR } }, ZM = { front: big(ZM0.front), back: big(ZM0.back) };
  const lead = (z, from) => `M${(+from[0]).toFixed(1)},${(+from[1]).toFixed(1)}L${z.side * 78},${z.ly + 6}L${z.side * 146},${z.ly + 6}`;
  const zoneHtml = (k, z, v, on, tape) => { const x = z.side * 146, a = z.side > 0 ? 'end' : 'start'; return `<g class="zone${on ? ' on' : ''}" data-a="measureZone" data-v="${k}" tabindex="0" role="button" aria-label="${FE.MEASURES[k]} ${esc(v.main || 'sem registro')}. Editar"><rect x="${z.side > 0 ? 62 : -150}" y="${z.ly - 22}" width="88" height="54" fill="transparent"/><path class="lead" d="${lead(z, z.from)}"/>${tape ? `<path class="tape" d="${z.d}"/>` : ''}<text class="zn" x="${x}" y="${z.ly - 2}" text-anchor="${a}">${SHORT[k] || FE.MEASURES[k]}</text><text class="zv" x="${x}" y="${z.ly + 24}" text-anchor="${a}">${v.main ? esc(v.main) : '+'}</text>${v.sub ? `<text class="zs" x="${x}" y="${z.ly + 39}" text-anchor="${a}">${esc(v.sub)}</text>` : ''}</g>`; };
  const end = (z, e) => e[z.side < 0 ? 0 : 1];
  FE.bodyZones = (view, vals, on, E) => Object.entries(ZM[view]).map(([k, z]) => zoneHtml(k, { ...z, from: end(z, E[k]) }, vals[k] || {}, on === k, false)).join('');
  FE.bodyLeads = (svg, view, E) => svg.querySelectorAll('.zone').forEach((g) => { const z = ZM[view][g.dataset.v]; if (z) g.querySelector('.lead').setAttribute('d', lead(z, end(z, E[g.dataset.v]))); });
  /* values: { peito: {main:'102 cm', sub:'+1,0'} }; man: medidas, altura e peso para o manequim; f: fatores do boneco reserva, usado sem 3D */
  FE.bodyFigure = (view, values, active, f, man) => { const open = `<svg class="body" viewBox="-150 0 300 388" role="group" aria-label="Figura ${view === 'front' ? 'frontal' : 'posterior'} com as áreas de medida">`;
    if (man && FE.man.state !== 'fail') { requestAnimationFrame(() => (FE.man.state === 'ok' ? FE.man.scan() : FE.man.load())); const at = Object.fromEntries(Object.entries(ZM[view]).map(([k, z]) => [k, [z.from, z.from]])); return `<div class="bfig man" data-man="${esc(JSON.stringify({ ...man, on: active, vals: values }))}"><canvas aria-hidden="true"></canvas>${open.replace('300 388', '300 434')}${FE.bodyZones(view, values, active, at)}</svg></div>`; }
    const mu = active && ZV[view][active] ? ZV[view][active].mu : []; if (f) requestAnimationFrame(FE.shape.scan); return `<div class="bfig">${f ? `<canvas data-shape="${esc(JSON.stringify({ view, mu, f }))}" style="transform:scale(${FE.shape.fit(f, view).toFixed(3)})" aria-hidden="true"></canvas>` : ''}${open}
    ${f ? '' : FE.neon.svg(view === 'front' ? 'frente' : 'costas', mu, -94, 0, 183.4, 388)}
    ${Object.entries(ZV[view]).map(([k, z0]) => { let z = z0; if (f) { const { d, p, q, y } = FE.shape.curve(f, view, k); z = { ...z0, d, from: [z0.side < 0 ? p : q, y] }; } return zoneHtml(k, z, values[k] || {}, active === k, true); }).join('')}${f && view === 'front' ? (([a, b, y]) => `<ellipse class="umb" cx="${((a + b) / 2 - 0.6).toFixed(1)}" cy="${(y - 0.2).toFixed(1)}" rx="1.7" ry="2.5"/>`)(FE.shape.tape(f, view, 'abdomen')) : ''}</svg></div>`; };
})();
