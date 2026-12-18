# Project memory

## Product intent & audience

- **BookMyShoot** — photography booking site: users discover photographers, view galleries, pick packages, and book shoots.
- Public pages (home, explore, gallery, packages, about, contact, FAQ, policies, booking flow) plus customer and admin dashboards.
- Built as production-worthy UI; data layer uses Supabase (earlier Node/MongoDB mismatch resolved by switching to Supabase).

## Brand personality & voice

- Cinematic, magazine/editorial feel: dark charcoal bands, champagne accents, large serif headlines, eyebrow labels, generous spacing.

## Visual design & UX direction

- Shared `PageHero` component (accepts string or JSX `title`) gives every public page a full-bleed dark cinematic header — keep using it for new public pages.
- Homepage: full-screen slow-zoom photo hero with floating search bar; categories as numbered editorial list with hover imagery; gallery as bold mosaic with hover reveals.
- Package cards: large portrait photos with name/arrow overlay, price beneath — prefer image-forward card patterns.
- Refreshed top navigation, loading skeletons, and empty states to match the cinematic style.

## Decisions, constraints & rationale

- File-by-file structure: shared components in `src/components/`, one file per page in `src/pages/`, pages wired in `App.tsx` (user declined unified single-file routes).
- Stack: Vite + React + Tailwind + lucide-react with `@/` alias (per `.bolt/prompt`).
- Full typecheck passes after redesign; store import error was transient/caching — verify before assuming broken.
- Supabase is the data backend; auth flows intact, no credentials in memory.

## Open questions & assumptions

- First admin account still needs `role = "admin"` set in Supabase app metadata (no public admin signup) — pending user action.
- Possible future features: payments, availability calendar, email notifications — not requested yet.
- Exact brand colors/mood beyond the cinematic dark editorial direction not explicitly confirmed; infer before large restyles.