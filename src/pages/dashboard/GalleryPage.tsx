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
  const [category, setCategory] = useState('all');
  const [limit, setLimit] = useState(BATCH);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Featured work leads.
  const all = [...(images ?? [])].sort((a, b) => Number(b.featured) - Number(a.featured));
  const labelOf = (img: (typeof all)[number]) => (img.category_label || img.categories?.name || '').trim();

  const categories = new Map<string, { label: string; count: number }>();
  for (const img of all) {
    const label = labelOf(img);
    if (!label) continue;
    const key = label.toLowerCase();
    const entry = categories.get(key) ?? { label, count: 0 };
    entry.count += 1;
    categories.set(key, entry);
  }

  const filtered = category === 'all' ? all : all.filter((img) => labelOf(img).toLowerCase() === category);
  const visible = filtered.slice(0, limit);
  const filters = [
    ['all', { label: 'All', count: all.length }] as const,
    ...Array.from(categories.entries()),
  ];

  const choose = (key: string) => {
    setCategory(key);
    setLimit(BATCH);
    setLightboxIndex(null);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-light text-charcoal sm:text-5xl">Gallery</h1>
          <p className="mt-2 text-sm text-muted">Find a look you like, then make it your own.</p>
        </div>
        <ButtonLink to="/packages" size="sm">Book a shoot</ButtonLink>
      </header>

      {categories.size > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter gallery by category">
          {filters.map(([key, { label, count }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={category === key}
              onClick={() => choose(key)}
              className={`min-h-11 rounded-full px-5 text-sm font-medium transition-colors ${focusRing} ${
                category === key ? 'border border-terracotta/30 bg-blush font-semibold text-espresso' : 'border border-line bg-white text-espresso hover:bg-blush-100'
              }`}
            >
              {label} <span className="ml-1 opacity-70">{count}</span>
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <GallerySkeleton count={8} />
      ) : isError ? (
        <EmptyState
          title="We couldn’t load the gallery"
          description="Check your connection and try again."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-6 w-6" />}
          title="No photos yet"
          description="New studio work will appear here."
        />
      ) : (
        <>
          <ul className="grid grid-flow-row-dense auto-rows-[12rem] grid-cols-2 gap-2 sm:auto-rows-[15rem] sm:gap-3 lg:grid-cols-4">
            {visible.map((img, i) => (
              <li key={img.id} className={i % 7 === 0 ? 'col-span-2 row-span-2' : ''}>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(i)}
                  aria-label={`Open ${img.title || 'studio photo'}`}
                  className={`group relative block h-full w-full overflow-hidden rounded-2xl bg-blush-100 text-left ${focusRing}`}
                >
                  <img
                    src={img.image_url}
                    alt=""
                    loading={i < 5 ? 'eager' : 'lazy'}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal-950/85 to-transparent px-3 pb-3 pt-10">
                    <span className={`block truncate font-display text-ivory-50 ${i % 7 === 0 ? 'text-2xl' : 'text-base'}`}>
                      {img.title || 'Studio work'}
                    </span>
                    {labelOf(img) && <span className="block truncate text-xs text-ivory-200">{labelOf(img)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              Showing {visible.length} of {filtered.length} photos
            </p>
            {visible.length < filtered.length && (
              <Button variant="secondary" onClick={() => setLimit((n) => n + BATCH)}>Show more photos</Button>
            )}
          </div>
        </>
      )}

      <section className="flex flex-col items-start gap-4 rounded-3xl border border-blush-300 bg-blush p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 className="font-display text-2xl font-light text-espresso">Want something like this?</h2>
          <p className="mt-1 text-sm text-espresso/80">Share your idea and the studio will send a quote.</p>
        </div>
        <ButtonLink to="/dashboard/special-request">Request a custom shoot</ButtonLink>
      </section>

      <Lightbox
        images={filtered}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}