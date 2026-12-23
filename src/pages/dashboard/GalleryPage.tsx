import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Images } from 'lucide-react';
import { useGallery } from '@/lib/publicQueries';
import { Lightbox } from '@/components/Lightbox';
import { EmptyState, GallerySkeleton } from '@/components/ui/Feedback';

/* Deliberately varied crops for an asymmetrical editorial masonry rhythm. */
const ASPECTS = [
  'aspect-[3/4]',
  'aspect-[4/5]',
  'aspect-[2/3]',
  'aspect-[1/1]',
  'aspect-[4/5]',
  'aspect-[3/4]',
  'aspect-[4/3]',
  'aspect-[1/1]',
];

function aspectFor(index: number) {
  return ASPECTS[index % ASPECTS.length];
}

export function DashboardGalleryPage() {
  const { data: images, isLoading } = useGallery();
  const [activeCategory, setActiveCategory] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const reduce = useReducedMotion();

  const categories = useMemo(() => {
    const labels = new Map<string, string>();
    for (const img of images ?? []) {
      const raw = (img.category_label || img.categories?.name || '').trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      if (!labels.has(key)) labels.set(key, raw);
    }
    return Array.from(labels.entries()).map(([key, label]) => ({ key, label }));
  }, [images]);

  const filtered = useMemo(() => (images ?? []).filter((img) => {
    if (activeCategory === 'all') return true;
    const raw = (img.category_label || img.categories?.name || '').trim().toLowerCase();
    return raw === activeCategory;
  }), [images, activeCategory]);

  const reveal = (index: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.12 },
          transition: {
            duration: 0.7,
            delay: Math.min((index % 6) * 0.06, 0.3),
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  const chipClass = (active: boolean) =>
    `min-h-10 max-w-full rounded-full border px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400 ${
      active
        ? 'border-ink bg-ink text-ivory-100'
        : 'border-line bg-white/70 text-charcoal-700 hover:border-champagne-400 hover:bg-white hover:text-charcoal'
    }`;

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mx-auto w-full max-w-7xl"
    >
      <div className="overflow-hidden rounded-[28px] border border-line bg-ivory">
        {/* Editorial page heading */}
        <header className="flex flex-col gap-6 px-5 pb-7 pt-8 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8 sm:pt-10 lg:px-11">
          <div className="min-w-0">
            <p className="eyebrow-dark">The gallery</p>
            <h1 className="mt-4 font-display text-[2.5rem] font-light leading-[0.95] tracking-editorial text-charcoal sm:text-5xl lg:text-6xl">
              Studio work,{' '}
              <span className="italic font-light text-champagne-600">for your next idea</span>.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
              Browse studio work for inspiration for your next shoot.
            </p>
          </div>
          <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-line bg-white px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wide4 text-charcoal-700 shadow-card sm:self-auto">
            <Images className="h-4 w-4 text-champagne-600" aria-hidden="true" />
            {(images ?? []).length} photos
          </div>
        </header>

        {/* Hairline category chips */}
        <div className="border-y border-line px-5 py-4 sm:px-8 lg:px-11">
          <div className="flex flex-wrap gap-2.5" role="group" aria-label="Filter gallery by category">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              aria-pressed={activeCategory === 'all'}
              className={chipClass(activeCategory === 'all')}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                aria-pressed={activeCategory === cat.key}
                className={chipClass(activeCategory === cat.key)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Image-dominant asymmetrical masonry */}
        <div className="px-5 py-7 sm:px-8 sm:py-8 lg:px-11">
          {isLoading ? (
            <GallerySkeleton count={8} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Camera className="h-6 w-6" />}
              title="No gallery images yet"
              description="Photos added by the admin will appear here."
            />
          ) : (
            <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
              {filtered.map((img, idx) => (
                <motion.button
                  key={img.id}
                  type="button"
                  {...reveal(idx)}
                  onClick={() => setLightboxIndex(idx)}
                  className="group mb-4 block w-full overflow-hidden rounded-2xl bg-ivory-200 text-left ring-1 ring-line/70 transition-shadow duration-500 hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-400"
                >
                  <div className={`relative w-full overflow-hidden ${aspectFor(idx)}`}>
                    <img
                      src={img.image_url}
                      alt={img.title}
                      loading={idx < 6 ? 'eager' : 'lazy'}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/75 via-charcoal-950/15 to-transparent opacity-100 transition-opacity duration-500 lg:opacity-0 lg:group-hover:opacity-100" />
                    <div className="absolute inset-x-0 bottom-0 p-4 opacity-100 transition-opacity duration-500 lg:opacity-0 lg:group-hover:opacity-100">
                      <p className="text-[10px] font-semibold uppercase tracking-wide2 text-champagne-300">
                        {String(idx + 1).padStart(2, '0')}
                      </p>
                      <p className="mt-1.5 line-clamp-2 font-display text-lg font-medium leading-tight text-ivory-100">
                        {img.title}
                      </p>
                      <p className="mt-1 truncate text-[10px] uppercase tracking-[0.16em] text-ivory-200/75">
                        {img.category_label || img.categories?.name || 'Gallery'}
                      </p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </div>

      <Lightbox
        images={filtered}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </motion.div>
  );
}
