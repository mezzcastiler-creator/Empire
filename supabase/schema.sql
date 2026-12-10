-- InterviewMate AI: the whole database in one file (accounts, verified membership, payment
-- history, interview practice history). v3.11.
--
-- HOW TO USE: Supabase dashboard, SQL Editor, New query, paste this whole file, Run.
-- It is safe to run more than once, and safe on a project that already ran the older
-- docs/SUPABASE-BILLING-SETUP.sql and docs/SUPABASE-UPGRADE-v3.8.sql files (they are now
-- part of this file).
--
-- Security model: browsers may READ their own rows (row-level security). Membership and
-- payments are WRITTEN only by the server with the service-role key, after PayMongo's
-- signed webhook. The only rows a browser can add are its own practice-history rows.

create extension if not exists pgcrypto;

-- =====================================================================================
-- 1. Accounts, referrals, membership and cloud progress.
-- =====================================================================================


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

-- =====================================================================================
-- 2. Payment history, failed payments, one activation per payment.
-- =====================================================================================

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

-- =====================================================================================
-- 3. v3.11 additions: the member's name on their profile, and interview practice history.
-- =====================================================================================

-- 3a. Name on the profile, copied from what the person typed at sign-up (and kept in step
--     when they change it in "Profile & payments"). Browsers can read their own row only.
alter table public.profiles add column if not exists full_name text;
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke all on public.profiles from anon;

create or replace function public.interviewmate_clean_name(raw jsonb)
returns text
language sql
immutable
set search_path = public
as $$
  select nullif(left(btrim(coalesce(raw->>'full_name', '')), 80), '')
$$;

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

  insert into public.profiles(id, referral_code, referred_by, full_name)
  values (new.id, new_code, nullif(referral_code_input, ''), public.interviewmate_clean_name(new.raw_user_meta_data))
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

create or replace function public.interviewmate_sync_profile_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set full_name = public.interviewmate_clean_name(new.raw_user_meta_data)
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated_interviewmate on auth.users;
create trigger on_auth_user_updated_interviewmate
after update of raw_user_meta_data on auth.users
for each row execute procedure public.interviewmate_sync_profile_name();

update public.profiles p
set full_name = public.interviewmate_clean_name(u.raw_user_meta_data)
from auth.users u
where u.id = p.id and p.full_name is null;

-- Trigger functions are never called from a browser.
revoke all on function public.interviewmate_handle_new_user() from public, anon, authenticated;
revoke all on function public.interviewmate_sync_profile_name() from public, anon, authenticated;

-- 3b. Interview practice history: one row per answered practice question. It keeps the
--     question, the scores and one tip; the answer text itself stays on the member's device.
--     Members can add, read and delete their own rows only, straight from the browser,
--     protected by row-level security. Nobody can edit a score after it is saved.
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (client_id ~ '^[A-Za-z0-9_-]{8,64}$'),
  role text not null check (char_length(role) between 1 and 60),
  question_type text not null check (question_type in ('intro', 'hr', 'behavioral', 'situational', 'technical')),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  question text not null check (char_length(question) between 5 and 400),
  overall_score smallint check (overall_score between 0 and 100),
  scores jsonb not null default '{}'::jsonb check (jsonb_typeof(scores) = 'object' and pg_column_size(scores) <= 2000),
  top_tip text check (char_length(top_tip) <= 400),
  source text not null check (source in ('ai', 'quick-check')),
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);

create index if not exists interview_sessions_user_idx on public.interview_sessions(user_id, created_at desc);

alter table public.interview_sessions enable row level security;

drop policy if exists "Users can read their own practice history" on public.interview_sessions;
create policy "Users can read their own practice history" on public.interview_sessions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can add to their own practice history" on public.interview_sessions;
create policy "Users can add to their own practice history" on public.interview_sessions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own practice history" on public.interview_sessions;
create policy "Users can delete their own practice history" on public.interview_sessions
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.interview_sessions from anon;
revoke update on public.interview_sessions from authenticated;

-- Keeps one account from filling the database: at most 1000 saved practice answers each.
create or replace function public.interviewmate_limit_sessions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.interview_sessions where user_id = new.user_id) >= 1000 then
    raise exception 'Practice history is full. Delete older sessions first.';
  end if;
  return new;
end;
$$;

drop trigger if exists interview_sessions_limit on public.interview_sessions;
create trigger interview_sessions_limit
before insert on public.interview_sessions
for each row execute procedure public.interviewmate_limit_sessions();

revoke all on function public.interviewmate_limit_sessions() from public, anon, authenticated;

-- The first payment function (process_interviewmate_payment) was replaced by
-- interviewmate_record_payment in v3.8 and is no longer called by the server.
drop function if exists public.process_interviewmate_payment(text, uuid, text, text, text, integer, integer);

-- 3c. Defence in depth: learning progress and referrals are written only by the server (service
--     role), so browsers get no write rights on them, and no browser role may TRUNCATE anything
--     (TRUNCATE is not covered by row-level security).
revoke insert, update, delete on public.learner_progress from anon, authenticated;
revoke insert, update, delete on public.referrals from anon, authenticated;
revoke all on public.learner_progress from anon;
revoke all on public.referrals from anon;
revoke truncate on public.profiles, public.referrals, public.subscriptions, public.billing_events,
  public.learner_progress, public.payment_attempts, public.interview_sessions from anon, authenticated;

-- 4. Daily AI quota counters, used when the site runs on Cloudflare (Netlify sites use Netlify Blobs).
--    Keys hold the UTC day and a salted hash of the visitor's IP, never the IP itself.
--    Server-only: browsers have no rights on the table or the function.
create table if not exists public.ai_quota (
  key text primary key check (char_length(key) <= 80),
  count integer not null default 0 check (count >= 0),
  day date not null default ((now() at time zone 'utc')::date)
);
alter table public.ai_quota enable row level security;
revoke all on public.ai_quota from anon, authenticated;

create or replace function public.interviewmate_bump_quota(p_key text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_key is null or p_limit is null or p_limit <= 0 then
    return false;
  end if;
  insert into public.ai_quota as q (key, count) values (p_key, 1)
  on conflict (key) do update set count = q.count + 1 where q.count < p_limit
  returning q.count into v_count;
  -- Old days are useless; tidy up now and then instead of on every call.
  if random() < 0.02 then
    delete from public.ai_quota where day < (now() at time zone 'utc')::date - 2;
  end if;
  return v_count is not null;
end;
$$;
revoke all on function public.interviewmate_bump_quota(text, integer) from public, anon, authenticated;
grant execute on function public.interviewmate_bump_quota(text, integer) to service_role;

-- 5. Pay by QR (v3.13). Members pay the owner's GCash, Maya or bank QR directly, then send the
--    reference number. A submission never unlocks anything: the owner checks the payment in their
--    own GCash, Maya or bank app and approves it. Only that approval extends Pro.
--    Everything here is server-only (service role), and every review call names an admin who
--    must be listed in site_admins.
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from anon, authenticated;

create table if not exists public.manual_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  plan_id text not null check (plan_id in ('pro-monthly', 'pro-annual')),
  amount_php integer not null check (amount_php > 0),
  method text not null check (method in ('gcash', 'maya', 'bank')),
  reference_code text not null check (reference_code ~ '^[A-Z0-9]{6,32}$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 200),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint manual_payments_reference_once unique (method, reference_code)
);
create index if not exists manual_payments_user_idx on public.manual_payments(user_id, created_at desc);
create index if not exists manual_payments_status_idx on public.manual_payments(status, created_at desc);
alter table public.manual_payments enable row level security;
drop policy if exists "Members can read their own QR payments" on public.manual_payments;
create policy "Members can read their own QR payments" on public.manual_payments
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.manual_payments from anon;
revoke insert, update, delete, truncate on public.manual_payments from authenticated;

create or replace function public.interviewmate_is_site_admin(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.site_admins where user_id = p_user_id);
$$;

-- A member sends a reference number. The amount comes from the server's price list, never the browser.
create or replace function public.interviewmate_submit_manual_payment(
  p_user_id uuid,
  p_plan_id text,
  p_amount integer,
  p_method text,
  p_reference text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reference text := upper(regexp_replace(coalesce(p_reference, ''), '[[:space:]-]', '', 'g'));
begin
  if p_user_id is null or p_plan_id is null or p_plan_id not in ('pro-monthly', 'pro-annual')
     or p_amount is null or p_amount <= 0 or p_method is null or p_method not in ('gcash', 'maya', 'bank')
     or v_reference !~ '^[A-Z0-9]{6,32}$' then
    return 'invalid';
  end if;
  if (select count(*) from public.manual_payments where user_id = p_user_id and status = 'pending') >= 3 then
    return 'too_many';
  end if;
  insert into public.manual_payments(user_id, plan_id, amount_php, method, reference_code)
  values (p_user_id, p_plan_id, p_amount, p_method, v_reference)
  on conflict on constraint manual_payments_reference_once do nothing;
  if not found then
    return 'duplicate';
  end if;
  return 'submitted';
end;
$$;

-- The owner approves or rejects one pending submission. Approval adds 30 or 365 days, counted
-- from today or from the end of the member's current Pro, whichever is later.
create or replace function public.interviewmate_review_manual_payment(
  p_admin_id uuid,
  p_id uuid,
  p_action text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.manual_payments%rowtype;
  v_days integer;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 200), '');
begin
  if not public.interviewmate_is_site_admin(p_admin_id) then
    return 'forbidden';
  end if;
  if p_action is null or p_action not in ('approve', 'reject') then
    return 'invalid';
  end if;
  select * into v_row from public.manual_payments where id = p_id for update;
  if not found then
    return 'not_found';
  end if;
  if v_row.status <> 'pending' then
    return 'already_' || v_row.status;
  end if;
  if p_action = 'reject' then
    update public.manual_payments
      set status = 'rejected', review_note = v_note, reviewed_at = now(), updated_at = now()
      where id = p_id;
    return 'rejected';
  end if;
  if v_row.user_id is null then
    return 'no_member';
  end if;
  v_days := case v_row.plan_id when 'pro-annual' then 365 else 30 end;
  update public.manual_payments
    set status = 'approved', review_note = v_note, reviewed_at = now(), updated_at = now()
    where id = p_id;
  insert into public.subscriptions(
    user_id, plan_id, status, amount_php, currency, current_period_end,
    last_checkout_session_id, last_payment_id, updated_at
  ) values (
    v_row.user_id, v_row.plan_id, 'active', v_row.amount_php, 'PHP',
    now() + make_interval(days => v_days),
    'QR-' || v_row.id::text, v_row.method || '-' || v_row.reference_code, now()
  )
  on conflict (user_id) do update set
    plan_id = excluded.plan_id,
    status = 'active',
    amount_php = excluded.amount_php,
    currency = 'PHP',
    current_period_end = greatest(coalesce(subscriptions.current_period_end, now()), now()) + make_interval(days => v_days),
    last_checkout_session_id = excluded.last_checkout_session_id,
    last_payment_id = excluded.last_payment_id,
    updated_at = now();
  return 'approved';
end;
$$;

-- The owner's review list, with each member's sign-in email so the owner knows who paid.
create or replace function public.interviewmate_list_manual_payments(
  p_admin_id uuid,
  p_status text default 'pending',
  p_limit integer default 50
)
returns table (
  id uuid,
  created_at timestamptz,
  plan_id text,
  amount_php integer,
  method text,
  reference_code text,
  status text,
  review_note text,
  reviewed_at timestamptz,
  member_email text
)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.created_at, m.plan_id, m.amount_php, m.method, m.reference_code, m.status,
         m.review_note, m.reviewed_at, u.email::text
  from public.manual_payments m
  left join auth.users u on u.id = m.user_id
  where public.interviewmate_is_site_admin(p_admin_id)
    and (p_status = 'all' or m.status = p_status)
  order by m.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

revoke all on function public.interviewmate_is_site_admin(uuid) from public, anon, authenticated;
revoke all on function public.interviewmate_submit_manual_payment(uuid, text, integer, text, text) from public, anon, authenticated;
revoke all on function public.interviewmate_review_manual_payment(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.interviewmate_list_manual_payments(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.interviewmate_is_site_admin(uuid) to service_role;
grant execute on function public.interviewmate_submit_manual_payment(uuid, text, integer, text, text) to service_role;
grant execute on function public.interviewmate_review_manual_payment(uuid, uuid, text, text) to service_role;
grant execute on function public.interviewmate_list_manual_payments(uuid, text, integer) to service_role;
