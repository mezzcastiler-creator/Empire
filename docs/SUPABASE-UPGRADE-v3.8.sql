-- InterviewMate AI v3.8: payment history, failed-payment records, one activation per payment.
-- Run this in the Supabase SQL Editor AFTER docs/SUPABASE-BILLING-SETUP.sql.
-- It is safe to run more than once.

-- 1. One row per checkout a member starts. Members can read their own rows; only the
--    server (service role) can write them. A row never grants access by itself.
create table if not exists public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  request_id uuid not null unique,
  reference_number text not null unique,
  checkout_session_id text unique,
  payment_intent_id text,
  payment_id text unique,
  plan_id text not null check (plan_id in ('pro-monthly', 'pro-annual')),
  amount_php integer not null check (amount_php > 0),
  currency text not null default 'PHP',
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'refunded', 'partially_refunded')),
  payment_method text,
  failure_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_attempts_user_idx on public.payment_attempts(user_id, created_at desc);
create index if not exists payment_attempts_intent_idx on public.payment_attempts(payment_intent_id);

alter table public.payment_attempts enable row level security;
drop policy if exists "Users can read their own payment attempts" on public.payment_attempts;
create policy "Users can read their own payment attempts" on public.payment_attempts
  for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete on public.payment_attempts from anon, authenticated;

-- Defence in depth on the original tables: browsers may read their own rows, never write.
revoke insert, update, delete on public.subscriptions from anon, authenticated;
revoke insert, update, delete on public.billing_events from anon, authenticated;
revoke all on public.billing_events from anon, authenticated;

-- 2. Paid checkout. Idempotent by PayMongo event ID, and a payment ID can only ever extend
--    membership once, even if it arrives again under a different event.
create or replace function public.interviewmate_record_payment(
  p_event_id text,
  p_user_id uuid,
  p_plan_id text,
  p_checkout_session_id text,
  p_payment_id text,
  p_payment_intent_id text,
  p_payment_method text,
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
  if (p_plan_id = 'pro-monthly' and p_period_days <> 30) or (p_plan_id = 'pro-annual' and p_period_days <> 365) then
    raise exception 'Plan and period do not match';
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

  if exists (
    select 1 from public.payment_attempts
    where payment_id = p_payment_id and status in ('paid', 'refunded', 'partially_refunded')
  ) then
    return false;
  end if;

  insert into public.payment_attempts(
    user_id, request_id, reference_number, checkout_session_id, payment_intent_id, payment_id,
    plan_id, amount_php, currency, status, payment_method
  ) values (
    p_user_id, gen_random_uuid(), 'WH-' || p_checkout_session_id, p_checkout_session_id,
    nullif(p_payment_intent_id, ''), p_payment_id, p_plan_id, p_amount / 100, 'PHP', 'paid', nullif(p_payment_method, '')
  )
  on conflict (checkout_session_id) do update set
    status = 'paid',
    payment_id = excluded.payment_id,
    payment_intent_id = coalesce(payment_attempts.payment_intent_id, excluded.payment_intent_id),
    payment_method = excluded.payment_method,
    failure_message = null,
    updated_at = now();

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

revoke all on function public.interviewmate_record_payment(text, uuid, text, text, text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.interviewmate_record_payment(text, uuid, text, text, text, text, text, integer, integer) to service_role;

-- 3. Failed attempt. Recorded for the member's history only; membership is never touched.
create or replace function public.interviewmate_record_failed_payment(
  p_event_id text,
  p_payment_intent_id text,
  p_payment_id text,
  p_failure_message text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer;
begin
  if p_event_id = '' or p_payment_intent_id = '' then
    raise exception 'Invalid failed-payment record';
  end if;

  insert into public.billing_events(event_id) values (p_event_id)
  on conflict (event_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 0 then
    return false;
  end if;

  update public.payment_attempts
  set status = 'failed',
      failure_message = left(coalesce(nullif(p_failure_message, ''), 'The payment was not completed.'), 300),
      updated_at = now()
  where payment_intent_id = p_payment_intent_id and status = 'pending';

  return found;
end;
$$;

revoke all on function public.interviewmate_record_failed_payment(text, text, text, text) from public, anon, authenticated;
grant execute on function public.interviewmate_record_failed_payment(text, text, text, text) to service_role;

-- 4. Refund. Same signature as before, now also updates the history row.
--    Only a full refund of the latest payment ends the current period.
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

  update public.payment_attempts
  set status = case when p_refund_amount >= amount_php * 100 then 'refunded' else 'partially_refunded' end,
      updated_at = now()
  where payment_id = p_payment_id and status in ('paid', 'partially_refunded');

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
