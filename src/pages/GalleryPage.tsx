import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera } from 'lucide-react';
import { useGallery } from '@/lib/publicQueries';
import { GalleryThumb } from '@/components/GalleryThumb';
import { PageHero } from '@/components/layout/PageHero';
import { Lightbox } from '@/components/Lightbox';
import { EmptyState, GallerySkeleton } from '@/components/ui/Feedback';

const ASPECTS = [
  'aspect-[3/4]',
  'aspect-[4/5]',
  'aspect-[2/3]',
  'aspect-[1/1]',
  'aspect-[4/5]',
  'aspect-[3/4]',
  'aspect-[4/3]',
  'aspect-[2/3]',
];

function aspectFor(index: number) {
  return ASPECTS[index % ASPECTS.length];
}

export function GalleryPage() {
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

  const featured = filtered[0] ?? null;
  const rest = filtered.slice(1);

  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.15 },
          transition: { duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <main className="overflow-x-hidden bg-ink">
      <PageHero
        eyebrow="The Portfolio"
        title={<>Stories told through <span className="italic font-light text-champagne-300">light</span>.</>}
        description="A curated collection of real moments, crafted with care. Browse the work and find the style that feels like you."
      >
        <div className="mt-8 flex items-center gap-4 text-ivory-200/70">
          <span aria-hidden="true" className="h-px w-10 bg-champagne-400/70" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em]">
            {isLoading ? 'Curating the collection' : `${filtered.length} ${filtered.length === 1 ? 'frame' : 'frames'}`}
          </p>
        </div>
      </PageHero>

      <section className="film-grain relative bg-ink">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(199,167,122,0.10),transparent_70%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <div className="mb-10 flex flex-col gap-8 border-b border-hairline pb-8 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
            <motion.div {...reveal(0)} className="max-w-xl">
              <p className="eyebrow">
                <span className="eyebrow-line" />
                Browse the work
              </p>
              <h2 className="mt-5 font-display text-4xl font-light leading-[0.95] tracking-tightest text-ivory-100 sm:text-5xl">
                Every frame, <span className="italic text-champagne-300">a feeling</span>.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone sm:text-[15px]">
                From intimate portraits to sweeping celebrations, each image is a chapter kept with intention.
              </p>
            </motion.div>

            <motion.div {...reveal(0.1)} className="flex flex-wrap gap-2 lg:max-w-xl lg:justify-end">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`min-h-[40px] border px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne-400/60 ${
                  activeCategory === 'all'
                    ? 'border-champagne-400/70 bg-champagne-400/10 text-champagne-300'
                    : 'border-hairline bg-transparent text-stone hover:border-champagne-400/40 hover:text-ivory-100'
                }`}
                aria-pressed={activeCategory === 'all'}
              >
                All work
              </button>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`min-h-[40px] border px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne-400/60 ${
                    activeCategory === cat.key
                      ? 'border-champagne-400/70 bg-champagne-400/10 text-champagne-300'
                      : 'border-hairline bg-transparent text-stone hover:border-champagne-400/40 hover:text-ivory-100'
                  }`}
                  aria-pressed={activeCategory === cat.key}
                >
                  {cat.label}
                </button>
              ))}
            </motion.div>
          </div>

          {isLoading ? (
            <div className="rounded-sm">
              <GallerySkeleton count={9} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="mx-auto max-w-2xl">
              <EmptyState
                icon={<Camera className="h-6 w-6" />}
                title="No portfolio images yet"
                description="New work will appear here soon. Check back for fresh stories and sessions."
              />
            </div>
          ) : (
            <div>
              {featured && (
                <motion.div {...reveal(0)} className="mb-5 sm:mb-6">
                  <div className="group relative overflow-hidden border border-hairline bg-charcoal-800">
                    <div className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9] [&>button]:mb-0 [&>button]:block [&>button]:h-full [&>button]:w-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                      <GalleryThumb
                        image={{
                          ...featured,
                          caption:
                            featured.category_label ||
                            featured.categories?.name ||
                            featured.caption ||
                            null,
                        }}
                        onOpen={() => setLightboxIndex(0)}
                        eager
                      />
                    </div>
                    <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-3 sm:left-6 sm:top-6">
                      <span className="bg-charcoal-950/55 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.24em] text-ivory-100/90 ring-1 ring-hairline backdrop-blur-sm">
                        Featured frame
                      </span>
                    </div>
                    <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden sm:bottom-6 sm:right-6 sm:block">
                      <span className="font-display text-sm italic tracking-wide text-ivory-100/70">
                        01 / {String(filtered.length).padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {rest.length > 0 && (
                <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
                  {rest.map((img, idx) => {
                    const actualIndex = idx + 1;
                    const aspect = aspectFor(idx);
                    return (
                      <motion.div
                        key={img.id}
                        initial={reduce ? false : { opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{
                          duration: 0.7,
                          delay: reduce ? 0 : Math.min((idx % 6) * 0.06, 0.3),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="mb-5 break-inside-avoid"
                      >
                        <div className={`group relative overflow-hidden border border-hairline/70 bg-charcoal-800 ${aspect} [&>button]:mb-0 [&>button]:block [&>button]:h-full [&>button]:w-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover`}>
                          <GalleryThumb
                            image={{
                              ...img,
                              caption:
                                img.category_label ||
                                img.categories?.name ||
                                img.caption ||
                                null,
                            }}
                            onOpen={() => setLightboxIndex(actualIndex)}
                            eager={actualIndex < 4}
                          />
                          <div className="pointer-events-none absolute right-3 top-3 z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                            <span className="bg-charcoal-950/45 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory-100/85 ring-1 ring-hairline backdrop-blur-sm">
                              {String(actualIndex + 1).padStart(2, '0')}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              <motion.div
                {...reveal(0)}
                className="mt-10 flex flex-col gap-4 border-t border-hairline pt-6 text-stone sm:flex-row sm:items-end sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <span aria-hidden="true" className="h-px w-8 bg-champagne-400/60" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em]">
                    The BookMyShoot collection
                  </p>
                </div>
                <p className="font-display text-lg italic tracking-wide text-ivory-200/70">
                  Moments worth keeping.
                </p>
              </motion.div>
            </div>
          )}
        </div>
      </section>

      <Lightbox
        images={filtered}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </main>
  );
}

