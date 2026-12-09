# Security check, v3.10 (focused review)

Scope: payments, Pro access, premium Academy content, secrets in the public site.
Method: read the source and checked the built site files. No live payment or live database was touched.

## Result: no confirmed problems in this scope

| Rule | Where it is enforced | Status |
|---|---|---|
| Pro starts only from a verified PayMongo event, never from the success page | `netlify/functions/paymongo-webhook.mts`; the success URL only shows "waiting" and polls status | OK |
| Signature checked over the exact raw body, with a 5-minute time limit and constant-time compare | `netlify/lib/paymongo.ts` `verifyPaymongoSignature` | OK |
| Live/test mode must match the secret key | `interpretPaymongoWebhook` (mode mismatch is rejected) | OK |
| Amount, currency (PHP) and plan must match the server price list | `interpretPaymongoWebhook` and `create-checkout.mts` (price set on the server) | OK |
| A repeated event cannot add Pro twice | SQL `interviewmate_record_payment`: unique event ID and payment ID | OK |
| Nobody can call the payment database functions with the public key | SQL: `revoke all ... from public, anon, authenticated`; only `service_role` may run them | OK (in the SQL files) |
| Premium features are checked on the server, not just hidden in the page | `requireActivePro` checks the login token and an active, unexpired Pro row; used by `academy-content`, `generate`, `copilot-suggest` | OK |
| Premium lesson text is not in public JavaScript | Built files contain only the free preview (3 of 18 lessons per track plus titles); every matching string comes from `src/academy/free-preview-data.json` | OK |
| No secrets in public JavaScript | Built files searched for live/test keys, webhook secrets, service-role keys and API keys; only a setting name appears in a help message | OK |
| No automatic renewal is promised | Plans page says renewal is manual | OK |

## Still needs a real test (cannot be done from here)
- PayMongo **sandbox** checkout and webhook from end to end on the deployed Netlify site.
- Confirm the SQL with these `revoke` lines was actually run in the live Supabase project.
- Confirm Netlify has the server-only variables set (`PAYMONGO_SECRET_KEY`, `PAYMONGO_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) and that none use a `VITE_` name.
