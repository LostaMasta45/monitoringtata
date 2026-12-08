create table private.request_limits (
  bucket text not null, subject text not null, period timestamptz not null, hits integer not null,
  primary key (bucket, subject, period)
);
create index request_limits_by_period on private.request_limits(period);
create function public.consume_rate_limit(bucket text, subject text, ceiling integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare hits integer; window_start timestamptz := date_trunc('minute',now());
begin
  if ceiling < 1 or ceiling > 500 or length(bucket)>40 or subject !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from private.request_limits r where r.period < window_start - interval '1 hour';
  insert into private.request_limits as r values(bucket,subject,window_start,1)
  on conflict on constraint request_limits_pkey do update set hits = r.hits+1
  where r.hits < ceiling returning r.hits into hits;
  return hits is not null;
end;
$$;
revoke all on function public.consume_rate_limit(text,text,integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text,text,integer) to service_role;
