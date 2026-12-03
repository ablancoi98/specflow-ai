create extension if not exists pgcrypto;

create type public.project_status as enum ('active', 'archived');
create type public.specification_status as enum ('draft', 'in_progress', 'completed');
create type public.task_priority as enum ('low', 'medium', 'high');
create type public.task_status as enum ('todo', 'in_progress', 'in_review', 'done');
create type public.change_scope as enum ('in_scope', 'out_of_scope');
create type public.change_request_status as enum ('pending', 'approved', 'rejected');

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = timezone('utc', now()); return new; end;
$$;

create table public.projects (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160), client_name text not null check (char_length(client_name) between 1 and 160),
  description text not null default '' check (char_length(description) <= 5000), status public.project_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()), updated_at timestamptz not null default timezone('utc', now())
);
create table public.specifications (
  id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200), description text not null default '', status public.specification_status not null default 'draft',
  source_change_request_id uuid unique, created_at timestamptz not null default timezone('utc', now()), updated_at timestamptz not null default timezone('utc', now())
);
create table public.acceptance_criteria (
  id uuid primary key default gen_random_uuid(), specification_id uuid not null references public.specifications(id) on delete cascade,
  description text not null check (char_length(description) between 1 and 1000), is_checked boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()), updated_at timestamptz not null default timezone('utc', now())
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(), specification_id uuid not null references public.specifications(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200), description text not null default '', priority public.task_priority not null default 'medium', status public.task_status not null default 'todo',
  github_repo_key text, github_issue_id text, created_at timestamptz not null default timezone('utc', now()), updated_at timestamptz not null default timezone('utc', now()),
  check ((github_repo_key is null) = (github_issue_id is null))
);
create table public.change_requests (
  id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200), description text not null default '', scope public.change_scope not null,
  rationale text not null, estimated_hours numeric(8,2) not null check (estimated_hours between 0 and 100000), additional_cost_eur numeric(12,2) not null check (additional_cost_eur between 0 and 100000000), delivery_impact_days integer not null check (delivery_impact_days between 0 and 36500),
  status public.change_request_status not null default 'pending', decision_note text, decided_at timestamptz, created_at timestamptz not null default timezone('utc', now()), updated_at timestamptz not null default timezone('utc', now()),
  check (status = 'pending' or (decision_note is not null and decided_at is not null))
);
create table public.project_integrations (
  id uuid primary key default gen_random_uuid(), project_id uuid not null unique references public.projects(id) on delete cascade,
  repo_owner text not null check (repo_owner ~ '^[A-Za-z0-9_.-]+$'), repo_name text not null check (repo_name ~ '^[A-Za-z0-9_.-]+$'), canonical_repo_key text not null unique,
  created_at timestamptz not null default timezone('utc', now()), updated_at timestamptz not null default timezone('utc', now())
);
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade, actor_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (char_length(action) between 1 and 100), entity_type text not null check (char_length(entity_type) between 1 and 100), entity_id uuid not null, metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'), occurred_at timestamptz not null default timezone('utc', now())
);
alter table public.change_requests add constraint change_requests_id_project_unique unique (id, project_id);
alter table public.specifications add constraint specifications_project_source_unique unique (project_id, source_change_request_id);
alter table public.specifications add constraint specifications_source_change_request_fk foreign key (source_change_request_id, project_id) references public.change_requests(id, project_id) on delete restrict;

create index projects_owner_idx on public.projects(owner_id);
create index specifications_project_idx on public.specifications(project_id);
create index criteria_specification_idx on public.acceptance_criteria(specification_id);
create index tasks_specification_idx on public.tasks(specification_id);
create index change_requests_project_idx on public.change_requests(project_id);
create index activity_logs_project_occurred_idx on public.activity_logs(project_id, occurred_at desc);

create or replace function public.owns_project(project uuid) returns boolean language sql stable security invoker set search_path = public as $$ select exists(select 1 from public.projects where id = project and owner_id = (select auth.uid())); $$;

alter table public.projects enable row level security;
alter table public.specifications enable row level security;
alter table public.acceptance_criteria enable row level security;
alter table public.tasks enable row level security;
alter table public.change_requests enable row level security;
alter table public.project_integrations enable row level security;
alter table public.activity_logs enable row level security;

create policy projects_owner on public.projects for all using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy specifications_owner on public.specifications for all using (public.owns_project(project_id)) with check (public.owns_project(project_id));
create policy criteria_owner on public.acceptance_criteria for all using (exists(select 1 from public.specifications s where s.id = specification_id and public.owns_project(s.project_id))) with check (exists(select 1 from public.specifications s where s.id = specification_id and public.owns_project(s.project_id)));
create policy tasks_owner on public.tasks for all using (exists(select 1 from public.specifications s where s.id = specification_id and public.owns_project(s.project_id))) with check (exists(select 1 from public.specifications s where s.id = specification_id and public.owns_project(s.project_id)));
create policy changes_owner on public.change_requests for all using (public.owns_project(project_id)) with check (public.owns_project(project_id));
create policy integrations_owner on public.project_integrations for all using (public.owns_project(project_id)) with check (public.owns_project(project_id));
create policy activity_owner_read on public.activity_logs for select using (public.owns_project(project_id));

grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger specifications_updated_at before update on public.specifications for each row execute function public.set_updated_at();
create trigger criteria_updated_at before update on public.acceptance_criteria for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create trigger changes_updated_at before update on public.change_requests for each row execute function public.set_updated_at();
create trigger integrations_updated_at before update on public.project_integrations for each row execute function public.set_updated_at();
