# Study Resources

A fast, mobile-first study-resources web application for engineering students to browse, preview, and download previous-year question papers and handwritten study notes, with a moderated submission pipeline for student contributions.

## Tech Stack

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS (with native dark mode support)
- **Backend & Database:** Supabase (PostgreSQL, Storage, Auth)
- **Deployment:** Vercel

---

## Getting Started

### 1. Prerequisites

- Node.js 18.17+ or 20+
- A free [Supabase](https://supabase.com) project
- (Optional) A [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) site key and secret key for CAPTCHA verification

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your actual project values:

```env
# Public Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Server-only service role key (Never prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Admin emails allowlist for /admin portal (comma-separated, case-insensitive)
ADMIN_EMAILS=admin@example.com

# Cloudflare Turnstile (optional in local dev)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your-turnstile-site-key
TURNSTILE_SECRET_KEY=your-turnstile-secret-key
```

### 3. Install Dependencies & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## Supabase Database & Storage Setup

Run the SQL migration files in `supabase/migrations/` in exact sequential order using the **Supabase SQL Editor**:

1. `supabase/migrations/202610260001_study_resources_schema.sql`
   - Creates `departments`, `years`, `subjects`, `files`, `submissions` tables.
   - Enforces the First Year vs Second Year structure check constraint.
   - Enables Row Level Security (RLS) on all tables.
   - Creates the `increment_file_download` stored procedure.
   - Creates the two private storage buckets: `public-files` and `submissions`.

2. `supabase/migrations/202610260002_seed_catalog.sql`
   - Seeds all 5 departments (Computer Engineering live, others Coming Soon).
   - Seeds academic years (SY, TY, Final Year).
   - Seeds all 20 First Year foundation subjects (Disaster Management is excluded).
   - Seeds Computer Engineering SY Semester 1 subjects.

3. (Optional) `supabase/migrations/202610260003_sample_data.sql`
   - Inserts safe fake question papers and notes for UI testing.
   - Easy to remove anytime: `DELETE FROM public.files WHERE title LIKE '[SAMPLE FAKE DATA]%';`

### Confirm Storage Buckets

In the Supabase Dashboard -> **Storage**:
- Verify `public-files` is **Private** (Max 20 MB).
- Verify `submissions` is **Private** (Max 20 MB).

---

## Admin Portal Access

1. In Supabase Dashboard -> **Authentication** -> **Users**, click **Add User** -> **Create User**.
2. Enter your admin email and a secure password.
3. Add the exact email address to `ADMIN_EMAILS` in `.env.local` (and in Vercel Environment Variables).
4. Navigate to `/admin/login` on the site and sign in.

---

## Deployment to Vercel

1. Push your repository to a **Private** GitHub repository.
2. Import the project into Vercel.
3. Framework Preset: **Next.js** (detected automatically).
4. Add all environment variables in the Vercel Project Settings **before** the initial deployment:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_EMAILS`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - `TURNSTILE_SECRET_KEY`
5. Click **Deploy**.
