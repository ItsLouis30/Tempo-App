-- Estadísticas de enfoque: una fila por cada sesión de pomodoro o cronómetro.
-- Ejecutar una vez en Supabase > SQL Editor. Se puede repetir sin problemas y
-- no borra ni modifica datos.

begin;

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  -- Al borrar una tarea se conserva el tiempo dedicado, ya sin la tarea.
  task_id uuid references public.tasks(id) on delete set null,
  kind text not null check (kind in ('pomodoro', 'cronometro')),
  minutes integer not null check (minutes > 0),
  ended_at timestamptz not null default now()
);

create index if not exists focus_sessions_user_id_ended_at_idx
  on public.focus_sessions (user_id, ended_at);
create index if not exists focus_sessions_task_id_idx
  on public.focus_sessions (task_id);

-- Cada usuario ve y añade solo sus sesiones, y no se pueden editar. El usuario y
-- la fecha los pone el servidor: por eso no están entre las columnas permitidas.
alter table public.focus_sessions enable row level security;

revoke all on public.focus_sessions from anon, authenticated;
grant select, insert (task_id, kind, minutes) on public.focus_sessions to authenticated;

drop policy if exists "Users view their focus sessions" on public.focus_sessions;
create policy "Users view their focus sessions"
on public.focus_sessions
for select
using (user_id = (select auth.uid()));

drop policy if exists "Users add their focus sessions" on public.focus_sessions;
create policy "Users add their focus sessions"
on public.focus_sessions
for insert
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.tasks
    where tasks.id = focus_sessions.task_id
      and tasks.user_id = (select auth.uid())
  )
);

-- Totales por día (todo el historial, para calcular la racha) y por tarea (los
-- últimos p_days días). Los días se cortan según la zona horaria indicada.
create or replace function public.get_focus_stats(p_time_zone text, p_days integer)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with today as (
    select (now() at time zone p_time_zone)::date as day
  ),
  sessions as (
    select task_id, minutes, (ended_at at time zone p_time_zone)::date as day
    from public.focus_sessions
    where user_id = (select auth.uid())
  )
  select jsonb_build_object(
    'today', (select day from today),
    'days', (
      select coalesce(jsonb_object_agg(d.day, d.minutes), '{}'::jsonb)
      from (select day, sum(minutes) as minutes from sessions group by day) d
    ),
    'tasks', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', x.task_id,
        'title', x.title,
        'minutes', x.minutes
      ) order by x.minutes desc, x.title), '[]'::jsonb)
      from (
        select s.task_id, t.title, sum(s.minutes) as minutes
        from sessions s
        left join public.tasks t on t.id = s.task_id
        where s.day > (select day from today) - p_days
        group by s.task_id, t.title
      ) x
    )
  );
$$;

revoke all on function public.get_focus_stats(text, integer) from public, anon;
grant execute on function public.get_focus_stats(text, integer) to authenticated;

commit;
