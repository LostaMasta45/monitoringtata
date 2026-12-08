create function public.import_legacy_po(target uuid, actor uuid, project uuid, source_id text, payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare previous public.projects; inserted public.projects; next_po public.projects;
begin
  if private.member_role(target,actor) is distinct from 'admin' then raise sqlstate 'PT403' using message='FORBIDDEN'; end if;
  if length(btrim(source_id)) not between 1 and 150 or source_id is null then raise sqlstate 'PT422' using message='VALIDATION'; end if;
  perform pg_advisory_xact_lock(hashtextextended(target::text||'/'||source_id,0));
  next_po := jsonb_populate_record(null::public.projects,jsonb_build_object(
    'po_number',btrim(payload->>'poNumber'),'plant_id',payload->>'plantId','description',btrim(payload->>'description'),
    'po_value',payload->>'poValue','pic',nullif(btrim(payload->>'pic'),''),
    'po_date',payload->>'poDate','deadline_date',payload->>'deadlineDate','status',payload->>'status',
    'progress',payload->>'progress','bap_date',payload->>'bapDate','invoice_date',payload->>'invoiceDate',
    'paid_date',payload->>'paidDate','notes',nullif(btrim(payload->>'notes'),'')
  ));
  if greatest(next_po.bap_date,next_po.invoice_date,next_po.paid_date)>private.today_wib()
    or coalesce(payload->>'poValue','') !~ '^[1-9][0-9]{0,15}$' then raise sqlstate 'PT422' using message='VALIDATION'; end if;
  select * into previous from public.projects where workspace_id=target and legacy_id=source_id for update;
  if found then
    if previous.archived_at is not null or
      (previous.po_number,previous.plant_id,previous.description,previous.po_value,previous.pic,previous.po_date,previous.deadline_date,previous.status,previous.progress,previous.bap_date,previous.invoice_date,previous.paid_date,previous.notes)
      is distinct from
      (next_po.po_number,next_po.plant_id,next_po.description,next_po.po_value,next_po.pic,next_po.po_date,next_po.deadline_date,next_po.status,next_po.progress,next_po.bap_date,next_po.invoice_date,next_po.paid_date,next_po.notes)
    then raise sqlstate 'PT409' using message='CONFLICT'; end if;
    return jsonb_build_object('created',false,'id',previous.id,'version',previous.version);
  end if;
  insert into public.projects(id,workspace_id,legacy_id,po_number,plant_id,description,po_value,pic,po_date,deadline_date,status,progress,bap_date,invoice_date,paid_date,notes,created_by,updated_by)
  values(project,target,source_id,next_po.po_number,next_po.plant_id,next_po.description,next_po.po_value,next_po.pic,next_po.po_date,next_po.deadline_date,
    next_po.status,next_po.progress,next_po.bap_date,next_po.invoice_date,next_po.paid_date,next_po.notes,actor,actor)
  returning * into inserted;
  perform private.write_project_audit(inserted,previous,actor,'imported',null);
  return jsonb_build_object('created',true,'id',inserted.id,'version',inserted.version);
exception
  when unique_violation then raise sqlstate 'PT409' using message='DUPLICATE';
  when check_violation or not_null_violation or foreign_key_violation or data_exception then raise sqlstate 'PT422' using message='VALIDATION';
end;
$$;
revoke all on function public.import_legacy_po(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.import_legacy_po(uuid,uuid,uuid,text,jsonb) to service_role;
