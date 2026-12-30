import { useState } from 'react';
import { Camera, Heart, Maximize2 } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Lightbox, useImageViewer } from '@/components/Lightbox';
import { useCustomerFavourites, useToggleFavourite } from '@/lib/dashboardQueries';
import { useAuthStore } from '@/stores/authStore';
import { formatPrice, formatDuration } from '@/lib/format';
import { PackageGridSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Button, ButtonLink } from '@/components/ui/Button';

const PAGE_SIZE = 4;
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';

export function FavouritesPage() {
  const customer = useAuthStore((s) => s.customer);
  const { data: favourites, isLoading, isError, refetch } = useCustomerFavourites(customer?.id);
  const toggle = useToggleFavourite(customer?.id);
  const { viewerProps, openViewer } = useImageViewer();
  const [page, setPage] = useState(1);
  const [removed, setRemoved] = useState<{ id: string; name: string } | null>(null);

  const list = favourites ?? [];
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const photoItems = list
    .filter((entry) => entry.packages?.cover_image_url)
    .map((entry) => ({
      id: entry.packages!.id,
      image_url: entry.packages!.cover_image_url!,
      title: entry.packages!.name,
      caption: entry.packages!.tagline || undefined,
    }));

  const remove = (id: string, name: string) => {
    setRemoved(null);
    toggle.mutate({ packageId: id, favourited: true }, { onSuccess: () => setRemoved({ id, name }) });
  };
  const undo = () => {
    if (!removed) return;
    toggle.mutate({ packageId: removed.id, favourited: false }, { onSuccess: () => setRemoved(null) });
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-col items-start gap-5 rounded-3xl border border-line bg-white p-6 shadow-card sm:flex-row sm:items-end sm:justify-between sm:p-10">
        <div>
          <h1 className="font-display text-4xl font-light text-espresso sm:text-5xl">Favourites</h1>
          <p className="mt-3 text-base text-muted" aria-live="polite">
            {isLoading || isError
              ? 'Your saved sessions.'
              : `${list.length} saved ${list.length === 1 ? 'session' : 'sessions'}, ready when you are.`}
          </p>
        </div>
        <ButtonLink to="/dashboard/services" size="sm">Browse packages</ButtonLink>
      </header>

      {removed && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blush-300 bg-blush-100 px-5 py-3 text-sm text-espresso">
          <p>{removed.name} was removed.</p>
          <button type="button" onClick={undo} disabled={toggle.isPending} className={`min-h-11 font-semibold text-terracotta underline ${focusRing}`}>
            Undo
          </button>
        </div>
      )}
      {toggle.isError && (
        <p role="alert" className="rounded-2xl bg-error-light p-4 text-sm text-error-dark">
          We couldn't update your favourites. Please try again.
        </p>
      )}

      {isLoading ? (
        <PackageGridSkeleton count={4} />
      ) : isError ? (
        <EmptyState
          title="We couldn't load your favourites"
          description="Please try again in a moment."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="No favourites yet"
          description="Tap the heart on a package to keep it here."
          action={<ButtonLink to="/dashboard/services" size="sm">Browse packages</ButtonLink>}
        />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((f) => {
            const pkg = f.packages;
            const name = pkg?.name ?? 'Unavailable package';
            return (
              <li key={f.id} className="group flex min-w-0 flex-col rounded-[2rem] border border-line bg-white p-2 shadow-card transition-shadow hover:shadow-card-hover">
                <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-espresso">
                  {pkg?.cover_image_url ? (
                    <button
                      type="button"
                      onClick={() => {
                        const idx = photoItems.findIndex((item) => item.id === pkg.id);
                        openViewer(photoItems, idx >= 0 ? idx : 0);
                      }}
                      aria-label={`View ${name} photo full size`}
                      className="group/img absolute inset-0 block h-full w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-terracotta"
                    >
                      <img src={pkg.cover_image_url} alt={name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover/img:scale-105 motion-reduce:transform-none motion-reduce:transition-none" />
                    </button>
                  ) : (
                    <Camera className="absolute inset-0 m-auto h-8 w-8 text-honey-300" strokeWidth={1.25} aria-hidden="true" />
                  )}
                  {pkg?.cover_image_url && (
                    <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-espresso shadow-card">
                      <Maximize2 className="h-4 w-4 text-terracotta" aria-hidden="true" />
                      View photo
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={toggle.isPending}
                    onClick={() => remove(f.package_id, name)}
                    aria-label={`Remove ${name} from favourites`}
                    className={`absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-card disabled:opacity-60 ${focusRing}`}
                  >
                    <Heart className="h-5 w-5 fill-terracotta text-terracotta" aria-hidden="true" />
                  </button>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso/90 via-espresso/60 to-transparent p-4 pt-16">
                    <h2 className="font-display text-2xl font-light leading-tight text-cream">{name}</h2>
                    {pkg && <p className="mt-2 font-display text-3xl tabular-nums text-honey-300">{formatPrice(pkg.price_pence)}</p>}
                  </div>
                </div>

                <div className="flex flex-1 flex-col px-3 pb-2 pt-3">
                  {pkg ? (
                    <>
                      <p className="text-sm text-muted">
                        {formatDuration(pkg.duration_minutes)}, {pkg.num_edited_photos} edited{' '}
                        {pkg.num_edited_photos === 1 ? 'photo' : 'photos'}
                      </p>
                      <div className="mt-auto flex items-center gap-4 pt-3">
                        <ButtonLink to="/book/$slug" params={{ slug: pkg.slug }} size="sm" className="flex-1">
                          Book now
                        </ButtonLink>
                        <Link
                          to="/dashboard/services/$slug"
                          params={{ slug: pkg.slug }}
                          aria-label={`View details for ${name}`}
                          className={`text-sm font-semibold text-terracotta underline underline-offset-4 hover:text-terracotta-600 ${focusRing}`}
                        >
                          Details
                        </Link>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted">This session can't be booked right now.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && !isError && pages > 1 && (
        <nav aria-label="Favourite pages" className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
          <p className="text-sm text-muted" aria-live="polite">Page {current} of {pages}</p>
          <Button variant="ghost" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
        </nav>
      )}
      <Lightbox {...viewerProps} />
    </div>
  );
}
