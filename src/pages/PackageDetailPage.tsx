import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useRouterState } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Clock, Images, MapPin, Check, ArrowLeft, Heart, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { usePackageDetail, usePackages } from '@/lib/publicQueries';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

const PAGE_SIZE = 3;

export function PackageDetailPage() {
  const params = useParams({ strict: false }) as { slug?: string };
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const inDashboard = pathname.startsWith('/dashboard');
  const reduceMotion = useReducedMotion();
  const customer = useAuthStore((s) => s.customer);
  const { data: pkg, isLoading } = usePackageDetail(params.slug);
  const { data: allPackages } = usePackages();
  const { data: favourites } = useCustomerFavourites(inDashboard ? customer?.id : undefined);
  const toggleFavourite = useToggleFavourite(customer?.id);
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setCategory('all');
    setPage(1);
  }, [params.slug]);

  const otherPackages = useMemo(
    () => (allPackages ?? []).filter((p) => p.available && p.slug !== params.slug),
    [allPackages, params.slug],
  );

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of otherPackages) {
      const name = item.categories?.name?.trim();
      if (name) map.set(name.toLowerCase(), name);
    }
    return Array.from(map, ([value, label]) => ({ value, label }));
  }, [otherPackages]);

  const filteredPackages = useMemo(() => {
    if (category === 'all') return otherPackages;
    return otherPackages.filter((item) => (item.categories?.name || '').trim().toLowerCase() === category);
  }, [otherPackages, category]);

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredPackages.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center ${inDashboard ? 'py-24' : 'min-h-screen pt-20'}`}>
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-ivory-300 border-t-champagne-500" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className={inDashboard ? 'py-10' : 'pt-40'}>
        <div className={inDashboard ? '' : 'container-app pb-24'}>
          <EmptyState
            title="Package not found"
            description="This package may have been removed or renamed."
            action={<ButtonLink to={inDashboard ? '/dashboard/services' : '/packages'}>Browse all packages</ButtonLink>}
          />
        </div>
      </div>
    );
  }

  const saved = (favourites ?? []).some((f) => f.package_id === pkg.id);

  const chooseCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const stats = [
    { icon: Clock, label: 'Duration', value: formatDuration(pkg.duration_minutes) },
    { icon: Images, label: 'Edits', value: `${pkg.num_edited_photos} photos` },
    { icon: MapPin, label: 'Location', value: 'Manchester & nearby' },
  ];

  const backLink = (
    <Link
      to={inDashboard ? '/dashboard/services' : '/packages'}
      className={`inline-flex items-center gap-2 text-sm transition-colors ${
        inDashboard ? 'text-muted hover:text-charcoal' : 'text-ivory-200/70 hover:text-champagne-300'
      }`}
    >
      <ArrowLeft className="h-4 w-4" /> {inDashboard ? 'All services' : 'All packages'}
    </Link>
  );

  const details = (
    <div className="flex flex-col gap-5">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-[28px] border border-line bg-white p-6 shadow-card sm:p-8"
      >
        <div className="flex flex-wrap items-center gap-2">
          {pkg.categories && (
            <span className="rounded-full bg-ivory-100 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal-700">
              {pkg.categories.name}
            </span>
          )}
          {pkg.featured && (
            <span className="rounded-full bg-champagne-400 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal">
              Featured
            </span>
          )}
        </div>

        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl">
          {pkg.name}
        </h1>
        {pkg.tagline && <p className="mt-3 text-base leading-7 text-muted">{pkg.tagline}</p>}

        <div className="mt-6 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Session price</p>
            <p className="mt-1 font-display text-3xl font-semibold text-charcoal">{formatPrice(pkg.price_pence)}</p>
          </div>
          <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="lg" className="w-full sm:w-auto">
            Book this package <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-ivory-50 px-4 py-3.5 ring-1 ring-line/80">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                <stat.icon className="h-3.5 w-3.5 text-champagne-600" />
                {stat.label}
              </div>
              <p className="mt-1.5 text-sm font-medium text-charcoal">{stat.value}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-sm leading-7 text-charcoal-700">{pkg.description}</p>
      </motion.div>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="rounded-[28px] border border-line bg-white p-6 shadow-card sm:p-8"
      >
        <h2 className="font-display text-xl font-semibold text-charcoal">What's included</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {pkg.inclusions.map((inc) => (
            <li key={inc} className="flex items-start gap-2.5 rounded-xl bg-ivory-50 px-3.5 py-3 text-sm text-charcoal-700 ring-1 ring-line/70">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              {inc}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );

  const cover = (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={`relative overflow-hidden bg-ivory-200 ${
        inDashboard
          ? 'rounded-[28px] border border-line shadow-card lg:sticky lg:top-24'
          : 'rounded-[28px] shadow-luxury'
      }`}
    >
      {pkg.cover_image_url ? (
        <img src={pkg.cover_image_url} alt={pkg.name} className="aspect-[4/5] w-full object-cover" />
      ) : (
        <div className="flex aspect-[4/5] items-center justify-center text-muted">
          <Images className="h-10 w-10" />
        </div>
      )}
      {inDashboard && customer && (
        <button
          type="button"
          onClick={() => toggleFavourite.mutate({ packageId: pkg.id, favourited: saved })}
          className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-charcoal shadow-sm backdrop-blur transition-transform hover:scale-105"
          aria-label={saved ? `Remove ${pkg.name} from favourites` : `Save ${pkg.name} to favourites`}
          aria-pressed={saved}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-error text-error' : 'text-charcoal'}`} />
        </button>
      )}
    </motion.div>
  );

  const relatedSection = (
    <section className={inDashboard ? 'pt-2' : 'bg-white py-16'}>
      <div className={inDashboard ? '' : 'container-app'}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne-700">More sessions</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-charcoal sm:text-3xl">Browse by category</h2>
          </div>
          {filteredPackages.length > 0 && (
            <p className="text-xs text-muted">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredPackages.length)} of {filteredPackages.length}
            </p>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Package categories">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => chooseCategory('all')}
            className={`shrink-0 rounded-full px-4 py-2.5 text-[12px] font-medium transition-all ${
              category === 'all'
                ? 'bg-charcoal text-ivory-100 shadow-sm'
                : 'border border-line bg-white text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'
            }`}
          >
            All
          </button>
          {categories.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={category === item.value}
              onClick={() => chooseCategory(item.value)}
              className={`shrink-0 rounded-full px-4 py-2.5 text-[12px] font-medium transition-all ${
                category === item.value
                  ? 'bg-charcoal text-ivory-100 shadow-sm'
                  : 'border border-line bg-white text-charcoal-700 hover:border-champagne-300 hover:text-charcoal'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {pageItems.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={category === 'all' ? 'No other sessions yet' : 'No sessions in this category'}
              description={category === 'all' ? 'More packages will show up here when the studio adds them.' : 'Choose another category to see more packages.'}
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((item) => (
              <Link
                key={item.id}
                to={inDashboard ? '/dashboard/services/$slug' : '/packages/$slug'}
                params={{ slug: item.slug }}
                className="group overflow-hidden rounded-[24px] border border-line bg-white shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-ivory-200">
                  {item.cover_image_url ? (
                    <img src={item.cover_image_url} alt={item.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted">
                      <Images className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{item.categories?.name ?? 'Session'}</p>
                  <div className="mt-1 flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg font-semibold text-charcoal">{item.name}</h3>
                    <span className="shrink-0 text-sm font-semibold text-charcoal">{formatPrice(item.price_pence)}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted">{formatDuration(item.duration_minutes)} · {item.num_edited_photos} edited photos</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {filteredPackages.length > 0 && (
          <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Session pages">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-charcoal transition-colors hover:border-champagne-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {pageNumbers.map((number) => (
              <button
                key={number}
                type="button"
                onClick={() => setPage(number)}
                aria-label={`Page ${number}`}
                aria-current={number === currentPage ? 'page' : undefined}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                  number === currentPage
                    ? 'bg-charcoal text-ivory-100 shadow-sm'
                    : 'border border-line bg-white text-charcoal hover:border-champagne-300'
                }`}
              >
                {number}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-charcoal transition-colors hover:border-champagne-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        )}
      </div>
    </section>
  );

  if (inDashboard) {
    return (
      <div className="space-y-6">
        {backLink}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
          {cover}
          {details}
        </div>
        {relatedSection}
      </div>
    );
  }

  return (
    <div>
      <section className="bg-charcoal pb-14 pt-36 sm:pt-40">
        <div className="container-app">{backLink}</div>
      </section>
      <section className="container-app -mt-8 grid items-start gap-8 pb-16 lg:grid-cols-2">
        {cover}
        {details}
      </section>
      {relatedSection}
    </div>
  );
}
