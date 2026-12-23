import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useRouterState } from '@tanstack/react-router';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Clock, Images, MapPin, Check, ArrowLeft, Heart, ArrowRight, ChevronLeft, ChevronRight, Camera } from 'lucide-react';
import { usePackageDetail, usePackages, useGallery } from '@/lib/publicQueries';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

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
  const { data: gallery } = useGallery();
  const { data: favourites } = useCustomerFavourites(inDashboard ? customer?.id : undefined);
  const toggleFavourite = useToggleFavourite(customer?.id);
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const heroRef = useRef<HTMLElement>(null);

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

  const showcaseImages = useMemo(() => {
    const all = gallery ?? [];
    const name = (pkg?.categories?.name ?? '').trim().toLowerCase();
    const matched = name
      ? all.filter((g) => (g.category_label || g.categories?.name || '').trim().toLowerCase() === name)
      : [];
    return (matched.length > 0 ? matched : all)
      .filter((g) => Boolean(g.image_url))
      .slice(0, 2);
  }, [gallery, pkg?.categories?.name]);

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
      className={`inline-flex min-h-10 items-center gap-2 text-sm transition-colors ${
        inDashboard ? 'text-muted hover:text-charcoal' : 'text-ivory-200/70 hover:text-champagne-300'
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
      className={`group relative min-w-0 overflow-hidden bg-ivory-200 ${inDashboard ? '' : 'shadow-luxury'}`}
    >
      <div className="aspect-[4/5] w-full overflow-hidden sm:aspect-[5/4]">
        {pkg.cover_image_url ? (
          <img
            src={pkg.cover_image_url}
            alt={pkg.name}
            className={`h-full w-full object-cover object-[50%_35%] ${
              reduceMotion ? '' : 'transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]'
            }`}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-charcoal-800 text-stone">
            <Images className="h-10 w-10" strokeWidth={1} />
          </div>
        )}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/65 via-transparent to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
        <p className="font-display text-lg font-light italic text-ivory-100 sm:text-xl">
          {pkg.categories?.name ?? 'The session'}
        </p>
        <span className="eyebrow shrink-0">01</span>
      </div>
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

  const details = (
    <motion.aside
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.75, ease: EASE }}
      className="min-w-0 border border-hairline bg-charcoal text-ivory-100 lg:sticky lg:top-24"
    >
      <div className="border-b border-hairline px-6 py-7 sm:px-8 sm:py-9">
        <div className="flex flex-wrap items-center gap-2">
          {pkg.categories && (
            <span className="border border-hairline px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-champagne-300">
              {pkg.categories.name}
            </span>
          )}
          {pkg.featured && (
            <span className="bg-champagne-400 px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-charcoal">
              Featured
            </span>
          )}
        </div>
        <p className="eyebrow mt-7">Session price</p>
        <p className="mt-2 font-display text-5xl font-light tracking-tightest text-ivory-100 sm:text-6xl">
          {formatPrice(pkg.price_pence)}
        </p>
        <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="lg" className="mt-7 w-full">
          Book this package <ArrowRight className="h-4 w-4" />
        </ButtonLink>
      </div>

      <div className="border-b border-hairline px-6 py-6 sm:px-8">
        <div className="divide-y divide-hairline">
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
              <span className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-wide2 text-stone">
                <stat.icon className="h-3.5 w-3.5 text-champagne-300" />
                {stat.label}
              </span>
              <span className="text-right text-sm font-medium text-ivory-100">{stat.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-7 sm:px-8 sm:py-8">
        <p className="eyebrow">What's included</p>
        <ul className="mt-5 space-y-3.5">
          {pkg.inclusions.map((inc) => (
            <li key={inc} className="flex items-start gap-3 text-sm leading-6 text-ivory-200/85">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-champagne-300" />
              {inc}
            </li>
          ))}
        </ul>
      </div>
    </motion.aside>
  );

  const showcase = (
    <div className="min-w-0 space-y-10 sm:space-y-14">
      {cover}

      {showcaseImages.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-12 sm:gap-7">
          {showcaseImages.map((img, i) => (
            <motion.figure
              key={img.id}
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : i * 0.08, ease: EASE }}
              className={`group min-w-0 ${i === 0 ? 'sm:col-span-7' : 'sm:col-span-5 sm:mt-14'}`}
            >
              <div className={`overflow-hidden bg-ivory-200 ${i === 0 ? 'aspect-[4/5]' : 'aspect-[3/4]'}`}>
                <img
                  src={img.image_url}
                  alt={img.title}
                  loading="lazy"
                  className={`h-full w-full object-cover object-[50%_35%] ${
                    reduceMotion ? '' : 'transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]'
                  }`}
                />
              </div>
              <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-line pt-3">
                <span className="font-display text-lg font-light text-charcoal">{img.title}</span>
                <span className="text-[10px] uppercase tracking-wide2 text-muted">
                  {img.category_label ?? img.categories?.name ?? 'Portfolio'}
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      )}

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduceMotion ? 0 : 0.7, ease: EASE }}
        className="border-t border-line pt-8"
      >
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-champagne-600" />
          <p className="eyebrow-dark">02 — The experience</p>
        </div>
        <p className="mt-6 max-w-2xl font-display text-2xl font-light leading-[1.4] text-charcoal sm:text-3xl">
          {pkg.description}
        </p>
      </motion.div>
    </div>
  );

  const relatedSection = (
    <section className={inDashboard ? 'border-t border-line pt-10' : 'bg-white py-16 sm:py-24'}>
      <div className={inDashboard ? 'min-w-0' : 'container-app'}>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: EASE }}
          className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6"
        >
          <div>
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-champagne-600" />
              <p className="eyebrow-dark">03 — Continue exploring</p>
            </div>
            <h2 className="display-md mt-4 text-charcoal">Browse by category</h2>
          </div>
          {filteredPackages.length > 0 && (
            <p className="text-[11px] uppercase tracking-wide2 text-muted">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredPackages.length)} of {filteredPackages.length}
            </p>
          )}
        </motion.div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Package categories">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => chooseCategory('all')}
            className={`min-h-11 shrink-0 border px-5 text-[11px] font-medium uppercase tracking-wide2 transition-all ${
              category === 'all'
                ? 'border-charcoal bg-charcoal text-ivory-100'
                : 'border-line bg-ivory-50 text-charcoal-700 hover:border-champagne-400 hover:text-charcoal'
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
              className={`min-h-11 shrink-0 border px-5 text-[11px] font-medium uppercase tracking-wide2 transition-all ${
                category === item.value
                  ? 'border-charcoal bg-charcoal text-ivory-100'
                  : 'border-line bg-ivory-50 text-charcoal-700 hover:border-champagne-400 hover:text-charcoal'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {pageItems.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title={category === 'all' ? 'No other sessions yet' : 'No sessions in this category'}
              description={category === 'all' ? 'More packages will show up here when the studio adds them.' : 'Choose another category to see more packages.'}
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((item, index) => (
              <Link
                key={item.id}
                to={inDashboard ? '/dashboard/services/$slug' : '/packages/$slug'}
                params={{ slug: item.slug }}
                className="group block min-w-0"
              >
                <div className={`relative overflow-hidden bg-ivory-200 ${index % 2 === 1 ? 'aspect-[5/4]' : 'aspect-[4/5]'}`}>
                  {item.cover_image_url ? (
                    <img
                      src={item.cover_image_url}
                      alt={item.name}
                      loading="lazy"
                      className={`h-full w-full object-cover object-[50%_35%] ${
                        reduceMotion ? '' : 'transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]'
                      }`}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted">
                      <Camera className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="mt-4 border-t border-line pt-4">
                  <p className="eyebrow-dark">{item.categories?.name ?? 'Session'}</p>
                  <div className="mt-2 flex items-start justify-between gap-3">
                    <h3 className="font-display text-2xl font-light leading-tight text-charcoal">{item.name}</h3>
                    <span className="shrink-0 font-display text-xl font-medium text-charcoal">{formatPrice(item.price_pence)}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 text-[11px] uppercase tracking-wide2 text-muted">
                    <span>{formatDuration(item.duration_minutes)} · {item.num_edited_photos} edited photos</span>
                    <ArrowRight className={`h-4 w-4 shrink-0 text-champagne-600 ${reduceMotion ? '' : 'transition-transform duration-500 group-hover:translate-x-0.5'}`} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {filteredPackages.length > 0 && (
          <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Session pages">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-charcoal transition-colors hover:border-champagne-400 disabled:cursor-not-allowed disabled:opacity-40"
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
                    ? 'bg-charcoal text-ivory-100'
                    : 'border border-line bg-white text-charcoal hover:border-champagne-400'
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
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-charcoal transition-colors hover:border-champagne-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        )}
      </div>
    </section>
  );

  const hero = (
    <section
      ref={heroRef}
      className="film-grain relative flex min-h-[82svh] items-end overflow-hidden border-b border-hairline bg-ink"
    >
      {pkg.cover_image_url ? (
        <ParallaxCoverImage src={pkg.cover_image_url} alt={pkg.name} reduceMotion={reduceMotion} />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(199,167,122,0.12),transparent_60%)]"
        />
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-hero-vignette" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(11,11,10,0.72)_100%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/45 to-ink/15" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-champagne-400/40 to-transparent"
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
              <span className="border border-ivory-100/25 bg-charcoal-950/40 px-3 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-champagne-300 backdrop-blur-sm">
                {pkg.categories.name}
              </span>
            )}
            {pkg.featured && (
              <span className="bg-champagne-400 px-3 py-1.5 text-[9px] font-medium uppercase tracking-wide4 text-charcoal">
                Featured
              </span>
            )}
          </div>
          <h1 className="display-xl mt-6 max-w-4xl text-balance text-ivory-100 [text-shadow:0_2px_24px_rgba(11,11,10,0.5)]">
            {pkg.name}
          </h1>
          {pkg.tagline && (
            <p className="mt-5 max-w-2xl font-display text-xl font-light italic leading-snug text-champagne-300 sm:text-2xl">
              {pkg.tagline}
            </p>
          )}
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-hairline pt-5 text-[11px] uppercase tracking-wide2 text-ivory-200/75">
            <span className="inline-flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-champagne-300" />
              {formatDuration(pkg.duration_minutes)}
            </span>
            <span className="inline-flex items-center gap-2">
              <Images className="h-3.5 w-3.5 text-champagne-300" />
              {pkg.num_edited_photos} edited photos
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-champagne-300" />
              Manchester &amp; nearby
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );

  if (inDashboard) {
    return (
      <div className="space-y-8">
        {backLink}
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-12">
          {showcase}
          {details}
        </div>
        {relatedSection}
      </div>
    );
  }

  return (
    <div className="overflow-x-hidden bg-ivory text-charcoal">
      {hero}
      <section className="container-app grid items-start gap-12 py-16 sm:py-24 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.72fr)] lg:gap-16 lg:py-28">
        {showcase}
        {details}
      </section>
      {relatedSection}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-ink/95 px-5 py-3 backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-wide4 text-stone">Session price</p>
            <p className="font-display text-xl font-light text-ivory-100">{formatPrice(pkg.price_pence)}</p>
          </div>
          <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="md" className="shrink-0">
            Book this package <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
      <div className="h-20 lg:hidden" aria-hidden="true" />
    </div>
  );
}
