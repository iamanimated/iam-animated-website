-- Run in the website/store Supabase SQL Editor, then register the existing
-- website admin with the local setup instructions in README.md.
begin;

create table if not exists public.website_analytics_admins (
    user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.website_analytics_admins enable row level security;
revoke all on public.website_analytics_admins from anon, authenticated;

create table if not exists public.website_analytics_events (
    day date not null default (now() at time zone 'UTC')::date,
    kind text not null check (kind in ('visit', 'demo', 'video')),
    subject text not null check (length(subject) between 1 and 2048),
    visitor_id uuid not null,
    recorded_at timestamptz not null default now(),
    primary key (day, kind, subject, visitor_id)
);
create index if not exists website_analytics_kind_idx
    on public.website_analytics_events (kind, visitor_id);
alter table public.website_analytics_events enable row level security;
revoke all on public.website_analytics_events from anon, authenticated;
grant select, insert on public.website_analytics_events to service_role;

create or replace function public.website_dashboard()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    result jsonb;
begin
    if not exists (
        select 1 from public.website_analytics_admins where user_id = auth.uid()
    ) then
        raise exception 'Website admin access required.' using errcode = '42501';
    end if;

    select jsonb_build_object(
        'tracking_since', (select min(recorded_at) from public.website_analytics_events),
        'updated_at', now(),
        'visitors', count(distinct visitor_id) filter (where kind = 'visit'),
        'demo_players', count(distinct visitor_id) filter (where kind = 'demo'),
        'video_viewers', count(distinct visitor_id) filter (where kind = 'video'),
        'buyers', (select count(distinct lower(trim(email))) from public.store_orders
            where status = 'paid' and mode = 'live' and product_id = 'dimension-walker-full'),
        'paid_orders', (select count(*) from public.store_orders
            where status = 'paid' and mode = 'live' and product_id = 'dimension-walker-full'),
        'daily', (
            select coalesce(jsonb_agg(row_to_json(d) order by d.day), '[]'::jsonb) from (
                select days.day::date as day,
                    (select count(distinct visitor_id) from public.website_analytics_events
                        where day = days.day::date and kind = 'visit') as visitors,
                    (select count(distinct visitor_id) from public.website_analytics_events
                        where day = days.day::date and kind = 'demo') as demo_players,
                    (select count(distinct visitor_id) from public.website_analytics_events
                        where day = days.day::date and kind = 'video') as video_viewers,
                    (select count(distinct lower(trim(email))) from public.store_orders
                        where status = 'paid' and mode = 'live'
                        and product_id = 'dimension-walker-full'
                        and (paid_at at time zone 'UTC')::date = days.day::date) as buyers
                from generate_series(
                    (now() at time zone 'UTC')::date - 29,
                    (now() at time zone 'UTC')::date,
                    interval '1 day'
                ) as days(day)
            ) d
        ),
        'videos', (
            select coalesce(jsonb_agg(row_to_json(v) order by v.viewers desc), '[]'::jsonb) from (
                select subject, count(distinct visitor_id) as viewers
                from public.website_analytics_events where kind = 'video' group by subject
            ) v
        )
    ) into result from public.website_analytics_events;
    return result;
end;
$$;
revoke all on function public.website_dashboard() from public, anon;
grant execute on function public.website_dashboard() to authenticated;

commit;
