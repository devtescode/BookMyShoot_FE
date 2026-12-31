import { useState } from 'react';
import { Camera } from 'lucide-react';
import { useGallery } from '@/lib/publicQueries';
import { Lightbox } from '@/components/Lightbox';
import { EmptyState, GallerySkeleton } from '@/components/ui/Feedback';
import { Button, ButtonLink } from '@/components/ui/Button';

const BATCH = 14;
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta';

export function DashboardGalleryPage() {
  const { data: images, isLoading, isError, refetch } = useGallery();
  const [limit, setLimit] = useState(BATCH);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Featured work leads.
  const all = [...(images ?? [])].sort((a, b) => Number(b.featured) - Number(a.featured));
  const visible = all.slice(0, limit);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <header className="space-y-4 rounded-3xl bg-espresso px-5 py-8 text-cream sm:px-10 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-champagne-300">Studio gallery</p>
        <h1 className="font-display text-3xl leading-tight sm:text-5xl">Moments from behind the lens.</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-cream/80 sm:text-base">
          A selection of recent sessions and studio work. Tap any frame to view it full screen.
        </p>
        <ButtonLink to="/dashboard/services" variant="secondary" size="sm">
          Explore packages
        </ButtonLink>
      </header>

      {isLoading ? (
        <GallerySkeleton count={8} />
      ) : isError ? (
        <div role="alert" className="rounded-2xl border border-error/20 bg-white p-6 text-center shadow-card">
          <p className="font-semibold text-charcoal">We couldn’t load the gallery.</p>
          <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
          <Button className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : all.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-6 w-6" />}
          title="No photos in the gallery yet"
          description="Our latest sessions will appear here soon. Explore packages to plan your own shoot."
          action={<ButtonLink to="/dashboard/services">Browse packages</ButtonLink>}
        />
      ) : (
        <section aria-label="Gallery photos" className="space-y-6">
          <p className="text-sm text-muted">
            Showing {visible.length} of {all.length} {all.length === 1 ? 'photo' : 'photos'}
          </p>

          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((img, index) => (
              <li key={img.id} className="group overflow-hidden rounded-2xl bg-white shadow-card transition-shadow hover:shadow-card-hover">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`Open ${img.title} in viewer`}
                  className={`relative block aspect-[4/3] w-full overflow-hidden bg-ivory-200 text-left ${focusRing}`}
                >
                  <img
                    src={img.image_url}
                    alt={img.title}
                    loading={index < 6 ? 'eager' : 'lazy'}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  {img.featured && (
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-terracotta shadow-card">
                      Featured
                    </span>
                  )}
                </button>
                <div className="p-4">
                  <p className="whitespace-pre-line break-words font-display text-xl leading-snug text-charcoal">{img.title}</p>
                </div>
              </li>
            ))}
          </ul>

          {limit < all.length && (
            <div className="flex justify-center pt-2">
              <Button variant="secondary" onClick={() => setLimit((n) => n + BATCH)}>
                Load more photos
              </Button>
            </div>
          )}
        </section>
      )}

      <Lightbox images={visible} index={lightboxIndex} onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
    </div>
  );
}
