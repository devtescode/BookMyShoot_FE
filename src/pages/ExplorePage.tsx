import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight, Check, Clock, Filter, Images, Search, X } from 'lucide-react';
import { useCategories, usePackages } from '@/lib/publicQueries';
import { PageHero } from '@/components/layout/PageHero';
import { PackageGridSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Pagination } from '@/components/ui/Pagination';
import { formatDuration, formatPrice } from '@/lib/format';
import type { Package, SortOption } from '@/lib/types';

const sortLabels: Record<SortOption, string> = {
  recommended: 'Recommended',
  newest: 'Newest first',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
};

const easeEditorial = [0.22, 1, 0.36, 1] as const;

function readInitialParam(name: string): string {
  return new URLSearchParams(window.location.search).get(name) ?? '';
}

function AvailabilityTag({ available, dark = false }: { available: boolean; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-wide2 ${
        dark ? 'text-ivory-200/80' : 'text-charcoal-700'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${available ? 'bg-success' : 'bg-error'}`}
      />
      {available ? 'Available to book' : 'Currently unavailable'}
    </span>
  );
}

function FeaturedSpread({ pkg, reduce }: { pkg: Package; reduce: boolean }) {
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduce ? 0 : 0.8, ease: easeEditorial }}
      className="group grid overflow-hidden border border-hairline bg-charcoal text-ivory-100 lg:grid-cols-12"
    >
      <div className="relative min-w-0 overflow-hidden bg-charcoal-800 lg:col-span-7">
        <div className="aspect-[4/3] w-full sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[560px]">
          {pkg.cover_image_url ? (
            <img
              src={pkg.cover_image_url}
              alt={pkg.name}
              loading="eager"
              className={`h-full w-full object-cover object-[50%_35%] transition-transform duration-700 ${
                reduce ? '' : 'group-hover:scale-105'
              }`}
            />
          ) : (
            <div className="h-full w-full bg-charcoal-700" />
          )}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal-950/55 via-transparent to-transparent"
        />
        <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2">
          <span className="border border-champagne-300/40 bg-charcoal-950/55 px-3 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-champagne-300 backdrop-blur-sm">
            {pkg.featured ? "Editor's pick" : 'In focus'}
          </span>
        </div>
        <p className="absolute bottom-5 left-5 text-[10px] uppercase tracking-wide4 text-ivory-100/75">
          01 / Featured session
        </p>
      </div>

      <div className="flex min-w-0 flex-col justify-between p-7 sm:p-10 lg:col-span-5 lg:p-12">
        <div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {pkg.categories && <p className="eyebrow">{pkg.categories.name}</p>}
            <AvailabilityTag available={pkg.available} dark />
          </div>

          <Link to="/packages/$slug" params={{ slug: pkg.slug }} className="group/title mt-5 block">
            <h3 className="font-display text-4xl font-light leading-[1.03] tracking-tightest text-ivory-100 transition-colors duration-300 group-hover/title:text-champagne-300 sm:text-5xl">
              {pkg.name}
            </h3>
          </Link>

          {pkg.tagline && (
            <p className="mt-4 font-display text-xl font-light italic leading-snug text-champagne-300/90">
              {pkg.tagline}
            </p>
          )}
          <p className="mt-5 line-clamp-4 max-w-md text-sm leading-relaxed text-ivory-200/70">
            {pkg.description}
          </p>

          {pkg.inclusions.length > 0 && (
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 border-t border-hairline pt-6">
              {pkg.inclusions.slice(0, 3).map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-2 text-[11px] text-ivory-200/75"
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-champagne-400" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-8 border-t border-hairline pt-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-wide4 text-stone">Session price</p>
              <p className="mt-1.5 font-display text-4xl font-medium tracking-tight text-ivory-100">
                {formatPrice(pkg.price_pence)}
              </p>
              <p className="mt-1 text-[11px] text-stone">
                Total price · {formatDuration(pkg.duration_minutes)} · {pkg.num_edited_photos} edited
                photos
              </p>
            </div>
            <Link
              to="/packages/$slug"
              params={{ slug: pkg.slug }}
              className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide2 text-champagne-300 transition-colors hover:text-champagne-200"
            >
              Full details <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6">
            {pkg.available ? (
              <Link
                to="/book/$slug"
                params={{ slug: pkg.slug }}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-champagne-400 px-7 text-[11px] font-semibold uppercase tracking-wide2 text-charcoal transition-colors duration-300 hover:bg-champagne-300"
              >
                Book this session <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-hairline px-7 text-[11px] font-medium uppercase tracking-wide2 text-stone">
                Temporarily unavailable
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function EditorialEntry({
  pkg,
  index,
  reduce,
}: {
  pkg: Package;
  index: number;
  reduce: boolean;
}) {
  const pattern = index % 4;
  const span = pattern === 0 || pattern === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
  const offset = pattern === 1 ? 'lg:mt-16' : pattern === 3 ? 'lg:mt-10' : '';
  const crop =
    pattern === 0
      ? 'aspect-[16/10]'
      : pattern === 1
        ? 'aspect-[3/4]'
        : pattern === 2
          ? 'aspect-[4/5]'
          : 'aspect-[16/11]';
  const focal = pattern === 1 || pattern === 2 ? 'object-[50%_30%]' : 'object-[50%_40%]';

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduce ? 0 : 0.7, ease: easeEditorial }}
      className={`group flex min-w-0 flex-col ${span} ${offset}`}
    >
      <Link
        to="/packages/$slug"
        params={{ slug: pkg.slug }}
        className={`relative block overflow-hidden bg-charcoal-700 ${crop}`}
      >
        {pkg.cover_image_url ? (
          <img
            src={pkg.cover_image_url}
            alt={pkg.name}
            loading="lazy"
            className={`h-full w-full object-cover ${focal} transition-transform duration-700 ${
              reduce ? '' : 'group-hover:scale-105'
            }`}
          />
        ) : (
          <div className="h-full w-full bg-charcoal-700" />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-editorial-fade opacity-30 transition-opacity duration-700 group-hover:opacity-10"
        />
        <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
          <span className="border border-ivory-100/25 bg-charcoal-950/55 px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-champagne-300 backdrop-blur-sm">
            {String(index + 2).padStart(2, '0')}
          </span>
          {pkg.featured && (
            <span className="border border-champagne-300/40 bg-charcoal-950/55 px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-champagne-300 backdrop-blur-sm">
              Featured
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
          <p className="eyebrow-dark">{pkg.categories?.name ?? 'Photography'}</p>
          <AvailabilityTag available={pkg.available} />
        </div>

        <Link to="/packages/$slug" params={{ slug: pkg.slug }} className="group/title mt-4 block">
          <h3 className="font-display text-3xl font-light leading-[1.08] tracking-tightest text-charcoal transition-colors duration-300 group-hover/title:text-champagne-600 sm:text-[2.35rem]">
            {pkg.name}
          </h3>
        </Link>

        {pkg.tagline && (
          <p className="mt-2 font-display text-lg font-light italic text-champagne-600">
            {pkg.tagline}
          </p>
        )}
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{pkg.description}</p>

        <div className="mb-6 mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] uppercase tracking-wide2 text-charcoal-600">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
            {formatDuration(pkg.duration_minutes)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Images className="h-3.5 w-3.5 text-champagne-600" aria-hidden="true" />
            {pkg.num_edited_photos} edited photos
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
          <div>
            <p className="text-[10px] uppercase tracking-wide4 text-muted">Total price</p>
            <p className="mt-1 font-display text-3xl font-medium tracking-tight text-charcoal">
              {formatPrice(pkg.price_pence)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/packages/$slug"
              params={{ slug: pkg.slug }}
              className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide2 text-charcoal-700 transition-colors hover:text-champagne-600"
            >
              Details <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {pkg.available ? (
              <Link
                to="/book/$slug"
                params={{ slug: pkg.slug }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-charcoal px-5 text-[11px] font-medium uppercase tracking-wide2 text-ivory-100 transition-colors duration-300 hover:bg-champagne-400 hover:text-charcoal"
              >
                Book <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-[11px] font-medium uppercase tracking-wide2 text-muted">
                Unavailable
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function ExplorePage() {
  const reduce = Boolean(useReducedMotion());
  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: packages, isLoading } = usePackages();

  const [search, setSearch] = useState(() => readInitialParam('q'));
  const [categorySlug, setCategorySlug] = useState(() => readInitialParam('category'));
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>('recommended');
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const pageSize = 6;

  const filtered = useMemo(() => {
    let list = [...(packages ?? [])];
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.tagline ?? '').toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    if (categorySlug) {
      list = list.filter((p) => p.categories?.slug === categorySlug);
    }
    const min = Number(minPrice) * 100;
    const max = Number(maxPrice) * 100;
    if (minPrice && !Number.isNaN(min)) list = list.filter((p) => p.price_pence >= min);
    if (maxPrice && !Number.isNaN(max) && max > 0) list = list.filter((p) => p.price_pence <= max);
    if (availableOnly) list = list.filter((p) => p.available);

    switch (sort) {
      case 'price_asc':
        list.sort((a, b) => a.price_pence - b.price_pence);
        break;
      case 'price_desc':
        list.sort((a, b) => b.price_pence - a.price_pence);
        break;
      case 'newest':
        list.sort((a, b) => b.sort_order - a.sort_order);
        break;
      default:
        list.sort((a, b) => a.sort_order - b.sort_order);
    }
    return list;
  }, [packages, search, categorySlug, minPrice, maxPrice, availableOnly, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters = Boolean(search || categorySlug || minPrice || maxPrice || availableOnly);

  const clearFilters = () => {
    setSearch('');
    setCategorySlug('');
    setMinPrice('');
    setMaxPrice('');
    setAvailableOnly(false);
    setPage(1);
  };

  const heroImage = useMemo(() => {
    const list = packages ?? [];
    return (
      list.find((p) => p.featured && p.cover_image_url) ?? list.find((p) => p.cover_image_url)
    )?.cover_image_url;
  }, [packages]);

  const categoryButtonClass = (active: boolean) =>
    `min-h-10 border px-4 py-2 text-xs font-medium transition-colors duration-300 ${
      active
        ? 'border-champagne-400 bg-charcoal text-ivory-100'
        : 'border-line bg-white/70 text-charcoal-700 hover:border-champagne-400 hover:text-charcoal'
    }`;

  const priceAndAvailability = (
    <div className="flex w-full flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
      <div className="min-w-0 flex-1 sm:max-w-[13rem]">
        <label
          htmlFor="explore-min-price"
          className="mb-2 block text-[10px] font-medium uppercase tracking-wide4 text-muted"
        >
          Min price (GBP)
        </label>
        <input
          id="explore-min-price"
          type="number"
          min={0}
          placeholder="Min"
          value={minPrice}
          onChange={(e) => {
            setMinPrice(e.target.value);
            setPage(1);
          }}
          className="min-h-11 w-full border border-line bg-white px-4 text-sm text-charcoal placeholder:text-muted/60 focus:border-champagne-400 focus:outline-none"
        />
      </div>
      <div className="min-w-0 flex-1 sm:max-w-[13rem]">
        <label
          htmlFor="explore-max-price"
          className="mb-2 block text-[10px] font-medium uppercase tracking-wide4 text-muted"
        >
          Max price (GBP)
        </label>
        <input
          id="explore-max-price"
          type="number"
          min={0}
          placeholder="Max"
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          className="min-h-11 w-full border border-line bg-white px-4 text-sm text-charcoal placeholder:text-muted/60 focus:border-champagne-400 focus:outline-none"
        />
      </div>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 border border-line bg-white px-4 text-xs font-medium uppercase tracking-wide2 text-charcoal-700">
        <input
          type="checkbox"
          checked={availableOnly}
          onChange={(e) => {
            setAvailableOnly(e.target.checked);
            setPage(1);
          }}
          className="h-4 w-4 shrink-0 accent-champagne-500"
        />
        Available to book only
      </label>
    </div>
  );

  const clearFiltersButton = (
    <button
      type="button"
      onClick={clearFilters}
      className="inline-flex min-h-10 shrink-0 items-center gap-2 text-xs font-medium uppercase tracking-wide2 text-error hover:underline"
    >
      <X className="h-4 w-4" aria-hidden="true" /> Clear all filters
    </button>
  );

  return (
    <div className="overflow-x-hidden">
      <PageHero
        eyebrow="01 / Explore"
        title={
          <>
            The art of <span className="italic font-light text-champagne-300">being seen</span>.
          </>
        }
        description="Browse every package by category, price and availability — then book the date that suits you."
        image={heroImage ?? undefined}
      >
        <div className="relative mt-9 max-w-xl">
          <Search
            className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-champagne-300/80"
            aria-hidden="true"
          />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search packages — wedding, portrait, birthday…"
            aria-label="Search packages"
            className="min-h-[52px] w-full rounded-full border border-ivory-100/25 bg-charcoal-950/55 py-4 pl-12 pr-12 text-sm text-ivory-100 placeholder:text-ivory-200/50 backdrop-blur-md focus:border-champagne-400 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ivory-200/70 transition-colors hover:text-champagne-300"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </PageHero>

      <section aria-label="Filter packages" className="border-b border-line bg-ivory">
        <div className="container-app py-7 sm:py-9">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow-dark">02 / Curate</p>
              <p className="mt-2 font-display text-2xl font-light tracking-tightest text-charcoal sm:text-3xl">
                Refine the collection
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs uppercase tracking-wide2 text-muted" aria-live="polite">
                {isLoading
                  ? 'Loading packages…'
                  : `${filtered.length} package${filtered.length === 1 ? '' : 's'} found`}
              </p>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="min-h-11 border border-line bg-white px-4 pr-8 text-xs font-medium uppercase tracking-wide2 text-charcoal focus:border-champagne-400 focus:outline-none"
                aria-label="Sort packages"
              >
                {Object.entries(sortLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
                className="inline-flex min-h-11 items-center gap-2 border border-line bg-white px-4 text-xs font-medium uppercase tracking-wide2 text-charcoal lg:hidden"
              >
                {filtersOpen ? (
                  <X className="h-4 w-4 text-champagne-600" aria-hidden="true" />
                ) : (
                  <Filter className="h-4 w-4 text-champagne-600" aria-hidden="true" />
                )}
                {filtersOpen ? 'Close' : 'Filters'}
                {!filtersOpen && (minPrice || maxPrice || availableOnly) && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-champagne-500"
                  />
                )}
              </button>
            </div>
          </div>

          <div className="mt-7 border-t border-line pt-6">
            <p className="mb-3 text-[10px] font-medium uppercase tracking-wide4 text-muted">
              Category
            </p>
            {categoriesLoading ? (
              <p className="text-sm text-muted">Loading…</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCategorySlug('');
                    setPage(1);
                  }}
                  aria-pressed={!categorySlug}
                  className={categoryButtonClass(!categorySlug)}
                >
                  All categories
                </button>
                {(categories ?? []).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCategorySlug(c.slug);
                      setPage(1);
                    }}
                    aria-pressed={categorySlug === c.slug}
                    className={categoryButtonClass(categorySlug === c.slug)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 hidden items-end gap-6 border-t border-line pt-6 lg:flex">
            {priceAndAvailability}
            {hasFilters && clearFiltersButton}
          </div>

          {filtersOpen && (
            <div className="mt-6 flex flex-col gap-5 border-t border-line pt-6 lg:hidden">
              {priceAndAvailability}
              {hasFilters && clearFiltersButton}
            </div>
          )}
        </div>
      </section>

      <section className="bg-ivory-50 pb-24 pt-14 sm:pt-20">
        <div className="container-app">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduce ? 0 : 0.7, ease: easeEditorial }}
            className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8 sm:mb-14"
          >
            <div>
              <p className="eyebrow-dark">03 / The collection</p>
              <h2 className="display-lg mt-4 text-charcoal">
                Sessions worth{' '}
                <span className="italic font-light text-champagne-600">remembering</span>
              </h2>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-muted">
              Every session is personally photographed and hand-edited, with transparent pricing and
              no hidden extras.
            </p>
          </motion.div>

          {isLoading ? (
            <PackageGridSkeleton count={6} />
          ) : paged.length === 0 ? (
            <EmptyState
              title="No packages match those filters"
              description="Try widening your price range or clearing the category filter."
              action={
                <button
                  onClick={clearFilters}
                  className="rounded-full bg-charcoal px-6 py-3 text-sm font-medium uppercase tracking-wide2 text-ivory-100"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <>
              <FeaturedSpread pkg={paged[0]} reduce={reduce} />
              {paged.length > 1 && (
                <div className="mt-14 grid grid-cols-1 gap-x-10 gap-y-16 lg:mt-20 lg:grid-cols-12 lg:items-start lg:gap-y-20">
                  {paged.slice(1).map((pkg, i) => (
                    <EditorialEntry key={pkg.id} pkg={pkg} index={i + 1} reduce={reduce} />
                  ))}
                </div>
              )}
              <Pagination page={safePage} pageCount={pageCount} onPageChange={setPage} />
            </>
          )}
        </div>
      </section>
    </div>
  );
}
