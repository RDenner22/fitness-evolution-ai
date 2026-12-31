/* Gráficos em SVG, desenhados na largura real e sempre a partir dos registros. */
(() => {
  const FE = (window.FE = window.FE || {});
  const specs = new Map(); let seq = 0;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (v, d = 0) => (v == null ? '' : v.toLocaleString('pt-BR', { maximumFractionDigits: d }));
  /* spec: { kind, name, color, unit, dec, data:[{label, y, x?}], target:{v,name}, zero } */
  const html = (spec) => {
    const pts = spec.data.filter((d) => d.y != null);
    if (!pts.length) return `<div class="nodata"><p>${esc(spec.empty || 'Ainda sem registros neste período.')}</p></div>`;
    const id = 'ch' + ++seq; specs.set(id, spec);
    return `<div class="chart" data-chart="${id}" role="img" aria-label="${esc(spec.name)}: ${pts.length} registros, último ${esc(nf(pts[pts.length - 1].y, spec.dec))} ${esc(spec.unit)}"><svg></svg><div class="tip" hidden></div></div>
    <details class="tbl"><summary>Ver dados</summary><ul>${pts.slice().reverse().slice(0, 60).map((d) => `<li><span>${esc(d.label)}</span><b>${esc(nf(d.y, spec.dec))} ${esc(spec.unit)}</b></li>`).join('')}</ul></details>`;
  };
  const nice = (lo, hi, n = 3) => { const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw - 1e-9); const out = []; for (let v = Math.floor(lo / st + 1e-9) * st; ; v += st) { out.push(Math.round(v * 1e6) / 1e6); if (v >= hi - 1e-9) break; } return out; };
  const draw = (el) => {
    const spec = specs.get(el.dataset.chart); if (!spec) return;
    const svg = el.querySelector('svg'), W = el.clientWidth, H = 178; if (!W) return;
    const d = spec.data, ys = d.filter((p) => p.y != null).map((p) => p.y), bar = spec.kind === 'bar';
    let lo = bar || spec.zero ? 0 : Math.min(...ys), hi = Math.max(...ys);
    if (spec.target) { hi = Math.max(hi, spec.target.v); if (!bar && !spec.zero) lo = Math.min(lo, spec.target.v); }
    if (!bar && !spec.zero) { const pad = (hi - lo) * 0.15 || Math.max(1, Math.abs(hi) * 0.02); lo = Math.max(0, lo - pad); hi += pad; }
    if (hi === 0) hi = 1;
    const tk = nice(lo, hi); lo = tk[0]; hi = tk[tk.length - 1];
    const L = 8 + Math.max(...tk.map((t) => nf(t, 2).length)) * 7.2, R = 14, T = spec.target ? 20 : 12, B = 24;
    const X0 = L, X1 = W - R, Y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const time = !bar && d.every((p) => p.x), t0 = time ? +FE.calc.parse(d[0].x) : 0, t1 = time ? +FE.calc.parse(d[d.length - 1].x) : 0;
    const bw = (X1 - X0) / d.length;
    const X = (i) => (bar ? X0 + bw * (i + 0.5) : d.length === 1 || (time && t0 === t1) ? (X0 + X1) / 2 : X0 + 6 + (X1 - X0 - 12) * (time ? (+FE.calc.parse(d[i].x) - t0) / (t1 - t0) : i / (d.length - 1)));
    let s = tk.map((t) => `<line class="grid" x1="${X0}" x2="${X1}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ax" x="${X0 - 7}" y="${Y(t) + 4}" text-anchor="end">${nf(t, 2)}</text>`).join('');
    const c = `var(--${spec.color})`, pts = d.map((p, i) => ({ ...p, i, px: X(i) })).filter((p) => p.y != null);
    if (bar) { const w = Math.min(24, Math.max(3, bw - Math.max(2, bw * 0.3))); s += pts.filter((p) => p.y > 0).map((p) => { const y = Y(p.y), h = Y(lo) - y, r = Math.min(4, w / 2, h); return `<path d="M${p.px - w / 2},${y + h}v${-(h - r)}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}v${h - r}z" fill="${c}"/>`; }).join(''); }
    else {
      const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p.px.toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
      if (pts.length > 1) s += `<path d="${path}L${pts[pts.length - 1].px},${Y(lo)}L${pts[0].px},${Y(lo)}Z" fill="${c}" opacity=".1"/><path d="${path}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      s += pts.filter((p, i) => pts.length <= 12 || i === pts.length - 1).map((p) => `<circle cx="${p.px}" cy="${Y(p.y)}" r="4.5" fill="${c}" stroke="var(--card)" stroke-width="2"/>`).join('');
    }
    if (spec.target) s += `<line x1="${X0}" x2="${X1}" y1="${Y(spec.target.v)}" y2="${Y(spec.target.v)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/><text class="ax tg" x="${X1}" y="${Y(spec.target.v) - 5}" text-anchor="end">${esc(spec.target.name)} ${nf(spec.target.v, 2)}</text>`;
    const maxL = Math.max(2, Math.floor((X1 - X0) / 58)), step = Math.max(1, Math.ceil(d.length / maxL)); let lastX = -99;
    d.forEach((p, i) => { if ((d.length - 1 - i) % step) return; const x = X(i); if (x - lastX < 46 && lastX > 0 && !bar) return; lastX = x; s += `<text class="ax" x="${Math.min(Math.max(x, X0 + 10), X1 - 8)}" y="${H - 6}" text-anchor="middle">${esc(p.short || p.label)}</text>`; });
    s += `<line class="cur" y1="${T}" y2="${H - B}" visibility="hidden"/>`;
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
    const tip = el.querySelector('.tip'), cur = svg.querySelector('.cur');
    const move = (e) => { const x = e.clientX - svg.getBoundingClientRect().left, p = pts.reduce((a, b) => (Math.abs(b.px - x) < Math.abs(a.px - x) ? b : a)); tip.hidden = false; tip.innerHTML = `<b>${esc(nf(p.y, spec.dec))} ${esc(spec.unit)}</b><span>${esc(p.label)}</span>`; tip.style.left = Math.min(Math.max(p.px, 60), W - 60) + 'px'; cur.setAttribute('x1', p.px); cur.setAttribute('x2', p.px); cur.setAttribute('visibility', 'visible'); };
    svg.onpointermove = svg.onpointerdown = move; svg.onpointerleave = () => { tip.hidden = true; cur.setAttribute('visibility', 'hidden'); };
  };
  const ro = new ResizeObserver((es) => es.forEach((e) => { if (Math.abs((e.target._w || 0) - e.contentRect.width) > 1) { e.target._w = e.contentRect.width; draw(e.target); } }));
  const mount = (root) => { root.querySelectorAll('[data-chart]').forEach((el) => { if (!el._m) { el._m = 1; ro.observe(el); } }); };
  const reset = () => { ro.disconnect(); specs.clear(); };
  const ring = (pct, color, inner, size = 132) => { const r = size / 2 - 8, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct || 0)); return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="10"/>${p ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--${color})" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * p) / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}</svg><div>${inner}</div></div>`; };
  const meter = (pct, color) => `<div class="meter"><i style="width:${Math.max(0, Math.min(100, pct || 0))}%;background:var(--${color})"></i></div>`;
  FE.charts = { html, mount, reset, ring, meter, esc, nf };
})();
