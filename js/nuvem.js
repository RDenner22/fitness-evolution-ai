/* Conta e sincronização: login, dados e fotos no Supabase.
   A chave abaixo é pública por definição. Quem protege os dados são as regras do banco (supabase/migrations). */
(() => {
  const FE = (window.FE = window.FE || {});
  const URL_ = 'https://ipmrfynverarkpcfboxm.supabase.co', KEY = 'sb_publishable_MyyHL1menykuV9pEkVlGSg_TfKI-RrL';
  const sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const ME = 'fe-user', read = () => { try { return JSON.parse(localStorage.getItem(ME)); } catch (e) { return null; } };
  const keep = (u) => { try { u ? localStorage.setItem(ME, JSON.stringify(u)) : localStorage.removeItem(ME); } catch (e) { /* segue na memória */ } };
  let user = read(), leaving = false, idb = null, tx = null;
  const N = (FE.nuvem = { sb, out: !user, get user() { return user; } });

  const member = async (u) => { const { data, error } = await sb.from('members').select('email,owner').eq('user_id', u.id).maybeSingle(); if (error) throw error; return data; };

  /* ---------- dados ---------- */
  N.backend = async (h) => {
    tx = h.tx; const uid = user.id;
    try { idb = await h.openIDB('fitness-evolution-' + uid); } catch (e) { idb = null; }
    const local = (doc, items) => (idb ? tx(idb, 'docs', 'readwrite', (s) => { const q = s.get(doc); q.onsuccess = () => s.put({ items: { ...((q.result || {}).items || {}), ...items } }, doc); }) : Promise.resolve());
    let cursor = null, busy = null;
    const PAGE = 500, back = (t) => new Date(Date.parse(t) - 60000).toISOString();
    /* busca só o que mudou desde a última vez, com um minuto de folga */
    const pull = () => (busy = busy || (async () => {
      let from = cursor ? back(cursor) : null, last = cursor, n = 0;
      for (;;) {
        let q = sb.from('records').select('id,data,synced_at').order('synced_at').order('id').limit(PAGE); if (from) q = q.gte('synced_at', from);
        const { data, error } = await q; if (error) throw error;
        const docs = {}; data.forEach((r) => { if (r.data && r.data.id === r.id && r.data.type) { const d = h.docOf(r.data); (docs[d] = docs[d] || {})[r.id] = [r.data]; } });
        for (const d in docs) { n += h.absorb(docs[d]); await local(d, docs[d]); }
        if (data.length) last = data[data.length - 1].synced_at;
        if (data.length < PAGE || last === from) break; from = last;
      }
      if (last !== cursor || !cursor) { cursor = last || new Date(0).toISOString(); if (idb) await tx(idb, 'docs', 'readwrite', (s) => s.put({ cursor }, 'meta')); }
      return n;
    })().finally(() => { busy = null; }));
    return {
      mode: 'conta', idb,
      start: async (onItems, onReady) => {
        let open = false; const go = () => { if (!open) { open = true; onReady(); } };
        if (idb) { const docs = await tx(idb, 'docs', 'readonly', (s, out) => { const q = s.getAll(); q.onsuccess = () => out(q.result); }).catch(() => []); docs.forEach((d) => { if (d.cursor) cursor = d.cursor; else h.absorb(d.items); }); if (cursor) { go(); onItems(); } }
        const sync = async () => { try { const n = await pull(); const first = !open; go(); if (n && !first) onItems(); } catch (e) { if (!open) setTimeout(sync, 5000); } };
        N.sync = sync; sync();
        window.addEventListener('online', sync);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
        setInterval(() => { if (!document.hidden) sync(); }, 60000);
      },
      write: async (doc, items) => {
        await local(doc, items);
        const rows = Object.entries(items).map(([id, [r]]) => ({ user_id: uid, id, updated_at: r.updatedAt || 0, data: r }));
        const { error } = await sb.from('records').upsert(rows, { onConflict: 'user_id,id' }); if (error) throw error;
      },
    };
  };

  /* ---------- fotos: só no aparelho, ou também na conta se a pessoa autorizar ---------- */
  const getB = (id) => (idb ? tx(idb, 'photos', 'readonly', (s, out) => { const q = s.get(id); q.onsuccess = () => out(q.result); }) : Promise.resolve(null));
  const putB = (id, b) => (idb ? tx(idb, 'photos', 'readwrite', (s) => s.put(b, id)) : Promise.reject(new Error('Este navegador não deixa guardar fotos.')));
  N.photos = {
    put: async (blob) => {
      const id = FE.store.uid();
      if (!FE.store.settings().cloudPhotos) { await putB(id, blob); return 'l:' + id; }
      const { error } = await sb.storage.from('photos').upload(`${user.id}/${id}`, blob, { contentType: blob.type || 'image/jpeg' }); if (error) throw new Error('A foto não foi enviada. Confira a internet e tente de novo.');
      await putB(id, blob).catch(() => {}); return 's:' + id;
    },
    url: async (ref) => {
      const m = /^([ls]):([\w-]+)$/.exec(ref || ''); if (!m) return null; let b = await getB(m[2]);
      if (!b && m[1] === 's') { const { data, error } = await sb.storage.from('photos').download(`${user.id}/${m[2]}`); if (error) return null; b = data; putB(m[2], b).catch(() => {}); }
      return b ? URL.createObjectURL(b) : null;
    },
    del: async (ref) => { const m = /^([ls]):([\w-]+)$/.exec(ref || ''); if (!m) return false; try { if (m[1] === 's') { const { error } = await sb.storage.from('photos').remove([`${user.id}/${m[2]}`]); if (error) return false; } if (idb) await tx(idb, 'photos', 'readwrite', (s) => s.delete(m[2])); return true; } catch (e) { return false; } },
  };

  /* ---------- entrar ---------- */
  const ERR = { email: ['Confira o e-mail.', 'email'], senha: ['Use uma senha com 8 caracteres ou mais, que não seja óbvia.', 'password'], convite: ['Este código não vale, já foi usado ou passou do prazo.', 'code'], existe: ['Este e-mail já tem conta. Toque em Entrar.', 'email'] };
  const call = async (body, token) => {
    let r, j; try { r = await fetch(URL_ + '/functions/v1/conta', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }); j = await r.json(); } catch (e) { throw new FE.ui.FormError('Sem conexão. Confira a internet e tente de novo.'); }
    if (!r.ok) { const [m, f] = ERR[j.error] || ['Não funcionou agora. Tente de novo em alguns instantes.']; throw new FE.ui.FormError(m, f); }
  };
  const invite = () => (/^#convite-([\w-]+)$/.exec(location.hash) || [])[1] || '';
  let mode = invite() ? 'codigo' : 'entrar', typed = '';
  N.screen = () => {
    const U = FE.ui, novo = mode === 'codigo'; document.body.classList.add('wait'); document.body.dataset.tab = 'entrar';
    document.getElementById('app').innerHTML = `<div class="porta"><b class="pmarca">FE</b><h1>Fitness Evolution AI</h1>
      <div class="hw" role="group" aria-label="Como entrar">${[['entrar', 'Entrar', 'Já tenho conta'], ['codigo', 'Usar código', 'Convite ou senha nova']].map(([k, a, b]) => `<button type="button" data-a="porta" data-v="${k}" aria-pressed="${mode === k}"><b>${a}</b><small>${b}</small></button>`).join('')}</div>
      <form data-f="porta" novalidate>${novo ? U.field('code', 'Código', { value: invite(), attrs: 'autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="20"' }) : ''}${U.field('email', 'E-mail', { type: 'email', value: typed, attrs: 'autocomplete="username" inputmode="email" autocapitalize="none"' })}${U.field('password', novo ? 'Crie uma senha, com 8 caracteres ou mais' : 'Senha', { type: 'password', attrs: `autocomplete="${novo ? 'new-password' : 'current-password'}"` })}<p class="err" role="alert" hidden></p><button class="btn wide" type="submit">${novo ? 'Criar conta' : 'Entrar'}</button></form>
      <p class="mut">${novo ? 'Seus registros ficam numa área só sua. As fotos ficam no aparelho, a menos que você autorize guardar na conta.' : 'Esqueceu a senha? Peça um código a quem convidou você e toque em Usar código.'}</p></div>`;
  };
  const enter = async (email, password) => {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new FE.ui.FormError(error.code === 'invalid_credentials' ? 'E-mail ou senha não conferem.' : error.status === 429 ? 'Muitas tentativas. Espere um minuto.' : 'Não consegui entrar agora. Confira a internet e tente de novo.', error.code === 'invalid_credentials' ? 'password' : undefined);
    const m = await member(data.user).catch(() => { throw new FE.ui.FormError('Não consegui entrar agora. Tente de novo.'); });
    if (!m) { await sb.auth.signOut({ scope: 'local' }); throw new FE.ui.FormError('Esta conta não tem convite.'); }
    user = { id: data.user.id, email: m.email, owner: m.owner }; keep(user);
    if (/^#convite-/.test(location.hash)) history.replaceState(null, '', location.pathname); location.reload();
  };

  N.boot = () => {
    const U = FE.ui, { act, forms, inputs, esc, icon, fmt } = U, S = FE.store;
    act.porta = (v) => { const e = document.getElementById('f-email'); typed = e ? e.value : typed; mode = v; N.screen(); };
    forms.porta = async (v, _, f) => {
      const email = v.email.trim().toLowerCase(), b = f.querySelector('.btn'), t = b.textContent;
      if (mode === 'codigo' && !v.code.trim()) throw new U.FormError('Digite o código que você recebeu.', 'code');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new U.FormError(...ERR.email);
      if (mode === 'codigo' ? v.password.length < 8 : !v.password) throw new U.FormError(...(mode === 'codigo' ? ERR.senha : ['Digite sua senha.', 'password']));
      b.disabled = true; b.textContent = 'Um instante'; try { if (mode === 'codigo') await call({ action: 'entrar', email, password: v.password, code: v.code }); await enter(email, v.password); } catch (e) { b.disabled = false; b.textContent = t; throw e; }
    };

    /* ---------- conta, em Ajustes ---------- */
    N.card = () => U.card('Sua conta', `<p>${esc(user.email)}</p><p class="mut">Seus registros são salvos na sua conta e aparecem em todo aparelho em que você entrar. Sem internet, o app guarda aqui e envia depois.</p>
      <label class="chk"><input type="checkbox" id="cloudPhotos" data-c="cloudPhotos"${S.settings().cloudPhotos ? ' checked' : ''}><span>Guardar minhas fotos na conta</span></label><p class="mut">Desligado, as fotos ficam só neste aparelho. Ligado, as próximas fotos vão para uma área privada no servidor (Supabase) e aparecem nos seus outros aparelhos.</p>
      <ul class="menu">${user.owner ? `<li><button data-a="convites"><span>Convidar pessoas</span>${icon('next', 18)}</button></li>` : ''}<li><button data-a="sair"><span>Sair</span></button></li><li><button class="danger" data-a="exConta"><span>Excluir minha conta</span></button></li></ul>`);
    inputs.cloudPhotos = (_, el) => { S.saveSettings({ cloudPhotos: el.checked }); U.toast(el.checked ? 'As próximas fotos vão para a sua conta' : 'As próximas fotos ficam só neste aparelho'); };

    const link = (c) => `${location.origin}${location.pathname}#convite-${c}`;
    const list = async () => { const { data, error } = await sb.from('invites').select('code,note,email,used_at,expires_at').order('created_at', { ascending: false }).limit(50); if (error) throw new Error('Não consegui abrir os convites. Confira a internet.'); return data; };
    const paint = async () => { const l = await list(), now = Date.now(); U.sheet('Convites', `<form data-f="convite" novalidate>${U.field('note', 'Nome de quem vai receber', { attrs: 'maxlength="60"' })}${U.field('email', 'E-mail, só para trocar senha esquecida', { type: 'email', ph: 'Deixe vazio num convite novo', attrs: 'autocomplete="off" autocapitalize="none"' })}<p class="err" role="alert" hidden></p><button class="btn wide" type="submit">Criar código</button></form>
      <p class="mut">Cada código serve para uma pessoa, uma vez, por 14 dias.</p><ul class="cvs">${l.map((i) => { const st = i.used_at ? 'Usado' : Date.parse(i.expires_at) < now ? 'Venceu' : ''; return `<li><span><b>${esc(i.note || i.email || 'Sem nome')}</b><small>${i.email ? 'Senha nova, ' : ''}${st || esc(i.code)}</small></span>${st ? '' : `<button class="btn sm" data-a="mandar" data-v="${esc(i.code)}">Enviar</button>`}<button type="button" class="bin" data-a="tiraConv" data-v="${esc(i.code)}" aria-label="Apagar o convite de ${esc(i.note || 'sem nome')}">${icon('trash', 20)}</button></li>`; }).join('')}</ul>`); };
    act.convites = paint;
    forms.convite = async (v) => { const email = v.email.trim().toLowerCase(), note = v.note.trim(); if (!note && !email) throw new U.FormError('Diga para quem é o código.', 'note'); if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new U.FormError(...ERR.email); const { error } = await sb.from('invites').insert({ note, email: email || null }); if (error) throw new U.FormError('Não consegui criar o código. Confira a internet.'); await paint(); };
    act.mandar = async (c) => { const text = `Seu acesso ao Fitness Evolution AI: ${link(c)}`; if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(link(c)); U.toast('Link copiado'); } catch (e) { U.toast(`Código: ${c}`); } };
    act.tiraConv = async (c) => { const { error } = await sb.from('invites').delete().eq('code', c); if (error) throw new Error('Não consegui apagar agora.'); await paint(); };

    const clear = async () => { leaving = true; const id = user.id; await sb.auth.signOut({ scope: 'local' }).catch(() => {}); if (idb) idb.close(); await new Promise((ok) => { const q = indexedDB.deleteDatabase('fitness-evolution-' + id); q.onsuccess = q.onerror = q.onblocked = ok; setTimeout(ok, 1500); }); try { Object.keys(localStorage).filter((k) => /^(fe-|sb-)/.test(k) && k !== 'fe-theme').forEach((k) => localStorage.removeItem(k)); } catch (e) { /* nada a limpar */ } location.hash = ''; location.reload(); };
    const localPhotos = () => [...S.all('photo'), ...S.all('me')].map((p) => p.ref).concat(S.all('meal').map((m) => m.photo)).filter((r) => /^l:/.test(r || '')).length;
    act.sair = async () => { await S.flush(); const p = S.pending(), f = localPhotos(); U.confirmSheet('Sair desta conta?', `${p ? 'Há registros que ainda não foram enviados e eles serão perdidos. Espere a internet voltar antes de sair. ' : 'Seus registros continuam guardados na conta. '}${f ? `${fmt.pl(f, 'foto que está', 'fotos que estão')} só neste aparelho ${f === 1 ? 'será apagada' : 'serão apagadas'}.` : ''}`, 'Sair', clear); };
    act.exConta = () => U.sheet('Excluir minha conta', `<form data-f="exConta" novalidate><p>Sua conta, todos os registros e as fotos serão apagados do servidor e deste aparelho. Não dá para desfazer. Exporte um backup antes, se quiser guardar.</p>${U.field('ok', 'Digite EXCLUIR para confirmar', { attrs: 'autocomplete="off"' })}<p class="err" role="alert" hidden></p><div class="fa"><button type="button" class="btn ghost" data-a="closeSheet">Cancelar</button><button class="btn dangerbg" type="submit">Excluir conta</button></div></form>`);
    forms.exConta = async (v) => { if (v.ok.trim().toUpperCase() !== 'EXCLUIR') throw new U.FormError('Digite EXCLUIR para continuar.', 'ok'); const { data } = await sb.auth.getSession(); if (!data.session) throw new U.FormError('Sem conexão. Tente de novo com internet.'); await call({ action: 'excluir' }, data.session.access_token); await clear(); };

    /* a sessão terminou no servidor: volta para a tela de entrar, sem apagar o que falta enviar */
    sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && user && !leaving) { keep(null); location.reload(); } });
    if (N.out) return N.screen();
    FE.render(); S.init();
    sb.auth.getSession().then(async ({ data, error }) => { if (!data.session) { if (!error) { keep(null); location.reload(); } return; } const m = await member(data.session.user); if (m && m.owner !== user.owner) { user = { ...user, owner: m.owner }; keep(user); } }).catch(() => {});
  };
})();
