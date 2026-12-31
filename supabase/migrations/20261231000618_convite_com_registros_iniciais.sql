-- Registros que a conta já recebe ao ser criada com este convite (por exemplo, treinos prontos).
-- Só o servidor preenche: o app não tem permissão de escrita nesta coluna.
alter table public.invites add column seed jsonb check (seed is null or jsonb_typeof(seed) = 'array');
