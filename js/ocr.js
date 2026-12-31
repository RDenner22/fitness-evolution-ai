/* Leitura de imagem no próprio aparelho, com o Tesseract. Nada é enviado: o navegador só baixa o leitor na primeira vez. */
(() => {
  const FE = window.FE, DIR = new URL('lib/ocr/', document.baseURI).href; let worker = null;
  /* deixa a página em preto no branco: escolhe o canal, inverte fundo escuro e tira pontos e manchas */
  function limpa(d, w, h) {
    const n = w * h, g = new Uint8Array(n), hist = new Uint32Array(256); let dark = 0;
    for (let i = 0; i < n; i++) if (Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < 110) dark++;
    const inv = dark > n * 0.45;
    for (let i = 0; i < n; i++) { const r = d[i * 4], a = d[i * 4 + 1], b = d[i * 4 + 2]; const v = inv ? 255 - Math.max(r, a, b) : Math.min(r, a, b); g[i] = v; hist[v]++; }
    /* foto com sombra: compara cada ponto com o papel em volta dele */
    if (!inv) { const S = 48, cw = Math.ceil(w / S), ch = Math.ceil(h / S), bg = new Float32Array(cw * ch), hh = new Uint16Array(256); for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) { hh.fill(0); let q = 0; for (let y = cy * S; y < Math.min(h, cy * S + S); y += 2) for (let x = cx * S; x < Math.min(w, cx * S + S); x += 2) { hh[g[y * w + x]]++; q++; } let k = 255, a = 0; while (k > 0 && (a += hh[k]) < q * 0.25) k--; bg[cy * cw + cx] = Math.max(40, k); }
      const B = (x, y) => bg[Math.min(ch - 1, Math.max(0, y)) * cw + Math.min(cw - 1, Math.max(0, x))]; hist.fill(0);
      for (let y = 0; y < h; y++) { const fy = y / S - 0.5, y0 = Math.floor(fy), ty = fy - y0; for (let x = 0; x < w; x++) { const fx = x / S - 0.5, x0 = Math.floor(fx), tx = fx - x0, v = (B(x0, y0) * (1 - tx) + B(x0 + 1, y0) * tx) * (1 - ty) + (B(x0, y0 + 1) * (1 - tx) + B(x0 + 1, y0 + 1) * tx) * ty, i = y * w + x, z = Math.min(255, (g[i] * 255) / v); g[i] = z; hist[g[i]]++; } } }
    let sum = 0, sb = 0, wb = 0, best = -1, th = 128; for (let i = 0; i < 256; i++) sum += i * hist[i];
    for (let i = 0; i < 256; i++) { wb += hist[i]; if (!wb || wb === n) continue; sb += i * hist[i]; const mb = sb / wb, mf = (sum - sb) / (n - wb), v = wb * (n - wb) * (mb - mf) ** 2; if (v > best) { best = v; th = i; } }
    const lab = new Int32Array(n), st = new Int32Array(n), boxes = [null]; let k = 0;
    for (let s = 0; s < n; s++) { if (g[s] > th || lab[s]) continue; k++; let top = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, c = 0; st[top++] = s; lab[s] = k;
      while (top) { const p = st[--top], x = p % w, y = (p / w) | 0; c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !lab[q] && g[q] <= th) { lab[q] = k; st[top++] = q; } } }
      boxes.push({ x0, x1, y0, y1, c, w: x1 - x0 + 1, h: y1 - y0 + 1 }); }
    const u = Math.max(w, h) / 2300, G = Math.round(50 * u), W = Math.ceil(w / G), H = Math.ceil(h / G), dens = new Uint16Array(W * H), at = (a, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : a[y * W + x]);
    for (let i = 1; i <= k; i++) { const b = boxes[i]; b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2; if (b.c >= 6 * u * u) dens[((b.cy / G) | 0) * W + ((b.cx / G) | 0)]++; }
    /* textura: muitos pedacinhos juntos. texto tem poucas peças por área */
    const busy = (b) => { const x = (b.cx / G) | 0, y = (b.cy / G) | 0; let s = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) s += at(dens, x + a, y + c); return s > 34; };
    const letter = (b) => b.h >= 11 * u && b.h <= 110 * u && b.w <= 300 * u && b.c > 14 * u * u && !busy(b), cand = [], cell = new Map(), key = (x, y) => y * 65536 + x;
    for (let i = 1; i <= k; i++) if (letter(boxes[i])) { boxes[i].i = i; cand.push(boxes[i]); }
    const put = (b) => { for (let x = (b.x0 / G) | 0; x <= ((b.x1 / G) | 0); x++) for (let y = (b.y0 / G) | 0; y <= ((b.y1 / G) | 0); y++) { const q = key(x, y); (cell.get(q) || cell.set(q, []).get(q)).push(b); } };
    cand.forEach(put); const near = (b, mx, my) => { const o = new Set(); for (let x = ((b.x0 - mx) / G) | 0; x <= (((b.x1 + mx) / G) | 0); x++) for (let y = ((b.y0 - my) / G) | 0; y <= (((b.y1 + my) / G) | 0); y++) (cell.get(key(x, y)) || []).forEach((l) => l !== b && o.add(l)); return [...o]; };
    const keep = new Uint8Array(k + 1), over = (a, b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    /* letra de verdade tem vizinha na mesma linha; bolinhas de lista são cheias e sozinhas */
    const solid = (b) => b.c / (b.w * b.h) > 0.68 && b.w > 13 * u && b.w < b.h * 1.6 && b.h < b.w * 1.6;
    cand.forEach((b) => { const m = near(b, b.h * 1.3, 0).filter((l) => over(b, l) > 0.4 * Math.min(b.h, l.h) && Math.max(b.x0 - l.x1, l.x0 - b.x1) < Math.max(b.h, l.h) * 1.3); if (m.length ? !(solid(b) && m.every((l) => Math.max(b.x0 - l.x1, l.x0 - b.x1) > b.w * 0.6)) : b.h > 18 * u && !solid(b)) keep[b.i] = 1; });
    cell.clear(); cand.filter((b) => keep[b.i]).forEach(put);
    /* pingos, acentos, dois-pontos, vírgulas e hifens só ficam colados numa letra */
    for (let i = 1; i <= k; i++) { const b = boxes[i]; if (keep[i] || b.h > 30 * u || b.w > 45 * u || b.c < 6 * u * u || solid(b) && b.w > 20 * u || busy(b)) continue; if (near(b, 22 * u, 18 * u).some((l) => { const dx = Math.max(b.x0 - l.x1, l.x0 - b.x1), dy = Math.max(b.y0 - l.y1, l.y0 - b.y1); return (dx <= 6 * u && dy < 16 * u) || (dx <= 20 * u && dy <= 4 * u); })) keep[i] = 1; }
    const out = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) { const v = lab[i] && keep[lab[i]] ? 0 : 255; out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v; out[i * 4 + 3] = 255; }
    return { out, boxes: boxes.filter((b, i) => i && keep[i] && b.h >= 11 * u) };
  }
  const load = async () => {
    if (worker) return worker;
    if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + 'tesseract.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new FE.ui.FormError('Não consegui baixar o leitor de imagem. Confira a internet e tente de novo.')); }; document.head.append(s); });
    try { worker = await window.Tesseract.createWorker('por', 1, { workerPath: DIR + 'worker.min.js', corePath: DIR + 'tesseract-core-simd-lstm.wasm.js', langPath: DIR, workerBlobURL: false, errorHandler: (e) => console.warn('ocr', String(e).slice(0, 120)) }); } catch (e) { worker = null; throw new FE.ui.FormError('Não consegui preparar o leitor de imagem. Atualize o navegador ou confira a internet e tente de novo.'); }
    return worker;
  };
  /* foto torta: acha o ângulo em que as letras melhor se alinham em linhas */
  const angle = (boxes) => { if (boxes.length < 25) return 0; let best = 0, top = -1; for (let a = -5; a <= 5; a += 0.25) { const t = Math.tan((a * Math.PI) / 180), h = new Map(); boxes.forEach((b) => { const y = Math.round((b.y1 - b.x0 * t) / 3); h.set(y, (h.get(y) || 0) + 1); }); let v = 0; h.forEach((n) => (v += n * n)); v *= 1 - Math.abs(a) * 0.01; if (v > top) { top = v; best = a; } } return best; };
  const crop = (cv, r, k) => { const p = 10, c = document.createElement('canvas'), x = Math.max(0, r.x0 - p), y = Math.max(0, r.y0 - p), w = Math.min(cv.width - x, r.x1 - r.x0 + 2 * p), h = Math.min(cv.height - y, r.y1 - r.y0 + 2 * p); c.width = Math.round(w * k) + 40; c.height = Math.round(h * k) + 40; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, x, y, w, h, 20, 20, w * k, h * k); return c; };
  /* 3 e 5 se confundem em letras de topo reto: no 5, o traço logo abaixo do topo fica à esquerda; no 3, à direita */
  const fix35 = (cv, b, t) => {
    if (t !== '3' && t !== '5') return t; const w = b.x1 - b.x0, h = b.y1 - b.y0; if (w < 6 || h < 10) return t;
    /* pega o algarismo inteiro, mesmo que a caixa do leitor venha cortada */
    const X = Math.max(0, b.x0 - h), Y = Math.max(0, b.y0 - 4), R = Math.min(cv.width - X, w + 2 * h), Q = Math.min(cv.height - Y, h + 8), d = cv.getContext('2d', { willReadFrequently: true }).getImageData(X, Y, R, Q).data, ink = (q) => d[q * 4] < 128, seen = new Uint8Array(R * Q); let best = null;
    for (let y = b.y0 - Y; y < b.y1 - Y; y++) for (let x = b.x0 - X; x < b.x1 - X; x++) { const q0 = y * R + x; if (seen[q0] || !ink(q0)) continue; const st = [q0], px = []; seen[q0] = 1; while (st.length) { const q = st.pop(), a = q % R, c = (q / R) | 0; px.push(q); for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const A = a + f, C = c + e, z = C * R + A; if (A >= 0 && C >= 0 && A < R && C < Q && !seen[z] && ink(z)) { seen[z] = 1; st.push(z); } } } if (!best || px.length > best.length) best = px; }
    if (!best) return t; let t0 = Q, t1 = 0, l = R, rr = 0; best.forEach((q) => { const x = q % R, y = (q / R) | 0; if (y < t0) t0 = y; if (y > t1) t1 = y; if (x < l) l = x; if (x > rr) rr = x; });
    const H = t1 - t0, W = rr - l; if (H < 8 || W < H * 0.4 || W > H * 1.1) return t; let n = 0, m = 0; best.forEach((q) => { const y = ((q / R) | 0) - t0; if (y >= H * 0.2 && y <= H * 0.36) { n++; m += ((q % R) - l) / W; } });
    if (!n) return t; m /= n; return m < 0.45 ? '5' : m > 0.5 ? '3' : t;
  };
  const texto = (cv, data) => (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words))).map((w) => ({ ...w.bbox, c: w.confidence, t: (w.symbols && w.symbols.length ? w.symbols.map((y) => fix35(cv, y.bbox, y.text)).join('') : w.text).trim() }));
  const PAR = { 6: 10, 8: 12, 10: 15, 12: 15, 15: 20 };
  /* "1x8a12", "x15a20" ou "110a15" viram [séries, de, até]; devolve null quando não faz sentido */
  const num = (t) => { const q = t.toLowerCase().replace(/[×]/g, 'x').replace(/[\s()]/g, ''); let m = /^(\d?)x+(\d{1,2})(?:a(\d{1,2}))?(?=\+|$|\D)/.exec(q) || /^\d*(\d)x+(\d{1,2})(?:a(\d{1,2}))?(?=\+|$|\D)/.exec(q); if (m && !m[3]) { const j = /^\d?x+(6|8|10|12|15)(10|12|15|20)(?=\+|$)/.exec(q); if (j && +j[2] > +j[1]) m = [0, m[1], j[1], j[2]]; } if (!m) { m = /^(\d)(\d{1,2})a(\d{2})(?=\+|$)/.exec(q); if (m && +m[2] >= +m[3]) m = null; } if (!m) return null; const n = +(m[1] || 1), a = +m[2], b = m[3] ? +m[3] : null; return { n: n >= 1 && n <= 10 ? n : null, a: a >= 1 && a <= 50 ? a : null, b: b && b > a && b <= 60 ? b : null, faixa: /a/.test(q.split('+')[0]) }; };
  const vote = (l) => { const c = new Map(); l.filter((v) => v != null).forEach((v) => c.set(v, (c.get(v) || 0) + 1)); const o = [...c].sort((x, y) => y[1] - x[1])[0]; return o ? { v: o[0], ok: o[1] > 1 || c.size === 1 } : { v: null, ok: false }; };
  const series = async (cv, r, k) => {
    const lidos = [num(r.t.replace(/[a-zà-ú]{3,}[:.]?/gi, ''))]; await worker.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789xa()+' });
    const id = (v) => v && [v.n, v.a, v.b].join();
    for (const s of [1, 0.7, 1.5, 1.25]) { const c = crop(cv, r, s * k); lidos.push(num(texto(c, (await worker.recognize(c, {}, { blocks: true, text: false })).data).map((w) => w.t).join(''))); const u = id(lidos[lidos.length - 1]); if (u && lidos[lidos.length - 1].b && lidos.slice(0, -1).some((v) => id(v) === u)) break; }
    const f = lidos.filter(Boolean), n = vote(f.map((v) => v.n)), a = vote(f.map((v) => v.a)); if (!n.v || !a.v) return null;
    let b = vote(f.filter((v) => v.a === a.v).map((v) => v.b)), ok = n.ok && a.ok; const faixa = /\d\s*a/i.test(r.t) || f.filter((v) => v.faixa).length > f.length / 2;
    if (faixa && !b.v) { if (!PAR[a.v]) return null; b = { v: PAR[a.v], ok: false }; } if (faixa && !b.ok) ok = false;
    const extra = /\+\s*(.+)$/.exec(r.t); return `${n.v}x ${a.v}${faixa ? ` a ${b.v}` : ''}${ok ? '' : ' ??'}${extra ? ` + ${extra[1].replace(/^[^\wÀ-ú]+/, '').replace(/[)\s]+$/, '')}` : ''}`;
  };
  /* estica o trecho até o fim da tinta, para não perder o resto de "(1x8 a 12)" */
  const stretch = (cv, r) => {
    const h = r.y1 - r.y0, g = cv.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, r.y0, cv.width, h).data, col = (x) => { for (let y = 0; y < h; y++) if (d[(y * cv.width + x) * 4] < 128) return true; return false; }, gap = h * 0.75;
    let x = r.x1, v = 0; while (x < cv.width && v < gap && x - r.x1 < h * 14) { if (col(x)) { v = 0; r.x1 = x + 1; } else v++; x++; }
    x = r.x0; v = 0; const lim = r.x0 - h * 6; while (x > 0 && v < gap && x > lim) { x--; if (col(x)) { v = 0; r.x0 = x; } else v++; } return r;
  };
  /* linhas inteiras que o leitor pulou: tinta de letra que nenhuma palavra cobre */
  const missed = (boxes, words) => {
    const free = boxes.filter((b) => !words.some((w) => Math.min(b.x1, w.x1) - Math.max(b.x0, w.x0) > -4 && Math.min(b.y1, w.y1) - Math.max(b.y0, w.y0) > 0)).sort((a, b) => a.x0 - b.x0), o = [];
    free.forEach((b) => { const g = o.find((q) => Math.min(b.y1, q.y1) - Math.max(b.y0, q.y0) > 0.4 * b.h && b.x0 - q.x1 < (q.y1 - q.y0) * 1.2); if (g) { g.x1 = Math.max(g.x1, b.x1); g.y0 = Math.min(g.y0, b.y0); g.y1 = Math.max(g.y1, b.y1); g.k++; } else o.push({ x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, k: 1 }); });
    return o.filter((q) => q.k >= 4 && q.y1 - q.y0 < 120).slice(0, 12);
  };
  const page = async (blob) => {
    const im = await createImageBitmap(blob), k = Math.max(1, Math.min(2.5, 1900 / Math.max(im.width, im.height))), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, cv.width, cv.height); im.close && im.close();
    const d = g.getImageData(0, 0, cv.width, cv.height), L0 = limpa(d.data, cv.width, cv.height), ang = angle(L0.boxes); let L = L0; if (Math.abs(ang) >= 0.5) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); g.save(); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.translate(cv.width / 2, cv.height / 2); g.rotate((-ang * Math.PI) / 180); g.drawImage(c, -cv.width / 2, -cv.height / 2); g.restore(); c.width = 1; L = limpa(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); } g.putImageData(new ImageData(L.out, cv.width, cv.height), 0, 0);
    await worker.setParameters({ tessedit_pageseg_mode: '4', user_defined_dpi: '200', tessedit_char_whitelist: '' });
    const { data } = await worker.recognize(cv, {}, { blocks: true, text: false }), todas = texto(cv, data).filter((w) => w.t);
    await worker.setParameters({ tessedit_pageseg_mode: '7' }); const words = todas.filter((w) => w.c > 30 || /\d|^[A-Ha-h]$|[a-zà-ú]{4}/i.test(w.t));
    for (const q of missed(L.boxes, todas)) { const c = crop(cv, q, 1), t = texto(c, (await worker.recognize(c, {}, { blocks: true, text: false })).data).filter((w) => w.c > (/\d/.test(w.t) ? 0 : 45)).map((w) => w.t).join(' '); if (t) words.push({ ...q, t, c: 60 }); }
    /* junta as palavras em linhas pela altura e separa em trechos quando há um vão grande */
    const rows = []; words.sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1)).forEach((w) => { const cy = (w.y0 + w.y1) / 2, r = rows.slice(-4).find((q) => cy > q.y0 && cy < q.y1 && (q.y0 + q.y1) / 2 > w.y0 - 4 && (q.y0 + q.y1) / 2 < w.y1 + 4); if (r) r.w.push(w); else rows.push({ y0: w.y0, y1: w.y1, w: [w] }); });
    const out = [];
    for (const r of rows) {
      const segs = []; let s = null; r.w.sort((a, b) => a.x0 - b.x0).forEach((w) => { if (s && w.x0 - s.x1 < (r.y1 - r.y0) * 1.6) { s.x1 = Math.max(s.x1, w.x1); s.y0 = Math.min(s.y0, w.y0); s.y1 = Math.max(s.y1, w.y1); s.t += ' ' + w.t; s.c.push(w.c); } else segs.push((s = { x0: w.x0, x1: w.x1, y0: w.y0, y1: w.y1, t: w.t, c: [w.c] })); });
      const bons = segs.filter((q) => /\d/.test(q.t) || (/[a-zà-ú]{3}/i.test(q.t) && Math.max(...q.c) > 55)), parts = [];
      for (const q of bons) { const nu = /\d?\s*[xX×]\s*\d|\(.*\d|^[a\s]*\d{1,2}\s*\)$/.test(q.t) && !/\b(m[aá]x|rm|falha)/i.test(q.t), txt = q.t.split('+')[0].replace(/repeti\S+/i, '').replace(/a[l1iI|oO0?]+/g, 'a'); if (nu && !/[a-zà-ú]{4}/i.test(txt)) { const v = await series(cv, stretch(cv, q), 1); parts.push(v ? (/repeti/i.test(q.t) ? 'Repetições: ' : '') + v : q.t); } else parts.push(q.t.replace(/(\d{1,2})\s*a\s*[ilI|!]{1,2}(\d)\b/g, '$1 a 1$2').replace(/((?:^|\s)\d[05])8$/, '$1s').replace(/\b[35]{2}[xX]\s*RM/, '3x RM')); }
      if (parts.length) out.push(parts.join('  '));
    }
    cv.width = cv.height = 1; return out.join('\n');
  };
  const read = async (imgs, tell, stop) => { tell('Preparando o leitor, só na primeira vez', 0.36); await load(); const o = []; for (let i = 0; i < imgs.length; i++) { if (stop()) break; tell(`Lendo a página ${i + 1} de ${imgs.length}`, 0.4 + (0.58 * i) / imgs.length); o.push(await page(imgs[i])); } worker.terminate(); worker = null; return o.join('\n\f\n'); };
  FE.ocr = { read, num };
})();
