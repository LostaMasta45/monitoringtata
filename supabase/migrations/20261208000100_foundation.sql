create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.member_role as enum ('admin', 'viewer');
create type public.po_stage as enum ('berjalan', 'bap', 'invoicing', 'terbayar');
create type public.document_kind as enum ('po', 'bap', 'invoice', 'faktur');

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) > 0),
  created_at timestamptz not null default now()
);
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (length(display_name) <= 150),
  created_at timestamptz not null default now()
);
create table public.workspace_members (
  workspace_id uuid references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete restrict,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index members_by_user on public.workspace_members(user_id, workspace_id);

create table public.plants (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  name text not null check (length(btrim(name)) > 0),
  active boolean not null default true,
  unique (workspace_id, name),
  unique (workspace_id, id)
);
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  legacy_id text,
  po_number text not null check (po_number = btrim(po_number) and length(po_number) between 1 and 100),
  plant_id uuid not null,
  description text not null check (length(btrim(description)) between 1 and 500),
  po_value bigint not null check (po_value between 1 and 9000000000000000),
  pic text check (length(pic) <= 150),
  po_date date not null,
  deadline_date date not null check (deadline_date >= po_date),
  status public.po_stage not null default 'berjalan',
  progress smallint not null default 0 check (progress between 0 and 100),
  bap_date date check (bap_date >= po_date),
  invoice_date date check (invoice_date >= bap_date),
  paid_date date check (paid_date >= invoice_date),
  notes text check (length(notes) <= 4000),
  version bigint not null default 1 check (version >= 1),
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (workspace_id, id),
  foreign key (workspace_id, plant_id) references public.plants(workspace_id, id),
  check ((archived_at is null) = (archived_by is null)),
  check (status = 'berjalan' or progress = 100),
  check ((bap_date is not null) = (status >= 'bap')),
  check ((invoice_date is not null) = (status >= 'invoicing')),
  check ((paid_date is not null) = (status = 'terbayar'))
);
create unique index projects_unique_po on public.projects(workspace_id, lower(btrim(po_number)));
create unique index projects_unique_legacy on public.projects(workspace_id, legacy_id) where legacy_id is not null;
create index projects_by_date on public.projects(workspace_id, po_date desc, id);
create index projects_by_status on public.projects(workspace_id, status);
create index projects_by_plant on public.projects(workspace_id, plant_id);
create index projects_active on public.projects(workspace_id, po_date desc, id) where archived_at is null;

create table public.project_documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  kind public.document_kind not null,
  object_path text not null unique,
  original_name text not null check (length(original_name) between 1 and 255),
  content_type text not null check (content_type in ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  uploaded_by uuid references auth.users(id) on delete set null,
  uploaded_at timestamptz not null default now(),
  unique (workspace_id, project_id, kind),
  foreign key (workspace_id, project_id) references public.projects(workspace_id, id)
);
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  project_id uuid,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('created','updated','progress','stage','archived','restored','document_saved','document_removed','member_invited','member_role','member_removed','imported')),
  changes jsonb not null,
  reason text check (length(reason) <= 500),
  created_at timestamptz not null default now(),
  foreign key (workspace_id, project_id) references public.projects(workspace_id, id)
);
create index activity_by_project on public.activity_logs(workspace_id, project_id, created_at desc, id);

create function private.member_role(target uuid, actor uuid default auth.uid()) returns public.member_role
language sql stable security definer set search_path = '' as $$
  select role from public.workspace_members where workspace_id = target and user_id = actor;
$$;
revoke all on function private.member_role(uuid, uuid) from public;

create function private.my_role(target uuid) returns public.member_role
language sql stable security definer set search_path = '' as $$
  select private.member_role(target, auth.uid());
$$;
revoke all on function private.my_role(uuid) from public;
grant execute on function private.my_role(uuid) to authenticated;

alter table public.workspaces enable row level security;
alter table public.profiles enable row level security;
alter table public.workspace_members enable row level security;
alter table public.plants enable row level security;
alter table public.projects enable row level security;
alter table public.project_documents enable row level security;
alter table public.activity_logs enable row level security;

revoke all on public.workspaces, public.profiles, public.workspace_members, public.plants, public.projects, public.project_documents, public.activity_logs from public, anon, authenticated;
grant select on public.workspaces, public.profiles, public.workspace_members, public.plants, public.projects, public.project_documents, public.activity_logs to authenticated;
grant select on public.workspaces, public.plants, public.project_documents to service_role;
grant update (display_name) on public.profiles to authenticated;
create policy workspace_read on public.workspaces for select to authenticated using (private.my_role(id) is not null);
create policy member_read on public.workspace_members for select to authenticated using (user_id = (select auth.uid()));
create policy profile_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profile_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy plant_read on public.plants for select to authenticated using (private.my_role(workspace_id) is not null);
create policy project_read on public.projects for select to authenticated using (
  private.my_role(workspace_id) is not null and (archived_at is null or private.my_role(workspace_id) = 'admin')
);
create policy doc_read on public.project_documents for select to authenticated using (
  exists (select 1 from public.projects p where p.workspace_id = project_documents.workspace_id and p.id = project_documents.project_id)
);
create policy activity_read on public.activity_logs for select to authenticated using (
  private.my_role(workspace_id) = 'admin' or exists (
    select 1 from public.projects p where p.workspace_id = activity_logs.workspace_id and p.id = activity_logs.project_id
  )
);

create function private.today_wib() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Jakarta')::date;
$$;

create function private.project_json(p public.projects) returns jsonb language sql stable set search_path = '' as $$
  select to_jsonb(p) || jsonb_build_object('po_value', p.po_value::text);
$$;

create function private.write_project_audit(p public.projects, old public.projects, actor uuid, event text, correction text) returns void
language sql set search_path = '' as $$
  insert into public.activity_logs(workspace_id, project_id, actor_id, action, changes, reason)
  select p.workspace_id, p.id, actor, event, coalesce(jsonb_object_agg(field.key, jsonb_build_object('before', before_state -> field.key, 'after', field.value)), '{}'::jsonb), correction
  from (select private.project_json(old) as before_state) previous,
    lateral jsonb_each(private.project_json(p)) field
  where field.key in ('po_number','plant_id','description','po_value','pic','po_date','deadline_date','status','progress','bap_date','invoice_date','paid_date','notes','archived_at')
    and field.value is distinct from before_state -> field.key;
$$;

create function public.mutate_project(target uuid, project uuid, operation text, expected bigint, payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid(); before_row public.projects; next_row public.projects;
  correction text := nullif(btrim(payload->>'reason'), '');
  event text;
begin
  if private.member_role(target, actor) is distinct from 'admin' then raise sqlstate 'PT403' using message = 'FORBIDDEN'; end if;
  if operation not in ('create','edit','progress','stage','archive','restore') or operation is null or project is null then
    raise sqlstate 'PT422' using message = 'VALIDATION';
  end if;
  if operation = 'create' then perform pg_advisory_xact_lock(hashtextextended(project::text, 0)); end if;
  select * into before_row from public.projects p where p.workspace_id = target and p.id = project for update;
  if operation <> 'create' then
    if not found then raise sqlstate 'PT404' using message = 'NOT_FOUND'; end if;
    if before_row.version is distinct from expected then raise sqlstate 'PT409' using message = 'CONFLICT'; end if;
    if (operation = 'restore') <> (before_row.archived_at is not null) then raise sqlstate 'PT422' using message = 'VALIDATION'; end if;
  end if;
  next_row := before_row;
  if operation in ('create','edit') then
    next_row.po_number := btrim(payload->>'poNumber');
    next_row.plant_id := (payload->>'plantId')::uuid;
    next_row.description := btrim(payload->>'description');
    if coalesce(payload->>'poValue', '') !~ '^[1-9][0-9]{0,15}$' then raise sqlstate 'PT422' using message = 'VALIDATION'; end if;
    next_row.po_value := (payload->>'poValue')::bigint;
    next_row.pic := nullif(btrim(payload->>'pic'), '');
    next_row.po_date := (payload->>'poDate')::date;
    next_row.deadline_date := (payload->>'deadlineDate')::date;
    next_row.notes := nullif(btrim(payload->>'notes'), '');
  end if;
  if operation in ('create','edit','stage') then
    next_row.status := (payload->>'status')::public.po_stage;
    next_row.progress := (payload->>'progress')::smallint;
    next_row.bap_date := (payload->>'bapDate')::date;
    next_row.invoice_date := (payload->>'invoiceDate')::date;
    next_row.paid_date := (payload->>'paidDate')::date;
    if greatest(next_row.bap_date, next_row.invoice_date, next_row.paid_date) > private.today_wib() then raise sqlstate 'PT422' using message = 'FUTURE_DATE'; end if;
    if (next_row.status <> 'berjalan' or before_row.status is distinct from next_row.status and operation <> 'create')
        and (operation in ('create','stage') or before_row.status is distinct from next_row.status)
        and payload->'confirmed' is distinct from 'true'::jsonb then raise sqlstate 'PT422' using message = 'CONFIRM_STAGE'; end if;
    if operation <> 'create' and (
      next_row.status < before_row.status
      or (before_row.bap_date is not null and before_row.bap_date is distinct from next_row.bap_date)
      or (before_row.invoice_date is not null and before_row.invoice_date is distinct from next_row.invoice_date)
      or (before_row.paid_date is not null and before_row.paid_date is distinct from next_row.paid_date)
    ) and correction is null then raise sqlstate 'PT422' using message = 'CORRECTION_REASON'; end if;
    if operation = 'stage' and next_row.status > before_row.status and next_row.status::text is distinct from
      (case before_row.status when 'berjalan' then 'bap' when 'bap' then 'invoicing' when 'invoicing' then 'terbayar' end)
      then raise sqlstate 'PT422' using message = 'NEXT_STAGE_ONLY'; end if;
  end if;
  if operation = 'progress' then
    if before_row.status <> 'berjalan' then raise sqlstate 'PT422' using message = 'RUNNING_ONLY'; end if;
    next_row.progress := (payload->>'progress')::smallint;
  end if;
  if operation in ('archive','restore') then
    if payload->'confirmed' is distinct from 'true'::jsonb then raise sqlstate 'PT422' using message = 'CONFIRM_ARCHIVE'; end if;
    next_row.archived_at := case when operation = 'archive' then now() end;
    next_row.archived_by := case when operation = 'archive' then actor end;
  end if;
  if operation = 'create' then
    if before_row.id is not null then
      if (before_row.po_number, before_row.plant_id, before_row.description, before_row.po_value, before_row.pic, before_row.po_date, before_row.deadline_date, before_row.status, before_row.progress, before_row.bap_date, before_row.invoice_date, before_row.paid_date, before_row.notes)
        is not distinct from (next_row.po_number, next_row.plant_id, next_row.description, next_row.po_value, next_row.pic, next_row.po_date, next_row.deadline_date, next_row.status, next_row.progress, next_row.bap_date, next_row.invoice_date, next_row.paid_date, next_row.notes)
        then return private.project_json(before_row); end if;
      raise sqlstate 'PT409' using message = 'CONFLICT';
    end if;
    insert into public.projects(id, workspace_id, po_number, plant_id, description, po_value, pic, po_date, deadline_date, status, progress, bap_date, invoice_date, paid_date, notes, created_by, updated_by)
    values(project, target, next_row.po_number, next_row.plant_id, next_row.description, next_row.po_value, next_row.pic, next_row.po_date, next_row.deadline_date, next_row.status, next_row.progress, next_row.bap_date, next_row.invoice_date, next_row.paid_date, next_row.notes, actor, actor)
    returning * into next_row;
  else
    update public.projects p set po_number=next_row.po_number, plant_id=next_row.plant_id, description=next_row.description,
      po_value=next_row.po_value, pic=next_row.pic, po_date=next_row.po_date, deadline_date=next_row.deadline_date,
      status=next_row.status, progress=next_row.progress, bap_date=next_row.bap_date, invoice_date=next_row.invoice_date,
      paid_date=next_row.paid_date, notes=next_row.notes, archived_at=next_row.archived_at, archived_by=next_row.archived_by,
      version=p.version+1, updated_at=now(), updated_by=actor where p.workspace_id=target and p.id=project returning * into next_row;
  end if;
  event := case operation when 'create' then 'created' when 'edit' then 'updated' when 'archive' then 'archived' when 'restore' then 'restored' else operation end;
  perform private.write_project_audit(next_row, before_row, actor, event, correction);
  return private.project_json(next_row);
exception
  when unique_violation then raise sqlstate 'PT409' using message = 'DUPLICATE';
  when check_violation or not_null_violation or foreign_key_violation or data_exception then raise sqlstate 'PT422' using message = 'VALIDATION';
end;
$$;
revoke all on function public.mutate_project(uuid,uuid,text,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.mutate_project(uuid,uuid,text,bigint,jsonb) to authenticated;

create function public.list_members(target uuid) returns table(user_id uuid, email text, role public.member_role, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.my_role(target) is distinct from 'admin' then raise sqlstate 'PT403' using message = 'FORBIDDEN'; end if;
  return query select m.user_id, u.email::text, m.role, m.created_at
    from public.workspace_members m join auth.users u on u.id=m.user_id where m.workspace_id=target order by m.created_at,m.user_id;
end;
$$;
create function public.manage_member(target uuid, member uuid, desired public.member_role) returns void
language plpgsql security definer set search_path = '' as $$
declare existing public.member_role;
begin
  perform 1 from public.workspaces where id = target for update;
  if private.my_role(target) is distinct from 'admin' then raise sqlstate 'PT403' using message = 'FORBIDDEN'; end if;
  select role into existing from public.workspace_members where workspace_id=target and user_id=member;
  if not found then raise sqlstate 'PT404' using message = 'NOT_FOUND'; end if;
  if desired is not distinct from existing then return; end if;
  if existing = 'admin' and (select count(*) from public.workspace_members where workspace_id=target and role='admin') <= 1 then
    raise sqlstate 'PT422' using message = 'LAST_ADMIN';
  end if;
  if desired is null then delete from public.workspace_members where workspace_id=target and user_id=member;
  else update public.workspace_members set role=desired where workspace_id=target and user_id=member;
  end if;
  insert into public.activity_logs(workspace_id, actor_id, action, changes) values(target,auth.uid(),
    case when desired is null then 'member_removed' else 'member_role' end,
    jsonb_build_object('memberId',member,'before',existing,'after',desired));
end;
$$;
create function public.invitation_user(address text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from auth.users where lower(email) = lower(btrim(address)) order by created_at limit 1;
$$;
create function public.attach_invited_member(target uuid, actor uuid, member uuid, desired public.member_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.workspaces where id=target for update;
  if private.member_role(target,actor) is distinct from 'admin' then raise sqlstate 'PT403' using message='FORBIDDEN'; end if;
  insert into public.workspace_members(workspace_id,user_id,role) values(target,member,desired) on conflict do nothing;
  if found then
    insert into public.activity_logs(workspace_id,actor_id,action,changes)
    values(target,actor,'member_invited',jsonb_build_object('memberId',member,'role',desired));
  end if;
end;
$$;
revoke all on function public.list_members(uuid), public.manage_member(uuid,uuid,public.member_role), public.invitation_user(text), public.attach_invited_member(uuid,uuid,uuid,public.member_role) from public, anon, authenticated;
grant execute on function public.list_members(uuid), public.manage_member(uuid,uuid,public.member_role) to authenticated;
grant execute on function public.invitation_user(text), public.attach_invited_member(uuid,uuid,uuid,public.member_role) to service_role;

insert into public.workspaces(slug,name) values('ajm','AJM Monitoring');
insert into public.plants(workspace_id,name)
select w.id, n.name from public.workspaces w cross join (values ('Mojokerto Factory'),('Karawang Factory'),('Head Office Sunter'),('Sales Branch')) n(name) where w.slug='ajm';
