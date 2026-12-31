/* Cálculos puros: sem tela e sem armazenamento. Testados em tests/calc.test.js */
(function (root) {
  const FE = (root.FE = root.FE || {});
  const DAY = 864e5;
  const pad = (n) => String(n).padStart(2, '0');
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const avg = (a) => (a.length ? sum(a) / a.length : null);
  const isNum = (n) => typeof n === 'number' && isFinite(n);

  /* ---------- datas (sempre no fuso local) ---------- */
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const today = () => toISO(new Date());
  const addDays = (iso, n) => { const d = parse(iso); d.setDate(d.getDate() + n); return toISO(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
  const weekStart = (iso) => addDays(iso, -((parse(iso).getDay() + 6) % 7)); // segunda-feira
  const range = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };
  const inRange = (from, to) => (r) => r.date >= from && r.date <= to;

  /* ---------- números digitados ---------- */
  const num = (v) => {
    if (isNum(v)) return v;
    if (v == null) return null;
    let s = String(v).trim().replace(/\s/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    return Number(s);
  };

  /* ---------- sono ---------- */
  const toMin = (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ''); if (!m || +m[1] > 23 || +m[2] > 59) return null; return +m[1] * 60 + +m[2]; };
  const sleepMinutes = (bed, wake) => { const a = toMin(bed), b = toMin(wake); if (a == null || b == null || a === b) return null; return (b - a + 1440) % 1440; };
  const circMean = (mins) => { // média de horários, correta em torno da meia-noite
    if (!mins.length) return null;
    const k = (2 * Math.PI) / 1440;
    const x = avg(mins.map((m) => Math.cos(m * k))), y = avg(mins.map((m) => Math.sin(m * k)));
    if (Math.hypot(x, y) < 1e-6) return null;
    return Math.round((Math.atan2(y, x) / k + 1440) % 1440) % 1440;
  };
  const circSpread = (mins) => { // desvio médio, em minutos, do horário habitual
    const m = circMean(mins); if (m == null || mins.length < 2) return null;
    return avg(mins.map((v) => { const d = Math.abs(v - m); return Math.min(d, 1440 - d); }));
  };
  const hhmm = (m) => (m == null ? null : `${pad(Math.floor(m / 60))}:${pad(Math.round(m) % 60)}`);

  /* ---------- peso ---------- */
  const goalProgress = (start, cur, goal) => { // % do caminho entre peso inicial e meta
    if (![start, cur, goal].every(isNum) || start === goal) return null;
    return Math.round(((start - cur) / (start - goal)) * 1000) / 10;
  };
  const pctChange = (a, b) => (isNum(a) && isNum(b) && a !== 0 ? ((b - a) / Math.abs(a)) * 100 : null);
  const trend = (recs, key = 'kg') => { // regressão linear: variação por semana
    if (recs.length < 3) return null;
    const x0 = recs[0].date, xs = recs.map((r) => diffDays(x0, r.date)), ys = recs.map((r) => r[key]);
    const mx = avg(xs), my = avg(ys), den = sum(xs.map((x) => (x - mx) ** 2));
    if (!den || Math.max(...xs) - Math.min(...xs) < 7) return null;
    return (sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / den) * 7;
  };
  const weeklyAverages = (recs, key = 'kg') => {
    const m = new Map();
    recs.forEach((r) => { const w = weekStart(r.date); (m.get(w) || m.set(w, []).get(w)).push(r[key]); });
    return [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, v]) => ({ date, value: avg(v), n: v.length }));
  };

  /* ---------- cargas ---------- */
  const doneSets = (entry) => entry.sets.filter((s) => s.done && isNum(s.r) && s.r > 0);
  const topSet = (entry) => {
    const sets = doneSets(entry); if (!sets.length) return null;
    return sets.reduce((a, s) => { const w = s.w || 0, aw = a.w || 0; return w > aw || (w === aw && s.r > a.r) ? s : a; });
  };
  const volume = (entry) => sum(doneSets(entry).map((s) => (s.w || 0) * s.r)) * (entry.loadMode === 'lado' ? 2 : 1);
  /* Compara duas execuções. Carga maior só vira evolução se as repetições não caírem muito
     (mais de 20% e mais de 2 repetições) e se a forma de registrar o peso for a mesma. */
  const compare = (prev, cur) => {
    const a = prev && topSet(prev), b = cur && topSet(cur);
    if (!b) return { status: 'none' };
    if (!a) return { status: 'first', cur: b };
    const base = { prev: a, cur: b };
    if ((prev.loadMode || 'total') !== (cur.loadMode || 'total')) return { ...base, status: 'mode' };
    const wa = a.w || 0, wb = b.w || 0, dKg = Math.round((wb - wa) * 100) / 100, dPct = pctChange(wa, wb), dReps = b.r - a.r;
    const out = { ...base, dKg, dPct, dReps };
    const bigDrop = a.r - b.r > 2 && (a.r - b.r) / a.r > 0.2;
    const bigGain = b.r - a.r > 2 && (b.r - a.r) / a.r > 0.2;
    if (dKg > 0) return { ...out, status: bigDrop ? 'mixed' : 'up' };
    if (dKg < 0) return { ...out, status: bigGain ? 'mixed' : 'down' };
    if (dReps !== 0) return { ...out, status: dReps > 0 ? 'up' : 'down' };
    if (doneSets(prev).length === doneSets(cur).length) {
      const tr = (e) => sum(doneSets(e).map((s) => s.r)), va = volume(prev), vb = volume(cur);
      const d = va || vb ? vb - va : tr(cur) - tr(prev);
      if (d !== 0) return { ...out, status: d > 0 ? 'up' : 'down', byVolume: true };
    }
    return { ...out, status: 'same' };
  };
  const best = (entries) => entries.reduce((a, e) => {
    const t = topSet(e); if (!t) return a;
    if (!a) return { set: t, entry: e };
    const w = t.w || 0, aw = a.set.w || 0;
    return w > aw || (w === aw && t.r > a.set.r) ? { set: t, entry: e } : a;
  }, null);

  /* carga para o próximo treino, pela última vez que o exercício foi feito.
     Sobe só quando todas as séries chegaram ao topo da faixa, no máximo cerca de 10% por vez. */
  const suggest = (entry, step = 5) => {
    const d = doneSets(entry).filter((s) => s.w > 0); if (!d.length) return null;
    const top = Math.max(...d.map((s) => s.w)), rng = d.filter((s) => isNum(s.hi) && !s.max);
    if (rng.length >= 2 && rng.every((s) => s.r >= s.hi) && doneSets(entry).length === entry.sets.length) { const inc = [10, 5, 2.5, 2, 1].find((k) => k <= step && k <= top * 0.1 + 0.01) || 1; return { kind: 'up', inc, from: top, to: Math.round((top + inc) * 100) / 100 }; }
    const low = d.filter((s) => isNum(s.lo) && s.r < s.lo).length;
    return { kind: low * 2 >= d.length ? 'hold' : 'reps', from: top, low };
  };

  /* ---------- água, cardio, metas ---------- */
  const waterStats = (ml, goal) => ({ total: ml, goal, left: Math.max(0, goal - ml), pct: goal > 0 ? Math.round((ml / goal) * 100) : 0, done: goal > 0 && ml >= goal });
  const speed = (km, min) => (isNum(km) && isNum(min) && km > 0 && min > 0 ? Math.round((km / (min / 60)) * 10) / 10 : null);
  const goalAt = (log, date) => { // meta que valia naquele dia
    if (!log || !log.length) return null;
    let v = log[0][1]; for (const [from, val] of log) if (from <= date) v = val; return v;
  };

  /* ---------- metas de marcar ---------- */
  const habitStats = (logs, todayISO) => {
    const ok = new Set(logs.filter((l) => l.ok).map((l) => l.date)), no = new Set(logs.filter((l) => !l.ok).map((l) => l.date));
    let cur = 0, d = ok.has(todayISO) || no.has(todayISO) ? todayISO : addDays(todayISO, -1);
    while (ok.has(d)) { cur++; d = addDays(d, -1); }
    let bestRun = 0, run = 0, prev = null;
    [...ok].sort().forEach((x) => { run = prev && addDays(prev, 1) === x ? run + 1 : 1; bestRun = Math.max(bestRun, run); prev = x; });
    return { current: cur, best: bestRun, total: ok.size, missed: no.size };
  };

  Object.assign(FE, { calc: { pad, sum, avg, isNum, toISO, parse, today, addDays, diffDays, weekStart, range, inRange, num, toMin, sleepMinutes, circMean, circSpread, hhmm, goalProgress, pctChange, trend, weeklyAverages, doneSets, topSet, volume, compare, best, suggest, waterStats, speed, goalAt, habitStats } });
  if (typeof module !== 'undefined') module.exports = FE.calc;
})(typeof window !== 'undefined' ? window : globalThis);
