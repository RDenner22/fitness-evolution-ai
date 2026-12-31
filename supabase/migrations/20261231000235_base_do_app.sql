-- Quem pode usar o app. A linha só é criada pela função "conta", depois de validar o convite.
create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  owner boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.members enable row level security;
create policy "membro ve a propria linha" on public.members
  for select to authenticated using ((select auth.uid()) = user_id);

-- Convites de uso único. Só o dono do app cria, vê e apaga.
create table public.invites (
  code text primary key default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  note text not null default '' check (char_length(note) <= 60),
  email text check (char_length(email) <= 254),
  owner boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz
);
alter table public.invites enable row level security;
create policy "dono ve convites" on public.invites for select to authenticated
  using (exists (select 1 from public.members m where m.user_id = (select auth.uid()) and m.owner));
create policy "dono cria convites" on public.invites for insert to authenticated
  with check (not owner and exists (select 1 from public.members m where m.user_id = (select auth.uid()) and m.owner));
create policy "dono apaga convites" on public.invites for delete to authenticated
  using (exists (select 1 from public.members m where m.user_id = (select auth.uid()) and m.owner));

-- Registros do app: um por linha, o conteúdo em JSON.
create table public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  updated_at bigint not null,
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  synced_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index records_user_synced_idx on public.records (user_id, synced_at, id);
alter table public.records enable row level security;
create policy "le os proprios registros" on public.records for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "cria os proprios registros" on public.records for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.members m where m.user_id = (select auth.uid())));
create policy "atualiza os proprios registros" on public.records for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (select 1 from public.members m where m.user_id = (select auth.uid())));

-- A versão mais recente de um registro sempre vence, mesmo que outro aparelho envie depois.
create function public.records_keep_newest() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then return null; end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;
revoke execute on function public.records_keep_newest() from public, anon, authenticated;
create trigger records_keep_newest before insert or update on public.records
  for each row execute function public.records_keep_newest();

-- Permissões mínimas: visitante sem login não acessa nada.
revoke all on public.members, public.invites, public.records from anon, authenticated;
grant select on public.members to authenticated;
grant select, delete on public.invites to authenticated;
grant insert (note, email) on public.invites to authenticated;
grant select, insert, update on public.records to authenticated;
grant select, insert, update, delete on public.members, public.invites, public.records to service_role;

-- Fotos: área privada, uma pasta por pessoa.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 6291456, array['image/webp', 'image/jpeg', 'image/png']);
create policy "le as proprias fotos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "envia as proprias fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.members m where m.user_id = (select auth.uid())));
create policy "apaga as proprias fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
