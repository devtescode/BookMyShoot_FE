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
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[30px] border border-charcoal-800/60 bg-charcoal-950 text-ivory-100 shadow-[0_24px_60px_-30px_rgba(28,25,23,0.75)]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-champagne-400/15 blur-3xl" />
          <div className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(200,169,106,0.22),transparent_55%)]" />
          <div className="absolute bottom-0 left-1/3 h-48 w-48 rounded-full bg-champagne-300/10 blur-2xl" />
        </div>
        <div className="relative grid gap-8 px-6 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-300 backdrop-blur-sm">
              <Star className="h-3.5 w-3.5" />
              Studio packages
            </div>
            <h1 className="mt-5 max-w-3xl font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
              Find the session that fits <span className="italic text-champagne-300">your story</span>.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-ivory-300/85 sm:text-[15px]">
              Browse our photography packages, save your favourites, and book a time that works for you. Need something unique? Send a custom request.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-ivory-200/90">
                <Camera className="h-3.5 w-3.5 text-champagne-300" /> Professional sessions
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-ivory-200/90">
                <ImageIcon className="h-3.5 w-3.5 text-champagne-300" /> Hand-edited photos
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-ivory-200/90">
                <MapPin className="h-3.5 w-3.5 text-champagne-300" /> Manchester & locations
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:min-w-[280px]">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-4 backdrop-blur-sm">
              <p className="text-[11px] uppercase tracking-[0.18em] text-ivory-300/70">Packages</p>
              <p className="mt-2 font-display text-3xl font-semibold text-ivory-100">{allItems.length}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-4 backdrop-blur-sm">
              <p className="text-[11px] uppercase tracking-[0.18em] text-ivory-300/70">Saved</p>
              <p className="mt-2 font-display text-3xl font-semibold text-ivory-100">{(favourites ?? []).length}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 shadow-card sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search packages..."
            className="min-h-12 w-full rounded-xl border border-line bg-ivory-50/60 py-3 pl-11 pr-4 text-sm text-charcoal placeholder:text-muted/70 focus:border-champagne-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-champagne-200"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-2 text-xs font-medium text-muted">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filter:
          </span>
          <button
            onClick={() => setCategory('all')}
            className={`rounded-full px-4 py-2 text-[12px] font-medium transition-all ${category === 'all' ? 'bg-charcoal text-ivory-100 shadow-sm' : 'border border-line bg-white text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'}`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.value}
              onClick={() => setCategory(c.value)}
              className={`rounded-full px-4 py-2 text-[12px] font-medium transition-all ${category === c.value ? 'bg-charcoal text-ivory-100 shadow-sm' : 'border border-line bg-white text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Grid */}
      {isLoading ? <PackageGridSkeleton count={6} /> : items.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-6 w-6" />}
          title={allItems.length === 0 ? 'No services available yet' : 'No packages match your search'}
          description={allItems.length === 0 ? 'New photography packages will appear here soon.' : 'Try a different search or category filter.'}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((pkg, idx) => {
            const saved = favouriteIds.has(pkg.id);
            return (
              <motion.div
                key={pkg.id}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.2) }}
                className="group flex flex-col overflow-hidden rounded-[26px] border border-line bg-white shadow-[0_14px_35px_-24px_rgba(28,25,23,0.45)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(28,25,23,0.35)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-ivory-200">
                  {pkg.cover_image_url ? (
                    <img src={pkg.cover_image_url} alt={pkg.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-ivory-100 to-ivory-200 text-champagne-400"><Camera className="h-10 w-10" /></div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/65 via-charcoal-950/5 to-transparent" />

                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-charcoal shadow-sm backdrop-blur">
                      {pkg.categories?.name || 'Session'}
                    </span>
                    {pkg.featured && (
                      <span className="rounded-full bg-champagne-400 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-charcoal shadow-sm">Featured</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleFavourite.mutate({ packageId: pkg.id, favourited: saved })}
                    className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-charcoal shadow-sm backdrop-blur transition-all hover:scale-105 hover:bg-white"
                    aria-label={saved ? `Remove ${pkg.name} from favourites` : `Save ${pkg.name} to favourites`}
                    aria-pressed={saved}
                  >
                    <Heart className={`h-4 w-4 transition-colors ${saved ? 'fill-error text-error' : 'text-charcoal'}`} />
                  </button>

                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-ivory-200/85">Starting at</p>
                      <p className="mt-1 font-display text-2xl font-semibold text-white">{formatPrice(pkg.price_pence)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex-1">
                    <h2 className="font-display text-2xl font-semibold leading-tight text-charcoal">{pkg.name}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted line-clamp-2">
                      {pkg.tagline || pkg.description || 'A beautifully captured session tailored to you.'}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-ivory-50 px-3 py-3 ring-1 ring-line/70">
                        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-muted">
                          <Clock className="h-3.5 w-3.5 text-champagne-600" /> Duration
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-charcoal">{formatDuration(pkg.duration_minutes)}</p>
                      </div>
                      <div className="rounded-xl bg-ivory-50 px-3 py-3 ring-1 ring-line/70">
                        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-muted">
                          <ImageIcon className="h-3.5 w-3.5 text-champagne-600" /> Edits
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-charcoal">{pkg.num_edited_photos} photos</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-3 border-t border-line/70 pt-5">
                    <Link
                      to="/book/$slug"
                      params={{ slug: pkg.slug } as any}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-charcoal px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory-100 transition-all hover:bg-charcoal-800 hover:shadow-sm"
                    >
                      Book this session <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={"/dashboard/services/$slug" as never}
                      params={{ slug: pkg.slug } as any}
                      className="inline-flex min-h-11 items-center justify-center rounded-full border border-line px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-charcoal transition-colors hover:border-champagne-300 hover:bg-ivory-50"
                      aria-label={`View details for ${pkg.name}`}
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Custom request CTA */}
      <section className="relative overflow-hidden rounded-[28px] border border-champagne-200/70 bg-gradient-to-br from-champagne-50/80 via-white to-ivory-100 p-6 shadow-card sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-champagne-200/40 blur-2xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-charcoal text-champagne-300 shadow-sm">
              <ImagePlus className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne-700">Special / custom shoot</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-charcoal sm:text-3xl">Have something unique in mind?</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
                Send your shoot idea, preferred date, and a reference image. The studio will review it and reply with a custom quote.
              </p>
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-line"><Star className="h-3.5 w-3.5 text-champagne-600" />Personalised quote</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-line"><Camera className="h-3.5 w-3.5 text-champagne-600" />Your reference image</span>
              </div>
            </div>
          </div>
          <div className="flex lg:justify-end">
            <ButtonLink to="/dashboard/special-request" className="w-full sm:w-auto">
              Request a custom shoot <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

