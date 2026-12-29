-- Correcciones de seguridad: tablero compartido y task_tags.
-- Ejecutar una vez en Supabase > SQL Editor. Se puede repetir sin problemas y
-- no borra ni modifica datos.

begin;

-- 1. task_tags: solo se pueden enlazar tareas y etiquetas propias.
--    Antes, el "with check" no comprobaba de quién era la tarea.
drop policy if exists "Users manage their task tags" on public.task_tags;

create policy "Users manage their task tags"
on public.task_tags
for all
using (
  exists (
    select 1
    from public.tasks
    where tasks.id = task_tags.task_id
      and tasks.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.tasks
    where tasks.id = task_tags.task_id
      and tasks.user_id = auth.uid()
  )
  and exists (
    select 1
    from public.tags
    where tags.id = task_tags.tag_id
      and tags.user_id = auth.uid()
  )
);

-- 2. Tablero compartido: devolver solo lo que se muestra en pantalla.
--    Antes devolvía el perfil completo (incluido quick_notes) y todas las
--    columnas de las tareas. Al añadir campos aquí, recuerda que son públicos.
--    Se borra antes porque la función existente puede devolver otro tipo (json),
--    y "create or replace" no permite cambiarlo.
drop function if exists public.get_shared_board_data(text);

create function public.get_shared_board_data(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_user_id uuid;
begin
    select user_id into v_user_id
    from public.shared_links
    where token = p_token and is_active = true;

    if v_user_id is null then
        return null;
    end if;

    return jsonb_build_object(
        'profile', (
            select jsonb_build_object(
                'full_name', split_part(p.full_name, ' ', 1), -- solo el nombre
                'theme', p.theme
            )
            from public.profiles p
            where p.id = v_user_id
        ),
        'tasks', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'id', t.id,
                'title', t.title,
                'description', t.description,
                'status', t.status,
                'priority', t.priority,
                'start_date', t.start_date,
                'due_date', t.due_date
            ) order by t.position), '[]'::jsonb)
            from public.tasks t
            where t.user_id = v_user_id
        ),
        -- Solo etiquetas que se usan en alguna tarea
        'tags', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'id', tg.id,
                'name', tg.name,
                'color', tg.color
            )), '[]'::jsonb)
            from public.tags tg
            where tg.user_id = v_user_id
              and exists (
                select 1
                from public.task_tags tt
                join public.tasks t on t.id = tt.task_id
                where tt.tag_id = tg.id and t.user_id = v_user_id
              )
        ),
        'task_tags', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'task_id', tt.task_id,
                'tag_id', tt.tag_id
            )), '[]'::jsonb)
            from public.task_tags tt
            join public.tasks t on t.id = tt.task_id
            where t.user_id = v_user_id
        )
    );
end;
$$;

revoke all on function public.get_shared_board_data(text) from public;
grant execute on function public.get_shared_board_data(text) to anon, authenticated;

commit;

-- OPCIONAL: los enlaces creados antes de este cambio tienen un token más débil.
-- Para desactivarlos todos (cada usuario tendrá que generar uno nuevo), ejecuta:
--
-- update public.shared_links set is_active = false where token !~ '^tempo-[0-9a-f]{32}$';
