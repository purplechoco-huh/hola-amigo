# Study Resources

Previous-year question papers and study notes for engineering students, in one place.

**Live site:** [hola-amigo-neon.vercel.app](https://hola-amigo-neon.vercel.app/)

## Overview

Study Resources is an open, structured library of unit test and semester exam papers, handwritten notes and revision material. Students can preview and download everything for free, without creating an account.

## Features

- **Organised curriculum:** browse by year, branch, semester and subject
- **Unified First Year catalog:** 20 foundation subjects shared across engineering branches
- **Search:** find resources by subject name, abbreviation or paper title
- **Preview and download:** no sign-in required
- **Community submissions:** every upload is moderated before it is published
- **Admin portal:** access restricted to approved accounts
- **Mobile-first design:** responsive, with dark mode support

## How Submissions Work

1. A student [submits a paper or notes](https://hola-amigo-neon.vercel.app/submit).
2. The file enters a moderation queue.
3. It is checked for syllabus relevance, format and clarity.
4. Approved files become publicly available.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 14 (App Router), TypeScript |
| Styling | Tailwind CSS |
| Database, storage and auth | Supabase |
| Bot protection | Cloudflare Turnstile |
| Hosting | Vercel |

## Development

Requires Node.js 18.17+ or 20+ and a Supabase project.

1. Configure the environment variables listed in `.env.example`.
2. Run the schema and catalog migrations in `supabase/migrations/` in filename order.
3. Install and start the app:

```bash
npm install
npm run dev
```

## Contributing

The easiest way to help is to [share a resource](https://hola-amigo-neon.vercel.app/submit) that helped you through an exam.
