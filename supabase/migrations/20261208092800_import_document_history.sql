create function public.import_legacy_document(
  target uuid, actor uuid, project uuid, expected bigint, doc_kind public.document_kind,
  path text, filename text, mime text, bytes bigint, source_uploaded_at timestamptz default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  project_version bigint;
  committed jsonb;
begin
  if private.member_role(target,actor) is distinct from 'admin' then
    raise sqlstate 'PT403' using message='FORBIDDEN';
  end if;
  select version into project_version from public.projects
  where workspace_id=target and id=project and legacy_id is not null and archived_at is null
  for update;
  if not found then raise sqlstate 'PT404' using message='NOT_FOUND'; end if;
  if project_version is distinct from expected or exists (
    select 1 from public.project_documents
    where workspace_id=target and project_id=project and kind=doc_kind
  ) or exists (
    select 1 from public.activity_logs
    where workspace_id=target and project_id=project and action='document_removed'
    and changes->>'kind'=doc_kind::text
  ) then
    raise sqlstate 'PT409' using message='CONFLICT';
  end if;
  if source_uploaded_at is not null and (not isfinite(source_uploaded_at) or source_uploaded_at > now()) then
    raise sqlstate 'PT422' using message='VALIDATION';
  end if;
  committed := public.commit_project_document(target,actor,project,expected,doc_kind,path,filename,mime,bytes);
  if source_uploaded_at is not null then
    update public.project_documents set uploaded_at=source_uploaded_at
    where workspace_id=target and project_id=project and kind=doc_kind;
  end if;
  return committed;
end;
$$;

revoke all on function public.import_legacy_document(uuid,uuid,uuid,bigint,public.document_kind,text,text,text,bigint,timestamptz) from public,anon,authenticated;
grant execute on function public.import_legacy_document(uuid,uuid,uuid,bigint,public.document_kind,text,text,text,bigint,timestamptz) to service_role;
