# Account and installable-app setup

This branch adds the first account-backed release slice:

- Guests can explore and work in the local demo.
- Email/password signup, confirmation, sign-in, password reset, and password change use Supabase Auth.
- An account can hold one private online board. The user chooses when to save it; local editing remains in browser storage.
- Row-level security restricts every board row to its owner. Deleting an account cascades to its online board; the server-only Supabase key is used only by the deletion endpoint.
- A web manifest and service worker make the editor installable and cache the app shell for offline startup. Offline work remains local until the user saves online.

## Required provider setup

1. Create a Supabase project in a US region suitable for the initial audience. For local testing, use a separate development project if practical.
2. In SQL Editor, apply [`supabase/migrations/202610020001_account_boards.sql`](supabase/migrations/202610020001_account_boards.sql). It creates one board row per account and enables restrictive RLS policies.
3. Enable email/password sign-up and require confirmation of the email address. Set the Site URL to `https://app.battlegroundbuilder.com` and allow these redirects:
   - `https://app.battlegroundbuilder.com/**`
   - `http://localhost:5173/**`
   - `http://127.0.0.1:5173/**`
4. Configure a custom SMTP sender before inviting the public. Supabase's default sender is best-effort and currently limited to two messages per hour. The Google-hosted support mailbox can be used only if its mail configuration supports authenticated SMTP. Enter SMTP secrets only in Supabase's dashboard, never in this repo or chat.
5. Set local `.env` values from `.env.example`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The publishable/anon key is intentionally present in browser code; RLS—not key secrecy—protects account data. Never use the service-role key for either variable.
6. In Render's service settings, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build inputs and `SUPABASE_SERVICE_ROLE_KEY` as a runtime secret. The service-role key must not be a Docker build argument or enter the browser bundle. Run the release build only after all three are set.
7. Test signup confirmation, sign-in, reset, a first cloud save, sign-in from a second browser profile, load/replace confirmation, deleting an account, and verifying that another account cannot read its board.
8. Keep the existing global access gate protected during setup. Only after the account flow passes staging should the owner deliberately set `ACCESS_MODE=public` for the intended service and verify anonymous demo access. Do not remove credentials while `ACCESS_MODE=protected`.

Before public signup, update the privacy and terms drafts to describe account email addresses, Supabase authentication and hosting, the online board copy, manual save/load behavior, and account/cloud-board deletion. Verify the provider retention language against the chosen Supabase plan. The current drafts predate these account features.

## Cost and durability decision

The Supabase Free plan is suitable for integration testing: current published allowances include 500 MB per project and 50,000 monthly active users. However, free projects can pause after one week of inactivity and do not include automatic database backups. The current Pro plan is listed at $25/month and includes automatic backups and no inactivity pause. That exceeds the previously stated under-$10 monthly target, so do not upgrade or add a paid service without reviewing the budget first. A cloud-saved board is a second copy online, but on the Free plan it is not a provider-backed-up guarantee. Users should keep downloading their own full backups until a durable backup plan is chosen.

Pricing checked 2026-10-02: [Supabase pricing](https://supabase.com/pricing). Auth setup: [password auth](https://supabase.com/docs/guides/auth/passwords), [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), and [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Not included in this first slice

- Payments, subscriptions, paid entitlements, or enforcement of simulation tiers.
- Automatic cloud syncing after every edit. The user explicitly saves the current board online; conflicts are avoided by asking before loading or replacing an existing account board.
- A marketing homepage/search landing page. The installable web app is the editor, not yet a complete public acquisition site.
- Production provider setup or a live deployment. These require owner-controlled provider credentials, SMTP setup, and a separate deployment decision.
