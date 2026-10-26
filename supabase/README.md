# Study Resources Supabase setup

## Apply the database migrations

Run the SQL files in `supabase/migrations/` in filename order using the Supabase SQL Editor or Supabase CLI:

1. `202610260001_study_resources.sql`
2. `202610260002_seed_catalog.sql`

The migrations create the catalog, terms, resource and submission tables, the private `study-files` bucket, download/review functions, and Row Level Security policies. The initial subject list is also kept in `data/subjects.json`. Disaster Management is intentionally excluded.

The migrations only create tables, policies, bucket settings, and seed rows. They do not delete existing Supabase data.

## Admin sign-in

1. Create the admin account in Supabase Authentication. Public sign-up is not part of the site.
2. Configure the same admin email in the server-only `ADMIN_EMAILS` environment variable. Multiple addresses can be comma-separated.
3. To use the direct Supabase admin RLS policies, add the account to `public.admin_users` in the SQL Editor:

```sql
insert into public.admin_users (email)
values ('your-admin@example.com')
on conflict (email) do update set active = true;
```

The website routes privileged operations through the API, which verifies the Supabase access token and checks `ADMIN_EMAILS` before using the server-only service-role key. Never put that key in a `VITE_` variable.

## Environment variables

Configure these in the server environment:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` — secret; server only
- `ADMIN_EMAILS` — server only

Configure these at frontend build time:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` — safe to expose in browser code

For Vercel, add the server variables as encrypted Environment Variables and the `VITE_` variables for the required build environments. The repository includes a Vite build and an Express serverless catch-all under `api/`; the Supabase migrations and Auth user still need to be configured in the Supabase project.
