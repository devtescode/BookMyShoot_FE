import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { lockBodyScroll, unlockBodyScroll } from '@/lib/scrollLock';

export interface LightboxImage {
  id: string;
  image_url: string;
  title?: string | null;
  caption?: string | null;
}

interface LightboxProps {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export function useImageViewer() {
  const [state, setState] = useState<{ images: LightboxImage[]; index: number } | null>(null);

  const openViewer = useCallback((images: LightboxImage[], index = 0) => {
    const valid = images.filter((img) => Boolean(img?.image_url));
    if (valid.length === 0) return;
    const safeIndex = Math.min(Math.max(index, 0), valid.length - 1);
    setState({ images: valid, index: safeIndex });
  }, []);

  const closeViewer = useCallback(() => setState(null), []);
  const navigateViewer = useCallback((nextIndex: number) => {
    setState((prev) => (prev ? { ...prev, index: nextIndex } : prev));
  }, []);

  return {
    viewerProps: {
      images: state?.images ?? [],
      index: state ? state.index : null,
      onClose: closeViewer,
      onNavigate: navigateViewer,
    },
    openViewer,
    closeViewer,
  };
}

export function Lightbox({ images, index, onClose, onNavigate }: LightboxProps) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = index !== null && index >= 0 && index < images.length;
  const hasMultiple = images.length > 1;

  const prev = useCallback(
    () => {
      if (index !== null && images.length > 0) onNavigate((index - 1 + images.length) % images.length);
    },
    [index, images.length, onNavigate]
  );
  const next = useCallback(
    () => {
      if (index !== null && images.length > 0) onNavigate((index + 1) % images.length);
    },
    [index, images.length, onNavigate]
  );

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lockBodyScroll();
    const t = window.setTimeout(() => closeRef.current?.focus(), 20);

    // Capture phase on window so Escape/Arrows never reach a Modal underneath the lightbox.
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        e.preventDefault();
        e.stopPropagation();
        prev();
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        e.preventDefault();
        e.stopPropagation();
        next();
      }
    };
    window.addEventListener('keydown', handler, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', handler, true);
      unlockBodyScroll();
      previouslyFocused?.focus?.();
    };
  }, [open, images.length, onClose, prev, next]);

  const image = open ? images[index!] : null;
  const heading = image ? image.title?.trim() || image.caption?.trim() || 'Photo preview' : '';
  const subcaption = image && image.title?.trim() && image.caption?.trim() ? image.caption : null;

  return createPortal(
    <AnimatePresence>
      {open && image && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={heading}
          className="fixed inset-0 z-[200] flex flex-col bg-espresso-950/70 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.25 }}
          onClick={onClose}
        >
          <div
            className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-espresso-950/35 px-5 py-3.5 sm:px-10 sm:py-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-display text-sm tracking-wide2 text-cream">
              {index! + 1}
              <span className="mx-2 text-honey-300/70">/</span>
              <span className="text-cream/70">{images.length}</span>
            </p>
            <div className="flex items-center gap-2">
              <a
                href={image.image_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/20 bg-espresso/60 px-3.5 text-xs font-medium text-cream transition-colors duration-300 hover:border-honey-300 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300 sm:px-4"
                aria-label="Open original image in a new tab"
                title="Open original in new tab"
              >
                <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Original</span>
              </a>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-espresso/60 text-cream transition-colors duration-300 hover:border-honey-300 hover:bg-white/10 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300"
                aria-label="Close image viewer"
                title="Close (Esc)"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-6 sm:px-20 sm:py-8">
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prev();
                  }}
                  className="absolute left-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-espresso-950/60 text-cream backdrop-blur-md transition-colors duration-300 hover:border-honey-300 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300 sm:left-6"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    next();
                  }}
                  className="absolute right-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-espresso-950/60 text-cream backdrop-blur-md transition-colors duration-300 hover:border-honey-300 hover:text-honey-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-300 sm:right-6"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </>
            )}
            <AnimatePresence mode="wait">
              <motion.img
                key={`${image.id}-${image.image_url}`}
                src={image.image_url}
                alt={image.caption ?? image.title ?? 'Full size photo'}
                onClick={(e) => e.stopPropagation()}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                transition={{ duration: reduce ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="max-h-full max-w-full cursor-default rounded-xl object-contain shadow-luxury ring-1 ring-cream/15"
              />
            </AnimatePresence>
          </div>

          <div
            className="shrink-0 border-t border-white/10 bg-espresso-950/35 px-5 py-4 sm:px-10 sm:py-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-start gap-4">
                <span aria-hidden="true" className="mt-2.5 h-px w-8 shrink-0 bg-honey-300" />
                <div className="min-w-0">
                  <p className="break-words font-display text-xl font-light leading-tight tracking-tightest text-cream sm:text-2xl">
                    {heading}
                  </p>
                  {subcaption && (
                    <p className="mt-1 break-words text-xs uppercase tracking-wide2 text-cream/75">
                      {subcaption}
                    </p>
                  )}
                </div>
              </div>
              <p className="hidden text-xs uppercase tracking-wide2 text-cream/60 md:block">
                {hasMultiple ? '← → to browse · Esc to close' : 'Click outside or press Esc to close'}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
