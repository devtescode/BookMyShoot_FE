# BookMyShoot FE — UI Audit (Current)

Audit date: **2026-12-17**  
Scope: `BookMyShoot_FE/BookMyShoot_FE/src` (React + TypeScript + Vite + TanStack Router/Query + Zustand + Tailwind)

This README documents the **current UI surfaces**, key user flows, and notable UX/technical notes based on the code in this repo.

---

## 1) App Entry / Routing

- `src/App.tsx` — app root; starts auth session (`useAuthSession`) and renders router.
- `src/router.tsx` — TanStack Router route tree + React Query provider.
- `src/main.tsx` — app bootstrap.

### Route groups
- **Public layout** (`PublicLayout`: Navbar + Outlet + Footer)
  - `/` Home
  - `/explore` Explore packages
  - `/gallery` Public portfolio/gallery
  - `/packages` Packages/services listing
  - `/packages/$slug` Package detail
  - `/about`, `/contact`, `/faq`, `/policies`
- **Standalone (no public layout)**
  - `/signin`, `/signup`, `/forgot-password`, `/reset-password` (customer auth)
  - `/admin/signin`, `/admin/register` (admin auth, separate from customer auth)
  - `/book/$slug` Booking flow
- **Customer dashboard** (`/dashboard`, protected by `RequireAuth`, wrapped by `DashboardLayout`)
  - `/dashboard` Overview
  - `/dashboard/services` Book a Session
  - `/dashboard/bookings` My Bookings
  - `/dashboard/gallery` Gallery (studio photos added by admin)
  - `/dashboard/payments`
  - `/dashboard/receipts`
  - `/dashboard/favourites`
  - `/dashboard/notifications`
  - `/dashboard/reviews`
  - `/dashboard/profile`
  - `/dashboard/security`
- **Admin dashboard** (`/admin/dashboard`, protected by `RequireAdminAuth`, wrapped by `AdminLayout`)
  - `/admin/dashboard` Overview
  - `/admin/dashboard/bookings`
  - `/admin/dashboard/customers`
  - `/admin/dashboard/gallery`
  - `/admin/dashboard/packages`
  - `/admin/dashboard/payments`
  - `/admin/dashboard/reviews`
  - `/admin/dashboard/analytics`
  - `/admin/dashboard/notifications`
  - `/admin/dashboard/settings`
- **Not found**: `NotFoundPage`

> Note: `src/pages/admin/AdminCategoriesPage.tsx` exists in code but is **not routed** in the current router/nav (category management UI removed from admin navigation).

---

## 2) Shared Layouts / Navigation

### Public layout
- `src/components/layout/PublicLayout.tsx` — public shell.
- `src/components/layout/Navbar.tsx` — responsive nav (desktop links + mobile drawer), brand, auth/account menu, “Book a Shoot” CTA.
- `src/components/layout/Footer.tsx` — brand, explore/company links, contact/social links from business settings.

### Customer dashboard layout
- `src/components/layout/DashboardLayout.tsx`
  - Dark sidebar (desktop) + mobile drawer
  - Nav: Overview, Book a Session, My Bookings, Gallery, Payments, Receipts, Favourites, Notifications, Reviews, Profile, Security
  - Sticky header with page title/meta, notifications bell (unread count), “Book a Shoot” CTA (`/dashboard/services`), account menu
  - Logout clears customer session (`bms_token` / user auth store)

### Admin layout
- `src/components/layout/AdminLayout.tsx`
  - Dark sidebar + mobile drawer
  - Nav: Overview, Bookings, Customers, Gallery, Packages, Payments, Reviews, Analytics, Notifications, Settings
  - Header with current section breadcrumb/label and admin avatar
  - Logout clears admin session (`bms_admin_token` / admin auth store)

### Auth guards
- `src/components/layout/RequireAuth.tsx`
  - `RequireAuth` (customer)
  - `RequireAdminAuth` (admin)
  - `RequireGuest` / `SignInPrompt` helpers

---

## 3) Public UI (Customer-facing marketing/discovery)

### Home (`src/pages/HomePage.tsx`)
- Hero CTA-driven landing page.
- Sections for how it works, popular categories, featured packages, value props/testimonials, CTA band.
- Uses live data (categories/packages/testimonials/settings where applicable).

### Explore (`src/pages/ExplorePage.tsx`)
- Package discovery with filters (category/price/search-style browsing behavior as implemented).
- Results grid with empty state handling.

### Gallery (`src/pages/GalleryPage.tsx`) — public portfolio
- Premium hero (“Portfolio / Stories told through light”).
- Category filter chips (from gallery `category_label`, fallback to category name; de-duped case-insensitively).
- Masonry image grid + lightbox.
- Loading skeleton and empty state.
- Motion respects `prefers-reduced-motion`.

### Packages (`src/pages/PackagesPage.tsx`) — public services/pricing
- Premium hero (“Services & Pricing”).
- Package cards grid (available packages).
- CTA for special/custom shoot.
- Loading skeleton and empty state.

### Package Detail (`src/pages/PackageDetailPage.tsx`)
- Package media/info (price, duration, edited photos, location, inclusions).
- Booking CTA to `/book/$slug`.
- Related/review content sections as implemented.

### About / Contact / FAQ / Policies / Not Found
- `AboutPage.tsx` — brand/story/values/approach + CTA.
- `ContactPage.tsx` — contact details/socials + message form/success state.
- `FaqPage.tsx` — FAQ accordion/list + contact CTA.
- `PoliciesPage.tsx` — policy content.
- `NotFoundPage.tsx` — 404 recovery actions.

---

## 4) Auth UI

### Customer auth
- `SignInPage.tsx` — customer sign-in.
- `SignUpPage.tsx` — customer registration.
- `ForgotPasswordPage.tsx` — reset email request + confirmation state.
- `ResetPasswordPage.tsx` — set new password.
- Customer auth uses `/auth/*` endpoints and `bms-auth`/`bms_token` session state.

### Admin auth (separated)
- `AdminSignInPage.tsx` — admin sign-in (`/admin/signin`).
- `AdminSignUpPage.tsx` — admin registration/setup (`/admin/register`).
- Admin registration checks setup status and is blocked when an admin already exists.
- Admin auth uses `/admin/auth/*` endpoints and `bms-admin-auth`/`bms_admin_token` session state.

---

## 5) Booking UI

### Booking flow (`src/pages/booking/BookingPage.tsx`)
- Multi-step flow: **Package → Date & time → Your details → Review**.
- Requires signed-in customer (`SignInPrompt` fallback when not authenticated).
- Loads selected package + packages + customer bookings.
- Date bounds (today to +120 days) and generated time slots (2-hour blocks, 09:00–19:00, fit to package duration).
- Prevents overlap with customer’s own active bookings (client-side check).
- Collects location/notes, reviews, submits booking (`POST /bookings`), then navigates to dashboard bookings.
- Shows loading/not-found/error states.

**UX note:** slot availability is checked against the current customer’s bookings in UI; it is not a full studio-wide real-time slot reservation system.

---

## 6) Customer Dashboard UI

### Overview (`DashboardHome.tsx`)
- Greeting + stats (bookings/upcoming/completed/paid).
- Next upcoming shoot, recent payments, recent booking activity.
- Quick actions to book.

### Book a Session (`dashboard/ServicesPage.tsx`)
- Premium services page for logged-in users.
- Shows available packages with image, category/featured badge, amount, duration, edited photos.
- **Favorite (heart) toggle** on package cards (saves/removes favourites).
- “Book now” links to booking flow; also detail/special-request links.

### My Bookings (`BookingsPage.tsx`)
- Booking list/history with filters/tabs/search/date controls (as implemented).
- Shows status, date/time/location/reference/notes/price.
- Cancel eligible bookings and “Book again” action.

### Gallery (`dashboard/GalleryPage.tsx`)
- Dashboard gallery page (labeled **Gallery** in nav).
- Displays studio gallery images uploaded by admin (same gallery feed).
- Category filters, masonry layout, lightbox, loading/empty states.

### Payments / Receipts / Favourites / Notifications / Reviews / Profile / Security
- `PaymentsPage.tsx` — payment history/status.
- `ReceiptsPage.tsx` — receipts list/access.
- `FavouritesPage.tsx` — saved packages with remove and book actions (links to dashboard services for browsing).
- `NotificationsPage.tsx` — studio/admin notifications inbox (unread styling, mark-all-read). Automatic booking notifications were removed; admin broadcast messages are shown.
- `ReviewsPage.tsx` — customer review management.
- `ProfilePage.tsx` — profile details/avatar/validation/save UX.
- `SecurityPage.tsx` — password/security settings.

---

## 7) Admin Dashboard UI

### Overview (`AdminOverviewPage.tsx`)
- KPI cards/summaries and recent booking/payment insights.

### Bookings (`AdminBookingsPage.tsx`)
- Booking table with filters (status tabs, search, date range, payment status).
- Manage modal: customer/package/date/time/location/amount/notes.
- Actions: confirm, mark completed, reject, cancel, reschedule date, save internal notes.
- Uses admin API token for mutations.

### Customers (`AdminCustomersPage.tsx`)
- Customer list/search/detail and account status actions.

### Gallery (`AdminGalleryPage.tsx`) — portfolio manager
- Drag/drop or file picker upload (image files, 10MB client-side limit).
- Per-image metadata before upload: title, **category text input**, caption.
- Uploads to backend gallery upload endpoint (Cloudinary via backend) with admin token.
- Existing images grid: edit metadata, feature/unfeature, delete.

### Packages (`AdminPackagesPage.tsx`)
- Package CRUD/management table.
- Create/edit modal fields: name, tagline, description, **price (GBP)**, duration, edited photos, inclusions, **cover image upload** (replace/remove), category, featured/available flags.
- Cover image uses upload endpoint (Cloudinary) instead of manual URL.
- Toggle featured/availability and delete package.

### Payments / Reviews / Analytics / Notifications / Settings
- `AdminPaymentsPage.tsx` — transactions list/detail/refund flow.
- `AdminReviewsPage.tsx` — review moderation/reply/delete.
- `AdminAnalyticsPage.tsx` — booking/revenue/status analytics.
- `AdminNotificationsPage.tsx` — broadcast in-app message to all customers + recent-sent local log.
- `AdminSettingsPage.tsx` — business/contact/social/policy settings.

---

## 8) Shared UI Components

- `src/components/ui/Button.tsx` — `Button`, `ButtonLink`, `Input`, `Textarea`, `Select`, `FieldError`.
- `src/components/ui/Modal.tsx` — accessible modal + `ConfirmDialog` (focus trap/escape/restore/focus management).
- `src/components/ui/Feedback.tsx` — skeletons, `Alert`, `EmptyState`, `Spinner`.
- `src/components/ui/StatusBadge.tsx` — booking/payment status badges.
- `src/components/ui/Pagination.tsx` — pagination + stars.
- `src/components/PackageCard.tsx` — reusable package card.
- `src/components/GalleryThumb.tsx` — gallery thumbnail.
- `src/components/Lightbox.tsx` — keyboard-accessible lightbox.

---

## 9) UI/UX Patterns & Notes

### Visual system
- Tailwind theme (`tailwind.config.js`): charcoal/champagne/ivory palette, Playfair Display + Inter, luxury/card shadows.
- `src/index.css`: base styles, smooth scroll, selection colors, utility classes (`container-app`, `eyebrow`, `section-line`), scrollbar styling.

### Responsiveness & interaction
- Mobile-first layouts with `sm/md/lg/xl` breakpoints.
- Desktop sidebars + mobile drawers for dashboards.
- Framer Motion used for transitions/menus/modals/drawers; `useReducedMotion` respected in key screens.

### Feedback/accessibility
- Loading skeletons, empty states, inline alerts/errors, confirm dialogs.
- Focus-visible styles, semantic labels/ARIA on key controls, skip link in dashboard layout.
- Modal keyboard handling (Escape/tab trap/focus restore); lightbox keyboard navigation.

### Data/auth behavior (UI-relevant)
- Customer and admin sessions are separate (different routes, stores, token keys, API clients).
- Admin data queries/mutations use admin API client/token.
- Admin bookings/payments/customers/reviews queries poll for near-real-time updates (bookings every 10s).

### Known UI/implementation notes
- `AdminCategoriesPage.tsx` exists but is not currently routed in the app.
- Admin header search (AdminLayout) is currently a visual input, not wired to search behavior.
- Booking slot availability is based on current customer bookings (client-side) rather than full studio-wide reservation locking.
- Some legacy “Portfolio” wording may remain in public gallery hero copy (public page is portfolio-styled); dashboard nav/page is labeled **Gallery**.

---

## 10) Main Files (quick reference)

- Routing/app: `src/router.tsx`, `src/App.tsx`, `src/main.tsx`
- Layouts: `src/components/layout/*`
- Shared UI: `src/components/ui/*`, `src/components/PackageCard.tsx`, `src/components/GalleryThumb.tsx`, `src/components/Lightbox.tsx`
- Public pages: `src/pages/*.tsx`
- Booking: `src/pages/booking/BookingPage.tsx`
- Dashboard: `src/pages/dashboard/*.tsx`
- Admin: `src/pages/admin/*.tsx`, `src/pages/admin/auth/*.tsx`
- API/state: `src/lib/*.ts`, `src/stores/*.ts`
