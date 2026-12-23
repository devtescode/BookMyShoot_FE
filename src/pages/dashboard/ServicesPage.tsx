import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Camera, Clock, Heart, Image as ImageIcon, MapPin, Star, ImagePlus, Search, SlidersHorizontal } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { usePackages } from '@/lib/publicQueries';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { EmptyState, PackageGridSkeleton } from '@/components/ui/Feedback';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Varied editorial proportions — avoids identical repeating product cards. */
const cardLayouts = [
  { span: 'xl:col-span-7', ratio: 'aspect-[16/10]', offset: '' },
  { span: 'xl:col-span-5', ratio: 'aspect-[4/5]', offset: 'md:mt-10 xl:mt-16' },
  { span: 'xl:col-span-5', ratio: 'aspect-square', offset: '' },
  { span: 'xl:col-span-7', ratio: 'aspect-[16/9]', offset: 'md:mt-8 xl:mt-12' },
] as const;

export function DashboardServicesPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: packages, isLoading } = usePackages();
  const { data: favourites } = useCustomerFavourites(customer?.id);
  const toggleFavourite = useToggleFavourite(customer?.id);
  const reduce = useReducedMotion();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const allItems = (packages ?? []).filter((p) => p.available);
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of allItems) {
      const name = p.categories?.name?.trim();
      if (name) map.set(name.toLowerCase(), name);
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [allItems]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((p) => {
      const cat = (p.categories?.name || '').trim().toLowerCase();
      const matchesCategory = category === 'all' || cat === category;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.tagline || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        cat.includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [allItems, query, category]);

  const favouriteIds = new Set((favourites ?? []).map((f) => f.package_id));

  return (
    <div className="mx-auto max-w-7xl space-y-10 overflow-x-hidden">
      {/* Editorial hero */}
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="film-grain relative overflow-hidden rounded-[30px] bg-charcoal-950 text-ivory-100 shadow-luxury"
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-champagne-400/12 blur-3xl" />
          <div className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(200,169,106,0.20),transparent_58%)]" />
          <div className="absolute bottom-0 left-1/3 h-48 w-48 rounded-full bg-champagne-300/10 blur-2xl" />
        </div>

        <div className="relative grid gap-10 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-14 lg:py-16">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 border border-champagne-400/40 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.32em] text-champagne-400">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              Studio packages
            </span>
            <h1 className="display-lg mt-6 max-w-3xl text-balance text-ivory-50">
              Find the session that fits <span className="font-light italic text-champagne-300">your story</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-ivory-300/85 sm:text-[15px]">
              Browse our photography packages, save your favourites, and book a time that works for you. Need something unique? Send a custom request.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 border border-hairline px-4 py-2.5 text-xs text-ivory-200/90">
                <Camera className="h-3.5 w-3.5 text-champagne-300" aria-hidden="true" /> Professional sessions
              </span>
              <span className="inline-flex items-center gap-2 border border-hairline px-4 py-2.5 text-xs text-ivory-200/90">
                <ImageIcon className="h-3.5 w-3.5 text-champagne-300" aria-hidden="true" /> Hand-edited photos
              </span>
              <span className="inline-flex items-center gap-2 border border-hairline px-4 py-2.5 text-xs text-ivory-200/90">
                <MapPin className="h-3.5 w-3.5 text-champagne-300" aria-hidden="true" /> Manchester &amp; locations
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-px bg-hairline lg:min-w-[280px]">
            <div className="bg-charcoal-950/80 px-5 py-5 backdrop-blur-sm">
              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-ivory-300/70">Packages</p>
              <p className="mt-2 font-display text-4xl font-light leading-none text-ivory-50">{allItems.length}</p>
            </div>
            <div className="bg-charcoal-950/80 px-5 py-5 backdrop-blur-sm">
              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-ivory-300/70">Saved</p>
              <p className="mt-2 font-display text-4xl font-light leading-none text-ivory-50">{(favourites ?? []).length}</p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Search & filters */}
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6, ease: EASE }}
        aria-label="Search and filter packages"
        className="border-t border-b border-line"
      >
        <div className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search packages..."
              className="min-h-12 w-full rounded-none border-b border-line bg-transparent py-3 pl-11 pr-4 text-sm text-charcoal transition-colors duration-200 placeholder:text-muted/70 focus:border-champagne-400 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-muted">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Filter
            </span>
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`min-h-10 rounded-full px-4 py-2 text-[12px] font-medium transition-all duration-300 ${
                category === 'all'
                  ? 'border border-charcoal bg-charcoal text-ivory-100'
                  : 'border border-line bg-transparent text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`min-h-10 rounded-full px-4 py-2 text-[12px] font-medium transition-all duration-300 ${
                  category === c.value
                    ? 'border border-charcoal bg-charcoal text-ivory-100'
                    : 'border border-line bg-transparent text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Image-led session collection */}
      {isLoading ? (
        <PackageGridSkeleton count={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-6 w-6" />}
          title={allItems.length === 0 ? 'No services available yet' : 'No packages match your search'}
          description={allItems.length === 0 ? 'New photography packages will appear here soon.' : 'Try a different search or category filter.'}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-2 md:gap-y-14 xl:grid-cols-12 xl:gap-x-8 xl:gap-y-16">
          {items.map((pkg, idx) => {
            const saved = favouriteIds.has(pkg.id);
            const layout = cardLayouts[idx % cardLayouts.length];
            return (
              <motion.article
                key={pkg.id}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.7, delay: Math.min(idx * 0.06, 0.3), ease: EASE }}
                className={`group flex min-w-0 flex-col ${layout.span} ${layout.offset}`}
              >
                <div className={`relative overflow-hidden bg-ivory-200 ${layout.ratio}`}>
                  {pkg.cover_image_url ? (
                    <img
                      src={pkg.cover_image_url}
                      alt={pkg.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ivory-100 to-ivory-200 text-champagne-400">
                      <Camera className="h-10 w-10" strokeWidth={1.25} aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/70 via-charcoal-950/10 to-charcoal-950/20" aria-hidden="true" />

                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <span className="rounded-full border border-white/25 bg-charcoal-950/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory-100 backdrop-blur-sm">
                      {pkg.categories?.name || 'Session'}
                    </span>
                    {pkg.featured && (
                      <span className="rounded-full bg-champagne-400 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal shadow-sm">
                        Featured
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleFavourite.mutate({ packageId: pkg.id, favourited: saved })}
                    className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-charcoal-950/55 text-ivory-100 backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:bg-charcoal-950/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                    aria-label={saved ? `Remove ${pkg.name} from favourites` : `Save ${pkg.name} to favourites`}
                    aria-pressed={saved}
                  >
                    <Heart className={`h-4 w-4 transition-colors ${saved ? 'fill-error text-error' : 'text-ivory-100'}`} />
                  </button>

                  <div className="absolute inset-x-5 bottom-5">
                    <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-champagne-300">Starting at</p>
                    <p className="mt-1.5 font-display text-3xl font-light leading-none text-white sm:text-4xl">{formatPrice(pkg.price_pence)}</p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col border-x border-b border-line bg-white px-5 py-6 sm:px-6 sm:py-7">
                  <div className="min-w-0">
                    <p className="eyebrow-dark">{pkg.categories?.name || 'Session'}</p>
                    <h2 className="mt-2.5 font-display text-[1.7rem] font-light leading-[1.08] tracking-editorial text-charcoal sm:text-[2rem]">
                      {pkg.name}
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-muted">{pkg.tagline || pkg.description || 'A beautifully captured session tailored to you.'}</p>
                  </div>

                  <dl className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-4 border-t border-line pt-5">
                    <div>
                      <dt className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-muted">
                        <Clock className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" /> Duration
                      </dt>
                      <dd className="mt-1.5 font-display text-lg font-light leading-none text-charcoal">{formatDuration(pkg.duration_minutes)}</dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-muted">
                        <ImageIcon className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" /> Edited photos
                      </dt>
                      <dd className="mt-1.5 font-display text-lg font-light leading-none text-charcoal">{pkg.num_edited_photos} photos</dd>
                    </div>
                  </dl>

                  <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-5">
                    <Link
                      to="/book/$slug"
                      params={{ slug: pkg.slug }}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-charcoal px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory-100 transition-colors duration-300 hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                    >
                      Book now <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to={"/dashboard/services/$slug" as never}
                      params={{ slug: pkg.slug }}
                      className="inline-flex min-h-11 items-center justify-center rounded-full border border-line px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-charcoal transition-colors duration-300 hover:border-champagne-300 hover:bg-ivory-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                      aria-label={`View details for ${pkg.name}`}
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Special request CTA */}
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="relative overflow-hidden border-t border-b border-line bg-ivory py-10 sm:py-12"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-champagne-200/40 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-8 px-1 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 max-w-2xl items-start gap-4 sm:gap-5">
            <span className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-white text-champagne-600">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="eyebrow-dark">Special / custom shoot</p>
              <h2 className="display-md mt-4 text-balance text-charcoal">Have something unique in mind?</h2>
              <p className="mt-4 text-sm leading-7 text-muted">
                Send your shoot idea, preferred date, and a reference image. The studio will review it and reply with a custom quote.
              </p>
              <div className="mt-5 flex flex-wrap gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2">
                  <Star className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" /> Personalised quote
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2">
                  <Camera className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" /> Your reference image
                </span>
              </div>
            </div>
          </div>
          <div className="flex lg:shrink-0">
            <ButtonLink to="/dashboard/special-request" className="w-full sm:w-auto">
              Request a custom shoot <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
