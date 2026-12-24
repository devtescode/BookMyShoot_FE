import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useBusinessSettings, useCategories, useGallery, usePackages, useApprovedReviews, useTestimonials } from '@/lib/publicQueries';
import { Lightbox } from '@/components/Lightbox';
import { GallerySkeleton } from '@/components/ui/Feedback';
import { formatDuration, formatPrice } from '@/lib/format';
import type { Review } from '@/lib/types';

const ease = [0.22, 1, 0.36, 1] as const;

const categoryLayouts = [
  'md:col-span-7 md:row-span-2',
  'md:col-span-5 md:mt-20',
  'md:col-span-4 md:-mt-10',
  'md:col-span-4',
  'md:col-span-4 md:mt-12',
  'md:col-span-8',
];

const categoryAspects = [
  'aspect-[3/4] md:aspect-auto md:h-full md:min-h-[640px]',
  'aspect-[5/4]',
  'aspect-[4/5]',
  'aspect-square',
  'aspect-[3/4]',
  'aspect-[16/10]',
];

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
  const categoryItems = (categories ?? []).slice(0, 6);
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
    <div className="bg-[#121212] text-white">
      <section className="grid min-h-[100svh] lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
        <div className="order-2 flex flex-col justify-end px-5 pb-10 pt-10 sm:px-8 lg:order-1 lg:px-14 lg:pb-16 lg:pt-32">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease }}
            className="text-[11px] font-medium uppercase tracking-[0.34em] text-[#B99A70]"
          >
            BookMyShoot — {location}
          </motion.p>
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.95, delay: 0.28, ease }}
            className="mt-6 max-w-[11ch] font-display text-[clamp(4.2rem,8vw,7.6rem)] font-medium uppercase leading-[0.84] tracking-[-0.045em]"
          >
            Beyond the frame.
          </motion.h1>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45, ease }}
            className="mt-6 max-w-md font-display text-2xl font-light italic leading-snug text-[#F4F0E8] sm:text-3xl"
          >
            Photography that makes every moment unforgettable.
          </motion.p>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.58, ease }}
            className="mt-5 max-w-md text-sm leading-7 text-[#A29E97]"
          >
            Discover exceptional photographers, explore their work, and book the perfect photoshoot for your story.
          </motion.p>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease }}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            <Link
              to="/explore"
              className="inline-flex min-h-12 items-center justify-center gap-3 bg-[#B99A70] px-7 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#121212] transition-colors hover:bg-[#d4b48a]"
            >
              Explore Photographers
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#experience"
              className="inline-flex min-h-12 items-center justify-center gap-3 border border-white/20 px-7 text-[11px] font-semibold uppercase tracking-[0.22em] text-white transition-colors hover:border-[#B99A70] hover:text-[#B99A70]"
            >
              Discover the Experience
            </a>
          </motion.div>
          <a
            href="#statement"
            className="mt-12 inline-flex items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#A29E97] transition-colors hover:text-[#B99A70]"
          >
            <span className="relative flex h-12 w-px items-end overflow-hidden bg-white/15">
              <motion.span
                className="block h-4 w-px bg-[#B99A70]"
                animate={reduce ? undefined : { y: [10, -14] }}
                transition={reduce ? undefined : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              />
            </span>
            Scroll
          </a>
        </div>

        <div className="relative order-1 min-h-[68svh] overflow-hidden lg:order-2 lg:min-h-[100svh]">
          <motion.div
            className="absolute inset-0"
            initial={reduce ? false : { clipPath: 'inset(14% 10% 14% 10%)' }}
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
                transition={{ duration: 1.6, ease }}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-[#1c1c1c]" />
            )}
          </motion.div>
          {heroImage && (
            <div className="absolute bottom-6 left-6 max-w-[240px] border border-white/15 bg-[#121212]/55 p-4 backdrop-blur-sm sm:bottom-10 sm:left-10">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B99A70]">
                {heroImage.categories?.name || heroImage.category_label || 'Studio frame'}
              </p>
              <p className="mt-2 font-display text-2xl leading-none text-white">{heroImage.title}</p>
              {heroImage.caption && <p className="mt-2 text-xs leading-5 text-[#A29E97]">{heroImage.caption}</p>}
            </div>
          )}
        </div>
      </section>

      <section id="statement" className="bg-[#F4F0E8] py-24 text-[#121212] sm:py-32 lg:py-40">
        <div className="container-app grid items-end gap-12 lg:grid-cols-12">
          <motion.div {...reveal()} className="lg:col-span-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#8d7352]">Editorial</p>
            <h2 className="mt-6 font-display text-[clamp(2.7rem,6.2vw,6.4rem)] font-medium uppercase leading-[0.88] tracking-[-0.04em]">
              We don&apos;t just take photographs.
              <span className="mt-3 block italic font-light normal-case tracking-[-0.03em] text-[#8d7352]">
                We preserve the feeling.
              </span>
            </h2>
          </motion.div>
          <motion.div {...reveal(0.12)} className="lg:col-span-4 lg:-mb-16">
            <div className="overflow-hidden bg-[#d9d2c6]">
              {gallerySpread[1] ? (
                <img src={gallerySpread[1].image_url} alt={gallerySpread[1].title} loading="lazy" className="aspect-[4/5] w-full object-cover" />
              ) : (
                <div className="aspect-[4/5]" />
              )}
            </div>
            <p className="mt-4 max-w-xs text-sm leading-7 text-[#6f6b64]">
              A Manchester studio for portraits, celebrations, and the quiet details that make a story feel like yours.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#F4F0E8] pb-24 text-[#121212] sm:pb-32">
        <div className="container-app">
          <div className="flex flex-col gap-6 border-t border-[#121212]/10 pt-12 sm:flex-row sm:items-end sm:justify-between">
            <motion.div {...reveal()}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#8d7352]">Discover photography</p>
              <h2 className="mt-4 max-w-xl font-display text-5xl font-medium leading-[0.95] tracking-[-0.03em] sm:text-6xl">
                Choose the feeling first.
              </h2>
            </motion.div>
            <Link to="/explore" className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em]">
              All categories <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {categoryItems.length === 0 ? (
            <p className="mt-12 text-sm text-[#6f6b64]">Categories will appear here as soon as the studio publishes them.</p>
          ) : (
            <div className="mt-14 grid gap-8 md:grid-cols-12 md:gap-x-6 md:gap-y-8">
              {categoryItems.map((category, index) => (
                <motion.div key={category.id} {...reveal(index * 0.05)} className={categoryLayouts[index] ?? 'md:col-span-4'}>
                  <Link
                    to="/explore"
                    search={{ category: category.slug }}
                    className="group block"
                  >
                    <div className={`relative overflow-hidden bg-[#ddd6cb] ${categoryAspects[index] ?? 'aspect-[4/5]'}`}>
                      {category.cover_image_url ? (
                        <img
                          src={category.cover_image_url}
                          alt={category.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full min-h-[280px] items-end p-6">
                          <span className="font-display text-5xl text-[#121212]/20">{category.name}</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#121212]/75 via-[#121212]/10 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B99A70]">
                          {String(index + 1).padStart(2, '0')}
                        </p>
                        <h3 className="mt-2 font-display text-4xl leading-none">{category.name}</h3>
                        <p className="mt-3 max-w-sm text-sm leading-6 text-white/75">
                          {category.description || `Explore the ${category.name.toLowerCase()} work and book a session.`}
                        </p>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="overflow-hidden bg-[#121212] py-24 sm:py-32">
        <div className="container-app flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#B99A70]">Featured sessions</p>
            <h2 className="mt-4 max-w-2xl font-display text-5xl leading-[0.95] tracking-[-0.03em] sm:text-6xl">
              Work you can book.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-[#A29E97]">
              These are the studio&apos;s live sessions — name, speciality, location, and starting price from the booking catalogue.
            </p>
          </div>
          <Link to="/packages" className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-white">
            View all <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-4 sm:px-8 lg:px-14">
          {showcasePackages.length === 0 ? (
            <p className="text-sm text-[#A29E97]">Packages will appear here once they are published.</p>
          ) : (
            showcasePackages.map((pkg) => {
              const rating = ratingFor(pkg.id);
              return (
                <article key={pkg.id} className="w-[78vw] shrink-0 snap-start sm:w-[380px]">
                  <Link to="/packages/$slug" params={{ slug: pkg.slug }} className="group block">
                    <div className="overflow-hidden bg-[#1c1c1c]">
                      {pkg.cover_image_url ? (
                        <img src={pkg.cover_image_url} alt={pkg.name} loading="lazy" className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                      ) : (
                        <div className="aspect-[3/4]" />
                      )}
                    </div>
                    <div className="mt-5 flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-3xl leading-none">{pkg.name}</h3>
                        <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-[#A29E97]">
                          {pkg.categories?.name || 'Session'} · {location}
                        </p>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 text-[#B99A70] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-4 text-sm">
                      <span>{rating ? `${rating.toFixed(1)} rating` : 'New session'}</span>
                      <span className="font-medium text-[#B99A70]">From {formatPrice(pkg.price_pence)}</span>
                    </div>
                  </Link>
                </article>
              );
            })
          )}
        </div>
      </section>

      <section className="bg-[#F4F0E8] py-24 text-[#121212] sm:py-32">
        <div className="container-app">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#8d7352]">The gallery</p>
              <h2 className="mt-4 font-display text-5xl leading-[0.95] tracking-[-0.03em] sm:text-6xl">Frames, not thumbnails.</h2>
            </div>
            <Link to="/gallery" className="hidden text-[11px] font-semibold uppercase tracking-[0.22em] sm:inline-flex sm:items-center sm:gap-2">
              Open gallery <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-12">
            {!gallery ? (
              <GallerySkeleton count={6} />
            ) : gallerySpread.length === 0 ? (
              <p className="text-sm text-[#6f6b64]">The gallery is being curated.</p>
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
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#121212]/70 to-transparent p-4 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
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

      <section id="experience" className="bg-[#121212] py-24 sm:py-32">
        <div className="container-app grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#B99A70]">The booking experience</p>
            <h2 className="mt-4 font-display text-5xl leading-[0.95] tracking-[-0.03em]">Three quiet steps.</h2>
            <Link
              to="/packages"
              className="mt-8 inline-flex min-h-12 items-center gap-3 bg-[#B99A70] px-7 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#121212] hover:bg-[#d4b48a]"
            >
              Book a shoot <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ol className="divide-y divide-white/15 border-y border-white/15 lg:col-span-8">
            {[
              ['01', 'Explore', 'Find a photographer whose work matches your vision.'],
              ['02', 'Select', 'Choose your preferred package and photoshoot date.'],
              ['03', 'Confirm', 'Book securely and prepare for your experience.'],
            ].map(([number, title, text]) => (
              <li key={number} className="grid gap-3 py-8 sm:grid-cols-12 sm:items-baseline">
                <span className="font-display text-3xl text-[#B99A70] sm:col-span-2">{number}</span>
                <h3 className="font-display text-4xl uppercase tracking-[-0.03em] sm:col-span-4">{title}</h3>
                <p className="text-sm leading-7 text-[#A29E97] sm:col-span-6">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-[#F4F0E8] py-24 text-[#121212] sm:py-32">
        <div className="container-app">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#8d7352]">Packages</p>
              <h2 className="mt-4 font-display text-5xl leading-[0.95] tracking-[-0.03em] sm:text-6xl">Clear pricing.</h2>
            </div>
            <Link to="/packages" className="text-[11px] font-semibold uppercase tracking-[0.22em]">
              Full collection
            </Link>
          </div>
          {pricingPackages.length === 0 ? (
            <p className="mt-10 text-sm text-[#6f6b64]">Pricing will be published with the next collection.</p>
          ) : (
            <ul className="mt-12 border-t border-[#121212]/15">
              {pricingPackages.map((pkg) => (
                <li key={pkg.id} className="grid gap-6 border-b border-[#121212]/15 py-8 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-4">
                    <h3 className="font-display text-4xl leading-none">{pkg.name}</h3>
                    <p className="mt-3 text-sm text-[#6f6b64]">{pkg.categories?.name || pkg.tagline}</p>
                    <p className="mt-4 font-display text-3xl">{formatPrice(pkg.price_pence)}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[#6f6b64]">
                      {formatDuration(pkg.duration_minutes)} · {pkg.num_edited_photos} edited photos
                    </p>
                  </div>
                  <ul className="space-y-2 text-sm leading-6 text-[#3c3935] lg:col-span-5">
                    {pkg.inclusions.slice(0, 5).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <div className="lg:col-span-3 lg:text-right">
                    <Link
                      to="/book/$slug"
                      params={{ slug: pkg.slug }}
                      className="inline-flex min-h-12 items-center justify-center bg-[#121212] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4F0E8] hover:bg-[#2a2a2a]"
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

      <section className="bg-[#121212] py-24 sm:py-32">
        <div className="container-app">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#B99A70]">Social proof</p>
          {!activeQuote ? (
            <h2 className="mt-6 max-w-3xl font-display text-4xl leading-tight text-[#A29E97]">Client words will appear here once reviews are published.</h2>
          ) : (
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
              <blockquote className="lg:col-span-8">
                <p className="font-display text-[clamp(2rem,4.4vw,4.4rem)] font-medium leading-[1.02] tracking-[-0.03em]">
                  “{activeQuote.quote}”
                </p>
              </blockquote>
              <div className="lg:col-span-4">
                <div className="flex gap-1" aria-label={`${activeQuote.rating} out of 5`}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className={`h-3.5 w-3.5 ${index < activeQuote.rating ? 'fill-[#B99A70] text-[#B99A70]' : 'text-white/20'}`} />
                  ))}
                </div>
                <p className="mt-4 font-display text-2xl">{activeQuote.name}</p>
                {activeQuote.meta && <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[#A29E97]">{activeQuote.meta}</p>}
                {quotes.length > 1 && (
                  <div className="mt-8 flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Previous review"
                      onClick={() => setQuoteIndex((index) => (index - 1 + quotes.length) % quotes.length)}
                      className="inline-flex h-11 w-11 items-center justify-center border border-white/20 hover:border-[#B99A70]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next review"
                      onClick={() => setQuoteIndex((index) => (index + 1) % quotes.length)}
                      className="inline-flex h-11 w-11 items-center justify-center border border-white/20 hover:border-[#B99A70]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#A29E97]">
                      {String(quoteIndex + 1).padStart(2, '0')} / {String(quotes.length).padStart(2, '0')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="relative min-h-[80svh] overflow-hidden bg-[#121212]">
        {closingImage && (
          <img src={closingImage.image_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#121212] via-[#121212]/75 to-[#121212]/25" />
        <div className="container-app relative flex min-h-[80svh] flex-col justify-end py-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#B99A70]">The invitation</p>
          <h2 className="mt-5 max-w-[12ch] font-display text-[clamp(3.4rem,7vw,7rem)] font-medium uppercase leading-[0.86] tracking-[-0.045em]">
            Let&apos;s create something timeless.
          </h2>
          <p className="mt-6 max-w-md font-display text-2xl italic text-[#F4F0E8]">Your story deserves to be captured beautifully.</p>
          <Link
            to="/packages"
            className="mt-10 inline-flex min-h-12 w-fit items-center gap-3 bg-[#F4F0E8] px-8 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#121212] hover:bg-white"
          >
            Start your booking <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
