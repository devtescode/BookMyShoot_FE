import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, ArrowRight, Camera } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { PackageGridSkeleton, EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function FavouritesPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: favourites, isLoading } = useCustomerFavourites(customer?.id);
  const toggleFavourite = useToggleFavourite(customer?.id);
  const reduceMotion = useReducedMotion();
  const list = useMemo(() => favourites ?? [], [favourites]);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mx-auto w-full max-w-6xl overflow-x-hidden"
    >
      <div className="overflow-hidden rounded-[28px] border border-line bg-ivory">
        {/* Ink editorial masthead */}
        <header className="film-grain relative overflow-hidden bg-ink px-5 py-8 text-ivory-100 sm:px-8 sm:py-10 lg:px-11">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(199,167,122,0.16),transparent_60%)]"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <p className="eyebrow">Favourites</p>
              <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-ivory-50 sm:text-5xl lg:text-6xl">
                Saved for <span className="italic font-light text-champagne-300">you</span>.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-7 text-ivory-300/80">
                A private edit of the shoots you love — book one whenever the moment feels right.
              </p>
            </div>
            <p
              aria-live="polite"
              className="shrink-0 text-[10px] font-semibold uppercase tracking-wide4 text-champagne-400 sm:pb-2"
            >
              {isLoading ? 'Loading' : `${list.length} saved`}
            </p>
          </div>
        </header>

        <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
          {isLoading ? (
            <PackageGridSkeleton count={4} />
          ) : list.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-6 w-6" />}
              title="No favourites yet"
              description="Save a package you love and it will appear here."
              action={<ButtonLink to="/dashboard/services" size="sm">Browse packages</ButtonLink>}
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {list.map((f, i) => (
                <motion.article
                  key={f.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.6,
                    delay: reduceMotion ? 0 : Math.min(i * 0.06, 0.3),
                    ease: EASE,
                  }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow duration-500 hover:shadow-card-hover"
                >
                  {/* Large cropped package photograph */}
                  <Link
                    to="/dashboard/services/$slug"
                    params={{ slug: f.packages?.slug ?? '' }}
                    className="relative block aspect-[4/5] overflow-hidden bg-ivory-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-champagne-400"
                  >
                    {f.packages?.cover_image_url ? (
                      <img
                        src={f.packages.cover_image_url}
                        alt={f.packages.name}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-ivory-100 to-ivory-300/70">
                        <Camera className="h-7 w-7 text-champagne-600" strokeWidth={1.25} aria-hidden="true" />
                        <span className="text-[10px] font-semibold uppercase tracking-wide4 text-muted">Photoshoot</span>
                      </div>
                    )}
                    <span
                      aria-hidden="true"
                      className="absolute left-4 top-4 inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-white/30 bg-charcoal-950/50 px-2 text-[10px] font-semibold tracking-[0.18em] text-ivory-50 backdrop-blur-sm"
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <p className="text-[10px] font-semibold uppercase tracking-wide4 text-muted">
                      {formatDuration(f.packages?.duration_minutes ?? 0)} · {f.packages?.num_edited_photos} edited photos
                    </p>
                    <h2 className="mt-3 font-display text-2xl font-light leading-tight tracking-editorial text-charcoal">
                      <Link
                        to="/dashboard/services/$slug"
                        params={{ slug: f.packages?.slug ?? '' }}
                        className="transition-colors duration-300 hover:text-champagne-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                      >
                        {f.packages?.name}
                      </Link>
                    </h2>

                    {/* Transparent pricing */}
                    <div className="mt-auto pt-6">
                      <p className="text-[10px] font-semibold uppercase tracking-wide4 text-muted">Price</p>
                      <p className="mt-2 font-display text-[2rem] font-light leading-none tracking-tight text-charcoal tabular-nums">
                        {formatPrice(f.packages?.price_pence ?? 0)}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                      <ButtonLink to="/book/$slug" params={{ slug: f.packages?.slug ?? '' }} size="sm">
                        Book now <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </ButtonLink>
                      <button
                        type="button"
                        onClick={() => toggleFavourite.mutate({ packageId: f.package_id, favourited: true })}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-muted transition-colors duration-300 hover:text-error focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error"
                        aria-label={`Remove ${f.packages?.name ?? 'package'} from favourites`}
                      >
                        <Heart className="h-4 w-4 fill-error text-error" aria-hidden="true" /> Remove
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
