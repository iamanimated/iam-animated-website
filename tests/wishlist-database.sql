-- Run in Supabase SQL Editor; all fixture changes are rolled back.
begin;
do $$
declare
    test_email text := gen_random_uuid()::text || '@example.invalid';
    test_source text := repeat('a', 64);
    admin_id uuid;
    counts jsonb;
begin
    assert public.website_wishlist_join('zombie-outbreak', test_email, test_source);
    assert public.website_wishlist_join('zombie-outbreak', upper(test_email), test_source);
    assert (select count(*) from public.website_wishlists where email = test_email) = 1, 'Duplicate wishlist';
    select user_id into strict admin_id from public.website_analytics_admins limit 1;
    perform set_config('request.jwt.claim.sub', admin_id::text, true);
    counts := public.website_wishlist_counts();
    assert (counts->>'zombie-outbreak')::integer >= 1, 'Missing count';
    assert not has_table_privilege('authenticated', 'public.website_wishlists', 'select'), 'Emails exposed';
    assert not has_function_privilege('anon', 'public.website_wishlist_join(text,text,text)', 'execute'), 'Anonymous writes exposed';
    assert not has_function_privilege('anon', 'public.website_wishlist_counts()', 'execute'), 'Anonymous counts exposed';
    perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
    begin
        perform public.website_wishlist_counts();
        raise exception 'Unregistered account could read counts';
    exception when insufficient_privilege then null;
    end;
    for i in 3..20 loop
        assert public.website_wishlist_join('zombie-outbreak', test_email, test_source);
    end loop;
    assert not public.website_wishlist_join('zombie-outbreak', test_email, test_source), 'Rate limit failed';
end;
$$;
rollback;
