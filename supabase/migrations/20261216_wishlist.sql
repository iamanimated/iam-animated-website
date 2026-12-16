begin;

create table if not exists public.website_wishlists (
    game text not null check (game in ('dimension-walker-continuation', 'zombie-outbreak', 'dimension-walker-va', 'zombie-outbreak-va')),
    email text not null check (length(email) between 3 and 254 and email = lower(trim(email))),
    created_at timestamptz not null default now(),
    primary key (game, email)
);
alter table public.website_wishlists enable row level security;
revoke all on public.website_wishlists from public, anon, authenticated;

create table if not exists public.website_wishlist_rate_limits (
    source text not null,
    hour timestamptz not null,
    requests integer not null,
    primary key (source, hour)
);
alter table public.website_wishlist_rate_limits enable row level security;
revoke all on public.website_wishlist_rate_limits from public, anon, authenticated;

create or replace function public.website_wishlist_join(p_game text, p_email text, p_source text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
    hits integer;
begin
    if p_source !~ '^[a-f0-9]{64}$' or p_email is null or p_game is null then
        raise exception 'Invalid wishlist request';
    end if;
    insert into public.website_wishlist_rate_limits (source, hour, requests)
    values (p_source, date_trunc('hour', now()), 1)
    on conflict (source, hour) do update set requests = public.website_wishlist_rate_limits.requests + 1
    returning requests into hits;

    if hits > 20 then return false; end if;
    if random() < 0.01 then
        delete from public.website_wishlist_rate_limits where hour < now() - interval '2 days';
    end if;
    insert into public.website_wishlists (game, email)
    values (p_game, lower(trim(p_email))) on conflict do nothing;
    return true;
end;
$$;
revoke all on function public.website_wishlist_join(text, text, text) from public, anon, authenticated;
grant execute on function public.website_wishlist_join(text, text, text) to service_role;

create or replace function public.website_wishlist_counts()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
    if not exists (select 1 from public.website_analytics_admins where user_id = auth.uid()) then
        raise exception 'Website admin access required.' using errcode = '42501';
    end if;
    return (select coalesce(jsonb_object_agg(game, total), '{}'::jsonb) from (
        select game, count(*) as total from public.website_wishlists group by game
    ) counts);
end;
$$;
revoke all on function public.website_wishlist_counts() from public, anon;
grant execute on function public.website_wishlist_counts() to authenticated;

commit;
