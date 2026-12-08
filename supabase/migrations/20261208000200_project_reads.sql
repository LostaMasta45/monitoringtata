create function private.alarm(stage public.po_stage, issued date, deadline date, actual date, today date) returns text
language sql immutable set search_path = '' as $$
  select case
    when issued is null or deadline is null or deadline < issued then 'UNKNOWN'
    when stage <> 'berjalan' and actual is null then 'UNKNOWN'
    when stage <> 'berjalan' and actual > deadline then 'COMPLETED_LATE'
    when stage <> 'berjalan' then 'SAFE'
    when deadline < today then 'CRITICAL'
    when deadline - today <= 7 or deadline - issued <= 7 then 'WARNING'
    else 'SAFE' end;
$$;

create function private.scoped_projects(target uuid, po_year integer, plant uuid, archived boolean)
returns table(project public.projects, plant_name text, alarm text)
language sql stable set search_path = '' as $$
  select p, pl.name, private.alarm(p.status,p.po_date,p.deadline_date,p.bap_date,private.today_wib())
  from public.projects p join public.plants pl on pl.id=p.plant_id and pl.workspace_id=p.workspace_id
  where p.workspace_id=target and (p.archived_at is not null) = archived
  and (po_year is null or (p.po_date >= make_date(po_year,1,1) and p.po_date < make_date(po_year+1,1,1)))
  and (plant is null or p.plant_id=plant);
$$;

create function public.project_list(target uuid, po_year integer, plant uuid, query text, stage public.po_stage, alarm_filter text,
  archived boolean, sort_by text, page_number integer, page_size integer, full_scope boolean default false) returns jsonb
language sql stable set search_path = '' as $$
  with matched as materialized (
    select project, plant_name, alarm from private.scoped_projects(target,po_year,plant,archived) s
    where (stage is null or (project).status=stage)
      and (coalesce(query,'')='' or strpos(lower((project).po_number),lower(query))>0
        or strpos(lower((project).description),lower(query))>0 or strpos(lower((project).pic),lower(query))>0
        or strpos(lower(plant_name),lower(query))>0)
      and (alarm_filter is null or (alarm_filter='active' and alarm in ('WARNING','CRITICAL')) or alarm=alarm_filter)
  ), numbered as (
    select *, row_number() over (order by
      case when sort_by='alarm' then array_position(array['CRITICAL','WARNING','COMPLETED_LATE','UNKNOWN','SAFE'], alarm) end,
      case when sort_by='po_date_asc' then (project).po_date end asc,
      case when sort_by='value_asc' then (project).po_value end asc,
      case when sort_by='value_desc' then (project).po_value end desc,
      (project).po_date desc,(project).id) as position from matched
  ), paginated as (
    select * from numbered order by position
    limit case when full_scope then null else greatest(1,least(page_size,100)) end
    offset case when full_scope then 0 else (greatest(1,page_number)::bigint-1)*greatest(1,least(page_size,100)) end
  )
  select jsonb_build_object(
    'totalCount',(select count(*) from matched),
    'subtotal',(select coalesce(sum((project).po_value),0)::text from matched),
    'rows',coalesce((select jsonb_agg(private.project_json(p.project) || jsonb_build_object('plant_name',p.plant_name,'alarm',p.alarm,
      'documents',coalesce((select jsonb_agg(d.kind order by d.kind) from public.project_documents d
      where d.workspace_id=target and d.project_id=(p.project).id),'[]'::jsonb)) order by p.position) from paginated p),'[]'::jsonb)
  );
$$;

create function public.project_years(target uuid) returns integer[]
language sql stable set search_path = '' as $$
  select coalesce(array_agg(y order by y desc),'{}') from
    (select distinct extract(year from po_date)::integer y from public.projects where workspace_id=target and archived_at is null) a;
$$;

create function public.project_detail(target uuid, project_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select private.project_json(p) || jsonb_build_object('plant_name',pl.name,
    'alarm',private.alarm(p.status,p.po_date,p.deadline_date,p.bap_date,private.today_wib()),
    'documents',coalesce((select jsonb_agg(d.kind order by d.kind) from public.project_documents d where d.workspace_id=target and d.project_id=p.id),'[]'::jsonb))
  from public.projects p join public.plants pl on pl.id=p.plant_id and pl.workspace_id=p.workspace_id where p.workspace_id=target and p.id=project_id;
$$;

create function public.project_activity(target uuid, project_id uuid, page_number integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at desc,a.id) from (
    select l.id,l.action,l.changes,l.reason,l.created_at,
      coalesce(pr.display_name,case when l.actor_id=auth.uid() then 'Anda' when l.actor_id is not null then 'Anggota workspace' else 'Sistem' end) actor
    from public.activity_logs l left join public.profiles pr on pr.id=l.actor_id
    where l.workspace_id=target and l.project_id=project_activity.project_id
    order by l.created_at desc,l.id limit 21 offset (greatest(1,page_number)::bigint-1)*20
  ) a), '[]'::jsonb)
  where private.my_role(target) is not null and exists (select 1 from public.projects p where p.workspace_id=target and p.id=project_id
    and (p.archived_at is null or private.my_role(target)='admin'));
$$;

revoke all on function public.project_list(uuid,integer,uuid,text,public.po_stage,text,boolean,text,integer,integer,boolean),
  public.project_years(uuid), public.project_detail(uuid,uuid), public.project_activity(uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.project_list(uuid,integer,uuid,text,public.po_stage,text,boolean,text,integer,integer,boolean),
  public.project_years(uuid), public.project_detail(uuid,uuid), public.project_activity(uuid,uuid,integer) to authenticated;
