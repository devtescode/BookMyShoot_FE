import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Star } from 'lucide-react';
import { useBusinessSettings, useCategories, useGallery, usePackages, useApprovedReviews, useTestimonials } from '@/lib/publicQueries';
import { Lightbox } from '@/components/Lightbox';
import { formatDuration, formatPrice } from '@/lib/format';
import type { Review } from '@/lib/types';

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';
const primary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-terracotta px-6 text-sm font-semibold text-white transition-colors hover:bg-terracotta-600 ${focusRing}`;
const heading = 'font-display text-3xl font-light sm:text-4xl';
const rail = 'no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2';

export function HomePage() {
  const { data: categories } = useCategories();
  const { data: gallery } = useGallery();
  const { data: packages } = usePackages();
  const { data: testimonials } = useTestimonials();
  const { data: reviewData } = useApprovedReviews();
  const { data: settings } = useBusinessSettings();
  const [choice, setChoice] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const location = settings?.business_location || 'Manchester';
  const available = (packages ?? []).filter((p) => p.available);
  const featured = [...available].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 4);
  const frames = (gallery ?? []).slice(0, 8);

  // The hero follows the shoot type the visitor picks.
  const types = (categories ?? []).slice(0, 6);
  const selected = types.find((c) => c.id === choice);
  const matching = selected ? available.filter((p) => p.categories?.name === selected.name) : available;
  const fromPrice = matching.length ? formatPrice(Math.min(...matching.map((p) => p.price_pence))) : null;
  const heroPhoto = selected?.cover_image_url ?? (gallery?.find((g) => g.featured) ?? gallery?.[0])?.image_url;

  const reviews = ((reviewData ?? []) as Review[])
    .filter((r) => r.body?.trim())
    .map((r) => ({
      id: r.id,
      text: r.body,
      rating: r.rating,
      name: r.customers ? `${r.customers.first_name} ${r.customers.last_name}` : 'Client',
    }));
  const quotes = (
    reviews.length
      ? reviews
      : (testimonials ?? []).map((t) => ({ id: t.id, text: t.quote, rating: t.rating, name: t.author_name }))
  ).slice(0, 3);

  return (
    <div className="bg-cream text-espresso">
      {/* Full-screen photo; the booking card changes it */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-espresso text-cream">
        {heroPhoto && (
          <img key={heroPhoto} src={heroPhoto} alt={selected?.name ?? 'Recent studio work'} fetchPriority="high" className="hero-in absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/45 to-espresso/55" aria-hidden="true" />

        <div className="container-app relative grid w-full items-end gap-8 px-4 pb-10 pt-28 lg:grid-cols-[1fr_22rem]">
          <div>
            <p className="text-sm text-honey-300">Photography studio in {location}</p>
            <h1 className="mt-3 max-w-2xl text-balance font-display text-5xl font-light leading-none sm:text-7xl">
              One day you’ll want to <em className="text-honey-300">see this again.</em>
            </h1>
            <p className="mt-4 max-w-md text-base leading-7 text-cream/90">
              Birthdays, couples, families and you as you are now. Book the moment and keep it.
            </p>
          </div>

          <div className="rounded-3xl border border-line bg-white p-5 text-espresso shadow-card">
            <h2 className="text-base font-semibold">What’s your moment?</h2>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose a shoot type">
              {types.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={choice === c.id}
                  onClick={() => setChoice(choice === c.id ? null : c.id)}
                  className={`min-h-11 rounded-full px-4 text-sm ${focusRing} ${choice === c.id ? 'bg-blush font-semibold text-espresso ring-2 ring-terracotta/40' : 'bg-white text-espresso hover:bg-blush-100'}`}
                >
                  {c.name}
                </button>
              ))}
            </div>
            {fromPrice && (
              <p className="mt-4 text-sm text-muted" aria-live="polite">
                Sessions from <span className="font-display text-2xl text-espresso">{fromPrice}</span>
              </p>
            )}
            {selected ? (
              <Link to="/explore" search={{ category: selected.slug }} className={`${primary} mt-3 w-full`}>
                Find my {selected.name} shoot <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/packages" className={`${primary} mt-3 w-full`}>
                Choose my session <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Signature: a film strip of real work */}
      {frames.length > 0 && (
        <section aria-label="Recent work" className="bg-espresso py-4">
          <div className="film-window overflow-hidden">
            <div className="film-track flex w-max">
              {[0, 1].map((copy) => (
                <ul key={copy} className={`flex gap-2 pr-2 ${copy ? 'film-copy' : ''}`} aria-hidden={copy === 1}>
                  {frames.map((photo, i) => (
                    <li key={photo.id} className="film-frame w-44 shrink-0 py-4 sm:w-56">
                      <button type="button" tabIndex={copy ? -1 : 0} onClick={() => setLightbox(i)} aria-label={`Open ${photo.title || 'photo'}`} className="block aspect-[4/5] w-full overflow-hidden rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300">
                        <img src={photo.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
          <p className="mt-2 text-center text-sm text-cream/80">
            Picture yourself in one of these. <Link to="/gallery" className="font-semibold text-honey-300 underline">See the full gallery</Link>
          </p>
        </section>
      )}

      {featured.length > 0 && (
        <section className="container-app px-4 py-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className={heading}>Popular sessions</h2>
            <Link to="/packages" className="text-sm font-semibold text-terracotta underline">View all</Link>
          </div>
          <ul className={`${rail} mt-6 lg:grid lg:grid-cols-4`}>
            {featured.map((pkg) => (
              <li key={pkg.id} className="flex w-[75%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card sm:w-72 lg:w-auto">
                <Link to="/packages/$slug" params={{ slug: pkg.slug }} aria-label={`Details for ${pkg.name}`} className={`group relative block aspect-[4/5] overflow-hidden bg-blush ${focusRing}`}>
                  {pkg.cover_image_url && <img src={pkg.cover_image_url} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />}
                  <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-sm font-semibold text-espresso shadow-card">{formatPrice(pkg.price_pence)}</span>
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-base font-semibold">{pkg.name}</h3>
                  <p className="mb-3 text-sm text-muted">{formatDuration(pkg.duration_minutes)}, {pkg.num_edited_photos} edited photos</p>
                  <Link to="/book/$slug" params={{ slug: pkg.slug }} aria-label={`Book ${pkg.name}`} className={`${primary} mt-auto`}>Book now</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="experience" className="container-app px-4 py-14">
        <h2 className={heading}>How booking works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            ['Choose', 'Pick the package that fits your occasion and budget.'],
            ['Book', 'Select a date, time and place, then pay online.'],
            ['Shoot', 'Meet the studio and enjoy your session. Edited photos follow.'],
          ].map(([title, text], i) => (
            <li key={title} className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta text-sm font-semibold text-white">{i + 1}</span>
              <h3 className="mt-3 text-base font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {quotes.length > 0 && (
        <section className="container-app px-4 pb-14">
          <h2 className={heading}>From our clients</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {quotes.map((q) => (
              <li key={q.id} className="rounded-2xl border border-line bg-white p-5 shadow-card">
                <div className="flex gap-1" role="img" aria-label={`${q.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`h-4 w-4 ${n <= q.rating ? 'fill-terracotta text-terracotta' : 'text-line'}`} aria-hidden="true" />
                  ))}
                </div>
                <blockquote className="mt-3 line-clamp-5 text-sm leading-6">“{q.text}”</blockquote>
                <p className="mt-3 text-sm font-semibold">{q.name}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="relative overflow-hidden bg-espresso px-4 py-24 text-center text-cream">
        {frames[1] && <img src={frames[1].image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
        <div className="relative">
          <h2 className="font-display text-4xl font-light sm:text-5xl">This year only happens once.</h2>
          <p className="mx-auto mt-3 max-w-md text-base text-cream/90">Choose your session and pick a date that suits you.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/packages" className={primary}>Book my shoot</Link>
            <Link to="/contact" className={`inline-flex min-h-12 items-center rounded-full bg-white/15 px-6 text-sm font-semibold ${focusRing}`}>Ask a question</Link>
          </div>
        </div>
      </section>

      <style>{`
        .film-frame { background: repeating-linear-gradient(90deg, transparent 0 8px, rgba(255,255,255,.35) 8px 16px, transparent 16px 24px) top / 100% 8px no-repeat, repeating-linear-gradient(90deg, transparent 0 8px, rgba(255,255,255,.35) 8px 16px, transparent 16px 24px) bottom / 100% 8px no-repeat; }
        .film-track { animation: film 45s linear infinite; }
        .film-window:hover .film-track, .film-window:focus-within .film-track { animation-play-state: paused; }
        .hero-in { animation: hero 1.2s ease-out; }
        @keyframes film { to { transform: translateX(-50%); } }
        @keyframes hero { from { opacity: 0; transform: scale(1.05); } }
        @media (prefers-reduced-motion: reduce) {
          .film-track, .hero-in { animation: none; }
          .film-window { overflow-x: auto; }
          .film-copy { display: none; }
        }
      `}</style>

      <Lightbox images={frames} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />
    </div>
  );
}