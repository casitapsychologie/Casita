-- CASITA LIFE OS · Esquema inicial
-- Una fila por registro. `collection` indica el módulo (tasks, events, goals…)
-- y `data` guarda el registro completo en JSON. Row Level Security garantiza
-- que cada persona solo pueda leer y escribir su propia información.

create table if not exists public.entries (
  id          uuid primary key,
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  collection  text not null,
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists entries_user_collection_idx on public.entries (user_id, collection);
create index if not exists entries_data_gin_idx on public.entries using gin (data jsonb_path_ops);

alter table public.entries enable row level security;

create policy "Leer mis registros" on public.entries
  for select using (auth.uid() = user_id);
create policy "Crear mis registros" on public.entries
  for insert with check (auth.uid() = user_id);
create policy "Editar mis registros" on public.entries
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Eliminar mis registros" on public.entries
  for delete using (auth.uid() = user_id);

-- Fotografías: bucket privado; cada persona usa la carpeta con su id.
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

create policy "Ver mis fotos" on storage.objects
  for select using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Subir mis fotos" on storage.objects
  for insert with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Borrar mis fotos" on storage.objects
  for delete using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
