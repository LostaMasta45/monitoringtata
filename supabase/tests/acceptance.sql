\set ON_ERROR_STOP on
begin;
create function pg_temp.assert_true(condition boolean, message text) returns void language plpgsql as $$
begin if condition is distinct from true then raise exception '%',message; end if; end;
$$;

insert into auth.users(id,email) values
  ('10000000-0000-4000-8000-000000000001','qa-admin@example.invalid'),
  ('10000000-0000-4000-8000-000000000002','qa-viewer@example.invalid'),
  ('10000000-0000-4000-8000-000000000003','qa-external@example.invalid');

insert into public.workspaces(id,slug,name) values('11000000-0000-4000-8000-000000000001','qa-other','QA External');
insert into public.workspace_members(workspace_id,user_id,role)
select id,'10000000-0000-4000-8000-000000000001'::uuid,'admin'::public.member_role from public.workspaces where slug='ajm'
union all
select id,'10000000-0000-4000-8000-000000000002'::uuid,'viewer'::public.member_role from public.workspaces where slug='ajm';
insert into public.workspace_members values('11000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','admin',now());

select set_config('qa.workspace',(select id::text from public.workspaces where slug='ajm'),true);
select set_config('qa.plant',(select id::text from public.plants where workspace_id=current_setting('qa.workspace')::uuid order by name limit 1),true);

set local role anon;
select pg_temp.assert_true(not has_table_privilege(current_user,'public.projects','SELECT'),'anonymous table access');
select pg_temp.assert_true(not has_function_privilege(current_user,'public.mutate_project(uuid,uuid,text,bigint,jsonb)','EXECUTE'),'anonymous mutation RPC access');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select public.mutate_project(current_setting('qa.workspace')::uuid,'12000000-0000-4000-8000-000000000001','create',null,
  jsonb_build_object('poNumber','QA-ONE','plantId',current_setting('qa.plant'),'description','Fixture','poValue','9000000000000000',
  'poDate','2026-01-01','deadlineDate','2026-01-07','status','berjalan','progress',95)) ->> 'po_value' as exact_value;
select pg_temp.assert_true(
  (public.project_list(current_setting('qa.workspace')::uuid,null,null,'QA-ONE',null,null,false,'alarm',1,25)->>'subtotal')='9000000000000000',
  'filtered subtotal must preserve integer string');
select pg_temp.assert_true(
  (public.project_dashboard(current_setting('qa.workspace')::uuid,2026,null)->'total'->>'value')='9000000000000000',
  'dashboard aggregate must match PO cohort');
select pg_temp.assert_true(
  (public.mutate_project(current_setting('qa.workspace')::uuid,'12000000-0000-4000-8000-000000000001','progress',1,'{"progress":100}') ->> 'status')='berjalan',
  'running 100 must remain running');
do $$
begin
  begin
    perform public.mutate_project(current_setting('qa.workspace')::uuid,'12000000-0000-4000-8000-000000000001','progress',1,'{"progress":80}');
    raise exception 'stale write accepted';
  exception when sqlstate 'PT409' then null; end;
  begin
    perform public.manage_member(current_setting('qa.workspace')::uuid,'10000000-0000-4000-8000-000000000001',null);
    raise exception 'last admin removed';
  exception when sqlstate 'PT422' then null; end;
end;
$$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
select pg_temp.assert_true(not has_table_privilege(current_user,'public.projects','INSERT, UPDATE, DELETE'),'Viewer direct write grants');
select pg_temp.assert_true(not has_function_privilege(current_user,'public.commit_project_document(uuid,uuid,uuid,bigint,public.document_kind,text,text,text,bigint)','EXECUTE'),'Viewer document mutation RPC grant');
select pg_temp.assert_true((select count(*) from public.projects where po_number='QA-ONE')=1,'Viewer cannot read assigned workspace');
do $$
begin
  begin
    perform public.mutate_project(current_setting('qa.workspace')::uuid,'12000000-0000-4000-8000-000000000001','progress',2,'{"progress":10}');
    raise exception 'Viewer update accepted';
  exception when sqlstate 'PT403' then null; end;
end;
$$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
select pg_temp.assert_true((select count(*) from public.projects where po_number='QA-ONE')=0,'other workspace can see project');

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select pg_temp.assert_true(
  (public.mutate_project(current_setting('qa.workspace')::uuid,'12000000-0000-4000-8000-000000000001','archive',2,'{"confirmed":true}') ->> 'archived_at') is not null,
  'archive failed');
select pg_temp.assert_true(
  (public.project_list(current_setting('qa.workspace')::uuid,2026,null,'QA-ONE',null,null,false,'alarm',1,25)->>'totalCount')='0',
  'archived PO included in active list');
select pg_temp.assert_true(
  (public.mutate_project(current_setting('qa.workspace')::uuid,'12000000-0000-4000-8000-000000000001','restore',3,'{"confirmed":true}') ->> 'archived_at') is null,
  'restore failed');
select pg_temp.assert_true(
  jsonb_array_length(public.project_activity(current_setting('qa.workspace')::uuid,'12000000-0000-4000-8000-000000000001',1))=4,
  'mutation history incomplete');
reset role;
set local role service_role;
select set_config('qa.import_payload',jsonb_build_object(
  'poNumber','QA-LEGACY','plantId',current_setting('qa.plant'),'description','Fixture import','poValue','9000000000000000',
  'poDate','2026-01-01','deadlineDate','2026-01-20','status','berjalan','progress',15
)::text,true);
select pg_temp.assert_true(
  (public.import_legacy_po(current_setting('qa.workspace')::uuid,'10000000-0000-4000-8000-000000000001',
    '12000000-0000-4000-8000-000000000002','qa-legacy',current_setting('qa.import_payload')::jsonb)->>'created')='true',
  'first legacy import did not create a record');
select pg_temp.assert_true(
  (public.import_legacy_po(current_setting('qa.workspace')::uuid,'10000000-0000-4000-8000-000000000001',
    '12000000-0000-4000-8000-000000000002','qa-legacy',current_setting('qa.import_payload')::jsonb)->>'created')='false',
  'legacy reimport duplicated source record');
reset role;
set local role authenticated;
select pg_temp.assert_true(
  (public.project_dashboard(current_setting('qa.workspace')::uuid,2026,null)->'total'->>'value')='18000000000000000',
  'dashboard aggregate lost accuracy above JavaScript safe integer range');
reset role;
rollback;
