import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, ArrowRight } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { TableSkeleton, EmptyState } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';

export function FavouritesPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: favourites, isLoading } = useCustomerFavourites(customer?.id);
  const toggleFavourite = useToggleFavourite(customer?.id);
  const reduceMotion = useReducedMotion();
  const list = useMemo(() => favourites ?? [], [favourites]);

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-6xl space-y-6">
      {isLoading ? (
        <TableSkeleton rows={3} />
      ) : list.length === 0 ? (
        <EmptyState icon={<Heart className="h-6 w-6" />} title="No favourites yet" description="Save a package you love and it will appear here." action={<ButtonLink to="/dashboard/services" size="sm">Browse packages</ButtonLink>} />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((f, i) => (
            <motion.div key={f.id} initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.03 }} className="group overflow-hidden rounded-2xl border border-line bg-white shadow-card">
              <Link to={"/dashboard/services/$slug" as never} params={{ slug: f.packages?.slug ?? '' } as any} className="block overflow-hidden">
                {f.packages?.cover_image_url ? (
                  <img src={f.packages.cover_image_url} alt={f.packages.name} className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                ) : (
                  <div className="aspect-[4/3] w-full bg-ivory-200" />
                )}
              </Link>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={"/dashboard/services/$slug" as never} params={{ slug: f.packages?.slug ?? '' } as any}>
                      <h3 className="font-display text-lg font-semibold text-charcoal transition-colors hover:text-champagne-700">{f.packages?.name}</h3>
                    </Link>
                    <p className="mt-1 text-xs text-muted">{formatDuration(f.packages?.duration_minutes ?? 0)} · {f.packages?.num_edited_photos} edited photos</p>
                  </div>
                  <p className="shrink-0 text-[13px] font-semibold text-charcoal">{formatPrice(f.packages?.price_pence ?? 0)}</p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                  <ButtonLink to="/book/$slug" params={{ slug: f.packages?.slug ?? '' } as any} size="sm">
                    Book now <ArrowRight className="h-3.5 w-3.5" />
                  </ButtonLink>
                  <button
                    onClick={() => toggleFavourite.mutate({ packageId: f.package_id, favourited: true })}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-[12px] font-medium text-muted transition-colors hover:text-error"
                    aria-label={`Remove ${f.packages?.name ?? 'package'} from favourites`}
                  >
                    <Heart className="h-4 w-4 fill-error text-error" /> Remove
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
