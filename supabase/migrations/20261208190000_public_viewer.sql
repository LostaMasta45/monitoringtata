alter table public.workspaces
  add column if not exists public_viewer_enabled boolean not null default true,
  add column if not exists public_show_finance boolean not null default true,
  add column if not exists public_show_documents boolean not null default false;

create or replace function public.update_workspace_public_settings(
  target uuid,
  viewer_enabled boolean,
  show_finance boolean,
  show_documents boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  w public.workspaces;
begin
  if private.my_role(target) is distinct from 'admin' then
    raise sqlstate 'PT403' using message = 'FORBIDDEN';
  end if;

  update public.workspaces
  set
    public_viewer_enabled = viewer_enabled,
    public_show_finance = show_finance,
    public_show_documents = show_documents
  where id = target
  returning * into w;

  if not found then
    raise sqlstate 'PT404' using message = 'NOT_FOUND';
  end if;

  insert into public.workspace_revisions(workspace_id)
  values (target)
  on conflict (workspace_id) do update
    set revision = workspace_revisions.revision + 1;

  return jsonb_build_object(
    'id', w.id,
    'slug', w.slug,
    'name', w.name,
    'public_viewer_enabled', w.public_viewer_enabled,
    'public_show_finance', w.public_show_finance,
    'public_show_documents', w.public_show_documents
  );
end;
$$;

create or replace function public.public_workspace_config(workspace_slug text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', w.id,
    'slug', w.slug,
    'name', w.name,
    'public_viewer_enabled', w.public_viewer_enabled,
    'public_show_finance', w.public_show_finance,
    'public_show_documents', w.public_show_documents,
    'revision', coalesce(r.revision, 1)
  )
  from public.workspaces w
  left join public.workspace_revisions r on r.workspace_id = w.id
  where (
    (workspace_slug is not null and w.slug = workspace_slug)
    or (workspace_slug is null and w.public_viewer_enabled = true)
  )
  order by w.created_at asc
  limit 1;
$$;

create or replace function public.public_project_years(target uuid)
returns integer[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(y order by y desc), '{}')
  from (
    select distinct extract(year from p.po_date)::integer as y
    from public.projects p
    join public.workspaces w on w.id = p.workspace_id and w.public_viewer_enabled = true
    where p.workspace_id = target
      and p.archived_at is null
  ) a;
$$;

create or replace function public.public_project_dashboard(target uuid, po_year integer, plant uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with cfg as (
    select id, public_show_finance
    from public.workspaces
    where id = target and public_viewer_enabled = true
  ),
  scope as materialized (
    select s.*
    from cfg
    cross join lateral private.scoped_projects(cfg.id, po_year, plant, false) s
  ),
  totals as (
    select
      count(*) as n,
      case when (select public_show_finance from cfg)
        then coalesce(sum((project).po_value), 0)::text
        else '0'
      end as amount,
      round(avg((project).progress) filter (where (project).status = 'berjalan'))::integer as avg_progress
    from scope
  ),
  events as (
    select date_trunc('month', (project).invoice_date)::date as month,
      case when (select public_show_finance from cfg) then (project).po_value else 0::bigint end as invoiced,
      0::bigint as paid
    from scope
    where (project).status in ('invoicing', 'terbayar') and (project).invoice_date is not null
    union all
    select date_trunc('month', (project).paid_date)::date,
      0::bigint,
      case when (select public_show_finance from cfg) then (project).po_value else 0::bigint end
    from scope
    where (project).status = 'terbayar' and (project).paid_date is not null
  ),
  monthly as (
    select month, sum(invoiced)::text as invoiced, sum(paid)::text as paid
    from events
    group by month
  )
  select jsonb_build_object(
    'total', jsonb_build_object('count', t.n, 'value', t.amount),
    'runningAverage', t.avg_progress,
    'critical', (
      select jsonb_build_object(
        'count', count(*),
        'value', case when cfg.public_show_finance then coalesce(sum((project).po_value), 0)::text else '0' end
      ) from scope where alarm = 'CRITICAL'
    ),
    'warning', (
      select jsonb_build_object(
        'count', count(*),
        'value', case when cfg.public_show_finance then coalesce(sum((project).po_value), 0)::text else '0' end
      ) from scope where alarm = 'WARNING'
    ),
    'stages', (
      select jsonb_agg(jsonb_build_object('status', s.status, 'count', s.count, 'value', s.value) order by s.status)
      from (
        select
          labels.status,
          count(scope.project),
          case when cfg.public_show_finance then coalesce(sum((scope.project).po_value), 0)::text else '0' end as value
        from unnest(enum_range(null::public.po_stage)) labels(status)
        left join scope on (scope.project).status = labels.status
        group by labels.status
      ) s
    ),
    'plants', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'count', b.count, 'value', b.value, 'paid', b.paid) order by b.name)
      from (
        select
          p.id,
          p.name,
          count(scope.project),
          case when cfg.public_show_finance then coalesce(sum((scope.project).po_value), 0)::text else '0' end as value,
          case when cfg.public_show_finance then coalesce(sum((scope.project).po_value) filter (where (scope.project).status = 'terbayar'), 0)::text else '0' end as paid
        from public.plants p
        left join scope on p.id = (scope.project).plant_id
        where p.workspace_id = cfg.id and (plant is null or p.id = plant)
        group by p.id, p.name
      ) b
    ), '[]'::jsonb),
    'months', coalesce((
      select jsonb_agg(jsonb_build_object('month', to_char(month, 'YYYY-MM'), 'invoiced', invoiced, 'paid', paid) order by month)
      from monthly
    ), '[]'::jsonb),
    'missingDates', (
      select count(*) from scope
      where ((project).status in ('invoicing', 'terbayar') and (project).invoice_date is null)
         or ((project).status = 'terbayar' and (project).paid_date is null)
    ),
    'documents', (
      select jsonb_agg(jsonb_build_object('kind', d.kind, 'uploaded', d.uploaded) order by d.kind)
      from (
        select labels.kind, count(docs.kind) as uploaded
        from unnest(enum_range(null::public.document_kind)) labels(kind)
        left join (
          public.project_documents docs
          join scope on (scope.project).id = docs.project_id and docs.workspace_id = cfg.id
        ) on docs.kind = labels.kind
        group by labels.kind
      ) d
    )
  )
  from cfg, totals t;
$$;

create or replace function public.public_project_list(
  target uuid,
  po_year integer,
  plant uuid,
  query text,
  stage public.po_stage,
  alarm_filter text,
  sort_by text,
  page_number integer,
  page_size integer,
  full_scope boolean default false
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with cfg as (
    select id, public_show_finance
    from public.workspaces
    where id = target and public_viewer_enabled = true
  ),
  matched as materialized (
    select s.project, s.plant_name, s.alarm
    from cfg
    cross join lateral private.scoped_projects(cfg.id, po_year, plant, false) s
    where (stage is null or (s.project).status = stage)
      and (
        coalesce(query, '') = ''
        or strpos(lower((s.project).po_number), lower(query)) > 0
        or strpos(lower((s.project).description), lower(query)) > 0
        or strpos(lower((s.project).pic), lower(query)) > 0
        or strpos(lower(s.plant_name), lower(query)) > 0
      )
      and (
        alarm_filter is null
        or (alarm_filter = 'active' and s.alarm in ('WARNING', 'CRITICAL'))
        or s.alarm = alarm_filter
      )
  ),
  numbered as (
    select *, row_number() over (order by
      case when sort_by = 'alarm' then array_position(array['CRITICAL', 'WARNING', 'COMPLETED_LATE', 'UNKNOWN', 'SAFE'], alarm) end,
      case when sort_by = 'po_date_asc' then (project).po_date end asc,
      case when sort_by = 'value_asc' and (select public_show_finance from cfg) then (project).po_value end asc,
      case when sort_by = 'value_desc' and (select public_show_finance from cfg) then (project).po_value end desc,
      (project).po_date desc,
      (project).id
    ) as position
    from matched
  ),
  paginated as (
    select * from numbered order by position
    limit case when full_scope then null else greatest(1, least(page_size, 100)) end
    offset case when full_scope then 0 else (greatest(1, page_number)::bigint - 1) * greatest(1, least(page_size, 100)) end
  )
  select jsonb_build_object(
    'totalCount', (select count(*) from matched),
    'subtotal', case when cfg.public_show_finance then (select coalesce(sum((project).po_value), 0)::text from matched) else '0' end,
    'rows', coalesce((
      select jsonb_agg(
        (
          case when cfg.public_show_finance
            then private.project_json(p.project)
            else private.project_json(p.project) || jsonb_build_object('po_value', '0')
          end
        ) || jsonb_build_object(
          'plant_name', p.plant_name,
          'alarm', p.alarm,
          'documents', coalesce((
            select jsonb_agg(d.kind order by d.kind)
            from public.project_documents d
            where d.workspace_id = cfg.id and d.project_id = (p.project).id
          ), '[]'::jsonb)
        )
        order by p.position
      )
      from paginated p
    ), '[]'::jsonb)
  )
  from cfg;
$$;

create or replace function public.public_project_detail(target uuid, project_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select (
    case when w.public_show_finance
      then private.project_json(p)
      else private.project_json(p) || jsonb_build_object('po_value', '0')
    end
  ) || jsonb_build_object(
    'plant_name', pl.name,
    'alarm', private.alarm(p.status, p.po_date, p.deadline_date, p.bap_date, private.today_wib()),
    'documents', coalesce((
      select jsonb_agg(d.kind order by d.kind)
      from public.project_documents d
      where d.workspace_id = target and d.project_id = p.id
    ), '[]'::jsonb)
  )
  from public.projects p
  join public.workspaces w on w.id = p.workspace_id and w.public_viewer_enabled = true
  join public.plants pl on pl.id = p.plant_id and pl.workspace_id = p.workspace_id
  where p.workspace_id = target
    and p.id = project_id
    and p.archived_at is null;
$$;

create or replace function public.public_project_activity(target uuid, project_id uuid, page_number integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select jsonb_agg(to_jsonb(a) order by a.created_at desc, a.id)
    from (
      select
        l.id,
        l.action,
        case when w.public_show_finance then l.changes else l.changes - 'po_value' end as changes,
        l.reason,
        l.created_at,
        case when l.actor_id is not null then 'Tim Admin AJM' else 'Sistem' end as actor
      from public.activity_logs l
      join public.workspaces w on w.id = l.workspace_id and w.public_viewer_enabled = true
      join public.projects p on p.workspace_id = l.workspace_id and p.id = l.project_id and p.archived_at is null
      where l.workspace_id = target
        and l.project_id = public_project_activity.project_id
      order by l.created_at desc, l.id
      limit 21
      offset (greatest(1, page_number)::bigint - 1) * 20
    ) a
  ), '[]'::jsonb);
$$;

revoke all on function
  public.update_workspace_public_settings(uuid, boolean, boolean, boolean),
  public.public_workspace_config(text),
  public.public_project_years(uuid),
  public.public_project_dashboard(uuid, integer, uuid),
  public.public_project_list(uuid, integer, uuid, text, public.po_stage, text, text, integer, integer, boolean),
  public.public_project_detail(uuid, uuid),
  public.public_project_activity(uuid, uuid, integer)
from public, anon, authenticated;

grant execute on function public.update_workspace_public_settings(uuid, boolean, boolean, boolean) to authenticated;

grant execute on function
  public.public_workspace_config(text),
  public.public_project_years(uuid),
  public.public_project_dashboard(uuid, integer, uuid),
  public.public_project_list(uuid, integer, uuid, text, public.po_stage, text, text, integer, integer, boolean),
  public.public_project_detail(uuid, uuid),
  public.public_project_activity(uuid, uuid, integer)
to service_role;
