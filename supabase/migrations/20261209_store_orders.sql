-- IAM ANIMATED store: orders table for Payfast checkout.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

create table if not exists public.store_orders (
    id uuid primary key,
    product_id text not null,
    email text not null,
    amount numeric(10, 2) not null,
    status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled', 'failed')),
    mode text not null check (mode in ('sandbox', 'live')),
    access_token_hash text not null,
    licence_key text unique,
    pf_payment_id text,
    paid_at timestamptz,
    created_at timestamptz not null default now()
);

create index if not exists store_orders_email_idx on public.store_orders (email);

-- Lock the table: Row Level Security on, and NO policies.
-- Only the website server (service role key) can read or write orders.
alter table public.store_orders enable row level security;
revoke all on public.store_orders from anon, authenticated;
