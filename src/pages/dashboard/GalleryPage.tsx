import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Images } from 'lucide-react';
import { useGallery } from '@/lib/publicQueries';
import { Lightbox } from '@/components/Lightbox';
import { EmptyState, GallerySkeleton } from '@/components/ui/Feedback';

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



  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Browse studio work for inspiration for your next shoot.</p>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-charcoal-700 shadow-sm">
          <Images className="h-4 w-4 text-champagne-600" />
          {(images ?? []).length} photos
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setActiveCategory('all')} className={`rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-all ${activeCategory === 'all' ? 'bg-charcoal text-ivory-100' : 'bg-white text-charcoal ring-1 ring-line hover:ring-champagne-300'}`}>All</button>
        {categories.map((cat) => (
          <button key={cat.key} onClick={() => setActiveCategory(cat.key)} className={`rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-all ${activeCategory === cat.key ? 'bg-charcoal text-ivory-100' : 'bg-white text-charcoal ring-1 ring-line hover:ring-champagne-300'}`}>{cat.label}</button>
        ))}
      </div>

      {isLoading ? <GallerySkeleton count={8} /> : filtered.length === 0 ? (
        <EmptyState icon={<Camera className="h-6 w-6" />} title="No gallery images yet" description="Photos added by the admin will appear here." />
      ) : (
        <div className="columns-2 gap-4 sm:columns-3 xl:columns-4">
          {filtered.map((img, idx) => (
            <motion.button
              key={img.id}
              type="button"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.015, 0.18) }}
              onClick={() => setLightboxIndex(idx)}
              className="group mb-4 block w-full overflow-hidden rounded-2xl bg-ivory-200 text-left shadow-card ring-1 ring-line/60"
            >
              <div className="relative overflow-hidden">
                <img src={img.image_url} alt={img.title} loading={idx < 6 ? 'eager' : 'lazy'} className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/65 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <p className="truncate text-sm font-medium">{img.title}</p>
                  <p className="truncate text-[11px] uppercase tracking-[0.14em] text-white/75">{img.category_label || img.categories?.name || 'Gallery'}</p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}

      <Lightbox images={filtered} index={lightboxIndex} onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
    </div>
  );
}
