# ConstLabour Super Admin Dashboard

Independent, production-ready web administration console for the ConstLabour platform.

## Architecture & Security Model

- **Zero Runtime Coupling**: Built with React 19, TypeScript, Vite, Tailwind CSS, and Recharts. No dependency on Expo or React Native mobile code.
- **No Exposed Secrets**: The frontend uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. `SUPABASE_SERVICE_ROLE_KEY` never leaves the server-side Supabase Edge Function (`admin-api`).
- **Server-Verified RBAC**: Every `/admin-api/*` request verifies the caller's Supabase Auth JWT and checks `public.admin_users` (`role = 'super_admin'` and `is_active = true`).
- **Isolated Database Extensions**: Uses `public.admin_users`, immutable `public.admin_audit_logs`, and service-role-only PostgreSQL aggregation RPCs (`002_admin_tables.sql`) without modifying or weakening existing mobile application RLS policies.

---

## 1. Required Supabase Setup (One-Time)

### A. Run the Database Migration
Open **Supabase Dashboard -> SQL Editor** and execute the entire contents of:
- `supabase/002_admin_tables.sql`

This creates:
- `public.admin_users`
- `public.admin_audit_logs` (with an append-only immutability trigger blocking `UPDATE` and `DELETE`)
- Service-role-only aggregation RPCs (`admin_get_overview_stats`, `admin_get_analytics_timeseries`, `admin_get_attendance_analytics`, `admin_get_payroll_analytics`, `admin_get_user_attendance_summary`, `admin_get_contractor_attendance_summary`, `admin_get_system_health`, `admin_invalidate_user_sessions`).

### B. Provision the Super Admin Account (`official@constlabour.com`)
1. Go to **Supabase Dashboard -> Authentication -> Users -> Add User -> Create new user**.
2. Enter email `official@constlabour.com`, choose a strong password (or invite via email), and ensure **Auto Confirm User** is enabled.
3. Link the user in `public.admin_users` via **SQL Editor**:
   ```sql
   INSERT INTO public.admin_users (id, email, role, is_active)
   SELECT id, lower(email), 'super_admin', true
   FROM auth.users
   WHERE lower(email) = 'official@constlabour.com'
   ON CONFLICT (id) DO UPDATE
   SET email = EXCLUDED.email, role = 'super_admin', is_active = true, updated_at = NOW();
   ```

### C. Deploy the `admin-api` Edge Function
The `admin-api` Edge Function is located at `supabase/functions/admin-api/index.ts`.
When deploying via Supabase CLI (if moving outside the mobile repo):
```bash
supabase functions deploy admin-api --no-verify-jwt
```
*(JWT validation and `super_admin` verification are enforced inside `admin-api` via `requireSuperAdmin` so CORS preflights work cleanly.)*

---

## 2. Environment Variables

Copy `.env.example` to `.env.local`:
```env
VITE_SUPABASE_URL=https://jkwrupxrjbrmuufxetlh.supabase.co
VITE_SUPABASE_ANON_KEY=<your_supabase_anon_key>
VITE_ADMIN_API_FUNCTION=admin-api
```

---

## 3. Local Development

```bash
cd admin-dashboard
npm install
npm run dev
```

Type-check and build:
```bash
npm run typecheck
npm run build
```

---

## 4. Production Deployment (Vercel / Netlify)

### Vercel
1. Create a new Vercel project pointing to the `admin-dashboard` repository/directory.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_API_FUNCTION=admin-api`).
5. Add SPA fallback rewrite (`vercel.json` or dashboard rule) so deep links like `/users/:id` serve `index.html`.

### Netlify
1. Build Command: `npm run build`
2. Publish Directory: `dist`
3. Add a `_redirects` rule: `/* /index.html 200`.
4. Add the same `VITE_*` environment variables.

---

## 5. Moving `admin-dashboard/` Outside the Mobile Repository

`admin-dashboard/` is completely self-contained:
- Has its own `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`, `.env.example`, and `supabase/` reference copies.
- Imports zero files from `../src` or the parent Expo project.
- Simply copy or move the `admin-dashboard/` folder to its own repository, run `npm install`, configure `.env.local` (or hosting env vars), and deploy.
