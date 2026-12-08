create function public.project_dashboard(target uuid, po_year integer, plant uuid) returns jsonb
language sql stable set search_path = '' as $$
  with scope as materialized (select * from private.scoped_projects(target,po_year,plant,false)),
  totals as (
    select count(*) as n, coalesce(sum((project).po_value),0)::text as amount,
      round(avg((project).progress) filter (where (project).status='berjalan'))::integer as avg_progress
    from scope
  ), events as (
    select date_trunc('month',(project).invoice_date)::date as month, (project).po_value as invoiced, 0::bigint as paid
      from scope where (project).status in ('invoicing','terbayar') and (project).invoice_date is not null
    union all
    select date_trunc('month',(project).paid_date)::date,0,(project).po_value
      from scope where (project).status='terbayar' and (project).paid_date is not null
  ), monthly as (
    select month, sum(invoiced)::text as invoiced, sum(paid)::text as paid from events group by month
  )
  select jsonb_build_object(
    'total',jsonb_build_object('count',n,'value',amount),'runningAverage',avg_progress,
    'critical',(select jsonb_build_object('count',count(*),'value',coalesce(sum((project).po_value),0)::text) from scope where alarm='CRITICAL'),
    'warning',(select jsonb_build_object('count',count(*),'value',coalesce(sum((project).po_value),0)::text) from scope where alarm='WARNING'),
    'stages',(select jsonb_agg(jsonb_build_object('status',s.status,'count',s.count,'value',s.value) order by s.status)
      from (select labels.status,count(scope.project),coalesce(sum((scope.project).po_value),0)::text value
        from unnest(enum_range(null::public.po_stage)) labels(status) left join scope on (scope.project).status=labels.status
        group by labels.status) s),
    'plants',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'name',b.name,'count',b.count,'value',b.value,'paid',b.paid) order by b.name)
      from (select p.id,p.name,count(scope.project),coalesce(sum((scope.project).po_value),0)::text value,
        coalesce(sum((scope.project).po_value) filter(where (scope.project).status='terbayar'),0)::text paid
        from public.plants p left join scope on p.id=(scope.project).plant_id
        where p.workspace_id=target and (plant is null or p.id=plant) group by p.id,p.name) b),'[]'::jsonb),
    'months',coalesce((select jsonb_agg(jsonb_build_object('month',to_char(month,'YYYY-MM'),'invoiced',invoiced,'paid',paid) order by month) from monthly),'[]'::jsonb),
    'missingDates',(select count(*) from scope where ((project).status in ('invoicing','terbayar') and (project).invoice_date is null)
      or ((project).status='terbayar' and (project).paid_date is null)),
    'documents',(select jsonb_agg(jsonb_build_object('kind',d.kind,'uploaded',d.uploaded) order by d.kind) from (
      select labels.kind,count(docs.kind) uploaded from unnest(enum_range(null::public.document_kind)) labels(kind)
      left join (public.project_documents docs join scope on (scope.project).id=docs.project_id and docs.workspace_id=target)
        on docs.kind=labels.kind group by labels.kind
    ) d)
  ) from totals;
$$;
revoke all on function public.project_dashboard(uuid,integer,uuid) from public,anon,authenticated;
grant execute on function public.project_dashboard(uuid,integer,uuid) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('project-documents','project-documents',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp']);
-- No browser-facing object grants or policies. The server authorizes through RLS
-- on project metadata before using the service credential to store or sign.
create table private.document_cleanup (
  object_path text primary key,
  queued_at timestamptz not null default now()
);

create function public.commit_project_document(target uuid, actor uuid, project uuid, expected bigint,
  doc_kind public.document_kind, path text, filename text, mime text, bytes bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.projects; previous public.project_documents; current_doc public.project_documents;
begin
  if private.member_role(target,actor) is distinct from 'admin' then raise sqlstate 'PT403' using message='FORBIDDEN'; end if;
  select * into p from public.projects where workspace_id=target and id=project and archived_at is null for update;
  if not found then raise sqlstate 'PT404' using message='NOT_FOUND'; end if;
  if p.version is distinct from expected then raise sqlstate 'PT409' using message='CONFLICT'; end if;
  select * into previous from public.project_documents where workspace_id=target and project_id=project and kind=doc_kind;
  if path is not null then
    if path !~ ('^'||target::text||'/'||project::text||'/[0-9a-f-]{36}\.(pdf|png|jpg|webp)$') or not exists(
      select 1 from storage.objects o where o.bucket_id='project-documents' and o.name=path
    ) then raise sqlstate 'PT422' using message='INVALID_FILE'; end if;
    insert into public.project_documents(workspace_id,project_id,kind,object_path,original_name,content_type,size_bytes,uploaded_by)
      values(target,project,doc_kind,path,filename,mime,bytes,actor)
    on conflict(workspace_id,project_id,kind) do update set object_path=excluded.object_path,original_name=excluded.original_name,
      content_type=excluded.content_type,size_bytes=excluded.size_bytes,uploaded_by=excluded.uploaded_by,uploaded_at=now()
    returning * into current_doc;
  else
    if previous.id is null then raise sqlstate 'PT404' using message='NOT_FOUND'; end if;
    delete from public.project_documents where id=previous.id;
  end if;
  if previous.object_path is not null and previous.object_path is distinct from path then
    insert into private.document_cleanup(object_path) values(previous.object_path) on conflict do nothing;
  end if;
  update public.projects set version=version+1,updated_at=now(),updated_by=actor where workspace_id=target and id=project returning * into p;
  insert into public.activity_logs(workspace_id,project_id,actor_id,action,changes)
    values(target,project,actor,case when path is null then 'document_removed' else 'document_saved' end,
      jsonb_build_object('kind',doc_kind,'filename',jsonb_build_object('before',previous.original_name,'after',current_doc.original_name)));
  return jsonb_build_object('version',p.version,'oldPath',previous.object_path,'document',to_jsonb(current_doc)-'object_path');
end;
$$;

create function public.queue_document_cleanup(path text) returns void
language sql security definer set search_path = '' as $$
  insert into private.document_cleanup(object_path) values(path) on conflict do nothing;
$$;
create function public.pending_document_cleanup(target uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(path),'{}') from (
    select d.object_path path from private.document_cleanup d where starts_with(d.object_path,target::text||'/')
      and d.queued_at < now()-interval '15 minutes' and not exists (select 1 from public.project_documents p where p.object_path=d.object_path)
      order by d.queued_at limit 15
  ) batch;
$$;
create function public.complete_document_cleanup(paths text[]) returns void
language sql security definer set search_path = '' as $$
  delete from private.document_cleanup where object_path=any(paths);
$$;
revoke all on function public.commit_project_document(uuid,uuid,uuid,bigint,public.document_kind,text,text,text,bigint),
  public.queue_document_cleanup(text),public.pending_document_cleanup(uuid),public.complete_document_cleanup(text[]) from public,anon,authenticated;
grant execute on function public.commit_project_document(uuid,uuid,uuid,bigint,public.document_kind,text,text,text,bigint),
  public.queue_document_cleanup(text),public.pending_document_cleanup(uuid),public.complete_document_cleanup(text[]) to service_role;

create table public.workspace_revisions(
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  revision bigint not null default 1
);
alter table public.workspace_revisions enable row level security;
revoke all on public.workspace_revisions from public,anon,authenticated;
grant select on public.workspace_revisions to authenticated;
create policy revision_read on public.workspace_revisions for select to authenticated using(private.my_role(workspace_id) is not null);
create function private.bump_workspace_revision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.workspace_revisions(workspace_id) values(coalesce(new.workspace_id,old.workspace_id))
    on conflict(workspace_id) do update set revision=workspace_revisions.revision+1;
  return null;
end;
$$;
create trigger projects_revision after insert or update on public.projects for each row execute function private.bump_workspace_revision();
create trigger members_revision after insert or update or delete on public.workspace_members for each row execute function private.bump_workspace_revision();
alter publication supabase_realtime add table public.projects,public.project_documents,public.workspace_revisions;
