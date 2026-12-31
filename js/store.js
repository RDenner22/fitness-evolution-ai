/* Dados: memória + aparelho (IndexedDB) + conta (Supabase, em nuvem.js).
   Cada documento reúne um tipo de registro em um mês: { items: { id: [registro] } }.
   O registro fica dentro de uma lista para ser sempre substituído por inteiro. */
(() => {
  const FE = (window.FE = window.FE || {});
  const CORE = ['settings', 'plan', 'habit', 'goal', 'food', 'fav'];
  const DATED = ['workout', 'weight', 'measure', 'water', 'meal', 'sleep', 'cardio', 'habitlog', 'planday', 'photo', 'me'];
  const PRIV = ['photo', 'me']; // imagens do corpo: ficam fora do backup
  const TYPES = [...CORE, ...DATED];
  const recs = new Map(); // id -> registro mais recente (inclusive excluídos)
  const listeners = new Set();
  const OUT = 'fe-outbox-' + ((FE.nuvem.user || {}).id || 'x'); // fila de envio separada por conta
  let backend = null, outbox = {}, flushing = false, timer = null, version = 0;
  const cache = { v: -1, m: {} };
  const status = { mode: null, state: 'loading', message: '' };
  const emit = (why) => { version++; listeners.forEach((f) => f(why)); };
  const setState = (s, m = '') => { if (status.state !== s || status.message !== m) { status.state = s; status.message = m; emit('status'); } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const docOf = (r) => (CORE.includes(r.type) ? 'core' : `${r.type}-${r.date.slice(0, 7)}`);
  const newer = (a, b) => !b || (a.updatedAt || 0) >= (b.updatedAt || 0);

  const absorb = (items) => { let n = 0; Object.values(items || {}).forEach((box) => { const r = Array.isArray(box) ? box[0] : null; if (r && r.id && TYPES.includes(r.type) && (!recs.has(r.id) || (r.updatedAt || 0) > (recs.get(r.id).updatedAt || 0))) { recs.set(r.id, r); n++; } }); return n; };
  const saveOutbox = () => { try { localStorage.setItem(OUT, JSON.stringify(outbox)); } catch (e) { /* segue em memória */ } };
  const queue = (doc, r) => { (outbox[doc] = outbox[doc] || {})[r.id] = [r]; };

  async function flush() {
    if (flushing || !backend) return;
    flushing = true; clearTimeout(timer);
    try {
      let doc;
      while ((doc = Object.keys(outbox)[0])) {
        const batch = outbox[doc]; setState('saving');
        const keys = Object.keys(batch), part = {}; let size = 0;
        for (const k of keys) { const n = JSON.stringify(batch[k]).length; if (size && size + n > 60000) break; part[k] = batch[k]; size += n; }
        await backend.write(doc, part);
        for (const k in part) if (outbox[doc][k] === part[k]) delete outbox[doc][k];
        if (!Object.keys(outbox[doc]).length) delete outbox[doc];
        saveOutbox();
      }
      setState('ok');
    } catch (e) {
      const full = e && (e.code === 'quota_exceeded' || e.name === 'QuotaExceededError');
      setState('error', full ? 'O armazenamento está cheio. Exporte um backup e apague fotos ou registros antigos.' : 'Sem conexão. Seus registros ficam guardados neste aparelho e serão enviados depois.');
      timer = setTimeout(flush, full ? 60000 : 6000 + Math.random() * 3000);
    } finally { flushing = false; }
  }

  /* ---------- IndexedDB ---------- */
  const openIDB = (name) => new Promise((ok, no) => {
    const q = indexedDB.open(name, 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('docs'); q.result.createObjectStore('photos'); };
    q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
  });
  const tx = (db, store, mode, fn) => new Promise((ok, no) => { const t = db.transaction(store, mode); let out; fn(t.objectStore(store), (v) => (out = v)); t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error); });
  async function init() {
    try { outbox = JSON.parse(localStorage.getItem(OUT) || '{}') || {}; } catch (e) { outbox = {}; }
    let slow = setTimeout(() => { if (status.state === 'loading') setState('slow', 'Ainda não consegui carregar seus dados. Continuo tentando.'); }, 10000);
    backend = await FE.nuvem.backend({ absorb, docOf, openIDB, tx });
    status.mode = backend.mode;
    backend.start(() => emit('remote'), () => {
      clearTimeout(slow);
      if (['loading', 'slow', 'dead'].includes(status.state)) { Object.values(outbox).forEach(absorb); setState('ok'); emit('ready'); }
      flush();
    }, () => { clearTimeout(slow); setState('dead', 'A conexão com seus dados foi encerrada. Feche e abra a página.'); });
    window.addEventListener('online', flush);
  }
  const ready = () => !['loading', 'slow', 'dead'].includes(status.state);

  /* ---------- leitura e escrita ---------- */
  const all = (type) => { // vivos, do mais antigo para o mais novo
    if (cache.v !== version) { cache.v = version; cache.m = {}; }
    if (!cache.m[type]) cache.m[type] = [...recs.values()].filter((r) => r.type === type && !r.deleted).sort((a, b) => ((a.date || '') + (a.time || '') + String(a.createdAt || 0).padStart(15, '0') < (b.date || '') + (b.time || '') + String(b.createdAt || 0).padStart(15, '0') ? -1 : 1));
    return cache.m[type];
  };
  const get = (id) => { const r = recs.get(id); return r && !r.deleted ? r : null; };
  const raw = (id) => recs.get(id) || null;
  const put = (r, silent) => {
    if (!ready()) throw new Error('Os dados ainda não carregaram.');
    if (!TYPES.includes(r.type) || (DATED.includes(r.type) && !/^\d{4}-\d{2}-\d{2}$/.test(r.date || ''))) throw new Error('Registro inválido.');
    const old = r.id ? recs.get(r.id) : null, now = Math.max(Date.now(), old ? (old.updatedAt || 0) + 1 : 0);
    const rec = JSON.parse(JSON.stringify({ ...r, id: r.id || uid(), createdAt: r.createdAt || now, updatedAt: now }));
    if (old && docOf(old) !== docOf(rec)) queue(docOf(old), { id: rec.id, type: old.type, date: old.date, deleted: true, updatedAt: now - 1 });
    recs.set(rec.id, rec); queue(docOf(rec), rec); saveOutbox();
    if (silent) version++; else emit('local');
    clearTimeout(timer); timer = setTimeout(flush, silent ? 700 : 0);
    return rec;
  };
  const remove = (id) => { const r = recs.get(id); if (!r) return null; put({ id, type: r.type, date: r.date, createdAt: r.createdAt, deleted: true }); return r; };
  const restore = (r) => put(r);

  /* ---------- configurações, treinos e metas de marcar ---------- */
  const DEFAULTS = { id: 'settings', type: 'settings', name: '', startWeight: null, theme: 'dark', sound: true, goals: { water: [['2000-01-01', 3000]], workouts: [['2000-01-01', 4]] }, lastBackup: null };
  const settings = () => { const s = get('settings') || {}; return { ...DEFAULTS, ...s, goals: s.goals || DEFAULTS.goals }; };
  const saveSettings = (patch) => put({ ...settings(), ...patch });
  const goal = (key, date = FE.calc.today()) => FE.calc.goalAt(settings().goals[key], date);
  const setGoal = (key, value) => { const g = { ...settings().goals }, t = FE.calc.today(); g[key] = [...(g[key] || []).filter(([d]) => d !== t), [g[key] && g[key].length ? t : '2000-01-01', value]]; if (value == null && g[key].every(([, v]) => v == null)) delete g[key]; saveSettings({ goals: g }); };
  const withDefaults = (type, defs) => [...defs.filter((d) => !recs.has(d.id)), ...all(type)].sort((a, b) => (a.order || 99) - (b.order || 99) || (a.createdAt || 0) - (b.createdAt || 0));
  const plans = () => withDefaults('plan', FE.DEFAULT_PLANS);
  const habits = () => withDefaults('habit', FE.DEFAULT_HABITS).map((h) => (h.id === 'habit-doce' && h.name === 'Sem doce' ? { ...h, name: 'Sem açúcar' } : h)); // nome antigo da meta

  /* ---------- backup ---------- */
  const exportJSON = (full) => ({ app: 'fitness-evolution-ai', version: 1, exportedAt: new Date().toISOString(), records: [...(full ? [...FE.DEFAULT_PLANS, ...FE.DEFAULT_HABITS] : []).filter((d) => !recs.has(d.id)), ...recs.values()].filter((r) => !r.deleted && !PRIV.includes(r.type)) }); // leva também os treinos e metas que nunca foram editados
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const okId = (s) => typeof s === 'string' && /^[\w-]{1,80}$/.test(s);
  const validRec = (r) => {
    if (!r || typeof r !== 'object' || !okId(r.id) || !TYPES.includes(r.type) || (DATED.includes(r.type) && !DATE.test(r.date || ''))) return false;
    const N = FE.calc.isNum, sets = (a) => Array.isArray(a) && a.every((s) => s && typeof s === 'object');
    switch (r.type) {
      case 'weight': return N(r.kg); case 'water': return N(r.ml); case 'sleep': return N(r.min); case 'cardio': return N(r.min) && typeof r.mode === 'string';
      case 'meal': return Array.isArray(r.items) && r.items.every((i) => i && typeof i.name === 'string');
      case 'workout': return Array.isArray(r.entries) && r.entries.every((e) => e && okId(e.exId) && typeof e.name === 'string' && sets(e.sets));
      case 'plan': return typeof r.name === 'string' && Array.isArray(r.blocks) && r.blocks.every((b) => b && Array.isArray(b.exercises) && b.exercises.every((e) => e && okId(e.exId)) && sets(b.sets));
      case 'habit': case 'goal': return typeof r.name === 'string';
      case 'food': return typeof r.n === 'string' && Array.isArray(r.g) && !!r.p;
      case 'fav': return Array.isArray(r.items);
      case 'habitlog': return okId(r.habit); case 'planday': return okId(r.planId);
      default: return true;
    }
  };
  const readBackup = (text) => {
    let j; try { j = JSON.parse(text); } catch (e) { throw new Error('O arquivo não é um JSON válido.'); }
    if (!j || j.app !== 'fitness-evolution-ai' || !Array.isArray(j.records)) throw new Error('Este arquivo não é um backup do Fitness Evolution AI.');
    const good = j.records.filter((r) => validRec(r) && !PRIV.includes(r.type)); return { records: good, bad: j.records.length - good.length, exportedAt: j.exportedAt };
  };
  const importRecords = (list, mode) => {
    const before = [...recs.values()].map((r) => ({ ...r })), had = new Set(recs.keys()); let n = 0;
    const now = Math.max(Date.now(), ...before.map((r) => (r.updatedAt || 0) + 1));
    const write = (r) => { const old = recs.get(r.id); if (old && docOf(old) !== docOf(r)) queue(docOf(old), { id: r.id, type: old.type, date: old.date, deleted: true, updatedAt: r.updatedAt - 1 }); recs.set(r.id, r); queue(docOf(r), r); n++; };
    const ids = new Set(list.map((r) => r.id));
    if (mode === 'replace') { before.forEach((r) => { if (!ids.has(r.id) && !r.deleted && !PRIV.includes(r.type)) write({ id: r.id, type: r.type, date: r.date, deleted: true, updatedAt: now }); }); list.forEach((r) => write({ ...r, updatedAt: now })); }
    else list.forEach((r) => { const old = recs.get(r.id), d = !old && !r.updatedAt && [...FE.DEFAULT_PLANS, ...FE.DEFAULT_HABITS].find((x) => x.id === r.id); if (d && JSON.stringify(d) === JSON.stringify(r)) return; /* igual ao que o app já traz */ if (!old || (r.updatedAt || 0) > (old.updatedAt || 0)) write({ ...r, updatedAt: r.updatedAt || now }); });
    saveOutbox(); emit('local'); flush();
    const undo = () => { const t = Date.now() + 1; const m = new Map(before.map((r) => [r.id, r])); [...recs.keys()].forEach((id) => { if (!had.has(id)) { const r = recs.get(id); write({ id, type: r.type, date: r.date, deleted: true, updatedAt: t }); } }); m.forEach((r) => { if (recs.get(r.id).updatedAt !== r.updatedAt) write({ ...r, updatedAt: t }); }); saveOutbox(); emit('local'); flush(); };
    return { n, undo };
  };
  const wipe = () => importRecords([], 'replace');

  const photos = FE.nuvem.photos;

  FE.store = { init, ready, status, on: (f) => listeners.add(f), all, get, raw, put, remove, restore, settings, saveSettings, goal, setGoal, plans, habits, exportJSON, readBackup, importRecords, wipe, photos, flush, uid, pending: () => Object.keys(outbox).length, TYPES, DATED };
})();
