# Study Resources

A fast, mobile-first web app where engineering students can browse, preview and download previous-year question papers and handwritten notes. Student contributions go through a moderated submission pipeline.

## Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Database Setup](#database-setup)
- [Admin Access](#admin-access)
- [Deployment](#deployment)

## Features

- **Browse, preview and download** question papers and handwritten notes
- **Student submissions** that are moderated before publishing
- **Admin portal** restricted to an email allowlist
- **Mobile-first** design with native dark mode
- **Private file storage** and Row Level Security on all tables
- **Optional CAPTCHA** with Cloudflare Turnstile

### Catalog coverage

| Area | Status |
| --- | --- |
| Departments | Computer Engineering is live; four others are coming soon |
| First Year | 20 foundation subjects |
| Second Year | Computer Engineering, Semester 1 subjects |
| Third and Final Year | Academic years seeded |

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 14 (App Router), TypeScript |
| Styling | Tailwind CSS |
| Backend | Supabase (PostgreSQL, Storage, Auth) |
| Hosting | Vercel |

## Getting Started

### Prerequisites

- Node.js 18.17+ or 20+
- A [Supabase](https://supabase.com) project (the free tier works)
- Optional: [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) keys

### Installation

```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install
cp .env.example .env.local
```

### Environment variables

Fill in `.env.local`:

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **Server only.** Never prefix with `NEXT_PUBLIC_` |
| `ADMIN_EMAILS` | Yes | Comma-separated admin emails (case-insensitive) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional in local dev | Turnstile site key |
| `TURNSTILE_SECRET_KEY` | Optional in local dev | Turnstile secret key |

> [!WARNING]
> Never commit `.env.local`. The service role key bypasses Row Level Security.

### Run locally

Complete the [database setup](#database-setup), then start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Database Setup

In the **Supabase SQL Editor**, run the files in `supabase/migrations/` **in this order**:

| # | File | What it does |
| --- | --- | --- |
| 1 | `202610260001_study_resources_schema.sql` | Creates the tables, First/Second Year structure constraint, RLS, download counter function and storage buckets |
| 2 | `202610260002_seed_catalog.sql` | Seeds departments, academic years and subjects (Disaster Management is excluded) |

### Verify storage buckets

Under **Storage** in the Supabase Dashboard, check both buckets:

| Bucket | Visibility | Max file size |
| --- | --- | --- |
| `public-files` | Private | 20 MB |
| `submissions` | Private | 20 MB |

## Admin Access

1. In Supabase, go to **Authentication → Users → Add User → Create User**.
2. Enter your admin email and a strong password.
3. Add that exact email to `ADMIN_EMAILS` (in `.env.local` and on Vercel).
4. Sign in at `/admin/login`.

## Deployment

1. Push the repository to GitHub (private recommended).
2. Import the project into Vercel. **Next.js** is detected automatically.
3. Add all the [environment variables](#environment-variables) **before** the first deployment.
4. Click **Deploy**.
