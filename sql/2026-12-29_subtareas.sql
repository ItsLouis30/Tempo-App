-- Subtareas: la lista de pasos dentro de cada tarea.
-- Ejecutar una vez en Supabase > SQL Editor. Se puede repetir sin problemas y
-- no borra ni modifica datos.

begin;

create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  -- Al borrar la tarea se borran sus subtareas.
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 500),
  done boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists subtasks_task_id_idx on public.subtasks (task_id);
create index if not exists subtasks_user_id_created_at_idx on public.subtasks (user_id, created_at);

-- Cada usuario ve y cambia solo sus subtareas. El usuario lo pone el servidor y una
-- subtarea no se puede pasar a otra tarea: por eso no están entre las columnas permitidas.
alter table public.subtasks enable row level security;

revoke all on public.subtasks from anon, authenticated;
grant select, delete on public.subtasks to authenticated;
grant insert (id, task_id, title, done, position) on public.subtasks to authenticated;
grant update (title, done, position) on public.subtasks to authenticated;

drop policy if exists "Users view their subtasks" on public.subtasks;
create policy "Users view their subtasks"
on public.subtasks
for select
using (user_id = (select auth.uid()));

drop policy if exists "Users add subtasks to their tasks" on public.subtasks;
create policy "Users add subtasks to their tasks"
on public.subtasks
for insert
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.tasks
    where tasks.id = subtasks.task_id
      and tasks.user_id = (select auth.uid())
  )
);

drop policy if exists "Users update their subtasks" on public.subtasks;
create policy "Users update their subtasks"
on public.subtasks
for update
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users delete their subtasks" on public.subtasks;
create policy "Users delete their subtasks"
on public.subtasks
for delete
using (user_id = (select auth.uid()));

commit;
