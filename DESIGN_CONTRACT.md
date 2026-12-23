# BookMyShoot — "The Art of Being Seen" Design Contract

Read this before editing any file. This is the shared visual & engineering contract for the complete redesign.

## Non-negotiable engineering rules
1. **Read the entire target file first.** Preserve ALL API calls, query keys, mutations, endpoints, auth logic, state, validation, conditionals, types, route links, form submissions, error handling, and feature behaviour. You are redesigning **presentation only**; never remove a feature or invent mock data.
2. Do **not** edit files outside your assigned list. Do **not** edit `src/lib/*`, `src/stores/*`, `src/router.tsx`, `tailwind.config.js`, `src/index.css`, or `index.html`.
3. Do not introduce new npm dependencies. Use existing `framer-motion`, `lucide-react`, `@tanstack/react-router`, Tailwind.
4. Respect `useReducedMotion()` from `framer-motion` for any motion you add (disable/reduce transforms when true).
5. Keep TypeScript clean: no unused imports, no `any`, no broken props. Existing shared UI primitives keep their current prop signatures (see below).
6. Mobile-first: no horizontal overflow (`overflow-x-hidden` / `min-w-0` where needed), touch targets >= 40px, readable type on small screens.
7. Never use the broken glyph `A-` (old mojibake X icon); use lucide `X` instead.

## Design language
- **Concept:** "THE ART OF BEING SEEN" — luxury fashion editorial + cinematic photography portfolio + refined booking platform.
- **Dark-first with warm neutral contrast.** Alternate dark (`bg-ink`, `bg-charcoal`, `film-grain`) and warm ivory (`bg-ivory`, `bg-white`) sections. Do not paint everything one colour.
- **Palette (already configured in tailwind.config.js):**
  - `ink` #101010 (deepest dark), `charcoal` #191919 (rich dark), `charcoal-950` #0B0B0A, `charcoal-700` #252320
  - `ivory` #F5F1E9 (warm light), `ivory-50` #FBF9F5, `ivory-200` #EBE5DA, `ivory-300` #D9D1C4
  - `champagne` #C7A77A (accent), `champagne-300` #D9C09A, `champagne-400` #C7A77A, `champagne-600` #9C7B4D
  - `stone` #A4A19B (muted text on dark), `muted` #78736B (muted text on light), `line` #E2DACD (light borders), `hairline` rgba(245,241,233,0.13)
  - `success` / `error` tokens exist; keep semantic usage.
- **Typography:**
  - Display/editorial serif: `font-display` (Cormorant Garamond) or utility classes `.display-hero`, `.display-xl`, `.display-lg`, `.display-md`. Use italic sparingly for emphasis (`italic font-light`).
  - UI / body / forms / tables: `font-sans` (DM Sans).
  - Labels: `.eyebrow` (light surfaces use `.eyebrow-dark`), uppercase 10px, `tracking-wide4` (0.32em), champagne.
- **Composition:** oversized type, generous whitespace, asymmetrical grids, large edge-to-edge cropped photography, thin hairline rules, numbered section indices (01 / 02 / 03), editorial captions. Avoid identical repeating card grids.
- **Motion:** subtle `motion.div` with `initial={{ opacity: 0, y: 24 }}`, `whileInView={{ opacity: 1, y: 0 }}`, `viewport={{ once: true, amount: 0.15 }}`, duration 0.6–0.9, ease `[0.22, 1, 0.36, 1]`. Image hover zoom `group-hover:scale-105 transition-transform duration-700`. No distracting motion.

## Shared component API (do not change signatures)
- `src/components/ui/Button.tsx`: `Button`, `ButtonLink`, `Input`, `Textarea`, `Select`, `FieldError`.
  - Variants: `primary` (champagne), `secondary` (ink), `ghost`, `danger`, `success`, `outline-light` (for dark backgrounds).
  - `Input`/`Textarea`/`Select` are styled for light forms; for dark forms pass `className="!bg-charcoal-700 !border-hairline !text-ivory-100 placeholder:!text-stone/60"`.
- `src/components/ui/Feedback.tsx`: `Skeleton`, `CardSkeleton`, `PackageGridSkeleton`, `GallerySkeleton`, `TableSkeleton`, `DashboardStatsSkeleton`, `EmptyState`, `Notice`, `ProfilePageSkeleton`, `Spinner`.
- `src/components/ui/Modal.tsx`: `Modal`, `ConfirmDialog` — keep accessibility.
- `src/components/ui/StatusBadge.tsx`: `StatusBadge` — keep status mapping.
- `src/components/ui/Pagination.tsx`: keep exports.
- `src/components/layout/PageHero.tsx`: `PageHero({ eyebrow, title, description, align, image, children })` — cinematic dark editorial hero used across public pages.
- `src/components/PackageCard.tsx`, `src/components/GalleryThumb.tsx`, `src/components/Lightbox.tsx`: reusable image-led components.
- `src/components/layout/Navbar.tsx`, `Footer.tsx`, `DashboardLayout.tsx`, `AdminLayout.tsx`: shared shells.

## Surface-specific direction
- **Public pages:** cinematic, image-led, dark-first with ivory interludes; oversized Cormorant headlines; edge-to-edge photography; asymmetrical editorial compositions.
- **Auth pages:** split-screen — large atmospheric photography on one side, minimal trustworthy form on the other.
- **Booking flow:** dark editorial progress steps + warm ivory form surface, sticky booking summary with transparent pricing.
- **Customer dashboard:** personalized, visual, editorial — large photograph/booking previews, generous spacing, warm ivory content canvas with ink header/sidebar accents; not an admin table UI.
- **Admin dashboard:** **clean, functional, professional business software** — restrained light canvas (`bg-ivory-50`), ink sidebar, crisp hairline tables, subtle champagne accents, clear data hierarchy, efficient filters and dense-but-breathable layouts. Contrast with the cinematic public site. No heavy image treatment or oversized display serifs in data views.
