import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera } from 'lucide-react';
import { useGallery } from '@/lib/publicQueries';
import { GalleryThumb } from '@/components/GalleryThumb';
import { PageHero } from '@/components/layout/PageHero';
import { Lightbox } from '@/components/Lightbox';
import { EmptyState, GallerySkeleton } from '@/components/ui/Feedback';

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



  return (
    <main>
      <PageHero
        eyebrow="Portfolio"
        title={<>Stories told through <span className="italic text-champagne-300">light</span>.</>}
        description="A curated collection of real moments, crafted with care. Browse the portfolio and find the style that feels like you."
      />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory('all')}
            className={`rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-all ${activeCategory === 'all' ? 'bg-charcoal text-ivory-100 shadow-soft' : 'bg-white text-charcoal ring-1 ring-line hover:ring-champagne-300'}`}
          >
            All work
          </button>
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-all ${activeCategory === cat.key ? 'bg-charcoal text-ivory-100 shadow-soft' : 'bg-white text-charcoal ring-1 ring-line hover:ring-champagne-300'}`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <GallerySkeleton count={9} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Camera className="h-6 w-6" />} title="No portfolio images yet" description="New work will appear here soon. Check back for fresh stories and sessions." />
        ) : (
          <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
            {filtered.map((img, idx) => (
              <motion.div
                key={img.id}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.02, 0.2) }}
              >
                <GalleryThumb
                  image={{ ...img, caption: img.category_label || img.categories?.name || img.caption || null }}
                  onOpen={() => setLightboxIndex(idx)}
                  eager={idx < 6}
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <Lightbox images={filtered} index={lightboxIndex} onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
    </main>
  );
}
