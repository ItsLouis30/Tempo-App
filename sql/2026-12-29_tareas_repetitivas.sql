-- Tareas repetitivas: al completar una, se crea sola la siguiente con su nueva fecha.
-- Ejecutar una vez en Supabase > SQL Editor, después de 2026-12-29_subtareas.sql.
-- Se puede repetir sin problemas y no borra ni modifica datos.

begin;

alter table public.tasks
  -- Cada cuánto se repite; vacío si no se repite.
  add column if not exists recurrence text
    check (recurrence in ('daily', 'weekdays', 'weekly', 'monthly', 'yearly')),
  -- Día del mes original: una tarea del 31 pasa al 28 en febrero y vuelve al 31 en marzo.
  add column if not exists recurrence_day smallint
    check (recurrence_day between 1 and 31),
  -- La tarea que, al completarse, creó esta.
  add column if not exists repeated_from uuid references public.tasks(id) on delete set null;

-- Una tarea completada nunca crea dos siguientes.
create unique index if not exists tasks_user_id_repeated_from_idx
  on public.tasks (user_id, repeated_from);
create index if not exists tasks_repeated_from_idx
  on public.tasks (repeated_from);

-- Primera fecha posterior tanto a la actual como a este momento: si se completa con
-- retraso, no se acumulan las veces perdidas. Los días se cuentan en hora de Perú.
create or replace function public.next_task_date(p_date timestamptz, p_recurrence text, p_day integer)
returns timestamptz
language plpgsql
stable
set search_path = ''
as $$
declare
  v_start timestamp := p_date at time zone 'America/Lima';
  v_now timestamp := now() at time zone 'America/Lima';
  v_elapsed_days numeric := extract(epoch from v_now - v_start) / 86400;
  v_step integer;
  v_month date;
  v_next timestamp;
begin
  -- Se salta de golpe casi todo lo pasado, para no recorrerlo de uno en uno
  v_step := greatest(1, floor(v_elapsed_days / case p_recurrence
    when 'weekly' then 7 when 'monthly' then 31 when 'yearly' then 366 else 1 end));

  loop
    if p_recurrence in ('daily', 'weekdays') then
      v_next := v_start + make_interval(days => v_step);
    elsif p_recurrence = 'weekly' then
      v_next := v_start + make_interval(days => 7 * v_step);
    else
      v_month := date_trunc('month', v_start) + case p_recurrence
        when 'monthly' then make_interval(months => v_step)
        else make_interval(years => v_step) end;
      v_next := v_month
        + (least(p_day, extract(day from v_month + interval '1 month' - interval '1 day')::integer) - 1)
        + v_start::time;
    end if;

    exit when v_next > v_now
      and (p_recurrence <> 'weekdays' or extract(isodow from v_next) < 6);
    v_step := v_step + 1;
  end loop;

  return v_next at time zone 'America/Lima';
end;
$$;

create or replace function public.repeat_completed_task()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  -- Sin fecha límite, se cuenta desde hoy
  v_due timestamptz := coalesce(
    new.due_date,
    (date_trunc('day', now() at time zone 'America/Lima') + time '23:59') at time zone 'America/Lima'
  );
  v_local date := (v_due at time zone 'America/Lima')::date;
  v_day integer := extract(day from v_local);
  v_next timestamptz;
  v_id uuid;
begin
  -- Se desmarcó: si la siguiente se acaba de crear, se retira. Más tarde se conserva,
  -- porque ya se le pueden haber añadido cosas.
  if old.status = 'done' then
    delete from public.tasks
    where repeated_from = new.id
      and user_id = new.user_id
      and status is distinct from 'done'
      and created_at > now() - interval '10 minutes';
    return null;
  end if;

  if new.status is distinct from 'done' or new.recurrence is null then
    return null;
  end if;

  -- El día original solo vale si la fecha sigue recortada a fin de mes (31 → 28)
  if new.recurrence_day > v_day
    and extract(day from v_local + 1) = 1 then
    v_day := new.recurrence_day;
  end if;

  v_next := public.next_task_date(v_due, new.recurrence, v_day);

  insert into public.tasks (
    user_id, title, description, status, progress, position, priority, start_date, due_date,
    estimated_minutes, pomodoro_cycles, pomodoro_duration, short_break_duration, long_break_duration,
    recurrence, recurrence_day, repeated_from
  )
  values (
    new.user_id, new.title, new.description, 'pending', 0, new.position, new.priority,
    new.start_date + (v_next - v_due), v_next,
    new.estimated_minutes, new.pomodoro_cycles, new.pomodoro_duration, new.short_break_duration, new.long_break_duration,
    new.recurrence, v_day, new.id
  )
  on conflict (user_id, repeated_from) do nothing
  returning id into v_id;

  -- Conserva las etiquetas y las subtareas, estas sin marcar
  if v_id is not null then
    insert into public.task_tags (task_id, tag_id)
    select v_id, tag_id from public.task_tags where task_id = new.id;

    insert into public.subtasks (task_id, title, position)
    select v_id, title, position from public.subtasks where task_id = new.id;
  end if;

  return null;
end;
$$;

drop trigger if exists repeat_completed_task on public.tasks;
create trigger repeat_completed_task
after update of status on public.tasks
for each row
when (old.status is distinct from new.status)
execute function public.repeat_completed_task();

commit;
