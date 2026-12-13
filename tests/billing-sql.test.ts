// Runs the real supabase/schema.sql on an in-process Postgres (PGlite) with a small stand-in
// for Supabase's auth schema, then checks the membership, GCash payment, refund, profile and
// practice-history rules.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";

const schemaSql = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8")
  .replace(/create extension if not exists pgcrypto;/i, "");

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";

let db: PGlite;

async function asUser<T>(userId: string, sql: string): Promise<T[]> {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${userId}', false);`);
  try {
    return (await db.query<T>(sql)).rows;
  } finally {
    await db.exec("reset role;");
  }
}

async function periodEnd(user = USER_A): Promise<number> {
  const rows = (await db.query<{ end: string }>("select current_period_end::text as end from public.subscriptions where user_id = $1", [user])).rows;
  return rows.length ? Date.parse(rows[0].end) : 0;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    -- Supabase's own defaults: every new table and function in public is open to these roles,
    -- so the SQL files themselves must take write access away again.
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  `);
  await db.exec(schemaSql);
  await db.exec(schemaSql); // the owner may run the file more than once
  await db.exec(`insert into auth.users(id, email, raw_user_meta_data) values ('${USER_A}', 'a@example.test', '{"full_name":"  Ana Cruz  "}'), ('${USER_B}', 'b@example.test', '{}');`);
}, 60_000);

describe("billing SQL on a real Postgres", () => {
  it("creates a profile, referral code and name through the signup trigger", async () => {
    const rows = (await db.query<{ referral_code: string; full_name: string | null }>("select referral_code, full_name from public.profiles where id = $1", [USER_A])).rows;
    expect(rows[0]).toEqual({ referral_code: "1111111111", full_name: "Ana Cruz" });
    const noName = (await db.query<{ full_name: string | null }>("select full_name from public.profiles where id = $1", [USER_B])).rows;
    expect(noName[0].full_name).toBeNull();
  });

  it("keeps the profile name in step when the member changes it", async () => {
    await db.query(`update auth.users set raw_user_meta_data = '{"full_name":"Ana Reyes"}' where id = $1`, [USER_A]);
    const rows = (await db.query<{ full_name: string }>("select full_name from public.profiles where id = $1", [USER_A])).rows;
    expect(rows[0].full_name).toBe("Ana Reyes");
  });

  it("members can read their own profile only and cannot edit it from the browser", async () => {
    const mine = await asUser<{ id: string }>(USER_B, "select id from public.profiles");
    expect(mine.map((row) => row.id)).toEqual([USER_B]);
    await expect(asUser(USER_B, "update public.profiles set referral_code = 'HACKED' where id = auth.uid()")).rejects.toThrow(/permission denied/);
  });

  it("practice history: a member can save, read and delete only their own rows", async () => {
    const row = (client: string, user = "auth.uid()") => `insert into public.interview_sessions(user_id, client_id, role, question_type, difficulty, question, overall_score, scores, top_tip, source)
      values (${user}, '${client}', 'General VA', 'behavioral', 'beginner', 'Tell me about a time you handled a busy week.', 72, '{"structure":7}', 'Add the result.', 'ai') returning user_id`;
    const saved = await asUser<{ user_id: string }>(USER_A, row("abcdefgh01"));
    expect(saved[0].user_id).toBe(USER_A);
    // The same device id twice is refused (no duplicate history rows).
    await expect(asUser(USER_A, row("abcdefgh01"))).rejects.toThrow(/duplicate|unique/);
    // Writing a row for someone else is blocked by row-level security.
    await expect(asUser(USER_A, row("abcdefgh02", `'${USER_B}'`))).rejects.toThrow(/row-level security/);
    // Other members see nothing.
    expect(await asUser(USER_B, "select id from public.interview_sessions")).toEqual([]);
    // Scores cannot be edited after they are saved.
    await expect(asUser(USER_A, "update public.interview_sessions set overall_score = 100")).rejects.toThrow(/permission denied/);
    // Signed-out visitors cannot read anything.
    await db.exec("set role anon;");
    try {
      await expect(db.query("select id from public.interview_sessions")).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec("reset role;");
    }
    const removed = await asUser<{ id: string }>(USER_A, "delete from public.interview_sessions where client_id = 'abcdefgh01' returning id");
    expect(removed).toHaveLength(1);
  });

  it("practice history refuses bad values and stops at 1000 rows per member", async () => {
    await expect(asUser(USER_A, `insert into public.interview_sessions(client_id, role, question_type, difficulty, question, source)
      values ('abcdefgh09', 'VA', 'gossip', 'beginner', 'A real question here', 'ai')`)).rejects.toThrow(/check constraint/);
    await db.query(`insert into public.interview_sessions(user_id, client_id, role, question_type, difficulty, question, source)
      select $1, 'bulk' || lpad(g::text, 6, '0'), 'VA', 'hr', 'beginner', 'Why do you want this job?', 'quick-check' from generate_series(1, 1000) g`, [USER_A]);
    await expect(asUser(USER_A, `insert into public.interview_sessions(client_id, role, question_type, difficulty, question, source)
      values ('abcdefgh10', 'VA', 'hr', 'beginner', 'One more question?', 'ai')`)).rejects.toThrow(/history is full/);
    await db.query("delete from public.interview_sessions where user_id = $1", [USER_A]);
  });


  it("PayMongo's database functions are gone, but earlier PayMongo payments stay readable by their owner only", async () => {
    const left = (await db.query<{ proname: string }>(`select proname from pg_proc where proname in
      ('process_interviewmate_payment', 'interviewmate_record_payment', 'interviewmate_record_failed_payment', 'process_interviewmate_refund')`)).rows;
    expect(left).toEqual([]);
    await db.query("insert into public.payment_attempts(user_id, request_id, reference_number, payment_id, plan_id, amount_php, status) values ($1, gen_random_uuid(), 'IM-A00000000001', 'pay_old_a', 'pro-monthly', 399, 'paid')", [USER_A]);
    await db.query("insert into public.payment_attempts(user_id, request_id, reference_number, payment_id, plan_id, amount_php, status) values ($1, gen_random_uuid(), 'IM-B00000000001', 'pay_old_b', 'pro-annual', 3990, 'paid')", [USER_B]);
    const mine = await asUser<{ payment_id: string }>(USER_B, "select payment_id from public.payment_attempts");
    expect(mine.map((row) => row.payment_id)).toEqual(["pay_old_b"]);
    await expect(asUser(USER_B, `insert into public.payment_attempts(user_id, request_id, reference_number, plan_id, amount_php) values ('${USER_B}', gen_random_uuid(), 'IM-HACK', 'pro-monthly', 1)`)).rejects.toThrow(/permission denied/);
  });

  it("members read only their own membership and can never change it from the browser", async () => {
    await db.query("insert into public.subscriptions(user_id, plan_id, status, amount_php, current_period_end, last_checkout_session_id, last_payment_id) values ($1, 'pro-monthly', 'active', 399, now() + interval '5 days', 'x', 'y')", [USER_B]);
    const subs = await asUser<{ user_id: string }>(USER_B, "select user_id from public.subscriptions");
    expect(subs.map((row) => row.user_id)).toEqual([USER_B]);
    expect(await asUser(USER_A, "select user_id from public.subscriptions")).toEqual([]);
    await expect(asUser(USER_B, "update public.subscriptions set current_period_end = now() + interval '10 years'")).rejects.toThrow(/permission denied/);
    await expect(asUser(USER_B, `insert into public.learner_progress(user_id) values ('${USER_B}')`)).rejects.toThrow(/permission denied/);
    await expect(asUser(USER_B, `update public.referrals set referral_code = 'HACKED'`)).rejects.toThrow(/permission denied/);
    await expect(asUser(USER_B, "delete from public.referrals")).rejects.toThrow(/permission denied/);
  });

  it("no browser role can empty a table with TRUNCATE (row-level security does not cover it)", async () => {
    for (const table of ["profiles", "referrals", "subscriptions", "billing_events", "learner_progress", "payment_attempts", "interview_sessions",
      "site_admins", "manual_payments", "membership_grants", "membership_refunds"]) {
      await expect(asUser(USER_B, `truncate public.${table} cascade`)).rejects.toThrow(/permission denied/);
    }
    const rows = await db.query<{ n: number }>("select count(*)::int as n from public.profiles");
    expect(rows.rows[0].n).toBeGreaterThan(0);
  });

  it("the AI quota counter stops at the limit, per key, and only the server can use it", async () => {
    const bumpAs = async (role: string, key: string, limit: number) => {
      await db.exec(`set role ${role};`);
      try {
        return (await db.query<{ ok: boolean }>("select public.interviewmate_bump_quota($1, $2) as ok", [key, limit])).rows[0].ok;
      } finally {
        await db.exec("reset role;");
      }
    };
    expect(await bumpAs("service_role", "2026-12-10/v/abc", 2)).toBe(true);
    expect(await bumpAs("service_role", "2026-12-10/v/abc", 2)).toBe(true);
    expect(await bumpAs("service_role", "2026-12-10/v/abc", 2)).toBe(false);
    expect(await bumpAs("service_role", "2026-12-10/v/other", 2)).toBe(true);
    expect(await bumpAs("service_role", "2026-12-10/site", 0)).toBe(false);
    const stored = await db.query<{ count: number }>("select count from public.ai_quota where key = '2026-12-10/v/abc'");
    expect(stored.rows[0].count).toBe(2);
    await expect(bumpAs("authenticated", "2026-12-10/v/hack", 1000)).rejects.toThrow(/permission denied/);
    await expect(bumpAs("anon", "2026-12-10/v/hack", 1000)).rejects.toThrow(/permission denied/);
    await expect(asUser(USER_A, "select key from public.ai_quota")).rejects.toThrow(/permission denied/);
  });

  it("deleting an account removes membership but keeps an unlinked payment record", async () => {
    await db.query("delete from auth.users where id = $1", [USER_B]);
    expect(await periodEnd(USER_B)).toBe(0);
    const kept = (await db.query<{ user_id: string | null }>("select user_id from public.payment_attempts where payment_id = 'pay_old_b'")).rows[0];
    expect(kept.user_id).toBeNull();
  });
});

describe("pay by GCash QR, the membership ledger and refunds", () => {
  const MEMBER = "33333333-3333-4333-8333-333333333333";
  const OTHER = "44444444-4444-4444-8444-444444444444";
  const OWNER = "55555555-5555-4555-8555-555555555555";
  const DAY = 86_400_000;
  let refSeed = 7000000000000;
  const nextRef = () => String(++refSeed);

  const submit = async (ref: string, user = MEMBER, plan = "pro-monthly", amount = plan === "pro-annual" ? 3990 : 399, method = "gcash") =>
    (await db.query<{ r: string }>("select public.interviewmate_submit_manual_payment($1, $2, $3, $4, $5) as r", [user, plan, amount, method, ref])).rows[0].r;
  const review = async (id: string, action: string, admin = OWNER, note: string | null = null) =>
    (await db.query<{ r: string }>("select public.interviewmate_review_manual_payment($1, $2, $3, $4) as r", [admin, id, action, note])).rows[0].r;
  const refund = async (id: string, php: number, removeDays = 0, admin = OWNER, requestId: string = randomUUID()) =>
    (await db.query<{ r: string }>("select public.interviewmate_refund_manual_payment($1, $2, $3, $4, $5, 'test') as r", [admin, requestId, id, php, removeDays])).rows[0].r;
  const idOf = async (ref: string) =>
    (await db.query<{ id: string }>("select id from public.manual_payments where reference_code = $1", [ref])).rows[0].id;
  const endText = async (user: string) =>
    (await db.query<{ end: string }>("select current_period_end::text as end from public.subscriptions where user_id = $1", [user])).rows[0]?.end ?? "";
  const statusOf = async (user: string) =>
    (await db.query<{ status: string }>("select status from public.subscriptions where user_id = $1", [user])).rows[0]?.status ?? "none";
  const daysLeft = async (user: string) => (await periodEnd(user) - Date.now()) / DAY;
  const grantOf = async (paymentId: string) =>
    (await db.query<{ status: string; days_bought: number; days_removed: number; refunded_php: number; starts: string | null; ends: string | null; first_starts: string | null; first_ends: string | null }>(
      "select status, days_bought, days_removed, refunded_php, starts_at::text as starts, ends_at::text as ends, first_starts_at::text as first_starts, first_ends_at::text as first_ends from public.membership_grants where manual_payment_id = $1",
      [paymentId])).rows[0];
  const newMember = async () => {
    const id = randomUUID();
    await db.query("insert into auth.users(id, email) values ($1, $2)", [id, `${id.slice(0, 8)}@example.test`]);
    return id;
  };
  /** Submits a fresh reference for `user` and approves it as the owner. Returns the payment id. */
  const approveNew = async (user: string, plan = "pro-monthly") => {
    const ref = nextRef();
    expect(await submit(ref, user, plan)).toBe("submitted");
    const id = await idOf(ref);
    expect(await review(id, "approve")).toBe("approved");
    return id;
  };

  beforeAll(async () => {
    await db.exec(`insert into auth.users(id, email) values ('${MEMBER}', 'member@example.test'), ('${OTHER}', 'other@example.test'), ('${OWNER}', 'owner@example.test');
      insert into public.site_admins(user_id) values ('${OWNER}');`);
  });

  it("browsers cannot write payments, read admin data or call any payment function", async () => {
    await expect(asUser(MEMBER, `insert into public.manual_payments(user_id, plan_id, amount_php, method, reference_code) values ('${MEMBER}', 'pro-monthly', 1, 'gcash', '1234567890123')`)).rejects.toThrow(/permission denied/);
    await expect(asUser(MEMBER, "select user_id from public.site_admins")).rejects.toThrow(/permission denied/);
    await expect(asUser(MEMBER, "select id from public.membership_grants")).rejects.toThrow(/permission denied/);
    await expect(asUser(MEMBER, "select id from public.membership_refunds")).rejects.toThrow(/permission denied/);
    await expect(asUser(MEMBER, `select public.interviewmate_submit_manual_payment('${MEMBER}', 'pro-monthly', 399, 'gcash', '1234567890123')`)).rejects.toThrow(/permission denied/);
    await expect(asUser(OWNER, `select public.interviewmate_review_manual_payment('${OWNER}', gen_random_uuid(), 'approve')`)).rejects.toThrow(/permission denied/);
    await expect(asUser(OWNER, `select public.interviewmate_refund_manual_payment('${OWNER}', gen_random_uuid(), gen_random_uuid(), 399, 0)`)).rejects.toThrow(/permission denied/);
    await expect(asUser(MEMBER, `select public.interviewmate_recompute_membership('${MEMBER}')`)).rejects.toThrow(/permission denied/);
    await expect(asUser(OWNER, `select * from public.interviewmate_list_manual_payments('${OWNER}')`)).rejects.toThrow(/permission denied/);
  });

  it("accepts only a 13-digit GCash reference, cleans spaces and dashes, and refuses everything else", async () => {
    expect(await submit("1234 567 890123")).toBe("submitted");
    expect(await idOf("1234567890123")).toBeTruthy();
    expect(await submit("1234-567-890123")).toBe("duplicate");
    expect(await submit("1234567890123", OTHER)).toBe("duplicate");
    expect(await submit("1111111111111", MEMBER, "pro-monthly", 399, "maya")).toBe("invalid");
    expect(await submit("1111111111111", MEMBER, "pro-monthly", 399, "bank")).toBe("invalid");
    expect(await submit("abc")).toBe("invalid");
    expect(await submit("123456789012")).toBe("invalid"); // 12 digits
    expect(await submit("12345678901234")).toBe("invalid"); // 14 digits
    expect(await submit("12345678901AB")).toBe("invalid");
    expect(await submit("Ref No. 1234567890123")).toBe("invalid");
    expect(await submit("1111111111111", MEMBER, "pro-lifetime")).toBe("invalid");
    expect(await submit("1111111111111", MEMBER, "pro-monthly", 0)).toBe("invalid");
    expect((await db.query<{ n: number }>("select count(*)::int as n from public.manual_payments where user_id = $1", [MEMBER])).rows[0].n).toBe(1);
  });

  it("allows at most three waiting submissions per member", async () => {
    expect(await submit("2222222222222")).toBe("submitted");
    expect(await submit("3333333333333")).toBe("submitted");
    expect(await submit("4444444444444")).toBe("too_many");
  });

  it("the database itself refuses more than ten submissions a day from one member", async () => {
    const busy = await newMember();
    for (let i = 0; i < 10; i += 1) {
      const ref = nextRef();
      expect(await submit(ref, busy)).toBe("submitted");
      expect(await review(await idOf(ref), "reject")).toBe("rejected");
    }
    expect(await submit(nextRef(), busy)).toBe("too_many_today");
  });

  it("members see only their own submissions", async () => {
    expect(await submit("9999999999999", OTHER)).toBe("submitted");
    const mine = await asUser<{ reference_code: string }>(MEMBER, "select reference_code from public.manual_payments order by reference_code");
    expect(mine.map((row) => row.reference_code)).toEqual(["1234567890123", "2222222222222", "3333333333333"]);
  });

  it("only a listed admin can review or list, and the owner can search by reference or email", async () => {
    const id = await idOf("2222222222222");
    expect(await review(id, "approve", MEMBER)).toBe("forbidden");
    expect((await db.query("select * from public.interviewmate_list_manual_payments($1)", [MEMBER])).rows).toEqual([]);
    const list = async (status: string, search: string | null) =>
      (await db.query<{ reference_code: string; member_email: string }>("select reference_code, member_email from public.interviewmate_list_manual_payments($1, $2, 50, $3)", [OWNER, status, search])).rows;
    expect((await list("pending", null)).map((row) => row.reference_code)).toEqual(expect.arrayContaining(["1234567890123", "2222222222222", "3333333333333", "9999999999999"]));
    expect((await list("all", "567 890")).map((row) => row.reference_code)).toEqual(["1234567890123"]);
    expect((await list("all", "OTHER@example")).map((row) => row.member_email)).toEqual(["other@example.test"]);
    expect(await list("all", "nothing-like-this")).toEqual([]);
    expect(await periodEnd(MEMBER)).toBe(0);
  });

  it("an admin cannot approve a payment sent from their own account", async () => {
    const ref = nextRef();
    expect(await submit(ref, OWNER)).toBe("submitted");
    const id = await idOf(ref);
    const row = (await db.query<{ own_payment: boolean }>("select own_payment from public.interviewmate_list_manual_payments($1, 'pending', 50, $2)", [OWNER, ref])).rows[0];
    expect(row.own_payment).toBe(true);
    expect(await review(id, "approve")).toBe("own_payment");
    expect(await periodEnd(OWNER)).toBe(0);
    expect(await review(id, "reject")).toBe("rejected");
  });

  it("approval turns on Pro once and records the days in the ledger; a second approval does nothing", async () => {
    const id = await idOf("2222222222222");
    expect(await review(id, "approve")).toBe("approved");
    expect(await statusOf(MEMBER)).toBe("active");
    expect(await daysLeft(MEMBER)).toBeGreaterThan(29.9);
    expect(await daysLeft(MEMBER)).toBeLessThan(30.1);
    const grant = await grantOf(id);
    expect(grant).toMatchObject({ status: "active", days_bought: 30, days_removed: 0, refunded_php: 0 });
    expect(grant.ends).toBe(await endText(MEMBER));
    expect(grant.first_ends).toBe(grant.ends);
    expect(await review(id, "approve")).toBe("already_approved");
    expect(await review(id, "reject")).toBe("already_approved");
    expect(await daysLeft(MEMBER)).toBeLessThan(30.1);
    expect((await db.query<{ n: number }>("select count(*)::int as n from public.membership_grants where manual_payment_id = $1", [id])).rows[0].n).toBe(1);
  });

  it("an early renewal adds the new days after the current end date", async () => {
    const first = await idOf("2222222222222");
    const second = await idOf("3333333333333");
    expect(await review(second, "approve")).toBe("approved");
    expect(await daysLeft(MEMBER)).toBeGreaterThan(59.9);
    expect(await daysLeft(MEMBER)).toBeLessThan(60.1);
    expect((await grantOf(second)).starts).toBe((await grantOf(first)).ends);
  });

  it("a yearly approval adds 365 days", async () => {
    const yearly = await newMember();
    await approveNew(yearly, "pro-annual");
    expect(await daysLeft(yearly)).toBeGreaterThan(364.9);
    expect(await daysLeft(yearly)).toBeLessThan(365.1);
  });

  it("a full refund of the newer payment keeps the earlier payment's days exactly", async () => {
    const member = await newMember();
    const older = await approveNew(member);
    const olderEnd = await endText(member);
    const newer = await approveNew(member);
    expect(await daysLeft(member)).toBeGreaterThan(59.9);
    expect(await refund(newer, 399)).toBe("refunded");
    expect(await endText(member)).toBe(olderEnd);
    expect(await statusOf(member)).toBe("active");
    expect(await grantOf(older)).toMatchObject({ status: "active", ends: olderEnd });
    const refunded = await grantOf(newer);
    expect(refunded).toMatchObject({ status: "refunded", days_removed: 30, refunded_php: 399, starts: null, ends: null });
    expect(refunded.first_ends).not.toBeNull(); // what it gave at approval stays on record
    const payment = (await db.query<{ status: string; refunded_php: number }>("select status, refunded_php from public.manual_payments where id = $1", [newer])).rows[0];
    expect(payment).toEqual({ status: "refunded", refunded_php: 399 });
  });

  it("a full refund of the older payment keeps all of the newer payment's days", async () => {
    const member = await newMember();
    const older = await approveNew(member);
    const newer = await approveNew(member);
    expect(await refund(older, 399)).toBe("refunded");
    const kept = await grantOf(newer);
    expect(kept.status).toBe("active");
    expect(Date.parse(kept.ends!) - Date.parse(kept.starts!)).toBe(30 * DAY);
    expect(await daysLeft(member)).toBeGreaterThan(29.9);
    expect(await daysLeft(member)).toBeLessThan(30.1);
  });

  it("partial refunds keep access unless days are removed, and can never exceed what was paid", async () => {
    const member = await newMember();
    const id = await approveNew(member);
    expect(await refund(id, 100)).toBe("partially_refunded");
    expect(await daysLeft(member)).toBeGreaterThan(29.9);
    expect(await refund(id, 100, 10)).toBe("partially_refunded");
    expect(await daysLeft(member)).toBeGreaterThan(19.9);
    expect(await daysLeft(member)).toBeLessThan(20.1);
    expect(await refund(id, 500)).toBe("too_much");
    expect(await refund(id, 50, 25)).toBe("too_many_days");
    expect(await grantOf(id)).toMatchObject({ status: "active", days_removed: 10, refunded_php: 200 });
    // Giving back the rest of the money is a full refund: the payment's remaining days end.
    expect(await refund(id, 199)).toBe("refunded");
    expect(await statusOf(member)).toBe("inactive");
    expect(await periodEnd(member)).toBeLessThanOrEqual(Date.now() + 1000);
    expect(await refund(id, 1)).toBe("already_refunded");
    const rows = (await db.query<{ kind: string; refund_php: number; days_removed: number }>("select kind, refund_php, days_removed from public.membership_refunds where manual_payment_id = $1 order by created_at", [id])).rows;
    expect(rows).toEqual([
      { kind: "partial", refund_php: 100, days_removed: 0 },
      { kind: "partial", refund_php: 100, days_removed: 10 },
      { kind: "full", refund_php: 199, days_removed: 20 },
    ]);
  });

  it("records the same refund request once, and refunds only approved payments, only by an admin", async () => {
    const member = await newMember();
    const id = await approveNew(member);
    const request = randomUUID();
    expect(await refund(id, 100, 0, OWNER, request)).toBe("partially_refunded");
    expect(await refund(id, 100, 0, OWNER, request)).toBe("already_recorded");
    expect((await grantOf(id)).refunded_php).toBe(100);
    expect(await refund(id, 100, 0, member)).toBe("forbidden");
    expect(await refund(id, 0)).toBe("invalid");
    expect(await refund(id, 10, -1)).toBe("invalid");
    expect(await refund(randomUUID(), 10)).toBe("not_found");
    const waiting = nextRef();
    expect(await submit(waiting, member)).toBe("submitted");
    expect(await refund(await idOf(waiting), 399)).toBe("not_approved");
    expect(await review(await idOf(waiting), "reject")).toBe("rejected");
    expect(await refund(await idOf(waiting), 399)).toBe("not_approved");
  });

  it("members who already had Pro keep the same end date when the ledger is added", async () => {
    const legacy = await newMember();
    await db.query("insert into public.subscriptions(user_id, plan_id, status, amount_php, current_period_end, last_checkout_session_id, last_payment_id) values ($1, 'pro-monthly', 'active', 399, now() + interval '20 days 5 hours', 'cs_old', 'pay_old')", [legacy]);
    const before = await endText(legacy);
    await db.exec(schemaSql); // the owner runs the v3.14 file on a database that already has members
    await db.exec(schemaSql);
    const grants = (await db.query<{ source: string; ends: string }>("select source, ends_at::text as ends from public.membership_grants where user_id = $1", [legacy])).rows;
    expect(grants).toEqual([{ source: "legacy", ends: before }]);
    expect(await endText(legacy)).toBe(before);
    // 20 days left + a 30-day payment = 50 days. Refunding that payment gives back exactly the 20.
    const id = await approveNew(legacy);
    expect(Date.parse(await endText(legacy)) - Date.parse(before)).toBe(30 * DAY);
    expect(await refund(id, 399)).toBe("refunded");
    expect(await endText(legacy)).toBe(before);
    expect(await statusOf(legacy)).toBe("active");
  });

  it("days the owner added by hand in SQL survive the next approval and refund", async () => {
    const member = await newMember();
    await approveNew(member);
    // The owner gives 10 extra days by editing the subscription directly, outside the ledger.
    await db.query("update public.subscriptions set current_period_end = current_period_end + interval '10 days' where user_id = $1", [member]);
    const handEnd = await endText(member);
    const id = await approveNew(member);
    expect(Date.parse(await endText(member)) - Date.parse(handEnd)).toBe(30 * DAY);
    expect(await refund(id, 399)).toBe("refunded");
    expect(await endText(member)).toBe(handEnd);
    expect(await statusOf(member)).toBe("active");
    // Running the schema again adds nothing more.
    const grants = async () => Number((await db.query<{ n: string }>("select count(*) as n from public.membership_grants where user_id = $1", [member])).rows[0].n);
    const before = await grants();
    await db.exec(schemaSql);
    expect(await grants()).toBe(before);
    expect(await endText(member)).toBe(handEnd);
  });

  it("Pro ends when the last paid day passes, and a later payment starts from its approval", async () => {
    const lapsed = await newMember();
    await db.query("insert into public.membership_grants(user_id, source, plan_id, amount_php, days_bought, granted_at) values ($1, 'legacy', 'pro-monthly', 399, 30, now() - interval '40 days')", [lapsed]);
    await db.query("select public.interviewmate_recompute_membership($1)", [lapsed]);
    expect(await statusOf(lapsed)).toBe("inactive");
    expect(await daysLeft(lapsed)).toBeLessThan(-9.9);
    await approveNew(lapsed);
    expect(await statusOf(lapsed)).toBe("active");
    expect(await daysLeft(lapsed)).toBeGreaterThan(29.9);
    expect(await daysLeft(lapsed)).toBeLessThan(30.1);
  });

  it("rejection keeps a short note and never touches membership", async () => {
    const id = await idOf("9999999999999");
    expect(await review(id, "maybe")).toBe("invalid");
    expect(await review(id, "reject", OWNER, `  ${"x".repeat(250)}  `)).toBe("rejected");
    const row = (await db.query<{ status: string; review_note: string }>("select status, review_note from public.manual_payments where id = $1", [id])).rows[0];
    expect(row.status).toBe("rejected");
    expect(row.review_note).toHaveLength(200);
    expect(await periodEnd(OTHER)).toBe(0);
    expect(await review(id, "approve")).toBe("already_rejected");
  });

  it("a payment whose member deleted their account can no longer be approved, and records stay without the link", async () => {
    const ref = nextRef();
    expect(await submit(ref, OTHER)).toBe("submitted");
    await db.exec(`delete from auth.users where id = '${OTHER}'`);
    const id = await idOf(ref);
    expect((await db.query<{ user_id: string | null }>("select user_id from public.manual_payments where id = $1", [id])).rows[0].user_id).toBeNull();
    expect(await review(id, "approve")).toBe("no_member");
    const approved = await idOf("2222222222222");
    await db.exec(`delete from auth.users where id = '${MEMBER}'`);
    expect(await statusOf(MEMBER)).toBe("none");
    expect((await db.query<{ user_id: string | null; status: string }>("select user_id, status from public.membership_grants where manual_payment_id = $1", [approved])).rows[0]).toEqual({ user_id: null, status: "active" });
  });
});
