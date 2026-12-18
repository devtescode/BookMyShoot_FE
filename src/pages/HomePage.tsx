import { useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { Search, ArrowRight, ArrowUpRight, Check, Camera, Heart, Wallet, Images, Sparkles, Star } from 'lucide-react';
import { useCategories, useGallery, usePackages, useTestimonials } from '@/lib/publicQueries';
import { PackageCard } from '@/components/PackageCard';
import { PackageGridSkeleton, GallerySkeleton } from '@/components/ui/Feedback';
import { formatPrice } from '@/lib/format';

const steps = [
  { n: '01', title: 'Choose a package', text: 'Browse the collection and find the session that fits your occasion.' },
  { n: '02', title: 'Pick a date', text: 'Select from real availability. Your slot is held while you check out.' },
  { n: '03', title: 'Confirm & pay', text: 'One secure payment in GBP. No deposits to chase, no hidden extras.' },
  { n: '04', title: 'Receive your gallery', text: 'Fully edited photographs arrive in a private online gallery.' },
];

const faqs = [
  { q: 'How do I book a photoshoot?', a: 'Choose a package, select an available date and time, and complete checkout. Your booking is confirmed the moment payment clears.' },
  { q: 'When do I pay?', a: 'Payment is taken securely at the time of booking through Stripe. Your time slot is held while you check out.' },
  { q: 'Can I reschedule?', a: 'Yes — reschedule free of charge up to 14 days before your shoot, subject to availability.' },
  { q: 'How are photos delivered?', a: 'Through a private online gallery with download access, typically within 2 weeks of your shoot.' },
];

const fadeUp = {
  initial: { opacity: 0, y: 36 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
};

export function HomePage() {
  const navigate = useNavigate();
  const { data: categories } = useCategories();
  const { data: gallery } = useGallery();
  const { data: packages } = usePackages();
  const { data: testimonials } = useTestimonials();
  const [searchCategory, setSearchCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const featuredGallery = (gallery ?? []).filter((g) => g.featured).slice(0, 5);
  const featuredPackages = (packages ?? []).filter((p) => p.featured).slice(0, 3);
  const heroImage =
    'https://images.pexels.com/photos/17923723/pexels-photo-17923723.jpeg?auto=compress&cs=tinysrgb&w=1920';

  const submitSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (searchCategory) params.set('category', searchCategory);
    navigate({ to: `/explore?${params.toString()}` });
  };

  return (
    <div className="bg-ivory-100">
      {/* Hero */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-charcoal">
        <motion.img
          src={heroImage}
          alt="Photographer at work in the studio"
          initial={{ scale: 1.08, opacity: 0.6 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.8, ease: 'easeOut' }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/35 to-charcoal-950/55" />

        <div className="container-app relative z-10 pb-24 pt-48">
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-300"
          >
            Photography — Manchester, UK
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="max-w-3xl"
          >
            <p className="eyebrow !text-champagne-300">Manchester Photography</p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.08] tracking-tightest text-ivory-100 text-balance sm:text-6xl lg:text-7xl">
              Life happens once. Make every frame count.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ivory-200/85">
              BookMyShoot connects you with premium photography for weddings, portraits,
              celebrations and everything worth remembering — right here in Manchester.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <ButtonLink to="/explore" variant="secondary" size="lg">
                Explore Photoshoots
              </ButtonLink>
              <ButtonLink to="/packages" variant="outline-light" size="lg">
                View Packages
              </ButtonLink>
            </div>

            <div className="mt-10 flex max-w-xl flex-col gap-3 rounded-2xl border border-ivory-100/15 bg-charcoal-950/40 p-4 backdrop-blur-md sm:flex-row">
              <select
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="rounded-xl border border-ivory-100/15 bg-charcoal-900/70 px-4 py-3 text-sm text-ivory-100 focus:border-champagne-400 focus:outline-none"
                aria-label="Photography category"
              >
                <option value="">All categories</option>
                {(categories ?? []).map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory-200/50" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submitSearch()}
                  placeholder="Search a shoot — wedding, portrait…"
                  className="w-full rounded-xl border border-ivory-100/15 bg-charcoal-900/70 py-3 pl-11 pr-4 text-sm text-ivory-100 placeholder:text-ivory-200/40 focus:border-champagne-400 focus:outline-none"
                />
              </div>
              <button
                onClick={submitSearch}
                className="rounded-xl bg-champagne-400 px-6 py-3 text-sm font-semibold uppercase tracking-wide2 text-charcoal transition-colors hover:bg-champagne-300"
              >
                Search
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Categories — editorial list */}
      <section className="bg-white py-28 sm:py-36">
        <div className="container-app">
          <motion.div {...fadeUp} transition={{ duration: 0.7 }} className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-600">
                (02) — What we shoot
              </p>
              <h2 className="mt-5 font-display text-4xl font-medium tracking-tightest text-charcoal sm:text-5xl">
                Occasions we photograph
              </h2>
            </div>
            <Link to="/explore" className="group inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide2 text-charcoal">
              Explore everything
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          <div className="mt-16 border-t border-line">
            {(categories ?? []).map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04, duration: 0.5 }}
              >
                <Link
                  to="/explore"
                  className="group grid grid-cols-[auto_1fr_auto] items-center gap-6 border-b border-line py-6 transition-colors hover:bg-ivory-100/60 sm:grid-cols-[64px_1fr_auto_auto] sm:gap-10"
                >
                  <span className="font-display text-sm italic text-muted">0{i + 1}</span>
                  <div className="flex items-center gap-6">
                    {c.cover_image_url && (
                      <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl sm:block">
                        <img
                          src={c.cover_image_url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      </div>
                    )}
                    <h3 className="font-display text-2xl font-medium text-charcoal transition-transform duration-300 group-hover:translate-x-2 sm:text-3xl">
                      {c.name}
                    </h3>
                  </div>
                  {c.description && (
                    <p className="hidden max-w-56 text-right text-xs leading-relaxed text-muted lg:block">
                      {c.description}
                    </p>
                  )}
                  <ArrowUpRight className="h-5 w-5 text-muted transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-champagne-600" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured gallery — full-bleed mosaic */}
      <section className="py-28 sm:py-36">
        <div className="container-app">
          <motion.div {...fadeUp} transition={{ duration: 0.7 }} className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-600">
                (03) — Selected work
              </p>
              <h2 className="mt-5 font-display text-4xl font-medium tracking-tightest text-charcoal sm:text-5xl">
                Recent favourites
              </h2>
            </div>
            <Link to="/gallery" className="group inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide2 text-charcoal">
              Full gallery
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          {!gallery ? (
            <GallerySkeleton count={5} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4 lg:grid-rows-2">
              {featuredGallery.map((img, i) => (
                <motion.div
                  key={img.id}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.6 }}
                  className={`group relative overflow-hidden rounded-3xl bg-ivory-200 ${
                    i === 0 ? 'col-span-2 row-span-2 aspect-[4/5] lg:aspect-auto' : 'aspect-[4/5]'
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt={img.title}
                    loading={i < 2 ? 'eager' : 'lazy'}
                    className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/70 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="absolute bottom-0 left-0 translate-y-2 p-6 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                    <p className="font-display text-lg font-medium text-ivory-100">{img.title}</p>
                    {img.caption && <p className="mt-0.5 text-xs text-ivory-200/75">{img.caption}</p>}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured packages */}
      <section className="bg-charcoal py-28 text-ivory-100 sm:py-36">
        <div className="container-app">
          <motion.div {...fadeUp} transition={{ duration: 0.7 }} className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-300">
                (04) — Packages
              </p>
              <h2 className="mt-5 font-display text-4xl font-medium tracking-tightest sm:text-5xl">
                Choose your session
              </h2>
            </div>
            <Link to="/packages" className="group inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide2">
              All packages
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
          {!packages ? (
            <PackageGridSkeleton count={3} />
          ) : (
            <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {featuredPackages.map((pkg, i) => (
                <motion.div
                  key={pkg.id}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.6 }}
                >
                  <PackageCard pkg={pkg} index={i} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* About band */}
      <section className="bg-charcoal py-24">
        <div className="container-app grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <p className="eyebrow !text-champagne-300">About BookMyShoot</p>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight text-ivory-100 sm:text-4xl">
              One photographer. Every frame, considered.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-ivory-200/75">
              BookMyShoot is a one-owner photography studio based in Manchester. No marketplaces,
              no middlemen — just a dedicated photographer who handles every booking, every shoot
              and every gallery personally.
            </p>
            <div className="mt-8 flex items-center gap-3 text-sm text-ivory-200/75">
              {['500+ shoots delivered', '8 categories', '5.0 average rating'].map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-champagne-400" /> {s}
                </span>
              ))}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="grid grid-cols-2 gap-4"
          >
            <img src="https://images.pexels.com/photos/33868458/pexels-photo-33868458.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Studio photography session" loading="lazy" className="aspect-[3/4] w-full rounded-2xl object-cover" />
            <img src="https://images.pexels.com/photos/17923723/pexels-photo-17923723.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Photographer with studio lighting" loading="lazy" className="mt-10 aspect-[3/4] w-full rounded-2xl object-cover" />
          </motion.div>
        </div>
      </section>

      {/* How booking works */}
      <section className="py-28 sm:py-36">
        <div className="container-app">
          <motion.div {...fadeUp} transition={{ duration: 0.7 }}>
            <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-600">
              (05) — The process
            </p>
            <h2 className="mt-5 max-w-2xl font-display text-4xl font-medium leading-[1.12] tracking-tightest text-charcoal sm:text-5xl">
              From first look to final gallery, in four steps.
            </h2>
          </motion.div>
          <div className="mt-16 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="border-t-2 border-charcoal/10 pt-6"
              >
                <p className="font-display text-sm italic text-champagne-600">{step.n}</p>
                <h3 className="mt-3 font-display text-xl font-medium text-charcoal">{step.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{step.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white py-28 sm:py-36">
        <div className="container-app">
          <motion.div {...fadeUp} transition={{ duration: 0.7 }} className="mb-14 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-600">
              (06) — In their words
            </p>
            <h2 className="mt-5 font-display text-4xl font-medium tracking-tightest text-charcoal sm:text-5xl">
              Kind words from Manchester
            </h2>
          </motion.div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {(testimonials ?? []).map((t, i) => (
              <motion.figure
                key={t.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07, duration: 0.5 }}
                className={`flex h-full flex-col rounded-3xl p-8 ${i === 0 ? 'bg-charcoal text-ivory-100' : 'bg-ivory-100'}`}
              >
                <span className="flex gap-0.5">
                  {Array.from({ length: t.rating }).map((_, s) => (
                    <Star key={s} className={`h-3.5 w-3.5 ${i === 0 ? 'fill-champagne-400 text-champagne-400' : 'fill-champagne-500 text-champagne-500'}`} />
                  ))}
                </span>
                <blockquote className={`mt-5 flex-1 font-display text-lg leading-snug ${i === 0 ? 'text-ivory-100' : 'text-charcoal'}`}>
                  "{t.quote}"
                </blockquote>
                <figcaption className={`mt-6 text-xs ${i === 0 ? 'text-ivory-200/60' : 'text-muted'}`}>
                  <span className={`font-semibold ${i === 0 ? 'text-champagne-300' : 'text-charcoal'}`}>{t.author_name}</span>
                  {t.author_location && ` — ${t.author_location}`}
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-28 sm:py-36">
        <div className="container-app grid gap-14 lg:grid-cols-12">
          <motion.div {...fadeUp} transition={{ duration: 0.7 }} className="lg:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-600">
              (07) — Questions
            </p>
            <h2 className="mt-5 font-display text-4xl font-medium leading-[1.12] tracking-tightest text-charcoal sm:text-5xl">
              Everything you're wondering, answered.
            </h2>
            <Link
              to="/faq"
              className="group mt-8 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide2 text-charcoal"
            >
              All FAQs
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
          <motion.div {...fadeUp} transition={{ duration: 0.7, delay: 0.1 }} className="lg:col-span-7">
            <div className="border-t border-line">
              {faqs.map((f, i) => (
                <div key={i} className="border-b border-line">
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left"
                    aria-expanded={openFaq === i}
                  >
                    <span className="font-display text-xl font-medium text-charcoal">{f.q}</span>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${openFaq === i ? 'rotate-45 border-champagne-500 bg-champagne-400 text-charcoal' : 'border-line text-muted'}`}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M8 3v10M3 8h10" strokeLinecap="round" />
                      </svg>
                    </span>
                  </button>
                  {openFaq === i && (
                    <p className="-mt-1 pb-7 pr-12 text-sm leading-relaxed text-muted">{f.a}</p>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Newsletter / closing CTA */}
      <section className="relative overflow-hidden bg-charcoal py-28 sm:py-36">
        <div className="absolute inset-0 opacity-20">
          <img
            src="https://images.pexels.com/photos/6182/man-hands-photographer-cameras.jpg?auto=compress&cs=tinysrgb&w=1600"
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="container-app relative z-10 text-center">
          <motion.div {...fadeUp} transition={{ duration: 0.7 }}>
            <p className="text-[11px] font-semibold uppercase tracking-wide3 text-champagne-300">
              Discover. Capture. Book.
            </p>
            <h2 className="mx-auto mt-6 max-w-2xl font-display text-4xl font-medium leading-[1.1] tracking-tightest text-ivory-100 sm:text-6xl">
              Your moment deserves more than a phone photo.
            </h2>
            <form
              className="mx-auto mt-12 flex max-w-md flex-col gap-3 sm:flex-row"
              onSubmit={(e) => e.preventDefault()}
            >
              <input
                type="email"
                required
                placeholder="Your email address"
                className="flex-1 rounded-full border border-ivory-100/25 bg-ivory-100/5 px-6 py-4 text-sm text-ivory-100 placeholder:text-ivory-200/50 backdrop-blur focus:border-champagne-400 focus:outline-none"
              />
              <button className="rounded-full bg-champagne-400 px-8 py-4 text-[12px] font-semibold uppercase tracking-wide2 text-charcoal transition-colors hover:bg-champagne-300">
                Stay in the frame
              </button>
            </form>
            <div className="mt-14 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-xs text-ivory-200/60">
              {['Secure Stripe payments', 'Free cancellation 14 days', 'Private online gallery'].map((t) => (
                <span key={t} className="inline-flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-champagne-400" /> {t}
                </span>
              ))}
            </div>
            {(packages ?? []).length > 0 && (
              <p className="mt-10 text-xs text-ivory-200/50">
                Sessions from {formatPrice(Math.min(...(packages ?? []).map((p) => p.price_pence)))}
              </p>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
}




