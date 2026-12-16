-- Run as postgres in the website Supabase SQL Editor after the migration.
-- All fixtures are rolled back; no payment is made and no order is committed.
begin;
do $$
declare
    admin_id uuid;
    visitor uuid := gen_random_uuid();
    before_stats jsonb;
    after_stats jsonb;
begin
    select user_id into strict admin_id from public.website_analytics_admins limit 1;
    perform set_config('request.jwt.claim.sub', admin_id::text, true);
    before_stats := public.website_dashboard();

    insert into public.website_analytics_events (kind, subject, visitor_id) values
        ('visit', 'website', visitor),
        ('visit', 'website', visitor),
        ('demo', 'test-demo', visitor),
        ('video', '/test-video.mp4', visitor)
    on conflict do nothing;
    insert into public.store_orders (id, product_id, email, amount, status, mode, access_token_hash) values
        (gen_random_uuid(), 'dimension-walker-full', 'analytics-fixture@example.invalid', 1, 'paid', 'live', repeat('a', 64)),
        (gen_random_uuid(), 'dimension-walker-full', 'ANALYTICS-FIXTURE@example.invalid ', 1, 'paid', 'live', repeat('a', 64)),
        (gen_random_uuid(), 'dimension-walker-full', 'sandbox-fixture@example.invalid', 1, 'paid', 'sandbox', repeat('a', 64)),
        (gen_random_uuid(), 'dimension-walker-full', 'pending-fixture@example.invalid', 1, 'pending', 'live', repeat('a', 64));
    after_stats := public.website_dashboard();

    assert (after_stats->>'visitors')::bigint = (before_stats->>'visitors')::bigint + 1, 'Visit deduplication failed';
    assert (after_stats->>'demo_players')::bigint = (before_stats->>'demo_players')::bigint + 1, 'Demo count failed';
    assert (after_stats->>'video_viewers')::bigint = (before_stats->>'video_viewers')::bigint + 1, 'Video count failed';
    assert (after_stats->>'buyers')::bigint = (before_stats->>'buyers')::bigint + 1, 'Buyer deduplication/live filtering failed';
    assert (after_stats->>'paid_orders')::bigint = (before_stats->>'paid_orders')::bigint + 2, 'Paid order filtering failed';
    assert jsonb_array_length(after_stats->'daily') = 30, 'Expected exactly 30 daily rows';
    assert not has_table_privilege('authenticated', 'public.website_analytics_events', 'select'), 'Raw events exposed';
    assert not has_table_privilege('authenticated', 'public.store_orders', 'select'), 'Orders exposed';
    assert not has_function_privilege('anon', 'public.website_dashboard()', 'execute'), 'Anonymous dashboard exposed';

    perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
    begin
        perform public.website_dashboard();
        raise exception 'An unregistered account could read the dashboard';
    exception when insufficient_privilege then
        null;
    end;
end;
$$;
rollback;
