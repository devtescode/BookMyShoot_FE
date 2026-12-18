import { useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { GalleryImage } from '@/lib/types';

interface LightboxProps {
  images: GalleryImage[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export function Lightbox({ images, index, onClose, onNavigate }: LightboxProps) {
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
          className="fixed inset-0 z-[60] flex flex-col bg-charcoal-950/95 backdrop-blur"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <p className="font-display text-sm font-semibold text-ivory-100">{image.title}</p>
              {image.caption && <p className="text-xs text-ivory-200/70">{image.caption}</p>}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-ivory-200/60">
                {index! + 1} / {images.length}
              </span>
              <button
                onClick={onClose}
                className="rounded-full p-2 text-ivory-200 transition-colors hover:bg-ivory-100/10 hover:text-white"
                aria-label="Close lightbox"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 pb-8">
            {images.length > 1 && (
              <>
                <button
                  onClick={prev}
                  className="absolute left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-ivory-100/10 text-ivory-100 backdrop-blur transition-colors hover:bg-ivory-100/20"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={next}
                  className="absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-ivory-100/10 text-ivory-100 backdrop-blur transition-colors hover:bg-ivory-100/20"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
            <motion.img
              key={image.id}
              src={image.image_url}
              alt={image.caption ?? image.title}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="max-h-full max-w-full rounded-lg object-contain shadow-luxury"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
