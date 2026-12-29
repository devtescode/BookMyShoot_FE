import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Star, Aperture } from 'lucide-react';
import { useBusinessSettings, useCategories, useGallery, usePackages, useApprovedReviews, useTestimonials } from '@/lib/publicQueries';
import { Lightbox } from '@/components/Lightbox';
import { GallerySkeleton } from '@/components/ui/Feedback';
import { formatDuration, formatPrice } from '@/lib/format';
import type { Review } from '@/lib/types';

const ease = [0.22, 1, 0.36, 1] as const;

export function HomePage() {
  const reduce = useReducedMotion();
  const { data: categories } = useCategories();
  const { data: gallery } = useGallery();
  const { data: packages } = usePackages();
  const { data: testimonials } = useTestimonials();
  const { data: reviewData } = useApprovedReviews();
  const { data: settings } = useBusinessSettings();
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [quoteIndex, setQuoteIndex] = useState(0);

  const reviews = (reviewData ?? []) as Review[];
  const galleryItems = gallery ?? [];
  const availablePackages = (packages ?? []).filter((pkg) => pkg.available);
  const featuredPackages = availablePackages.filter((pkg) => pkg.featured);
  const showcasePackages = (featuredPackages.length ? featuredPackages : availablePackages).slice(0, 6);
  const pricingPackages = (featuredPackages.length ? featuredPackages : availablePackages).slice(0, 4);
  const categoryItems = categories ?? [];
  const location = settings?.business_location || 'Manchester, United Kingdom';

  const heroImage = galleryItems.find((item) => item.featured) ?? galleryItems[0];
  const closingImage = galleryItems.find((item) => item.id !== heroImage?.id) ?? heroImage;
  const gallerySpread = galleryItems.slice(0, 9);

  const quotes = useMemo(() => {
    const fromReviews = reviews
      .filter((review) => review.body?.trim())
      .map((review) => ({
        id: review.id,
        quote: review.body,
        name: review.customers
          ? `${review.customers.first_name} ${review.customers.last_name}`.trim()
          : 'Client',
        meta: review.packages?.name ?? null,
        rating: review.rating,
      }));
    if (fromReviews.length) return fromReviews.slice(0, 6);
    return (testimonials ?? []).map((item) => ({
      id: item.id,
      quote: item.quote,
      name: item.author_name,
      meta: item.author_location,
      rating: item.rating,
    }));
  }, [reviews, testimonials]);

  const activeQuote = quotes[quoteIndex] ?? quotes[0];

  const ratingFor = (packageId: string) => {
    const matched = reviews.filter((review) => review.package_id === packageId);
    if (!matched.length) return null;
    return matched.reduce((sum, review) => sum + review.rating, 0) / matched.length;
  };

  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.8, delay, ease },
        };

  return (
    <div className="bg-cream text-espresso">
      {/* ───────────────────────── HERO — split editorial ───────────────────────── */}
      <section className="grid min-h-[100svh] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Copy side */}
        <div className="order-2 flex flex-col justify-end px-5 pb-12 pt-12 sm:px-8 lg:order-1 lg:px-14 lg:pb-20 lg:pt-36">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease }}
            className="flex items-center gap-4 text-xs font-medium uppercase tracking-wide4 text-terracotta"
          >
            <Aperture className="h-4 w-4" aria-hidden="true" />
            The art of being seen
          </motion.p>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.28, ease }}
            className="display-hero mt-8 max-w-[13ch] text-espresso"
          >
            Every Frame Tells{' '}
            <span className="font-display italic font-light text-terracotta">Your Story.</span>
          </motion.h1>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.5, ease }}
            className="mt-9 flex items-start gap-5"
          >
            <span className="mt-3 hidden h-px w-16 shrink-0 bg-terracotta/70 sm:block" aria-hidden="true" />
            <p className="max-w-md text-[15px] leading-8 text-muted">
              A cinematic photography house in {location}. Portraits, celebrations and quiet details —
              discovered, curated and booked in minutes.
            </p>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.68, ease }}
            className="mt-11 flex flex-col gap-4 sm:flex-row"
          >
            <Link
              to="/explore"
              className="group inline-flex min-h-13 items-center justify-center gap-3 bg-terracotta px-8 py-4 text-xs font-semibold uppercase tracking-wide2 text-white transition-all duration-300 hover:bg-terracotta-600"
            >
              Discover Your Shoot
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <Link
              to="/gallery"
              className="inline-flex min-h-13 items-center justify-center gap-3 border border-line bg-white px-8 py-4 text-xs font-semibold uppercase tracking-wide2 text-espresso transition-colors duration-300 hover:border-terracotta hover:bg-blush-100 hover:text-terracotta"
            >
              Explore Our Gallery
            </Link>
          </motion.div>

          {/* Editorial index row */}
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.9, ease }}
            className="mt-14 flex flex-wrap items-center gap-x-10 gap-y-4 border-t border-line pt-7 text-xs uppercase tracking-wide3 text-muted"
          >
            <span>{location}</span>
            <span className="hidden sm:inline">Est. photography house</span>
            <a
              href="#statement"
              className="inline-flex items-center gap-3 text-terracotta transition-colors hover:text-terracotta-600"
            >
              <span className="relative flex h-10 w-px items-end overflow-hidden bg-line">
                <motion.span
                  className="block h-3.5 w-px bg-terracotta"
                  animate={reduce ? undefined : { y: [8, -12] }}
                  transition={reduce ? undefined : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                />
              </span>
              Scroll
            </a>
          </motion.div>
        </div>

        {/* Image side */}
        <div className="relative order-1 min-h-[64svh] overflow-hidden lg:order-2 lg:min-h-[100svh]">
          <motion.div
            className="absolute inset-0"
            initial={reduce ? false : { clipPath: 'inset(12% 9% 12% 9%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            transition={{ duration: 1.35, ease }}
          >
            {heroImage ? (
              <motion.img
                src={heroImage.image_url}
                alt={heroImage.title}
                decoding="async"
                fetchPriority="high"
                initial={reduce ? false : { scale: 1.12 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.7, ease }}
                className="h-full w-full object-cover object-[50%_38%]"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-espresso-600 via-espresso to-espresso-900" />
            )}
          </motion.div>

          {/* Cinematic vignette + grain */}
          <div className="pointer-events-none absolute inset-0 bg-hero-vignette" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 film-grain" aria-hidden="true" />

          {/* Frame caption */}
          {heroImage && (
            <motion.figure
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 1.1, ease }}
              className="absolute bottom-6 left-6 max-w-[260px] border border-white/15 bg-espresso/65 p-5 backdrop-blur-md sm:bottom-10 sm:left-10"
            >
              <figcaption>
                <p className="text-xs font-semibold uppercase tracking-wide3 text-honey-300">
                  {heroImage.categories?.name || heroImage.category_label || 'Studio frame'}
                </p>
                <p className="mt-2.5 font-display text-2xl leading-none text-cream">{heroImage.title}</p>
                {heroImage.caption && (
                  <p className="mt-2 text-xs leading-5 text-cream/80">{heroImage.caption}</p>
                )}
              </figcaption>
            </motion.figure>
          )}

          {/* Corner frame marks */}
          <span className="pointer-events-none absolute right-8 top-24 hidden h-16 w-16 border-r border-t border-honey-300/60 lg:block" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-8 right-8 hidden h-16 w-16 border-b border-r border-honey-300/60 lg:block" aria-hidden="true" />
        </div>
      </section>

      {/* ───────────────────────── 01 · EDITORIAL INTRODUCTION ───────────────────────── */}
      <section id="statement" className="film-grain bg-cream py-24 text-espresso sm:py-32 lg:py-40">
        <div className="container-app grid items-end gap-14 lg:grid-cols-12">
          <motion.div {...reveal()} className="lg:col-span-7">
            <p className="eyebrow-dark">01 — Introduction</p>
            <h2 className="display-xl mt-7 text-espresso">
              We don&apos;t just take photographs.
              <span className="mt-4 block font-display font-light italic text-terracotta">
                We preserve the feeling.
              </span>
            </h2>
            <div className="mt-10 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
              <p className="text-[15px] leading-8 text-muted">
                BookMyShoot is a photography house built for people who want to be remembered well.
                Every session is directed, lit and edited with an editorial eye.
              </p>
              <p className="text-[15px] leading-8 text-muted">
                Browse the collection, meet the work, choose your date — the studio handles the rest.
                From first frame to final edit, nothing is left to chance.
              </p>
            </div>
            <Link
              to="/about"
              className="group mt-9 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-wide2 text-terracotta hover:text-terracotta-600"
            >
              Our story
              <ArrowUpRight className="h-4 w-4 text-terracotta transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </motion.div>

          <motion.div {...reveal(0.12)} className="lg:col-span-5 lg:-mb-20">
            <div className="relative overflow-hidden bg-blush-200">
              {gallerySpread[1] ? (
                <img
                  src={gallerySpread[1].image_url}
                  alt={gallerySpread[1].title}
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover"
                />
              ) : (
                <div className="aspect-[4/5]" />
              )}
              <span className="absolute left-4 top-4 bg-espresso/75 px-3 py-1.5 text-xs uppercase tracking-wide3 text-honey-300 backdrop-blur-sm">
                Frame 02
              </span>
            </div>
            <p className="mt-5 max-w-xs text-sm leading-7 text-muted">
              A Manchester studio for portraits, celebrations, and the quiet details that make a story
              feel like yours.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ───────────────────────── 02 · PHOTOGRAPHY SHOWCASE ───────────────────────── */}
      <section className="film-grain bg-white py-24 sm:py-32">
        <div className="container-app">
          <div className="flex flex-col gap-6 border-b border-line pb-10 sm:flex-row sm:items-end sm:justify-between">
            <motion.div {...reveal()}>
              <p className="eyebrow-dark">02 — Selected frames</p>
              <h2 className="display-lg mt-5 text-espresso">
                Light, held <span className="font-display italic font-light text-terracotta">still.</span>
              </h2>
            </motion.div>
            <Link
              to="/gallery"
              className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide2 text-terracotta hover:text-terracotta-600"
            >
              Open the gallery
              <ArrowUpRight className="h-4 w-4 text-terracotta transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          {!gallery ? (
            <div className="mt-12">
              <GallerySkeleton count={6} />
            </div>
          ) : gallerySpread.length === 0 ? (
            <p className="mt-12 text-sm text-muted">The gallery is being curated.</p>
          ) : (
            <div className="mt-14 grid gap-5 md:grid-cols-12">
              {/* Dominant feature frame */}
              <motion.button
                type="button"
                {...reveal()}
                onClick={() => setLightbox(0)}
                className="group relative col-span-12 overflow-hidden md:col-span-7"
              >
                <div className="aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10]">
                  <img
                    src={gallerySpread[0].image_url}
                    alt={gallerySpread[0].title}
                    loading="eager"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                <span className="pointer-events-none absolute inset-0 image-veil" aria-hidden="true" />
                <span className="absolute bottom-6 left-6 text-left">
                  <span className="block text-xs uppercase tracking-wide3 text-honey-300">Featured</span>
                  <span className="mt-2 block font-display text-3xl text-cream sm:text-4xl">
                    {gallerySpread[0].title}
                  </span>
                </span>
              </motion.button>

              {/* Supporting frames, mixed ratios */}
              {gallerySpread.slice(1, 5).map((image, index) => (
                <motion.button
                  key={image.id}
                  type="button"
                  {...reveal(0.06 * (index + 1))}
                  onClick={() => setLightbox(index + 1)}
                  className={`group relative overflow-hidden ${
                    index === 0 ? 'col-span-6 md:col-span-5' : ''
                  } ${index === 1 ? 'col-span-6 md:col-span-5 md:mt-16' : ''} ${
                    index === 2 ? 'col-span-6 md:col-span-4' : ''
                  } ${index === 3 ? 'col-span-6 md:col-span-3 md:mt-16' : ''}`}
                >
                  <div className={`w-full overflow-hidden ${index % 2 === 0 ? 'aspect-[4/5]' : 'aspect-square'}`}>
                    <img
                      src={image.image_url}
                      alt={image.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                  </div>
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/75 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
                  <span className="absolute bottom-4 left-4 font-display text-lg text-cream opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                    {image.title}
                  </span>
                </motion.button>
              ))}
            </div>
          )}
        </div>
        <Lightbox images={gallerySpread} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />
      </section>

            {/* Shoot type / category section */}
      <section className="bg-blush-100 py-20 text-espresso sm:py-28">
        <div className="container-app">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <motion.div {...reveal()}>
              <p className="eyebrow-dark">03 / Shoot types</p>
              <h2 className="display-lg mt-5 max-w-xl text-espresso">Choose your shoot type.</h2>
              <p className="mt-3 max-w-lg text-sm leading-7 text-muted">
                Explore sessions by shoot type and category to find the right style for your photoshoot.
              </p>
            </motion.div>
            <Link
              to="/explore"
              className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide2 text-terracotta hover:text-terracotta-600"
            >
              All shoot types
              <ArrowUpRight className="h-4 w-4 text-terracotta transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          {categoryItems.length === 0 ? (
            <p className="mt-12 text-sm text-muted">
              Shoot types will appear here as soon as the studio publishes them.
            </p>
          ) : (
            <>
              <p className="mt-10 text-[11px] font-medium uppercase tracking-wide2 text-muted md:hidden">
                Swipe to browse shoot types
              </p>
              <div className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 md:mt-12 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
                {categoryItems.map((category, index) => (
                  <motion.div key={category.id} {...reveal(index * 0.04)} className="w-[78vw] max-w-[300px] shrink-0 snap-start md:w-auto md:max-w-none">
                    <Link to="/explore" search={{ category: category.slug }} className="group block h-full">
                      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-blush-300">
                        {category.cover_image_url ? (
                          <img
                            src={category.cover_image_url}
                            alt={category.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="flex h-full items-end p-6">
                            <span className="font-display text-4xl text-espresso/20">{category.name}</span>
                          </div>
                        )}
                        <span className="pointer-events-none absolute inset-0 image-veil" aria-hidden="true" />
                        <div className="absolute inset-x-0 bottom-0 p-5 text-cream sm:p-6">
                          <p className="text-[10px] font-semibold uppercase tracking-wide3 text-honey-300">
                            Shoot type · {String(index + 1).padStart(2, '0')}
                          </p>
                          <h3 className="display-md mt-2 text-cream">{category.name}</h3>
                          <p className="mt-3 line-clamp-3 max-w-sm text-sm leading-6 text-cream/85">
                            {category.description || `Explore ${category.name} sessions and book a shoot.`}
                          </p>
                          <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide3 text-honey-300">
                            Explore shoot type
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* ───────────────────────── 04 · FEATURED SESSIONS ───────────────────────── */}
      <section className="film-grain overflow-hidden bg-cream py-24 sm:py-32">
        <div className="container-app">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <motion.div {...reveal()}>
              <p className="eyebrow-dark">04 — Sessions</p>
              <h2 className="display-lg mt-5 max-w-2xl text-espresso">
                Work you can <span className="font-display italic font-light text-terracotta">book.</span>
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-7 text-muted">
                Live sessions from the catalogue — speciality, duration and starting price, exactly as
                the studio publishes them.
              </p>
            </motion.div>
            <Link to="/packages" className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide2 text-terracotta hover:text-terracotta-600">
              View all
              <ArrowUpRight className="h-4 w-4 text-terracotta transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          {showcasePackages.length === 0 ? (
            <p className="mt-12 text-sm text-muted">Packages will appear here once they are published.</p>
          ) : (
            <div className="mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-4 sm:px-8 lg:px-14">
              {showcasePackages.map((pkg) => {
                const rating = ratingFor(pkg.id);
                return (
                  <article key={pkg.id} className="w-[78vw] shrink-0 snap-start sm:w-[380px]">
                    <Link to="/packages/$slug" params={{ slug: pkg.slug }} className="group block">
                      <div className="overflow-hidden bg-blush-200">
                        {pkg.cover_image_url ? (
                          <img
                            src={pkg.cover_image_url}
                            alt={pkg.name}
                            loading="lazy"
                            className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="aspect-[3/4]" />
                        )}
                      </div>
                      <div className="mt-5 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="font-display text-3xl leading-none text-espresso">{pkg.name}</h3>
                          <p className="mt-2 text-xs uppercase tracking-wide2 text-muted">
                            {pkg.categories?.name || 'Session'} · {location}
                          </p>
                        </div>
                        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-terracotta transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm text-muted">
                        <span>{rating ? `${rating.toFixed(1)} rating` : 'New session'}</span>
                        <span className="font-medium text-terracotta">From {formatPrice(pkg.price_pence)}</span>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ───────────────────────── 05 · GALLERY MOSAIC ───────────────────────── */}
      <section className="bg-ivory-50 py-24 text-charcoal sm:py-32">
        <div className="container-app">
          <div className="flex items-end justify-between gap-6 border-t border-line pt-12">
            <motion.div {...reveal()}>
              <p className="eyebrow-dark">05 — Portfolio</p>
              <h2 className="display-lg mt-5 text-charcoal">Frames, not thumbnails.</h2>
            </motion.div>
            <Link to="/gallery" className="hidden text-xs font-semibold uppercase tracking-wide2 sm:inline-flex sm:items-center sm:gap-2">
              Open gallery <ArrowUpRight className="h-4 w-4 text-champagne-600" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12">
            {!gallery ? (
              <GallerySkeleton count={6} />
            ) : gallerySpread.length === 0 ? (
              <p className="text-sm text-muted">The gallery is being curated.</p>
            ) : (
              <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
                {gallerySpread.map((image, index) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setLightbox(index)}
                    className="group relative mb-4 block w-full break-inside-avoid overflow-hidden text-left"
                  >
                    <img
                      src={image.image_url}
                      alt={image.title}
                      loading="lazy"
                      className={`w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${
                        index % 5 === 0 ? 'aspect-[3/4]' : index % 5 === 1 ? 'aspect-[4/3]' : index % 5 === 2 ? 'aspect-[5/4]' : 'aspect-[4/5]'
                      }`}
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 to-transparent p-4 text-ivory-100 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <span className="font-display text-2xl">{image.title}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <Lightbox images={gallerySpread} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />
      </section>

      {/* ───────────────────────── 06 · BOOKING PROCESS ───────────────────────── */}
      <section id="experience" className="film-grain bg-ink py-24 sm:py-32">
        <div className="container-app grid gap-14 lg:grid-cols-12">
          <motion.div {...reveal()} className="lg:col-span-4">
            <p className="eyebrow">06 — The process</p>
            <h2 className="display-lg mt-5 text-ivory-100">
              Three quiet <span className="font-display italic font-light text-champagne-300">steps.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-stone">
              No back-and-forth, no guesswork. The whole experience is designed to feel effortless.
            </p>
            <Link
              to="/packages"
              className="group mt-9 inline-flex min-h-13 items-center gap-3 bg-champagne-400 px-8 py-4 text-xs font-semibold uppercase tracking-wide2 text-ink transition-all duration-300 hover:bg-champagne-300"
            >
              Book a shoot
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </motion.div>

          <ol className="divide-y divide-hairline border-y border-hairline lg:col-span-8">
            {[
              ['01', 'Explore', 'Find the session whose work matches your vision — filter by category, price and availability.'],
              ['02', 'Select', 'Choose your package, pick the date and time that suits you, and tell us where to meet.'],
              ['03', 'Confirm', 'Review the transparent price, pay securely, and arrive to a shoot that is already prepared for you.'],
            ].map(([number, title, text]) => (
              <li key={number} className="grid gap-3 py-9 sm:grid-cols-12 sm:items-baseline">
                <span className="font-display text-3xl text-champagne-400 sm:col-span-2">{number}</span>
                <h3 className="display-md text-ivory-100 uppercase sm:col-span-4">{title}</h3>
                <p className="text-sm leading-7 text-stone sm:col-span-6">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────────────────── 07 · PRICING ───────────────────────── */}
      <section className="bg-ivory py-24 text-charcoal sm:py-32">
        <div className="container-app">
          <div className="flex flex-col gap-4 border-t border-line pt-12 sm:flex-row sm:items-end sm:justify-between">
            <motion.div {...reveal()}>
              <p className="eyebrow-dark">07 — Investment</p>
              <h2 className="display-lg mt-5 text-charcoal">Clear pricing.</h2>
            </motion.div>
            <Link to="/packages" className="text-xs font-semibold uppercase tracking-wide2">
              Full collection
            </Link>
          </div>

          {pricingPackages.length === 0 ? (
            <p className="mt-12 text-sm text-muted">Pricing will be published with the next collection.</p>
          ) : (
            <ul className="mt-12 border-t border-line">
              {pricingPackages.map((pkg) => (
                <li key={pkg.id} className="grid gap-6 border-b border-line py-9 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-4">
                    <h3 className="display-md text-charcoal">{pkg.name}</h3>
                    <p className="mt-3 text-sm text-muted">{pkg.categories?.name || pkg.tagline}</p>
                    <p className="mt-4 font-display text-3xl">{formatPrice(pkg.price_pence)}</p>
                    <p className="mt-1 text-xs uppercase tracking-wide2 text-muted">
                      {formatDuration(pkg.duration_minutes)} · {pkg.num_edited_photos} edited photos
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-sm leading-6 text-charcoal-600 lg:col-span-5">
                    {pkg.inclusions.slice(0, 5).map((item) => (
                      <li key={item} className="flex gap-3">
                        <span className="mt-2 h-1 w-1 shrink-0 bg-champagne-500" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="lg:col-span-3 lg:text-right">
                    <Link
                      to="/book/$slug"
                      params={{ slug: pkg.slug }}
                      className="inline-flex min-h-13 items-center justify-center bg-ink px-7 py-4 text-xs font-semibold uppercase tracking-wide2 text-ivory-100 transition-colors hover:bg-charcoal-700"
                    >
                      Book this package
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ───────────────────────── 08 · TESTIMONIALS ───────────────────────── */}
      <section className="film-grain bg-charcoal py-24 sm:py-32">
        <div className="container-app">
          <motion.div {...reveal()}>
            <p className="eyebrow">08 — Kind words</p>
          </motion.div>
          {!activeQuote ? (
            <h2 className="display-md mt-6 max-w-3xl text-stone">
              Client words will appear here once reviews are published.
            </h2>
          ) : (
            <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-end">
              <blockquote className="lg:col-span-8">
                <p className="font-display text-[clamp(2rem,4.4vw,4.4rem)] font-light italic leading-[1.06] tracking-editorial text-ivory-100">
                  “{activeQuote.quote}”
                </p>
              </blockquote>
              <div className="lg:col-span-4">
                <div className="flex gap-1.5" aria-label={`${activeQuote.rating} out of 5`}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star
                      key={index}
                      className={`h-3.5 w-3.5 ${index < activeQuote.rating ? 'fill-champagne-400 text-champagne-400' : 'text-ivory-100/20'}`}
                    />
                  ))}
                </div>
                <p className="mt-5 font-display text-2xl text-ivory-100">{activeQuote.name}</p>
                {activeQuote.meta && (
                  <p className="mt-1.5 text-xs uppercase tracking-wide3 text-stone">{activeQuote.meta}</p>
                )}
                {quotes.length > 1 && (
                  <div className="mt-9 flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Previous review"
                      onClick={() => setQuoteIndex((index) => (index - 1 + quotes.length) % quotes.length)}
                      className="inline-flex h-12 w-12 items-center justify-center border border-hairline text-ivory-200 transition-colors hover:border-champagne-400 hover:text-champagne-300"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next review"
                      onClick={() => setQuoteIndex((index) => (index + 1) % quotes.length)}
                      className="inline-flex h-12 w-12 items-center justify-center border border-hairline text-ivory-200 transition-colors hover:border-champagne-400 hover:text-champagne-300"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="ml-2 text-xs uppercase tracking-wide3 text-stone">
                      {quoteIndex + 1} / {quotes.length}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ───────────────────────── 09 · CLOSING CTA ───────────────────────── */}
      <section className="relative overflow-hidden bg-ink py-28 sm:py-36">
        {closingImage && (
          <>
            <img
              src={closingImage.image_url}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-[50%_35%] opacity-30"
            />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/85 via-ink/70 to-ink" aria-hidden="true" />
          </>
        )}
        <div className="pointer-events-none absolute inset-0 film-grain" aria-hidden="true" />

        <motion.div {...reveal()} className="container-app relative z-10 text-center">
          <p className="eyebrow">Your session awaits</p>
          <h2 className="display-xl mx-auto mt-7 max-w-4xl text-ivory-100">
            Let yourself be <span className="font-display italic font-light text-champagne-300">seen.</span>
          </h2>
          <p className="mx-auto mt-7 max-w-lg text-[15px] leading-8 text-stone">
            {availablePackages.length > 0
              ? `Sessions from ${formatPrice(Math.min(...availablePackages.map((p) => p.price_pence)))} — book the date, we will handle the light.`
              : 'Book the date, we will handle the light.'}
          </p>
          <div className="mt-12 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              to="/explore"
              className="group inline-flex min-h-13 items-center justify-center gap-3 bg-champagne-400 px-9 py-4 text-xs font-semibold uppercase tracking-wide2 text-ink transition-all duration-300 hover:bg-champagne-300"
            >
              Discover Your Shoot
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-13 items-center justify-center gap-3 border border-ivory-100/25 px-9 py-4 text-xs font-semibold uppercase tracking-wide2 text-ivory-100 transition-colors duration-300 hover:border-champagne-400 hover:text-champagne-300"
            >
              Get in touch
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
