import { useRef, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check, Search, Star } from 'lucide-react';
import { useCategories, useGallery, usePackages, useTestimonials } from '@/lib/publicQueries';
import { PackageCard } from '@/components/PackageCard';
import { PackageGridSkeleton, GallerySkeleton } from '@/components/ui/Feedback';
import { formatPrice } from '@/lib/format';

const steps = [
  {
    n: '01',
    title: 'Choose a package',
    text: 'Browse the collection and find the session that fits your occasion, your pace, and your story.',
  },
  {
    n: '02',
    title: 'Pick a date',
    text: 'Select from real availability. Your preferred slot is held for you while you complete checkout.',
  },
  {
    n: '03',
    title: 'Confirm & pay',
    text: 'One secure payment in GBP. No deposits to chase, no hidden extras, no uncertainty.',
  },
  {
    n: '04',
    title: 'Receive your gallery',
    text: 'Fully edited photographs arrive in a private online gallery, ready to keep and share.',
  },
];

const faqs = [
  {
    q: 'How do I book a photoshoot?',
    a: 'Choose a package, select an available date and time, and complete checkout. Your booking is confirmed the moment payment clears.',
  },
  {
    q: 'When do I pay?',
    a: 'Payment is taken securely at the time of booking through Stripe. Your time slot is held while you check out.',
  },
  {
    q: 'Can I reschedule?',
    a: 'Yes - reschedule free of charge up to 14 days before your shoot, subject to availability.',
  },
  {
    q: 'How are photos delivered?',
    a: 'Through a private online gallery with download access, typically within 2 weeks of your shoot.',
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function HomePage() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '18%']);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.08]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.9], [1, reduce ? 1 : 0.55]);

  const { data: categories } = useCategories();
  const { data: gallery } = useGallery();
  const { data: packages } = usePackages();
  const { data: testimonials } = useTestimonials();
  const [searchCategory, setSearchCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const galleryItems = gallery ?? [];
  const featuredGallery = galleryItems.filter((g) => g.featured);
  const heroImage =
    featuredGallery[0]?.image_url ||
    galleryItems[0]?.image_url ||
    (categories ?? []).find((c) => c.cover_image_url)?.cover_image_url ||
    (packages ?? []).find((p) => p.cover_image_url)?.cover_image_url ||
    '';

  const showcaseImages = (featuredGallery.length >= 4 ? featuredGallery : galleryItems).slice(0, 4);
  const portfolioImages = (featuredGallery.length >= 3 ? featuredGallery : galleryItems).slice(0, 6);
  const featuredPackages = (packages ?? []).filter((p) => p.featured).slice(0, 3);
  const displayPackages = featuredPackages.length > 0 ? featuredPackages : (packages ?? []).slice(0, 3);
  const categoryItems = (categories ?? []).slice(0, 6);

  const submitSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (searchCategory) params.set('category', searchCategory);
    const qs = params.toString();
    navigate({ to: (qs ? `/explore?${qs}` : '/explore') as '/explore' });
  };

  const reveal = (delay = 0, y = 24) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.15 },
          transition: { duration: 0.8, delay, ease },
        };

  return (
    <div className="overflow-x-hidden bg-ink text-ivory-100">
      {/* 1. HERO */}
      <section ref={heroRef} className="relative flex min-h-[100svh] items-end overflow-hidden bg-ink">
        <motion.div className="absolute inset-0" style={reduce ? undefined : { y: heroY, scale: heroScale, opacity: heroOpacity }}>
          {heroImage ? (
            <motion.img
              src={heroImage}
              alt="Cinematic photography by BookMyShoot"
              decoding="async"
              initial={reduce ? false : { scale: 1.06, opacity: 0.55 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.8, ease }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_30%_20%,#3a3228_0%,#191919_45%,#0b0b0a_100%)]" />
          )}
        </motion.div>

        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-ink/20 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(11,11,10,0.55)_100%)]" />
        <div className="film-grain absolute inset-0" />

        <div className="pointer-events-none absolute inset-5 border border-ivory-100/10 sm:inset-8 lg:inset-10" />
        <div className="pointer-events-none absolute left-5 top-5 h-8 w-8 border-l border-t border-champagne-400/50 sm:left-8 sm:top-8 lg:left-10 lg:top-10" />
        <div className="pointer-events-none absolute bottom-5 right-5 h-8 w-8 border-b border-r border-champagne-400/50 sm:bottom-8 sm:right-8 lg:bottom-10 lg:right-10" />

        <div className="container-app relative z-10 pb-14 pt-36 sm:pb-20 sm:pt-44">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.15, ease }}
                className="flex items-center gap-4"
              >
                <span className="h-px w-10 bg-champagne-400/70" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-300">
                  BookMyShoot &mdash; Manchester, UK
                </p>
              </motion.div>

              <motion.h1
                initial={reduce ? false : { opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.25, ease }}
                className="display-hero mt-8 max-w-[980px] text-ivory-100"
              >
                <span className="block">Every Frame</span>
                <span className="block">
                  Tells{' '}
                  <span className="italic font-light text-champagne-300">Your Story.</span>
                </span>
              </motion.h1>

              <motion.p
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.45, ease }}
                className="mt-8 max-w-xl text-base leading-relaxed text-ivory-200/80 sm:text-lg"
              >
                A luxury photography experience for the moments that deserve to be remembered with intention,
                artistry, and quiet confidence.
              </motion.p>

              <motion.div
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.6, ease }}
                className="mt-10 flex flex-wrap items-center gap-4"
              >
                <Link
                  to="/explore"
                  className="group inline-flex min-h-[48px] items-center gap-3 bg-champagne-400 px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-charcoal-950 transition-all duration-300 hover:bg-champagne-300"
                >
                  Discover Your Shoot
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/gallery"
                  className="group inline-flex min-h-[48px] items-center gap-3 border border-ivory-100/30 px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-ivory-100 transition-all duration-300 hover:border-champagne-400/60 hover:text-champagne-300"
                >
                  Explore Our Gallery
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </motion.div>

              <motion.div
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.75, ease }}
                className="mt-12 max-w-2xl border border-ivory-100/12 bg-charcoal-950/35 p-3 backdrop-blur-md sm:p-4"
              >
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory-200/55">
                  Find your session
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="sr-only" htmlFor="hero-category">Photography category</label>
                  <select
                    id="hero-category"
                    value={searchCategory}
                    onChange={(e) => setSearchCategory(e.target.value)}
                    className="min-h-[48px] border border-ivory-100/15 bg-ink/50 px-4 py-3 text-sm text-ivory-100 outline-none transition-colors focus:border-champagne-400/70"
                    aria-label="Photography category"
                  >
                    <option value="">All categories</option>
                    {(categories ?? []).map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory-200/45" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && submitSearch()}
                      placeholder="Search a shoot — wedding, portrait..."
                      className="min-h-[48px] w-full border border-ivory-100/15 bg-ink/50 py-3 pl-11 pr-4 text-sm text-ivory-100 placeholder:text-ivory-200/35 outline-none transition-colors focus:border-champagne-400/70"
                      aria-label="Search photoshoots"
                    />
                  </div>
                  <button
                    onClick={submitSearch}
                    className="min-h-[48px] bg-ivory-100 px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-charcoal-950 transition-colors hover:bg-champagne-300"
                  >
                    Search
                  </button>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.9, ease }}
              className="hidden lg:col-span-4 lg:flex lg:flex-col lg:items-end lg:gap-8 lg:pb-4"
            >
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-ivory-200/45">Coordinates</p>
                <p className="mt-2 font-display text-2xl italic text-ivory-100/80">53.4808&deg; N</p>
                <p className="font-display text-2xl italic text-ivory-100/80">2.2426&deg; W</p>
              </div>
              <div className="h-24 w-px bg-gradient-to-b from-champagne-400/60 to-transparent" />
              <p className="max-w-[220px] text-right text-[11px] leading-relaxed tracking-wide text-ivory-200/50">
                Portraits, weddings, celebrations &amp; stories worth keeping.
              </p>
            </motion.div>
          </div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.1, ease }}
            className="mt-14 flex items-end justify-between gap-6 border-t border-ivory-100/10 pt-6"
          >
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory-200/45">01 / 08</span>
              <span className="hidden h-px w-12 bg-ivory-100/15 sm:block" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory-200/45">The Art of Being Seen</span>
            </div>
            <a href="#introduction" className="group inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory-200/60 transition-colors hover:text-champagne-300">
              <span>Scroll</span>
              <span className="relative flex h-10 w-10 items-center justify-center border border-ivory-100/20">
                <motion.span
                  animate={reduce ? undefined : { y: [0, 4, 0] }}
                  transition={reduce ? undefined : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="block h-4 w-px bg-champagne-400"
                />
              </span>
            </a>
          </motion.div>
        </div>
      </section>

      {/* 2. EDITORIAL INTRODUCTION */}
      <section id="introduction" className="bg-[#F5F1E9] py-24 text-charcoal sm:py-32 lg:py-40">
        <div className="container-app">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
            <motion.div {...reveal(0)} className="lg:col-span-3">
              <div className="flex items-start gap-5">
                <span className="font-display text-5xl font-light leading-none text-champagne-600/70">01</span>
                <div className="pt-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-600">Introduction</p>
                  <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted">Manchester / UK</p>
                </div>
              </div>
            </motion.div>

            <motion.div {...reveal(0.1)} className="lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted">The Art of Being Seen</p>
              <h2 className="mt-6 font-display text-4xl font-medium leading-[1.06] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
                More than a photograph.
                <span className="block italic font-light text-champagne-600">A feeling, held forever.</span>
              </h2>
            </motion.div>

            <motion.div {...reveal(0.2)} className="lg:col-span-3 lg:pt-16">
              <div className="border-l border-champagne-500/30 pl-6">
                <p className="text-sm leading-relaxed text-muted">
                  BookMyShoot is a Manchester photography studio devoted to presence, craft, and the quiet power of a
                  well-seen moment. Every session is guided with care, so you can simply be yourself.
                </p>
                <p className="mt-5 text-sm leading-relaxed text-muted">
                  From intimate portraits to once-in-a-lifetime celebrations, we create images that feel honest,
                  elegant, and unmistakably yours.
                </p>
                <Link
                  to="/about"
                  className="group mt-8 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-charcoal"
                >
                  Our story
                  <span className="h-px w-8 bg-charcoal/30 transition-all duration-300 group-hover:w-12 group-hover:bg-champagne-600" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. VISUAL PHOTOGRAPHY SHOWCASE */}
      <section className="bg-ink py-20 sm:py-28">
        <div className="container-app">
          <div className="flex flex-col gap-8 border-b border-hairline pb-10 sm:flex-row sm:items-end sm:justify-between">
            <motion.div {...reveal(0)}>
              <div className="flex items-center gap-4">
                <span className="font-display text-lg italic text-champagne-400">02</span>
                <span className="h-px w-8 bg-champagne-400/40" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-300">Visual Showcase</p>
              </div>
              <h2 className="display-lg mt-5 max-w-2xl text-ivory-100">
                Moments, composed
                <span className="italic font-light text-champagne-300"> with care.</span>
              </h2>
            </motion.div>
            <motion.div {...reveal(0.1)}>
              <Link
                to="/gallery"
                className="group inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory-200/70 transition-colors hover:text-champagne-300"
              >
                View the gallery
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </div>
        </div>

        <div className="container-app mt-12">
          {!gallery ? (
            <GallerySkeleton count={4} />
          ) : showcaseImages.length === 0 ? (
            <div className="border border-hairline px-6 py-16 text-center">
              <p className="font-display text-2xl text-ivory-100">The gallery is being curated.</p>
              <p className="mt-3 text-sm text-stone">New work will appear here soon.</p>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
              {showcaseImages[0] && (
                <motion.div {...reveal(0)} className="group relative overflow-hidden lg:col-span-7">
                  <Link to="/gallery" className="block">
                    <div className="aspect-[4/5] overflow-hidden bg-charcoal sm:aspect-[5/4] lg:aspect-[4/5]">
                      <img
                        src={showcaseImages[0].image_url}
                        alt={showcaseImages[0].title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-6 sm:p-8">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne-300">Featured frame</p>
                      <p className="mt-3 font-display text-3xl font-medium text-ivory-100 sm:text-4xl">{showcaseImages[0].title}</p>
                      {showcaseImages[0].caption && (
                        <p className="mt-2 max-w-sm text-sm text-ivory-200/70">{showcaseImages[0].caption}</p>
                      )}
                    </div>
                  </Link>
                </motion.div>
              )}

              <div className="grid gap-4 lg:col-span-5 lg:gap-5">
                {showcaseImages[1] && (
                  <motion.div {...reveal(0.1)} className="group relative overflow-hidden">
                    <Link to="/gallery" className="block">
                      <div className="aspect-[4/3] overflow-hidden bg-charcoal">
                        <img
                          src={showcaseImages[1].image_url}
                          alt={showcaseImages[1].title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100" />
                      <div className="absolute bottom-0 left-0 p-5">
                        <p className="font-display text-xl text-ivory-100">{showcaseImages[1].title}</p>
                      </div>
                    </Link>
                  </motion.div>
                )}

                <div className="grid grid-cols-2 gap-4 lg:gap-5">
                  {showcaseImages.slice(2, 4).map((img, i) => (
                    <motion.div key={img.id} {...reveal(0.15 + i * 0.05)} className="group relative overflow-hidden">
                      <Link to="/gallery" className="block">
                        <div className="aspect-[3/4] overflow-hidden bg-charcoal">
                          <img
                            src={img.image_url}
                            alt={img.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
                          />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                        <div className="absolute inset-x-0 bottom-0 translate-y-2 p-4 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                          <p className="font-display text-base leading-tight text-ivory-100">{img.title}</p>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. CATEGORIES */}
      <section className="bg-[#F5F1E9] py-24 text-charcoal sm:py-32">
        <div className="container-app">
          <div className="grid gap-8 border-b border-line pb-10 lg:grid-cols-12 lg:items-end">
            <motion.div {...reveal(0)} className="lg:col-span-7">
              <div className="flex items-center gap-4">
                <span className="font-display text-lg italic text-champagne-600">03</span>
                <span className="h-px w-8 bg-champagne-500/40" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-600">The Collection</p>
              </div>
              <h2 className="mt-5 font-display text-4xl font-medium leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
                Every occasion,
                <span className="block italic font-light text-champagne-600">beautifully seen.</span>
              </h2>
            </motion.div>
            <motion.div {...reveal(0.1)} className="lg:col-span-5 lg:flex lg:justify-end">
              <div className="max-w-sm">
                <p className="text-sm leading-relaxed text-muted">
                  From intimate portraits to grand celebrations, each session is shaped around the people and the feeling at its centre.
                </p>
                <Link
                  to="/explore"
                  className="group mt-5 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-charcoal"
                >
                  Explore everything
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </motion.div>
          </div>

          {categoryItems.length === 0 ? (
            <div className="mt-12 border border-line bg-white/50 px-6 py-14 text-center">
              <p className="font-display text-2xl text-charcoal">Categories are coming soon.</p>
              <p className="mt-3 text-sm text-muted">In the meantime, explore our full collection.</p>
              <Link to="/explore" className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-600">
                Explore photoshoots <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-12 grid gap-5 md:grid-cols-12 md:gap-6">
              {categoryItems.map((c, i) => {
                const isFeature = i === 0;
                const isWide = i === 3;
                const span = isFeature
                  ? 'md:col-span-7'
                  : isWide
                    ? 'md:col-span-7'
                    : i === 1 || i === 2
                      ? 'md:col-span-5'
                      : 'md:col-span-5';
                const aspect = isFeature ? 'aspect-[4/5] sm:aspect-[5/4] md:aspect-[4/5]' : isWide ? 'aspect-[4/3] md:aspect-[16/9]' : 'aspect-[4/5]';
                return (
                  <motion.div key={c.id} {...reveal(i * 0.06)} className={span}>
                    <Link to="/explore" className="group block">
                      <div className={`relative overflow-hidden bg-ivory-200 ${aspect}`}>
                        {c.cover_image_url ? (
                          <img
                            src={c.cover_image_url}
                            alt={c.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#E8E1D5_0%,#D9D1C4_100%)]">
                            <span className="font-display text-4xl italic text-charcoal/20">{c.name}</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/75 via-charcoal-950/10 to-transparent" />
                        <div className="absolute left-0 top-0 p-5 sm:p-6">
                          <span className="inline-flex border border-ivory-100/25 bg-charcoal-950/20 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-ivory-100 backdrop-blur-sm">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                          <div className="flex items-end justify-between gap-4">
                            <div>
                              <h3 className={`font-display font-medium leading-none text-ivory-100 ${isFeature ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'}`}>
                                {c.name}
                              </h3>
                              {c.description && (
                                <p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory-200/75 line-clamp-2">
                                  {c.description}
                                </p>
                              )}
                            </div>
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-ivory-100/30 text-ivory-100 transition-all duration-300 group-hover:border-champagne-400 group-hover:bg-champagne-400 group-hover:text-charcoal-950">
                              <ArrowUpRight className="h-4 w-4" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. FEATURED PHOTOGRAPHY / PORTFOLIO COLLECTIONS */}
      <section className="bg-charcoal py-24 text-ivory-100 sm:py-32">
        <div className="container-app">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <motion.div {...reveal(0)} className="lg:col-span-5">
              <div className="flex items-center gap-4">
                <span className="font-display text-lg italic text-champagne-400">04</span>
                <span className="h-px w-8 bg-champagne-400/40" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-300">Portfolio Collections</p>
              </div>
              <h2 className="display-lg mt-5 text-ivory-100">
                The work,
                <span className="block italic font-light text-champagne-300">up close.</span>
              </h2>
            </motion.div>
            <motion.div {...reveal(0.1)} className="lg:col-span-4">
              <p className="max-w-md text-sm leading-relaxed text-ivory-200/70">
                A curated selection of recent stories - each frame shaped by light, feeling, and the people in front of the lens.
              </p>
            </motion.div>
            <motion.div {...reveal(0.15)} className="lg:col-span-3 lg:flex lg:justify-end">
              <Link
                to="/gallery"
                className="group inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory-200/75 transition-colors hover:text-champagne-300"
              >
                Full portfolio
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </div>

          <div className="mt-14">
            {!gallery ? (
              <GallerySkeleton count={6} />
            ) : portfolioImages.length === 0 ? (
              <div className="border border-hairline px-6 py-16 text-center">
                <p className="font-display text-2xl text-ivory-100">Portfolio pieces are on their way.</p>
                <p className="mt-3 text-sm text-stone">Check back soon for our latest work.</p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {portfolioImages.map((img, i) => (
                  <motion.article
                    key={img.id}
                    {...reveal(i * 0.06)}
                    className={`group ${i === 0 ? 'md:col-span-2 lg:col-span-1 lg:row-span-2' : ''}`}
                  >
                    <Link to="/gallery" className="block">
                      <div className={`relative overflow-hidden bg-charcoal-700 ${i === 0 ? 'aspect-[4/5] lg:aspect-[3/4] lg:h-full' : 'aspect-[4/5]'}`}>
                        <img
                          src={img.image_url}
                          alt={img.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                        <div className="absolute left-5 top-5">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-ivory-100/70">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <div className="absolute inset-x-0 bottom-0 p-6">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne-300/80">
                            {img.featured ? 'Featured collection' : 'Portfolio'}
                          </p>
                          <h3 className="mt-2 font-display text-2xl font-medium text-ivory-100">{img.title}</h3>
                          {img.caption && (
                            <p className="mt-2 max-w-xs text-sm leading-relaxed text-ivory-200/65 line-clamp-2">{img.caption}</p>
                          )}
                        </div>
                      </div>
                    </Link>
                  </motion.article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. PACKAGES */}
      <section className="bg-ink py-24 sm:py-32">
        <div className="container-app">
          <div className="flex flex-col gap-8 border-b border-hairline pb-10 sm:flex-row sm:items-end sm:justify-between">
            <motion.div {...reveal(0)}>
              <div className="flex items-center gap-4">
                <span className="font-display text-lg italic text-champagne-400">05</span>
                <span className="h-px w-8 bg-champagne-400/40" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-300">Packages</p>
              </div>
              <h2 className="display-lg mt-5 max-w-2xl text-ivory-100">
                An experience,
                <span className="italic font-light text-champagne-300"> beautifully considered.</span>
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-ivory-200/68">
                Transparent pricing, thoughtful sessions, and photographs crafted to last long after the moment has passed.
              </p>
            </motion.div>
            <motion.div {...reveal(0.1)}>
              <Link
                to="/packages"
                className="group inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory-200/75 transition-colors hover:text-champagne-300"
              >
                View all packages
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </div>

          <div className="mt-14">
            {!packages ? (
              <PackageGridSkeleton count={3} />
            ) : displayPackages.length === 0 ? (
              <div className="border border-hairline px-6 py-16 text-center">
                <p className="font-display text-2xl text-ivory-100">Packages are being prepared.</p>
                <p className="mt-3 text-sm text-stone">Get in touch and we’ll help you find the right session.</p>
                <Link to="/contact" className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-300">
                  Contact us <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
                {displayPackages.map((pkg, i) => (
                  <motion.div key={pkg.id} {...reveal(i * 0.08)}>
                    <PackageCard pkg={pkg} index={i} />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. BOOKING PROCESS */}
      <section className="bg-[#F5F1E9] py-24 text-charcoal sm:py-32">
        <div className="container-app">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
            <motion.div {...reveal(0)} className="lg:col-span-4">
              <div className="flex items-center gap-4">
                <span className="font-display text-lg italic text-champagne-600">06</span>
                <span className="h-px w-8 bg-champagne-500/40" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-600">The Process</p>
              </div>
              <h2 className="mt-5 font-display text-4xl font-medium leading-[1.1] tracking-tight text-charcoal sm:text-5xl">
                A seamless path
                <span className="block italic font-light text-champagne-600">to your day.</span>
              </h2>
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted">
                From the first hello to the final gallery, every step is designed to feel calm, clear, and considered.
              </p>
            </motion.div>

            <div className="lg:col-span-8">
              <div className="divide-y divide-line border-y divide-line border-line">
                {steps.map((step, i) => (
                  <motion.div
                    key={step.n}
                    {...reveal(i * 0.07)}
                    className="grid gap-4 py-8 sm:grid-cols-12 sm:items-start sm:gap-6"
                  >
                    <div className="sm:col-span-2">
                      <span className="font-display text-3xl font-light text-champagne-600/80">{step.n}</span>
                    </div>
                    <div className="sm:col-span-4">
                      <h3 className="font-display text-2xl font-medium text-charcoal">{step.title}</h3>
                    </div>
                    <div className="sm:col-span-6">
                      <p className="max-w-md text-sm leading-relaxed text-muted">{step.text}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. TESTIMONIALS */}
      <section className="bg-ivory-50 py-24 text-charcoal sm:py-32">
        <div className="container-app">
          <motion.div {...reveal(0)} className="mx-auto max-w-3xl text-center">
            <div className="flex items-center justify-center gap-4">
              <span className="h-px w-8 bg-champagne-500/40" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-600">07 / Kind Words</p>
              <span className="h-px w-8 bg-champagne-500/40" />
            </div>
            <h2 className="mt-6 font-display text-4xl font-medium leading-[1.1] tracking-tight text-charcoal sm:text-5xl">
              Trusted with moments
              <span className="block italic font-light text-champagne-600">that matter.</span>
            </h2>
          </motion.div>

          <div className="mt-16">
            {(testimonials ?? []).length === 0 ? (
              <div className="mx-auto max-w-2xl border border-line bg-white/60 px-6 py-14 text-center">
                <p className="font-display text-2xl text-charcoal">Stories from our clients will appear here.</p>
                <p className="mt-3 text-sm text-muted">Every great relationship starts with a first frame.</p>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                {(testimonials ?? []).map((t, i) => {
                  const feature = i === 0;
                  return (
                    <motion.figure
                      key={t.id}
                      {...reveal(i * 0.08)}
                      className={`relative flex h-full flex-col border border-line p-8 sm:p-10 ${
                        feature ? 'bg-charcoal text-ivory-100 lg:col-span-7' : 'bg-white/70 lg:col-span-5'
                      } ${!feature && i === 1 ? 'lg:col-span-5' : ''} ${i > 1 ? 'lg:col-span-4' : ''}`}
                    >
                      <span
                        className={`pointer-events-none absolute right-6 top-4 font-display text-7xl leading-none ${
                          feature ? 'text-champagne-400/20' : 'text-champagne-500/15'
                        }`}
                        aria-hidden="true"
                      >
                        &ldquo;
                      </span>
                      <div className="flex gap-1">
                        {Array.from({ length: t.rating }).map((_, s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              feature ? 'fill-champagne-400 text-champagne-400' : 'fill-champagne-500 text-champagne-500'
                            }`}
                          />
                        ))}
                      </div>
                      <blockquote
                        className={`mt-7 flex-1 font-display leading-[1.25] ${
                          feature ? 'text-2xl text-ivory-100 sm:text-3xl' : 'text-xl text-charcoal sm:text-2xl'
                        }`}
                      >
                        &ldquo;{t.quote}&rdquo;
                      </blockquote>
                      <figcaption className={`mt-8 border-t pt-5 ${feature ? 'border-ivory-100/10' : 'border-line'}`}>
                        <p className={`text-sm font-semibold ${feature ? 'text-champagne-300' : 'text-charcoal'}`}>{t.author_name}</p>
                        {t.author_location && (
                          <p className={`mt-1 text-[11px] uppercase tracking-[0.18em] ${feature ? 'text-ivory-200/55' : 'text-muted'}`}>
                            {t.author_location}
                          </p>
                        )}
                      </figcaption>
                    </motion.figure>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ (kept, refined) */}
      <section className="bg-[#F5F1E9] py-24 text-charcoal sm:py-28">
        <div className="container-app grid gap-12 lg:grid-cols-12 lg:gap-10">
          <motion.div {...reveal(0)} className="lg:col-span-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne-600">Questions</p>
            <h2 className="mt-5 font-display text-4xl font-medium leading-[1.1] tracking-tight text-charcoal sm:text-5xl">
              A few helpful
              <span className="block italic font-light text-champagne-600">answers.</span>
            </h2>
            <Link
              to="/faq"
              className="group mt-8 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-charcoal"
            >
              All FAQs
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
          <motion.div {...reveal(0.1)} className="lg:col-span-8">
            <div className="border-t border-line">
              {faqs.map((f, i) => (
                <div key={i} className="border-b border-line">
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-6 py-6 text-left"
                    aria-expanded={openFaq === i}
                  >
                    <span className="font-display text-xl font-medium text-charcoal sm:text-2xl">{f.q}</span>
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-all duration-300 ${
                        openFaq === i ? 'rotate-45 border-champagne-500 bg-champagne-400 text-charcoal' : 'border-line text-muted'
                      }`}
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d="M8 3v10M3 8h10" strokeLinecap="round" />
                      </svg>
                    </span>
                  </button>
                  {openFaq === i && (
                    <p className="-mt-1 max-w-2xl pb-7 pr-10 text-sm leading-relaxed text-muted">{f.a}</p>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 9. CLOSING CTA */}
      <section className="relative overflow-hidden bg-ink py-28 sm:py-36">
        <div className="absolute inset-0">
          {heroImage ? (
            <img
              src={heroImage}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-25"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_center,#2a2420_0%,#101010_70%)]" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/60" />
        <div className="film-grain absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-champagne-400/40 to-transparent sm:inset-x-16" />

        <div className="container-app relative z-10">
          <motion.div {...reveal(0)} className="mx-auto max-w-4xl text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-champagne-300">Discover. Capture. Book.</p>
            <h2 className="mt-8 font-display text-5xl font-medium leading-[0.95] tracking-tight text-ivory-100 sm:text-6xl lg:text-7xl">
              Let yourself be
              <span className="block italic font-light text-champagne-300">seen.</span>
            </h2>
            <p className="mx-auto mt-8 max-w-xl text-base leading-relaxed text-ivory-200/72">
              Your story deserves more than a passing moment. Let’s create photographs that feel as timeless as the feeling behind them.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/explore"
                className="group inline-flex min-h-[48px] items-center gap-3 bg-champagne-400 px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-charcoal-950 transition-all duration-300 hover:bg-champagne-300"
              >
                Discover Your Shoot
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/contact"
                className="group inline-flex min-h-[48px] items-center gap-3 border border-ivory-100/25 px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-ivory-100 transition-all duration-300 hover:border-champagne-400/60 hover:text-champagne-300"
              >
                Get in touch
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="mt-14 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-[11px] uppercase tracking-[0.16em] text-ivory-200/55">
              {['Secure Stripe payments', 'Free cancellation 14 days', 'Private online gallery'].map((t) => (
                <span key={t} className="inline-flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-champagne-400" />
                  {t}
                </span>
              ))}
            </div>
            {(packages ?? []).length > 0 && (
              <p className="mt-8 text-xs tracking-[0.14em] text-ivory-200/45">
                Sessions from {formatPrice(Math.min(...(packages ?? []).map((p) => p.price_pence)))}
              </p>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
