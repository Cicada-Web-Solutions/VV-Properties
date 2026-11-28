# Supabase Setup Guide — V.V Properties

## 1. Create a Supabase Project
1. Create a project at [supabase.com](https://supabase.com).
2. Copy your Project URL, `anon` public key, and `service_role` secret key from **Project Settings -> API**.

## 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only; never expose to the browser)
- `NEXT_PUBLIC_SITE_URL` (your production domain, e.g. `https://vvproperties.in`)

## 3. Run the Database Migration
Run `supabase/migrations/001_initial_schema.sql` in the **Supabase SQL Editor** (or via `supabase db push`).
This creates:
- Tables: `profiles`, `properties`, `property_images`, `reels`, `enquiries`, `site_settings`
- Storage buckets: `property-images`, `reels-media`, `brand-assets`
- Row Level Security (RLS) policies ensuring:
  - Public visitors can only read published properties, published reels, and site settings, and submit enquiries.
  - Only users with `profiles.role = 'admin'` can create/update/delete listings, reels, enquiries, settings, or storage files.

## 4. Create Your First Admin User
1. In **Supabase Dashboard -> Authentication -> Users**, click **Add user** and create an account with your admin email & password.
2. Promote that user to `admin` in the SQL Editor:
```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin@example.com';
```
3. Visit `/admin/login` and sign in.

## 5. Local Preview Without Supabase
If Supabase environment variables are not yet configured, the public website renders clearly labelled illustrative demo properties and reels so you can inspect the complete layout, filters, animations, and UI before connecting your live database. Admin mutations require live Supabase credentials and an authenticated admin account.
