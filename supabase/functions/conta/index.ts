// Conta: cadastro com convite, nova senha com código e exclusão da conta.
// Roda sem verify_jwt porque quem se cadastra ainda não tem login: o convite de uso único é a autorização.
// A exclusão confere o token da pessoa aqui dentro.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
const secret = keys.default || Object.values(keys)[0] || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret as string, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const fail = (error: string, status = 400) => out(status, { error });

async function enter(b: Record<string, unknown>) {
  const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || ''), code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail('email');
  if (password.length < 8 || password.length > 72) return fail('senha');
  if (!code || code.length > 40) return fail('convite');
  // marca o convite como usado de uma vez só: dois pedidos ao mesmo tempo não aproveitam o mesmo código
  const now = new Date().toISOString();
  const { data: inv, error } = await db.from('invites').update({ used_at: now }).eq('code', code).is('used_at', null).gt('expires_at', now).select('owner,email').maybeSingle();
  if (error) { console.error('convite', error.message); return fail('servidor', 500); }
  if (!inv) return fail('convite');
  const giveBack = () => db.from('invites').update({ used_at: null }).eq('code', code);
  if (inv.email && inv.email.trim().toLowerCase() !== email) { await giveBack(); return fail('convite'); }
  const { data: who } = await db.from('members').select('user_id').eq('email', email).maybeSingle();
  if (who) {
    // só um código feito para este e-mail troca a senha; convite comum não
    if (!inv.email) { await giveBack(); return fail('existe'); }
    const { error: e } = await db.auth.admin.updateUserById(who.user_id, { password });
    if (e) { await giveBack(); return fail(e.code === 'weak_password' ? 'senha' : 'servidor'); }
    return out(200, { ok: true });
  }
  const { data: made, error: e } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (e || !made.user) { console.error('criar', e?.code); await giveBack(); return fail(e?.code === 'weak_password' ? 'senha' : e?.code === 'email_exists' ? 'existe' : 'servidor'); }
  const { error: m } = await db.from('members').insert({ user_id: made.user.id, email, owner: inv.owner });
  if (m) { console.error('membro', m.message); await db.auth.admin.deleteUser(made.user.id); await giveBack(); return fail('servidor', 500); }
  return out(200, { ok: true });
}

async function remove(req: Request) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return fail('login', 401);
  const id = data.user.id;
  for (;;) {
    const { data: files, error: e } = await db.storage.from('photos').list(id, { limit: 100 });
    if (e) return fail('servidor', 500);
    if (!files.length) break;
    const { error: d } = await db.storage.from('photos').remove(files.map((f) => `${id}/${f.name}`));
    if (d) return fail('servidor', 500);
  }
  const { error: u } = await db.auth.admin.deleteUser(id);
  return u ? fail('servidor', 500) : out(200, { ok: true });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('metodo', 405);
  try {
    const b = await req.json();
    if (b.action === 'entrar') return await enter(b);
    if (b.action === 'excluir') return await remove(req);
    return fail('acao');
  } catch (e) { console.error(e instanceof Error ? e.message : 'erro'); return fail('servidor', 500); }
});
