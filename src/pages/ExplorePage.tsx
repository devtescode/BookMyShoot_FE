import { useMemo, useState } from 'react';
import { Filter, X } from 'lucide-react';
import { useCategories, usePackages } from '@/lib/publicQueries';
import { PackageCard } from '@/components/PackageCard';
import { PageHero } from '@/components/layout/PageHero';
import { PackageGridSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Pagination } from '@/components/ui/Pagination';
import type { SortOption } from '@/lib/types';

const sortLabels: Record<SortOption, string> = {
  recommended: 'Recommended',
  newest: 'Newest first',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
};

function readInitialParam(name: string): string {
  return new URLSearchParams(window.location.search).get(name) ?? '';
}

export function ExplorePage() {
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

  const filterPanel = (
    <div className="space-y-8">
      <div>
        <h3 className="eyebrow mb-4">Category</h3>
        <div className="space-y-2">
          <button
            onClick={() => { setCategorySlug(''); setPage(1); }}
            className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${!categorySlug ? 'bg-charcoal text-ivory-100' : 'text-charcoal-700 hover:bg-ivory-200'}`}
          >
            All categories
          </button>
          {(categories ?? []).map((c) => (
            <button
              key={c.id}
              onClick={() => { setCategorySlug(c.slug); setPage(1); }}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${categorySlug === c.slug ? 'bg-charcoal text-ivory-100' : 'text-charcoal-700 hover:bg-ivory-200'}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="eyebrow mb-4">Price (GBP)</h3>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={0}
            placeholder="Min"
            value={minPrice}
            onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm focus:border-champagne-400 focus:outline-none"
          />
          <span className="text-muted">—</span>
          <input
            type="number"
            min={0}
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm focus:border-champagne-400 focus:outline-none"
          />
        </div>
      </div>
      <label className="flex items-center gap-3 text-sm text-charcoal-700">
        <input
          type="checkbox"
          checked={availableOnly}
          onChange={(e) => { setAvailableOnly(e.target.checked); setPage(1); }}
          className="h-4 w-4 rounded border-line accent-champagne-500"
        />
        Available to book only
      </label>
      {hasFilters && (
        <button
          onClick={clearFilters}
          className="inline-flex items-center gap-2 text-sm font-medium text-error hover:underline"
        >
          <X className="h-4 w-4" /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      <PageHero
        eyebrow="Explore"
        title="Find your perfect photoshoot"
        description="Browse every package by category, price and availability — then book the date that suits you."
      >
        <div className="relative mt-9 max-w-xl">
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search packages — wedding, portrait, birthday…"
            className="w-full rounded-full border border-ivory-100/20 bg-ivory-100/5 py-4 px-6 text-sm text-ivory-100 placeholder:text-ivory-200/40 backdrop-blur focus:border-champagne-400 focus:outline-none"
          />
        </div>
      </PageHero>

      <section className="py-16">
        <div className="container-app">
          <div className="mb-8 flex items-center justify-between gap-4">
            <p className="text-sm text-muted">
              {isLoading ? 'Loading packages…' : `${filtered.length} package${filtered.length === 1 ? '' : 's'} found`}
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setFiltersOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-medium text-charcoal lg:hidden"
              >
                <Filter className="h-4 w-4" /> Filters
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="rounded-full border border-line bg-white px-4 py-2.5 text-sm text-charcoal focus:border-champagne-400 focus:outline-none"
                aria-label="Sort packages"
              >
                {Object.entries(sortLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {filtersOpen && (
            <div className="mb-10 rounded-2xl border border-line bg-white p-6 shadow-card lg:hidden">
              {filterPanel}
            </div>
          )}

          <div className="flex gap-12">
            <aside className="hidden w-64 shrink-0 lg:block">
              <div className="sticky top-28 rounded-2xl border border-line bg-white p-6 shadow-card">
                {categoriesLoading ? <p className="text-sm text-muted">Loading…</p> : filterPanel}
              </div>
            </aside>

            <div className="min-w-0 flex-1">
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
                  <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
                    {paged.map((pkg, i) => (
                      <PackageCard key={pkg.id} pkg={pkg} index={i} />
                    ))}
                  </div>
                  <Pagination page={safePage} pageCount={pageCount} onPageChange={setPage} />
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
