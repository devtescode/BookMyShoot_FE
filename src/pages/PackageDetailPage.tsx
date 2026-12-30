import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useRouterState } from '@tanstack/react-router';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Clock, Images, MapPin, Check, ArrowLeft, Heart, ArrowRight, ChevronLeft, ChevronRight, Camera } from 'lucide-react';
import { usePackageDetail, usePackages, useCategories } from '@/lib/publicQueries';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';
import { Lightbox, useImageViewer } from '@/components/Lightbox';

const PAGE_SIZE = 3;
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function ParallaxCoverImage({
  src,
  alt,
  reduceMotion,
}: {
  src: string;
  alt: string;
  reduceMotion: boolean | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);

  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <motion.div
        style={reduceMotion ? undefined : { y: imageY }}
        className="absolute inset-x-0 -top-[12%] h-[128%] will-change-transform"
      >
        <img src={src} alt={alt} className="h-full w-full object-cover object-[50%_35%]" />
      </motion.div>
    </div>
  );
}

export function PackageDetailPage() {
  const params = useParams({ strict: false }) as { slug?: string };
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const inDashboard = pathname.startsWith('/dashboard');
  const reduceMotion = useReducedMotion();
  const customer = useAuthStore((s) => s.customer);
  const { data: pkg, isLoading } = usePackageDetail(params.slug);
  const { data: allPackages } = usePackages();
  const { data: backendCategories } = useCategories();

  const { data: favourites } = useCustomerFavourites(inDashboard ? customer?.id : undefined);
  const toggleFavourite = useToggleFavourite(customer?.id);
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const heroRef = useRef<HTMLElement>(null);
  const { viewerProps, openViewer } = useImageViewer();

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
    for (const cat of backendCategories ?? []) {
      const name = cat.name?.trim();
      if (name) map.set(name.toLowerCase(), name);
    }
    for (const item of otherPackages) {
      const name = item.categories?.name?.trim();
      if (name) map.set(name.toLowerCase(), name);
    }
    return Array.from(map, ([value, label]) => ({ value, label }));
  }, [backendCategories, otherPackages]);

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
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blush-200 border-t-terracotta" />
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
  const openCover = () => {
    if (!pkg.cover_image_url) return;
    openViewer(
      [{
        id: pkg.id,
        image_url: pkg.cover_image_url,
        title: pkg.name,
        caption: pkg.tagline || pkg.categories?.name || undefined,
      }],
      0
    );
  };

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
      className={`inline-flex min-h-10 items-center gap-2 text-sm transition-colors ${
        inDashboard ? 'text-muted hover:text-terracotta' : 'text-cream/80 hover:text-honey-300'
      }`}
    >
      <ArrowLeft className="h-4 w-4" /> {inDashboard ? 'All services' : 'All packages'}
    </Link>
  );

  const cover = (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.8, ease: EASE }}
      className={`group relative min-w-0 overflow-hidden rounded-3xl border border-line bg-blush-100 shadow-card`}
    >
      <div className="aspect-[4/5] w-full overflow-hidden sm:aspect-[5/4]">
        {pkg.cover_image_url ? (
          <button
            type="button"
            onClick={openCover}
            aria-label={`View ${pkg.name} cover photo full size`}
            className="block h-full w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-terracotta"
          >
            <img
              src={pkg.cover_image_url}
              alt={pkg.name}
              className={`h-full w-full object-cover object-[50%_35%] ${
                reduceMotion ? '' : 'transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]'
              }`}
            />
          </button>
        ) : (
          <div className="flex h-full items-center justify-center bg-blush text-espresso/50">
            <Images className="h-10 w-10" strokeWidth={1} />
          </div>
        )}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/75 via-transparent to-transparent" />
      {pkg.cover_image_url && (
        <span className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-espresso shadow-card">
          <Images className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
          View photo
        </span>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 sm:p-7">
        <p className="eyebrow !text-honey-300">{pkg.categories?.name ?? 'Photography session'}</p>
        <p className="mt-2 max-w-xl font-display text-3xl font-light leading-tight text-cream sm:text-4xl">
          {pkg.name}
        </p>
      </div>
      {inDashboard && customer && (
        <button
          type="button"
          onClick={() => toggleFavourite.mutate({ packageId: pkg.id, favourited: saved })}
          className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-espresso shadow-card backdrop-blur transition-transform hover:scale-105"
          aria-label={saved ? `Remove ${pkg.name} from favourites` : `Save ${pkg.name} to favourites`}
          aria-pressed={saved}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-terracotta text-terracotta' : 'text-espresso'}`} />
        </button>
      )}
    </motion.div>
  );

  const details = (
    <motion.aside
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.75, ease: EASE }}
      className="min-w-0 overflow-hidden rounded-3xl border border-line bg-white text-espresso shadow-card lg:sticky lg:top-24"
    >
      <div className="border-b border-line px-6 py-7 sm:px-8 sm:py-9">
        <div className="flex flex-wrap items-center gap-2">
          {pkg.categories && (
            <span className="rounded-full border border-blush-300 bg-blush-100 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide4 text-terracotta">
              {pkg.categories.name}
            </span>
          )}
          {pkg.featured && (
            <span className="rounded-full bg-terracotta px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide4 text-white">
              Featured
            </span>
          )}
        </div>
        <p className="eyebrow-dark mt-7">Session price</p>
        <p className="mt-2 font-display text-5xl font-light tracking-tightest text-espresso sm:text-6xl">
          {formatPrice(pkg.price_pence)}
        </p>
        <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="lg" className="mt-7 w-full">
          Book this package <ArrowRight className="h-4 w-4" />
        </ButtonLink>
      </div>

      <div className="border-b border-line px-6 py-6 sm:px-8">
        <div className="divide-y divide-line">
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
              <span className="inline-flex items-center gap-2.5 text-xs uppercase tracking-wide2 text-muted">
                <stat.icon className="h-3.5 w-3.5 text-terracotta" />
                {stat.label}
              </span>
              <span className="text-right text-sm font-medium text-espresso">{stat.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-7 sm:px-8 sm:py-8">
        <p className="eyebrow-dark">What's included</p>
        <ul className="mt-5 space-y-3.5">
          {pkg.inclusions.map((inc) => (
            <li key={inc} className="flex items-start gap-3 text-sm leading-6 text-espresso/85">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" />
              {inc}
            </li>
          ))}
        </ul>
      </div>
    </motion.aside>
  );

  const showcase = (
    <div className="min-w-0 space-y-8 sm:space-y-10">
      {cover}

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduceMotion ? 0 : 0.7, ease: EASE }}
        className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8"
      >
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-terracotta" />
          <p className="eyebrow-dark">About this session</p>
        </div>
      <p className="mt-5 max-w-2xl font-sans text-base font-normal leading-relaxed text-espresso sm:text-lg">
  {pkg.description}
</p>
        {pkg.tagline && (
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">{pkg.tagline}</p>
        )}
      </motion.div>
    </div>
  );

  const categoryCounts = new Map<string, number>();
  for (const item of otherPackages) {
    const key = (item.categories?.name || '').trim().toLowerCase();
    if (key) categoryCounts.set(key, (categoryCounts.get(key) ?? 0) + 1);
  }
  const activeCategoryLabel = category === 'all' ? 'All sessions' : (categories.find((x) => x.value === category)?.label ?? 'Category');

  const relatedSection = (
    <section className={inDashboard ? 'mt-2 pt-6 sm:pt-8' : 'bg-cream py-16 sm:py-24'}>
      <div className={inDashboard ? 'min-w-0' : 'container-app'}>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: EASE }}
          className="p-2 sm:p-4"
        >
          <div className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-terracotta" />
                <p className="eyebrow-dark">Explore more sessions</p>
              </div>
              <h2 className="mt-4 font-display text-4xl font-light tracking-tightest text-espresso sm:text-5xl">Browse by category</h2>
              <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
                Find the right session style for you. Pick a category to see matching packages.
              </p>
            </div>
            <div className="rounded-2xl border border-blush-300 bg-blush-100 px-4 py-3 shadow-card">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Showing</p>
              <p className="mt-1 text-sm font-medium text-espresso">
                <span className="font-display text-2xl font-light">{filteredPackages.length}</span>{' '}
                {filteredPackages.length === 1 ? 'session' : 'sessions'} in <span className="text-terracotta">{activeCategoryLabel}</span>
              </p>
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Shoot type / category</p>
            <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-2 sm:flex-wrap" role="tablist" aria-label="Package categories">
              <button
                type="button"
                role="tab"
                aria-selected={category === 'all'}
                onClick={() => chooseCategory('all')}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-5 text-sm font-medium transition-all ${
                  category === 'all'
                    ? 'border-terracotta/40 bg-blush text-espresso shadow-sm'
                    : 'border-line bg-white text-espresso hover:border-terracotta/40 hover:bg-blush-100'
                }`}
              >
                <span>All</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${category === 'all' ? 'bg-white text-terracotta' : 'bg-blush-100 text-espresso'}`}>
                  {otherPackages.length}
                </span>
              </button>
              {categories.map((item) => {
                const count = categoryCounts.get(item.value) ?? 0;
                const active = category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => chooseCategory(item.value)}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-5 text-sm font-medium transition-all ${
                      active
                        ? 'border-terracotta/40 bg-blush text-espresso shadow-sm'
                        : 'border-line bg-white text-espresso hover:border-terracotta/40 hover:bg-blush-100'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${active ? 'bg-white text-terracotta' : 'bg-blush-100 text-espresso'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {pageItems.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush text-terracotta">
                <Camera className="h-6 w-6" />
              </div>
              <p className="mt-4 font-display text-2xl font-light text-espresso">
                {category === 'all' ? 'No other sessions yet' : `No sessions in ${activeCategoryLabel}`}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                {category === 'all' ? 'More packages will appear here when the studio adds them.' : 'Try another category to discover more available sessions.'}
              </p>
              {category !== 'all' && (
                <button type="button" onClick={() => chooseCategory('all')} className="mt-5 inline-flex min-h-11 items-center rounded-full border border-line bg-white px-5 text-sm font-semibold text-espresso hover:border-terracotta/50 hover:bg-blush-100">
                  View all sessions
                </button>
              )}
            </div>
          ) : (
            <div className="mt-8 grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
              {pageItems.map((item) => (
                <Link
                  key={item.id}
                  to={inDashboard ? '/dashboard/services/$slug' : '/packages/$slug'}
                  params={{ slug: item.slug }}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-blush-100">
                    {item.cover_image_url ? (
                      <img
                        src={item.cover_image_url}
                        alt={item.name}
                        loading="lazy"
                        className={`h-full w-full object-cover object-[50%_35%] ${reduceMotion ? '' : 'transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]'}`}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted">
                        <Camera className="h-8 w-8" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
                      <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide2 text-espresso shadow-sm backdrop-blur-sm">
                        {item.categories?.name ?? 'Session'}
                      </span>
                      {item.featured && (
                        <span className="rounded-full bg-terracotta px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide2 text-white shadow-sm">
                          Featured
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="font-display text-2xl font-light leading-tight text-espresso">{item.name}</h3>
                      <span className="shrink-0 font-display text-2xl text-espresso">{formatPrice(item.price_pence)}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">
                      {item.tagline || item.description || 'A session tailored to you.'}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-medium uppercase tracking-wide2 text-espresso/75">
                      <span className="rounded-full bg-blush-100 px-3 py-1.5">{formatDuration(item.duration_minutes)}</span>
                      <span className="rounded-full bg-blush-100 px-3 py-1.5">{item.num_edited_photos} edited photos</span>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm font-semibold text-espresso">
                      <span>View details</span>
                      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-blush-100 text-terracotta transition-colors group-hover:bg-terracotta group-hover:text-white ${reduceMotion ? '' : 'transition-transform duration-300 group-hover:translate-x-0.5'}`}>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {filteredPackages.length > 0 && (
            <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Session pages">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-espresso transition-colors hover:border-terracotta/50 hover:bg-blush-100 disabled:cursor-not-allowed disabled:opacity-40"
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
                  className={`inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold transition-colors ${
                    number === currentPage
                      ? 'bg-terracotta text-white'
                      : 'border border-line bg-white text-espresso hover:border-terracotta/50 hover:bg-blush-100'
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
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-espresso transition-colors hover:border-terracotta/50 hover:bg-blush-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </motion.div>
      </div>
    </section>
  );

  const hero = (
    <section
      ref={heroRef}
      className="film-grain relative flex min-h-[82svh] items-end overflow-hidden border-b border-espresso bg-espresso"
    >
      {pkg.cover_image_url ? (
        <ParallaxCoverImage src={pkg.cover_image_url} alt={pkg.name} reduceMotion={reduceMotion} />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(224,169,109,0.14),transparent_60%)]"
        />
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-hero-vignette" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(43,29,22,0.72)_100%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-espresso/85 via-espresso/45 to-espresso/15" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-honey-300/50 to-transparent"
      />

      <div className="container-app relative z-10 pb-14 pt-36 sm:pb-20 sm:pt-44">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease: EASE }}
          className="min-w-0"
        >
          {backLink}
          <div className="mt-10 flex flex-wrap items-center gap-2">
            {pkg.categories && (
              <span className="border border-ivory-100/25 rounded-full bg-espresso/55 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide4 text-honey-300 backdrop-blur-sm">
                {pkg.categories.name}
              </span>
            )}
            {pkg.featured && (
              <span className="rounded-full bg-terracotta px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide4 text-white">
                Featured
              </span>
            )}
          </div>
          <h1 className="display-xl mt-6 max-w-4xl text-balance text-cream [text-shadow:0_2px_24px_rgba(11,11,10,0.5)]">
            {pkg.name}
          </h1>
          {pkg.tagline && (
            <p className="mt-5 max-w-2xl font-display text-xl font-light italic leading-snug text-honey-300 sm:text-2xl">
              {pkg.tagline}
            </p>
          )}
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-hairline pt-5 text-xs uppercase tracking-wide2 text-cream/85">
            <span className="inline-flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-terracotta" />
              {formatDuration(pkg.duration_minutes)}
            </span>
            <span className="inline-flex items-center gap-2">
              <Images className="h-3.5 w-3.5 text-terracotta" />
              {pkg.num_edited_photos} edited photos
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-terracotta" />
              Manchester &amp; nearby
            </span>
          </div>
          {pkg.cover_image_url && (
            <button
              type="button"
              onClick={openCover}
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-cream/25 bg-espresso/45 px-4 py-2.5 text-xs font-medium uppercase tracking-wide2 text-cream backdrop-blur-sm transition-colors duration-300 hover:border-honey-300 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300"
            >
              <Images className="h-3.5 w-3.5 text-honey-300" aria-hidden="true" />
              View cover photo
            </button>
          )}
        </motion.div>
      </div>
    </section>
  );

  if (inDashboard) {
    return (
      <div className="space-y-8 sm:space-y-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {backLink}
            <p className="eyebrow-dark mt-5">Service details</p>
            <h1 className="mt-3 font-display text-4xl font-light tracking-tightest text-espresso sm:text-5xl">{pkg.name}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
              Review what is included, then explore more sessions by category below.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-espresso shadow-sm">
              {formatPrice(pkg.price_pence)}
            </span>
          </div>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-10">
          {showcase}
          {details}
        </div>
        {relatedSection}
        <Lightbox {...viewerProps} />
      </div>
    );
  }

  return (
    <div className="overflow-x-hidden bg-cream text-espresso">
      {hero}
      <section className="container-app grid items-start gap-12 py-16 sm:py-24 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.72fr)] lg:gap-16 lg:py-28">
        {showcase}
        {details}
      </section>
      {relatedSection}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-5 py-3 shadow-[0_-8px_24px_rgba(43,29,22,0.06)] backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide4 text-muted">Session price</p>
            <p className="font-display text-xl font-light text-espresso">{formatPrice(pkg.price_pence)}</p>
          </div>
          <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="md" className="shrink-0">
            Book this package <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
      <div className="h-20 lg:hidden" aria-hidden="true" />
      <Lightbox {...viewerProps} />
    </div>
  );
}
