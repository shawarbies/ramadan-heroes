# Ramadan Heroes — Phase 1 starter

Parent-managed family accounts with multiple child profiles.

## Includes
- Parent email/password signup and login with Supabase Auth.
- Family space creation.
- Multiple child profiles with avatar and optional birth year.
- Six-digit child PINs stored as salted bcrypt hashes in PostgreSQL `pgcrypto`.
- Row Level Security so parents only access their own family and children.
- Responsive parent setup dashboard.

## Setup
1. Create a Supabase project.
2. Run `supabase/migrations/0001_phase1_family_accounts.sql` in Supabase SQL Editor.
3. Copy `.env.example` to `.env.local`; fill the Supabase project URL and anon/publishable key.
4. In Supabase Auth URL Configuration, set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` as a Redirect URL.
5. Install Node.js 20.9+ then run `npm install` and `npm run dev`.
6. Open `http://localhost:3000`.

## Security boundaries
- Never put a Supabase service-role key in `NEXT_PUBLIC_*` or commit secrets.
- PIN hashes are not selectable by the app.
- Child PIN sign-in is intentionally not enabled in Phase 1. Phase 2 must add server-side verification, rate limiting/lockouts, and short-lived child sessions. Do not expose a public RPC that verifies a six-digit PIN without abuse protection.
- Before public launch, add password reset, email verification, audit logging, privacy/parental consent notices, and production rate limits.

## Not in Phase 1
Child activity logs, points, rewards, Ramadan calendar content, and parent approval workflow are planned for later phases.
