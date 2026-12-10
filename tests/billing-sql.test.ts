// Runs the real supabase/schema.sql on an in-process Postgres (PGlite) with a small stand-in
// for Supabase's auth schema, then checks the billing, profile and practice-history rules.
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

async function recordPayment(eventId: string, paymentId: string, session: string, user = USER_A, plan = "pro-monthly", days = 30, amount = 39900) {
  const result = await db.query<{ ok: boolean }>(
    "select public.interviewmate_record_payment($1, $2, $3, $4, $5, $6, $7, $8, $9) as ok",
    [eventId, user, plan, session, paymentId, `pi_${session}`, "qrph", amount, days],
  );
  return result.rows[0].ok;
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

  it("the unused first payment function is gone", async () => {
    const rows = (await db.query<{ n: number }>("select count(*)::int as n from pg_proc where proname = 'process_interviewmate_payment'")).rows;
    expect(rows[0].n).toBe(0);
  });

  it("activates Pro once for a paid checkout", async () => {
    expect(await recordPayment("evt_1", "pay_1", "cs_1")).toBe(true);
    const sub = (await db.query<{ status: string; plan_id: string }>("select status, plan_id from public.subscriptions where user_id = $1", [USER_A])).rows[0];
    expect(sub).toEqual({ status: "active", plan_id: "pro-monthly" });
    const days = (await periodEnd() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThan(30.1);
  });

  it("ignores a duplicate event and the same payment under a new event ID", async () => {
    const before = await periodEnd();
    expect(await recordPayment("evt_1", "pay_1", "cs_1")).toBe(false);
    expect(await recordPayment("evt_1_replayed", "pay_1", "cs_1")).toBe(false);
    expect(await periodEnd()).toBe(before);
  });

  it("extends from the current end date when a member renews early", async () => {
    const before = await periodEnd();
    expect(await recordPayment("evt_2", "pay_2", "cs_2")).toBe(true);
    const added = (await periodEnd() - before) / 86_400_000;
    expect(added).toBeGreaterThan(29.9);
    expect(added).toBeLessThan(30.1);
  });

  it("rejects a plan whose period was tampered with", async () => {
    await expect(recordPayment("evt_bad", "pay_bad", "cs_bad", USER_A, "pro-monthly", 365)).rejects.toThrow(/do not match/);
  });

  it("records a failed attempt without granting anything", async () => {
    await db.query("insert into public.payment_attempts(user_id, request_id, reference_number, checkout_session_id, payment_intent_id, plan_id, amount_php) values ($1, gen_random_uuid(), 'IM-B00000000001', 'cs_b', 'pi_b', 'pro-annual', 3990)", [USER_B]);
    const ok = (await db.query<{ ok: boolean }>("select public.interviewmate_record_failed_payment('evt_f1', 'pi_b', 'pay_f1', 'Insufficient balance') as ok")).rows[0].ok;
    expect(ok).toBe(true);
    const attempt = (await db.query<{ status: string; failure_message: string }>("select status, failure_message from public.payment_attempts where reference_number = 'IM-B00000000001'")).rows[0];
    expect(attempt).toEqual({ status: "failed", failure_message: "Insufficient balance" });
    expect(await periodEnd(USER_B)).toBe(0);
    const again = (await db.query<{ ok: boolean }>("select public.interviewmate_record_failed_payment('evt_f1', 'pi_b', 'pay_f1', 'x') as ok")).rows[0].ok;
    expect(again).toBe(false);
  });

  it("a retry that succeeds after a failure turns the same attempt into paid", async () => {
    expect(await recordPayment("evt_b_paid", "pay_b2", "cs_b", USER_B, "pro-annual", 365, 399000)).toBe(true);
    const attempt = (await db.query<{ status: string; failure_message: string | null }>("select status, failure_message from public.payment_attempts where checkout_session_id = 'cs_b'")).rows[0];
    expect(attempt).toEqual({ status: "paid", failure_message: null });
  });

  it("a partial refund keeps access; a full refund of the latest payment ends it", async () => {
    await db.query("select public.process_interviewmate_refund('evt_r1', 'pay_2', 10000)");
    expect((await db.query<{ status: string }>("select status from public.subscriptions where user_id = $1", [USER_A])).rows[0].status).toBe("active");
    expect((await db.query<{ status: string }>("select status from public.payment_attempts where payment_id = 'pay_2'")).rows[0].status).toBe("partially_refunded");
    await db.query("select public.process_interviewmate_refund('evt_r2', 'pay_2', 39900)");
    const sub = (await db.query<{ status: string }>("select status from public.subscriptions where user_id = $1", [USER_A])).rows[0];
    expect(sub.status).toBe("cancelled");
    expect(await periodEnd()).toBeLessThanOrEqual(Date.now() + 1000);
  });

  it("row-level security shows members only their own payments and blocks browser writes", async () => {
    const mine = await asUser<{ payment_id: string }>(USER_B, "select payment_id from public.payment_attempts");
    expect(mine.map((row) => row.payment_id)).toEqual(["pay_b2"]);
    const subs = await asUser<{ user_id: string }>(USER_B, "select user_id from public.subscriptions");
    expect(subs.map((row) => row.user_id)).toEqual([USER_B]);
    await expect(asUser(USER_B, "update public.subscriptions set current_period_end = now() + interval '10 years'")).rejects.toThrow(/permission denied/);
    // Learning progress and referrals are written by the server only, so browsers have no write rights at all.
    await expect(asUser(USER_B, `insert into public.learner_progress(user_id) values ('${USER_B}')`)).rejects.toThrow(/permission denied/);
    await expect(asUser(USER_B, `update public.referrals set referral_code = 'HACKED'`)).rejects.toThrow(/permission denied/);
    await expect(asUser(USER_B, "delete from public.referrals")).rejects.toThrow(/permission denied/);
    await expect(asUser(USER_B, `insert into public.payment_attempts(user_id, request_id, reference_number, plan_id, amount_php) values ('${USER_B}', gen_random_uuid(), 'IM-HACK', 'pro-monthly', 1)`)).rejects.toThrow(/permission denied/);
  });

  it("no browser role can empty a table with TRUNCATE (row-level security does not cover it)", async () => {
    for (const table of ["profiles", "referrals", "subscriptions", "billing_events", "learner_progress", "payment_attempts", "interview_sessions"]) {
      await expect(asUser(USER_B, `truncate public.${table} cascade`)).rejects.toThrow(/permission denied/);
    }
    const rows = await db.query<{ n: number }>("select count(*)::int as n from public.profiles");
    expect(rows.rows[0].n).toBeGreaterThan(0);
  });

  it("browsers cannot call the payment functions", async () => {
    await expect(asUser(USER_B, `select public.interviewmate_record_payment('evt_x', '${USER_B}', 'pro-monthly', 'cs_x', 'pay_x', 'pi_x', 'qrph', 39900, 30)`)).rejects.toThrow(/permission denied/);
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
    const kept = (await db.query<{ user_id: string | null }>("select user_id from public.payment_attempts where payment_id = 'pay_b2'")).rows[0];
    expect(kept.user_id).toBeNull();
  });
});
