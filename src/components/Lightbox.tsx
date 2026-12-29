import { useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { GalleryImage } from '@/lib/types';

interface LightboxProps {
  images: GalleryImage[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export function Lightbox({ images, index, onClose, onNavigate }: LightboxProps) {
  const reduce = useReducedMotion();
  const open = index !== null && index >= 0 && index < images.length;

  const prev = useCallback(
    () => index !== null && onNavigate((index - 1 + images.length) % images.length),
    [index, images.length, onNavigate]
  );
  const next = useCallback(
    () => index !== null && onNavigate((index + 1) % images.length),
    [index, images.length, onNavigate]
  );

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose, prev, next]);

  const image = open ? images[index!] : null;

  return (
    <AnimatePresence>
      {open && image && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={image.title}
          className="fixed inset-0 z-[60] flex flex-col bg-espresso-950/95 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.35 }}
        >
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 sm:px-10 sm:py-4">
            <p className="font-display text-sm tracking-wide2 text-cream">
              {index! + 1}
              <span className="mx-2 text-honey-300/70">/</span>
              <span className="text-cream/70">{images.length}</span>
            </p>
            <button
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-espresso/50 text-cream transition-colors duration-300 hover:border-honey-300 hover:bg-white/10 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300"
              aria-label="Close lightbox"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-6 sm:px-16 sm:py-8">
            {images.length > 1 && (
              <>
                <button
                  onClick={prev}
                  className="absolute left-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-espresso/50 text-cream backdrop-blur-sm transition-colors duration-300 hover:border-honey-300 hover:bg-white/10 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300 sm:left-6"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
                </button>
                <button
                  onClick={next}
                  className="absolute right-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-espresso/50 text-cream backdrop-blur-sm transition-colors duration-300 hover:border-honey-300 hover:bg-white/10 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300 sm:right-6"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </>
            )}
            <AnimatePresence mode="wait">
              <motion.img
                key={image.id}
                src={image.image_url}
                alt={image.caption ?? image.title}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.985, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.985, y: -10 }}
                transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="max-h-full max-w-full object-contain shadow-luxury ring-1 ring-cream/15"
              />
            </AnimatePresence>
          </div>

          <div className="shrink-0 border-t border-white/10 px-5 py-4 sm:px-10 sm:py-5">
            <div className="flex items-start gap-4">
              <span aria-hidden="true" className="mt-2.5 h-px w-8 shrink-0 bg-honey-300" />
              <div className="min-w-0">
                <p className="font-display text-xl font-light leading-tight tracking-tightest text-cream sm:text-2xl">
                  {image.title}
                </p>
                {image.caption && (
                  <p className="mt-1 text-xs uppercase tracking-wide2 text-cream/70">
                    {image.caption}
                  </p>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
