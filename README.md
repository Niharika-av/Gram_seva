# GramSeva – Digital Complaint Portal for Gram Panchayat

A full-stack public-service grievance redressal portal built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Supabase** (PostgreSQL, Auth, Storage, RLS, Realtime).

## Key Features
- **Citizen Portal**: Email/password registration & login, password reset, complaint submission with multi-image upload, interactive Leaflet map coordinate picker, live tracking (`GS-YYYY-NNNNN`), before/after resolution comparison, notifications, and 1–5 star feedback.
- **Panchayat Official & Admin Portal**: Role-based dashboards, KPI analytics, category & 6-month trend charts, complaint filtering, official assignment, workflow-enforced status transitions, resolution photo upload, citizen directory, secure role promotion, and CSV/PDF report exports.
- **Bilingual UI**: Instant English / Kannada (`ಕನ್ನಡ`) language switcher.
- **Database Security**: Row Level Security (RLS) on all tables, trigger-enforced reference IDs and status transitions, role-escalation prevention, private Storage buckets with signed URLs, and zero service-role keys in frontend code.

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and add your Supabase project values:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
```

### 3. Apply Supabase Database Migrations
Open **Supabase Dashboard → SQL Editor** and run in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_storage.sql`
3. Optional verification: `supabase/migrations/003_security_tests.sql`

### 4. Supabase Auth Dashboard Settings
- Enable **Email** provider under **Authentication → Providers**.
- Under **Authentication → URL Configuration**, set **Site URL** to your production domain (e.g. `https://gramseva.vercel.app`) and add `http://localhost:5173/**` and `https://your-domain.vercel.app/**` to **Redirect URLs**.
- To create your first Admin account: register normally via `/register`, then run in Supabase SQL Editor:
  ```sql
  UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
  ```

### 5. Run Locally, Test & Build
```bash
npm run dev
npm test
npm run lint
npm run build
```

### 6. Deploy to Vercel
- Connect the repository to Vercel.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel Project Settings → Environment Variables.
- `vercel.json` is included for SPA route rewrites.
