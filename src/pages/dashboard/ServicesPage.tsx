import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Camera, Heart, Search } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { usePackages } from '@/lib/publicQueries';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { EmptyState, PackageGridSkeleton } from '@/components/ui/Feedback';

type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'duration';

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400';

const chip = (active: boolean) =>
  `min-h-11 shrink-0 rounded-full border px-5 text-sm font-medium transition-colors ${focusRing} ${
    active
      ? 'border-charcoal bg-charcoal text-ivory-100'
      : 'border-line bg-white text-charcoal hover:border-champagne-400'
  }`;

export function DashboardServicesPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: packages, isLoading, isError, refetch } = usePackages();
  const { data: favourites } = useCustomerFavourites(customer?.id);
  const toggleFavourite = useToggleFavourite(customer?.id);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('recommended');

  const available = (packages ?? []).filter((p) => p.available);
  const favouriteIds = new Set((favourites ?? []).map((f) => f.package_id));
  const savedCount = available.filter((p) => favouriteIds.has(p.id)).length;
  const categories = Array.from(
    new Set(available.map((p) => p.categories?.name?.trim()).filter((n): n is string => Boolean(n))),
  );

  const q = query.trim().toLowerCase();
  const items = available
    .filter(
      (p) =>
        (category === 'all' || p.categories?.name?.trim() === category) &&
        (!savedOnly || favouriteIds.has(p.id)) &&
        (!q ||
          [p.name, p.tagline, p.description, p.categories?.name]
            .some((text) => text?.toLowerCase().includes(q))),
    )
    .sort((a, b) => {
      if (sort === 'price-asc') return a.price_pence - b.price_pence;
      if (sort === 'price-desc') return b.price_pence - a.price_pence;
      if (sort === 'duration') return a.duration_minutes - b.duration_minutes;
      return Number(b.featured) - Number(a.featured);
    });

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
    setSavedOnly(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl font-light text-charcoal sm:text-5xl">Choose your session</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Professional, hand-edited photography in Manchester and on location.
          </p>
        </div>
        <Link to="/dashboard/special-request" className={`text-sm font-medium text-champagne-700 underline underline-offset-4 ${focusRing}`}>
          Request a custom shoot
        </Link>
      </header>

      <section aria-label="Search, sort and filter" className="space-y-3 border-y border-line py-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search packages</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search packages"
              className={`min-h-11 w-full rounded-full border border-line bg-white pl-11 pr-4 text-base text-charcoal sm:text-sm ${focusRing}`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted">
            Sort by
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className={`min-h-11 flex-1 rounded-full border border-line bg-white px-4 text-base text-charcoal sm:text-sm ${focusRing}`}
            >
              <option value="recommended">Featured first</option>
              <option value="price-asc">Price, low to high</option>
              <option value="price-desc">Price, high to low</option>
              <option value="duration">Shortest first</option>
            </select>
          </label>
        </div>

        <div className="flex gap-2 overflow-x-auto p-1">
          {['all', ...categories].map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>
              {c === 'all' ? 'All' : c}
            </button>
          ))}
          <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly((v) => !v)} className={chip(savedOnly)}>
            Saved ({savedCount})
          </button>
        </div>
      </section>

      {isLoading ? (
        <PackageGridSkeleton count={6} />
      ) : isError ? (
        <div role="alert" className="py-10 text-center">
          <p className="text-charcoal">We couldn’t load the packages.</p>
          <button type="button" onClick={() => refetch()} className={`mt-4 ${chip(false)}`}>Try again</button>
        </div>
      ) : available.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-6 w-6" />}
          title="No packages available yet"
          description="New photography packages will appear here soon."
        />
      ) : items.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-charcoal">No packages match these filters.</p>
          <button type="button" onClick={clearFilters} className={`mt-4 ${chip(false)}`}>Clear filters</button>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {items.length} {items.length === 1 ? 'package' : 'packages'}
          </p>
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((pkg) => {
              const saved = favouriteIds.has(pkg.id);
              return (
                <li key={pkg.id} className="flex min-w-0 flex-col">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-ivory-200">
                    {pkg.cover_image_url ? (
                      <img src={pkg.cover_image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-champagne-400">
                        <Camera className="h-10 w-10" strokeWidth={1} aria-hidden="true" />
                      </div>
                    )}
                    {pkg.featured && (
                      <span className="absolute left-3 top-3 rounded-full bg-champagne-400 px-3 py-1 text-xs font-semibold text-charcoal">
                        Featured
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={toggleFavourite.isPending}
                      onClick={() => toggleFavourite.mutate({ packageId: pkg.id, favourited: saved })}
                      aria-label={saved ? `Remove ${pkg.name} from saved` : `Save ${pkg.name}`}
                      aria-pressed={saved}
                      className={`absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-card disabled:opacity-60 ${focusRing}`}
                    >
                      <Heart className={`h-5 w-5 ${saved ? 'fill-error text-error' : 'text-charcoal'}`} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-4">
                    <h2 className="min-w-0 font-display text-2xl font-light leading-tight text-charcoal">{pkg.name}</h2>
                    <p className="shrink-0 font-display text-2xl text-charcoal">{formatPrice(pkg.price_pence)}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {pkg.categories?.name ? `${pkg.categories.name}, ` : ''}
                    {formatDuration(pkg.duration_minutes)}, {pkg.num_edited_photos} edited{' '}
                    {pkg.num_edited_photos === 1 ? 'photo' : 'photos'}
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">
                    {pkg.tagline || pkg.description || 'A session tailored to you.'}
                  </p>

                  <div className="mt-auto flex gap-3 pt-5">
                    <Link
                      to="/book/$slug"
                      params={{ slug: pkg.slug }}
                      aria-label={`Book ${pkg.name}`}
                      className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-charcoal text-sm font-semibold text-ivory-100 hover:bg-ink ${focusRing}`}
                    >
                      Book now
                    </Link>
                    <Link
                      to="/dashboard/services/$slug"
                      params={{ slug: pkg.slug }}
                      aria-label={`View details for ${pkg.name}`}
                      className={`inline-flex min-h-11 items-center justify-center rounded-full border border-line px-5 text-sm font-semibold text-charcoal hover:border-champagne-400 ${focusRing}`}
                    >
                      Details
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <section className="flex flex-col items-start gap-5 rounded-3xl bg-ink p-6 text-ivory-100 sm:p-10 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-light text-ivory-50">Have something else in mind?</h2>
          <p className="mt-2 text-sm leading-6 text-ivory-300">
            Send your idea, preferred date and a reference image. The studio will reply with a custom quote.
          </p>
        </div>
        <ButtonLink to="/dashboard/special-request">Request a custom shoot</ButtonLink>
      </section>
    </div>
  );
}