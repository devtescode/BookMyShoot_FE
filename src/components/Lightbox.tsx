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
          className="fixed inset-0 z-[60] flex flex-col bg-charcoal-950/[0.98] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.35 }}
        >
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-hairline px-5 py-3.5 sm:px-10 sm:py-4">
            <p className="font-display text-sm tracking-wide2 text-ivory-100">
              {index! + 1}
              <span className="mx-2 text-champagne-400/70">/</span>
              <span className="text-stone">{images.length}</span>
            </p>
            <button
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-ivory-200 transition-colors duration-300 hover:border-champagne-400/60 hover:bg-ivory-100/10 hover:text-ivory-100"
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
                  className="absolute left-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-charcoal-950/60 text-ivory-100 backdrop-blur-sm transition-colors duration-300 hover:border-champagne-400/70 hover:bg-charcoal-900/80 sm:left-6"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
                </button>
                <button
                  onClick={next}
                  className="absolute right-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-charcoal-950/60 text-ivory-100 backdrop-blur-sm transition-colors duration-300 hover:border-champagne-400/70 hover:bg-charcoal-900/80 sm:right-6"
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
                className="max-h-full max-w-full object-contain shadow-luxury ring-1 ring-ivory-100/10"
              />
            </AnimatePresence>
          </div>

          <div className="shrink-0 border-t border-hairline px-5 py-4 sm:px-10 sm:py-5">
            <div className="flex items-start gap-4">
              <span aria-hidden="true" className="mt-2.5 h-px w-8 shrink-0 bg-champagne-400" />
              <div className="min-w-0">
                <p className="font-display text-xl font-light leading-tight tracking-tightest text-ivory-100 sm:text-2xl">
                  {image.title}
                </p>
                {image.caption && (
                  <p className="mt-1 text-[11px] uppercase tracking-wide2 text-stone">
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
