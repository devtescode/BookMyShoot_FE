import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Camera, Heart, Images, LayoutGrid, List, Search } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Lightbox, useImageViewer } from '@/components/Lightbox';
import { usePackages, useCategories } from '@/lib/publicQueries';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { EmptyState, PackageGridSkeleton } from '@/components/ui/Feedback';

type Sort = 'newest' | 'featured' | 'price-asc' | 'price-desc' | 'duration';
type View = 'grid' | 'list';

const PAGE_SIZE = 4;

const SHOOT_TYPES = [
  'Portrait session',
  'Couple / engagement',
  'Family',
  'Birthday / celebration',
  'Maternity',
  'Brand / content',
  'Event coverage',
  'Wedding',
  'Newborn',
  'Corporate headshots',
  'Product / commercial',
  'Other (custom)',
];

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';
const chip = (active: boolean) =>
  `min-h-11 rounded-full border px-4 text-sm transition-colors ${focusRing} ${active ? 'border-blush-300 bg-blush text-espresso' : 'border-line bg-white text-espresso hover:border-terracotta hover:text-terracotta'
  }`;

export function DashboardServicesPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: packages, isLoading, isError, refetch } = usePackages();
  const { data: categoryList } = useCategories();
  const { data: favourites } = useCustomerFavourites(customer?.id);
  const toggleFavourite = useToggleFavourite(customer?.id);
  const { viewerProps, openViewer } = useImageViewer();

  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('newest');
  const [view, setView] = useState<View>(() => {
    try {
      return localStorage.getItem('packages-view') === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  const changeView = (next: View) => {
    setView(next);
    try {
      localStorage.setItem('packages-view', next);
    } catch {
      // Storage can be blocked; the view still changes.
    }
  };

  const available = (packages ?? []).filter((p) => p.available);
  const favouriteIds = new Set((favourites ?? []).map((f) => f.package_id));
  const savedCount = available.filter((p) => favouriteIds.has(p.id)).length;

  // Keys are lower case, so differences in capitals don't split a category.
  const categories = new Map<string, string>();
  for (const name of [...SHOOT_TYPES, ...(categoryList ?? []).map((c) => c.name), ...available.map((p) => p.categories?.name)]) {
    if (name?.trim()) categories.set(name.trim().toLowerCase(), name.trim());
  }

  const q = query.trim().toLowerCase();
  const items = available
    .filter(
      (p) =>
        (category === 'all' ||
          (category === 'other (custom)'
            ? !SHOOT_TYPES.slice(0, -1).some((type) => p.name.trim().toLowerCase() === type.toLowerCase())
            : p.categories?.name?.trim().toLowerCase() === category || p.name.trim().toLowerCase() === category)) &&
        (!savedOnly || favouriteIds.has(p.id)) &&
        (!q || [p.name, p.tagline, p.description, p.categories?.name].some((t) => t?.toLowerCase().includes(q))),
    )
    .sort((a, b) => {
      if (sort === 'price-asc') return a.price_pence - b.price_pence;
      if (sort === 'price-desc') return b.price_pence - a.price_pence;
      if (sort === 'duration') return a.duration_minutes - b.duration_minutes;
      if (sort === 'featured') return Number(b.featured) - Number(a.featured);
      return (b.created_at ?? '').localeCompare(a.created_at ?? '');
    });

  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const photoItems = visible
    .filter((pkg) => pkg.cover_image_url)
    .map((pkg) => ({
      id: pkg.id,
      image_url: pkg.cover_image_url!,
      title: pkg.name,
      caption: pkg.tagline || (pkg.categories?.name ?? undefined),
    }));
  const goTo = (n: number) => {
    setPage(n);
    window.scrollTo({ top: 0 });
  };

  const clearFilters = () => {
    setPage(1);
    setQuery('');
    setCategory('all');
    setSavedOnly(false);
  };

  const list = view === 'list';

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-espresso">Photoshoot packages</h1>
          <p className="text-sm text-muted">Pick a session in Manchester or on location.</p>
        </div>
        <ButtonLink to="/dashboard/special-request" size="sm" variant="secondary">Request a custom shoot</ButtonLink>
      </header>

      <div className="flex flex-col gap-2 md:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search packages</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search packages"
            className={`min-h-11 w-full rounded-full border border-line bg-white pl-11 pr-4 text-base text-espresso placeholder:text-muted focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 sm:text-sm ${focusRing}`}
          />
        </label>

        <div className="flex items-center gap-2">
          <select
            aria-label="Sort packages"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as Sort);
              setPage(1);
            }}
            className={`h-12 w-full min-w-0 appearance-none rounded-xl border border-line bg-white px-4 pr-10 text-base font-normal text-charcoal outline-none sm:w-48 sm:text-sm ${focusRing}`}
          >
            <option value="newest">Newest</option>
            <option value="featured">Featured first</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
            <option value="duration">Shortest first</option>
          </select>

          <div role="group" aria-label="Layout" className="flex shrink-0 gap-1 rounded-2xl border border-line bg-white p-1">
            {([['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']] as const).map(([value, Icon, label]) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={view === value}
                onClick={() => changeView(value)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${focusRing} ${view === value ? 'bg-blush text-terracotta' : 'text-muted hover:bg-blush-100'
                  }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by shoot type">
        {[['all', 'All'] as const, ...Array.from(categories)].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={category === key} onClick={() => { setCategory(key); setPage(1); }} className={chip(category === key)}>
            {label}
          </button>
        ))}
        <button type="button" aria-pressed={savedOnly} onClick={() => { setSavedOnly((v) => !v); setPage(1); }} className={`${chip(savedOnly)} flex items-center gap-1.5`}>
          <Heart className="h-4 w-4" aria-hidden="true" /> Saved ({savedCount})
        </button>
      </div>

      {isLoading ? (
        <PackageGridSkeleton count={6} />
      ) : isError ? (
        <EmptyState title="We couldn’t load the packages" description="Please try again in a moment." action={<Button onClick={() => refetch()}>Try again</Button>} />
      ) : available.length === 0 ? (
        <EmptyState icon={<Camera className="h-6 w-6" />} title="No packages yet" description="New photography packages will appear here soon." />
      ) : items.length === 0 ? (
        <EmptyState title="No packages match" description="Try another search or shoot type." action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} />
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {items.length} {items.length === 1 ? 'package' : 'packages'}
          </p>
          <ul className={list ? 'space-y-3' : 'grid gap-1 sm:grid-cols-2 xl:grid-cols-4'}>
            {visible.map((pkg) => {
              const saved = favouriteIds.has(pkg.id);
              return (
                <li key={pkg.id} className={`flex min-w-0 overflow-hidden rounded-md border border-line bg-white shadow-card ${list ? 'flex-col sm:flex-row' : 'flex-col'}`}>
                  <div className={`relative shrink-0 bg-ivory-200 ${list ? 'h-44 sm:h-auto sm:min-h-40 sm:w-48' : 'aspect-[4/3]'}`}>
                    {pkg.cover_image_url ? (
                      <button
                        type="button"
                        aria-label={`View ${pkg.name} photo full size`}
                        onClick={() => {
                          const idx = photoItems.findIndex((item) => item.id === pkg.id);
                          openViewer(photoItems, idx >= 0 ? idx : 0);
                        }}
                        className="group/img absolute inset-0 block h-full w-full cursor-zoom-in text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-terracotta"
                      >
                        <img
                          src={pkg.cover_image_url}
                          alt={pkg.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover/img:scale-105 motion-reduce:transform-none"
                        />
                      </button>
                    ) : (
                      <Camera className="absolute inset-0 m-auto h-8 w-8 text-terracotta" strokeWidth={1.25} aria-hidden="true" />
                    )}
                    {pkg.featured && (
                      <span className="pointer-events-none absolute left-2 top-2 z-10 rounded-full bg-terracotta px-2.5 py-1 text-xs font-semibold text-white shadow-card">Featured</span>
                    )}
                    <button
                      type="button"
                      disabled={toggleFavourite.isPending}
                      onClick={() => toggleFavourite.mutate({ packageId: pkg.id, favourited: saved })}
                      aria-label={saved ? `Remove ${pkg.name} from saved` : `Save ${pkg.name}`}
                      aria-pressed={saved}
                      className={`absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-card disabled:opacity-60 ${focusRing}`}
                    >
                      <Heart className={`h-4 w-4 ${saved ? 'fill-error text-error' : 'text-charcoal'}`} aria-hidden="true" />
                    </button>
                    {pkg.cover_image_url && (
                      <span className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-espresso shadow-card">
                        <Images className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                        View photo
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="min-w-0 text-base font-semibold text-charcoal">{pkg.name}</h2>
                      <p className="shrink-0 text-base font-semibold text-charcoal">{formatPrice(pkg.price_pence)}</p>
                    </div>
                    <p className="text-xs text-muted">
                      {pkg.categories?.name ? `${pkg.categories.name}, ` : ''}
                      {formatDuration(pkg.duration_minutes)}, {pkg.num_edited_photos} edited {pkg.num_edited_photos === 1 ? 'photo' : 'photos'}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">{pkg.tagline || pkg.description || 'A session tailored to you.'}</p>
                    <div className={`mt-auto flex gap-2 pt-3 ${list ? 'sm:justify-end' : ''}`}>
                      <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="sm" className={list ? 'flex-1 sm:flex-none' : 'flex-1'}>
                        Book now
                      </ButtonLink>
                      <ButtonLink to="/dashboard/services/$slug" params={{ slug: pkg.slug }} size="sm" variant="secondary">
                        Details
                      </ButtonLink>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {pages > 1 && (
            <nav aria-label="Package pages" className="flex items-center justify-between gap-3">
              <Button variant="ghost" size="sm" disabled={current === 1} onClick={() => goTo(current - 1)}>Previous</Button>
              <p className="text-sm text-muted">Page {current} of {pages}</p>
              <Button variant="ghost" size="sm" disabled={current === pages} onClick={() => goTo(current + 1)}>Next</Button>
            </nav>
          )}
        </>
      )}
      <Lightbox {...viewerProps} />
    </div>
  );
}
