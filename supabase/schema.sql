-- InterviewMate AI: the whole database in one file (accounts, verified membership, payment
-- history, interview practice history). v3.14.
--
-- HOW TO USE: Supabase dashboard, SQL Editor, New query, paste this whole file, Run.
-- It is safe to run more than once, and safe on a project that already ran the older
-- docs/SUPABASE-BILLING-SETUP.sql and docs/SUPABASE-UPGRADE-v3.8.sql files (they are now
-- part of this file). It never deletes members, memberships or payment records.
--
-- Security model: browsers may READ their own rows (row-level security). Membership and
-- payments are WRITTEN only by the server with the service-role key, and Pro is switched on
-- only when the site owner approves a GCash payment (section 5). The only rows a browser can
-- add are its own practice-history rows.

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

-- 1. One row per PayMongo checkout (used before v3.14; kept as history). Members can read their
--    own rows; only the server (service role) can write them. A row never grants access by itself.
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

-- 2. PayMongo was removed in v3.14: payments are by the owner's GCash QR only, approved by hand.
--    Its three database functions are dropped, so nothing outside the owner's review can switch Pro
--    on, even if old PayMongo keys are still set somewhere. The payment_attempts and billing_events
--    tables stay, so earlier payment history is kept.
drop function if exists public.interviewmate_record_payment(text, uuid, text, text, text, text, text, integer, integer);
drop function if exists public.interviewmate_record_failed_payment(text, text, text, text);
drop function if exists public.process_interviewmate_refund(text, text, integer);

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

-- 5. Pay by GCash QR (v3.13, GCash only since v3.14). Members pay the owner's GCash QR, then send
--    the 13-digit reference number from their GCash receipt. A submission never unlocks anything:
--    the owner finds the payment in their own GCash app and approves it at /admin. Only that
--    approval adds Pro days. Everything here is server-only (service role), and every review or
--    refund call names an admin who must be listed in site_admins.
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
  -- 'maya' and 'bank' stay allowed here only so rows saved before v3.14 remain valid. New
  -- submissions are GCash only (see interviewmate_submit_manual_payment).
  method text not null check (method in ('gcash', 'maya', 'bank')),
  reference_code text not null check (reference_code ~ '^[A-Z0-9]{6,32}$'),
  status text not null default 'pending',
  review_note text check (review_note is null or char_length(review_note) <= 200),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint manual_payments_reference_once unique (method, reference_code)
);
-- v3.14: money given back on this payment, and a 'refunded' status for a full refund. Widening the
-- status rule keeps every existing row valid.
alter table public.manual_payments add column if not exists refunded_php integer not null default 0;
alter table public.manual_payments drop constraint if exists manual_payments_status_check;
alter table public.manual_payments add constraint manual_payments_status_check
  check (status in ('pending', 'approved', 'rejected', 'refunded'));
alter table public.manual_payments drop constraint if exists manual_payments_refund_range;
alter table public.manual_payments add constraint manual_payments_refund_range
  check (refunded_php >= 0 and refunded_php <= amount_php);
create index if not exists manual_payments_user_idx on public.manual_payments(user_id, created_at desc);
create index if not exists manual_payments_status_idx on public.manual_payments(status, created_at desc);
alter table public.manual_payments enable row level security;
drop policy if exists "Members can read their own QR payments" on public.manual_payments;
create policy "Members can read their own QR payments" on public.manual_payments
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.manual_payments from anon;
revoke insert, update, delete, truncate on public.manual_payments from authenticated;

-- 6. Membership ledger (v3.14). Each approved payment becomes one grant that records the days it
--    bought and where those days sit in the member's access. The member's end date is always
--    recalculated from the grants still in force, so refunding one payment removes only that
--    payment's days: earlier and later purchases keep theirs.
--    Example: 20 days left, then a 30-day payment is approved -> 50 days. Refund the 30-day
--    payment -> back to the same 20 days.
create table if not exists public.membership_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  -- 'gcash_qr': an approved GCash payment. 'legacy': Pro days a member already had when this
  -- ledger was added (from a PayMongo payment or an approval before v3.14).
  source text not null check (source in ('gcash_qr', 'legacy')),
  manual_payment_id uuid unique references public.manual_payments(id),
  plan_id text not null check (plan_id in ('pro-monthly', 'pro-annual')),
  amount_php integer not null check (amount_php >= 0),
  days_bought integer not null check (days_bought >= 0),
  days_removed integer not null default 0 check (days_removed >= 0),
  refunded_php integer not null default 0 check (refunded_php >= 0),
  status text not null default 'active' check (status in ('active', 'refunded')),
  -- Days are counted from this moment or from the end of the grants before it, whichever is later.
  granted_at timestamptz not null default now(),
  -- Where the days sat when the payment was approved (kept for the record, never changed).
  first_starts_at timestamptz,
  first_ends_at timestamptz,
  -- Where the days sit now (empty once the grant is fully refunded).
  starts_at timestamptz,
  ends_at timestamptz,
  approved_by uuid,
  updated_at timestamptz not null default now(),
  constraint membership_grants_days check (days_removed <= days_bought),
  constraint membership_grants_refund check (refunded_php <= amount_php)
);
create index if not exists membership_grants_user_idx on public.membership_grants(user_id, granted_at);
alter table public.membership_grants enable row level security;
revoke all on public.membership_grants from anon, authenticated;

-- One row per refund the owner records. Its id comes from the owner's screen, so pressing the
-- button twice (or a retried request) records the refund only once.
create table if not exists public.membership_refunds (
  id uuid primary key,
  grant_id uuid not null references public.membership_grants(id),
  manual_payment_id uuid references public.manual_payments(id),
  refund_php integer not null check (refund_php > 0),
  days_removed integer not null check (days_removed >= 0),
  kind text not null check (kind in ('full', 'partial')),
  note text check (note is null or char_length(note) <= 200),
  recorded_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists membership_refunds_payment_idx on public.membership_refunds(manual_payment_id);
alter table public.membership_refunds enable row level security;
revoke all on public.membership_refunds from anon, authenticated;
revoke truncate on public.site_admins, public.manual_payments, public.membership_grants, public.membership_refunds
  from anon, authenticated;

-- Pro days a member has that no grant explains (days from before the ledger, or days set by hand in
-- the subscriptions table) become one 'legacy' grant that ends where their access ends today, so the
-- ledger never drops them. Adds nothing when the member's grants already reach their end date, so it
-- is safe to call again: this file runs it for every active member, and each approval or refund runs
-- it for that member first.
create or replace function public.interviewmate_adopt_untracked_days(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.subscriptions%rowtype;
  v_covered timestamptz;
  v_days integer;
begin
  select * into v_sub from public.subscriptions where user_id = p_user_id;
  if not found or v_sub.status <> 'active' or v_sub.current_period_end is null or v_sub.current_period_end <= now() then
    return;
  end if;
  select max(ends_at) into v_covered from public.membership_grants
    where user_id = p_user_id and status = 'active' and ends_at is not null;
  v_covered := greatest(coalesce(v_covered, now()), now());
  if v_sub.current_period_end <= v_covered then
    return;
  end if;
  v_days := ceil(extract(epoch from (v_sub.current_period_end - v_covered)) / 86400)::integer;
  insert into public.membership_grants(user_id, source, plan_id, amount_php, days_bought, granted_at,
    first_starts_at, first_ends_at, starts_at, ends_at)
  values (p_user_id, 'legacy', v_sub.plan_id, v_sub.amount_php, v_days,
    v_sub.current_period_end - make_interval(days => v_days),
    v_sub.current_period_end - make_interval(days => v_days), v_sub.current_period_end,
    v_sub.current_period_end - make_interval(days => v_days), v_sub.current_period_end);
end;
$$;

do $$
declare
  v_member record;
begin
  for v_member in select user_id from public.subscriptions where status = 'active' and current_period_end > now() loop
    perform public.interviewmate_adopt_untracked_days(v_member.user_id);
  end loop;
end;
$$;

create or replace function public.interviewmate_is_site_admin(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.site_admins where user_id = p_user_id);
$$;

-- Recalculates one member's Pro access from their grants, oldest first: each grant starts when it
-- was approved or when the previous grant ends, whichever is later. Writes the result to the same
-- subscriptions row every Pro lock already reads. With no grant left, Pro ends now (never later).
create or replace function public.interviewmate_recompute_membership(p_user_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grant record;
  v_cursor timestamptz := null;
  v_start timestamptz;
  v_end timestamptz;
  v_plan text;
  v_amount integer;
  v_ref text;
begin
  if p_user_id is null then
    return null;
  end if;
  -- One change at a time per member, so two approvals at once cannot overwrite each other.
  perform pg_advisory_xact_lock(hashtext('interviewmate-membership-' || p_user_id::text));

  update public.membership_grants
    set starts_at = null, ends_at = null, updated_at = now()
    where user_id = p_user_id and (status <> 'active' or days_bought - days_removed <= 0) and starts_at is not null;

  for v_grant in
    select g.id, g.granted_at, g.days_bought - g.days_removed as days, g.plan_id, g.amount_php, g.manual_payment_id, g.source
    from public.membership_grants g
    where g.user_id = p_user_id and g.status = 'active' and g.days_bought - g.days_removed > 0
    order by g.granted_at, g.id
  loop
    v_start := greatest(coalesce(v_cursor, v_grant.granted_at), v_grant.granted_at);
    v_end := v_start + make_interval(days => v_grant.days);
    update public.membership_grants set starts_at = v_start, ends_at = v_end, updated_at = now() where id = v_grant.id;
    v_cursor := v_end;
    v_plan := v_grant.plan_id;
    v_amount := v_grant.amount_php;
    v_ref := coalesce('QR-' || v_grant.manual_payment_id::text, 'LEGACY');
  end loop;

  if v_cursor is null then
    update public.subscriptions
      set status = 'inactive', current_period_end = least(current_period_end, now()), updated_at = now()
      where user_id = p_user_id;
    return null;
  end if;

  insert into public.subscriptions(
    user_id, plan_id, status, amount_php, currency, current_period_end,
    last_checkout_session_id, last_payment_id, updated_at
  ) values (
    p_user_id, v_plan, case when v_cursor > now() then 'active' else 'inactive' end, greatest(v_amount, 1), 'PHP',
    v_cursor, 'LEDGER', v_ref, now()
  )
  on conflict (user_id) do update set
    plan_id = excluded.plan_id,
    status = excluded.status,
    amount_php = excluded.amount_php,
    currency = 'PHP',
    current_period_end = excluded.current_period_end,
    last_checkout_session_id = excluded.last_checkout_session_id,
    last_payment_id = excluded.last_payment_id,
    updated_at = now();
  return v_cursor;
end;
$$;

-- A member sends a GCash reference number. The amount comes from the server's price list, never
-- the browser. GCash only; the reference is the 13-digit Ref. No. from the GCash receipt.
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
     or p_amount is null or p_amount <= 0 or p_method is distinct from 'gcash'
     or v_reference !~ '^[0-9]{13}$' then
    return 'invalid';
  end if;
  if (select count(*) from public.manual_payments where user_id = p_user_id and status = 'pending') >= 3 then
    return 'too_many';
  end if;
  -- A hard daily limit kept by the database itself (the website's own limits are best effort).
  if (select count(*) from public.manual_payments where user_id = p_user_id and created_at > now() - interval '1 day') >= 10 then
    return 'too_many_today';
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

-- The owner approves or rejects one waiting submission. Approval adds one grant (30 or 365 days)
-- and recalculates the member's access. An admin cannot approve a payment from their own account.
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
  if v_row.user_id = p_admin_id then
    return 'own_payment';
  end if;
  v_days := case v_row.plan_id when 'pro-annual' then 365 else 30 end;
  perform pg_advisory_xact_lock(hashtext('interviewmate-membership-' || v_row.user_id::text));
  perform public.interviewmate_adopt_untracked_days(v_row.user_id);
  update public.manual_payments
    set status = 'approved', review_note = v_note, reviewed_at = now(), updated_at = now()
    where id = p_id;
  insert into public.membership_grants(user_id, source, manual_payment_id, plan_id, amount_php, days_bought, approved_by)
  values (v_row.user_id, 'gcash_qr', v_row.id, v_row.plan_id, v_row.amount_php, v_days, p_admin_id)
  on conflict (manual_payment_id) do nothing;
  perform public.interviewmate_recompute_membership(v_row.user_id);
  update public.membership_grants
    set first_starts_at = starts_at, first_ends_at = ends_at
    where manual_payment_id = p_id and first_starts_at is null;
  return 'approved';
end;
$$;

-- The owner records a refund they have already sent back from their own GCash. A full refund
-- (all of the money) removes all of that payment's days. A partial refund removes only the number
-- of days the owner enters (0 keeps the member's access as it is). Other payments are never
-- touched. p_request_id is created by the owner's screen; the same id is recorded only once.
create or replace function public.interviewmate_refund_manual_payment(
  p_admin_id uuid,
  p_request_id uuid,
  p_payment_id uuid,
  p_refund_php integer,
  p_remove_days integer default 0,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pay public.manual_payments%rowtype;
  v_grant public.membership_grants%rowtype;
  v_left_php integer;
  v_left_days integer;
  v_full boolean;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 200), '');
begin
  if not public.interviewmate_is_site_admin(p_admin_id) then
    return 'forbidden';
  end if;
  if p_request_id is null or p_payment_id is null or p_refund_php is null or p_refund_php <= 0
     or p_remove_days is null or p_remove_days < 0 then
    return 'invalid';
  end if;
  if exists (select 1 from public.membership_refunds where id = p_request_id) then
    return 'already_recorded';
  end if;
  select * into v_pay from public.manual_payments where id = p_payment_id for update;
  if not found then
    return 'not_found';
  end if;
  if v_pay.status = 'refunded' then
    return 'already_refunded';
  end if;
  if v_pay.status <> 'approved' then
    return 'not_approved';
  end if;
  select * into v_grant from public.membership_grants where manual_payment_id = p_payment_id for update;
  if not found then
    -- Approved before v3.14: its days are part of the member's 'legacy' grant (docs/QR-PAYMENTS.md).
    return 'no_grant';
  end if;
  if v_grant.user_id is not null then
    perform pg_advisory_xact_lock(hashtext('interviewmate-membership-' || v_grant.user_id::text));
    perform public.interviewmate_adopt_untracked_days(v_grant.user_id);
  end if;
  v_left_php := v_grant.amount_php - v_grant.refunded_php;
  v_left_days := v_grant.days_bought - v_grant.days_removed;
  if p_refund_php > v_left_php then
    return 'too_much';
  end if;
  v_full := p_refund_php = v_left_php;
  if not v_full and p_remove_days > v_left_days then
    return 'too_many_days';
  end if;

  insert into public.membership_refunds(id, grant_id, manual_payment_id, refund_php, days_removed, kind, note, recorded_by)
  values (p_request_id, v_grant.id, p_payment_id, p_refund_php,
          case when v_full then v_left_days else p_remove_days end,
          case when v_full then 'full' else 'partial' end, v_note, p_admin_id);
  update public.membership_grants
    set refunded_php = refunded_php + p_refund_php,
        days_removed = case when v_full then days_bought else days_removed + p_remove_days end,
        status = case when v_full then 'refunded' else 'active' end,
        updated_at = now()
    where id = v_grant.id;
  update public.manual_payments
    set refunded_php = refunded_php + p_refund_php,
        status = case when v_full then 'refunded' else status end,
        review_note = coalesce(v_note, review_note),
        updated_at = now()
    where id = p_payment_id;
  if v_grant.user_id is not null then
    perform public.interviewmate_recompute_membership(v_grant.user_id);
  end if;
  return case when v_full then 'refunded' else 'partially_refunded' end;
end;
$$;

-- The owner's review list, with each member's sign-in email so the owner knows who paid, and the
-- access each approved payment gave. p_search matches part of a reference number or an email.
drop function if exists public.interviewmate_list_manual_payments(uuid, text, integer);
create or replace function public.interviewmate_list_manual_payments(
  p_admin_id uuid,
  p_status text default 'pending',
  p_limit integer default 50,
  p_search text default null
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
  member_email text,
  refunded_php integer,
  days_bought integer,
  days_removed integer,
  access_starts_at timestamptz,
  access_ends_at timestamptz,
  own_payment boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.created_at, m.plan_id, m.amount_php, m.method, m.reference_code, m.status,
         m.review_note, m.reviewed_at, u.email::text, m.refunded_php,
         g.days_bought, g.days_removed, g.starts_at, g.ends_at,
         (m.user_id is not null and m.user_id = p_admin_id)
  from public.manual_payments m
  left join auth.users u on u.id = m.user_id
  left join public.membership_grants g on g.manual_payment_id = m.id
  where public.interviewmate_is_site_admin(p_admin_id)
    and (p_status = 'all' or m.status = p_status)
    and (
      nullif(btrim(coalesce(p_search, '')), '') is null
      or strpos(m.reference_code, upper(regexp_replace(p_search, '[[:space:]-]', '', 'g'))) > 0
      or strpos(lower(coalesce(u.email::text, '')), lower(btrim(p_search))) > 0
    )
  order by m.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

revoke all on function public.interviewmate_is_site_admin(uuid) from public, anon, authenticated;
revoke all on function public.interviewmate_recompute_membership(uuid) from public, anon, authenticated;
revoke all on function public.interviewmate_adopt_untracked_days(uuid) from public, anon, authenticated;
revoke all on function public.interviewmate_submit_manual_payment(uuid, text, integer, text, text) from public, anon, authenticated;
revoke all on function public.interviewmate_review_manual_payment(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.interviewmate_refund_manual_payment(uuid, uuid, uuid, integer, integer, text) from public, anon, authenticated;
revoke all on function public.interviewmate_list_manual_payments(uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.interviewmate_is_site_admin(uuid) to service_role;
grant execute on function public.interviewmate_recompute_membership(uuid) to service_role;
grant execute on function public.interviewmate_adopt_untracked_days(uuid) to service_role;
grant execute on function public.interviewmate_submit_manual_payment(uuid, text, integer, text, text) to service_role;
grant execute on function public.interviewmate_review_manual_payment(uuid, uuid, text, text) to service_role;
grant execute on function public.interviewmate_refund_manual_payment(uuid, uuid, uuid, integer, integer, text) to service_role;
grant execute on function public.interviewmate_list_manual_payments(uuid, text, integer, text) to service_role;
