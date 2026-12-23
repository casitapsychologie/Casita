-- ════════════════════════════════════════════════════════════════════════
-- CASITA LIFE OS · Esquema relacional (fase 4)
--
-- Principios
-- · Cada fila pertenece a una persona (owner_id = auth.uid()) y Row Level
--   Security impide leer o escribir filas ajenas.
-- · Los IDs son UUID generados en el dispositivo: así el mismo registro tiene
--   el mismo ID en el teléfono, el iPad y la nube, y nunca se duplica.
-- · Sincronización incremental: updated_at lo fija el servidor en cada
--   escritura; los dispositivos piden «lo cambiado desde mi último cursor».
-- · Borrado lógico (deleted_at) para que los demás dispositivos se enteren.
-- · client_updated_at es la hora de edición en el dispositivo. Si llega una
--   versión más antigua que la guardada, el servidor la ignora (gana la última
--   edición), sin errores.
-- · Las relaciones usan claves foráneas compuestas (id, owner_id): es
--   imposible vincular un registro propio con uno de otra persona.
-- ════════════════════════════════════════════════════════════════════════

create schema if not exists app;

-- ───────── Funciones comunes ─────────

-- Escrituras de las tablas principales: fija updated_at del servidor, protege
-- owner_id/created_at y descarta versiones más antiguas que la guardada.
create or replace function app.sync_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at := clock_timestamp();
    new.created_at := coalesce(new.created_at, clock_timestamp());
    return new;
  end if;
  if new.client_updated_at < old.client_updated_at then
    return null; -- versión más antigua: se ignora sin error
  end if;
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  new.updated_at := clock_timestamp();
  return new;
end $$;

-- Tablas hijas (hitos, pasos, elementos, registros): updated_at y dueño protegido.
create or replace function app.child_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;

-- ───────── Organización ─────────

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) <= 80),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.user_preferences (
  owner_id          uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data              jsonb not null default '{}'::jsonb,
  client_updated_at timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Catálogo de etiquetas de cada persona (los registros guardan los nombres en `tags text[]`)
create table public.tags (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name        text not null check (char_length(name) between 1 and 60),
  color       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (owner_id, name)
);

-- Perfil y preferencias automáticos al crear la cuenta
create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.user_preferences (owner_id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_new_user();

-- Columnas comunes de las tablas principales sincronizadas:
-- id, owner_id, created_at, updated_at, client_updated_at, deleted_at,
-- status, category, tags, favorite, photo_id y extra (campos del dispositivo
-- que no tienen columna propia: así nunca se pierde información).

-- ───────── 02 · Metas y proyectos (primero: otras tablas los referencian) ─────────

create table public.goals (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  description       text,
  horizon           text not null default 'anual' check (horizon in ('anual', 'trimestral', 'mensual')),
  area              text,
  start_date        date,
  target_date       date,
  priority          text check (priority in ('alta', 'media', 'baja')),
  manual_progress   smallint check (manual_progress between 0 and 100),
  why               text,
  status            text not null default 'pendiente' check (status in ('pendiente', 'en curso', 'pausada', 'alcanzada')),
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, owner_id)
);

create table public.goal_milestones (
  id          uuid primary key,
  owner_id    uuid not null default auth.uid(),
  goal_id     uuid not null,
  position    integer not null default 0,
  text        text not null,
  done        boolean not null default false,
  done_on     date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  foreign key (goal_id, owner_id) references public.goals (id, owner_id) on delete cascade
);

create table public.projects (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  description       text,
  objectives        text[] not null default '{}',
  start_date        date,
  end_date          date,
  budget            numeric(16, 2) check (budget is null or budget >= 0),
  goal_id           uuid,
  status            text not null default 'En curso' check (status in ('Idea', 'En curso', 'En pausa', 'Terminado')),
  category          text check (category is null or category in ('Personal', 'Familiar', 'Profesional', 'Empresarial')),
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, owner_id),
  foreign key (goal_id, owner_id) references public.goals (id, owner_id) on delete set null (goal_id)
);

create table public.learning_items (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  source            text,
  target_date       date,
  progress          smallint check (progress between 0 and 100),
  url               text,
  notes             text,
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz
);

-- ───────── 01 · Mi día a día ─────────

create table public.tasks (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  description       text,
  due_date          date,
  priority          text check (priority in ('alta', 'media', 'baja')),
  repeat            text not null default 'ninguna' check (repeat in ('ninguna', 'diaria', 'semanal', 'mensual', 'anual')),
  repeat_history    date[] not null default '{}',
  done_at           timestamptz,
  -- Relación proyecto ↔ pendientes (equivale a project_tasks) y meta ↔ pendientes
  project_id        uuid,
  goal_id           uuid,
  status            text not null default 'pendiente' check (status in ('pendiente', 'en curso', 'completada')),
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  foreign key (project_id, owner_id) references public.projects (id, owner_id) on delete set null (project_id),
  foreign key (goal_id, owner_id) references public.goals (id, owner_id) on delete set null (goal_id)
);

create table public.calendar_events (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  description       text,
  start_date        date not null,
  start_time        time,
  end_time          time,
  place             text,
  important         boolean not null default false,
  repeat            text not null default 'ninguna' check (repeat in ('ninguna', 'diaria', 'semanal', 'mensual', 'anual')),
  repeat_until      date,
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz
);

create table public.habits (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  frequency         text not null default 'diario' check (frequency in ('diario', 'dias')),
  weekdays          smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  why               text,
  archived          boolean not null default false,
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, owner_id)
);

create table public.habit_logs (
  id          uuid primary key, -- determinista: el mismo día marcado en dos dispositivos es una sola fila
  owner_id    uuid not null default auth.uid(),
  habit_id    uuid not null,
  log_date    date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (habit_id, log_date),
  foreign key (habit_id, owner_id) references public.habits (id, owner_id) on delete cascade
);

create table public.routines (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  moment            text,
  duration_minutes  integer check (duration_minutes is null or duration_minutes >= 0),
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, owner_id)
);

create table public.routine_steps (
  id          uuid primary key,
  owner_id    uuid not null default auth.uid(),
  routine_id  uuid not null,
  position    integer not null default 0,
  text        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (id, owner_id),
  foreign key (routine_id, owner_id) references public.routines (id, owner_id) on delete cascade
);

-- Seguimiento de rutinas: paso cumplido en una fecha
create table public.routine_step_logs (
  id          uuid primary key, -- determinista (paso + fecha)
  owner_id    uuid not null default auth.uid(),
  routine_id  uuid not null,
  step_id     uuid not null,
  log_date    date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (step_id, log_date),
  foreign key (routine_id, owner_id) references public.routines (id, owner_id) on delete cascade,
  foreign key (step_id, owner_id) references public.routine_steps (id, owner_id) on delete cascade
);

create table public.daily_pages (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  day               date not null,
  intention         text,
  notes             text,
  priorities        jsonb not null default '[]'::jsonb,
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz
);

create table public.wins (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  day               date not null,
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz
);

-- ───────── 06 · Mi espacio creativo ─────────

create table public.notes (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text,
  body              text,
  project_id        uuid,
  goal_id           uuid,
  status            text not null default 'activa' check (status in ('activa', 'archivada')),
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  foreign key (project_id, owner_id) references public.projects (id, owner_id) on delete set null (project_id),
  foreign key (goal_id, owner_id) references public.goals (id, owner_id) on delete set null (goal_id)
);

create table public.ideas (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  body              text,
  project_id        uuid,
  goal_id           uuid,
  status            text not null default 'nueva' check (status in ('nueva', 'en desarrollo', 'realizada')),
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  foreign key (project_id, owner_id) references public.projects (id, owner_id) on delete set null (project_id),
  foreign key (goal_id, owner_id) references public.goals (id, owner_id) on delete set null (goal_id)
);

create table public.custom_lists (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title             text not null check (char_length(title) between 1 and 500),
  is_template       boolean not null default false,
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  extra             jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, owner_id)
);

create table public.custom_list_items (
  id          uuid primary key,
  owner_id    uuid not null default auth.uid(),
  list_id     uuid not null,
  position    integer not null default 0,
  text        text not null,
  done        boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  foreign key (list_id, owner_id) references public.custom_lists (id, owner_id) on delete cascade
);

-- ───────── Módulos de la fase 5 (estructura extensible) ─────────
-- Finanzas, ahorros, compras, hogar, familia, viajes, bienestar, salud,
-- vision board, biblioteca, recuerdos, colecciones… se sincronizan desde ya
-- como documentos JSON por colección. Cuando un módulo necesite consultas o
-- restricciones propias, se le crea su tabla y se migra desde aquí con el
-- mismo patrón (columnas comunes + mapeo en src/data/sync/mappers.ts).
create table public.module_records (
  id                uuid primary key,
  owner_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  collection        text not null check (collection ~ '^[a-zA-Z]{2,40}$'),
  data              jsonb not null,
  status            text,
  category          text,
  tags              text[] not null default '{}',
  favorite          boolean not null default false,
  photo_id          uuid,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at        timestamptz
);

-- ───────── Disparadores, índices, permisos y RLS ─────────

do $$
declare
  t text;
  main_tables text[] := array['goals', 'projects', 'learning_items', 'tasks', 'calendar_events', 'habits', 'routines',
                              'daily_pages', 'wins', 'notes', 'ideas', 'custom_lists', 'module_records'];
  child_tables text[] := array['goal_milestones', 'habit_logs', 'routine_steps', 'routine_step_logs', 'custom_list_items'];
begin
  foreach t in array main_tables loop
    execute format('create trigger sync_write before insert or update on public.%I for each row execute function app.sync_write()', t);
    execute format('create index %I on public.%I (owner_id, updated_at)', t || '_owner_updated_idx', t);
  end loop;
  foreach t in array child_tables loop
    execute format('create trigger child_write before insert or update on public.%I for each row execute function app.child_write()', t);
    execute format('create index %I on public.%I (owner_id, updated_at)', t || '_owner_updated_idx', t);
  end loop;
  foreach t in array main_tables || child_tables || array['profiles', 'user_preferences', 'tags'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array main_tables || child_tables || array['user_preferences', 'tags'] loop
    execute format('create policy "Ver lo mío" on public.%I for select to authenticated using (owner_id = (select auth.uid()))', t);
    execute format('create policy "Crear lo mío" on public.%I for insert to authenticated with check (owner_id = (select auth.uid()))', t);
    execute format('create policy "Editar lo mío" on public.%I for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
    execute format('create policy "Borrar lo mío" on public.%I for delete to authenticated using (owner_id = (select auth.uid()))', t);
  end loop;
end $$;

create policy "Ver mi perfil" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Editar mi perfil" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Índices para relaciones y consultas frecuentes
create index goal_milestones_goal_idx on public.goal_milestones (goal_id);
create index projects_goal_idx on public.projects (goal_id);
create index tasks_project_idx on public.tasks (project_id);
create index tasks_goal_idx on public.tasks (goal_id);
create index tasks_owner_due_idx on public.tasks (owner_id, due_date) where deleted_at is null;
create index calendar_events_owner_date_idx on public.calendar_events (owner_id, start_date) where deleted_at is null;
create index habit_logs_habit_idx on public.habit_logs (habit_id);
create index routine_steps_routine_idx on public.routine_steps (routine_id);
create index routine_step_logs_routine_idx on public.routine_step_logs (routine_id);
create index daily_pages_owner_day_idx on public.daily_pages (owner_id, day);
create index wins_owner_day_idx on public.wins (owner_id, day);
create index notes_project_idx on public.notes (project_id);
create index notes_goal_idx on public.notes (goal_id);
create index ideas_project_idx on public.ideas (project_id);
create index ideas_goal_idx on public.ideas (goal_id);
create index custom_list_items_list_idx on public.custom_list_items (list_id);
create index module_records_owner_collection_idx on public.module_records (owner_id, collection, updated_at);
create index tasks_tags_idx on public.tasks using gin (tags);
create index notes_tags_idx on public.notes using gin (tags);
