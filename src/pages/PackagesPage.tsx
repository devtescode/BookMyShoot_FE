import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Star, ArrowRight, ImagePlus } from 'lucide-react';
import { usePackages } from '@/lib/publicQueries';
import { PageHero } from '@/components/layout/PageHero';
import { EmptyState, PackageGridSkeleton } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';
import { formatPrice, formatDuration } from '@/lib/format';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PackagesPage() {
  const { data: packages, isLoading } = usePackages();
  const reduce = useReducedMotion();
  const items = (packages ?? []).filter((p) => p.available !== false);
  const featured = items.find((p) => p.featured) ?? items[0];
  const rest = featured ? items.filter((p) => p.id !== featured.id) : [];

  const reveal = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.75, ease: EASE },
      };

  return (
    <main className="overflow-x-hidden bg-cream text-espresso">
      <PageHero
        eyebrow="BookMyShoot — Services"
        title={<>Services &amp; <span className="italic font-light text-honey-300">Pricing</span></>}
        description="Choose a package that fits your moment. From intimate portraits to joyful celebrations, every session includes a calm experience and beautifully edited images."
        image={items[0]?.cover_image_url ?? undefined}
      >
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-hairline pt-6 text-xs uppercase tracking-wide2 text-cream/80">
          <span className="inline-flex items-center gap-2">
            <Star className="h-3.5 w-3.5 text-honey-300" />
            Hand-edited photos
          </span>
          <span aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-honey-300 sm:inline-block" />
          <span className="inline-flex items-center gap-2">
            <Camera className="h-3.5 w-3.5 text-honey-300" />
            Manchester studio &amp; location
          </span>
        </div>
      </PageHero>

      <section className="film-grain relative bg-cream text-espresso">
        <div className="container-app relative z-10 py-20 sm:py-28 lg:py-36">
          <motion.div {...reveal} className="grid gap-8 border-b border-line pb-12 lg:grid-cols-12 lg:items-end lg:pb-16">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-terracotta" />
                <p className="eyebrow-dark">01 — The Collection</p>
              </div>
              <h2 className="display-lg mt-6 max-w-3xl text-espresso">
                Sessions, <span className="italic font-light text-terracotta">considered</span> from first frame to final gallery.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-muted lg:col-span-4 lg:justify-self-end">
              Every package is a calm, unhurried experience with hand-edited photographs. Select a session to see what is included and reserve your date.
            </p>
          </motion.div>

          {isLoading ? (
            <div className="pt-14">
              <PackageGridSkeleton count={6} />
            </div>
          ) : items.length === 0 ? (
            <div className="pt-14">
              <EmptyState
                icon={<Camera className="h-6 w-6" />}
                title="No packages available yet"
                description="New sessions and pricing will appear here soon."
              />
            </div>
          ) : (
            <div className="pt-14 sm:pt-20">
              {featured && (
                <motion.div {...reveal}>
                  <Link
                    to="/packages/$slug"
                    params={{ slug: featured.slug }}
                    className="group grid min-w-0 gap-6 rounded-3xl border border-line bg-white p-4 shadow-card transition-shadow duration-500 hover:shadow-card-hover sm:p-6 lg:grid-cols-12 lg:items-center lg:gap-10 lg:p-8"
                  >
                    <div className="relative min-w-0 overflow-hidden rounded-2xl bg-blush-100 lg:col-span-7">
                      <div className="aspect-[4/5] w-full overflow-hidden sm:aspect-[5/4] lg:aspect-[6/5]">
                        {featured.cover_image_url ? (
                          <img
                            src={featured.cover_image_url}
                            alt={featured.name}
                            className={`h-full w-full object-cover object-[50%_35%] ${
                              reduce ? '' : 'transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]'
                            }`}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-blush-100 text-terracotta/60">
                            <Camera className="h-10 w-10" strokeWidth={1} />
                          </div>
                        )}
                      </div>
                      {featured.featured && (
                        <span className="absolute left-5 top-5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide3 text-terracotta shadow-card backdrop-blur-sm">
                          Featured session
                        </span>
                      )}
                      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-terracotta/50" />
                    </div>

                    <div className="min-w-0 lg:col-span-5">
                      <div className="flex items-center gap-3">
                        <span className="font-display text-sm italic text-terracotta">01</span>
                        <span aria-hidden="true" className="h-px w-6 bg-terracotta/40" />
                        <p className="eyebrow-dark">{featured.categories?.name ?? 'Signature session'}</p>
                      </div>
                      <h3 className="display-md mt-5 text-espresso">{featured.name}</h3>
                      {featured.tagline && (
                        <p className="mt-3 font-display text-xl font-light italic leading-snug text-espresso-700">
                          {featured.tagline}
                        </p>
                      )}
                      <p className="mt-5 max-w-md text-sm leading-7 text-muted">{featured.description}</p>

                      <div className="mt-8 border-t border-line pt-6">
                        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
                          <p className="font-display text-4xl font-light tracking-tightest text-espresso sm:text-5xl">
                            {formatPrice(featured.price_pence)}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide2 text-muted">
                            <span>{formatDuration(featured.duration_minutes)}</span>
                            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-terracotta" />
                            <span>{featured.num_edited_photos} edited photos</span>
                          </div>
                        </div>
                        <div className="mt-7 flex items-center justify-between gap-4 border-t border-line pt-5">
                          <span className="text-xs font-medium uppercase tracking-wide4 text-espresso-700 transition-colors duration-500 group-hover:text-terracotta">
                            View this session
                          </span>
                          <span
                            aria-hidden="true"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-espresso transition-all duration-500 group-hover:border-terracotta group-hover:bg-terracotta group-hover:text-white"
                          >
                            <ArrowRight className={`h-4 w-4 ${reduce ? '' : 'transition-transform duration-500 group-hover:translate-x-0.5'}`} />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              )}

              {rest.length > 0 && (
                <div className="grid gap-x-10 gap-y-14 pt-14 sm:grid-cols-2 lg:gap-x-16 lg:gap-y-24 lg:pt-24">
                  {rest.map((pkg, index) => (
                    <motion.div
                      key={pkg.id}
                      {...reveal}
                      transition={
                        reduce
                          ? undefined
                          : { duration: 0.75, delay: Math.min(index * 0.06, 0.24), ease: EASE }
                      }
                      className={`min-w-0 ${index % 2 === 1 ? 'lg:mt-24' : ''}`}
                    >
                      <Link to="/packages/$slug" params={{ slug: pkg.slug }} className="group flex h-full min-w-0 flex-col rounded-3xl border border-line bg-white p-4 shadow-card transition-shadow duration-300 hover:shadow-card-hover sm:p-5">
                        <div className="flex items-center justify-between gap-4 px-1">
                          <span className="font-display text-sm italic text-terracotta">
                            {String(index + 2).padStart(2, '0')}
                          </span>
                          <p className="eyebrow-dark text-right">{pkg.categories?.name ?? 'Session'}</p>
                        </div>

                        <div className={`relative mt-4 overflow-hidden rounded-2xl bg-blush-100 ${index % 3 === 0 ? 'aspect-[4/5]' : 'aspect-[5/4]'}`}>
                          {pkg.cover_image_url ? (
                            <img
                              src={pkg.cover_image_url}
                              alt={pkg.name}
                              loading="lazy"
                              className={`h-full w-full object-cover object-[50%_35%] ${
                                reduce ? '' : 'transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]'
                              }`}
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center bg-blush-100 text-terracotta/60">
                              <Camera className="h-9 w-9" strokeWidth={1} />
                            </div>
                          )}
                          {pkg.featured && (
                            <span className="absolute left-4 top-4 rounded-full bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide3 text-terracotta shadow-card backdrop-blur-sm">
                              Featured
                            </span>
                          )}
                        </div>

                        <div className="mt-5 flex flex-1 flex-col px-1">
                          <h3 className="display-md text-espresso">{pkg.name}</h3>
                          {pkg.tagline && <p className="mt-2 text-sm leading-6 text-muted">{pkg.tagline}</p>}

                          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 border-t border-line pt-4">
                            <p className="font-display text-3xl font-light tracking-tightest text-espresso">
                              {formatPrice(pkg.price_pence)}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide2 text-muted">
                              <span>{formatDuration(pkg.duration_minutes)}</span>
                              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-terracotta" />
                              <span>{pkg.num_edited_photos} edited photos</span>
                            </div>
                          </div>

                          <div className="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-medium uppercase tracking-wide4 text-terracotta transition-colors duration-500">
                            Discover the session
                            <ArrowRight className={`h-3.5 w-3.5 ${reduce ? '' : 'transition-transform duration-500 group-hover:translate-x-0.5'}`} />
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-blush-300 bg-blush text-espresso">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-white/40 blur-3xl"
        />
        <div className="container-app relative z-10 py-20 sm:py-28 lg:py-32">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-terracotta" />
                <p className="eyebrow-dark">02 — Bespoke Sessions</p>
              </div>
              <h2 className="display-lg mt-6 max-w-2xl text-espresso">
                Need something <span className="italic font-light text-terracotta">different</span>?
              </h2>
              <p className="mt-6 max-w-xl text-sm leading-7 text-espresso/80">
                If you have a specific shoot idea, send us your details and a reference image. The studio will review it and reply with a custom price.
              </p>
            </div>
            <div className="lg:col-span-4 lg:justify-self-end">
              <ButtonLink to="/dashboard/special-request" size="lg" className="w-full sm:w-auto">
                <ImagePlus className="h-4 w-4" />
                Request a custom shoot
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
            </div>
          </motion.div>

          <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-terracotta/20 pt-6 text-xs uppercase tracking-wide4 text-espresso/80">
            <span className="inline-flex items-center gap-2">
              <Star className="h-3.5 w-3.5 text-terracotta" />
              Hand-edited photos
            </span>
            <span className="inline-flex items-center gap-2">
              <Camera className="h-3.5 w-3.5 text-terracotta" />
              Manchester studio &amp; location
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
