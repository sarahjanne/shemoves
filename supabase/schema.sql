-- =========================================================
-- SHEMOVES · estrutura do banco no Supabase
-- Rode uma vez: Supabase → SQL Editor → New query → cole tudo → Run.
-- Pode rodar de novo sem problema (não apaga dados).
-- =========================================================

-- 1) Dados do app (treinos, cargas, medidas): um registro por conta.
create table if not exists public.app_state (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  dados      jsonb       not null,
  atualizado timestamptz not null default now()
);

alter table public.app_state enable row level security;

-- Projetos novos do Supabase não liberam tabelas criadas pelo SQL para o app.
-- Só contas logadas podem usar a tabela (e as regras abaixo limitam cada uma ao próprio registro).
-- Visitantes sem login (anon) continuam sem acesso nenhum.
grant select, insert, update on public.app_state to authenticated;
revoke all on public.app_state from anon;

-- Cada conta só enxerga e altera o próprio registro.
drop policy if exists "app_state: ler o próprio" on public.app_state;
create policy "app_state: ler o próprio" on public.app_state
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "app_state: criar o próprio" on public.app_state;
create policy "app_state: criar o próprio" on public.app_state
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "app_state: alterar o próprio" on public.app_state;
create policy "app_state: alterar o próprio" on public.app_state
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) Fotos de progresso: pasta PRIVADA "fotos", com uma subpasta por conta (<id da conta>/...).
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', false)
on conflict (id) do update set public = false;

drop policy if exists "fotos: ler as próprias" on storage.objects;
create policy "fotos: ler as próprias" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: enviar as próprias" on storage.objects;
create policy "fotos: enviar as próprias" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: trocar as próprias" on storage.objects;
create policy "fotos: trocar as próprias" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: apagar as próprias" on storage.objects;
create policy "fotos: apagar as próprias" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
