# V.V Properties — Enterprise Admin Portal

Internal real-estate portfolio, CRM, operations, content, and analytics portal for **V.V Properties** (Gandhinagar, Saibaba Colony, Coimbatore, Tamil Nadu 641043).

## Architecture

- **Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Backend:** Firebase Authentication, Cloud Firestore, Firebase Storage, and Cloud Functions (`backend/`)
- **RBAC:** 6 enterprise roles (`super_admin`, `admin`, `property_manager`, `sales_executive`, `content_manager`, `viewer`) aligned with `backend/firestore.rules` and `backend/storage.rules`

## Portal Divisions

1. **Dashboard** (`/dashboard`) — Business overview, enquiry trend chart, stage pipeline, recent enquiries, and daily attention items
2. **Properties** (`/properties`) — Grid/table listings, search/filters/pagination, Firebase Storage media & document uploads, detail drawer
3. **Enquiries** (`/enquiries`) — Searchable table & pipeline view, stage transitions, follow-up logging, Call/WhatsApp/Email actions
4. **Customers** (`/customers`) — Directory, duplicate detection, preferences, linked enquiries & site visits
5. **Content** (`/content`) — Official business profile, Media Library, Reels & Videos, Website Pages & SEO with live preview, Testimonials approval
6. **Operations** (`/operations`) — Site visits scheduling, follow-up tasks, Daily/Weekly/Monthly calendar
7. **Reports & Analytics** (`/reports`) — Date-filtered charts and CSV exports derived from current records
8. **Administration** (`/administration`) — User management, RBAC matrix, activity logs, security/website config, system health, and Demo/Live mode controls

## Demo Mode vs Live Mode

- **Demo Mode (Default when `.env.local` is absent):** Uses an isolated `localStorage` store (`src/lib/demo/demoStore.ts`) seeded with V.V Properties' official business profile and clearly separated synthetic operational records. Supports create/edit/delete, RBAC preview role switching, and **Reset Demo Data** without touching production Firestore.
- **Live Mode:** Activates automatically when valid `NEXT_PUBLIC_FIREBASE_*` environment variables are configured in `.env.local`.

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure Firebase for Live Mode
cp .env.example .env.local
# Fill in NEXT_PUBLIC_FIREBASE_API_KEY, AUTH_DOMAIN, PROJECT_ID, STORAGE_BUCKET, MESSAGING_SENDER_ID, APP_ID

# 3. Start development server
npm run dev
```

## Verification Scripts

```bash
npm run typecheck
npm run lint
npm run build
```
