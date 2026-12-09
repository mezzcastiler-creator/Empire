-- InterviewMate AI: account, referral, and verified membership schema.
-- Run this in Supabase SQL Editor after creating your project.
-- v3.8: then run docs/SUPABASE-UPGRADE-v3.8.sql as well. The v3.8 webhook calls functions that only
-- the upgrade file creates (interviewmate_record_payment, interviewmate_record_failed_payment).

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  referral_code text not null unique,
  referred_by text,
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references auth.users(id) on delete cascade,
  referred_user_id uuid not null unique references auth.users(id) on delete cascade,
  referral_code text not null,
  created_at timestamptz not null default now(),
  constraint referrals_not_self check (referrer_user_id <> referred_user_id)
);

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id text not null check (plan_id in ('pro-monthly', 'pro-annual')),
  status text not null check (status in ('active', 'inactive', 'past_due', 'cancelled')),
  amount_php integer not null check (amount_php > 0),
  currency text not null default 'PHP',
  current_period_end timestamptz not null,
  last_checkout_session_id text not null,
  last_payment_id text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_events (
  event_id text primary key,
  processed_at timestamptz not null default now()
);

create table if not exists public.learner_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists referrals_referrer_idx on public.referrals(referrer_user_id);
create index if not exists subscriptions_status_end_idx on public.subscriptions(status, current_period_end);
create index if not exists subscriptions_payment_id_idx on public.subscriptions(last_payment_id);

alter table public.profiles enable row level security;
alter table public.referrals enable row level security;
alter table public.subscriptions enable row level security;
alter table public.billing_events enable row level security;
alter table public.learner_progress enable row level security;

-- Signed-in users can view their own profile and membership. Referral and billing writes
-- are handled by the signup trigger or server-side service-role functions only.
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "Users can read their own referrals" on public.referrals;
create policy "Users can read their own referrals" on public.referrals
  for select to authenticated using (auth.uid() = referrer_user_id or auth.uid() = referred_user_id);

drop policy if exists "Users can read their own subscription" on public.subscriptions;
create policy "Users can read their own subscription" on public.subscriptions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can read their own learning progress" on public.learner_progress;
create policy "Users can read their own learning progress" on public.learner_progress
  for select to authenticated using (auth.uid() = user_id);

-- Writes to learner_progress and billing_events are performed by server functions only.
-- The service role bypasses RLS; no public insert/update policies are created.

create or replace function public.interviewmate_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_code text;
  referral_code_input text;
  referrer_id uuid;
begin
  new_code := upper(left(replace(new.id::text, '-', ''), 10));
  referral_code_input := upper(coalesce(new.raw_user_meta_data->>'referred_by', ''));

  insert into public.profiles(id, referral_code, referred_by)
  values (new.id, new_code, nullif(referral_code_input, ''))
  on conflict (id) do nothing;

  if referral_code_input <> '' then
    select id into referrer_id
    from public.profiles
    where referral_code = referral_code_input
    limit 1;

    if referrer_id is not null and referrer_id <> new.id then
      insert into public.referrals(referrer_user_id, referred_user_id, referral_code)
      values (referrer_id, new.id, referral_code_input)
      on conflict (referred_user_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_interviewmate on auth.users;
create trigger on_auth_user_created_interviewmate
after insert on auth.users
for each row execute procedure public.interviewmate_handle_new_user();

-- Backfill referral codes for accounts created before this schema was installed.
insert into public.profiles(id, referral_code)
select id, upper(left(replace(id::text, '-', ''), 10))
from auth.users
on conflict (id) do nothing;

-- Atomic, idempotent payment activation. Duplicate PayMongo events do not extend access twice.
create or replace function public.process_interviewmate_payment(
  p_event_id text,
  p_user_id uuid,
  p_plan_id text,
  p_checkout_session_id text,
  p_payment_id text,
  p_amount integer,
  p_period_days integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer;
begin
  if p_plan_id not in ('pro-monthly', 'pro-annual') then
    raise exception 'Invalid membership plan';
  end if;
  if p_period_days not in (30, 365) then
    raise exception 'Invalid membership period';
  end if;
  if p_amount <= 0 or p_event_id = '' or p_checkout_session_id = '' or p_payment_id = '' then
    raise exception 'Invalid payment record';
  end if;

  insert into public.billing_events(event_id) values (p_event_id)
  on conflict (event_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 0 then
    return false;
  end if;

  insert into public.subscriptions(
    user_id, plan_id, status, amount_php, currency, current_period_end,
    last_checkout_session_id, last_payment_id, updated_at
  ) values (
    p_user_id, p_plan_id, 'active', p_amount / 100, 'PHP',
    now() + make_interval(days => p_period_days),
    p_checkout_session_id, p_payment_id, now()
  )
  on conflict (user_id) do update set
    plan_id = excluded.plan_id,
    status = 'active',
    amount_php = excluded.amount_php,
    currency = 'PHP',
    current_period_end = greatest(coalesce(subscriptions.current_period_end, now()), now()) + make_interval(days => p_period_days),
    last_checkout_session_id = excluded.last_checkout_session_id,
    last_payment_id = excluded.last_payment_id,
    updated_at = now();

  return true;
end;
$$;

revoke all on function public.process_interviewmate_payment(text, uuid, text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.process_interviewmate_payment(text, uuid, text, text, text, integer, integer) to service_role;

-- Revoke the current prepaid period only when the latest membership payment is fully refunded.
-- Partial refunds are recorded by PayMongo but do not automatically revoke access in this policy.
create or replace function public.process_interviewmate_refund(
  p_event_id text,
  p_payment_id text,
  p_refund_amount integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer;
begin
  if p_event_id = '' or p_payment_id = '' or p_refund_amount <= 0 then
    raise exception 'Invalid refund record';
  end if;

  insert into public.billing_events(event_id) values (p_event_id)
  on conflict (event_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 0 then
    return false;
  end if;

  update public.subscriptions
  set status = 'cancelled',
      current_period_end = least(current_period_end, now()),
      updated_at = now()
  where last_payment_id = p_payment_id
    and p_refund_amount >= amount_php * 100;

  return found;
end;
$$;

revoke all on function public.process_interviewmate_refund(text, text, integer) from public, anon, authenticated;
grant execute on function public.process_interviewmate_refund(text, text, integer) to service_role;

