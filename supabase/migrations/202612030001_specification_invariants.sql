create or replace function public.lock_specification_for_mutation(specification_uuid uuid)
returns public.specifications language plpgsql security invoker set search_path = public as $$
declare locked public.specifications;
begin
  select * into locked from public.specifications where id = specification_uuid for update;
  if locked.id is null then raise exception 'Specification not found'; end if;
  return locked;
end;
$$;

create or replace function public.validate_specification_completion()
returns trigger language plpgsql security invoker set search_path = public as $$
declare criteria_count integer; checked_count integer; unfinished_count integer;
begin
  if new.status = 'completed' then
    select count(*), count(*) filter (where is_checked) into criteria_count, checked_count
      from public.acceptance_criteria where specification_id = new.id;
    select count(*) into unfinished_count from public.tasks where specification_id = new.id and status <> 'done';
    if criteria_count < 1 then raise exception 'A completed specification requires at least one criterion'; end if;
    if checked_count <> criteria_count then raise exception 'All criteria must be checked before completion'; end if;
    if unfinished_count > 0 then raise exception 'All tasks must be done before completion'; end if;
  end if;
  return new;
end;
$$;

create or replace function public.prevent_completed_specification_delete()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  -- A direct delete must reopen first. During ON DELETE CASCADE from projects,
  -- the parent row has already been removed, so allow the owned child cleanup.
  if old.status = 'completed' and exists (
    select 1 from public.projects where id = old.project_id
  ) then
    raise exception 'Reopen the specification before deleting it';
  end if;
  return old;
end;
$$;

create or replace function public.prevent_completed_specification_child_mutation()
returns trigger language plpgsql security invoker set search_path = public as $$
declare current_spec public.specifications;
begin
  select * into current_spec from public.specifications where id = coalesce(new.specification_id, old.specification_id) for update;
  if current_spec.status = 'completed' then raise exception 'Reopen the specification before changing its children'; end if;
  return coalesce(new, old);
end;
$$;

create trigger specifications_completion_guard before insert or update on public.specifications
for each row execute function public.validate_specification_completion();
create trigger specifications_delete_guard before delete on public.specifications
for each row execute function public.prevent_completed_specification_delete();
create trigger criteria_completed_guard before insert or update or delete on public.acceptance_criteria
for each row execute function public.prevent_completed_specification_child_mutation();
create trigger tasks_completed_guard before insert or update or delete on public.tasks
for each row execute function public.prevent_completed_specification_child_mutation();

create or replace function public.validate_specification_child_mutation()
returns trigger language plpgsql security invoker set search_path = public as $$
declare current_spec public.specifications; criteria_count integer; checked_count integer; unfinished_count integer;
begin
  select * into current_spec from public.specifications where id = coalesce(new.specification_id, old.specification_id) for update;
  if current_spec.status = 'completed' then raise exception 'Reopen the specification before changing its children'; end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists criteria_completed_guard on public.acceptance_criteria;
drop trigger if exists tasks_completed_guard on public.tasks;
create trigger criteria_completed_guard before insert or update or delete on public.acceptance_criteria
for each row execute function public.validate_specification_child_mutation();
create trigger tasks_completed_guard before insert or update or delete on public.tasks
for each row execute function public.validate_specification_child_mutation();
